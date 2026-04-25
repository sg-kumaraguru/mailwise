import { X } from "lucide-react";

export default function ComposeModal({ show, onClose, data, setData, onSend, loading }) {
  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-gray-900/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg rounded-xl shadow-xl border border-gray-200 animate-in zoom-in-95 duration-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-900">New Message</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-200 rounded-lg transition-colors"><X size={16} /></button>
        </div>
        <form onSubmit={onSend} className="p-5 space-y-3">
          <div className="space-y-1">
            <label className="text-[10px] font-semibold text-gray-400 uppercase ml-1">Recipient</label>
            <input
              type="email" placeholder="email@example.com" required
              className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900/10 focus:border-gray-900 outline-none transition-all text-sm"
              value={data.to} onChange={(e) => setData({ ...data, to: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-semibold text-gray-400 uppercase ml-1">Subject</label>
            <input
              type="text" placeholder="Enter subject" required
              className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900/10 focus:border-gray-900 outline-none transition-all text-sm font-semibold"
              value={data.subject} onChange={(e) => setData({ ...data, subject: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-semibold text-gray-400 uppercase ml-1">Message</label>
            <textarea
              placeholder="Write your email…" required rows={8}
              className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-gray-900/10 focus:border-gray-900 outline-none transition-all text-sm resize-none"
              value={data.body} onChange={(e) => setData({ ...data, body: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-4 border-t border-gray-50">
            <button type="button" onClick={onClose} className="px-4 py-2 font-semibold text-gray-500 text-xs hover:bg-gray-50 rounded-lg transition-all">Discard</button>
            <button type="submit" disabled={loading} className="px-5 py-2 bg-gray-900 text-white font-semibold text-xs rounded-lg hover:bg-gray-800 transition-all disabled:opacity-50">
              {loading ? "Sending…" : "Send"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
