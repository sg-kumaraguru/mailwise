import TaskCard from "./TaskCard";

export default function TasksView({ tasks, onComplete, onDelete, onUndo, onAdd }) {
  const pendingTasks = tasks.filter((t) => t.status === "pending");
  const completedTasks = tasks.filter((t) => t.status === "completed");

  return (
    <div className="space-y-10">
      <section>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold text-gray-800">Active</h2>
            <span className="bg-gray-900 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">{pendingTasks.length}</span>
          </div>
          <button onClick={onAdd} className="px-4 py-2 bg-gray-900 text-white text-xs font-semibold rounded-lg hover:bg-gray-800 transition-all">
            + New Task
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {pendingTasks.map((task) => (
            <TaskCard key={task.id} task={task} onComplete={onComplete} onDelete={onDelete} />
          ))}
          {pendingTasks.length === 0 && (
            <div className="col-span-full text-center py-20 border border-dashed border-gray-200 rounded-xl text-gray-400 text-sm">
              All tasks completed – great job!
            </div>
          )}
        </div>
      </section>

      {completedTasks.length > 0 && (
        <section className="pt-8 border-t border-gray-100">
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-6">Recently Finished</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 opacity-70">
            {completedTasks.map((task) => (
              <TaskCard key={task.id} task={task} onDelete={onDelete} onUndo={onUndo} isCompleted />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
