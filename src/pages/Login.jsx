import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { loginUser, warmupBackend } from '../services/api';

function getInitialLoginEmail() {
  try {
    const lastEmail = (localStorage.getItem('cm_last_registered_email') || '').trim().toLowerCase();
    if (lastEmail && lastEmail.includes('@')) {
      return lastEmail;
    }
  } catch {
    // ignore storage errors
  }
  return '';
}

export default function Login({ onLoginSuccess }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState(getInitialLoginEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [resetMessage, setResetMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [slowWakeNotice, setSlowWakeNotice] = useState(false);

  useEffect(() => {
    warmupBackend();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError('');
    setResetSent(false);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password || password.length < 4) {
      setError('Please enter your password (at least 4 characters).');
      return;
    }

    setIsSubmitting(true);
    setSlowWakeNotice(false);
    const wakeTimer = setTimeout(() => setSlowWakeNotice(true), 4000);
    try {
      const authRes = await loginUser({ email: cleanEmail, password });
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
            fullName: authRes.user?.full_name || base.fullName || 'Ahamed Hafil',
            email: authRes.user?.email || cleanEmail,
          })
        );
        if (rememberMe) {
          localStorage.setItem('cm_last_registered_email', cleanEmail);
        }
        window.dispatchEvent(new Event('profileUpdated'));
      } catch {
        // ignore storage error
      }

      onLoginSuccess?.();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(
        err.message ||
          'Invalid email or password. Please verify your credentials or click Create Account.'
      );
    } finally {
      clearTimeout(wakeTimer);
      setSlowWakeNotice(false);
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter your email address above first to request a password reset.');
      return;
    }
    setError('');
    setResetMessage(
      `For security, password resets for ${cleanEmail} require email verification. Please contact CareerMatch AI support to reset your account password.`
    );
    setResetSent(true);
    setTimeout(() => setResetSent(false), 6000);
  };

  return (
    <div className="min-h-screen w-full bg-[#F7F8FC] grid grid-cols-1 lg:grid-cols-12 font-sans">
      {/* LEFT SIDE – ONE UNIFIED CAREERMATCH AI ILLUSTRATION (Purple, Blue & Lavender Style) */}
      <div className="lg:col-span-6 xl:col-span-7 bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#4C1D95] text-white p-8 sm:p-12 lg:p-14 flex flex-col justify-between relative overflow-hidden">
        {/* Soft ambient purple, blue, and lavender glow */}
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#635BFF]/35 blur-3xl pointer-events-none" />
        <div className="absolute top-1/2 -right-24 w-96 h-96 rounded-full bg-[#38BDF8]/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-1/3 w-96 h-96 rounded-full bg-[#A78BFA]/25 blur-3xl pointer-events-none" />

        {/* Top Brand Header */}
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

        {/* Center: ONE Cohesive CareerMatch AI Illustration */}
        <div className="relative z-10 my-8 flex flex-col items-center justify-center">
          <div className="w-full max-w-[480px]">
            <svg
              viewBox="0 0 520 400"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full h-auto drop-shadow-2xl"
              role="img"
              aria-label="CareerMatch AI Resume Intelligence and Smart Job Matching Illustration"
            >
              <defs>
                <linearGradient id="loginCardBg" x1="0" y1="0" x2="520" y2="400" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#EEF2FF" stopOpacity="0.16" />
                  <stop offset="50%" stopColor="#C4B5FD" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.18" />
                </linearGradient>
                <linearGradient id="loginDocGrad" x1="60" y1="50" x2="260" y2="330" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="100%" stopColor="#F5F3FF" />
                </linearGradient>
                <linearGradient id="loginAiGrad" x1="280" y1="120" x2="380" y2="220" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#635BFF" />
                  <stop offset="100%" stopColor="#8B5CF6" />
                </linearGradient>
                <linearGradient id="loginChartGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#8B5CF6" />
                </linearGradient>
              </defs>

              {/* Outer Translucent Frame */}
              <rect
                x="20"
                y="20"
                width="480"
                height="360"
                rx="32"
                fill="url(#loginCardBg)"
                stroke="#C4B5FD"
                strokeOpacity="0.3"
              />

              {/* Resume Document Panel */}
              <g transform="translate(52, 48)">
                <rect x="0" y="0" width="196" height="268" rx="20" fill="url(#loginDocGrad)" />
                <circle cx="42" cy="42" r="20" fill="#EEF2FF" />
                <circle cx="42" cy="37" r="7" fill="#635BFF" />
                <path d="M29 53C31 46 53 46 55 53" stroke="#635BFF" strokeWidth="3.5" strokeLinecap="round" />
                <rect x="72" y="29" width="92" height="10" rx="5" fill="#172033" />
                <rect x="72" y="45" width="64" height="7" rx="3.5" fill="#8B5CF6" />

                {/* AI Scanning Row */}
                <rect x="16" y="76" width="164" height="28" rx="8" fill="#EEF2FF" stroke="#635BFF" strokeWidth="1.5" strokeDasharray="4 3" />
                <circle cx="32" cy="90" r="6" fill="#14B8A6" />
                <path d="M29.5 90L31.5 92L35 88" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                <rect x="46" y="86" width="112" height="8" rx="4" fill="#635BFF" />

                {/* Content Lines */}
                <rect x="20" y="120" width="156" height="8" rx="4" fill="#CBD5E1" />
                <rect x="20" y="136" width="132" height="8" rx="4" fill="#E2E8F0" />
                <rect x="20" y="152" width="144" height="8" rx="4" fill="#CBD5E1" />

                {/* Extracted Skill Pills */}
                <rect x="20" y="178" width="58" height="22" rx="11" fill="#F0FDF4" stroke="#86EFAC" />
                <text x="49" y="193" textAnchor="middle" fill="#15803D" fontSize="10" fontWeight="700" fontFamily="Inter, sans-serif">Python</text>

                <rect x="86" y="178" width="84" height="22" rx="11" fill="#EEF2FF" stroke="#C7D2FE" />
                <text x="128" y="193" textAnchor="middle" fill="#4F46E5" fontSize="10" fontWeight="700" fontFamily="Inter, sans-serif">Data Science</text>

                {/* Match Score Footer */}
                <rect x="20" y="216" width="156" height="32" rx="10" fill="#172033" />
                <circle cx="38" cy="232" r="7" fill="#14B8A6" />
                <text x="105" y="236" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif">95% Role Match</text>
              </g>

              {/* Neural Connection Lines */}
              <path d="M248 148 C272 148, 278 168, 300 168" stroke="#38BDF8" strokeWidth="3" strokeDasharray="5 4" />
              <path d="M248 212 C272 212, 278 192, 300 192" stroke="#C4B5FD" strokeWidth="3" />

              {/* AI Core Chip */}
              <g transform="translate(292, 125)">
                <rect x="-8" y="-8" width="92" height="92" rx="26" fill="#635BFF" fillOpacity="0.3" />
                <rect x="0" y="0" width="76" height="76" rx="20" fill="url(#loginAiGrad)" stroke="#E0E7FF" strokeWidth="2" />
                <text x="38" y="47" textAnchor="middle" fill="#FFFFFF" fontSize="26" fontWeight="800" fontFamily="Inter, sans-serif">AI</text>
              </g>

              {/* Top-Right Job Match Pill */}
              <g transform="translate(284, 48)">
                <rect x="0" y="0" width="184" height="54" rx="16" fill="#FFFFFF" />
                <circle cx="28" cy="27" r="14" fill="#EEF2FF" />
                <circle cx="28" cy="27" r="6" fill="#635BFF" />
                <text x="52" y="24" fill="#172033" fontSize="12" fontWeight="800" fontFamily="Inter, sans-serif">Smart Job Match</text>
                <text x="52" y="40" fill="#16A34A" fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif">Data Analyst • 95%</text>
              </g>

              {/* Bottom-Right Career Growth Chart */}
              <g transform="translate(284, 226)">
                <rect x="0" y="0" width="184" height="122" rx="18" fill="#1E1B4B" fillOpacity="0.9" stroke="#A78BFA" strokeOpacity="0.4" />
                <text x="20" y="26" fill="#E0E7FF" fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif">Career Growth Trajectory</text>
                <rect x="26" y="78" width="18" height="26" rx="5" fill="url(#loginChartGrad)" opacity="0.65" />
                <rect x="56" y="64" width="18" height="40" rx="5" fill="url(#loginChartGrad)" opacity="0.8" />
                <rect x="86" y="50" width="18" height="54" rx="5" fill="url(#loginChartGrad)" opacity="0.95" />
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
              Analyze your resume skills, uncover high-match career roles, and accelerate your professional growth.
            </p>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="relative z-10 text-xs text-indigo-200/75 text-center lg:text-left">
          © {new Date().getFullYear()} CareerMatch AI • Intelligent Career Platform
        </div>
      </div>

      {/* RIGHT SIDE – LOGIN FORM */}
      <div className="lg:col-span-6 xl:col-span-5 flex items-center justify-center p-6 sm:p-12 lg:p-14 bg-white">
        <div className="w-full max-w-[430px] space-y-7">
          {/* Heading & Subtitle */}
          <div className="space-y-2">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#EEF2FF] text-[#635BFF] border border-[#635BFF]/15">
              AI Career Intelligence Portal
            </span>
            <h1 className="text-[28px] sm:text-[32px] font-extrabold text-[#172033] tracking-tight">
              Welcome Back!
            </h1>
            <p className="text-[15px] text-[#64748B] leading-relaxed">
              Sign in to continue your career journey.
            </p>
          </div>

          {/* Feedback Banners */}
          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-sm font-medium text-rose-700">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {resetSent && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-sm font-medium text-emerald-800">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{resetMessage || `Password reset instructions have been sent to ${email}.`}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* Email Address */}
            <div>
              <label
                htmlFor="login-email"
                className="block text-[14px] font-bold text-[#172033] mb-2"
              >
                Email Address
              </label>
              <div className="flex items-center gap-3 w-full h-12 px-4 rounded-xl bg-[#F7F8FC] border border-[#E8EAF2] focus-within:bg-white focus-within:border-[#635BFF] focus-within:ring-3 focus-within:ring-[#635BFF]/15 transition-all">
                <Mail className="w-5 h-5 text-[#64748B] shrink-0" />
                <input
                  id="login-email"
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
                htmlFor="login-password"
                className="block text-[14px] font-bold text-[#172033] mb-2"
              >
                Password
              </label>
              <div className="flex items-center gap-3 w-full h-12 px-4 rounded-xl bg-[#F7F8FC] border border-[#E8EAF2] focus-within:bg-white focus-within:border-[#635BFF] focus-within:ring-3 focus-within:ring-[#635BFF]/15 transition-all">
                <Lock className="w-5 h-5 text-[#64748B] shrink-0" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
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

            {/* Remember Me & Forgot Password? */}
            <div className="flex items-center justify-between pt-0.5">
              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-[#CBD5E1] text-[#635BFF] accent-[#635BFF] cursor-pointer"
                />
                <span className="text-[14px] font-medium text-[#475569]">Remember Me</span>
              </label>

              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-[14px] font-bold text-[#635BFF] hover:text-[#4F46E5] hover:underline cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>

            {/* Sign In Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 px-6 rounded-xl bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] hover:opacity-95 text-white font-bold text-[15px] shadow-lg shadow-[#635BFF]/30 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{isSubmitting ? (slowWakeNotice ? 'Waking Server & Signing In...' : 'Signing In...') : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            {slowWakeNotice && isSubmitting && (
              <p className="text-xs text-center text-[#64748B] font-medium">
                Starting backend service (first request after idle may take a few seconds)...
              </p>
            )}
          </form>

          {/* Create Account Link */}
          <div className="pt-4 border-t border-[#E8EAF2] text-center">
            <p className="text-[15px] text-[#64748B]">
              Don&apos;t have an account?{' '}
              <Link
                to="/register"
                className="font-bold text-[#635BFF] hover:text-[#4F46E5] hover:underline ml-1"
              >
                Create Account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
