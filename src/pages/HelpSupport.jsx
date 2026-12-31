import { useState } from 'react';
import {
  Headset,
  ChevronDown,
  MessageSquare,
  Send,
  BookOpen,
  FileQuestion,
  Upload,
  Target,
  Sparkles,
  Check,
  ChartNoAxesCombined,
  FilePenLine,
  AlertCircle
} from 'lucide-react';

const PLATFORM_GUIDES = [
  {
    id: 'upload',
    number: '2',
    title: 'Resume Upload Guide',
    icon: Upload,
    summary: 'How to prepare and upload your resume for accurate AI skill extraction.',
    steps: [
      'Navigate to the Resume Analyzer page from the top-left hamburger navigation drawer.',
      'Drag and drop your PDF resume into the upload dropzone or click "Browse Files".',
      'Ensure your file is a text-readable PDF document and under the 10 MB maximum limit.',
      'Click "Analyze Resume" to run the 6-stage AI parsing pipeline.',
      'Review your extracted skills, education, projects, experience, and overall match evaluation.',
    ],
  },
  {
    id: 'scores',
    number: '3',
    title: 'Understanding Match Scores',
    icon: Target,
    summary: 'How CareerMatch AI evaluates compatibility between your profile and target roles.',
    steps: [
      'Match scores are calculated across Technical Skills, Experience Relevance, Education, and Project Impact.',
      '85%–100% (Excellent Match): You meet nearly all core competencies for the target role.',
      '70%–84% (Strong Match): You possess the foundational skills with 1–2 high-priority skills to add.',
      'Below 70% (Developing Match): Focus on acquiring missing core tools highlighted in Skill Gap Analysis.',
    ],
  },
  {
    id: 'recommendations',
    number: '4',
    title: 'How Job Recommendations Work',
    icon: Sparkles,
    summary: 'How we rank and filter personalized career roles for your skill profile.',
    steps: [
      'CareerMatch AI compares your extracted skills against role requirements across Data Science, Software Engineering, AI/ML, and Web Development.',
      'Each job card displays your exact Match Percentage, Matched Skills (green badges), and Missing Skills (amber badges).',
      'Use the enlarged Search, Category, Experience Level, and Location filters to narrow down opportunities.',
      'Click "Save Job" to bookmark roles or "View Details" to inspect full role descriptions and salary ranges.',
    ],
  },
  {
    id: 'skillgap',
    number: '5',
    title: 'Understanding Skill Gap Analysis',
    icon: ChartNoAxesCombined,
    summary: 'How to compare your current skill set against 20 industry target career roles.',
    steps: [
      'Open the Skill Gap Analysis page and use the searchable dropdown to select any of the 20 supported career roles.',
      'Review your Overall Skill Coverage percentage and Role Readiness progress bar.',
      'Inspect your Verified Matched Skills alongside Missing Skills to Acquire.',
      'Follow the prioritized Recommended Learning Actions and estimated timelines to close each skill gap.',
    ],
  },
  {
    id: 'improvement',
    number: '6',
    title: 'Resume Improvement Guide',
    icon: FilePenLine,
    summary: 'How to use the Resume Suggestions workspace to elevate your resume quality and ATS readiness.',
    steps: [
      'Visit the Resume Suggestions workspace to view your Resume Quality Score and 6-category breakdown.',
      'Review the ATS Readiness Analysis checklist to resolve formatting or keyword warnings.',
      'Use Smart Before & After Comparison to copy stronger bullet rewrites and compare changes.',
      'Use Job-Specific Optimization and the Project Description Enhancer to tailor your resume without inventing unverified claims.',
    ],
  },
];

