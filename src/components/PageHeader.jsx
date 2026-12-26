import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Sparkles,
  LayoutDashboard,
  FileText,
  Briefcase,
  Compass,
  SlidersHorizontal,
  History,
  Menu,
  X,
  Zap,
  ArrowLeft
} from 'lucide-react';
import SearchBar from './SearchBar';
import NotificationDropdown from './NotificationDropdown';
import ProfileDropdown from './ProfileDropdown';

const navItems = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
  { label: 'Resume Analyzer', icon: FileText, path: '/resume-analyzer' },
  { label: 'Job Recommendations', icon: Briefcase, path: '/job-recommendation' },
  { label: 'Skill Gap', icon: Compass, path: '/skill-gap-analysis' },
  { label: 'Suggestions', icon: SlidersHorizontal, path: '/resume-suggestions' },
  { label: 'History', icon: History, path: '/analysis-history' },
];

export default function PageHeader({ onLogout, onUpgrade }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E8EAF2] shadow-xs">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Brand Logo & Back to Dashboard */}
          <div className="flex items-center gap-4 shrink-0">
            <Link to="/dashboard" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#635BFF] via-[#7C3AED] to-[#38BDF8] flex items-center justify-center shadow-md shadow-[#635BFF]/30 group-hover:scale-105 transition-transform">
                <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
                  <path d="M6 12v5c3 3 9 3 12 0v-5"/>
                </svg>
              </div>
              <div className="hidden sm:block">
                <h1 className="text-[#172033] font-bold text-sm leading-tight">CareerMatch AI</h1>
                <p className="text-[#64748B] text-[10px] leading-tight">Your Skills. Your Future.</p>
              </div>
            </Link>

            <div className="hidden xl:block h-6 w-px bg-[#E8EAF2] mx-1" />

            {/* Desktop Navigation Links */}
            <nav className="hidden lg:flex items-center gap-1">
              {navItems.map((item) => {
                const active = isActive(item.path);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      active
                        ? 'bg-[#635BFF] text-white shadow-sm shadow-[#635BFF]/30'
                        : 'text-[#64748B] hover:text-[#172033] hover:bg-[#F7F8FC]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Section: Upgrade Button, Search, Notifications, Profile */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {/* Upgrade Plan Pill Button */}
            <button
              onClick={onUpgrade}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-gradient-to-r from-[#635BFF] to-[#8B5CF6] hover:opacity-95 text-white text-xs font-bold shadow-sm shadow-[#635BFF]/25 transition-all cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
              <span>Upgrade Plan</span>
              <span className="hidden sm:inline-block px-1.5 py-0.5 rounded-md bg-white/20 text-[10px]">₹500/mo</span>
            </button>

            {/* Search Bar on Medium/Desktop screens */}
            <div className="hidden md:block w-48 xl:w-64">
              <SearchBar />
            </div>

            {/* Notifications */}
            <NotificationDropdown />

            {/* Profile Dropdown */}
            <ProfileDropdown onLogout={onLogout} />

            {/* Mobile Hamburger Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl text-[#172033] hover:bg-[#F7F8FC] border border-[#E8EAF2]"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-3 border-t border-[#E8EAF2] space-y-1 animate-fade-in">
            <div className="pb-2 px-1">
              <SearchBar />
            </div>
            {navItems.map((item) => {
              const active = isActive(item.path);
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                    active
                      ? 'bg-[#635BFF] text-white shadow-xs'
                      : 'text-[#64748B] hover:text-[#172033] hover:bg-[#F7F8FC]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </header>
  );
}
