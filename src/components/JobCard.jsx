import { Bookmark, MapPin, Clock, ArrowRight } from 'lucide-react';
import SkillTag from './SkillTag';

export default function JobCard({ job, onViewDetails, onSave, compact = false }) {
  const getScoreColor = (score) => {
    if (score >= 90) return 'text-[#16A34A]';
    if (score >= 75) return 'text-[#635BFF]';
    if (score >= 60) return 'text-[#F59E0B]';
    return 'text-[#64748B]';
  };

  const getScoreBg = (score) => {
    if (score >= 90) return 'bg-green-50';
    if (score >= 75) return 'bg-purple-50';
    if (score >= 60) return 'bg-amber-50';
    return 'bg-gray-50';
  };

  if (compact) {
    return (
      <div className="flex items-start gap-4 p-4 border border-[#E8EAF2] rounded-xl hover:shadow-sm transition-shadow">
        <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center shrink-0">
          <span className="text-[#635BFF] text-lg font-bold">{`</>`}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="font-semibold text-[#172033] text-sm">{job.title}</h4>
              <p className="text-[#64748B] text-xs mt-0.5">{job.company}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-sm font-bold ${getScoreColor(job.matchScore)}`}>
                {job.matchScore}% Match
              </span>
              <button
                onClick={() => onSave?.(job.id)}
                className="p-1 hover:bg-gray-100 rounded transition-colors"
              >
                <Bookmark className={`w-4 h-4 ${job.saved ? 'fill-[#635BFF] text-[#635BFF]' : 'text-[#64748B]'}`} />
              </button>
            </div>
          </div>
          <div className="flex items-center gap-3 mt-2">
            <span className="flex items-center gap-1 text-xs text-[#64748B]">
              <MapPin className="w-3 h-3" /> {job.location}
            </span>
            <span className="flex items-center gap-1 text-xs text-[#64748B]">
              <Clock className="w-3 h-3" /> {job.type}
            </span>
          </div>
          {job.description && (
            <p className="text-xs text-[#64748B] mt-2 line-clamp-2">{job.description}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-[#E8EAF2] p-6 shadow-sm hover:shadow-md transition-all">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center">
            <span className="text-[#635BFF] text-xl font-bold">{`</>`}</span>
          </div>
          <div>
            <h3 className="font-semibold text-[#172033]">{job.title}</h3>
            <p className="text-[#64748B] text-sm">{job.company}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className={`px-3 py-1.5 rounded-full ${getScoreBg(job.matchScore)}`}>
            <span className={`text-sm font-bold ${getScoreColor(job.matchScore)}`}>
              {job.matchScore}% Match
            </span>
          </div>
          <button
            onClick={() => onSave?.(job.id)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <Bookmark className={`w-5 h-5 ${job.saved ? 'fill-[#635BFF] text-[#635BFF]' : 'text-[#64748B]'}`} />
          </button>
        </div>
      </div>

      <p className="text-sm text-[#64748B] mb-4 line-clamp-2">{job.description}</p>

      <div className="flex items-center gap-4 mb-4 text-sm text-[#64748B]">
        <span className="flex items-center gap-1.5">
          <MapPin className="w-4 h-4" /> {job.location}
        </span>
        <span className="flex items-center gap-1.5">
          <Clock className="w-4 h-4" /> {job.type}
        </span>
      </div>

      <div className="mb-4">
        <p className="text-xs text-[#64748B] mb-2 font-medium">Required Skills</p>
        <div className="flex flex-wrap gap-1.5">
          {job.requiredSkills?.slice(0, 5).map((skill) => (
            <SkillTag key={skill} name={skill} />
          ))}
          {job.requiredSkills?.length > 5 && (
            <span className="text-xs text-[#64748B] px-2 py-1">+{job.requiredSkills.length - 5} more</span>
          )}
        </div>
      </div>

      <button
        onClick={() => onViewDetails?.(job)}
        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-[#635BFF] text-[#635BFF] rounded-lg font-medium text-sm hover:bg-[#635BFF] hover:text-white transition-colors"
      >
        View Details <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}