const FAQS = [
  {
    q: 'What file formats are supported by the Resume Analyzer?',
    a: 'CareerMatch AI supports standard PDF resumes up to 10 MB in size. Using a clean, single-column text-based PDF ensures the highest accuracy when extracting skills, education, and work experience.',
  },
  {
    q: 'How many target career roles are available in Skill Gap Analysis?',
    a: 'Skill Gap Analysis supports 20 full career roles—including Data Analyst, Python Developer, Machine Learning Engineer, Full Stack Developer, Data Scientist, AI Engineer, Cloud Engineer, DevOps Engineer, Cybersecurity Analyst, UI/UX Designer, and more.',
  },
  {
    q: 'Does the Project Description Enhancer invent skills I do not have?',
    a: 'No. Our Resume Suggestions workspace is designed to strengthen your action verbs, structure, and clarity while strictly preserving your actual technologies and achievements.',
  },
  {
    q: 'What is included in the CareerMatch AI Premium plan (₹500 / Month)?',
    a: 'CareerMatch AI Premium includes Unlimited AI Resume Analysis, Advanced Job Matching, Detailed Skill Gap Insights, Smart Resume Suggestions, Resume Score Improvement Tips, Priority Career Insights, and downloadable reports.',
  },
  {
    q: 'How can I update my skills, education, or career preferences?',
    a: 'Open the My Profile page and click "Edit Profile". You can update your profile photo, personal details, education entries, categorized skills, work experience, projects, and career preferences, then click "Save Changes".',
  },
];

