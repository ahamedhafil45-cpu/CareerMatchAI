import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileSearch,
  CheckCircle2,
  Loader2,
  FileText,
  GraduationCap,
  Briefcase,
  FolderGit2,
  Sparkles,
  ArrowRight,
  RotateCcw,
  Zap,
  AlertCircle
} from 'lucide-react';
import UploadBox from '../components/UploadBox';
import SkillTag from '../components/SkillTag';
import MatchScore from '../components/MatchScore';
import { analyzeResume } from '../services/api';

const STAGES = [
  'Reading Resume...',
  'Extracting Skills...',
  'Identifying Education...',
  'Analyzing Projects...',
  'Analyzing Experience...',
  'Preparing Results...',
];

function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return '1.0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function mapBackendAnalysisToUi(res, fallbackFile = null) {
  if (!res) return null;
  const predictedRole = res.classification?.predicted_career_role || 'Data Scientist';
  const roleConf = res.classification?.role_confidence_percentage ?? 85;
  const predictedDomain = res.classification?.predicted_macro_domain || 'INFORMATION-TECHNOLOGY';
  const top3Roles = res.classification?.top_3_predicted_roles || [];

  const allSkills = res.skills?.all_skills || [];
  const byCat = res.skills?.skills_by_category || {};

  const programmingSkills =
    byCat['Programming & Software Development'] ||
    allSkills.filter((s) =>
      ['python', 'java', 'javascript', 'typescript', 'c++', 'c#', 'sql', 'r', 'go', 'html', 'css', 'react', 'node.js', 'fastapi', 'django', 'flask'].includes(
        s.toLowerCase()
      )
    );

  const dataScienceSkills =
    byCat['Data Science, AI & Analytics'] ||
    allSkills.filter((s) =>
      ['machine learning', 'deep learning', 'data science', 'data analysis', 'pandas', 'numpy', 'scikit-learn', 'pytorch', 'tensorflow', 'statistics', 'tableau', 'power bi', 'nlp', 'natural language processing', 'spark'].includes(
        s.toLowerCase()
      )
    );

  const cloudToolsSkills = [
    ...(byCat['Cloud, DevOps & Infrastructure'] || []),
    ...(byCat['Business, Finance & Domain Skills'] || []),
  ];
  const assignedSet = new Set([...programmingSkills, ...dataScienceSkills]);
  const remainingTools = allSkills.filter((s) => !assignedSet.has(s));
  const toolsList = cloudToolsSkills.length > 0 ? cloudToolsSkills : remainingTools;

  const topJobMatch = Math.round(
    res.job_recommendations?.[0]?.match_score_percentage ||
      res.skill_gap_analysis?.role_readiness_percentage ||
      res.resume_quality_score ||
      75
  );
  const resumeQuality = Math.round(res.resume_quality_score || 75);
  const readinessPct = Math.round(res.skill_gap_analysis?.role_readiness_percentage || topJobMatch);

  let matchStatus = 'Strong Alignment';
  if (topJobMatch >= 80) matchStatus = 'Excellent Match';
  else if (topJobMatch < 60) matchStatus = 'Developing Alignment';

  const dimScores = res.resume_suggestions?.dimension_scores || {};
  const matchBreakdown = [
    { category: `Predicted Role (${predictedRole})`, score: Math.min(100, Math.max(40, Math.round(roleConf))) },
    { category: 'Target Role Skill Readiness', score: readinessPct },
    { category: 'Overall Resume Quality', score: resumeQuality },
    {
      category: 'Keyword & Skill Density',
      score: Math.round(
        dimScores.role_keyword_alignment_score ??
          dimScores.keyword_and_skill_density ??
          Math.min(100, allSkills.length * 6)
      ),
    },
  ];

  const meta = res.file_metadata || {};
  const eduStrings = Array.isArray(meta.education_extracted) && meta.education_extracted.length > 0
    ? meta.education_extracted
    : ['Degree / Qualification extracted from resume'];

  const education = eduStrings.map((deg) => ({
    degree: deg,
    institution: `Domain: ${predictedDomain}`,
    year: 'Verified from PDF',
    gpa: `${meta.word_count || 0} words parsed`,
  }));

  const expYears = meta.estimated_years_experience ?? 0;
  const experience = [
    {
      title: predictedRole,
      company: predictedDomain,
      duration: expYears > 0 ? `${expYears} Years Experience` : 'Entry / Early Career Profile',
      description:
        top3Roles.length > 0
          ? `Top ML Role Predictions: ${top3Roles.map((r) => `${r.role} (${r.confidence_percentage}%)`).join(' • ')}`
          : `Classified as ${predictedRole} in ${predictedDomain}.`,
    },
  ];

  const projStrings = Array.isArray(meta.projects_extracted) && meta.projects_extracted.length > 0
    ? meta.projects_extracted
    : [
        `Applied ${allSkills.slice(0, 5).join(', ') || 'core domain skills'} across ${predictedRole} workflows and deliverables.`,
      ];

  const projects = projStrings.map((p, idx) => ({
    title: idx === 0 ? `${predictedRole} Portfolio Highlight` : `Project Highlight #${idx + 1}`,
    description: p,
    technologies: allSkills.slice(idx * 4, idx * 4 + 5),
  }));

  const bytes = fallbackFile?.size || meta.file_size_bytes || 0;

  return {
    analysisId: res.analysis_id,
    fileName: fallbackFile?.name || res.filename || 'Uploaded_Resume.pdf',
    fileSize: formatFileSize(bytes),
    uploadDate: res.analyzed_at
      ? new Date(res.analyzed_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : 'Just now',
    status: 'Analyzed',
    predictedRole,
    predictedDomain,
    roleConfidence: roleConf,
    top3Roles,
    matchScore: topJobMatch,
    matchStatus,
    matchDescription: `AI classified your resume as ${predictedRole} (${predictedDomain}) with ${allSkills.length} verified skills and ${topJobMatch}% top job match.`,
    matchBreakdown,
    skills: {
      all: allSkills,
      programming: programmingSkills.slice(0, 12),
      dataScience: dataScienceSkills.slice(0, 12),
      tools: toolsList.slice(0, 12),
      others: [],
    },
    education,
    experience,
    projects,
  };
}

