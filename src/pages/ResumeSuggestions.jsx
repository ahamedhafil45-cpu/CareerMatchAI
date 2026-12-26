import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Copy,
  Check,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  TrendingUp,
  Download,
  FileText,
  Target,
  Shield,
  Zap,
  BarChart3,
  ClipboardList,
  ArrowRight,
  ChevronDown,
  PenTool,
  Star,
  Info,
  GitCompareArrows,
  Loader2
} from 'lucide-react';
import {
  generateResumeSuggestions,
  analyzeSkillGap,
  getBenchmarkRoles,
  loadLatestUserAnalysis,
} from '../services/api';

const DEFAULT_JOB_ROLES = [
  'Data Scientist',
  'Data Analyst',
  'Machine Learning Engineer',
  'AI Engineer',
  'Python Developer',
  'Full Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'Software Engineer',
  'DevOps Engineer',
  'Cloud Engineer',
  'Cybersecurity Analyst',
];

const initialChecklist = [
  { id: 'ch1', text: 'Improve professional summary with years of experience and focus', priority: 'High', done: false },
  { id: 'ch2', text: 'Add missing core technical keywords for target role', priority: 'High', done: false },
  { id: 'ch3', text: 'Quantify project and work achievements with measurable metrics', priority: 'High', done: false },
  { id: 'ch4', text: 'Replace weak passive phrases with strong action verbs', priority: 'Medium', done: false },
  { id: 'ch5', text: 'Ensure Education, Experience, Skills, and Projects sections are clearly labeled', priority: 'High', done: false },
  { id: 'ch6', text: 'Group technical skills by category for faster ATS scanning', priority: 'Medium', done: false },
];

const tabConfig = [
  { key: 'quality', label: 'Resume Quality Score', icon: BarChart3 },
  { key: 'ats', label: 'ATS Readiness', icon: Shield },
  { key: 'suggestions', label: 'AI Suggestions', icon: Sparkles },
  { key: 'compare', label: 'Before & After', icon: FileText },
  { key: 'jobopt', label: 'Job Optimization', icon: Target },
  { key: 'enhancer', label: 'Project Enhancer', icon: PenTool },
  { key: 'checklist', label: 'Checklist', icon: ClipboardList },
  { key: 'progress', label: 'Progress', icon: TrendingUp },
  { key: 'download', label: 'Download Report', icon: Download }
];

function CircularProgress({ size = 180, score, label }) {
  const safeScore = Math.max(0, Math.min(100, Math.round(score || 0)));
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safeScore / 100) * circumference;
  const gradId = `grad-${label || 'main'}`.replace(/\s/g, '');

  return (
    <svg width={size} height={size} className="block">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#635BFF" />
          <stop offset="100%" stopColor="#14B8A6" />
        </linearGradient>
      </defs>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="#E8EAF2"
        strokeWidth={strokeWidth}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        className="transition-all duration-700"
      />
      <text
        x="50%"
        y="46%"
        textAnchor="middle"
        dominantBaseline="middle"
        className="fill-[#172033] text-3xl font-extrabold"
        style={{ fontSize: size * 0.2 }}
      >
        {safeScore}%
      </text>
      {label && (
        <text
          x="50%"
          y="60%"
          textAnchor="middle"
          dominantBaseline="middle"
          className="fill-[#64748B]"
          style={{ fontSize: 11 }}
        >
          {label}
        </text>
      )}
    </svg>
  );
}

function Toast({ message }) {
  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-[#172033] text-white text-sm font-medium px-5 py-3 rounded-xl shadow-lg animate-fade-in">
      <Check className="w-4 h-4 text-emerald-400" />
      {message}
    </div>
  );
}

function mapCategoryLabel(backendCategory = '') {
  const lower = backendCategory.toLowerCase();
  if (lower.includes('keyword')) return 'Missing Keywords';
  if (lower.includes('project')) return 'Project Improvements';
  if (lower.includes('impact') || lower.includes('metric') || lower.includes('experience')) return 'Experience Improvements';
  if (lower.includes('verb') || lower.includes('phrasing') || lower.includes('length')) return 'Grammar & Clarity';
  if (lower.includes('structure') || lower.includes('section')) return 'Structure';
  return 'Skills to Highlight';
}

