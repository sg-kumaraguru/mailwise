import { Inbox, Mail } from "lucide-react";
import LoadingPlaceholder from "./LoadingPlaceholder";

export default function EmailList({ emails, loading, filter, category, priority, onSelect }) {
  const filterText = (filter || "").toLowerCase();
  const filtered = (emails || []).filter((e) => {
    const matchesSearch =
      (e.subject || "").toLowerCase().includes(filterText) ||
      (e.sender_name || e.sender_email || "").toLowerCase().includes(filterText);
    const matchesCategory = category === "all" || e.category === category;
    const matchesPriority = priority === "all" || e.priority === priority;
    return matchesSearch && matchesCategory && matchesPriority;
  });

  if (loading && emails.length === 0) return <LoadingPlaceholder />;

  return (
    <div className="space-y-1">
      {filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <Inbox size={32} className="mb-3 opacity-30" />
          <p className="font-medium text-xs">No emails found</p>
        </div>
      )}
      {filtered.map((email) => (
        <div
          key={email.id}
          onClick={() => onSelect(email.id)}
          className="group bg-white border border-gray-100 p-3 hover:bg-gray-50 transition-colors cursor-pointer rounded-lg active:scale-[0.99]"
        >
          <div className="flex gap-3">
            <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center text-gray-600 font-bold text-xs shrink-0">
              {(email.sender_name || email.sender_email)[0]?.toUpperCase() || "?"}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-center mb-0.5">
                <h3 className="font-semibold text-gray-900 truncate text-[13px] leading-tight">
                  {email.sender_name || email.sender_email}
                </h3>
                <span className="text-[10px] font-medium text-gray-400 ml-2 shrink-0">
                  {new Date(email.processed_at).toLocaleDateString([], { month: "short", day: "numeric" })}
                </span>
              </div>
              <p className="text-[13px] text-gray-700 font-medium truncate leading-tight mb-0.5">
                {email.subject || "(No Subject)"}
              </p>
              {email.summary && (
                <p className="text-[11px] text-gray-400 leading-tight truncate">
                  {email.summary}
                </p>
              )}
              <div className="flex flex-wrap gap-1 mt-1.5">
                {email.priority && (
                  <span
                    className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md ${
                      email.priority === "high"
                        ? "bg-red-50 text-red-600 border border-red-100"
                        : email.priority === "medium"
                        ? "bg-amber-50 text-amber-600 border border-amber-100"
                        : "bg-gray-50 text-gray-500 border border-gray-100"
                    }`}
                  >
                    {email.priority}
                  </span>
                )}
                {email.category && (
                  <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-gray-50 text-gray-500 rounded-md border border-gray-100">
                    {email.category}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
