// src/App.jsx
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AdminLogin from './pages/AdminLogin';
import Dashboard from './pages/Dashboard';
import Events from './pages/Events';
import Teams from './pages/Teams';
import Scores from './pages/Scores';
import Leaderboard from './pages/Leaderboard';
import StudentFeedback from './pages/StudentFeedback';
import FeedbackManager from './pages/FeedbackManager';
import FeedbackAnalytics from './pages/FeedbackAnalytics';
import Attendance from './pages/Attendance';
import CoordinatorManager from './pages/CoordinatorManager';
import CoordinatorLogin from './pages/CoordinatorLogin';
import About from './pages/About';
import PublicEvents from './pages/PublicEvents';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Toaster
          position="top-right"
          reverseOrder={false}
          gutter={8}
          toastOptions={{
            duration: 3500,
            style: {
              background: '#0f172a',
              color: '#f8fafc',
              borderRadius: '0.875rem',
              border: '1px solid #1e293b',
              padding: '12px 18px',
              fontSize: '0.875rem',
              fontWeight: '500',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.3)'
            },
            success: {
              iconTheme: {
                primary: '#10b981',
                secondary: '#ffffff'
              }
            },
            error: {
              iconTheme: {
                primary: '#ef4444',
                secondary: '#ffffff'
              }
            }
          }}
        />
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Leaderboard />} />
          <Route path="/fest-events" element={<PublicEvents />} />
          <Route path="/feedback" element={<StudentFeedback />} />
          <Route path="/about" element={<About />} />
          <Route path="/admin-login" element={<AdminLogin />} />
          <Route path="/coordinator-login" element={<CoordinatorLogin />} />
          
          {/* Protected Admin & Coordinator Routes */}
          <Route path="/dashboard" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Dashboard />
            </ProtectedRoute>
          } />
          <Route path="/events" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Events />
            </ProtectedRoute>
          } />
          <Route path="/teams" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Teams />
            </ProtectedRoute>
          } />
          <Route path="/scores" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Scores />
            </ProtectedRoute>
          } />
          
          {/* Attendance Routes (Accessible by Admin and Attendance Coordinators) */}
          <Route path="/admin/attendance" element={
            <ProtectedRoute allowedRoles={['admin', 'attendance_coordinator']}>
              <Attendance />
            </ProtectedRoute>
          } />
          <Route path="/attendance" element={<Navigate to="/admin/attendance" replace />} />
          <Route path="/coordinator/attendance" element={<Navigate to="/admin/attendance" replace />} />

          {/* Coordinator Portal In-Portal Leaderboard & About Routes */}
          <Route path="/coordinator/leaderboard" element={
            <ProtectedRoute allowedRoles={['admin', 'attendance_coordinator']}>
              <Leaderboard inPortal={true} />
            </ProtectedRoute>
          } />
          <Route path="/admin/leaderboard" element={
            <ProtectedRoute allowedRoles={['admin', 'attendance_coordinator']}>
              <Leaderboard inPortal={true} />
            </ProtectedRoute>
          } />
          <Route path="/coordinator/about" element={
            <ProtectedRoute allowedRoles={['admin', 'attendance_coordinator']}>
              <About inPortal={true} />
            </ProtectedRoute>
          } />
          <Route path="/admin/about" element={
            <ProtectedRoute allowedRoles={['admin', 'attendance_coordinator']}>
              <About inPortal={true} />
            </ProtectedRoute>
          } />

          {/* Feedback Routes (Admin only) */}
          <Route path="/admin/feedback-manager" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <FeedbackManager />
            </ProtectedRoute>
          } />
          <Route path="/feedback-manager" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <FeedbackManager />
            </ProtectedRoute>
          } />
          <Route path="/admin/feedback-analytics" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <FeedbackAnalytics />
            </ProtectedRoute>
          } />
          <Route path="/feedback-analytics" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <FeedbackAnalytics />
            </ProtectedRoute>
          } />

          {/* Coordinator Management Routes (Admin only) */}
          <Route path="/admin/coordinators" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <CoordinatorManager />
            </ProtectedRoute>
          } />
          <Route path="/coordinators" element={<Navigate to="/admin/coordinators" replace />} />
          
          {/* Catch all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
