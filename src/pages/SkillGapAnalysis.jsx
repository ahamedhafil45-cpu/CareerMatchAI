import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChartNoAxesCombined,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Search,
  ChevronDown,
  Check,
  Layers,
  Loader2
} from 'lucide-react';
import {
  analyzeSkillGap,
  getBenchmarkRoles,
  loadLatestUserAnalysis,
} from '../services/api';

const DEFAULT_ROLES = [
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
  'Database Administrator',
  'Business Intelligence Analyst',
  'Product Manager',
  'UI/UX Designer',
  'Mobile App Developer',
  'QA Engineer',
  'System Administrator',
  'Network Engineer',
];

export default function SkillGapAnalysis() {
  const navigate = useNavigate();
  const [rolesList, setRolesList] = useState(DEFAULT_ROLES);
  const [selectedRole, setSelectedRole] = useState('Data Scientist');
  const [candidateSkills, setCandidateSkills] = useState([]);
  const [resumeFilename, setResumeFilename] = useState('');
  const [gapResult, setGapResult] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [roleSearchQuery, setRoleSearchQuery] = useState('');
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Load benchmark roles + user's latest extracted skills on mount
  const initSkillGapContext = useCallback(async () => {
    setIsLoading(true);
    try {
      const [rolesRes, latest] = await Promise.all([
        getBenchmarkRoles().catch(() => null),
        loadLatestUserAnalysis().catch(() => null),
      ]);

      let availableRoleNames = DEFAULT_ROLES;
      if (rolesRes?.roles?.length > 0) {
        availableRoleNames = rolesRes.roles.map((r) => r.role);
        setRolesList(availableRoleNames);
      }

      if (latest && latest.skills?.all_skills?.length > 0) {
        const extracted = latest.skills.all_skills;
        const predRole = latest.classification?.predicted_career_role || 'Data Scientist';
        setCandidateSkills(extracted);
        setResumeFilename(latest.filename || 'Uploaded_Resume.pdf');
        if (availableRoleNames.includes(predRole)) {
          setSelectedRole(predRole);
        }
      } else {
        setCandidateSkills([]);
        setResumeFilename('');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    initSkillGapContext();
    const onUpdate = () => initSkillGapContext();
    window.addEventListener('analysisUpdated', onUpdate);
    return () => window.removeEventListener('analysisUpdated', onUpdate);
  }, [initSkillGapContext]);

  // Run backend Skill Gap Analysis whenever selectedRole or candidateSkills change
  useEffect(() => {
    let active = true;
    async function runAnalysis() {
      setIsLoading(true);
      try {
        const res = await analyzeSkillGap({
          candidate_skills: candidateSkills,
          target_role: selectedRole,
        });
        if (active) {
          setGapResult(res);
        }
      } catch {
        if (active) {
          setGapResult(null);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }
    runAnalysis();
    return () => {
      active = false;
    };
  }, [selectedRole, candidateSkills]);

  const filteredRoles = rolesList.filter((role) =>
    role.toLowerCase().includes(roleSearchQuery.trim().toLowerCase())
  );

  const coverage = Math.round(gapResult?.role_readiness_percentage || 0);
  const readinessLevel = gapResult?.readiness_level || 'Developing Alignment';
  const matchedSkills = gapResult?.matched_skills || [];
  const missingCritical = gapResult?.missing_critical_skills || [];
  const missingSecondary = gapResult?.missing_bonus_skills || gapResult?.missing_secondary_skills || [];
  const additionalSkills = gapResult?.additional_skills || [];

  const learningRoadmap = (gapResult?.learning_recommendations || []).map((rec, i) => {
    const isHigh = String(rec.priority || '').toLowerCase().includes('high') || i < missingCritical.length;
    return {
      skill: rec.skill,
      priority: isHigh ? 'High Priority' : 'Medium Priority',
      importance:
        rec.why_important ||
        (isHigh
          ? `Core technical competency frequently required in ${selectedRole} job descriptions.`
          : `Valuable secondary competency that strengthens breadth for ${selectedRole} roles.`),
      action:
        rec.actionable_plan ||
        rec.recommended_action ||
        `Build a practical portfolio project demonstrating ${rec.skill} for ${selectedRole} workflows.`,
      estimatedTime: isHigh ? '2–3 Weeks' : '1–2 Weeks',
    };
  });

  return (
    <div className="space-y-7 pb-14 font-sans animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="p-2.5 rounded-xl bg-[#EEF2FF] text-[#635BFF] shadow-2xs">
              <ChartNoAxesCombined className="w-6 h-6" />
            </span>
            <h1 className="text-[26px] sm:text-[30px] font-extrabold text-[#172033] tracking-tight">
              Skill Gap Analysis
            </h1>
          </div>
          <p className="text-[15px] text-[#64748B] max-w-2xl leading-relaxed">
            Compare your extracted resume skills against {rolesList.length} industry target career roles and get a prioritized learning roadmap.
          </p>
        </div>

        <span className="self-start lg:self-auto px-4 py-2 rounded-full text-[13px] font-bold bg-[#EEF2FF] text-[#635BFF] border border-indigo-200">
          {rolesList.length} Career Roles Supported
        </span>
      </div>

      {/* Active Resume Skills Banner */}
      {resumeFilename ? (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-[#EEF2FF] via-white to-[#F5F3FF] border border-[#E0E7FF] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#635BFF] text-white">
              Active Resume
            </span>
            <p className="text-sm text-[#172033] font-medium">
              Comparing <strong>{candidateSkills.length} extracted skills</strong> from{' '}
              <strong>{resumeFilename}</strong> against target role <strong>{selectedRole}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/resume-analyzer')}
            className="text-xs font-bold text-[#635BFF] hover:underline cursor-pointer"
          >
            Analyze Different Resume →
          </button>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-amber-900 font-medium">
            No resume has been analyzed in this session yet (0 candidate skills loaded). Upload your PDF resume in the <strong>Resume Analyzer</strong> to compare your actual skills!
          </p>
          <button
            type="button"
            onClick={() => navigate('/resume-analyzer')}
            className="px-4 py-2 rounded-xl bg-[#635BFF] text-white text-xs font-bold cursor-pointer"
          >
            Upload Resume Now
          </button>
        </div>
      )}

      {/* LARGE SEARCHABLE ROLE SELECTOR CARD */}
      <div className="card-premium p-6 sm:p-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7" ref={dropdownRef}>
            <label className="block text-[15px] font-bold text-[#172033] mb-2">
              Select or Search Target Career Role ({rolesList.length} Roles Available)
            </label>

            <div className="relative">
              <div
                onClick={() => setIsDropdownOpen(true)}
                className="w-full h-12 px-4 rounded-xl bg-[#F7F8FC] border border-[#E8EAF2] focus-within:bg-white focus-within:border-[#635BFF] focus-within:ring-3 focus-within:ring-[#635BFF]/15 flex items-center justify-between gap-3 cursor-pointer transition-all"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <Search className="w-5 h-5 text-[#635BFF] shrink-0" />
                  <input
                    type="text"
                    value={isDropdownOpen ? roleSearchQuery : selectedRole}
                    onFocus={() => {
                      setIsDropdownOpen(true);
                      setRoleSearchQuery('');
                    }}
                    onChange={(e) => {
                      setRoleSearchQuery(e.target.value);
                      setIsDropdownOpen(true);
                    }}
                    placeholder="Search or select your target career role..."
                    className="w-full bg-transparent text-[15px] font-bold text-[#172033] placeholder-[#64748B] focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsDropdownOpen(!isDropdownOpen);
                    if (!isDropdownOpen) setRoleSearchQuery('');
                  }}
                  className="p-1 text-[#64748B] hover:text-[#172033] cursor-pointer"
                  aria-label="Toggle career role list"
                >
                  <ChevronDown
                    className={`w-5 h-5 transition-transform duration-200 ${
                      isDropdownOpen ? 'rotate-180 text-[#635BFF]' : ''
                    }`}
                  />
                </button>
              </div>

              {/* Searchable Dropdown List of Roles */}
              {isDropdownOpen && (
                <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl border border-[#E8EAF2] shadow-2xl z-50 max-h-80 overflow-y-auto divide-y divide-[#F1F5F9] animate-fade-in">
                  {filteredRoles.length === 0 ? (
                    <div className="p-4 text-center text-[14px] text-[#64748B]">
                      No career role matching &ldquo;{roleSearchQuery}&rdquo;
                    </div>
                  ) : (
                    filteredRoles.map((role) => {
                      const isSelected = role === selectedRole;
                      return (
                        <button
                          key={role}
                          type="button"
                          onClick={() => {
                            setSelectedRole(role);
                            setRoleSearchQuery('');
                            setIsDropdownOpen(false);
                          }}
                          className={`w-full px-4 py-3 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-[#EEF2FF] text-[#635BFF]'
                              : 'hover:bg-[#F7F8FC] text-[#172033]'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span className="w-6 h-6 rounded-lg bg-slate-100 text-xs font-bold text-[#64748B] flex items-center justify-center">
                              {rolesList.indexOf(role) + 1}
                            </span>
                            <span className="text-[15px] font-bold">{role}</span>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#EEF2FF] text-[#635BFF]">
                              Benchmark Role
                            </span>
                            {isSelected && <Check className="w-4 h-4 text-[#635BFF]" />}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Overall Skill Coverage Summary */}
          <div className="lg:col-span-5 p-5 rounded-2xl bg-gradient-to-br from-[#F7F8FC] to-[#EEF2FF]/70 border border-[#E0E7FF] flex items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-[#635BFF]">
                Overall Skill Coverage • {readinessLevel}
              </span>
              <h2 className="text-xl font-extrabold text-[#172033]">{selectedRole}</h2>
              <p className="text-[14px] text-[#475569]">
                {matchedSkills.length} Matched • {missingCritical.length + missingSecondary.length} Missing • {additionalSkills.length} Additional
              </p>
            </div>

            <div className="w-20 h-20 rounded-2xl bg-white border border-indigo-100 shadow-sm flex flex-col items-center justify-center shrink-0">
              {isLoading ? (
                <Loader2 className="w-6 h-6 text-[#635BFF] animate-spin" />
              ) : (
                <>
                  <span className="text-2xl font-extrabold text-[#635BFF]">
                    {coverage}%
                  </span>
                  <span className="text-[11px] font-bold text-[#64748B]">Match</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Coverage Progress Bar */}
        <div className="mt-5 pt-4 border-t border-[#E8EAF2]">
          <div className="flex items-center justify-between text-[14px] font-bold mb-2">
            <span className="text-[#172033]">
              Role Readiness Progress for {selectedRole}
            </span>
            <span className="text-[#635BFF]">{coverage}% Ready</span>
          </div>
          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#635BFF] via-[#8B5CF6] to-[#14B8A6] rounded-full transition-all duration-500"
              style={{ width: `${coverage}%` }}
            />
          </div>
        </div>
      </div>

      {/* MATCHED SKILLS VS MISSING SKILLS OVERVIEW */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Matched Skills Card (Green Badges) */}
        <div className="card-premium p-6 sm:p-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[20px] font-extrabold text-[#172033] flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
              <span>Matched Skills</span>
            </h2>
            <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-50 text-[#16A34A] border border-emerald-200">
              {matchedSkills.length} Verified
            </span>
          </div>

          <p className="text-[14px] text-[#64748B] leading-relaxed">
            Your resume already demonstrates proficiency in these benchmark competencies for{' '}
            <strong className="text-[#172033]">{selectedRole}</strong>:
          </p>

          <div className="flex flex-wrap gap-2.5 pt-1">
            {matchedSkills.length > 0 ? (
              matchedSkills.map((skill) => (
                <span
                  key={skill}
                  className="px-3.5 py-2 rounded-xl text-[14px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-2 shadow-2xs"
                >
                  <Check className="w-4 h-4 text-[#16A34A] stroke-[2.5]" />
                  <span>{skill}</span>
                </span>
              ))
            ) : (
              <p className="text-sm text-[#64748B]">
                No matched skills found for {selectedRole}. Upload a resume or select a role aligned with your background.
              </p>
            )}
          </div>
        </div>

        {/* Missing Skills Summary Card (Amber Badges) */}
        <div className="card-premium p-6 sm:p-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[20px] font-extrabold text-[#172033] flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-[#F59E0B]" />
              <span>Missing Skills to Acquire</span>
            </h2>
            <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-amber-50 text-amber-800 border border-amber-200">
              {learningRoadmap.length} Skill Gaps
            </span>
          </div>

          <p className="text-[14px] text-[#64748B] leading-relaxed">
            Acquiring and adding these high-impact skills to your resume will directly increase your{' '}
            <strong className="text-[#172033]">{selectedRole}</strong> readiness score:
          </p>

          <div className="flex flex-wrap gap-2.5 pt-1">
            {learningRoadmap.length > 0 ? (
              learningRoadmap.map((item) => (
                <span
                  key={item.skill}
                  className="px-3.5 py-2 rounded-xl text-[14px] font-bold bg-amber-50 text-amber-900 border border-amber-200 flex items-center gap-2 shadow-2xs"
                >
                  <AlertTriangle className="w-4 h-4 text-[#F59E0B]" />
                  <span>{item.skill}</span>
                  <span className="text-xs px-2 py-0.5 rounded-md bg-white text-amber-800 border border-amber-200">
                    {item.priority}
                  </span>
                </span>
              ))
            ) : (
              <p className="text-sm text-emerald-700 font-semibold">
                All core benchmark skills for {selectedRole} are covered!
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ADDITIONAL CANDIDATE SKILLS CARD */}
      {additionalSkills.length > 0 && (
        <div className="card-premium p-6 sm:p-7 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-extrabold text-[#172033] flex items-center gap-2.5">
              <Layers className="w-5 h-5 text-[#635BFF]" />
              <span>Additional Candidate Skills Beyond Target Role Benchmark</span>
            </h2>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EEF2FF] text-[#635BFF]">
              {additionalSkills.length} Bonus Skills
            </span>
          </div>
          <p className="text-xs text-[#64748B]">
            These verified skills from your resume provide cross-functional value in hybrid or adjacent roles:
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {additionalSkills.map((sk) => (
              <span
                key={sk}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#EEF2FF] text-[#635BFF] border border-indigo-200"
              >
                {sk}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* DETAILED SKILL IMPORTANCE, PRIORITY & RECOMMENDED LEARNING ACTIONS */}
      <div className="card-premium p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-[21px] font-extrabold text-[#172033] flex items-center gap-2.5">
              <BookOpen className="w-5 h-5 text-[#635BFF]" />
              <span>Skill Importance & Recommended Learning Roadmap</span>
            </h2>
            <p className="text-[14px] text-[#64748B] mt-1">
              Actionable steps prioritized by hiring impact for <strong className="text-[#172033]">{selectedRole}</strong>.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {learningRoadmap.map((item, idx) => {
            const isHigh = item.priority.includes('High');
            return (
              <div
                key={item.skill}
                className="p-5 sm:p-6 rounded-2xl bg-[#F7F8FC] border border-[#E8EAF2] hover:border-indigo-200 transition-all space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-xl bg-[#EEF2FF] text-[#635BFF] font-extrabold text-[15px] flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <h3 className="text-[17px] sm:text-[18px] font-extrabold text-[#172033]">
                      {item.skill}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-extrabold border ${
                        isHigh
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {item.priority}
                    </span>
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-white text-[#475569] border border-[#E8EAF2]">
                      Est. {item.estimatedTime}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  <div className="p-4 rounded-xl bg-white border border-[#E8EAF2]">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#64748B] block mb-1.5">
                      Why This Skill Matters (Skill Importance)
                    </span>
                    <p className="text-[14px] sm:text-[15px] text-[#172033] leading-relaxed">
                      {item.importance}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#EEF2FF]/60 border border-indigo-100">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#635BFF] block mb-1.5">
                      Recommended Learning Action
                    </span>
                    <p className="text-[14px] sm:text-[15px] text-[#172033] font-medium leading-relaxed">
                      {item.action}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
