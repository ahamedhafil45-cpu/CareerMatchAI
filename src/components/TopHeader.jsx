import { Menu, GraduationCap, ChevronRight } from 'lucide-react';
import { useLocation, Link } from 'react-router-dom';
import SearchBar from './SearchBar';
import NotificationDropdown from './NotificationDropdown';
import ProfileDropdown from './ProfileDropdown';

const ROUTE_TITLES = {
  '/dashboard': 'Dashboard',
  '/resume-analyzer': 'Resume Analyzer',
  '/job-recommendation': 'Job Recommendation',
  '/skill-gap-analysis': 'Skill Gap Analysis',
  '/resume-suggestions': 'Resume Suggestions',
  '/analysis-history': 'Analysis History',
  '/profile': 'My Profile',
  '/help': 'Help & Support',
};

export default function TopHeader({ onOpenDrawer, onLogoutClick }) {
  const location = useLocation();
  const pageTitle = ROUTE_TITLES[location.pathname] || 'Dashboard';

  return (
    <header className="sticky top-0 z-30 h-[72px] bg-[#F7F8FC]/90 backdrop-blur-md border-b border-[#E8EAF2] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      {/* Left: Hamburger Menu Button + Brand / Page Breadcrumb */}
      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
        <button
          type="button"
          onClick={onOpenDrawer}
          aria-label="Open navigation menu"
          className="w-11 h-11 rounded-xl bg-white hover:bg-[#EEF2FF] border border-[#E8EAF2] hover:border-[#635BFF]/40 text-[#172033] hover:text-[#635BFF] shadow-2xs flex items-center justify-center transition-all cursor-pointer group"
        >
          <Menu className="w-5 h-5 transition-transform group-hover:scale-105" />
        </button>

        <div className="flex items-center gap-2.5">
          <Link
            to="/dashboard"
            className="hidden md:flex items-center gap-2 text-sm font-extrabold text-[#172033] hover:text-[#635BFF] transition-colors"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#635BFF] to-[#8B5CF6] text-white flex items-center justify-center shadow-xs">
              <GraduationCap className="w-4 h-4" />
            </div>
            <span>CareerMatch AI</span>
          </Link>

          <ChevronRight className="hidden md:block w-4 h-4 text-slate-400" />

          <span className="text-[15px] sm:text-base font-bold text-[#172033] tracking-tight">
            {pageTitle}
          </span>
        </div>
      </div>

      {/* Center: Large Search Bar */}
      <div className="hidden sm:flex flex-1 justify-center max-w-xl mx-4">
        <SearchBar />
      </div>

      {/* Right: Notification Bell + User Avatar & Profile Dropdown */}
      <div className="flex items-center gap-3 shrink-0">
        <NotificationDropdown />
        <ProfileDropdown onLogout={onLogoutClick} />
      </div>
    </header>
  );
}