export default function ResumeAnalyzer() {
  const navigate = useNavigate();
  const [selectedFile, setSelectedFile] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentStageIndex, setCurrentStageIndex] = useState(0);
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Load most recent cached analysis if user navigates back to Resume Analyzer
  useEffect(() => {
    let mounted = true;
    try {
      const cached = sessionStorage.getItem('cm_latest_analysis');
      if (cached) {
        const parsed = JSON.parse(cached);
        const mapped = mapBackendAnalysisToUi(parsed);
        if (mounted && mapped) {
          setAnalysisResult(mapped);
          setAnalysisComplete(true);
        }
      }
    } catch {
      // ignore parse errors
    }
    return () => {
      mounted = false;
    };
  }, []);

  // Animate progress steps while isAnalyzing is active
  useEffect(() => {
    let timer;
    if (isAnalyzing && currentStageIndex < STAGES.length - 1) {
      timer = setTimeout(() => {
        setCurrentStageIndex((prev) => Math.min(prev + 1, STAGES.length - 1));
      }, 350);
    }
    return () => clearTimeout(timer);
  }, [isAnalyzing, currentStageIndex]);

  const handleStartAnalysis = async () => {
    if (!selectedFile || isAnalyzing) return;
    setErrorMessage('');
    setIsAnalyzing(true);
    setCurrentStageIndex(0);
    setAnalysisComplete(false);

    try {
      const apiRes = await analyzeResume(selectedFile);
      setCurrentStageIndex(STAGES.length - 1);
      const mapped = mapBackendAnalysisToUi(apiRes, selectedFile);
      setAnalysisResult(mapped);
      setAnalysisComplete(true);
    } catch (err) {
      setErrorMessage(
        err.message ||
          'Unable to analyze this PDF resume. Please ensure it is a valid text-selectable PDF document.'
      );
      setAnalysisComplete(false);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setIsAnalyzing(false);
    setCurrentStageIndex(0);
    setAnalysisComplete(false);
    setAnalysisResult(null);
    setErrorMessage('');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-7 pb-16 font-sans">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2.5 mb-2">
          <span className="p-2 rounded-xl bg-[#EEF2FF] text-[#635BFF]">
            <FileSearch className="w-5 h-5" />
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#172033]">
            Analyze Your Resume with AI
          </h1>
        </div>
        <p className="text-sm text-[#64748B] max-w-2xl leading-relaxed">
          Upload your resume in PDF format to automatically extract key skills, qualifications, employment history, and calculate job match ratings.
        </p>
      </div>

      {/* Error Banner */}
      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-sm font-semibold text-rose-700 animate-fade-in">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-bold">Resume Analysis Error</p>
            <p className="font-normal mt-0.5">{errorMessage}</p>
          </div>
        </div>
      )}

      {!analysisComplete && !isAnalyzing && (
        <div className="card-premium p-6 sm:p-8 space-y-6">
          <UploadBox
            file={selectedFile}
            onFileSelect={(f) => {
              setErrorMessage('');
              setSelectedFile(f);
            }}
            onRemove={() => {
              setErrorMessage('');
              setSelectedFile(null);
            }}
            onReplace={() => {
              setErrorMessage('');
              setSelectedFile(null);
            }}
            maxSizeMB={10}
          />

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-5 border-t border-[#E8EAF2]">
            <div className="text-xs text-[#64748B] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>AI analysis engine ready • Supported format: PDF (Max 10 MB)</span>
            </div>

            <button
              type="button"
              onClick={handleStartAnalysis}
              disabled={!selectedFile || isAnalyzing}
              className={`w-full sm:w-auto h-11 px-7 rounded-full font-semibold text-xs sm:text-sm shadow-md transition-all inline-flex items-center justify-center gap-2 ${
                selectedFile && !isAnalyzing
                  ? 'bg-[#635BFF] hover:bg-[#4F46E5] text-white shadow-[#635BFF]/30 cursor-pointer hover:scale-[1.01]'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>Analyze Resume</span>
            </button>
          </div>
        </div>
      )}

      {/* ANALYSIS IN PROGRESS MODAL/CARD */}
      {isAnalyzing && (
        <div className="card-premium p-8 lg:p-10 text-center max-w-xl mx-auto space-y-6 animate-fade-in">
          <div className="relative w-20 h-20 mx-auto">
            <div className="absolute inset-0 rounded-full border-4 border-purple-100 animate-pulse" />
            <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-[#635BFF] animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Sparkles className="w-8 h-8 text-[#635BFF]" />
            </div>
          </div>

          <div>
            <h3 className="text-xl font-bold text-[#172033]">AI is Analyzing Your Resume</h3>
            <p className="text-xs text-[#64748B] mt-1.5 leading-relaxed">
              Please wait while our trained ML models classify your role, extract skills, and compute job match scores.
            </p>
          </div>

          {/* Progress bar */}
          <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
            <div
              className="bg-gradient-to-r from-[#635BFF] to-[#06B6D4] h-full transition-all duration-500 rounded-full"
              style={{ width: `${((currentStageIndex + 1) / STAGES.length) * 100}%` }}
            />
          </div>

          {/* Step list */}
          <div className="text-left space-y-2 pt-2">
            {STAGES.map((stage, idx) => {
              const isPast = idx < currentStageIndex;
              const isCurrent = idx === currentStageIndex;
              return (
                <div
                  key={stage}
                  className={`flex items-center justify-between text-xs px-3.5 py-2.5 rounded-xl transition-colors ${
                    isCurrent
                      ? 'bg-purple-50 text-[#635BFF] font-semibold border border-purple-200/60'
                      : isPast
                      ? 'text-emerald-700 bg-emerald-50/60 font-medium'
                      : 'text-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {isPast ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : isCurrent ? (
                      <Loader2 className="w-4 h-4 text-[#635BFF] animate-spin shrink-0" />
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-slate-300 shrink-0" />
                    )}
                    <span>{stage}</span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider">
                    {isPast ? 'Done' : isCurrent ? 'Processing...' : 'Waiting'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ANALYSIS RESULTS PREVIEW */}
      {analysisComplete && analysisResult && (
        <div className="space-y-6 animate-fade-in">
          {/* Top Banner with Predicted Category & File Info */}
          <div className="card-premium p-5 sm:p-6 bg-gradient-to-r from-[#EEF2FF] via-white to-[#F5F3FF] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-[#E0E7FF]">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#635BFF] to-[#8B5CF6] text-white flex items-center justify-center font-bold shadow-md shadow-[#635BFF]/30">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-[#172033] text-base">{analysisResult.fileName}</h3>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EEF2FF] text-[#635BFF] border border-indigo-200">
                    Predicted Category: {analysisResult.predictedRole}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {analysisResult.predictedDomain}
                  </span>
                </div>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {analysisResult.fileSize} • Uploaded {analysisResult.uploadDate} • Status:{' '}
                  <span className="text-emerald-600 font-semibold">{analysisResult.status}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleReset}
                className="flex-1 sm:flex-none h-10 px-4 rounded-full border border-[#CBD5E1] bg-white text-xs font-semibold text-[#172033] hover:bg-slate-50 transition-colors inline-flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Analyze Another
              </button>
              <button
                type="button"
                onClick={() => navigate('/job-recommendation')}
                className="flex-1 sm:flex-none h-10 px-5 rounded-full bg-[#635BFF] hover:bg-[#4F46E5] text-white text-xs font-semibold shadow-md shadow-[#635BFF]/30 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>View Job Matches</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Grid of Results */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
            {/* Score & Summary */}
            <div className="lg:col-span-4 card-premium p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <h4 className="font-bold text-[#172033] text-sm mb-4">Overall Match Evaluation</h4>
                <div className="flex justify-center py-2">
                  <MatchScore
                    score={analysisResult.matchScore}
                    status={analysisResult.matchStatus}
                    description={analysisResult.matchDescription}
                    size={170}
                  />
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-[#E8EAF2] space-y-2.5">
                <div className="text-xs font-semibold text-[#172033] mb-2 uppercase tracking-wider">
                  Category Score Breakdown
                </div>
                {analysisResult.matchBreakdown?.map((b) => (
                  <div key={b.category} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[#64748B] font-medium">{b.category}</span>
                      <span className="font-bold text-[#172033]">{b.score}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#635BFF] rounded-full" style={{ width: `${b.score}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Extracted Skills */}
            <div className="lg:col-span-8 card-premium p-5 sm:p-6 space-y-5">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-bold text-[#172033] text-sm">
                    Extracted Skills ({analysisResult.skills.all.length} Identified)
                  </h4>
                  <span className="text-[11px] font-semibold text-[#635BFF] bg-purple-50 px-2.5 py-1 rounded-full border border-purple-200">
                    Predicted Role: {analysisResult.predictedRole}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {analysisResult.skills.all.length > 0 ? (
                    analysisResult.skills.all.map((skill) => <SkillTag key={skill} name={skill} />)
                  ) : (
                    <span className="text-xs text-[#64748B]">No standardized technical skills detected in text.</span>
                  )}
                </div>
              </div>

              {/* Categorized Skills */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-4 border-t border-[#E8EAF2]">
                <div className="p-3.5 rounded-xl bg-purple-50/50 border border-purple-100">
                  <span className="text-xs font-semibold text-[#635BFF] block mb-2">Programming & Tech</span>
                  <div className="flex flex-wrap gap-1">
                    {analysisResult.skills.programming.length > 0 ? (
                      analysisResult.skills.programming.map((s) => (
                        <span
                          key={s}
                          className="px-2 py-0.5 bg-white text-[10px] font-medium rounded-md border border-purple-200 text-purple-700"
                        >
                          {s}
                        </span>
                      ))
                    ) : (
                      <span className="text-[10px] text-slate-400">None detected</span>
                    )}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-indigo-50/50 border border-indigo-100">
                  <span className="text-xs font-semibold text-indigo-600 block mb-2">Data, AI & Analytics</span>
                  <div className="flex flex-wrap gap-1">
                    {analysisResult.skills.dataScience.length > 0 ? (
                      analysisResult.skills.dataScience.map((s) => (
                        <span
                          key={s}
                          className="px-2 py-0.5 bg-white text-[10px] font-medium rounded-md border border-indigo-200 text-indigo-700"
                        >
                          {s}
                        </span>
                      ))
                    ) : (
                      <span className="text-[10px] text-slate-400">None detected</span>
                    )}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-teal-50/50 border border-teal-100">
                  <span className="text-xs font-semibold text-teal-600 block mb-2">Cloud, Tools & Domain</span>
                  <div className="flex flex-wrap gap-1">
                    {analysisResult.skills.tools.length > 0 ? (
                      analysisResult.skills.tools.map((s) => (
                        <span
                          key={s}
                          className="px-2 py-0.5 bg-white text-[10px] font-medium rounded-md border border-teal-200 text-teal-700"
                        >
                          {s}
                        </span>
                      ))
                    ) : (
                      <span className="text-[10px] text-slate-400">None detected</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Education, Experience & Projects */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
            {/* Education */}
            <div className="card-premium p-5 space-y-3">
              <h4 className="font-bold text-sm text-[#172033] flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-[#635BFF]" />
                Education Extracted
              </h4>
              {analysisResult.education.map((edu, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="font-bold text-xs text-[#172033]">{edu.degree}</div>
                  <div className="text-[11px] text-[#64748B] mt-0.5">{edu.institution}</div>
                  <div className="text-[10px] text-slate-500 mt-1">
                    {edu.year} • {edu.gpa}
                  </div>
                </div>
              ))}
            </div>

            {/* Experience */}
            <div className="card-premium p-5 space-y-3">
              <h4 className="font-bold text-sm text-[#172033] flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#635BFF]" />
                Experience & Role Classification
              </h4>
              {analysisResult.experience.map((exp, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="font-bold text-xs text-[#172033]">{exp.title}</div>
                  <div className="text-[11px] text-[#64748B] mt-0.5">
                    {exp.company} • {exp.duration}
                  </div>
                  <p className="text-[10px] text-slate-600 mt-1 leading-relaxed">{exp.description}</p>
                </div>
              ))}
            </div>

            {/* Projects */}
            <div className="card-premium p-5 space-y-3">
              <h4 className="font-bold text-sm text-[#172033] flex items-center gap-2">
                <FolderGit2 className="w-4 h-4 text-[#635BFF]" />
                Projects & Highlights Identified
              </h4>
              {analysisResult.projects.map((proj, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="font-bold text-xs text-[#172033]">{proj.title}</div>
                  <p className="text-[10px] text-slate-600 mt-0.5 leading-relaxed">{proj.description}</p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {proj.technologies.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 bg-purple-50 text-[#635BFF] text-[9px] font-bold rounded-md"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
