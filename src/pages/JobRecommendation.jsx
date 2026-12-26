import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BriefcaseBusiness,
  Search,
  MapPin,
  Clock,
  Bookmark,
  Check,
  X,
  Building2,
  CheckCircle2,
  AlertCircle,
  ArrowUpRight,
  GraduationCap,
  SlidersHorizontal,
  Sparkles,
  Loader2
} from 'lucide-react';
import {
  getRecommendations,
  getJobs,
  getJobMatchScore,
  loadLatestUserAnalysis,
} from '../services/api';

const LOCATIONS_POOL = ['Remote', 'Hybrid', 'New York, NY', 'San Francisco, CA', 'Austin, TX'];

function mapBackendJobToUi(job, idx = 0) {
  const matched = job.matched_skills || [];
  const missing = job.missing_skills || [];
  const required =
    Array.isArray(job.required_skills) && job.required_skills.length > 0
      ? job.required_skills
      : [...matched, ...missing];

  const minExp = Number(job.years_required ?? job.min_years_experience ?? 2);
  let expLevel = 'Mid Level (2–4 yrs)';
  if (minExp <= 1) expLevel = 'Entry Level (0–2 yrs)';
  else if (minExp >= 5) expLevel = 'Senior Level (5+ yrs)';

  const categoryLabel = job.category || 'INFORMATION-TECHNOLOGY';
  const matchScore = Math.round(job.match_score_percentage ?? 75);
  const location = LOCATIONS_POOL[idx % LOCATIONS_POOL.length];

  return {
    id: job.job_id || `job_${idx}`,
    title: job.job_title || 'Recommended Career Role',
    company: `${categoryLabel.replace(/-/g, ' ')} Enterprise Partner`,
    category: categoryLabel,
    location,
    experienceLevel: expLevel,
    minYearsExperience: minExp,
    type: 'Full-Time',
    salary: minExp >= 5 ? '$135,000 – $175,000' : minExp <= 1 ? '$80,000 – $105,000' : '$105,000 – $140,000',
    postedDate: 'Active Listing',
    matchScore,
    mlMatchTier: job.ml_match_tier || (matchScore >= 75 ? 'strong_positive' : 'moderate_match'),
    scoreBreakdown: job.component_breakdown || job.score_breakdown || null,
    matchedSkills: matched,
    missingSkills: missing,
    requiredSkills: required.length > 0 ? required : ['domain expertise', 'problem solving'],
    description:
      job.description_excerpt ||
      job.description_snippet ||
      `Seeking a skilled ${job.job_title} in the ${categoryLabel} domain with strong proficiency in ${required
        .slice(0, 5)
        .join(', ')}.`,
    fullDescription:
      job.description_excerpt ||
      job.description_snippet ||
      `This ${job.job_title} role (${categoryLabel}) evaluates candidates on ${required.join(
        ', '
      )}. Ranked dynamically by CareerMatch AI based on your extracted resume skills and experience alignment.`,
    saved: false,
  };
}

