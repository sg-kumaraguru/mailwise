export default function LoadingPlaceholder() {
  return (
    <div className="space-y-3 max-w-5xl mx-auto py-10 animate-pulse">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-32 bg-gray-100 rounded-xl" />
      ))}
    </div>
  );
}
