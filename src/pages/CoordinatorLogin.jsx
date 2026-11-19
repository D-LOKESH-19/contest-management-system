// src/pages/CoordinatorLogin.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import {
  UserCheck,
  Mail,
  Lock,
  AlertCircle,
  Eye,
  EyeOff,
  Sparkles,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';

const CoordinatorLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, currentUser, isCoordinator } = useAuth();
  const navigate = useNavigate();

  // If already logged in, redirect directly to Attendance page
  useEffect(() => {
    if (currentUser) {
      if (isCoordinator) {
        navigate('/admin/attendance');
      } else {
        navigate('/admin/attendance');
      }
    }
  }, [currentUser, isCoordinator, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await login(email, password);
    if (result.success) {
      navigate('/admin/attendance');
    } else {
      setError(result.error);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#ebf3fe] via-[#f7faff] to-[#dce9fd] text-slate-800 relative overflow-hidden flex items-center justify-center p-4">
      {/* Floating luminous blurred orbs for White & Blue Glassmorphism */}
      <div className="absolute -top-24 -left-24 w-[500px] h-[500px] bg-blue-300/35 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-[550px] h-[550px] bg-indigo-300/30 rounded-full blur-[150px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-md">
        {/* Card */}
        <div className="bg-white/85 backdrop-blur-2xl rounded-3xl p-7 sm:p-9 border border-white/90 shadow-[0_20px_50px_rgba(37,99,235,0.12)]">
          {/* Header */}
          <div className="text-center mb-7">
            <div className="inline-block p-3 rounded-2xl bg-white border border-blue-100 shadow-sm mb-3">
              <img
                src="/MyEventsLogo.png"
                alt="MyEvents"
                className="h-11 w-auto object-contain mx-auto"
              />
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold mb-2 shadow-2xs">
              <ShieldCheck size={13} className="text-emerald-600" />
              <span>Attendance Coordinator Portal</span>
            </div>

            <h2 className="text-2xl font-black text-blue-950 uppercase tracking-tight">
              Coordinator Login
            </h2>
            <p className="text-xs text-blue-900/60 font-semibold mt-1">
              Sign in with your assigned check-in credentials
            </p>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl px-4 py-3 mb-5 flex items-center gap-2.5 text-rose-700 text-xs font-semibold animate-shake">
              <AlertCircle size={16} className="text-rose-600 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1.5">
                Coordinator Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-blue-400" size={17} />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white/90 border border-blue-200/80 rounded-2xl pl-10 pr-4 py-3 text-sm text-slate-800 font-semibold placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition shadow-inner"
                  placeholder="coordinator@fest.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-blue-400" size={17} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white/90 border border-blue-200/80 rounded-2xl pl-10 pr-11 py-3 text-sm text-slate-800 font-semibold placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition shadow-inner font-mono"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-sm shadow-xl shadow-blue-500/25 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
            >
              <UserCheck size={17} />
              <span>{loading ? 'Authenticating...' : 'Sign In to Attendance'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CoordinatorLogin;