export default function JobRecommendation() {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeResumeInfo, setActiveResumeInfo] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [selectedLevel, setSelectedLevel] = useState('All Levels');
  const [selectedLocation, setSelectedLocation] = useState('All Locations');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [liveMatchDetails, setLiveMatchDetails] = useState(null);
  const [isScoringJob, setIsScoringJob] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2800);
  };

  const fetchRecommendedJobs = useCallback(async () => {
    setIsLoading(true);
    try {
      const latest = await loadLatestUserAnalysis();
      if (latest && latest.skills?.all_skills?.length > 0) {
        setActiveResumeInfo({
          filename: latest.filename || 'Uploaded_Resume.pdf',
          predictedRole: latest.classification?.predicted_career_role || 'Data Scientist',
          predictedDomain: latest.classification?.predicted_macro_domain || 'INFORMATION-TECHNOLOGY',
          skills: latest.skills.all_skills,
          yearsExperience: latest.file_metadata?.estimated_years_experience || 2.0,
        });

        const recRes = await getRecommendations({
          skills: latest.skills.all_skills,
          resume_text: latest.resume_text || '',
          predicted_role: latest.classification?.predicted_career_role || 'Data Scientist',
          predicted_domain: latest.classification?.predicted_macro_domain || 'INFORMATION-TECHNOLOGY',
          years_experience: latest.file_metadata?.estimated_years_experience || 2.0,
          top_k: 24,
        });
        const mapped = (recRes?.recommendations || []).map((j, i) => mapBackendJobToUi(j, i));
        setJobs(mapped);
      } else {
        setActiveResumeInfo(null);
        const catRes = await getJobs({ limit: 24 });
        const mapped = (catRes?.jobs || []).map((j, i) =>
          mapBackendJobToUi(
            {
              ...j,
              match_score_percentage: 0,
              matched_skills: [],
              missing_skills: j.required_skills || [],
            },
            i
          )
        );
        setJobs(mapped);
      }
    } catch {
      setJobs([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecommendedJobs();
    const onUpdate = () => fetchRecommendedJobs();
    window.addEventListener('analysisUpdated', onUpdate);
    return () => window.removeEventListener('analysisUpdated', onUpdate);
  }, [fetchRecommendedJobs]);

  const handleOpenJobModal = async (job) => {
    setSelectedJob(job);
    setLiveMatchDetails(null);
    if (activeResumeInfo?.skills?.length > 0) {
      setIsScoringJob(true);
      try {
        const scoreRes = await getJobMatchScore({
          candidate_skills: activeResumeInfo.skills,
          years_experience: activeResumeInfo.yearsExperience || 2.0,
          candidate_domain: activeResumeInfo.predictedDomain || 'INFORMATION-TECHNOLOGY',
          job_id: String(job.id),
          job_title: job.title,
          job_description: job.fullDescription,
          job_required_skills: job.requiredSkills,
        });
        setLiveMatchDetails(scoreRes);
      } catch {
        setLiveMatchDetails(null);
      } finally {
        setIsScoringJob(false);
      }
    }
  };

  const handleToggleSave = (id) => {
    setJobs((prev) =>
      prev.map((job) => {
        if (job.id === id) {
          const nextSaved = !job.saved;
          triggerToast(
            nextSaved
              ? `Saved "${job.title}" to your bookmarked jobs`
              : `Removed "${job.title}" from saved jobs`
          );
          return { ...job, saved: nextSaved };
        }
        return job;
      })
    );
    if (selectedJob && selectedJob.id === id) {
      setSelectedJob((prev) => ({ ...prev, saved: !prev.saved }));
    }
  };

  const availableCategories = useMemo(() => {
    const cats = new Set(jobs.map((j) => j.category).filter(Boolean));
    return ['All Categories', ...Array.from(cats)];
  }, [jobs]);

  const availableLevels = useMemo(() => {
    const lvls = new Set(jobs.map((j) => j.experienceLevel).filter(Boolean));
    return ['All Levels', ...Array.from(lvls)];
  }, [jobs]);

  const availableLocations = useMemo(() => {
    const locs = new Set(jobs.map((j) => j.location).filter(Boolean));
    return ['All Locations', ...Array.from(locs)];
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        job.title.toLowerCase().includes(q) ||
        job.company.toLowerCase().includes(q) ||
        job.requiredSkills.some((s) => s.toLowerCase().includes(q));

      const matchesCategory =
        selectedCategory === 'All Categories' || job.category === selectedCategory;

      const matchesLevel =
        selectedLevel === 'All Levels' || job.experienceLevel === selectedLevel;

      const matchesLocation =
        selectedLocation === 'All Locations' || job.location === selectedLocation;

      const matchesSaved = !showSavedOnly || job.saved;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesLevel &&
        matchesLocation &&
        matchesSaved
      );
    });
  }, [jobs, searchQuery, selectedCategory, selectedLevel, selectedLocation, showSavedOnly]);

  const savedCount = jobs.filter((j) => j.saved).length;

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All Categories');
    setSelectedLevel('All Levels');
    setSelectedLocation('All Locations');
    setShowSavedOnly(false);
  };

  return (
    <div className="space-y-6 pb-12 font-sans animate-fade-in">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-[#172033] text-white px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-2.5 text-sm font-semibold animate-fade-in border border-white/10">
          <Check className="w-4 h-4 text-[#14B8A6]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1.5">
            <span className="p-2.5 rounded-xl bg-[#EEF2FF] text-[#635BFF] shadow-2xs">
              <BriefcaseBusiness className="w-6 h-6" />
            </span>
            <h1 className="text-[26px] sm:text-[30px] font-extrabold text-[#172033] tracking-tight">
              AI Job Recommendations
            </h1>
          </div>
          <p className="text-[15px] text-[#64748B] max-w-2xl leading-relaxed">
            Personalized career opportunities ranked by your resume skill compatibility and career trajectory.
          </p>
        </div>

        {/* Saved Jobs Toggle Button */}
        <button
          type="button"
          onClick={() => setShowSavedOnly(!showSavedOnly)}
          className={`self-start md:self-auto h-11 px-5 rounded-xl font-bold text-[14px] flex items-center gap-2.5 border transition-all cursor-pointer ${
            showSavedOnly
              ? 'bg-[#635BFF] text-white border-[#635BFF] shadow-md shadow-[#635BFF]/25'
              : 'bg-white text-[#172033] border-[#E8EAF2] hover:border-[#635BFF]/40 shadow-2xs'
          }`}
        >
          <Bookmark className={`w-4 h-4 ${showSavedOnly ? 'fill-current' : 'text-[#635BFF]'}`} />
          <span>Saved Jobs ({savedCount})</span>
        </button>
      </div>

      {/* Active Resume Context Banner */}
      {activeResumeInfo ? (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-[#EEF2FF] via-white to-[#F5F3FF] border border-[#E0E7FF] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#635BFF] text-white">
              Live ML Ranking
            </span>
            <p className="text-sm text-[#172033] font-medium">
              Ranked for <strong className="font-bold">{activeResumeInfo.filename}</strong> • Predicted Role:{' '}
              <strong className="text-[#635BFF]">{activeResumeInfo.predictedRole}</strong> ({activeResumeInfo.skills.length} skills extracted)
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/resume-analyzer')}
            className="text-xs font-bold text-[#635BFF] hover:underline cursor-pointer"
          >
            Upload Different Resume →
          </button>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-amber-900 font-medium">
            Showing general job catalog from the backend corpus. Upload your PDF resume in the <strong>Resume Analyzer</strong> to compute personalized match scores!
          </p>
          <button
            type="button"
            onClick={() => navigate('/resume-analyzer')}
            className="px-4 py-2 rounded-xl bg-[#635BFF] text-white text-xs font-bold cursor-pointer"
          >
            Analyze Resume Now
          </button>
        </div>
      )}

      {/* ENLARGED SEARCH & FILTER CONTROLS BAR */}
      <div className="card-premium p-5 sm:p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 items-center">
          {/* 1. Search Jobs Input */}
          <div className="lg:col-span-4">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B] mb-1.5">
              Search Jobs
            </label>
            <div className="flex items-center gap-3 w-full h-12 px-4 rounded-xl bg-[#F7F8FC] border border-[#E8EAF2] focus-within:bg-white focus-within:border-[#635BFF] focus-within:ring-3 focus-within:ring-[#635BFF]/15 transition-all">
              <Search className="w-5 h-5 text-[#64748B] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search job title, company or skill..."
                className="w-full h-full bg-transparent text-[15px] text-[#172033] placeholder-[#64748B] font-medium focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* 2. All Categories Dropdown */}
          <div className="lg:col-span-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B] mb-1.5">
              Job Category
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full h-12 px-4 rounded-xl bg-[#F7F8FC] border border-[#E8EAF2] text-[15px] text-[#172033] font-semibold focus:bg-white focus:outline-none focus:border-[#635BFF] focus:ring-3 focus:ring-[#635BFF]/15 transition-all cursor-pointer"
            >
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* 3. All Levels Dropdown */}
          <div className="lg:col-span-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B] mb-1.5">
              Experience Level
            </label>
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="w-full h-12 px-4 rounded-xl bg-[#F7F8FC] border border-[#E8EAF2] text-[15px] text-[#172033] font-semibold focus:bg-white focus:outline-none focus:border-[#635BFF] focus:ring-3 focus:ring-[#635BFF]/15 transition-all cursor-pointer"
            >
              {availableLevels.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          {/* 4. All Locations Dropdown */}
          <div className="lg:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B] mb-1.5">
              Location
            </label>
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-full h-12 px-4 rounded-xl bg-[#F7F8FC] border border-[#E8EAF2] text-[15px] text-[#172033] font-semibold focus:bg-white focus:outline-none focus:border-[#635BFF] focus:ring-3 focus:ring-[#635BFF]/15 transition-all cursor-pointer"
            >
              {availableLocations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active filter bar summary */}
        <div className="mt-4 pt-3.5 border-t border-[#E8EAF2] flex flex-wrap items-center justify-between gap-2 text-sm">
          <div className="text-[#64748B] font-medium">
            Showing <strong className="text-[#172033] font-bold">{filteredJobs.length}</strong> of{' '}
            <strong className="text-[#172033] font-bold">{jobs.length}</strong> AI-matched roles
          </div>

          {(searchQuery ||
            selectedCategory !== 'All Categories' ||
            selectedLevel !== 'All Levels' ||
            selectedLocation !== 'All Locations' ||
            showSavedOnly) && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-sm font-bold text-[#635BFF] hover:underline cursor-pointer"
            >
              Reset All Filters
            </button>
          )}
        </div>
      </div>

      {/* LOADING STATE */}
      {isLoading ? (
        <div className="card-premium p-12 text-center space-y-3">
          <Loader2 className="w-8 h-8 text-[#635BFF] animate-spin mx-auto" />
          <p className="text-sm font-bold text-[#172033]">
            Ranking 1,197 indexed jobs against your resume skills...
          </p>
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="card-premium p-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#EEF2FF] text-[#635BFF] flex items-center justify-center mx-auto">
            <SlidersHorizontal className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-extrabold text-[#172033]">No Matching Jobs Found</h3>
            <p className="text-sm text-[#64748B] max-w-md mx-auto">
              Try clearing your search query or adjusting the category, experience level, or location filters.
            </p>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="h-11 px-6 rounded-xl bg-[#635BFF] hover:bg-[#4F46E5] text-white text-sm font-bold shadow-md shadow-[#635BFF]/25 transition-all cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredJobs.map((job) => {
            const isHighMatch = job.matchScore >= 75;
            return (
              <div
                key={job.id}
                className="card-premium p-6 flex flex-col justify-between hover:border-[#635BFF]/40 transition-all group"
              >
                <div>
                  {/* Card Top Header */}
                  <div className="flex items-start justify-between gap-3 mb-3.5">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#EEF2FF] to-[#E0E7FF] text-[#635BFF] font-extrabold text-base flex items-center justify-center shrink-0 border border-indigo-100 shadow-2xs">
                        {`</>`}
                      </div>
                      <div className="min-w-0">
                        <h2
                          onClick={() => handleOpenJobModal(job)}
                          className="text-[19px] sm:text-[20px] font-extrabold text-[#172033] group-hover:text-[#635BFF] leading-snug transition-colors cursor-pointer"
                        >
                          {job.title}
                        </h2>
                        <p className="text-[14px] font-semibold text-[#64748B] flex items-center gap-1.5 mt-0.5">
                          <Building2 className="w-4 h-4 text-[#635BFF] shrink-0" />
                          <span className="truncate">{job.company}</span>
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleSave(job.id)}
                      aria-label={job.saved ? 'Remove from saved jobs' : 'Save job'}
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                        job.saved
                          ? 'bg-[#EEF2FF] border-[#635BFF]/30 text-[#635BFF]'
                          : 'bg-white border-[#E8EAF2] text-[#64748B] hover:text-[#172033] hover:bg-slate-50'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${job.saved ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  {/* Match Badge & Meta Pills */}
                  <div className="flex flex-wrap items-center gap-2 mb-4">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-extrabold border ${
                        isHighMatch
                          ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
                          : 'bg-[#EEF2FF] text-[#635BFF] border-indigo-200'
                      }`}
                    >
                      {job.matchScore}% Match
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#F7F8FC] border border-[#E8EAF2] text-xs font-semibold text-[#475569] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#14B8A6]" />
                      {job.location}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#F7F8FC] border border-[#E8EAF2] text-xs font-semibold text-[#475569] flex items-center gap-1">
                      <GraduationCap className="w-3.5 h-3.5 text-[#635BFF]" />
                      {job.experienceLevel}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#F7F8FC] border border-[#E8EAF2] text-xs font-semibold text-[#475569] flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#8B5CF6]" />
                      {job.type}
                    </span>
                  </div>

                  {/* Short Description */}
                  <p className="text-[14px] text-[#475569] leading-relaxed mb-4 line-clamp-2">
                    {job.description}
                  </p>

                  {/* Matched Skills vs Missing Skills */}
                  <div className="space-y-3 mb-5 pt-3 border-t border-[#E8EAF2]">
                    <div>
                      <span className="text-xs font-bold text-[#172033] flex items-center gap-1.5 mb-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                        Matched Skills ({job.matchedSkills.length})
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {job.matchedSkills.length > 0 ? (
                          job.matchedSkills.slice(0, 6).map((skill) => (
                            <span
                              key={skill}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200"
                            >
                              {skill}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-[#64748B]">Analyze resume to view matched skills</span>
                        )}
                      </div>
                    </div>

                    {job.missingSkills?.length > 0 && (
                      <div>
                        <span className="text-xs font-bold text-[#172033] flex items-center gap-1.5 mb-1.5">
                          <AlertCircle className="w-3.5 h-3.5 text-[#F59E0B]" />
                          Missing / Required Skills ({job.missingSkills.length})
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {job.missingSkills.slice(0, 5).map((skill) => (
                            <span
                              key={skill}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2.5 pt-3 border-t border-[#E8EAF2]">
                  <button
                    type="button"
                    onClick={() => handleToggleSave(job.id)}
                    className={`h-11 px-4 rounded-xl border text-sm font-bold transition-all cursor-pointer ${
                      job.saved
                        ? 'border-[#635BFF] bg-[#EEF2FF] text-[#635BFF]'
                        : 'border-[#E8EAF2] bg-white text-[#475569] hover:text-[#172033] hover:bg-slate-50'
                    }`}
                  >
                    {job.saved ? 'Saved' : 'Save Job'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenJobModal(job)}
                    className="flex-1 h-11 px-5 rounded-xl bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] hover:opacity-95 text-white text-sm font-bold shadow-md shadow-[#635BFF]/20 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <span>View Details</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* JOB DETAILS MODAL (with Live Feature 3 Match Score Breakdown) */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#0F172A]/60 backdrop-blur-xs animate-fade-in"
            onClick={() => setSelectedJob(null)}
          />
          <div className="relative z-10 bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 border border-[#E8EAF2] shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto animate-fade-in">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-[#16A34A] border border-emerald-200 text-xs font-extrabold">
                    {liveMatchDetails?.match_score_percentage ?? selectedJob.matchScore}% AI Match
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#EEF2FF] text-[#635BFF] text-xs font-bold">
                    {selectedJob.category}
                  </span>
                  {(liveMatchDetails?.ml_match_tier || selectedJob.mlMatchTier) && (
                    <span className="px-3 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200 text-xs font-bold">
                      Tier: {liveMatchDetails?.ml_match_tier || selectedJob.mlMatchTier}
                    </span>
                  )}
                </div>
                <h2 className="text-2xl font-extrabold text-[#172033]">
                  {selectedJob.title}
                </h2>
                <p className="text-[15px] font-semibold text-[#64748B]">
                  {selectedJob.company} • {selectedJob.location} • {selectedJob.experienceLevel}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#172033] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#F7F8FC] border border-[#E8EAF2]">
                <span className="text-xs font-bold text-[#64748B] block">Salary Range</span>
                <strong className="text-sm font-extrabold text-[#172033] mt-0.5 block">
                  {selectedJob.salary}
                </strong>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#F7F8FC] border border-[#E8EAF2]">
                <span className="text-xs font-bold text-[#64748B] block">Employment Type</span>
                <strong className="text-sm font-extrabold text-[#172033] mt-0.5 block">
                  {selectedJob.type}
                </strong>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#F7F8FC] border border-[#E8EAF2]">
                <span className="text-xs font-bold text-[#64748B] block">Status</span>
                <strong className="text-sm font-extrabold text-[#172033] mt-0.5 block">
                  {selectedJob.postedDate}
                </strong>
              </div>
            </div>

            {/* Live Feature 3 Match Score Breakdown */}
            {isScoringJob ? (
              <div className="p-4 rounded-2xl bg-[#F7F8FC] border border-[#E8EAF2] flex items-center gap-2.5 text-xs font-semibold text-[#635BFF]">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Computing calibrated ML Job Match Score breakdown...</span>
              </div>
            ) : (liveMatchDetails?.component_scores || liveMatchDetails?.score_breakdown) ? (
              (() => {
                const breakdown = liveMatchDetails.component_scores || liveMatchDetails.score_breakdown;
                return (
                  <div className="p-4 rounded-2xl bg-[#F7F8FC] border border-[#E8EAF2] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#635BFF] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" /> Calibrated Job Match Score Breakdown
                      </span>
                      <span className="text-xs font-bold text-[#172033]">
                        Overall: {liveMatchDetails.match_score_percentage}%
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-white border border-[#E8EAF2]">
                        <span className="text-[#64748B] block">Skill Overlap</span>
                        <strong className="text-[#172033] font-bold">
                          {breakdown.skill_coverage_percentage ?? breakdown.skill_coverage_pct ?? 0}%
                        </strong>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white border border-[#E8EAF2]">
                        <span className="text-[#64748B] block">Text Similarity</span>
                        <strong className="text-[#172033] font-bold">
                          {breakdown.semantic_similarity_percentage ?? breakdown.tfidf_cosine_percentage ?? breakdown.semantic_similarity_pct ?? 0}%
                        </strong>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white border border-[#E8EAF2]">
                        <span className="text-[#64748B] block">Domain Fit</span>
                        <strong className="text-[#172033] font-bold">
                          {breakdown.domain_alignment_percentage ?? breakdown.domain_alignment_pct ?? 0}%
                        </strong>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white border border-[#E8EAF2]">
                        <span className="text-[#64748B] block">Experience Fit</span>
                        <strong className="text-[#172033] font-bold">
                          {breakdown.experience_alignment_percentage ?? breakdown.experience_alignment_pct ?? 0}%
                        </strong>
                      </div>
                    </div>
                    <p className="text-[11px] text-[#64748B] leading-relaxed">
                      {liveMatchDetails.disclaimer}
                    </p>
                  </div>
                );
              })()
            ) : null}

            <div>
              <h3 className="text-base font-bold text-[#172033] mb-2">Role Overview</h3>
              <p className="text-[15px] text-[#475569] leading-relaxed">
                {selectedJob.fullDescription || selectedJob.description}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200">
                <h4 className="text-sm font-bold text-emerald-900 mb-2.5 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Your Matched Skills ({selectedJob.matchedSkills.length})
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedJob.matchedSkills.map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 rounded-lg bg-white text-emerald-800 border border-emerald-200 text-xs font-bold"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200">
                <h4 className="text-sm font-bold text-amber-900 mb-2.5 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  Skills to Strengthen ({selectedJob.missingSkills.length})
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedJob.missingSkills.map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 rounded-lg bg-white text-amber-800 border border-amber-200 text-xs font-bold"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-bold text-[#172033] mb-2">All Required Skills</h4>
              <div className="flex flex-wrap gap-2">
                {selectedJob.requiredSkills.map((s) => (
                  <span
                    key={s}
                    className="px-3 py-1 rounded-xl bg-[#EEF2FF] text-[#635BFF] text-xs font-bold"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E8EAF2]">
              <button
                type="button"
                onClick={() => handleToggleSave(selectedJob.id)}
                className="h-11 px-5 rounded-xl border border-[#E8EAF2] text-sm font-bold text-[#172033] hover:bg-slate-50 transition-colors cursor-pointer"
              >
                {selectedJob.saved ? 'Saved in Bookmarks' : 'Save Role'}
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerToast(`Application interest recorded for ${selectedJob.title}`);
                  setSelectedJob(null);
                }}
                className="h-11 px-6 rounded-xl bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] text-white text-sm font-bold shadow-md shadow-[#635BFF]/25 cursor-pointer"
              >
                Apply for Role
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
