import React, { useRef, useEffect } from "react";
import { Sparkles, Send, Mail, Trash2, User, Bot } from "lucide-react";

export default function ChatView({ query, setQuery, history, onSend, onClear, loading }) {
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history, loading]);

  return (
    <div className="w-full h-full flex flex-col bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden animate-in fade-in duration-500">
      <div className="px-5 py-3 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-gray-900 rounded-lg flex items-center justify-center text-white">
            <Sparkles size={14} />
          </div>
          <h3 className="text-xs font-semibold text-gray-900 uppercase tracking-tight">Assistant</h3>
        </div>
        {history.length > 0 && (
          <button onClick={onClear} className="flex items-center gap-1.5 text-[10px] font-semibold text-gray-400 hover:text-red-500 transition-colors">
            <Trash2 size={12} /> Clear
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6 scrollbar-thin">
        {history.length === 0 && !loading && (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-400 border border-gray-200">
              <Sparkles size={32} />
            </div>
            <h3 className="text-base font-semibold text-gray-900">How can I help?</h3>
            <p className="text-gray-500 text-xs max-w-sm mx-auto">
              Ask about emails, projects, or draft replies.
            </p>
          </div>
        )}

        {history.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
            <div className={`flex gap-3 max-w-[85%] ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
              <div className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center border ${
                msg.role === "user" ? "bg-gray-900 border-gray-800 text-white" : "bg-gray-50 border-gray-200 text-gray-600"
              }`}>
                {msg.role === "user" ? <User size={14} /> : <Bot size={14} />}
              </div>
              <div className="space-y-2">
                <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm ${
                  msg.role === "user" ? "bg-gray-900 text-white rounded-tr-none" : "bg-white border border-gray-200 text-gray-700 rounded-tl-none"
                }`}>
                  {msg.content.split("\n").map((line, idx) => (
                    <React.Fragment key={idx}>
                      {line}
                      {idx < msg.content.split("\n").length - 1 && <br />}
                    </React.Fragment>
                  ))}
                </div>
                {msg.sources && msg.sources.length > 0 && (
                  <div className="flex gap-2 flex-wrap mt-2 ml-1">
                    {msg.sources.map((s, idx) => (
                      <div key={idx} className="bg-gray-50 border border-gray-200 px-2 py-1 rounded-md text-[10px] font-semibold text-gray-600">
                        <Mail size={10} className="inline mr-1 text-gray-400" />
                        {s.subject || "Reference"}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start animate-in fade-in duration-300">
            <div className="flex gap-3 max-w-[85%]">
              <div className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center bg-gray-50 border border-gray-200 text-gray-600">
                <Bot size={14} className="animate-bounce" />
              </div>
              <div className="bg-white border border-gray-200 px-4 py-3 rounded-2xl rounded-tl-none flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" />
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-75" />
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-150" />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 bg-gray-50/50 border-t border-gray-100">
        <form onSubmit={onSend} className="relative max-w-3xl mx-auto">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={loading}
            className="w-full bg-white border border-gray-200 rounded-xl pl-5 pr-12 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-900 transition-all disabled:opacity-50 font-medium placeholder:text-gray-400 shadow-sm"
            placeholder="Message your assistant…"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="absolute right-2 top-2 p-2 bg-gray-900 text-white rounded-lg flex items-center justify-center hover:bg-gray-800 transition-all disabled:opacity-30"
          >
            <Send size={16} className="group-active:scale-90 transition-transform" />
          </button>
        </form>
        <p className="text-[10px] text-center text-gray-400 mt-2 font-medium">
          AI can make mistakes. Verify important information.
        </p>
      </div>
    </div>
  );
}
