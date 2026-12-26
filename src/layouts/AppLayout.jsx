import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import ConfirmationModal from '../components/ConfirmationModal';
import UpgradeModal from '../components/UpgradeModal';
import { LogOut } from 'lucide-react';

export default function AppLayout() {
  const [logoutModal, setLogoutModal] = useState(false);
  const [upgradeModal, setUpgradeModal] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    setLogoutModal(false);
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#F7F8FC] text-[#172033] font-sans flex flex-col">
      {/* Clean full-width navigation header (NO dark navy sidebar) */}
      <PageHeader
        onLogout={() => setLogoutModal(true)}
        onUpgrade={() => setUpgradeModal(true)}
      />

      {/* Main content area gets FULL screen width */}
      <main className="flex-1 p-5 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto animate-fade-in">
        <Outlet />
      </main>

      {/* Logout Confirmation Modal */}
      <ConfirmationModal
        isOpen={logoutModal}
        onClose={() => setLogoutModal(false)}
        onConfirm={handleLogout}
        title="Are you sure you want to log out?"
        message="You will need to sign in again to access your career matches and resume data."
        confirmText="Yes, Logout"
        confirmColor="bg-rose-600 hover:bg-rose-700"
        icon={LogOut}
      />

      {/* Upgrade Plan Modal (₹500 / Month) */}
      <UpgradeModal
        isOpen={upgradeModal}
        onClose={() => setUpgradeModal(false)}
      />
    </div>
  );
}
