export default function SkillTag({ name, variant = 'default', className = '' }) {
  const variants = {
    default: 'bg-[#F0EAFF] text-[#635BFF] border-[#E0D5FF]',
    success: 'bg-green-50 text-[#16A34A] border-green-200',
    warning: 'bg-amber-50 text-[#F59E0B] border-amber-200',
    info: 'bg-blue-50 text-blue-600 border-blue-200',
    neutral: 'bg-gray-50 text-[#64748B] border-gray-200',
  };

  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${variants[variant] || variants.default} ${className}`}>
      {name}
    </span>
  );
}

