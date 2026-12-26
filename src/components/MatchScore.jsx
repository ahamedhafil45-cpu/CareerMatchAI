import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

export default function MatchScore({ score = 0, size = 160, label = 'Match', status, description, className = '' }) {
  const data = [
    { value: score },
    { value: 100 - score },
  ];

  const getColor = (s) => {
    if (s >= 85) return '#16A34A';
    if (s >= 70) return '#635BFF';
    if (s >= 50) return '#F59E0B';
    return '#EF4444';
  };

  const color = getColor(score);

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <div className="relative" style={{ width: size, height: size }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={size * 0.35}
              outerRadius={size * 0.45}
              startAngle={90}
              endAngle={-270}
              dataKey="value"
              stroke="none"
            >
              <Cell fill={color} />
              <Cell fill="#F0F0F5" />
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold" style={{ color }}>{score}%</span>
          <span className="text-xs text-[#64748B]">{label}</span>
        </div>
      </div>
      {status && (
        <p className="mt-2 font-semibold text-[#16A34A] text-sm">{status}</p>
      )}
      {description && (
        <p className="text-[#64748B] text-xs text-center mt-1">{description}</p>
      )}
    </div>
  );
}

