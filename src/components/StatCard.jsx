import { TrendingUp, TrendingDown } from 'lucide-react';

export default function StatCard({ icon: Icon, title, value, trend, trendUp, color, bgColor }) {
  return (
    <div className="bg-white rounded-xl border border-[#E8EAF2] p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-11 h-11 rounded-lg flex items-center justify-center ${bgColor || 'bg-purple-50'}`}>
            <Icon className={`w-5 h-5 ${color || 'text-[#635BFF]'}`} />
          </div>
          <div>
            <p className="text-[#64748B] text-xs font-medium">{title}</p>
            <p className="text-2xl font-bold text-[#172033] mt-0.5">{value}</p>
          </div>
        </div>
        {trend && (
          <div className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${
            trendUp ? 'text-[#16A34A] bg-green-50' : 'text-red-600 bg-red-50'
          }`}>
            {trendUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {trend}
          </div>
        )}
      </div>
    </div>
  );
}

