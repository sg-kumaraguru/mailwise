import { ChevronRight, Forward, Archive, Trash2, Sparkles, Send, Copy, Clock, Mail } from "lucide-react";

export default function EmailDetailView({
  email,
  onBack,
  onArchive,
  onDelete,
  onForward,
  onSuggestReply,
  suggestedReply,
  suggesting,
  onSendReply,
}) {
  return (
    <div className="flex-1 flex flex-col h-full animate-in fade-in slide-in-from-right-4 duration-500 overflow-hidden bg-white">
      {/* Action Header */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-gray-100 shrink-0 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button onClick={onBack} className="p-2 -ml-2 hover:bg-gray-100 rounded-xl text-gray-500 transition-all active:scale-95 shrink-0">
            <ChevronRight className="rotate-180" size={20} />
          </button>
          <div className="flex flex-col min-w-0">
            <h1 className="text-sm font-semibold text-gray-900 truncate max-w-[180px] sm:max-w-[300px] lg:max-w-md">
              {email.subject}
            </h1>
            <div className="flex items-center gap-1.5">
              <span className={`text-[10px] font-bold uppercase tracking-wider ${email.priority === 'high' ? 'text-red-500' : 'text-gray-400'}`}>
                {email.priority} priority
              </span>
              <span className="w-1 h-1 bg-gray-200 rounded-full hidden sm:block" />
              <span className="text-[10px] font-medium text-gray-400 uppercase hidden sm:inline">{email.category}</span>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-1 flex-wrap justify-end">
          <button
            onClick={onSuggestReply}
            disabled={suggesting}
            className="hidden sm:inline-flex items-center gap-2 px-3 py-2 rounded-lg text-gray-700 transition-all font-semibold text-xs border border-gray-200 hover:bg-gray-50 active:scale-95 disabled:opacity-50"
          >
            <Sparkles size={14} className={suggesting ? "animate-spin" : ""} />
            <span className="hidden md:inline">{suggesting ? "Analyzing…" : "Draft with AI"}</span>
          </button>
          <button
            onClick={onForward}
            className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 transition-all active:scale-95"
            title="Forward"
          >
            <Forward size={18} />
          </button>
          <button
            onClick={onArchive}
            className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 transition-all active:scale-95"
            title="Archive"
          >
            <Archive size={18} />
          </button>
          <button
            onClick={onDelete}
            className="p-2 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-600 transition-all active:scale-95"
            title="Delete"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8">
          {/* Sender & Meta Info */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 bg-gray-900 text-white rounded-2xl flex items-center justify-center font-bold text-lg shadow-sm shrink-0">
                {email.sender_name?.[0] || <Mail size={20} />}
              </div>
              <div className="min-w-0">
                <h2 className="font-semibold text-sm text-gray-900 truncate">{email.sender_name}</h2>
                <p className="text-xs text-gray-500 truncate">{email.sender_email}</p>
              </div>
            </div>
            <div className="text-right hidden sm:block shrink-0">
              <div className="flex items-center gap-1.5 text-gray-400 mb-1 justify-end">
                <Clock size={12} />
                <span className="text-[10px] font-bold uppercase">
                  {new Date(email.processed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <p className="text-[10px] text-gray-400 uppercase">
                {new Date(email.processed_at).toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' })}
              </p>
            </div>
          </div>

          {/* AI Suggested Response */}
          {suggestedReply && (
            <div className="bg-gray-50 border border-gray-200 rounded-2xl p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                <div className="space-y-3 flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-gray-700">
                    <Sparkles size={16} />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Suggested Response</span>
                  </div>
                  <div className="text-sm text-gray-700 leading-relaxed p-4 bg-white border border-gray-100 rounded-xl whitespace-pre-wrap break-words">
                    {suggestedReply}
                  </div>
                </div>
                <div className="flex sm:flex-col gap-2 shrink-0">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(suggestedReply);
                      alert("Copied!");
                    }}
                    className="p-2 bg-white border border-gray-200 rounded-xl text-gray-600 hover:border-gray-300 transition-all active:scale-95"
                    title="Copy"
                  >
                    <Copy size={16} />
                  </button>
                  <button
                    onClick={() => onSendReply(suggestedReply)}
                    className="p-2 bg-gray-900 text-white rounded-xl hover:bg-gray-800 transition-all active:scale-95"
                    title="Send Reply"
                  >
                    <Send size={16} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* AI Summary */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6">
            <div className="flex items-center gap-2 text-gray-500 mb-3">
              <Sparkles size={14} />
              <span className="text-[10px] font-bold uppercase tracking-wider">Summary</span>
            </div>
            <p className="text-sm text-gray-700 leading-relaxed italic">
              “{email.summary}”
            </p>
          </div>

          {/* Main Message Body */}
          <div className="pt-2 pb-8 px-1">
            <div className="h-1 w-8 bg-gray-300 rounded-full mb-6" />
            <div className="text-gray-700 leading-relaxed text-[15px] whitespace-pre-wrap break-words font-medium">
              {email.body}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile AI Reply button (floating) */}
      <div className="sm:hidden p-4 border-t border-gray-100 bg-white">
        <button
          onClick={onSuggestReply}
          disabled={suggesting}
          className="w-full bg-gray-900 text-white rounded-xl py-3 font-semibold text-sm flex items-center justify-center gap-2.5 active:scale-95 disabled:opacity-50"
        >
          <Sparkles size={16} className={suggesting ? "animate-spin" : ""} />
          {suggesting ? "Analyzing…" : "AI Reply"}
        </button>
      </div>
    </div>
  );
}
