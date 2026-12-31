import { useState, useRef } from 'react';
import {
  User,
  Mail,
  Phone,
  MapPin,
  GraduationCap,
  Briefcase,
  Code,
  Heart,
  Edit2,
  Plus,
  Trash2,
  Check,
  Save,
  X,
  Camera,
  FolderGit2,
  AlertCircle
} from 'lucide-react';

const INITIAL_PERSONAL = {
  fullName: 'Ahamed Hafil',
  email: 'ahamedhafil@email.com',
  phone: '+1 (555) 234-5678',
  location: 'New York, NY',
  headline: 'Aspiring Data Analyst & Machine Learning Practitioner',
  avatar:
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&h=160&q=80',
};

const INITIAL_EDUCATION = [
  {
    id: 1,
    degree: 'Bachelor of Science in Computer Science',
    institution: 'Tech University',
    department: 'Data Science & Computing',
    graduationYear: '2024',
  },
];

const INITIAL_SKILLS = {
  technical: ['Python', 'SQL', 'Data Analysis', 'Statistics', 'Machine Learning'],
  programming: ['Python', 'JavaScript', 'SQL', 'HTML/CSS'],
  tools: ['Git', 'Excel', 'Power BI', 'VS Code', 'Jupyter Notebook'],
  soft: ['Problem Solving', 'Critical Thinking', 'Team Collaboration', 'Communication'],
};

const INITIAL_EXPERIENCES = [
  {
    id: 1,
    jobTitle: 'Data Analyst Intern',
    organization: 'Analytics Co.',
    duration: 'Jun 2023 - Dec 2023',
    responsibilities:
      'Analyzed business KPIs, cleaned 50K+ row datasets in Python/Pandas, and built automated SQL reporting queries.',
  },
];

const INITIAL_PROJECTS = [
  {
    id: 1,
    title: 'Student Performance & Churn Predictor',
    description:
      'Built an end-to-end machine learning pipeline using Python, Scikit-learn, and Pandas to forecast retention outcomes.',
    technologies: 'Python, Scikit-learn, Pandas, Matplotlib, SQL',
  },
];

const INITIAL_PREFERENCES = {
  preferredRole: 'Data Analyst',
  preferredIndustry: 'Technology & AI SaaS',
  preferredLocation: 'Remote / New York, NY',
  experienceLevel: 'Entry Level (0-2 years)',
  workMode: 'Remote',
};

