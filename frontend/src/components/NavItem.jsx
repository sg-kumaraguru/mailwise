export default function NavItem({ icon, label, active, onClick, collapsed, count }) {
  const hasCount = typeof count === "number";

  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-all group relative ${
        active
          ? "bg-gray-100 text-gray-900 font-semibold"
          : "text-gray-500 hover:bg-gray-100 hover:text-gray-900"
      }`}
    >
      <div className={`shrink-0 ${active ? "text-gray-900" : "text-gray-400 group-hover:text-gray-600"}`}>
        {icon}
      </div>
      {!collapsed && <span className="text-xs font-medium">{label}</span>}
      {!collapsed && hasCount && count > 0 && (
        <span
          className={`ml-auto px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
            label === "Spam" && count > 0
              ? "bg-red-50 text-red-600"
              : active
              ? "bg-gray-200 text-gray-700"
              : "bg-gray-100 text-gray-500"
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}
