import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

import DashboardLayout from './layouts/DashboardLayout';

import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import ResumeAnalyzer from './pages/ResumeAnalyzer';
import JobRecommendation from './pages/JobRecommendation';
import SkillGapAnalysis from './pages/SkillGapAnalysis';
import ResumeSuggestions from './pages/ResumeSuggestions';
import AnalysisHistory from './pages/AnalysisHistory';
import MyProfile from './pages/MyProfile';
import HelpSupport from './pages/HelpSupport';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    localStorage.removeItem('cm_auth');
    return sessionStorage.getItem('cm_auth') === 'true';
  });

  useEffect(() => {
    const syncAuth = () => {
      setIsAuthenticated(sessionStorage.getItem('cm_auth') === 'true');
    };
    window.addEventListener('storage', syncAuth);
    window.addEventListener('authChanged', syncAuth);
    return () => {
      window.removeEventListener('storage', syncAuth);
      window.removeEventListener('authChanged', syncAuth);
    };
  }, []);

  const handleLoginSuccess = () => {
    sessionStorage.setItem('cm_auth', 'true');
    setIsAuthenticated(true);
    window.dispatchEvent(new Event('authChanged'));
  };

  const handleLogout = () => {
    sessionStorage.removeItem('cm_auth');
    sessionStorage.removeItem('cm_token');
    sessionStorage.removeItem('cm_user_email');
    sessionStorage.removeItem('cm_latest_analysis');
    localStorage.removeItem('cm_auth');
    setIsAuthenticated(false);
    window.dispatchEvent(new Event('authChanged'));
  };

  return (
    <Router>
      <Routes>
        {/* Root URL redirects to /dashboard if signed in, or /login */}
        <Route
          path="/"
          element={<Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />}
        />

        {/* Public Auth Routes: always accessible so users can sign in or create an account anytime */}
        <Route
          path="/login"
          element={<Login onLoginSuccess={handleLoginSuccess} />}
        />
        <Route
          path="/register"
          element={<Register onRegisterSuccess={handleLoginSuccess} />}
        />

        {/* Protected Application Routes with Hamburger Navigation Drawer */}
        <Route
          element={
            isAuthenticated ? (
              <DashboardLayout onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/resume-analyzer" element={<ResumeAnalyzer />} />
          <Route path="/job-recommendation" element={<JobRecommendation />} />
          <Route path="/job-recommendations" element={<JobRecommendation />} />
          <Route path="/skill-gap-analysis" element={<SkillGapAnalysis />} />
          <Route path="/skill-gap" element={<SkillGapAnalysis />} />
          <Route path="/resume-suggestions" element={<ResumeSuggestions />} />
          <Route path="/analysis-history" element={<AnalysisHistory />} />
          <Route path="/history" element={<AnalysisHistory />} />
          <Route path="/profile" element={<MyProfile />} />
          <Route path="/help" element={<HelpSupport />} />
        </Route>

        {/* Fallback route */}
        <Route
          path="*"
          element={
            <Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />
          }
        />
      </Routes>
    </Router>
  );
}
