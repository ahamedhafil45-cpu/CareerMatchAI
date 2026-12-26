import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Zap,
  Play,
  FileText,
  Briefcase,
  Star,
  Layers,
  ArrowRight,
  RotateCcw,
  Check,
  Trophy,
  Lightbulb,
  MapPin,
  Bookmark,
  Upload,
  TrendingUp,
  MessageCircle,
  Target,
  BarChart2,
  Code2,
  Cpu,
  Clock,
  Eye
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { getDashboardSummary } from '../services/api';

const SPARKLINES = {
  purple: 'M0 28 Q 20 22, 35 24 T 70 14 T 105 18 T 140 4',
  indigo: 'M0 28 Q 25 25, 45 18 T 85 20 T 115 10 T 140 5',
  amber: 'M0 26 Q 30 24, 50 16 T 90 14 T 120 8 T 140 4',
  teal: 'M0 28 Q 20 20, 45 22 T 80 12 T 115 14 T 140 3',
};

const PIE_COLORS = ['#635BFF', '#8B5CF6', '#14B8A6', '#F59E0B', '#38BDF8'];

function formatRelativeTime(isoString) {
  if (!isoString) return 'Recently';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} min ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} hours ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [savedJobs, setSavedJobs] = useState([]);
  const [selectedJobModal, setSelectedJobModal] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getDashboardSummary();
      setDashboardData(res);
    } catch {
      setDashboardData({
        has_data: false,
        kpis: {
          total_resume_analyses: 0,
          recommended_jobs_count: 0,
          average_job_match_score: 0,
          total_identified_skills: 0,
        },
        latest_resume_overview: null,
        top_job_recommendations: [],
        skills_distribution: [],
        recent_analyses: [],
        recent_activities: [],
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
    const handleRefresh = () => fetchDashboardData();
    window.addEventListener('analysisUpdated', handleRefresh);
    window.addEventListener('authChanged', handleRefresh);
    return () => {
      window.removeEventListener('analysisUpdated', handleRefresh);
      window.removeEventListener('authChanged', handleRefresh);
    };
  }, [fetchDashboardData]);

  const toggleSave = (id) => {
    setSavedJobs((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const scrollToFeatures = () => {
    const el = document.getElementById('dashboard-workspace');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const hasData = Boolean(dashboardData?.has_data);
  const kpis = dashboardData?.kpis || {
    total_resume_analyses: 0,
    recommended_jobs_count: 0,
    average_job_match_score: 0,
    total_identified_skills: 0,
  };

  const latestOverview = dashboardData?.latest_resume_overview || null;
  const topSkills = latestOverview?.top_skills || [];

  const topJobs = (dashboardData?.top_job_recommendations || []).slice(0, 2).map((j, idx) => ({
    id: j.job_id || `rec_${idx}`,
    title: j.job_title || 'Recommended Career Role',
    company: j.category ? `${j.category} Sector` : 'Enterprise Hiring Partner',
    location: 'Hybrid / Remote',
    type: 'Full-Time',
    matchScore: Math.round(j.match_score_percentage || 0),
    requiredSkills: [
      ...(j.matched_skills || []),
      ...(j.missing_skills || []),
    ].slice(0, 8),
    matchedSkills: j.matched_skills || [],
    missingSkills: j.missing_skills || [],
    description: `AI matched your resume profile to ${j.job_title} (${j.category}) with ${
      (j.matched_skills || []).length
    } verified skills aligned.`,
  }));

  const distribution = (dashboardData?.skills_distribution || []).map((item, idx) => ({
    name: item.category
      .replace('Programming & Software Development', 'Programming & Tech')
      .replace('Data Science, AI & Analytics', 'Data Science & AI')
      .replace('Cloud, DevOps & Infrastructure', 'Cloud & DevOps')
      .replace('Business, Finance & Domain Skills', 'Domain & Business'),
    value: Math.round(item.percentage || 0),
    count: item.skill_count || 0,
    color: PIE_COLORS[idx % PIE_COLORS.length],
  }));

  const primaryMatchScore = hasData
    ? Math.round(latestOverview?.top_match_score_pct || kpis.average_job_match_score || 0)
    : 0;

  const recentActivities = (dashboardData?.recent_activities || []).slice(0, 3).map((act, idx) => ({
    id: act.activity_id || idx,
    title: act.title || 'Resume Analyzed',
    detail: act.description || 'Completed AI resume classification and skill extraction',
    time: formatRelativeTime(act.timestamp),
    badge: idx === 0 ? 'Latest Analysis' : 'Saved in Excel',
    badgeColor:
      idx === 0
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
        : 'bg-[#EEF2FF] text-[#635BFF] border-indigo-200',
    path: '/analysis-history',
  }));

  const focusSkillTip =
    topJobs[0]?.missingSkills?.[0] ||
    (hasData ? 'advanced domain projects & measurable impact metrics' : 'uploading your PDF resume');

  return (
    <div className="space-y-6 pb-12 font-sans animate-fade-in">
      {/* 1. HERO BANNER */}
      <section className="relative rounded-3xl hero-gradient border border-[#E0E7FF] p-6 sm:p-8 lg:px-10 lg:py-8 overflow-hidden shadow-xs">
        <div className="absolute -top-24 -right-20 w-80 h-80 bg-purple-400/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-1/3 w-72 h-72 bg-blue-400/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Hero Content */}
          <div className="lg:col-span-6 space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-indigo-100 shadow-2xs">
              <Star className="w-4 h-4 text-[#635BFF] fill-[#635BFF]" />
              <span className="text-[13px] font-bold text-[#172033] tracking-tight">
                AI-Powered Career Platform
              </span>
            </div>

            <h1 className="text-[28px] sm:text-[34px] lg:text-[38px] font-extrabold tracking-tight leading-[1.18] text-[#172033]">
              Your Skills. Your Future.{' '}
              <span className="block bg-gradient-to-r from-[#635BFF] via-[#7C3AED] to-[#4F46E5] bg-clip-text text-transparent mt-0.5">
                Your Career.
              </span>
            </h1>

            <p className="text-[15px] text-[#475569] max-w-xl leading-relaxed font-normal">
              Discover your career potential with AI-powered resume analysis and personalized job recommendations.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={() => navigate('/resume-analyzer')}
                className="h-11 px-6 rounded-full bg-gradient-to-r from-[#635BFF] to-[#7C3AED] hover:from-[#4F46E5] hover:to-[#6D28D9] text-white font-bold text-[14px] shadow-md shadow-[#635BFF]/25 flex items-center gap-2 transition-all cursor-pointer"
              >
                <Zap className="w-4 h-4 fill-current" />
                <span>Analyze My Resume</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={scrollToFeatures}
                className="h-11 px-6 rounded-full bg-white/95 hover:bg-white text-[#172033] border border-[#CBD5E1] font-bold text-[14px] shadow-2xs flex items-center gap-2 transition-all cursor-pointer"
              >
                <span className="w-5 h-5 rounded-full bg-[#172033] text-white flex items-center justify-center">
                  <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                </span>
                <span>Explore Features</span>
              </button>
            </div>
          </div>

          {/* Right Hero Illustration matching Reference Image */}
          <div className="lg:col-span-6 relative h-[230px] sm:h-[250px] flex items-center justify-center select-none">
            <div className="relative w-full max-w-[490px] h-full flex items-center justify-center">
              {/* Tilted Resume Card */}
              <div className="relative z-10 w-44 sm:w-48 bg-white rounded-2xl shadow-xl border border-indigo-100 p-4 -rotate-6 -translate-x-12 sm:-translate-x-16 transition-transform duration-500 hover:-rotate-3">
                <div className="flex items-center gap-2.5 mb-3">
                  <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-[#635BFF] font-bold text-xs">
                    AH
                  </div>
                  <div>
                    <div className="text-[11px] font-extrabold text-[#172033] tracking-wider">
                      RESUME
                    </div>
                    <div className="h-1.5 w-14 bg-indigo-100 rounded-full mt-1" />
                  </div>
                </div>
                <div className="space-y-2">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-xs bg-indigo-50 border border-indigo-200 flex items-center justify-center">
                        <Check className="w-2 h-2 text-[#635BFF]" />
                      </div>
                      <div className="h-1.5 flex-1 bg-slate-100 rounded-full" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Glowing AI Chip */}
              <div className="relative z-20 -ml-3 sm:-ml-2 w-16 h-16 sm:w-18 sm:h-18 rounded-2xl bg-gradient-to-br from-[#06B6D4] via-[#3B82F6] to-[#635BFF] p-0.5 shadow-xl shadow-indigo-500/30 flex items-center justify-center">
                <div className="w-full h-full bg-[#0F172A]/90 rounded-[14px] flex flex-col items-center justify-center text-white border border-cyan-300/30">
                  <span className="text-lg sm:text-xl font-black tracking-wider bg-gradient-to-r from-cyan-300 to-white bg-clip-text text-transparent">
                    AI
                  </span>
                </div>
              </div>

              {/* Floating Skill Pills */}
              <div className="relative z-20 ml-3 sm:ml-5 flex flex-col gap-2">
                {(topSkills.length >= 3
                  ? topSkills.slice(0, 4)
                  : ['Data Science', 'Python', 'Machine Learning', 'Web Development']
                ).map((tag, idx) => (
                  <div
                    key={tag}
                    style={{ marginLeft: `${idx % 2 === 0 ? '0px' : '10px'}` }}
                    className="px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md border border-indigo-100 shadow-sm text-[12px] font-bold text-[#172033] whitespace-nowrap"
                  >
                    {tag}
                  </div>
                ))}
              </div>

              {/* "Find Your Perfect Job" Floating Badge */}
              <div className="absolute bottom-2 left-1/2 -translate-x-6 z-30 bg-white rounded-2xl px-4 py-2.5 shadow-xl border border-indigo-50 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
                  <Target className="w-4 h-4" />
                </div>
                <div className="leading-tight">
                  <div className="text-xs font-extrabold text-[#172033]">Find Your</div>
                  <div className="text-xs font-extrabold text-[#172033]">Perfect Job</div>
                </div>
              </div>

              {/* Rising Bar Chart Graphic */}
              <div className="hidden sm:flex items-end gap-1.5 absolute bottom-3 right-1 z-10">
                <div className="w-2.5 h-6 bg-indigo-300/70 rounded-t-sm" />
                <div className="w-2.5 h-9 bg-indigo-400/80 rounded-t-sm" />
                <div className="w-2.5 h-12 bg-[#635BFF]/80 rounded-t-sm" />
                <div className="w-2.5 h-16 bg-[#635BFF] rounded-t-sm" />
                <div className="w-2.5 h-20 bg-gradient-to-t from-[#635BFF] to-[#8B5CF6] rounded-t-sm" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FOUR STATISTICS CARDS */}
      <section
        id="dashboard-workspace"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
      >
        {[
          {
            title: 'Resume Analyses',
            value: isLoading ? '...' : String(kpis.total_resume_analyses),
            change: hasData ? 'Live DB' : '0 Saved',
            icon: FileText,
            iconBg: 'bg-[#EEF2FF] text-[#635BFF]',
            stroke: '#635BFF',
            path: SPARKLINES.purple,
          },
          {
            title: 'Recommended Jobs',
            value: isLoading ? '...' : String(kpis.recommended_jobs_count),
            change: hasData ? 'AI Matched' : '0 Matched',
            icon: Briefcase,
            iconBg: 'bg-[#F3E8FF] text-[#8B5CF6]',
            stroke: '#8B5CF6',
            path: SPARKLINES.indigo,
          },
          {
            title: 'Average Match Score',
            value: isLoading ? '...' : `${Math.round(kpis.average_job_match_score || 0)}%`,
            change: hasData ? 'Calibrated' : 'No Data',
            icon: Star,
            iconBg: 'bg-[#FEF3C7] text-[#F59E0B]',
            stroke: '#F59E0B',
            path: SPARKLINES.amber,
          },
          {
            title: 'Skills Identified',
            value: isLoading ? '...' : String(kpis.total_identified_skills),
            change: hasData ? 'Extracted' : '0 Skills',
            icon: Layers,
            iconBg: 'bg-[#CCFBF1] text-[#14B8A6]',
            stroke: '#14B8A6',
            path: SPARKLINES.teal,
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.title}
              className="card-premium p-5 flex flex-col justify-between relative overflow-hidden"
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-12 h-12 rounded-2xl ${stat.iconBg} flex items-center justify-center shrink-0 shadow-2xs`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-bold text-[#475569] truncate">
                    {stat.title}
                  </p>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-2xl sm:text-[28px] font-extrabold text-[#172033] tracking-tight">
                      {stat.value}
                    </span>
                    <span className="text-xs font-bold text-[#16A34A] flex items-center">
                      {stat.change}
                    </span>
                  </div>
                </div>
              </div>

              {/* Mini Sparkline */}
              <div className="h-7 w-full mt-3">
                <svg viewBox="0 0 140 32" className="w-full h-full overflow-visible">
                  <path
                    d={stat.path}
                    fill="none"
                    stroke={stat.stroke}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>
          );
        })}
      </section>

      {/* 3. MIDDLE 3-COLUMN WORKSPACE ROW */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Card 1: Resume Overview */}
        <div className="lg:col-span-4 card-premium p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <BarChart2 className="w-5 h-5 text-[#635BFF]" />
                <h2 className="text-[18px] font-bold text-[#172033]">Resume Overview</h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/resume-analyzer')}
                className="text-[13px] font-bold text-[#635BFF] hover:text-[#4F46E5] flex items-center gap-1 cursor-pointer"
              >
                <span>View Details</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {hasData && latestOverview ? (
              <>
                {/* Uploaded PDF Box */}
                <div className="p-4 rounded-2xl bg-[#F7F8FC] border border-[#E8EAF2] flex items-center justify-between gap-3 mb-5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 text-white font-extrabold text-xs flex items-center justify-center shrink-0 shadow-xs">
                      PDF
                    </div>
                    <div className="min-w-0">
                      <p className="text-[15px] font-bold text-[#172033] truncate">
                        {latestOverview.filename || 'Uploaded_Resume.pdf'}
                      </p>
                      <p className="text-xs text-[#64748B] mt-0.5 truncate">
                        Role: {latestOverview.predicted_role} • {formatRelativeTime(latestOverview.uploaded_at)}
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-[#16A34A] border border-emerald-200/80 text-xs font-bold flex items-center gap-1 shrink-0">
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" /> Analyzed
                  </span>
                </div>

                {/* Top Skills */}
                <div>
                  <p className="text-[13px] font-bold text-[#172033] mb-2.5">Top Extracted Skills</p>
                  <div className="flex flex-wrap gap-2">
                    {topSkills.slice(0, 5).map((skill) => (
                      <span
                        key={skill}
                        className="px-3 py-1.5 rounded-lg bg-[#EEF2FF] text-[#4F46E5] text-xs font-semibold border border-indigo-100"
                      >
                        {skill}
                      </span>
                    ))}
                    {topSkills.length > 5 && (
                      <button
                        type="button"
                        onClick={() => navigate('/skill-gap-analysis')}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 text-[#475569] hover:bg-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        +{topSkills.length - 5} more
                      </button>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="p-6 rounded-2xl bg-[#F7F8FC] border border-dashed border-[#CBD5E1] text-center space-y-2 my-2">
                <p className="text-sm font-bold text-[#172033]">No Resume Analyzed Yet</p>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Upload your PDF resume in the Resume Analyzer to view your predicted career category and extracted skills here.
                </p>
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-[#E8EAF2] flex justify-center">
            <button
              type="button"
              onClick={() => navigate('/resume-analyzer')}
              className="w-full h-11 px-6 rounded-full bg-gradient-to-r from-[#635BFF] to-[#7C3AED] hover:from-[#4F46E5] hover:to-[#6D28D9] text-white font-bold text-[14px] shadow-md shadow-[#635BFF]/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{hasData ? 'Analyze Another Resume' : 'Upload & Analyze Resume'}</span>
            </button>
          </div>
        </div>

        {/* Card 2: Your Match Score */}
        <div className="lg:col-span-4 card-premium p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-5">
              <Trophy className="w-5 h-5 text-amber-500" />
              <h2 className="text-[18px] font-bold text-[#172033]">Your Match Score</h2>
            </div>

            <div className="flex items-center justify-between gap-4 my-2">
              {/* Circular Gauge */}
              <div className="relative w-34 h-34 shrink-0 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                  <circle
                    cx="60"
                    cy="60"
                    r="48"
                    stroke="#EEF2FF"
                    strokeWidth="12"
                    fill="none"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="48"
                    stroke="url(#matchScoreGrad)"
                    strokeWidth="12"
                    strokeDasharray={2 * Math.PI * 48}
                    strokeDashoffset={2 * Math.PI * 48 * (1 - primaryMatchScore / 100)}
                    strokeLinecap="round"
                    fill="none"
                  />
                  <defs>
                    <linearGradient id="matchScoreGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#14B8A6" />
                      <stop offset="50%" stopColor="#635BFF" />
                      <stop offset="100%" stopColor="#8B5CF6" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-3xl font-extrabold text-[#172033] tracking-tight">
                    {primaryMatchScore}%
                  </span>
                  <span className="text-xs font-bold text-[#64748B]">Match</span>
                </div>
              </div>

              {/* Right Status & Mini Bar Trend */}
              <div className="flex-1 space-y-2.5">
                <div>
                  <h3 className="text-base font-extrabold text-[#14B8A6]">
                    {!hasData
                      ? 'Awaiting Resume'
                      : primaryMatchScore >= 75
                      ? 'Excellent Match!'
                      : 'Growing Match'}
                  </h3>
                  <p className="text-xs text-[#64748B] leading-relaxed mt-0.5">
                    {!hasData
                      ? 'Analyze a PDF resume to compute your calibrated job match score.'
                      : `Top role alignment for ${latestOverview?.predicted_role || 'your profile'}.`}
                  </p>
                </div>

                {/* Mini ascending bar chart */}
                <div className="flex items-end gap-1.5 h-12 pt-2">
                  <div className="w-2.5 h-4 bg-indigo-200 rounded-t-xs" />
                  <div className="w-2.5 h-6 bg-indigo-300 rounded-t-xs" />
                  <div className="w-2.5 h-7 bg-indigo-400 rounded-t-xs" />
                  <div className="w-2.5 h-9 bg-[#635BFF] rounded-t-xs" />
                  <div className="w-2.5 h-11 bg-[#14B8A6] rounded-t-xs" />
                </div>
              </div>
            </div>
          </div>

          {/* Tip Box */}
          <div className="mt-5 p-3.5 rounded-xl bg-[#F5F3FF] border border-indigo-100 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
              <Lightbulb className="w-4 h-4" />
            </div>
            <p className="text-[13px] text-[#172033] leading-snug">
              <span className="font-bold">Tip:</span> Focus on strengthening{' '}
              <span className="font-semibold text-[#635BFF]">{focusSkillTip}</span>.
            </p>
          </div>
        </div>

        {/* Card 3: Recommended Jobs */}
        <div className="lg:col-span-4 card-premium p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <Briefcase className="w-5 h-5 text-[#635BFF]" />
                <h2 className="text-[18px] font-bold text-[#172033]">Recommended Jobs</h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/job-recommendation')}
                className="text-[13px] font-bold text-[#635BFF] hover:text-[#4F46E5] flex items-center gap-1 cursor-pointer"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {topJobs.length > 0 ? (
              <div className="space-y-3.5">
                {topJobs.map((job, idx) => {
                  const isSaved = savedJobs.includes(job.id);
                  return (
                    <div
                      key={job.id}
                      className="p-4 rounded-2xl bg-[#F7F8FC] hover:bg-white border border-[#E8EAF2] hover:border-indigo-200 transition-all group"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-start gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-bold text-xs ${
                              idx === 0
                                ? 'bg-[#EEF2FF] text-[#635BFF]'
                                : 'bg-[#F3E8FF] text-[#8B5CF6]'
                            }`}
                          >
                            {idx === 0 ? <Code2 className="w-5 h-5" /> : <Cpu className="w-5 h-5" />}
                          </div>
                          <div className="min-w-0">
                            <h3
                              onClick={() => setSelectedJobModal(job)}
                              className="text-[15px] font-bold text-[#172033] group-hover:text-[#635BFF] transition-colors truncate cursor-pointer"
                            >
                              {job.title}
                            </h3>
                            <p className="text-xs text-[#64748B] font-medium truncate">
                              {job.company}
                            </p>
                            <div className="flex items-center gap-3 mt-1.5 text-xs text-[#64748B]">
                              <span className="flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-[#16A34A]" /> {job.location}
                              </span>
                              <span className="flex items-center gap-1">
                                <Briefcase className="w-3.5 h-3.5 text-[#635BFF]" /> {job.type}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#16A34A] border border-emerald-200 text-xs font-bold flex items-center gap-1">
                            <Star className="w-3 h-3 fill-[#16A34A]" /> {job.matchScore}% Match
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleSave(job.id)}
                            aria-label="Save job"
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              isSaved
                                ? 'text-[#635BFF] bg-indigo-50'
                                : 'text-slate-400 hover:text-[#172033]'
                            }`}
                          >
                            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                      </div>

                      {/* Required Skills & View Details */}
                      <div className="mt-3 pt-2.5 border-t border-[#E8EAF2]/80 flex items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          {job.requiredSkills.slice(0, 3).map((skill) => (
                            <span
                              key={skill}
                              className="px-2 py-0.5 rounded-md bg-white border border-[#E8EAF2] text-[11px] font-semibold text-[#475569]"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedJobModal(job)}
                          className="text-xs font-bold text-[#635BFF] hover:underline shrink-0 cursor-pointer"
                        >
                          View Details
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-6 rounded-2xl bg-[#F7F8FC] border border-dashed border-[#CBD5E1] text-center space-y-2 my-2">
                <p className="text-sm font-bold text-[#172033]">No Job Recommendations Yet</p>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Analyze your resume first so our AI engine can rank the 1,197 indexed jobs by your exact skill profile.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4. BOTTOM ROW: SKILLS DISTRIBUTION + QUICK ACTIONS + CTA BANNER */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Card 1: Skills Distribution */}
        <div className="lg:col-span-4 card-premium p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[18px] font-bold text-[#172033]">Skills Distribution</h2>
            <button
              type="button"
              onClick={() => navigate('/skill-gap-analysis')}
              className="text-[13px] font-bold text-[#635BFF] hover:text-[#4F46E5] flex items-center gap-1 cursor-pointer"
            >
              <span>View Details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {distribution.length > 0 ? (
            <div className="flex items-center justify-between gap-4 my-auto py-2">
              <div className="w-34 h-34 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={distribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={38}
                      outerRadius={58}
                      paddingAngle={3}
                      dataKey="value"
                      stroke="none"
                    >
                      {distribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => [`${value}%`, 'Share']}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E8EAF2',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="flex-1 space-y-2.5">
                {distribution.map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-[#475569] font-medium truncate">{item.name}</span>
                    </div>
                    <span className="font-bold text-[#172033] shrink-0">{item.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-[#F7F8FC] border border-dashed border-[#CBD5E1] text-center space-y-2 my-auto">
              <p className="text-sm font-bold text-[#172033]">No Skills Extracted Yet</p>
              <p className="text-xs text-[#64748B]">
                Upload a resume to visualize your skill distribution across Programming, Data Science, Cloud, and Business domains.
              </p>
            </div>
          )}
        </div>

        {/* Card 2: Quick Actions */}
        <div className="lg:col-span-4 card-premium p-6 flex flex-col justify-between">
          <h2 className="text-[18px] font-bold text-[#172033] mb-4">Quick Actions</h2>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-auto">
            {[
              {
                label: 'Upload Resume',
                icon: Upload,
                color: 'bg-[#EEF2FF] text-[#635BFF]',
                path: '/resume-analyzer',
              },
              {
                label: 'View Jobs',
                icon: Star,
                color: 'bg-[#FEF3C7] text-[#F59E0B]',
                path: '/job-recommendation',
              },
              {
                label: 'Track Progress',
                icon: TrendingUp,
                color: 'bg-[#CCFBF1] text-[#14B8A6]',
                path: '/skill-gap-analysis',
              },
              {
                label: 'Get Help',
                icon: MessageCircle,
                color: 'bg-[#F3E8FF] text-[#8B5CF6]',
                path: '/help',
              },
            ].map((act) => {
              const Icon = act.icon;
              return (
                <button
                  key={act.label}
                  type="button"
                  onClick={() => navigate(act.path)}
                  className="p-3.5 rounded-2xl bg-[#F7F8FC] hover:bg-white border border-[#E8EAF2] hover:border-indigo-200 hover:shadow-md transition-all flex flex-col items-center justify-center text-center gap-2.5 group cursor-pointer"
                >
                  <div
                    className={`w-11 h-11 rounded-2xl ${act.color} flex items-center justify-center transition-transform group-hover:scale-105 shadow-2xs`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-[#172033] leading-tight">
                    {act.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Card 3: Bottom Call-to-Action Card */}
        <div className="lg:col-span-4 rounded-2xl cta-gradient p-6 text-white flex flex-col justify-between relative overflow-hidden shadow-lg">
          <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-[#635BFF]/30 blur-2xl pointer-events-none" />
          <div className="absolute right-4 bottom-0 w-28 h-28 rounded-full bg-amber-400/15 blur-xl pointer-events-none" />

          <div className="relative z-10 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
              <Target className="w-5 h-5 text-purple-300" />
            </div>
            <div>
              <h2 className="text-[19px] font-extrabold text-white leading-snug">
                Ready to take the next step?
              </h2>
              <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
                Let CareerMatch AI guide you towards your dream career.
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-6 flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate('/resume-analyzer')}
              className="h-11 px-6 rounded-full bg-white hover:bg-indigo-50 text-[#172033] font-bold text-sm shadow-md flex items-center gap-2 transition-all cursor-pointer"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4 text-[#635BFF]" />
            </button>

            <svg className="w-20 h-14 opacity-90" viewBox="0 0 100 60" fill="none">
              <circle cx="80" cy="14" r="5" fill="#FBBF24" />
              <path
                d="M15 58 C35 45, 55 35, 80 18"
                stroke="#A5B4FC"
                strokeWidth="2.5"
                strokeDasharray="3 3"
              />
              <path d="M5 58 L45 32 L95 58 Z" fill="rgba(99,91,255,0.28)" />
            </svg>
          </div>
        </div>
      </section>

      {/* 5. RECENT ACTIVITY SECTION */}
      <section className="card-premium p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-[#635BFF]" />
            <h2 className="text-[19px] font-bold text-[#172033]">Recent Activity</h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/analysis-history')}
            className="text-[13px] font-bold text-[#635BFF] hover:text-[#4F46E5] flex items-center gap-1 cursor-pointer"
          >
            <span>View Full History</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentActivities.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recentActivities.map((act) => (
              <div
                key={act.id}
                onClick={() => navigate(act.path)}
                className="p-4 rounded-2xl bg-[#F7F8FC] hover:bg-white border border-[#E8EAF2] hover:border-indigo-200 transition-all cursor-pointer flex flex-col justify-between gap-3 group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${act.badgeColor}`}
                    >
                      {act.badge}
                    </span>
                    <span className="text-xs text-[#64748B] font-medium">{act.time}</span>
                  </div>
                  <h3 className="text-[15px] font-bold text-[#172033] group-hover:text-[#635BFF] transition-colors">
                    {act.title}
                  </h3>
                  <p className="text-xs text-[#64748B] mt-1 leading-relaxed">{act.detail}</p>
                </div>
                <div className="text-xs font-bold text-[#635BFF] flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5" /> Open Workspace
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-[#F7F8FC] border border-dashed border-[#CBD5E1] text-center space-y-2">
            <p className="text-sm font-bold text-[#172033]">No Recent Activity Recorded</p>
            <p className="text-xs text-[#64748B]">
              Your resume analyses and job match evaluations stored in the Excel workbook will appear here automatically.
            </p>
          </div>
        )}
      </section>

      {/* Job Details Modal if a job is clicked on Dashboard */}
      {selectedJobModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 border border-[#E8EAF2] shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                  {selectedJobModal.matchScore}% Match Score
                </span>
                <h3 className="text-xl font-extrabold text-[#172033] mt-2">
                  {selectedJobModal.title}
                </h3>
                <p className="text-sm text-[#64748B] font-medium">
                  {selectedJobModal.company} • {selectedJobModal.location} ({selectedJobModal.type})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJobModal(null)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#172033] cursor-pointer"
              >
                Close
              </button>
            </div>

            <p className="text-sm text-[#475569] leading-relaxed">
              {selectedJobModal.description}
            </p>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2">
                Required Skills
              </h4>
              <div className="flex flex-wrap gap-2">
                {selectedJobModal.requiredSkills.map((s) => (
                  <span
                    key={s}
                    className="px-3 py-1 rounded-full bg-[#EEF2FF] text-[#635BFF] text-xs font-semibold"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-[#E8EAF2]">
              <button
                type="button"
                onClick={() => {
                  setSelectedJobModal(null);
                  navigate('/job-recommendation');
                }}
                className="h-11 px-6 rounded-xl bg-[#635BFF] hover:bg-[#4F46E5] text-white text-sm font-bold cursor-pointer"
              >
                Explore All Recommended Jobs
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