export default function ResumeSuggestions() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('all');
  const [toast, setToast] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const [resumeContext, setResumeContext] = useState(null);
  const [suggestionsData, setSuggestionsData] = useState(null);
  const [jobGapData, setJobGapData] = useState(null);
  const [availableRoles, setAvailableRoles] = useState(DEFAULT_JOB_ROLES);

  /* Feature 3 state */
  const [suggFilterCat, setSuggFilterCat] = useState('All');
  const [appliedSuggestions, setAppliedSuggestions] = useState([]);

  /* Feature 4 state */
  const [completedComparisons, setCompletedComparisons] = useState([]);
  const [comparedItems, setComparedItems] = useState([]);

  /* Feature 5 state */
  const [selectedJob, setSelectedJob] = useState('Data Scientist');

  /* Feature 6 state */
  const [projectDesc, setProjectDesc] = useState(
    'Built a machine learning model for predicting customer churn using Python and scikit-learn. Evaluated classification performance and presented actionable retention insights for business stakeholders.'
  );
  const [enhancedShown, setEnhancedShown] = useState(true);

  /* Feature 7 state */
  const [checklist, setChecklist] = useState(initialChecklist);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }, []);

  const handleCopy = useCallback((text, label) => {
    navigator.clipboard.writeText(text);
    showToast(`${label || 'Text'} copied to clipboard!`);
  }, [showToast]);

  const loadSuggestionsFromBackend = useCallback(async () => {
    setIsLoading(true);
    try {
      const [rolesRes, latest] = await Promise.all([
        getBenchmarkRoles().catch(() => null),
        loadLatestUserAnalysis().catch(() => null),
      ]);

      if (rolesRes?.roles?.length > 0) {
        setAvailableRoles(rolesRes.roles.map((r) => r.role));
      }

      if (latest) {
        const role = latest.classification?.predicted_career_role || 'Data Scientist';
        const skills = latest.skills?.all_skills || [];
        const text =
          latest.resume_text ||
          `Candidate classified as ${role} (${latest.classification?.predicted_macro_domain || ''}). Extracted skills: ${skills.join(', ')}. Education: ${(latest.file_metadata?.education_extracted || []).join(', ')}.`;

        setResumeContext({
          filename: latest.filename || 'Uploaded_Resume.pdf',
          predictedRole: role,
          skills,
          resumeText: text,
        });
        setSelectedJob(role);

        if (latest.file_metadata?.projects_extracted?.[0]) {
          setProjectDesc(latest.file_metadata.projects_extracted[0]);
        }

        // If latest already has resume_suggestions, use it immediately and also refresh if needed
        if (latest.resume_suggestions?.dimension_scores) {
          setSuggestionsData(latest.resume_suggestions);
        } else {
          const gen = await generateResumeSuggestions({
            resume_text: text,
            target_role: role,
            extracted_skills: skills,
          });
          setSuggestionsData(gen);
        }
      } else {
        setResumeContext(null);
        setSuggestionsData(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSuggestionsFromBackend();
    const onUpdate = () => loadSuggestionsFromBackend();
    window.addEventListener('analysisUpdated', onUpdate);
    return () => window.removeEventListener('analysisUpdated', onUpdate);
  }, [loadSuggestionsFromBackend]);

  // Update job optimization data whenever selectedJob changes
  useEffect(() => {
    let active = true;
    async function fetchJobOptimization() {
      if (!selectedJob) return;
      try {
        const skills = resumeContext?.skills || [];
        const gapRes = await analyzeSkillGap({
          candidate_skills: skills,
          target_role: selectedJob,
        });
        if (active) {
          setJobGapData(gapRes);
        }
        if (resumeContext?.resumeText && resumeContext.resumeText.length >= 25) {
          const sugRes = await generateResumeSuggestions({
            resume_text: resumeContext.resumeText,
            target_role: selectedJob,
            extracted_skills: skills,
          });
          if (active) {
            setSuggestionsData(sugRes);
          }
        }
      } catch {
        // ignore error
      }
    }
    fetchJobOptimization();
    return () => {
      active = false;
    };
  }, [selectedJob, resumeContext]);

  const overallQualityScore = Math.round(suggestionsData?.overall_resume_quality_score || 0);
  const dimScores = useMemo(() => suggestionsData?.dimension_scores || {}, [suggestionsData]);
  const diagnostics = useMemo(() => suggestionsData?.diagnostics || {}, [suggestionsData]);

  const qualityBreakdown = useMemo(
    () => [
      {
        label: 'Section & Structure Completeness',
        score: Math.round(dimScores.section_completeness_score ?? dimScores.section_structure_completeness ?? 0),
        color: '#635BFF',
      },
      {
        label: 'Role Keyword Alignment',
        score: Math.round(dimScores.role_keyword_alignment_score ?? dimScores.keyword_and_skill_density ?? 0),
        color: '#EF4444',
      },
      {
        label: 'Measurable Impact & Metrics',
        score: Math.round(dimScores.quantified_impact_score ?? dimScores.measurable_impact_quantification ?? 0),
        color: '#8B5CF6',
      },
      {
        label: 'Action Verb & Phrasing Strength',
        score: Math.round(dimScores.action_verb_quality_score ?? dimScores.action_verb_strength ?? 0),
        color: '#14B8A6',
      },
      {
        label: 'Length & Readability Balance',
        score: Math.round(dimScores.length_and_structure_score ?? dimScores.length_and_readability_balance ?? 0),
        color: '#F59E0B',
      },
    ],
    [dimScores]
  );

  const atsScore = useMemo(() => {
    if (!suggestionsData) return 0;
    const sec = dimScores.section_completeness_score ?? dimScores.section_structure_completeness ?? 0;
    const kw = dimScores.role_keyword_alignment_score ?? dimScores.keyword_and_skill_density ?? 0;
    const verb = dimScores.action_verb_quality_score ?? dimScores.action_verb_strength ?? 0;
    return Math.round(0.4 * sec + 0.4 * kw + 0.2 * verb);
  }, [suggestionsData, dimScores]);

  const atsChecklist = useMemo(() => {
    const missingSec = diagnostics.missing_sections || diagnostics.sections_missing || [];
    const missingKw = suggestionsData?.missing_role_keywords || diagnostics.missing_role_keywords || [];
    const weakPhrases = diagnostics.weak_phrases_detected || [];
    const quantCount = Array.isArray(diagnostics.quantified_metrics_found)
      ? diagnostics.quantified_metrics_found.length
      : (diagnostics.quantified_metrics_count ?? 0);

    return [
      {
        label: 'Standard ATS Section Headers',
        status: missingSec.length === 0 ? 'pass' : 'warn',
        tip:
          missingSec.length > 0
            ? `Missing clear section headings for: ${missingSec.join(', ')}. Use standard headings so ATS parsers segment your resume accurately.`
            : '',
      },
      {
        label: 'Target Role Keyword Density',
        status: missingKw.length <= 2 ? 'pass' : 'warn',
        tip:
          missingKw.length > 2
            ? `Consider incorporating missing ${selectedJob} keywords you have experience with: ${missingKw.slice(0, 6).join(', ')}.`
            : '',
      },
      {
        label: 'Measurable Impact & Quantification',
        status: quantCount >= 2 ? 'pass' : 'warn',
        tip:
          quantCount < 2
            ? `Only ${quantCount} quantified metric(s) detected. Add concrete numbers, percentages, or scale indicators to your experience bullets.`
            : '',
      },
      {
        label: 'Action Verb & Phrasing Strength',
        status: weakPhrases.length === 0 ? 'pass' : 'warn',
        tip:
          weakPhrases.length > 0
            ? `Replace weak/passive phrasing (${weakPhrases.join(', ')}) with strong action verbs such as "Engineered", "Developed", or "Optimized".`
            : '',
      },
      {
        label: 'Extracted Skill Alignment',
        status: (resumeContext?.skills?.length || 0) >= 8 ? 'pass' : 'warn',
        tip:
          (resumeContext?.skills?.length || 0) < 8
            ? 'List your technical tools, programming languages, and domain skills explicitly in a dedicated Technical Skills section.'
            : '',
      },
      {
        label: 'Word Count & Scannability',
        status: (diagnostics.word_count || 0) >= 150 ? 'pass' : 'warn',
        tip:
          (diagnostics.word_count || 0) < 150
            ? `Current word count (${diagnostics.word_count || 0} words) is brief. Aim for 350–700 words with detailed bullet points.`
            : '',
      },
    ];
  }, [diagnostics, suggestionsData, selectedJob, resumeContext]);

  const mappedSuggestions = useMemo(() => {
    const rawList = suggestionsData?.suggestions || [];
    return rawList.map((s, idx) => ({
      id: `sug_${idx}`,
      priority: s.priority || 'Medium',
      category: mapCategoryLabel(s.category || s.issue || s.issue_identified || ''),
      title: s.issue || s.issue_identified || s.category || 'Resume Improvement Opportunity',
      description: s.recommendation || s.recommended_fix || '',
      beforeExample: s.before_example || '',
      afterExample: s.after_example || '',
    }));
  }, [suggestionsData]);

  const comparisonItems = useMemo(() => {
    return mappedSuggestions
      .filter((s) => s.beforeExample && s.afterExample)
      .map((s, idx) => ({
        id: `cmp_${idx}`,
        section: `${s.category}: ${s.title}`,
        original: s.beforeExample,
        improved: s.afterExample,
        explanation: s.description,
      }));
  }, [mappedSuggestions]);

  /* ---------------------------------------------------------------- */
  /*  FEATURE 1 – Resume Quality Score                                 */
  /* ---------------------------------------------------------------- */
  const renderQualityScore = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#E8EAF2] shadow-sm p-5 sm:p-6 flex flex-col lg:flex-row items-center gap-8">
        <div className="flex flex-col items-center gap-3 shrink-0">
          <CircularProgress size={180} score={overallQualityScore} label="Overall Score" />
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#635BFF] bg-[#EEF2FF] px-3 py-1 rounded-full border border-indigo-200">
            <Info className="w-3 h-3" /> {resumeContext ? `Live Audit: ${resumeContext.filename}` : 'No Resume Uploaded Yet'}
          </span>
        </div>
        <div className="flex-1 w-full">
          <h3 className="text-lg font-bold text-[#172033] mb-1">Resume Quality Assessment</h3>
          <p className="text-sm text-[#64748B] mb-5">
            {resumeContext
              ? `Your resume scores ${overallQualityScore}% overall for ${selectedJob}. Review the 6 NLP diagnostic dimensions below.`
              : 'Upload a PDF resume in the Resume Analyzer to calculate your real 6-dimension NLP quality score.'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {qualityBreakdown.map((item) => (
              <div key={item.label} className="bg-[#F7F8FC] rounded-xl p-4 border border-[#E8EAF2]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-[#172033]">{item.label}</span>
                  <span className="text-sm font-bold" style={{ color: item.color }}>{item.score}%</span>
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${item.score}%`, backgroundColor: item.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  /* ---------------------------------------------------------------- */
  /*  FEATURE 2 – ATS Readiness Analysis                               */
  /* ---------------------------------------------------------------- */
  const renderATS = () => {
    const passCount = atsChecklist.filter((c) => c.status === 'pass').length;
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-[#E8EAF2] shadow-sm p-5 sm:p-6 flex flex-col lg:flex-row items-center gap-8">
          <div className="flex flex-col items-center gap-3 shrink-0">
            <CircularProgress size={180} score={atsScore} label="ATS Score" />
          </div>
          <div className="flex-1 w-full space-y-3">
            <h3 className="text-lg font-bold text-[#172033] mb-1">ATS Compatibility Check</h3>
            <p className="text-sm text-[#64748B] mb-4">
              Your resume passes {passCount} of {atsChecklist.length} key ATS checks for <strong>{selectedJob}</strong>.
            </p>
            {atsChecklist.map((item, idx) => (
              <div key={idx} className="border border-[#E8EAF2] rounded-xl p-4 bg-[#F7F8FC]">
                <div className="flex items-center gap-3">
                  {item.status === 'pass' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
                  )}
                  <span className="text-sm font-semibold text-[#172033] flex-1">{item.label}</span>
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                      item.status === 'pass'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {item.status === 'pass' ? 'Pass' : 'Needs Work'}
                  </span>
                </div>
                {item.status === 'warn' && item.tip && (
                  <div className="mt-3 flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg p-3">
                    <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-900 leading-relaxed">{item.tip}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-start gap-2 bg-slate-50 border border-[#E8EAF2] rounded-xl p-4">
          <Info className="w-4 h-4 text-[#64748B] shrink-0 mt-0.5" />
          <p className="text-xs text-[#64748B] leading-relaxed">
            ATS readiness is computed from your actual resume section structure, target role keyword coverage, and phrasing diagnostics. Never add skills or qualifications you do not genuinely possess.
          </p>
        </div>
      </div>
    );
  };

  /* ---------------------------------------------------------------- */
  /*  FEATURE 3 – AI Improvement Suggestions                           */
  /* ---------------------------------------------------------------- */
  const suggestionCategories = [
    'All',
    'Missing Keywords',
    'Skills to Highlight',
    'Project Improvements',
    'Experience Improvements',
    'Grammar & Clarity',
    'Structure',
  ];

  const filteredSuggestions =
    suggFilterCat === 'All'
      ? mappedSuggestions
      : mappedSuggestions.filter((s) => s.category === suggFilterCat);

  const renderSuggestions = () => (
    <div className="space-y-5">
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {suggestionCategories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSuggFilterCat(cat)}
            className={`h-10 px-4 rounded-full text-xs font-semibold whitespace-nowrap transition-all border cursor-pointer ${
              cat === suggFilterCat
                ? 'bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] text-white border-transparent shadow-md'
                : 'bg-[#F7F8FC] text-[#64748B] border-[#E8EAF2] hover:border-purple-200 hover:text-[#172033]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filteredSuggestions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E8EAF2] p-8 text-center space-y-2">
          <p className="text-sm font-bold text-[#172033]">
            {resumeContext
              ? `No suggestions found in category "${suggFilterCat}".`
              : 'Analyze a PDF resume first to generate tailored AI improvement suggestions.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSuggestions.map((s) => {
            const isApplied = appliedSuggestions.includes(s.id);
            const priorityStyles = {
              High: 'bg-red-50 text-red-700 border-red-200',
              Medium: 'bg-amber-50 text-amber-700 border-amber-200',
              Low: 'bg-slate-50 text-slate-600 border-slate-200',
            };
            return (
              <div
                key={s.id}
                className={`bg-white rounded-2xl border shadow-sm p-5 sm:p-6 transition-all ${
                  isApplied ? 'border-emerald-200 bg-emerald-50/30' : 'border-[#E8EAF2]'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                      priorityStyles[s.priority] || priorityStyles.Medium
                    }`}
                  >
                    {s.priority}
                  </span>
                  <span className="text-xs font-medium text-[#635BFF] bg-purple-50 px-2.5 py-1 rounded-full border border-purple-100">
                    {s.category}
                  </span>
                  {isApplied && (
                    <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 inline-flex items-center gap-1">
                      <Check className="w-3 h-3" /> Applied
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-bold text-[#172033] mb-1">{s.title}</h4>
                <p className="text-sm text-[#64748B] leading-relaxed mb-4">{s.description}</p>
                <button
                  type="button"
                  onClick={() => {
                    if (isApplied) {
                      setAppliedSuggestions((prev) => prev.filter((id) => id !== s.id));
                    } else {
                      setAppliedSuggestions((prev) => [...prev, s.id]);
                      showToast(`Suggestion "${s.title}" marked as applied!`);
                    }
                  }}
                  className={`h-11 px-5 rounded-xl text-xs font-semibold transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                    isApplied
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] text-white hover:shadow-lg'
                  }`}
                >
                  {isApplied ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Applied
                    </>
                  ) : (
                    <>
                      <Zap className="w-3.5 h-3.5" /> Apply Suggestion
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  /* ---------------------------------------------------------------- */
  /*  FEATURE 4 – Before & After Comparison                            */
  /* ---------------------------------------------------------------- */
  const renderComparison = () => (
    <div className="space-y-6">
      {comparisonItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E8EAF2] p-8 text-center">
          <p className="text-sm font-bold text-[#172033]">
            Upload a resume in the Resume Analyzer to view side-by-side Before & After rewrites generated from your resume text.
          </p>
        </div>
      ) : (
        comparisonItems.map((item) => {
          const isDone = completedComparisons.includes(item.id);
          const isComparing = comparedItems.includes(item.id);
          return (
            <div
              key={item.id}
              className={`bg-white rounded-2xl border shadow-sm p-5 sm:p-6 space-y-4 transition-all ${
                isDone ? 'border-emerald-200' : 'border-[#E8EAF2]'
              }`}
            >
              <div className="flex items-center justify-between">
                <h4 className="text-base font-bold text-[#172033]">{item.section}</h4>
                {isDone && (
                  <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 inline-flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Completed
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Current */}
                <div className="rounded-xl border border-red-200 overflow-hidden">
                  <div className="bg-red-50 px-4 py-2.5 border-b border-red-200">
                    <span className="text-xs font-bold text-red-700 uppercase">Current / Weak Pattern</span>
                  </div>
                  <div className="p-4">
                    <p className="text-[15px] text-slate-700 leading-relaxed">{item.original}</p>
                  </div>
                </div>
                {/* Improved */}
                <div className="rounded-xl border border-emerald-200 overflow-hidden">
                  <div className="bg-emerald-50 px-4 py-2.5 border-b border-emerald-200 flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-700 uppercase flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> Recommended Structure
                    </span>
                  </div>
                  <div className="p-4">
                    <p className="text-[15px] text-[#172033] leading-relaxed font-medium">{item.improved}</p>
                  </div>
                </div>
              </div>

              {isComparing && (
                <div className="p-4 rounded-xl bg-[#EEF2FF]/70 border border-indigo-200 space-y-1.5 animate-fade-in">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#635BFF] block">
                    Why This Rewrite Works
                  </span>
                  <p className="text-[14px] text-[#172033] leading-relaxed">{item.explanation}</p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleCopy(item.improved, 'Improved text')}
                  className="h-11 px-5 rounded-xl text-sm font-semibold bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] text-white hover:shadow-lg transition-all inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-4 h-4" /> Copy Improved Text
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isDone) {
                      setCompletedComparisons((prev) => prev.filter((id) => id !== item.id));
                    } else {
                      setCompletedComparisons((prev) => [...prev, item.id]);
                      showToast(`"${item.section}" marked as completed!`);
                    }
                  }}
                  className={`h-11 px-5 rounded-xl text-sm font-semibold transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                    isDone
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-white text-[#172033] border border-[#E8EAF2] hover:border-emerald-300'
                  }`}
                >
                  <Check className="w-4 h-4" /> {isDone ? 'Completed' : 'Mark as Completed'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setComparedItems((prev) =>
                      prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id]
                    );
                  }}
                  className={`h-11 px-5 rounded-xl text-sm font-semibold transition-all inline-flex items-center gap-1.5 border cursor-pointer ${
                    isComparing
                      ? 'bg-[#EEF2FF] text-[#635BFF] border-[#635BFF]/40'
                      : 'bg-[#F7F8FC] text-[#475569] border-[#E8EAF2] hover:text-[#172033]'
                  }`}
                >
                  <GitCompareArrows className="w-4 h-4" />
                  <span>{isComparing ? 'Hide Changes' : 'Compare Changes'}</span>
                </button>
              </div>
            </div>
          );
        })
      )}
    </div>
  );

  /* ---------------------------------------------------------------- */
  /*  FEATURE 5 – Job-Specific Optimization                            */
  /* ---------------------------------------------------------------- */
  const renderJobOptimization = () => {
    const relevance = Math.round(jobGapData?.role_readiness_percentage || 0);
    const matchedSkills = jobGapData?.matched_skills || [];
    const missingKeywords = [
      ...(jobGapData?.missing_critical_skills || []),
      ...(jobGapData?.missing_bonus_skills || jobGapData?.missing_secondary_skills || []),
    ];

    return (
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-[#E8EAF2] shadow-sm p-5 sm:p-6">
          <h3 className="text-lg font-bold text-[#172033] mb-1">Optimize for a Target Job</h3>
          <p className="text-[15px] text-[#64748B] mb-5">
            Select any of the {availableRoles.length} benchmark roles to evaluate how well your extracted resume skills align.
          </p>
          <div className="relative max-w-md">
            <select
              value={selectedJob}
              onChange={(e) => setSelectedJob(e.target.value)}
              className="w-full h-12 rounded-xl border border-[#E8EAF2] bg-[#F7F8FC] px-4 pr-10 text-[15px] font-semibold text-[#172033] appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#635BFF]/30 focus:border-[#635BFF]"
            >
              {availableRoles.map((roleName) => (
                <option key={roleName} value={roleName}>
                  {roleName}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-[#64748B] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E8EAF2] shadow-sm p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-6">
          <CircularProgress size={130} score={relevance} label="Relevance" />
          <div className="flex-1">
            <h4 className="text-lg font-bold text-[#172033] mb-1">
              Resume Relevance for {selectedJob}
            </h4>
            <p className="text-[15px] text-[#64748B]">
              Your resume has {relevance}% skill readiness for {selectedJob} ({matchedSkills.length} matched skills, {missingKeywords.length} missing benchmark skills).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-[#E8EAF2] shadow-sm p-5 sm:p-6">
            <h4 className="text-[15px] font-bold text-[#172033] mb-3 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Relevant Skills Present ({matchedSkills.length})
            </h4>
            <div className="flex flex-wrap gap-2">
              {matchedSkills.length > 0 ? (
                matchedSkills.map((sk) => (
                  <span
                    key={sk}
                    className="text-sm font-semibold px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200"
                  >
                    {sk}
                  </span>
                ))
              ) : (
                <span className="text-xs text-[#64748B]">No matched skills detected for {selectedJob}.</span>
              )}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#E8EAF2] shadow-sm p-5 sm:p-6">
            <h4 className="text-[15px] font-bold text-[#172033] mb-3 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" /> Missing Keywords ({missingKeywords.length})
            </h4>
            <div className="flex flex-wrap gap-2">
              {missingKeywords.map((kw) => (
                <span
                  key={kw}
                  className="text-sm font-semibold px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200"
                >
                  {kw}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E8EAF2] shadow-sm p-5 sm:p-6">
          <h4 className="text-[15px] font-bold text-[#172033] mb-3 flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-amber-500" /> Role-Specific Recommendations for {selectedJob}
          </h4>
          <ul className="space-y-2">
            {(jobGapData?.learning_recommendations || []).slice(0, 4).map((rec, i) => (
              <li key={i} className="flex items-start gap-2 text-[15px] text-[#64748B]">
                <Star className="w-4 h-4 text-[#8B5CF6] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#172033]">{rec.skill}:</strong> {rec.actionable_plan || rec.recommended_action}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  };

  /* ---------------------------------------------------------------- */
  /*  FEATURE 6 – Project Description Enhancer (No Fabricated Claims)  */
  /* ---------------------------------------------------------------- */
  const buildFaithfulEnhancement = (rawText) => {
    const clean = (rawText || '').trim();
    if (!clean) {
      return 'Provide a project description above to generate a clearer, action-oriented professional rewrite.';
    }
    let rewritten = clean
      .replace(/^built\b/i, 'Designed and developed')
      .replace(/^worked on\b/i, 'Engineered and contributed to')
      .replace(/^made\b/i, 'Architected and implemented')
      .replace(/^created\b/i, 'Developed and structured')
      .replace(/^responsible for\b/i, 'Spearheaded and executed')
      .replace(/\bhelped with\b/gi, 'collaborated on')
      .replace(/\bused\b/gi, 'leveraged')
      .replace(/\bworked well\b/gi, 'delivered reliable performance')
      .replace(/\bwas useful for\b/gi, 'supported decision-making for');

    if (!/^(Designed|Engineered|Architected|Developed|Implemented|Spearheaded)/i.test(rewritten)) {
      rewritten = `Engineered and implemented ${rewritten.charAt(0).toLowerCase()}${rewritten.slice(1)}`;
    }
    if (!rewritten.endsWith('.')) rewritten += '.';
    return `${rewritten} Structured the workflow for maintainability, clarity, and alignment with ${selectedJob} objectives.`;
  };

  const enhancedDesc = buildFaithfulEnhancement(projectDesc);
  const enhanceExplanation =
    'This rewrite strengthens weak phrasing with executive action verbs ("Designed and developed", "Engineered", "Leveraged") and clarifies technical ownership without inventing any unprovided technologies or fabricated metrics.';

  const renderEnhancer = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#E8EAF2] shadow-sm p-5 sm:p-6 space-y-4">
        <h3 className="text-lg font-bold text-[#172033]">Project Description Enhancer</h3>
        <p className="text-[15px] text-[#64748B]">
          Paste or edit your existing project description below and generate a stronger, clearer professional rewrite based strictly on your input.
        </p>
        <textarea
          value={projectDesc}
          onChange={(e) => setProjectDesc(e.target.value)}
          rows={4}
          className="w-full rounded-xl border border-[#E8EAF2] bg-[#F7F8FC] p-4 text-[15px] text-[#172033] leading-relaxed resize-none focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#635BFF]/30 focus:border-[#635BFF]"
          placeholder="Enter your project description here…"
        />
        <button
          type="button"
          onClick={() => {
            setEnhancedShown(true);
            showToast('Project description enhanced!');
          }}
          className="h-11 px-6 rounded-xl text-sm font-semibold bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] text-white hover:shadow-lg transition-all inline-flex items-center gap-2 cursor-pointer"
        >
          <Sparkles className="w-4 h-4" /> Enhance Project Description
        </button>
      </div>

      {enhancedShown && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-[#E8EAF2] shadow-sm p-5 sm:p-6">
              <h4 className="text-xs font-bold text-[#64748B] uppercase mb-3">Original Description</h4>
              <p className="text-[15px] text-slate-700 leading-relaxed">{projectDesc}</p>
            </div>
            <div className="bg-white rounded-2xl border border-emerald-200 shadow-sm p-5 sm:p-6">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-bold text-emerald-700 uppercase flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> Improved Description
                </h4>
                <button
                  type="button"
                  onClick={() => handleCopy(enhancedDesc, 'Enhanced description')}
                  className="text-xs font-semibold text-[#635BFF] hover:text-[#4F46E5] inline-flex items-center gap-1 bg-purple-50 px-3 py-1.5 rounded-full border border-purple-200 cursor-pointer"
                >
                  <Copy className="w-3 h-3" /> Copy
                </button>
              </div>
              <p className="text-[15px] text-[#172033] leading-relaxed font-medium">{enhancedDesc}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8EAF2] shadow-sm p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <Lightbulb className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-[15px] font-bold text-[#172033] mb-1">Why This Improvement Helps</h4>
                <p className="text-[15px] text-[#64748B] leading-relaxed">{enhanceExplanation}</p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );

  /* ---------------------------------------------------------------- */
  /*  FEATURE 7 – Improvement Checklist                                */
  /* ---------------------------------------------------------------- */
  const checklistDoneCount = checklist.filter((c) => c.done).length;
  const checklistPercent = Math.round((checklistDoneCount / checklist.length) * 100);

  const renderChecklist = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#E8EAF2] shadow-sm p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="text-lg font-bold text-[#172033]">Resume Improvement Checklist</h3>
            <p className="text-[15px] text-[#64748B]">Track your resume improvement tasks step by step.</p>
          </div>
          <span className="text-sm font-bold text-[#172033]">
            {checklistDoneCount} / {checklist.length} complete
          </span>
        </div>

        <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden mb-6">
          <div
            className="bg-gradient-to-r from-[#635BFF] via-[#8B5CF6] to-[#14B8A6] h-full transition-all duration-500 rounded-full"
            style={{ width: `${checklistPercent}%` }}
          />
        </div>

        <div className="space-y-3">
          {checklist.map((item, idx) => (
            <label
              key={item.id}
              className={`flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition-all ${
                item.done
                  ? 'bg-emerald-50/50 border-emerald-200'
                  : 'bg-[#F7F8FC] border-[#E8EAF2] hover:border-purple-200'
              }`}
            >
              <input
                type="checkbox"
                checked={item.done}
                onChange={() => {
                  setChecklist((prev) =>
                    prev.map((c, i) => (i === idx ? { ...c, done: !c.done } : c))
                  );
                }}
                className="w-5 h-5 rounded-md border-2 border-[#E8EAF2] text-[#635BFF] accent-[#635BFF] cursor-pointer"
              />
              <span
                className={`text-[15px] flex-1 ${
                  item.done ? 'line-through text-[#64748B]' : 'font-medium text-[#172033]'
                }`}
              >
                {item.text}
              </span>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                  item.priority === 'High'
                    ? 'bg-red-50 text-red-700 border-red-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                {item.priority}
              </span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  /* ---------------------------------------------------------------- */
  /*  FEATURE 8 – Improvement Progress                                 */
  /* ---------------------------------------------------------------- */
  const totalSuggestions = Math.max(1, mappedSuggestions.length + checklist.length);
  const completedSuggs = appliedSuggestions.length + checklistDoneCount;
  const remainingSuggs = Math.max(0, totalSuggestions - completedSuggs);
  const progressPct = Math.round((completedSuggs / totalSuggestions) * 100);

  const renderProgress = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Suggestions', value: totalSuggestions, color: '#635BFF', icon: ClipboardList },
          { label: 'Completed', value: completedSuggs, color: '#14B8A6', icon: CheckCircle2 },
          { label: 'Remaining', value: remainingSuggs, color: '#F59E0B', icon: AlertTriangle },
          { label: 'Progress', value: `${progressPct}%`, color: '#8B5CF6', icon: TrendingUp },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-2xl border border-[#E8EAF2] shadow-sm p-5 sm:p-6 text-center">
            <div
              className="inline-flex items-center justify-center w-10 h-10 rounded-xl mb-3"
              style={{ backgroundColor: `${stat.color}15` }}
            >
              <stat.icon className="w-5 h-5" style={{ color: stat.color }} />
            </div>
            <div className="text-2xl font-extrabold text-[#172033]">{stat.value}</div>
            <div className="text-sm text-[#64748B] font-medium mt-1">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-[#E8EAF2] shadow-sm p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-[#172033]">Resume Improvement Progress</h3>
          <div className="flex items-center gap-1.5 text-sm font-semibold text-emerald-600">
            <TrendingUp className="w-4 h-4" /> {progressPct}% Completed
          </div>
        </div>
        <div className="w-full bg-slate-100 h-4 rounded-full overflow-hidden">
          <div
            className="bg-gradient-to-r from-[#635BFF] via-[#8B5CF6] to-[#14B8A6] h-full transition-all duration-700 rounded-full relative"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <p className="text-[15px] text-[#64748B] mt-4">
          You&apos;ve completed {completedSuggs} out of {totalSuggestions} total resume improvement tasks and suggestions.
        </p>
      </div>
    </div>
  );

  /* ---------------------------------------------------------------- */
  /*  FEATURE 9 – Download Report                                      */
  /* ---------------------------------------------------------------- */
  const handleDownloadReport = () => {
    const content = [
      'CAREERMATCH AI - RESUME INTELLIGENCE & IMPROVEMENT REPORT',
      '=========================================================',
      `Analyzed Resume: ${resumeContext?.filename || 'None uploaded'}`,
      `Overall Resume Quality Score: ${overallQualityScore}%`,
      `ATS Compatibility Readiness: ${atsScore}%`,
      `Target Job Selected: ${selectedJob}`,
      `Completed Improvement Items: ${completedSuggs} / ${totalSuggestions} (${progressPct}%)`,
      '',
      'TOP AI SUGGESTIONS:',
      ...mappedSuggestions.map(
        (s, i) => `${i + 1}. [${s.priority}] ${s.title} (${s.category})\n   ${s.description}`
      ),
      '',
      'ENHANCED PROJECT DESCRIPTION:',
      enhancedDesc,
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'CareerMatch_AI_Resume_Improvement_Report.txt';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded CareerMatch_AI_Resume_Improvement_Report.txt!');
  };

  const renderDownload = () => (
    <div className="bg-white rounded-2xl border border-[#E8EAF2] shadow-sm p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
      <div className="flex items-start gap-4">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-[#635BFF]/15 to-[#8B5CF6]/15 shrink-0">
          <Download className="w-7 h-7 text-[#635BFF]" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-[#172033] mb-1">Download Improved Resume Report</h3>
          <p className="text-[15px] text-[#64748B] leading-relaxed max-w-2xl">
            Export your complete Resume Quality Score, ATS Readiness checks, before-and-after rewrites, and job-specific optimization checklist.
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={handleDownloadReport}
        className="h-12 px-7 rounded-xl text-sm font-bold bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] text-white hover:shadow-lg transition-all inline-flex items-center gap-2 cursor-pointer shrink-0"
      >
        <Download className="w-4 h-4" /> Download Improved Resume Report
      </button>
    </div>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'quality': return renderQualityScore();
      case 'ats': return renderATS();
      case 'suggestions': return renderSuggestions();
      case 'compare': return renderComparison();
      case 'jobopt': return renderJobOptimization();
      case 'enhancer': return renderEnhancer();
      case 'checklist': return renderChecklist();
      case 'progress': return renderProgress();
      case 'download': return renderDownload();
      case 'all':
      default:
        return (
          <div className="space-y-8">
            {renderQualityScore()}
            {renderATS()}
            {renderProgress()}
            {renderSuggestions()}
            {renderComparison()}
            {renderJobOptimization()}
            {renderEnhancer()}
            {renderChecklist()}
            {renderDownload()}
          </div>
        );
    }
  };

  return (
    <div className="space-y-6 pb-16 font-sans">
      {toast && <Toast message={toast} />}

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-2">
            <span className="p-2.5 rounded-xl bg-[#EEF2FF] text-[#635BFF]">
              <Sparkles className="w-6 h-6" />
            </span>
            <h1 className="text-[26px] sm:text-[30px] font-extrabold text-[#172033]">
              AI Resume Intelligence & Improvement
            </h1>
          </div>
          <p className="text-[15px] text-[#64748B] max-w-2xl leading-relaxed">
            Transform your resume into a stronger, clearer and more job-ready professional profile.
          </p>
        </div>
        {resumeContext ? (
          <span className="self-start md:self-auto px-3.5 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-sm whitespace-nowrap">
            Live Resume Audit • {resumeContext.filename}
          </span>
        ) : (
          <button
            type="button"
            onClick={() => navigate('/resume-analyzer')}
            className="self-start md:self-auto px-4 py-2 rounded-xl text-xs font-bold bg-[#635BFF] text-white cursor-pointer"
          >
            Upload Resume to Generate Suggestions
          </button>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`h-11 px-4 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap transition-all flex items-center gap-2 border cursor-pointer ${
            activeTab === 'all'
              ? 'bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] text-white border-transparent shadow-md'
              : 'bg-white text-[#64748B] border-[#E8EAF2] hover:border-purple-200 hover:text-[#172033]'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>All 9 Workspace Features</span>
        </button>
        {tabConfig.map((tab) => {
          const isActive = activeTab === tab.key;
          const TabIcon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`h-11 px-4 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap transition-all flex items-center gap-2 border cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] text-white border-transparent shadow-md'
                  : 'bg-white text-[#64748B] border-[#E8EAF2] hover:border-purple-200 hover:text-[#172033]'
              }`}
            >
              <TabIcon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-[#E8EAF2] p-12 text-center space-y-3">
          <Loader2 className="w-8 h-8 text-[#635BFF] animate-spin mx-auto" />
          <p className="text-sm font-bold text-[#172033]">
            Running 6-dimension NLP resume audit and generating actionable suggestions...
          </p>
        </div>
      ) : (
        renderTabContent()
      )}
    </div>
  );
}