export default function HelpSupport() {
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [contactForm, setContactForm] = useState(() => {
    let initialName = '';
    let initialEmail = sessionStorage.getItem('cm_user_email') || '';
    try {
      const saved = localStorage.getItem('cm_profile_personal');
      if (saved) {
        const parsed = JSON.parse(saved);
        initialName = parsed?.fullName || '';
        initialEmail = parsed?.email || initialEmail;
      }
    } catch {
      // ignore storage errors
    }
    return {
      fullName: initialName,
      email: initialEmail,
      subject: 'General Platform Inquiry',
      message: '',
    };
  });
  const [formError, setFormError] = useState('');
  const [toastMessage, setToastMessage] = useState(null);

  const toggleFaq = (index) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    setFormError('');

    if (!contactForm.fullName.trim()) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!contactForm.email.trim() || !contactForm.email.includes('@')) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (!contactForm.subject.trim()) {
      setFormError('Please provide a subject for your support request.');
      return;
    }
    if (!contactForm.message.trim() || contactForm.message.trim().length < 10) {
      setFormError('Please enter a detailed message (at least 10 characters).');
      return;
    }

    setToastMessage(
      'Support request submitted! Our team will respond to your email within 24 hours.'
    );
    setContactForm({ ...contactForm, message: '' });
    setTimeout(() => setToastMessage(null), 4000);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-16 font-sans animate-fade-in">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-[#172033] text-white px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-2.5 text-sm font-semibold animate-fade-in border border-white/10">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Standalone Page Header */}
      <div className="card-premium p-6 sm:p-8 bg-gradient-to-r from-[#EEF2FF] via-white to-[#F5F3FF] border border-[#E0E7FF]">
        <div className="flex items-center gap-3 mb-2">
          <span className="p-2.5 rounded-xl bg-[#635BFF] text-white shadow-sm">
            <Headset className="w-6 h-6" />
          </span>
          <h1 className="text-[26px] sm:text-[32px] font-extrabold text-[#172033] tracking-tight">
            How Can We Help You?
          </h1>
        </div>
        <p className="text-[15px] sm:text-[16px] text-[#475569] max-w-2xl leading-relaxed">
          We are here to help you get the best out of CareerMatch AI.
        </p>
      </div>

      {/* SECTION 1: FREQUENTLY ASKED QUESTIONS (FAQs) */}
      <div className="card-premium p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2.5">
          <FileQuestion className="w-5 h-5 text-[#635BFF]" />
          <h2 className="text-[20px] sm:text-[22px] font-extrabold text-[#172033]">
            1. Frequently Asked Questions (FAQs)
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((faq, index) => {
            const isOpen = openFaqIndex === index;
            return (
              <div
                key={index}
                className="border border-[#E8EAF2] rounded-2xl overflow-hidden transition-all"
              >
                <button
                  type="button"
                  onClick={() => toggleFaq(index)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 bg-white hover:bg-[#F7F8FC] transition-colors cursor-pointer"
                >
                  <span className="font-bold text-[15px] text-[#172033]">{faq.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#64748B] transition-transform duration-200 shrink-0 ${
                      isOpen ? 'rotate-180 text-[#635BFF]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 pt-2 bg-[#F7F8FC] text-[14px] sm:text-[15px] text-[#475569] leading-relaxed border-t border-[#E8EAF2]">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTIONS 2 TO 6: COMPLETE PLATFORM GUIDES */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {PLATFORM_GUIDES.map((guide) => {
          const Icon = guide.icon;
          return (
            <div
              key={guide.id}
              className="card-premium p-6 sm:p-7 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#EEF2FF] text-[#635BFF] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-[19px] font-extrabold text-[#172033]">
                      {guide.number}. {guide.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#64748B]">{guide.summary}</p>
                  </div>
                </div>

                <div className="space-y-2.5 pt-2">
                  {guide.steps.map((step, idx) => (
                    <div key={idx} className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-lg bg-[#EEF2FF] text-[#635BFF] font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <p className="text-[14px] text-[#172033] leading-relaxed">{step}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* SECTION 7: CONTACT SUPPORT FORM */}
      <div className="card-premium p-6 sm:p-8 space-y-6">
        <div>
          <h2 className="text-[20px] sm:text-[22px] font-extrabold text-[#172033] flex items-center gap-2.5">
            <MessageSquare className="w-5 h-5 text-[#635BFF]" />
            <span>7. Contact Support Form</span>
          </h2>
          <p className="text-[15px] text-[#64748B] mt-1 leading-relaxed">
            Have a question or need personalized assistance? Submit a support request below and our team will get back to you promptly.
          </p>
        </div>

        {formError && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-sm font-semibold text-rose-700">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleContactSubmit} className="space-y-5 max-w-2xl" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[14px] font-bold text-[#172033] mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={contactForm.fullName}
                onChange={(e) =>
                  setContactForm({ ...contactForm, fullName: e.target.value })
                }
                placeholder="Enter your full name"
                className="w-full h-12 px-4 text-[15px] rounded-xl border border-[#E8EAF2] bg-[#F7F8FC] text-[#172033] font-medium focus:bg-white focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label className="block text-[14px] font-bold text-[#172033] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={contactForm.email}
                onChange={(e) =>
                  setContactForm({ ...contactForm, email: e.target.value })
                }
                placeholder="Enter your email address"
                className="w-full h-12 px-4 text-[15px] rounded-xl border border-[#E8EAF2] bg-[#F7F8FC] text-[#172033] font-medium focus:bg-white focus:outline-none focus:border-[#635BFF]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[14px] font-bold text-[#172033] mb-1.5">
              Subject
            </label>
            <input
              type="text"
              required
              value={contactForm.subject}
              onChange={(e) =>
                setContactForm({ ...contactForm, subject: e.target.value })
              }
              placeholder="e.g., Question about Resume Analysis or Match Score"
              className="w-full h-12 px-4 text-[15px] rounded-xl border border-[#E8EAF2] bg-[#F7F8FC] text-[#172033] font-medium focus:bg-white focus:outline-none focus:border-[#635BFF]"
            />
          </div>

          <div>
            <label className="block text-[14px] font-bold text-[#172033] mb-1.5">
              Message
            </label>
            <textarea
              required
              rows={4}
              value={contactForm.message}
              onChange={(e) =>
                setContactForm({ ...contactForm, message: e.target.value })
              }
              placeholder="Describe how we can help you in detail..."
              className="w-full p-4 text-[15px] rounded-xl border border-[#E8EAF2] bg-[#F7F8FC] text-[#172033] font-medium leading-relaxed focus:bg-white focus:outline-none focus:border-[#635BFF]"
            />
          </div>

          <button
            type="submit"
            className="h-12 px-8 rounded-xl bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] hover:opacity-95 text-white text-[15px] font-bold shadow-lg shadow-[#635BFF]/25 transition-all inline-flex items-center gap-2.5 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Submit Support Request</span>
          </button>
        </form>
      </div>
    </div>
  );
}
