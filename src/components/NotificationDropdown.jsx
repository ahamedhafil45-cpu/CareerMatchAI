import { useState, useRef, useEffect } from 'react';
import { Bell, CheckCheck, FileSearch, Briefcase, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const DEFAULT_NOTIFICATIONS = [
  {
    id: 1,
    title: 'Resume analysis completed',
    message: 'Resume_Ahamed.pdf has been analyzed with an 85% overall match score.',
    time: '2 hours ago',
    read: false,
    type: 'analysis',
    path: '/resume-analyzer',
  },
  {
    id: 2,
    title: 'New job recommendations available',
    message: '6 high-match roles including Data Analyst (95%) are ready for review.',
    time: '3 hours ago',
    read: false,
    type: 'jobs',
    path: '/job-recommendation',
  },
  {
    id: 3,
    title: 'New resume suggestions available',
    message: 'AI identified 6 actionable improvements to boost your ATS readiness.',
    time: '5 hours ago',
    read: false,
    type: 'suggestions',
    path: '/resume-suggestions',
  },
];

export default function NotificationDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState(DEFAULT_NOTIFICATIONS);
  const ref = useRef(null);
  const navigate = useNavigate();

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleNotificationClick = (notif) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
    );
    setIsOpen(false);
    if (notif.path) navigate(notif.path);
  };

  const getIcon = (type) => {
    if (type === 'analysis') return FileSearch;
    if (type === 'jobs') return Briefcase;
    return Sparkles;
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Open notifications"
        className="relative w-11 h-11 rounded-full bg-white border border-[#E8EAF2] shadow-2xs flex items-center justify-center hover:bg-[#EEF2FF] hover:border-[#635BFF]/30 transition-all text-[#64748B] hover:text-[#635BFF] cursor-pointer"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-rose-500 text-white text-[11px] font-extrabold rounded-full flex items-center justify-center shadow-xs ring-2 ring-white">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2.5 w-88 sm:w-96 bg-white rounded-2xl border border-[#E8EAF2] shadow-2xl z-50 overflow-hidden animate-fade-in">
          <div className="flex items-center justify-between px-5 py-3.5 bg-[#F8FAFC] border-b border-[#E8EAF2]">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-[#172033] text-sm">Notifications</h3>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#EEF2FF] text-[#635BFF]">
                  {unreadCount} New
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="flex items-center gap-1.5 text-xs text-[#635BFF] font-semibold hover:underline cursor-pointer"
              >
                <CheckCheck className="w-4 h-4" /> Mark All as Read
              </button>
            )}
          </div>

          <div className="max-h-88 overflow-y-auto divide-y divide-[#F1F5F9]">
            {notifications.map((n) => {
              const Icon = getIcon(n.type);
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleNotificationClick(n)}
                  className={`w-full text-left p-4 hover:bg-slate-50/90 transition-colors flex items-start gap-3.5 cursor-pointer ${
                    !n.read ? 'bg-[#F5F3FF]/60' : ''
                  }`}
                >
                  <div className="w-9 h-9 rounded-xl bg-[#EEF2FF] text-[#635BFF] flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#172033] leading-snug">
                        {n.title}
                      </p>
                      {!n.read && (
                        <span className="w-2 h-2 rounded-full bg-[#635BFF] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                      {n.message}
                    </p>
                    <p className="text-[11px] font-medium text-[#94A3B8] mt-1.5">
                      {n.time}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
