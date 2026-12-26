import { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FileSearch,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  FilePenLine,
  History,
  UserRound,
  Headset,
  LogOut,
  GraduationCap,
  X,
  ArrowRight,
  Sparkles,
  TrendingUp
} from 'lucide-react';

const mainMenus = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Resume Analyzer', path: '/resume-analyzer', icon: FileSearch },
  { name: 'Job Recommendation', path: '/job-recommendation', icon: BriefcaseBusiness },
  { name: 'Skill Gap Analysis', path: '/skill-gap-analysis', icon: ChartNoAxesCombined },
  { name: 'Resume Suggestions', path: '/resume-suggestions', icon: FilePenLine },
  { name: 'Analysis History', path: '/analysis-history', icon: History },
];

export default function NavigationDrawer({
  isOpen,
  onClose,
  onOpenUpgrade,
  onLogoutClick,
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  return (
    <>
      {/* Backdrop Overlay */}
      <div
        className={`fixed inset-0 bg-[#0F172A]/60 backdrop-blur-xs z-40 transition-opacity duration-300 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Collapsible Dark Navy Navigation Drawer (#111827) */}
      <aside
        aria-label="Main Navigation Drawer"
        className={`fixed top-0 left-0 z-50 h-screen w-[310px] sm:w-[325px] bg-[#111827] text-white flex flex-col justify-between select-none border-r border-white/[0.08] shadow-2xl transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top Section: Brand Logo + Close Button + Navigation */}
        <div className="p-5 flex-1 overflow-y-auto scrollbar-none">
          {/* Brand Header */}
          <div className="flex items-center justify-between px-1.5 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#635BFF] via-[#7C3AED] to-[#38BDF8] flex items-center justify-center shadow-lg shadow-[#635BFF]/30 shrink-0 ring-1 ring-white/20">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="font-extrabold text-[17px] tracking-tight text-white leading-tight flex items-center gap-1">
                  <span>CareerMatch</span>
                  <span className="text-[#8B5CF6]">AI</span>
                </div>
                <p className="text-[12px] text-slate-400 font-medium tracking-wide mt-0.5">
                  Your Skills. Your Future.
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 1–6: Six Main Menus */}
          <nav className="space-y-1.5">
            {mainMenus.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3.5 px-4 py-3 rounded-xl text-[14px] font-semibold transition-all duration-200 group ${
                      isActive
                        ? 'bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] text-white shadow-md shadow-[#635BFF]/25'
                        : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`w-[18px] h-[18px] shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                          isActive ? 'text-white' : 'text-slate-400 group-hover:text-white'
                        }`}
                      />
                      <span className=" tracking-[-0.01em]">{item.name}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* Divider */}
          <div className="my-4 border-t border-white/[0.09] mx-1" />

          {/* 7: UPGRADE PLAN PROMOTIONAL CARD (White / Very Light Lavender Card Above My Profile) */}
          <div className="my-3.5 mx-0.5 p-5 rounded-2xl bg-gradient-to-br from-[#FFFFFF] via-[#F8F7FF] to-[#EEF2FF] border border-purple-200/80 shadow-xl relative overflow-hidden">
            {/* Subtle decorative accent */}
            <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-[#635BFF]/10 pointer-events-none" />

            <div className="relative z-10">
              <div className="flex items-start justify-between gap-3 mb-2.5">
                <div className="flex-1">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EEF2FF] text-[#635BFF] border border-[#635BFF]/20 mb-2">
                    <Sparkles className="w-3 h-3" /> PRO AI
                  </span>
                  <h4 className="font-extrabold text-[15px] text-[#172033] leading-snug">
                    Accelerate Your Career Growth
                  </h4>
                </div>

                {/* Career Growth / AI Advancement Illustration */}
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#EEF2FF] to-[#E0E7FF] border border-purple-200/70 flex items-center justify-center shrink-0 shadow-xs">
                  <svg className="w-8 h-8" viewBox="0 0 40 40" fill="none">
                    <rect x="5" y="24" width="5" height="10" rx="2" fill="#8B5CF6" opacity="0.45" />
                    <rect x="13" y="18" width="5" height="16" rx="2" fill="#635BFF" opacity="0.7" />
                    <rect x="21" y="11" width="5" height="23" rx="2" fill="#635BFF" />
                    <path
                      d="M7 20L16 13L24 15L33 6M33 6H27M33 6V12"
                      stroke="#14B8A6"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="33" cy="6" r="2.5" fill="#14B8A6" />
                  </svg>
                </div>
              </div>

              <p className="text-[13px] text-[#475569] font-medium leading-relaxed mb-4">
                Let AI guide your next big move.
              </p>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenUpgrade?.();
                }}
                className="w-full h-10 px-4 rounded-xl bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] hover:opacity-95 text-white font-bold text-[13px] shadow-md shadow-[#635BFF]/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Upgrade Plan</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 8: My Profile (Below Upgrade Plan Card) */}
          <nav className="mt-2">
            <NavLink
              to="/profile"
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3.5 px-4 py-3 rounded-xl text-[14px] font-semibold transition-all duration-200 group ${
                  isActive
                    ? 'bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] text-white shadow-md shadow-[#635BFF]/25'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <UserRound
                    className={`w-[18px] h-[18px] shrink-0 ${
                      isActive ? 'text-white' : 'text-slate-400 group-hover:text-white'
                    }`}
                  />
                  <span>My Profile</span>
                </>
              )}
            </NavLink>
          </nav>
        </div>

        {/* Bottom Section: Divider + 9. Help & Support + 10. Logout */}
        <div className="p-5 pt-3 border-t border-white/[0.09] bg-[#0D1322]/70 space-y-1.5">
          <NavLink
            to="/help"
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3.5 px-4 py-3 rounded-xl text-[14px] font-semibold transition-all duration-200 group ${
                isActive
                  ? 'bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] text-white shadow-md shadow-[#635BFF]/25'
                  : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
              }`
            }
          >
            <Headset className="w-[18px] h-[18px] text-slate-400 group-hover:text-white shrink-0" />
            <span>Help & Support</span>
          </NavLink>

          <button
            type="button"
            onClick={() => {
              onClose();
              onLogoutClick?.();
            }}
            className="w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-[14px] font-semibold text-slate-300 hover:text-rose-400 hover:bg-rose-500/10 transition-all duration-200 group cursor-pointer"
          >
            <LogOut className="w-[18px] h-[18px] text-slate-400 group-hover:text-rose-400 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
