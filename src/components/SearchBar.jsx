import { useState, useRef, useEffect } from 'react';
import { Search, Briefcase, Sparkles, Compass, X, ArrowUpRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { demoJobs } from '../data/demoJobs';
import { demoAnalysis } from '../data/demoAnalysis';

const PAGES = [
  { name: 'Dashboard', path: '/dashboard', desc: 'Overview, stats & match summary' },
  { name: 'Resume Analyzer', path: '/resume-analyzer', desc: 'Upload PDF & parse skills with AI' },
  { name: 'Job Recommendation', path: '/job-recommendation', desc: 'Explore matched career opportunities' },
  { name: 'Skill Gap Analysis', path: '/skill-gap-analysis', desc: 'Compare skills across 20 target roles' },
  { name: 'Resume Suggestions', path: '/resume-suggestions', desc: 'AI resume intelligence & optimization' },
  { name: 'Analysis History', path: '/analysis-history', desc: 'Past resume scans & downloadable reports' },
  { name: 'My Profile', path: '/profile', desc: 'Personal details, education, skills & preferences' },
  { name: 'Help & Support', path: '/help', desc: 'FAQs, platform guides & support contact' },
];

export default function SearchBar() {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const wrapperRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const trimmed = query.trim().toLowerCase();

  const matchedPages = trimmed
    ? PAGES.filter(
        (p) =>
          p.name.toLowerCase().includes(trimmed) ||
          p.desc.toLowerCase().includes(trimmed)
      )
    : [];

  const matchedJobs = trimmed
    ? demoJobs
        .filter(
          (j) =>
            j.title.toLowerCase().includes(trimmed) ||
            j.company.toLowerCase().includes(trimmed) ||
            j.category.toLowerCase().includes(trimmed) ||
            j.requiredSkills.some((s) => s.toLowerCase().includes(trimmed))
        )
        .slice(0, 4)
    : [];

  const matchedSkills = trimmed
    ? demoAnalysis.skills.all
        .filter((s) => s.toLowerCase().includes(trimmed))
        .slice(0, 6)
    : [];

  const hasResults =
    matchedPages.length > 0 || matchedJobs.length > 0 || matchedSkills.length > 0;

  const handleSelect = (path) => {
    setIsOpen(false);
    setQuery('');
    navigate(path);
  };

  return (
    <div ref={wrapperRef} className="relative w-full max-w-xl">
      <div className="flex items-center gap-3 w-full h-11 px-4 rounded-full bg-white border border-[#E8EAF2] shadow-2xs focus-within:border-[#635BFF] focus-within:ring-3 focus-within:ring-[#635BFF]/12 transition-all">
        <Search className="w-4 h-4 text-[#64748B] shrink-0" />
        <input
          type="text"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          placeholder="Search jobs, skills or features..."
          aria-label="Search jobs, skills or features"
          className="w-full h-full bg-transparent text-[14px] text-[#172033] placeholder-[#64748B] font-medium focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setIsOpen(false);
            }}
            className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            aria-label="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Dropdown Search Results */}
      {isOpen && trimmed.length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl border border-[#E8EAF2] shadow-2xl z-50 overflow-hidden animate-fade-in max-h-[420px] overflow-y-auto">
          {!hasResults ? (
            <div className="p-6 text-center">
              <p className="text-sm font-semibold text-[#172033]">
                No matches found for &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs text-[#64748B] mt-1">
                Try searching for a job role (e.g., Data Analyst), skill (e.g., Python), or feature.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#F1F5F9]">
              {/* Application Pages */}
              {matchedPages.length > 0 && (
                <div className="p-3">
                  <div className="px-2.5 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-[#635BFF]" />
                    <span>Platform Features & Pages</span>
                  </div>
                  <div className="space-y-1">
                    {matchedPages.map((page) => (
                      <button
                        key={page.path}
                        type="button"
                        onClick={() => handleSelect(page.path)}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-[#F7F8FC] text-left transition-colors group cursor-pointer"
                      >
                        <div>
                          <div className="text-sm font-bold text-[#172033] group-hover:text-[#635BFF]">
                            {page.name}
                          </div>
                          <div className="text-xs text-[#64748B]">{page.desc}</div>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#635BFF]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Recommended Jobs */}
              {matchedJobs.length > 0 && (
                <div className="p-3">
                  <div className="px-2.5 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-[#635BFF]" />
                    <span>Recommended Jobs</span>
                  </div>
                  <div className="space-y-1">
                    {matchedJobs.map((job) => (
                      <button
                        key={job.id}
                        type="button"
                        onClick={() => handleSelect('/job-recommendation')}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-[#F7F8FC] text-left transition-colors group cursor-pointer"
                      >
                        <div>
                          <div className="text-sm font-bold text-[#172033] group-hover:text-[#635BFF]">
                            {job.title}
                          </div>
                          <div className="text-xs text-[#64748B]">
                            {job.company} • {job.location}
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {job.matchScore}% Match
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Identified Skills */}
              {matchedSkills.length > 0 && (
                <div className="p-3">
                  <div className="px-2.5 pb-2 text-[11px] font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#14B8A6]" />
                    <span>Skills & Competencies</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 px-2">
                    {matchedSkills.map((skill) => (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => handleSelect('/skill-gap-analysis')}
                        className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[#EEF2FF] text-[#635BFF] hover:bg-[#635BFF] hover:text-white transition-colors cursor-pointer"
                      >
                        {skill}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
