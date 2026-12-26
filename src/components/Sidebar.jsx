import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Briefcase,
  History,
  User,
  Headset,
  LogOut,
  X,
  ArrowRight,
  SlidersHorizontal,
  Compass,
  Rocket
} from 'lucide-react';

const mainNav = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
  { label: 'Resume Analyzer', icon: FileText, path: '/resume-analyzer' },
  { label: 'Job Recommendations', icon: Briefcase, path: '/job-recommendation' },
  { label: 'Skill Gap Analysis', icon: Compass, path: '/skill-gap-analysis' },
  { label: 'Resume Suggestions', icon: SlidersHorizontal, path: '/resume-suggestions' },
  { label: 'Analysis History', icon: History, path: '/analysis-history' },
];

export default function Sidebar({ isOpen, onClose, onLogout, onUpgrade }) {
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  const NavItem = ({ item }) => {
    const active = isActive(item.path);
    const Icon = item.icon;

    return (
      <Link
        to={item.path}
        onClick={onClose}
        className={`group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-all duration-150 ${
          active
            ? 'bg-gradient-to-r from-[#635BFF] to-[#7C3AED] text-white shadow-md shadow-[#635BFF]/30 font-semibold'
            : 'text-[#94A3B8] hover:text-white hover:bg-white/[0.06]'
        }`}
      >
        <Icon className={`w-[18px] h-[18px] shrink-0 transition-transform duration-150 group-hover:scale-105 ${active ? 'text-white' : 'text-[#94A3B8] group-hover:text-white'}`} />
        <span>{item.label}</span>
      </Link>
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#111827] border-r border-white/[0.08] select-none justify-between overflow-y-auto">
      {/* Top Section */}
      <div>
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-white/[0.08]">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#635BFF] via-[#7C3AED] to-[#38BDF8] flex items-center justify-center shadow-md shadow-[#635BFF]/40 shrink-0">
            <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
              <path d="M6 12v5c3 3 9 3 12 0v-5"/>
            </svg>
          </div>
          <div>
            <h1 className="text-white font-bold text-[15px] leading-snug">CareerMatch AI</h1>
            <p className="text-[#94A3B8] text-[11px] leading-normal font-normal">Your Skills. Your Future.</p>
          </div>
          <button onClick={onClose} className="lg:hidden ml-auto p-1 text-[#94A3B8] hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Navigation (1-6) */}
        <nav className="px-3 pt-3 pb-1 space-y-1">
          {mainNav.map((item) => (
            <NavItem key={item.path} item={item} />
          ))}

          {/* Divider */}
          <div className="my-2 mx-2 border-t border-white/[0.08]" />

          {/* 7. My Profile */}
          <NavItem
            item={{ label: 'My Profile', icon: User, path: '/profile' }}
          />
        </nav>
      </div>

      {/* Middle/Bottom Section: Promo Card + Bottom Navigation (NO huge gap) */}
      <div className="px-3 pb-4 pt-2 space-y-3">
        {/* Accelerate Your Career Growth Promo Card positioned directly below My Profile */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-[#1E293B] to-[#1E1B4B] border border-white/[0.08] relative overflow-hidden shadow-lg">
          {/* Glowing rocket graphic on right */}
          <div className="absolute -right-1 -top-1 w-20 h-20 opacity-90 pointer-events-none">
            <div className="absolute right-3 top-3 w-8 h-8 rounded-full bg-cyan-400/20 blur-md" />
            <Rocket className="w-12 h-12 text-cyan-400 rotate-12 drop-shadow-[0_0_12px_rgba(34,211,238,0.6)]" />
          </div>

          <div className="relative z-10 pr-12">
            <h3 className="text-white text-[13px] font-bold leading-tight">
              Accelerate Your <br />
              Career Growth
            </h3>
            <p className="text-[#94A3B8] text-[11px] mt-1.5 mb-3 leading-relaxed">
              Let AI guide your next big move.
            </p>
            <button
              onClick={onUpgrade}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] text-white text-[11px] font-bold shadow-md shadow-[#635BFF]/30 hover:opacity-95 transition-all cursor-pointer"
            >
              Upgrade Plan <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Bottom Navigation: Help & Support + Logout */}
        <div className="pt-2 border-t border-white/[0.08] space-y-1">
          <Link
            to="/help"
            onClick={onClose}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-all ${
              isActive('/help')
                ? 'bg-gradient-to-r from-[#635BFF] to-[#7C3AED] text-white font-semibold shadow-md'
                : 'text-[#94A3B8] hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            <Headset className="w-[18px] h-[18px]" />
            <span>Help & Support</span>
          </Link>
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium text-[#94A3B8] hover:text-rose-400 hover:bg-rose-500/[0.08] transition-all cursor-pointer"
          >
            <LogOut className="w-[18px] h-[18px]" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (Rendered on Dashboard) */}
      <aside className="hidden lg:block fixed left-0 top-0 bottom-0 w-64 z-40">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {isOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onClose}
          />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl animate-fade-in z-10">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
