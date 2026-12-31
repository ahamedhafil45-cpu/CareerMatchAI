import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { registerUser, warmupBackend } from '../services/api';

export default function Register({ onRegisterSuccess }) {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    warmupBackend();
  }, []);

  const passwordLongEnough = password.length >= 6;
  const passwordsMatch =
    password.length > 0 && (confirmPassword === '' || password === confirmPassword);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError('');
    setSuccessMessage('');

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || cleanName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 4) {
      setError('Password must be at least 4 characters long.');
      return;
    }
    if (confirmPassword.length > 0 && password !== confirmPassword) {
      setError('Passwords do not match. Please verify your confirm password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const authRes = await registerUser({
        full_name: cleanName,
        email: cleanEmail,
        password,
        target_role: 'Data Scientist',
      });

      sessionStorage.setItem('cm_auth', 'true');
      sessionStorage.setItem('cm_token', authRes.access_token);
      sessionStorage.setItem('cm_user_email', authRes.user?.email || cleanEmail);
      sessionStorage.removeItem('cm_latest_analysis');

      try {
        const existing = localStorage.getItem('cm_profile_personal');
        const base = existing ? JSON.parse(existing) : {};
        localStorage.setItem(
          'cm_profile_personal',
          JSON.stringify({
            ...base,
            fullName: authRes.user?.full_name || cleanName,
            email: authRes.user?.email || cleanEmail,
          })
        );
        localStorage.setItem('cm_last_registered_email', cleanEmail);
        window.dispatchEvent(new Event('profileUpdated'));
      } catch {
        // ignore storage errors
      }

      setSuccessMessage('Account created successfully! Redirecting to your dashboard...');
      onRegisterSuccess?.();
      setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 350);
    } catch (err) {
      setError(err.message || 'Unable to register account. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#F7F8FC] grid grid-cols-1 lg:grid-cols-12 font-sans">
      {/* LEFT SIDE – ONE UNIFIED CAREERMATCH AI ILLUSTRATION */}
      <div className="lg:col-span-6 xl:col-span-7 bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#4C1D95] text-white p-8 sm:p-12 lg:p-14 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#635BFF]/35 blur-3xl pointer-events-none" />
        <div className="absolute top-1/2 -right-24 w-96 h-96 rounded-full bg-[#38BDF8]/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-1/3 w-96 h-96 rounded-full bg-[#A78BFA]/25 blur-3xl pointer-events-none" />

        {/* Top Brand Logo */}
        <div className="relative z-10 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#635BFF] via-[#8B5CF6] to-[#38BDF8] flex items-center justify-center shadow-lg shadow-[#635BFF]/40 ring-1 ring-white/25 shrink-0">
            <GraduationCap className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="font-extrabold text-xl tracking-tight text-white flex items-center gap-1.5">
              <span>CareerMatch</span>
              <span className="text-[#C4B5FD]">AI</span>
            </div>
            <p className="text-xs text-indigo-200 font-medium">
              Your Skills. Your Future. Your Career.
            </p>
          </div>
        </div>

        {/* Center: ONE High-Craft CareerMatch AI Illustration */}
        <div className="relative z-10 my-8 flex flex-col items-center justify-center">
          <div className="w-full max-w-[480px]">
            <svg
              viewBox="0 0 520 400"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full h-auto drop-shadow-2xl"
              role="img"
              aria-label="CareerMatch AI Resume Analysis and Career Growth Illustration"
            >
              <defs>
                <linearGradient id="regCardBg" x1="0" y1="0" x2="520" y2="400" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#EEF2FF" stopOpacity="0.16" />
                  <stop offset="50%" stopColor="#C4B5FD" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.18" />
                </linearGradient>
                <linearGradient id="regDocGrad" x1="60" y1="50" x2="260" y2="330" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="100%" stopColor="#F5F3FF" />
                </linearGradient>
                <linearGradient id="regAiGrad" x1="280" y1="120" x2="380" y2="220" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#635BFF" />
                  <stop offset="100%" stopColor="#8B5CF6" />
                </linearGradient>
                <linearGradient id="regChartGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#8B5CF6" />
                </linearGradient>
              </defs>

              <rect
                x="20"
                y="20"
                width="480"
                height="360"
                rx="32"
                fill="url(#regCardBg)"
                stroke="#C4B5FD"
                strokeOpacity="0.3"
              />

              {/* Left Resume Intelligence Document */}
              <g transform="translate(52, 48)">
                <rect x="0" y="0" width="196" height="268" rx="20" fill="url(#regDocGrad)" />
                <circle cx="42" cy="42" r="20" fill="#EEF2FF" />
                <circle cx="42" cy="37" r="7" fill="#635BFF" />
                <path d="M29 53C31 46 53 46 55 53" stroke="#635BFF" strokeWidth="3.5" strokeLinecap="round" />
                <rect x="72" y="29" width="92" height="10" rx="5" fill="#172033" />
                <rect x="72" y="45" width="64" height="7" rx="3.5" fill="#8B5CF6" />

                <rect x="16" y="76" width="164" height="28" rx="8" fill="#EEF2FF" stroke="#635BFF" strokeWidth="1.5" strokeDasharray="4 3" />
                <circle cx="32" cy="90" r="6" fill="#14B8A6" />
                <path d="M29.5 90L31.5 92L35 88" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                <rect x="46" y="86" width="112" height="8" rx="4" fill="#635BFF" />

                <rect x="20" y="120" width="156" height="8" rx="4" fill="#CBD5E1" />
                <rect x="20" y="136" width="132" height="8" rx="4" fill="#E2E8F0" />
                <rect x="20" y="152" width="144" height="8" rx="4" fill="#CBD5E1" />

                <rect x="20" y="178" width="58" height="22" rx="11" fill="#F0FDF4" stroke="#86EFAC" />
                <text x="49" y="193" textAnchor="middle" fill="#15803D" fontSize="10" fontWeight="700" fontFamily="Inter, sans-serif">Python</text>

                <rect x="86" y="178" width="84" height="22" rx="11" fill="#EEF2FF" stroke="#C7D2FE" />
                <text x="128" y="193" textAnchor="middle" fill="#4F46E5" fontSize="10" fontWeight="700" fontFamily="Inter, sans-serif">Data Science</text>

                <rect x="20" y="216" width="156" height="32" rx="10" fill="#172033" />
                <circle cx="38" cy="232" r="7" fill="#14B8A6" />
                <text x="105" y="236" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif">95% Role Match</text>
              </g>

              <path d="M248 148 C272 148, 278 168, 300 168" stroke="#38BDF8" strokeWidth="3" strokeDasharray="5 4" />
              <path d="M248 212 C272 212, 278 192, 300 192" stroke="#C4B5FD" strokeWidth="3" />

              <g transform="translate(292, 125)">
                <rect x="-8" y="-8" width="92" height="92" rx="26" fill="#635BFF" fillOpacity="0.3" />
                <rect x="0" y="0" width="76" height="76" rx="20" fill="url(#regAiGrad)" stroke="#E0E7FF" strokeWidth="2" />
                <text x="38" y="47" textAnchor="middle" fill="#FFFFFF" fontSize="26" fontWeight="800" fontFamily="Inter, sans-serif">AI</text>
              </g>

              <g transform="translate(284, 48)">
                <rect x="0" y="0" width="184" height="54" rx="16" fill="#FFFFFF" />
                <circle cx="28" cy="27" r="14" fill="#EEF2FF" />
                <circle cx="28" cy="27" r="6" fill="#635BFF" />
                <text x="52" y="24" fill="#172033" fontSize="12" fontWeight="800" fontFamily="Inter, sans-serif">Smart Job Match</text>
                <text x="52" y="40" fill="#16A34A" fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif">Data Analyst • 95%</text>
              </g>

              <g transform="translate(284, 226)">
                <rect x="0" y="0" width="184" height="122" rx="18" fill="#1E1B4B" fillOpacity="0.9" stroke="#A78BFA" strokeOpacity="0.4" />
                <text x="20" y="26" fill="#E0E7FF" fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif">Career Growth Trajectory</text>
                <rect x="26" y="78" width="18" height="26" rx="5" fill="url(#regChartGrad)" opacity="0.65" />
                <rect x="56" y="64" width="18" height="40" rx="5" fill="url(#regChartGrad)" opacity="0.8" />
                <rect x="86" y="50" width="18" height="54" rx="5" fill="url(#regChartGrad)" opacity="0.95" />
                <rect x="116" y="34" width="18" height="70" rx="5" fill="#14B8A6" />
                <path d="M28 70 L64 54 L95 42 L148 22 M148 22 H135 M148 22 V35" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            </svg>
          </div>

          <div className="text-center max-w-md mt-6 space-y-2">
            <h2 className="text-2xl sm:text-[26px] font-extrabold text-white tracking-tight leading-snug">
              AI-Powered Resume Intelligence & Smart Job Matching
            </h2>
            <p className="text-sm sm:text-[15px] text-indigo-100/90 leading-relaxed">
              Upload your resume, discover personalized job matches, and close skill gaps with AI precision.
            </p>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="relative z-10 text-xs text-indigo-200/75 text-center lg:text-left">
          © {new Date().getFullYear()} CareerMatch AI • Intelligent Career Platform
        </div>
      </div>

      {/* RIGHT SIDE – REGISTER FORM */}
      <div className="lg:col-span-6 xl:col-span-5 flex items-center justify-center p-6 sm:p-12 lg:p-14 bg-white">
        <div className="w-full max-w-[430px] space-y-6">
          {/* Heading & Subtitle */}
          <div className="space-y-2">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#EEF2FF] text-[#635BFF] border border-[#635BFF]/15">
              Get Started with CareerMatch AI
            </span>
            <h1 className="text-[28px] sm:text-[32px] font-extrabold text-[#172033] tracking-tight">
              Create Your Account
            </h1>
            <p className="text-[15px] text-[#64748B] leading-relaxed">
              Start your journey towards your dream career.
            </p>
          </div>

          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-sm font-medium text-rose-700">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-sm font-medium text-emerald-800">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Full Name */}
            <div>
              <label
                htmlFor="reg-fullname"
                className="block text-[14px] font-bold text-[#172033] mb-1.5"
              >
                Full Name
              </label>
              <div className="flex items-center gap-3 w-full h-12 px-4 rounded-xl bg-[#F7F8FC] border border-[#E8EAF2] focus-within:bg-white focus-within:border-[#635BFF] focus-within:ring-3 focus-within:ring-[#635BFF]/15 transition-all">
                <User className="w-5 h-5 text-[#64748B] shrink-0" />
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full h-full bg-transparent text-[15px] text-[#172033] placeholder-[#94A3B8] font-medium focus:outline-none"
                />
              </div>
            </div>

            {/* Email Address */}
            <div>
              <label
                htmlFor="reg-email"
                className="block text-[14px] font-bold text-[#172033] mb-1.5"
              >
                Email Address
              </label>
              <div className="flex items-center gap-3 w-full h-12 px-4 rounded-xl bg-[#F7F8FC] border border-[#E8EAF2] focus-within:bg-white focus-within:border-[#635BFF] focus-within:ring-3 focus-within:ring-[#635BFF]/15 transition-all">
                <Mail className="w-5 h-5 text-[#64748B] shrink-0" />
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full h-full bg-transparent text-[15px] text-[#172033] placeholder-[#94A3B8] font-medium focus:outline-none"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="reg-password"
                className="block text-[14px] font-bold text-[#172033] mb-1.5"
              >
                Password
              </label>
              <div className="flex items-center gap-3 w-full h-12 px-4 rounded-xl bg-[#F7F8FC] border border-[#E8EAF2] focus-within:bg-white focus-within:border-[#635BFF] focus-within:ring-3 focus-within:ring-[#635BFF]/15 transition-all">
                <Lock className="w-5 h-5 text-[#64748B] shrink-0" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a password (6+ characters)"
                  className="w-full h-full bg-transparent text-[15px] text-[#172033] placeholder-[#94A3B8] font-medium focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="p-1 text-[#64748B] hover:text-[#172033] transition-colors cursor-pointer shrink-0"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label
                htmlFor="reg-confirm-password"
                className="block text-[14px] font-bold text-[#172033] mb-1.5"
              >
                Confirm Password
              </label>
              <div className="flex items-center gap-3 w-full h-12 px-4 rounded-xl bg-[#F7F8FC] border border-[#E8EAF2] focus-within:bg-white focus-within:border-[#635BFF] focus-within:ring-3 focus-within:ring-[#635BFF]/15 transition-all">
                <Lock className="w-5 h-5 text-[#64748B] shrink-0" />
                <input
                  id="reg-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                  className="w-full h-full bg-transparent text-[15px] text-[#172033] placeholder-[#94A3B8] font-medium focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="p-1 text-[#64748B] hover:text-[#172033] transition-colors cursor-pointer shrink-0"
                >
                  {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Live Password Validation Indicators */}
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold">
              <span
                className={`inline-flex items-center gap-1.5 ${
                  passwordLongEnough ? 'text-emerald-600' : 'text-[#64748B]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                At least 6 characters
              </span>
              <span
                className={`inline-flex items-center gap-1.5 ${
                  passwordsMatch && confirmPassword.length > 0 ? 'text-emerald-600' : 'text-[#64748B]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                Passwords match
              </span>
            </div>

            {/* Create Account Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 px-6 mt-2 rounded-xl bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] hover:opacity-95 text-white font-bold text-[15px] shadow-lg shadow-[#635BFF]/30 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{isSubmitting ? 'Creating Account...' : 'Create Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Sign In Link */}
          <div className="pt-4 border-t border-[#E8EAF2] text-center">
            <p className="text-[15px] text-[#64748B]">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-bold text-[#635BFF] hover:text-[#4F46E5] hover:underline ml-1"
              >
                Sign In
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