function loadSaved(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export default function MyProfile() {
  const [isEditing, setIsEditing] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const fileInputRef = useRef(null);

  const [personalInfo, setPersonalInfo] = useState(() => ({
    ...INITIAL_PERSONAL,
    ...loadSaved('cm_profile_personal', INITIAL_PERSONAL),
  }));
  const [education, setEducation] = useState(() =>
    loadSaved('cm_profile_education', INITIAL_EDUCATION)
  );
  const [skills, setSkills] = useState(() =>
    loadSaved('cm_profile_skills', INITIAL_SKILLS)
  );
  const [experiences, setExperiences] = useState(() =>
    loadSaved('cm_profile_experiences', INITIAL_EXPERIENCES)
  );
  const [projects, setProjects] = useState(() =>
    loadSaved('cm_profile_projects', INITIAL_PROJECTS)
  );
  const [preferences, setPreferences] = useState(() =>
    loadSaved('cm_profile_preferences', INITIAL_PREFERENCES)
  );

  // Backup snapshot when entering edit mode so Cancel restores cleanly
  const [snapshot, setSnapshot] = useState(null);

  const [newSkillInput, setNewSkillInput] = useState('');
  const [activeSkillCategory, setActiveSkillCategory] = useState('technical');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const handleStartEdit = () => {
    setSnapshot({
      personalInfo: JSON.parse(JSON.stringify(personalInfo)),
      education: JSON.parse(JSON.stringify(education)),
      skills: JSON.parse(JSON.stringify(skills)),
      experiences: JSON.parse(JSON.stringify(experiences)),
      projects: JSON.parse(JSON.stringify(projects)),
      preferences: JSON.parse(JSON.stringify(preferences)),
    });
    setErrorMessage('');
    setIsEditing(true);
  };

  const handleCancelChanges = () => {
    if (snapshot) {
      setPersonalInfo(snapshot.personalInfo);
      setEducation(snapshot.education);
      setSkills(snapshot.skills);
      setExperiences(snapshot.experiences);
      setProjects(snapshot.projects);
      setPreferences(snapshot.preferences);
    }
    setErrorMessage('');
    setIsEditing(false);
    showToast('Changes discarded.');
  };

  const handleSaveAll = () => {
    setErrorMessage('');
    if (!personalInfo.fullName.trim()) {
      setErrorMessage('Full Name is required in Personal Information.');
      return;
    }
    if (!personalInfo.email.trim() || !personalInfo.email.includes('@')) {
      setErrorMessage('Please enter a valid Email Address.');
      return;
    }

    try {
      localStorage.setItem('cm_profile_personal', JSON.stringify(personalInfo));
      localStorage.setItem('cm_profile_education', JSON.stringify(education));
      localStorage.setItem('cm_profile_skills', JSON.stringify(skills));
      localStorage.setItem('cm_profile_experiences', JSON.stringify(experiences));
      localStorage.setItem('cm_profile_projects', JSON.stringify(projects));
      localStorage.setItem('cm_profile_preferences', JSON.stringify(preferences));
      window.dispatchEvent(new Event('profileUpdated'));
    } catch {
      // ignore storage quota errors
    }

    setIsEditing(false);
    showToast('Profile changes saved successfully!');
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPersonalInfo((prev) => ({ ...prev, avatar: reader.result }));
        showToast('Profile photo updated! Click Save Changes to persist.');
      }
    };
    reader.readAsDataURL(file);
  };

  const addSkill = (category) => {
    const trimmed = newSkillInput.trim();
    if (!trimmed) return;
    if (skills[category].includes(trimmed)) {
      setNewSkillInput('');
      return;
    }
    setSkills((prev) => ({
      ...prev,
      [category]: [...prev[category], trimmed],
    }));
    setNewSkillInput('');
  };

  const removeSkill = (category, skillToRemove) => {
    setSkills((prev) => ({
      ...prev,
      [category]: prev[category].filter((s) => s !== skillToRemove),
    }));
  };

  const updateEducationField = (id, field, value) => {
    setEducation((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const updateExperienceField = (id, field, value) => {
    setExperiences((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const updateProjectField = (id, field, value) => {
    setProjects((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const CATEGORY_LABELS = {
    technical: 'Technical Skills',
    programming: 'Programming Languages',
    tools: 'Tools & Platforms',
    soft: 'Soft Skills',
  };

  return (
    <div className="max-w-5xl mx-auto space-y-7 pb-16 font-sans animate-fade-in">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-[#172033] text-white px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-2.5 text-sm font-semibold animate-fade-in border border-white/10">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Page Header & Edit / Save / Cancel Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="p-2.5 rounded-xl bg-[#EEF2FF] text-[#635BFF] shadow-2xs">
              <User className="w-6 h-6" />
            </span>
            <h1 className="text-[26px] sm:text-[30px] font-extrabold text-[#172033] tracking-tight">
              My Profile
            </h1>
          </div>
          <p className="text-[15px] text-[#64748B] max-w-2xl leading-relaxed">
            Manage your personal information, academic credentials, technical skills, projects, and target career preferences.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {isEditing ? (
            <>
              <button
                type="button"
                onClick={handleCancelChanges}
                className="h-11 px-5 rounded-xl border border-[#CBD5E1] bg-white text-[14px] font-bold text-[#172033] hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancel Changes
              </button>
              <button
                type="button"
                onClick={handleSaveAll}
                className="h-11 px-6 rounded-xl bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] hover:opacity-95 text-white text-[14px] font-bold shadow-md shadow-[#635BFF]/25 transition-all inline-flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save Changes</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleStartEdit}
              className="h-11 px-6 rounded-xl bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] hover:opacity-95 text-white text-[14px] font-bold shadow-md shadow-[#635BFF]/25 transition-all inline-flex items-center gap-2 cursor-pointer"
            >
              <Edit2 className="w-4 h-4" />
              <span>Edit Profile</span>
            </button>
          )}
        </div>
      </div>

      {/* Validation Error Banner */}
      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-sm font-semibold text-rose-700 animate-fade-in">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* SECTION 1: PERSONAL INFORMATION */}
      <div className="card-premium p-6 sm:p-7 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[19px] font-extrabold text-[#172033] flex items-center gap-2.5">
            <User className="w-5 h-5 text-[#635BFF]" />
            <span>1. Personal Information</span>
          </h2>
          {isEditing && (
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EEF2FF] text-[#635BFF]">
              Editing Enabled
            </span>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
          <div className="relative group shrink-0">
            <div className="w-24 h-24 rounded-full overflow-hidden border-3 border-white shadow-lg ring-2 ring-purple-100 flex items-center justify-center bg-gradient-to-tr from-[#635BFF] to-[#8B5CF6] text-white font-extrabold text-2xl">
              {personalInfo.avatar ? (
                <img
                  src={personalInfo.avatar}
                  alt={personalInfo.fullName}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.style.display = 'none';
                  }}
                />
              ) : (
                <span>
                  {personalInfo.fullName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)}
                </span>
              )}
            </div>

            {isEditing && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-2.5 w-full px-3 py-1.5 rounded-xl bg-[#EEF2FF] hover:bg-[#635BFF] text-[#635BFF] hover:text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Change Photo</span>
                </button>
              </>
            )}
          </div>

          <div className="space-y-1.5 flex-1">
            <h3 className="text-2xl font-extrabold text-[#172033]">
              {personalInfo.fullName}
            </h3>
            <p className="text-[15px] text-[#635BFF] font-semibold">
              {personalInfo.headline}
            </p>
            <div className="flex flex-wrap gap-5 pt-2 text-[14px] text-[#475569] font-medium">
              <span className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#635BFF]" /> {personalInfo.email}
              </span>
              <span className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#635BFF]" /> {personalInfo.phone}
              </span>
              <span className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#14B8A6]" /> {personalInfo.location}
              </span>
            </div>
          </div>
        </div>

        {isEditing && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 border-t border-[#E8EAF2]">
            <div>
              <label className="block text-[14px] font-bold text-[#172033] mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={personalInfo.fullName}
                onChange={(e) =>
                  setPersonalInfo({ ...personalInfo, fullName: e.target.value })
                }
                className="w-full h-11 px-4 text-[15px] rounded-xl border border-[#E8EAF2] bg-[#F7F8FC] text-[#172033] font-medium focus:bg-white focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label className="block text-[14px] font-bold text-[#172033] mb-1.5">
                Professional Headline
              </label>
              <input
                type="text"
                value={personalInfo.headline}
                onChange={(e) =>
                  setPersonalInfo({ ...personalInfo, headline: e.target.value })
                }
                className="w-full h-11 px-4 text-[15px] rounded-xl border border-[#E8EAF2] bg-[#F7F8FC] text-[#172033] font-medium focus:bg-white focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label className="block text-[14px] font-bold text-[#172033] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={personalInfo.email}
                onChange={(e) =>
                  setPersonalInfo({ ...personalInfo, email: e.target.value })
                }
                className="w-full h-11 px-4 text-[15px] rounded-xl border border-[#E8EAF2] bg-[#F7F8FC] text-[#172033] font-medium focus:bg-white focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label className="block text-[14px] font-bold text-[#172033] mb-1.5">
                Phone Number
              </label>
              <input
                type="text"
                value={personalInfo.phone}
                onChange={(e) =>
                  setPersonalInfo({ ...personalInfo, phone: e.target.value })
                }
                className="w-full h-11 px-4 text-[15px] rounded-xl border border-[#E8EAF2] bg-[#F7F8FC] text-[#172033] font-medium focus:bg-white focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[14px] font-bold text-[#172033] mb-1.5">
                Location
              </label>
              <input
                type="text"
                value={personalInfo.location}
                onChange={(e) =>
                  setPersonalInfo({ ...personalInfo, location: e.target.value })
                }
                className="w-full h-11 px-4 text-[15px] rounded-xl border border-[#E8EAF2] bg-[#F7F8FC] text-[#172033] font-medium focus:bg-white focus:outline-none focus:border-[#635BFF]"
              />
            </div>
          </div>
        )}
      </div>

      {/* SECTION 2: EDUCATION DETAILS */}
      <div className="card-premium p-6 sm:p-7 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[19px] font-extrabold text-[#172033] flex items-center gap-2.5">
            <GraduationCap className="w-5 h-5 text-[#635BFF]" />
            <span>2. Education Details</span>
          </h2>
          {isEditing && (
            <button
              type="button"
              onClick={() =>
                setEducation([
                  ...education,
                  {
                    id: Date.now(),
                    degree: 'Master of Science in Data Science',
                    institution: 'State University',
                    department: 'Computer Science & Engineering',
                    graduationYear: '2026',
                  },
                ])
              }
              className="h-10 px-4 rounded-xl bg-[#EEF2FF] text-[#635BFF] hover:bg-[#635BFF] hover:text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Education
            </button>
          )}
        </div>

        <div className="space-y-4">
          {education.map((edu) => (
            <div
              key={edu.id}
              className="p-5 rounded-2xl border border-[#E8EAF2] bg-[#F7F8FC] space-y-4"
            >
              {isEditing ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#635BFF]">
                      Edit Education Entry
                    </span>
                    {education.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setEducation(education.filter((e) => e.id !== edu.id))
                        }
                        className="text-xs font-bold text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#172033] mb-1">
                        Degree
                      </label>
                      <input
                        type="text"
                        value={edu.degree}
                        onChange={(e) =>
                          updateEducationField(edu.id, 'degree', e.target.value)
                        }
                        className="w-full h-11 px-3.5 text-[14px] rounded-xl border border-[#E8EAF2] bg-white text-[#172033] font-medium focus:outline-none focus:border-[#635BFF]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#172033] mb-1">
                        Institution / University
                      </label>
                      <input
                        type="text"
                        value={edu.institution}
                        onChange={(e) =>
                          updateEducationField(edu.id, 'institution', e.target.value)
                        }
                        className="w-full h-11 px-3.5 text-[14px] rounded-xl border border-[#E8EAF2] bg-white text-[#172033] font-medium focus:outline-none focus:border-[#635BFF]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#172033] mb-1">
                        Department / Major
                      </label>
                      <input
                        type="text"
                        value={edu.department}
                        onChange={(e) =>
                          updateEducationField(edu.id, 'department', e.target.value)
                        }
                        className="w-full h-11 px-3.5 text-[14px] rounded-xl border border-[#E8EAF2] bg-white text-[#172033] font-medium focus:outline-none focus:border-[#635BFF]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#172033] mb-1">
                        Graduation Year
                      </label>
                      <input
                        type="text"
                        value={edu.graduationYear}
                        onChange={(e) =>
                          updateEducationField(edu.id, 'graduationYear', e.target.value)
                        }
                        className="w-full h-11 px-3.5 text-[14px] rounded-xl border border-[#E8EAF2] bg-white text-[#172033] font-medium focus:outline-none focus:border-[#635BFF]"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-[16px] text-[#172033]">{edu.degree}</h3>
                    <p className="text-[14px] text-[#475569] mt-0.5">
                      {edu.institution} • {edu.department}
                    </p>
                  </div>
                  <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-white border border-[#E8EAF2] text-xs font-bold text-[#635BFF]">
                    Class of {edu.graduationYear}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 3: SKILLS & TECHNOLOGIES */}
      <div className="card-premium p-6 sm:p-7 space-y-5">
        <h2 className="text-[19px] font-extrabold text-[#172033] flex items-center gap-2.5">
          <Code className="w-5 h-5 text-[#635BFF]" />
          <span>3. Skills & Technologies</span>
        </h2>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-2">
          {Object.keys(CATEGORY_LABELS).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveSkillCategory(cat)}
              className={`h-10 px-4 rounded-xl text-[14px] font-bold transition-all cursor-pointer ${
                activeSkillCategory === cat
                  ? 'bg-[#635BFF] text-white shadow-sm'
                  : 'bg-[#F7F8FC] text-[#475569] border border-[#E8EAF2] hover:text-[#172033]'
              }`}
            >
              {CATEGORY_LABELS[cat]} ({skills[cat].length})
            </button>
          ))}
        </div>

        {/* Skill Badges */}
        <div className="flex flex-wrap gap-2.5 pt-1">
          {skills[activeSkillCategory].map((s) => (
            <span
              key={s}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-[14px] font-bold bg-[#EEF2FF] text-[#635BFF] border border-indigo-200"
            >
              <span>{s}</span>
              {isEditing && (
                <button
                  type="button"
                  onClick={() => removeSkill(activeSkillCategory, s)}
                  className="p-0.5 rounded-full hover:bg-rose-100 hover:text-rose-600 transition-colors cursor-pointer"
                  aria-label={`Remove ${s}`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </span>
          ))}
        </div>

        {/* Add New Skill Input (available in Edit mode or directly) */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-3 border-t border-[#E8EAF2] max-w-lg">
          <input
            type="text"
            value={newSkillInput}
            onChange={(e) => setNewSkillInput(e.target.value)}
            placeholder={`Add a new skill to ${CATEGORY_LABELS[activeSkillCategory]}...`}
            className="h-11 px-4 text-[14px] rounded-xl border border-[#E8EAF2] bg-[#F7F8FC] text-[#172033] font-medium flex-1 focus:bg-white focus:outline-none focus:border-[#635BFF]"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addSkill(activeSkillCategory);
              }
            }}
          />
          <button
            type="button"
            onClick={() => addSkill(activeSkillCategory)}
            className="h-11 px-5 bg-[#635BFF] hover:bg-[#4F46E5] text-white text-[14px] font-bold rounded-xl shadow-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Skill
          </button>
        </div>
      </div>

      {/* SECTION 4: WORK EXPERIENCE & PROJECTS */}
      <div className="card-premium p-6 sm:p-7 space-y-6">
        <h2 className="text-[19px] font-extrabold text-[#172033] flex items-center gap-2.5">
          <Briefcase className="w-5 h-5 text-[#635BFF]" />
          <span>4. Work Experience & Projects</span>
        </h2>

        {/* Work Experience Sub-section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-extrabold text-[#172033] uppercase tracking-wider">
              Work Experience & Internships
            </h3>
            {isEditing && (
              <button
                type="button"
                onClick={() =>
                  setExperiences([
                    ...experiences,
                    {
                      id: Date.now(),
                      jobTitle: 'Junior Data Scientist',
                      organization: 'Tech Labs',
                      duration: 'Jan 2024 - Present',
                      responsibilities:
                        'Developed predictive analytics models and automated reporting pipelines.',
                    },
                  ])
                }
                className="h-9 px-3.5 rounded-xl bg-[#EEF2FF] text-[#635BFF] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Experience
              </button>
            )}
          </div>

          {experiences.map((exp) => (
            <div
              key={exp.id}
              className="p-5 rounded-2xl border border-[#E8EAF2] bg-[#F7F8FC] space-y-3"
            >
              {isEditing ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#635BFF] uppercase">
                      Edit Work Experience
                    </span>
                    {experiences.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setExperiences(experiences.filter((i) => i.id !== exp.id))
                        }
                        className="text-xs font-bold text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#172033] mb-1">
                        Job Title
                      </label>
                      <input
                        type="text"
                        value={exp.jobTitle}
                        onChange={(e) =>
                          updateExperienceField(exp.id, 'jobTitle', e.target.value)
                        }
                        className="w-full h-11 px-3.5 text-[14px] rounded-xl border border-[#E8EAF2] bg-white text-[#172033] font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#172033] mb-1">
                        Organization
                      </label>
                      <input
                        type="text"
                        value={exp.organization}
                        onChange={(e) =>
                          updateExperienceField(exp.id, 'organization', e.target.value)
                        }
                        className="w-full h-11 px-3.5 text-[14px] rounded-xl border border-[#E8EAF2] bg-white text-[#172033] font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#172033] mb-1">
                        Duration
                      </label>
                      <input
                        type="text"
                        value={exp.duration}
                        onChange={(e) =>
                          updateExperienceField(exp.id, 'duration', e.target.value)
                        }
                        className="w-full h-11 px-3.5 text-[14px] rounded-xl border border-[#E8EAF2] bg-white text-[#172033] font-medium"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#172033] mb-1">
                      Responsibilities & Achievements
                    </label>
                    <textarea
                      rows={2}
                      value={exp.responsibilities}
                      onChange={(e) =>
                        updateExperienceField(
                          exp.id,
                          'responsibilities',
                          e.target.value
                        )
                      }
                      className="w-full p-3.5 text-[14px] rounded-xl border border-[#E8EAF2] bg-white text-[#172033] font-medium"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-bold text-[16px] text-[#172033]">{exp.jobTitle}</h4>
                    <span className="px-3 py-1 rounded-full bg-white border border-[#E8EAF2] text-xs font-bold text-[#64748B]">
                      {exp.duration}
                    </span>
                  </div>
                  <p className="text-[14px] text-[#635BFF] font-bold">{exp.organization}</p>
                  <p className="text-[14px] text-[#475569] leading-relaxed">
                    {exp.responsibilities}
                  </p>
                </>
              )}
            </div>
          ))}
        </div>

        {/* Projects Sub-section */}
        <div className="space-y-4 pt-4 border-t border-[#E8EAF2]">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-extrabold text-[#172033] uppercase tracking-wider flex items-center gap-2">
              <FolderGit2 className="w-4 h-4 text-[#635BFF]" />
              <span>Key Projects</span>
            </h3>
            {isEditing && (
              <button
                type="button"
                onClick={() =>
                  setProjects([
                    ...projects,
                    {
                      id: Date.now(),
                      title: 'Sales Forecasting Dashboard',
                      description:
                        'Created an interactive BI dashboard analyzing regional revenue trends.',
                      technologies: 'Python, SQL, Power BI',
                    },
                  ])
                }
                className="h-9 px-3.5 rounded-xl bg-[#EEF2FF] text-[#635BFF] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Project
              </button>
            )}
          </div>

          {projects.map((proj) => (
            <div
              key={proj.id}
              className="p-5 rounded-2xl border border-[#E8EAF2] bg-[#F7F8FC] space-y-3"
            >
              {isEditing ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#635BFF] uppercase">
                      Edit Project
                    </span>
                    {projects.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setProjects(projects.filter((p) => p.id !== proj.id))
                        }
                        className="text-xs font-bold text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#172033] mb-1">
                        Project Title
                      </label>
                      <input
                        type="text"
                        value={proj.title}
                        onChange={(e) =>
                          updateProjectField(proj.id, 'title', e.target.value)
                        }
                        className="w-full h-11 px-3.5 text-[14px] rounded-xl border border-[#E8EAF2] bg-white text-[#172033] font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#172033] mb-1">
                        Technologies Used
                      </label>
                      <input
                        type="text"
                        value={proj.technologies}
                        onChange={(e) =>
                          updateProjectField(proj.id, 'technologies', e.target.value)
                        }
                        className="w-full h-11 px-3.5 text-[14px] rounded-xl border border-[#E8EAF2] bg-white text-[#172033] font-medium"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#172033] mb-1">
                      Project Description
                    </label>
                    <textarea
                      rows={2}
                      value={proj.description}
                      onChange={(e) =>
                        updateProjectField(proj.id, 'description', e.target.value)
                      }
                      className="w-full p-3.5 text-[14px] rounded-xl border border-[#E8EAF2] bg-white text-[#172033] font-medium"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <h4 className="font-bold text-[16px] text-[#172033]">{proj.title}</h4>
                  <p className="text-[14px] text-[#475569] leading-relaxed">
                    {proj.description}
                  </p>
                  <div className="pt-1">
                    <span className="inline-block px-3 py-1 rounded-lg bg-[#EEF2FF] text-[#635BFF] text-xs font-bold">
                      Technologies: {proj.technologies}
                    </span>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 5: CAREER PREFERENCES */}
      <div className="card-premium p-6 sm:p-7 space-y-5">
        <h2 className="text-[19px] font-extrabold text-[#172033] flex items-center gap-2.5">
          <Heart className="w-5 h-5 text-[#635BFF]" />
          <span>5. Career Preferences</span>
        </h2>

        {isEditing ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#172033] mb-1.5">
                Preferred Job Role
              </label>
              <input
                type="text"
                value={preferences.preferredRole}
                onChange={(e) =>
                  setPreferences({ ...preferences, preferredRole: e.target.value })
                }
                className="w-full h-11 px-3.5 text-[14px] rounded-xl border border-[#E8EAF2] bg-[#F7F8FC] text-[#172033] font-medium focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#172033] mb-1.5">
                Preferred Industry
              </label>
              <input
                type="text"
                value={preferences.preferredIndustry}
                onChange={(e) =>
                  setPreferences({ ...preferences, preferredIndustry: e.target.value })
                }
                className="w-full h-11 px-3.5 text-[14px] rounded-xl border border-[#E8EAF2] bg-[#F7F8FC] text-[#172033] font-medium focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#172033] mb-1.5">
                Preferred Location
              </label>
              <input
                type="text"
                value={preferences.preferredLocation}
                onChange={(e) =>
                  setPreferences({ ...preferences, preferredLocation: e.target.value })
                }
                className="w-full h-11 px-3.5 text-[14px] rounded-xl border border-[#E8EAF2] bg-[#F7F8FC] text-[#172033] font-medium focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#172033] mb-1.5">
                Experience Level
              </label>
              <select
                value={preferences.experienceLevel}
                onChange={(e) =>
                  setPreferences({ ...preferences, experienceLevel: e.target.value })
                }
                className="w-full h-11 px-3.5 text-[14px] rounded-xl border border-[#E8EAF2] bg-[#F7F8FC] text-[#172033] font-semibold focus:bg-white cursor-pointer"
              >
                <option value="Entry Level (0-2 years)">Entry Level (0-2 years)</option>
                <option value="Mid Level (2-5 years)">Mid Level (2-5 years)</option>
                <option value="Senior Level (5+ years)">Senior Level (5+ years)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#172033] mb-1.5">
                Preferred Work Mode
              </label>
              <select
                value={preferences.workMode}
                onChange={(e) =>
                  setPreferences({ ...preferences, workMode: e.target.value })
                }
                className="w-full h-11 px-3.5 text-[14px] rounded-xl border border-[#E8EAF2] bg-[#F7F8FC] text-[#172033] font-semibold focus:bg-white cursor-pointer"
              >
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Onsite">Onsite</option>
              </select>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Preferred Job Role', val: preferences.preferredRole },
              { label: 'Preferred Industry', val: preferences.preferredIndustry },
              { label: 'Preferred Location', val: preferences.preferredLocation },
              { label: 'Experience Level', val: preferences.experienceLevel },
              { label: 'Preferred Work Mode', val: preferences.workMode },
            ].map((pref) => (
              <div
                key={pref.label}
                className="p-4 rounded-2xl border border-[#E8EAF2] bg-[#F7F8FC]"
              >
                <span className="text-xs font-bold text-[#64748B] uppercase tracking-wider block mb-1">
                  {pref.label}
                </span>
                <strong className="text-[15px] font-extrabold text-[#172033]">
                  {pref.val}
                </strong>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
