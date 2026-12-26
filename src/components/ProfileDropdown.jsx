import { useState, useRef, useEffect } from 'react';
import { ChevronDown, User, LogOut, Headset } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const DEFAULT_USER = {
  fullName: 'Ahamed Hafil',
  email: 'ahamedhafil@email.com',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&h=160&q=80',
};

export default function ProfileDropdown({ onLogout }) {
  const [isOpen, setIsOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [userInfo, setUserInfo] = useState(() => {
    try {
      const saved = localStorage.getItem('cm_profile_personal');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          fullName: parsed.fullName || DEFAULT_USER.fullName,
          email: parsed.email || DEFAULT_USER.email,
          avatar: parsed.avatar || DEFAULT_USER.avatar,
        };
      }
    } catch {
      // ignore
    }
    return DEFAULT_USER;
  });

  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setIsOpen(false);
    };
    const handleProfileUpdate = () => {
      try {
        const saved = localStorage.getItem('cm_profile_personal');
        if (saved) {
          const parsed = JSON.parse(saved);
          setUserInfo({
            fullName: parsed.fullName || DEFAULT_USER.fullName,
            email: parsed.email || DEFAULT_USER.email,
            avatar: parsed.avatar || DEFAULT_USER.avatar,
          });
        }
      } catch {
        // ignore
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('profileUpdated', handleProfileUpdate);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('profileUpdated', handleProfileUpdate);
    };
  }, []);

  const handleNavigation = (path) => {
    navigate(path);
    setIsOpen(false);
  };

  const initials = userInfo.fullName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2.5 p-1 pr-3.5 rounded-full bg-white hover:bg-[#F8FAFC] border border-[#E8EAF2] shadow-2xs transition-all cursor-pointer"
      >
        <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-white shadow-xs ring-1 ring-purple-100 flex items-center justify-center bg-gradient-to-tr from-[#635BFF] to-[#8B5CF6] text-white font-bold text-xs shrink-0">
          {userInfo.avatar && !avatarFailed ? (
            <img
              src={userInfo.avatar}
              alt={userInfo.fullName}
              className="w-full h-full object-cover"
              onError={() => setAvatarFailed(true)}
            />
          ) : (
            <span>{initials}</span>
          )}
        </div>
        <span className="hidden sm:block text-sm font-bold text-[#172033]">
          {userInfo.fullName}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#64748B] transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2.5 w-64 bg-white rounded-2xl border border-[#E8EAF2] shadow-2xl z-50 overflow-hidden animate-fade-in">
          <div className="px-4 py-3.5 border-b border-[#E8EAF2] bg-[#F8FAFC]">
            <p className="font-bold text-[#172033] text-sm">{userInfo.fullName}</p>
            <p className="text-xs text-[#64748B] mt-0.5 truncate">{userInfo.email}</p>
          </div>
          <div className="py-1.5">
            <button
              type="button"
              onClick={() => handleNavigation('/profile')}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-[#172033] hover:bg-[#EEF2FF]/70 hover:text-[#635BFF] transition-colors cursor-pointer"
            >
              <User className="w-4 h-4 text-[#635BFF]" /> My Profile
            </button>
            <button
              type="button"
              onClick={() => handleNavigation('/help')}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-[#172033] hover:bg-[#EEF2FF]/70 hover:text-[#635BFF] transition-colors cursor-pointer"
            >
              <Headset className="w-4 h-4 text-[#635BFF]" /> Help & Support
            </button>
          </div>
          <div className="border-t border-[#E8EAF2] py-1.5 bg-slate-50/50">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onLogout?.();
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
