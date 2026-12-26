export default function LoadingState({ message = 'Loading...', className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center py-12 ${className}`}>
      <div className="relative w-16 h-16 mb-4">
        <div className="absolute inset-0 rounded-full border-4 border-[#E8EAF2]" />
        <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-[#635BFF] animate-spin" />
      </div>
      <p className="text-[#64748B] text-sm font-medium">{message}</p>
    </div>
  );
}

