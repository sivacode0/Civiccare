import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { SubmitComplaint } from './pages/SubmitComplaint';
import { ComplaintsList } from './pages/ComplaintsList';
import { TrackComplaint } from './pages/TrackComplaint';
import { AdminDashboard } from './pages/AdminDashboard';
import { AIChatbot } from './pages/AIChatbot';
import { MapPage } from './pages/MapPage';
import { Notifications } from './pages/Notifications';
import { Profile } from './pages/Profile';
import { Settings } from './pages/Settings';
import { RewardsCenter } from './pages/RewardsCenter';
import { CommunityForum } from './pages/CommunityForum';
import { Onboarding } from './pages/Onboarding';

function ProtectedRoute({ children, requireAdmin = false }: { children: React.ReactNode, requireAdmin?: boolean }) {
  const { user, isAdmin } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

// Temporary placeholder for missing pages
function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="min-h-screen bg-[#050508] text-white flex items-center justify-center p-6 text-center">
      <div>
        <h1 className="text-3xl font-black mb-2">{title}</h1>
        <p className="text-slate-500 mb-6">This feature is currently under development.</p>
        <button onClick={() => window.history.back()} className="px-6 py-3 bg-red-600 hover:bg-red-500 rounded-xl text-sm font-bold uppercase tracking-wider">
          Go Back
        </button>
      </div>
    </div>
  );
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to="/dashboard" replace /> : <Login initialMode="login" />} />
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login initialMode="login" />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <Login initialMode="signup" />} />
      <Route path="/otp" element={user ? <Navigate to="/dashboard" replace /> : <Login initialMode="otp" />} />

      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/submit" element={<ProtectedRoute><SubmitComplaint /></ProtectedRoute>} />
      <Route path="/complaint" element={<ProtectedRoute><SubmitComplaint /></ProtectedRoute>} />
      <Route path="/complaints" element={<ProtectedRoute><ComplaintsList /></ProtectedRoute>} />
      <Route path="/complaints/:id" element={<ProtectedRoute><TrackComplaint /></ProtectedRoute>} />

      <Route path="/admin" element={<ProtectedRoute requireAdmin><AdminDashboard /></ProtectedRoute>} />

      <Route path="/ai" element={<ProtectedRoute><AIChatbot /></ProtectedRoute>} />
      <Route path="/map" element={<ProtectedRoute><MapPage /></ProtectedRoute>} />
      <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
      <Route path="/rewards" element={<ProtectedRoute><RewardsCenter /></ProtectedRoute>} />
      <Route path="/community" element={<ProtectedRoute><CommunityForum /></ProtectedRoute>} />
      <Route path="/onboarding" element={<ProtectedRoute><Onboarding /></ProtectedRoute>} />

      {/* Redirect unknown routes */}
      <Route path="*" element={<Navigate to={user ? "/dashboard" : "/login"} replace />} />
    </Routes>
  );
}

export function App() {
  return <AppRoutes />;
}