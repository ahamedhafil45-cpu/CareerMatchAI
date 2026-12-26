export default function ProgressChart({ value = 0, max = 100, label, color = '#635BFF', height = 8 }) {
  const percentage = Math.min((value / max) * 100, 100);

  return (
    <div className="w-full">
      {label && (
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-sm text-[#172033] font-medium">{label}</span>
          <span className="text-sm text-[#64748B] font-medium">{Math.round(percentage)}%</span>
        </div>
      )}
      <div className="w-full bg-[#F0F0F5] rounded-full overflow-hidden" style={{ height }}>
        <div
          className="rounded-full transition-all duration-1000 ease-out animate-progress"
          style={{ width: `${percentage}%`, height: '100%', backgroundColor: color }}
        />
      </div>
    </div>
  );
}

