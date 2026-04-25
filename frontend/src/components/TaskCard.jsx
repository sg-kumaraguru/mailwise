import { CheckSquare, Trash2, RefreshCw } from "lucide-react";

export default function TaskCard({ task, onComplete, onDelete, onUndo, isCompleted }) {
  return (
    <div
      className={`bg-white border rounded-xl transition-all shadow-sm group ${
        isCompleted ? "border-gray-100 bg-gray-50/50 opacity-60" : "border-gray-200 hover:border-gray-400"
      }`}
    >
      <div className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className={`p-1.5 rounded-lg ${isCompleted ? "bg-gray-100 text-gray-400" : "bg-gray-50 text-gray-600"}`}>
            <CheckSquare size={16} />
          </div>
          <div className="flex items-center gap-2">
            {!isCompleted && (
              <span
                className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                  task.priority === "high" ? "bg-red-50 text-red-600 border border-red-100" : "bg-gray-100 text-gray-500"
                }`}
              >
                {task.priority || "medium"}
              </span>
            )}
            <button
              onClick={() => onDelete(task.id)}
              className="p-1 text-gray-300 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
        <h4
          className={`font-semibold text-gray-900 mb-1.5 text-sm leading-snug ${
            isCompleted ? "line-through text-gray-400" : ""
          }`}
        >
          {task.title}
        </h4>
        <p className="text-xs text-gray-500 mb-4 line-clamp-2 leading-relaxed">{task.description}</p>

        {!isCompleted && task.deadline && (
          <div className="flex items-center gap-1.5 mb-3 text-[10px] font-semibold text-gray-600 bg-gray-50 px-2 py-1 rounded-lg w-fit border border-gray-100">
            <RefreshCw size={10} /> {task.deadline}
          </div>
        )}

        {isCompleted ? (
          <button
            onClick={() => onUndo(task.id)}
            className="w-full py-1.5 bg-white text-gray-500 text-[10px] font-bold rounded-lg border border-gray-200 hover:bg-gray-50 transition-all"
          >
            Restore
          </button>
        ) : (
          <button
            onClick={() => onComplete(task.id)}
            className="w-full py-1.5 bg-gray-900 text-white text-[10px] font-bold rounded-lg hover:bg-gray-800 transition-all"
          >
            Mark Done
          </button>
        )}
      </div>
    </div>
  );
}
