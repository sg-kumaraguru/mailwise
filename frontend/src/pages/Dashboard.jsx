import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, API } from "../context/AuthContext";
import toast from "react-hot-toast";
import {
  Inbox, Search, RefreshCw, AlertCircle, Archive,
  CheckSquare, MessageSquare, Plus, ChevronRight,
  Menu, Trash2, Settings as SettingsIcon,
} from "lucide-react";

import NavItem from "../components/NavItem";
import EmailList from "../components/EmailList";
import TasksView from "../components/TasksView";
import ChatView from "../components/ChatView";
import NotificationsView from "../components/NotificationsView";
import EmailDetailView from "../components/EmailDetailView";
import ComposeModal from "../components/ComposeModal";
import TaskModal from "../components/TaskModal";
import ForwardModal from "../components/ForwardModal";

const token = () => localStorage.getItem("token");

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  if (!res.ok) throw new Error(`${options.method ?? "GET"} ${path} → ${res.status}`);
  return res.json();
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { accounts, activeAccount, switchAccount } = useAuth();

  const [view, setView] = useState("inbox");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showNotifications, setShowNotifications] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState(null);

  const [emails, setEmails] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [counts, setCounts] = useState({ inbox: 0, spam: 0, archive: 0, tasks: 0, notifications: 0 });
  const [loading, setLoading] = useState(false);
  const [suggestedReply, setSuggestedReply] = useState("");
  const [suggesting, setSuggesting] = useState(false);

  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");

  const [chatQuery, setChatQuery] = useState("");
  const [chatHistory, setChatHistory] = useState([]);

  const [showCompose, setShowCompose] = useState(false);
  const [composeData, setComposeData] = useState({ to: "", subject: "", body: "" });
  const [showForward, setShowForward] = useState(false);
  const [forwardData, setForwardData] = useState({ to: "", comment: "" });
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [newTask, setNewTask] = useState({ title: "", description: "", priority: "medium", deadline: "" });

  const [dismissedIds, setDismissedIds] = useState(() => {
    const saved = localStorage.getItem("dismissed_notifications");
    return saved ? new Set(JSON.parse(saved)) : new Set();
  });

  useEffect(() => {
    localStorage.setItem("dismissed_notifications", JSON.stringify([...dismissedIds]));
  }, [dismissedIds]);

  const isEmailView = ["inbox", "spam", "archive"].includes(view);

  const uniqueCategories = useMemo(
    () => [...new Set(emails.map((e) => e.category).filter(Boolean))].sort(),
    [emails]
  );

  const notificationsCount = useMemo(() => {
    const highEmails = emails.filter((e) => e.priority === "high" && !e.archived && !e.is_spam && !dismissedIds.has(e.id)).length;
    const highTasks = tasks.filter((t) => t.priority === "high" && t.status === "pending" && !dismissedIds.has(t.id)).length;
    return highEmails + highTasks;
  }, [emails, tasks, dismissedIds]);

  useEffect(() => setCounts((p) => ({ ...p, notifications: notificationsCount })), [notificationsCount]);

  const fetchCounts = useCallback(async () => {
    if (!activeAccount) return;
    try {
      const data = await apiFetch(`/emails/counts?account_id=${activeAccount.id}`);
      setCounts((p) => ({ ...p, ...data }));
    } catch (e) { console.error(e); }
  }, [activeAccount]);

  const fetchEmails = useCallback(async () => {
    if (!activeAccount) { setEmails([]); return; }
    setLoading(true);
    try {
      const data = await apiFetch(`/emails/?view=${view}&account_id=${activeAccount.id}`);
      setEmails(data);
      fetchCounts();
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [activeAccount, view, fetchCounts]);

  const fetchTasks = useCallback(async () => {
    try {
      const data = await apiFetch("/tasks/");
      setTasks(data);
    } catch (e) { console.error(e); }
  }, []);

  useEffect(() => {
    if (token()) { fetchCounts(); fetchEmails(); fetchTasks(); }
  }, [view, activeAccount, fetchEmails, fetchCounts, fetchTasks]);

  const handleSync = async () => {
    if (!activeAccount) return;
    setLoading(true);
    try {
      await apiFetch(`/emails/sync?account_id=${activeAccount.id}`, { method: "POST" });
      await Promise.all([fetchEmails(), fetchTasks()]);
      toast.success("Synced successfully");
    } catch (e) {
      toast.error("Sync failed");
    }
    finally { setLoading(false); }
  };

  const handleEmailAction = async (emailId, type, extra = {}) => {
    try {
      await apiFetch(`/emails/${emailId}/${type}`, {
        method: "POST",
        body: Object.keys(extra).length ? JSON.stringify(extra) : undefined,
      });
      if (selectedEmail?.id === emailId) setSelectedEmail(null);
      fetchEmails(); fetchCounts();
      toast.success(`${type.charAt(0).toUpperCase()+type.slice(1)} successful`);
    } catch (e) {
      toast.error("Action failed");
    }
  };

  const handleTaskStatus = async (taskId, status) => {
    try {
      await apiFetch(`/tasks/${taskId}?status=${status}`, { method: "PATCH" });
      fetchTasks(); fetchCounts();
      toast.success(status === "completed" ? "Task completed" : "Task restored");
    } catch (e) {
      toast.error("Update failed");
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!confirm("Delete this task?")) return;
    try {
      await apiFetch(`/tasks/${taskId}`, { method: "DELETE" });
      fetchTasks(); fetchCounts();
      toast.success("Task deleted");
    } catch (e) {
      toast.error("Delete failed");
    }
  };

  const handleAddTask = async () => {
    if (!newTask.title.trim()) return;
    try {
      await apiFetch("/tasks/", { method: "POST", body: JSON.stringify(newTask) });
      setShowTaskModal(false);
      setNewTask({ title: "", description: "", priority: "medium", deadline: "" });
      fetchTasks(); fetchCounts();
      toast.success("Task created");
    } catch (e) {
      toast.error("Create failed");
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!composeData.to.trim()) return;
    setLoading(true);
    try {
      await apiFetch("/emails/send", { method: "POST", body: JSON.stringify(composeData) });
      setShowCompose(false);
      setComposeData({ to: "", subject: "", body: "" });
      toast.success("Email sent");
    } catch (e) {
      toast.error("Send failed");
    }
    finally { setLoading(false); }
  };

  const handleBulkDeleteSpam = async () => {
    if (!activeAccount || !confirm("Delete all spam?")) return;
    setLoading(true);
    try {
      await apiFetch(`/emails/bulk-delete-spam?account_id=${activeAccount.id}`, { method: "POST" });
      fetchEmails();
      toast.success("Spam cleared");
    } catch (e) {
      toast.error("Clear failed");
    }
    finally { setLoading(false); }
  };

  const fetchEmailDetail = async (emailId) => {
    setLoading(true);
    try {
      const data = await apiFetch(`/emails/${emailId}`);
      setSelectedEmail(data);
      setSuggestedReply("");
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleSuggestReply = async () => {
    if (!selectedEmail) return;
    setSuggesting(true);
    try {
      const data = await apiFetch(`/emails/${selectedEmail.id}/suggest-reply`, { method: "POST" });
      setSuggestedReply(data.suggestion);
    } catch (e) {
      toast.error("Suggestion failed");
    }
    finally { setSuggesting(false); }
  };

  const handleSendReply = async (suggestion) => {
    if (!selectedEmail || !suggestion) return;
    await handleEmailAction(selectedEmail.id, "forward", { to: "reply", comment: suggestion });
    setSuggestedReply("");
    setSelectedEmail(null);
  };

  const handleChat = async (e) => {
    e.preventDefault();
    if (!chatQuery.trim() || !activeAccount) return;
    const userMsg = { role: "user", content: chatQuery };
    setChatHistory((p) => [...p, userMsg]);
    const query = chatQuery;
    setChatQuery("");
    setLoading(true);
    try {
      const data = await apiFetch("/chat/query", {
        method: "POST",
        body: JSON.stringify({ query, account_id: activeAccount.id }),
      });
      setChatHistory((p) => [...p, { role: "assistant", content: data.answer, sources: data.sources }]);
    } catch (e) {
      toast.error("Chat failed");
    }
    finally { setLoading(false); }
  };

  const navigateTo = (newView) => {
    if (newView === "settings") { navigate("/settings"); return; }
    setView(newView);
    setSelectedEmail(null);
    setFilterCategory("all");
    setFilterPriority("all");
    if (window.innerWidth < 768) setSidebarOpen(false);
  };

  const handleNotificationClick = (id) => {
    setDismissedIds((p) => new Set([...p, id]));
    fetchEmailDetail(id);
    setShowNotifications(false);
  };

  return (
    <div className="flex h-screen bg-white text-gray-900 overflow-hidden font-sans border-t border-gray-100 relative">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="md:hidden fixed inset-0 bg-gray-900/20 backdrop-blur-sm z-40 animate-in fade-in duration-300"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed md:static inset-y-0 left-0 z-50 md:z-auto
        bg-gray-50 border-r border-gray-200 shadow-xl md:shadow-none
        transition-all duration-300 ease-in-out shrink-0 flex flex-col
        ${sidebarOpen ? "translate-x-0 w-64" : "-translate-x-full md:translate-x-0 md:w-16"}
      `}>
        <div className="h-16 flex items-center justify-between px-4 border-b border-gray-200/60">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-6 h-6 bg-gray-900 rounded flex items-center justify-center text-white font-bold text-xs">AI</div>
            {sidebarOpen && <span className="text-sm font-semibold truncate">Workspace</span>}
          </div>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="hidden md:flex p-1 hover:bg-gray-200 rounded text-gray-500 transition-all active:scale-90"
          >
            <ChevronRight size={16} className={`transition-transform duration-300 ${sidebarOpen ? "rotate-180" : ""}`} />
          </button>
        </div>

        <div className="p-3">
          <button
            onClick={() => { setShowCompose(true); if (window.innerWidth < 768) setSidebarOpen(false); }}
            className="w-full bg-gray-900 text-white rounded-lg py-2 hover:bg-gray-800 transition-all flex items-center justify-center gap-2 text-sm font-medium"
          >
            <Plus size={18} className="shrink-0" />
            {sidebarOpen && "New Message"}
          </button>
        </div>

        <nav className="flex-1 px-2 space-y-0.5 mt-2 overflow-y-auto scrollbar-thin">
          {[
            { id: "inbox",   icon: <Inbox size={18}/>,        label: "Inbox",    count: counts.inbox },
            { id: "spam",    icon: <AlertCircle size={18}/>,  label: "Spam",     count: counts.spam },
            { id: "archive", icon: <Archive size={18}/>,      label: "Archive",  count: counts.archive },
            { id: "tasks",   icon: <CheckSquare size={18}/>,  label: "Tasks",    count: counts.tasks },
            { id: "chat",    icon: <MessageSquare size={18}/>, label: "AI Chat" },
            { id: "settings",icon: <SettingsIcon size={18}/>, label: "Settings" },
          ].map(({ id, icon, label, count }) => (
            <NavItem
              key={id}
              icon={icon}
              label={label}
              active={view === id}
              count={count}
              onClick={() => navigateTo(id)}
              collapsed={!sidebarOpen}
            />
          ))}
        </nav>

        <div className="mt-auto border-t border-gray-200/60 p-2 bg-gray-100/30">
          {sidebarOpen && (
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider px-2 mb-2">Accounts</p>
          )}
          <div className="space-y-1 max-h-40 overflow-y-auto scrollbar-thin">
            {accounts.length > 0 ? accounts.map((acc) => (
              <button
                key={acc.id}
                onClick={() => { switchAccount(acc.id); if (window.innerWidth < 768) setSidebarOpen(false); }}
                className={`w-full flex items-center gap-2.5 p-1.5 rounded-lg transition-all ${
                  activeAccount?.id === acc.id ? "bg-white border border-gray-200 shadow-sm" : "hover:bg-gray-200/50"
                }`}
              >
                <div className="w-6 h-6 rounded bg-gray-100 flex items-center justify-center text-gray-600 font-bold text-[10px] shrink-0">
                  {acc.name?.[0] || "A"}
                </div>
                {sidebarOpen && (
                  <div className="text-left overflow-hidden">
                    <p className="text-xs font-medium truncate leading-tight">{acc.name}</p>
                    <p className="text-[10px] text-gray-500 truncate mt-0.5">{acc.email}</p>
                  </div>
                )}
              </button>
            )) : sidebarOpen && (
              <p className="text-[10px] text-gray-400 italic text-center py-4">No accounts linked</p>
            )}
          </div>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Middle pane */}
        <div className={`
          border-r border-gray-200 flex flex-col bg-white shrink-0 shadow-sm transition-all duration-300
          ${isEmailView ? "w-full lg:w-[400px]" : "flex-1 w-full"}
          ${isEmailView && selectedEmail ? "hidden lg:flex" : "flex"}
        `}>
          <header className="h-16 border-b border-gray-200 flex items-center gap-4 px-4 sticky top-0 z-10 bg-white">
            <button onClick={() => setSidebarOpen(true)} className="md:hidden p-1.5 hover:bg-gray-100 rounded-md text-gray-500">
              <Menu size={20} />
            </button>
            <button onClick={handleSync} className="p-1.5 hover:bg-gray-100 rounded-md text-gray-400 transition-colors">
              <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
            </button>
            <div className="relative flex-1 max-w-lg">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
              <input
                type="text"
                placeholder="Search…"
                className="w-full pl-9 pr-4 py-1.5 bg-gray-50 border border-gray-200 rounded-md text-sm outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-900 transition-all font-medium"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-1.5 hover:bg-gray-100 rounded-md text-gray-500 relative transition-all active:scale-95"
              >
                <AlertCircle size={18} className={counts.notifications > 0 ? "text-gray-900" : ""} />
                {counts.notifications > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-gray-900 rounded-full ring-2 ring-white" />
                )}
              </button>
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-lg shadow-xl border border-gray-200 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="p-3 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
                    <h3 className="font-semibold text-xs uppercase tracking-tight">Alerts</h3>
                    <span className="text-[10px] font-bold text-gray-900 px-1.5 py-0.5 bg-gray-100 rounded">{counts.notifications}</span>
                  </div>
                  <div className="max-h-80 overflow-y-auto scrollbar-thin">
                    <NotificationsView
                      emails={emails.filter((e) => !e.is_spam && !dismissedIds.has(e.id))}
                      tasks={tasks.filter((t) => !dismissedIds.has(t.id))}
                      onSelect={handleNotificationClick}
                      onCompleteTask={(id) => {
                        handleTaskStatus(id, "completed");
                        setDismissedIds((p) => new Set([...p, id]));
                        setShowNotifications(false);
                      }}
                      compact
                    />
                  </div>
                </div>
              )}
            </div>
          </header>

          <div className={`flex-1 overflow-y-auto p-2 scrollbar-thin flex flex-col ${!isEmailView ? "bg-gray-50/10" : "bg-white"}`}>
            {/* Email filter bar */}
            {isEmailView && (
              <div className="flex items-center justify-between px-3 py-2 mb-2 bg-gray-50 rounded-lg border border-gray-100 shrink-0 gap-2">
                <h2 className="text-sm font-semibold capitalize text-gray-800 hidden sm:block">{view}</h2>
                <div className="flex items-center gap-1.5">
                  {[
                    { value: filterPriority, onChange: setFilterPriority, options: [["all","All Priorities"],["high","High"],["medium","Medium"],["low","Low"]] },
                    { value: filterCategory, onChange: setFilterCategory, options: [["all","All Categories"], ...uniqueCategories.map((c) => [c, c])] },
                  ].map(({ value, onChange, options }, i) => (
                    <select
                      key={i}
                      className="text-[10px] bg-white border border-gray-200 rounded-md px-2 py-1 outline-none font-semibold text-gray-500 shadow-none focus:ring-2 focus:ring-gray-900/10"
                      value={value}
                      onChange={(e) => onChange(e.target.value)}
                    >
                      {options.map(([val, label]) => <option key={val} value={val}>{label}</option>)}
                    </select>
                  ))}
                </div>
                {view === "spam" && (
                  <button
                    onClick={handleBulkDeleteSpam}
                    className="flex items-center gap-1.5 text-[10px] font-bold px-2 py-1 bg-white text-red-600 rounded-md border border-red-100 hover:bg-red-50 transition-all active:scale-95 shrink-0"
                  >
                    <Trash2 size={12} /> Empty
                  </button>
                )}
              </div>
            )}

            {view === "tasks" ? (
              <div className="max-w-6xl mx-auto p-4 lg:p-10">
                <TasksView
                  tasks={tasks}
                  onComplete={(id) => handleTaskStatus(id, "completed")}
                  onDelete={handleDeleteTask}
                  onUndo={(id) => handleTaskStatus(id, "pending")}
                  onAdd={() => setShowTaskModal(true)}
                />
              </div>
            ) : view === "chat" ? (
              <div className="max-w-4xl mx-auto p-4 lg:p-10 h-full">
                <ChatView
                  query={chatQuery}
                  setQuery={setChatQuery}
                  history={chatHistory}
                  onSend={handleChat}
                  onClear={() => setChatHistory([])}
                  loading={loading}
                />
              </div>
            ) : (
              <EmailList
                emails={emails}
                loading={loading}
                filter={search}
                category={filterCategory}
                priority={filterPriority}
                onSelect={fetchEmailDetail}
              />
            )}
          </div>
        </div>

        {/* Right pane — email detail */}
        <div className={`flex-1 flex flex-col bg-gray-50/20 ${!isEmailView ? "hidden" : (selectedEmail ? "flex" : "hidden lg:flex")}`}>
          {selectedEmail ? (
            <div className="flex-1 overflow-y-auto p-4 md:p-8 scrollbar-thin">
              <EmailDetailView
                email={selectedEmail}
                onBack={() => setSelectedEmail(null)}
                onArchive={() => handleEmailAction(selectedEmail.id, "archive")}
                onDelete={() => handleEmailAction(selectedEmail.id, "delete")}
                onForward={() => setShowForward(true)}
                onSuggestReply={handleSuggestReply}
                suggestedReply={suggestedReply}
                suggesting={suggesting}
                onSendReply={handleSendReply}
              />
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-300 pointer-events-none p-12 text-center animate-in fade-in duration-700">
              <div className="w-16 h-16 border border-gray-200 rounded-full flex items-center justify-center mb-4">
                <Inbox size={32} className="opacity-40" />
              </div>
              <h3 className="font-semibold text-sm text-gray-400">Select an item</h3>
              <p className="text-[11px] mt-1 max-w-[200px] text-gray-400">Choose an email from the list to read its content.</p>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <ComposeModal show={showCompose} onClose={() => setShowCompose(false)} data={composeData} setData={setComposeData} onSend={handleSend} loading={loading} />
      <ForwardModal show={showForward} onClose={() => setShowForward(false)} data={forwardData} setData={setForwardData} onConfirm={() => handleEmailAction(selectedEmail.id, "forward", forwardData)} loading={loading} />
      <TaskModal show={showTaskModal} onClose={() => setShowTaskModal(false)} data={newTask} setData={setNewTask} onAdd={handleAddTask} />
    </div>
  );
}
