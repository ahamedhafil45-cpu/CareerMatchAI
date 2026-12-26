import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import NavigationDrawer from '../components/NavigationDrawer';
import TopHeader from '../components/TopHeader';
import SearchBar from '../components/SearchBar';
import UpgradeModal from '../components/UpgradeModal';
import ConfirmationModal from '../components/ConfirmationModal';

export default function DashboardLayout({ onLogout }) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const navigate = useNavigate();

  const handleConfirmLogout = () => {
    setIsLogoutModalOpen(false);
    sessionStorage.removeItem('cm_auth');
    sessionStorage.removeItem('cm_token');
    sessionStorage.removeItem('cm_user_email');
    sessionStorage.removeItem('cm_latest_analysis');
    localStorage.removeItem('cm_auth');
    onLogout?.();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F7F8FC] text-[#172033] flex flex-col">
      {/* Collapsible Hamburger Navigation Drawer (Hidden when closed) */}
      <NavigationDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onOpenUpgrade={() => setIsUpgradeOpen(true)}
        onLogoutClick={() => setIsLogoutModalOpen(true)}
      />

      {/* Top Header with Hamburger Button, Breadcrumb, Search Bar, Notifications, Profile */}
      <TopHeader
        onOpenDrawer={() => setIsDrawerOpen(true)}
        onLogoutClick={() => setIsLogoutModalOpen(true)}
      />

      {/* Mobile Search Bar */}
      <div className="sm:hidden px-4 pt-3 pb-1 bg-[#F7F8FC]">
        <SearchBar />
      </div>

      {/* Full-Width Main Workspace */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <Outlet context={{ openUpgradeModal: () => setIsUpgradeOpen(true) }} />
      </main>

      {/* Upgrade Subscription Modal */}
      <UpgradeModal
        isOpen={isUpgradeOpen}
        onClose={() => setIsUpgradeOpen(false)}
      />

      {/* Logout Confirmation Modal */}
      <ConfirmationModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
        title="Sign Out of CareerMatch AI?"
        message="Are you sure you want to log out of your account? You can sign back in anytime to access your resume analyses and job recommendations."
        confirmText="Yes, Log Out"
        cancelText="Stay Signed In"
        variant="danger"
      />
    </div>
  );
}
