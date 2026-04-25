import { X } from "lucide-react";

export default function TaskModal({ show, onClose, data, setData, onAdd }) {
  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-gray-900/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-sm rounded-xl shadow-xl border border-gray-200 animate-in zoom-in-95 duration-200 overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-900">New Task</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-200 rounded-lg transition-colors"><X size={16} /></button>
        </div>
        <div className="p-5 space-y-3">
          <input
            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900/10 focus:border-gray-900 outline-none text-sm font-semibold"
            placeholder="Task Title"
            value={data.title} onChange={(e) => setData({ ...data, title: e.target.value })}
          />
          <textarea
            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900/10 focus:border-gray-900 outline-none text-sm resize-none"
            placeholder="Details (optional)" rows={3}
            value={data.description} onChange={(e) => setData({ ...data, description: e.target.value })}
          />
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="text-[10px] font-semibold text-gray-400 uppercase mb-1 block ml-1">Priority</label>
              <select
                className="w-full px-2 py-2 bg-white border border-gray-200 rounded-lg text-xs font-semibold focus:ring-2 focus:ring-gray-900/10 focus:border-gray-900 outline-none"
                value={data.priority} onChange={(e) => setData({ ...data, priority: e.target.value })}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="text-[10px] font-semibold text-gray-400 uppercase mb-1 block ml-1">Deadline</label>
              <input
                type="date"
                className="w-full px-2 py-2 bg-white border border-gray-200 rounded-lg text-[10px] focus:ring-2 focus:ring-gray-900/10 focus:border-gray-900 outline-none"
                value={data.deadline} onChange={(e) => setData({ ...data, deadline: e.target.value })}
              />
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <button onClick={onClose} className="flex-1 py-2 text-gray-500 font-semibold text-xs hover:bg-gray-50 rounded-lg">
              Cancel
            </button>
            <button
              onClick={onAdd}
              className="flex-1 py-2 bg-gray-900 text-white font-semibold text-xs rounded-lg hover:bg-gray-800 transition-all"
            >
              Create
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
