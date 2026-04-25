import { AlertCircle, CheckSquare } from "lucide-react";

export default function NotificationsView({ emails, tasks, onSelect, onCompleteTask, compact }) {
  const urgentEmails = emails.filter((e) => e.priority === "high" && !e.archived);
  const urgentTasks = tasks.filter((t) => t.priority === "high" && t.status === "pending");

  if (compact) {
    return (
      <div className="py-1">
        {urgentEmails.map((e) => (
          <div
            key={e.id}
            onClick={() => onSelect(e.id)}
            className="p-3 hover:bg-gray-50 border-b border-gray-100 last:border-0 cursor-pointer transition-colors"
          >
            <p className="text-xs font-semibold text-gray-900 truncate mb-0.5">{e.subject}</p>
            <p className="text-[9px] text-gray-500 font-bold uppercase">Email Alert</p>
          </div>
        ))}
        {urgentTasks.map((t) => (
          <div key={t.id} className="p-3 hover:bg-gray-50 border-b border-gray-100 last:border-0 transition-colors">
            <p className="text-xs font-semibold text-gray-900 truncate mb-1">{t.title}</p>
            <button
              onClick={() => onCompleteTask(t.id)}
              className="text-[9px] text-gray-900 font-bold uppercase hover:underline"
            >
              Complete
            </button>
          </div>
        ))}
        {urgentEmails.length === 0 && urgentTasks.length === 0 && (
          <div className="py-8 text-center text-gray-400 text-xs font-medium">All clear.</div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-300">
      <div>
        <h2 className="text-sm font-semibold mb-4 flex items-center gap-2 text-gray-900 border-b border-gray-100 pb-2 uppercase tracking-wider">
          <AlertCircle size={16} /> High Priority
        </h2>
        <div className="space-y-2">
          {urgentEmails.length === 0 ? (
            <p className="text-gray-400 text-xs">No urgent emails.</p>
          ) : (
            urgentEmails.map((e) => (
              <div
                key={e.id}
                onClick={() => onSelect(e.id)}
                className="bg-white border border-gray-200 border-l-4 border-l-gray-900 shadow-sm p-3 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <p className="font-semibold text-sm text-gray-900">{e.subject}</p>
                <p className="text-[10px] text-gray-500">From: {e.sender_name}</p>
              </div>
            ))
          )}
        </div>
      </div>

      <div>
        <h2 className="text-sm font-semibold mb-4 flex items-center gap-2 text-gray-900 border-b border-gray-100 pb-2 uppercase tracking-wider">
          <CheckSquare size={16} /> Urgent Tasks
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {urgentTasks.length === 0 ? (
            <p className="text-gray-400 text-xs">No urgent tasks.</p>
          ) : (
            urgentTasks.map((t) => (
              <div key={t.id} className="bg-white border border-gray-200 p-4 rounded-lg shadow-sm">
                <h4 className="font-semibold text-sm text-gray-800 mb-1">{t.title}</h4>
                <p className="text-[10px] text-gray-500 mb-4 line-clamp-2">{t.description}</p>
                <button
                  onClick={() => onCompleteTask(t.id)}
                  className="w-full py-1.5 bg-gray-900 text-white text-[10px] font-bold rounded-lg hover:bg-gray-800 transition-colors"
                >
                  Complete
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
