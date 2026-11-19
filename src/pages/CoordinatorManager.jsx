// src/pages/CoordinatorManager.jsx
import React, { useState, useEffect } from 'react';
import AdminLayout from '../components/AdminLayout';
import ConfirmModal from '../components/ConfirmModal';
import { useAuth } from '../contexts/AuthContext';
import {
  getAllCoordinators,
  createCoordinatorAccount,
  updateCoordinatorStatus,
  deleteCoordinatorAccount
} from '../firebase/realtime.service';
import toast from 'react-hot-toast';
import {
  ShieldCheck,
  UserPlus,
  Users,
  Trash2,
  Lock,
  Mail,
  User,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RefreshCw,
  Eye,
  EyeOff,
  KeyRound,
  Calendar,
  X
} from 'lucide-react';

const CoordinatorManager = () => {
  const { currentUser } = useAuth();
  const [coordinators, setCoordinators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Modal State for adding new coordinator
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: 'fest@' + Math.floor(1000 + Math.random() * 9000)
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Modal State for delete confirmation
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    uid: null,
    name: '',
    isDeleting: false
  });

  useEffect(() => {
    fetchCoordinators();
  }, []);

  const fetchCoordinators = async () => {
    setLoading(true);
    const result = await getAllCoordinators();
    if (result.success) {
      setCoordinators(result.coordinators || []);
    } else {
      toast.error('Failed to load coordinators: ' + (result.error || ''));
    }
    setLoading(false);
  };

  const handleManualRefresh = async () => {
    setRefreshing(true);
    await fetchCoordinators();
    setRefreshing(false);
    toast.success('Coordinators list refreshed');
  };

  const handleCreateCoordinator = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error('Please enter the coordinator full name');
      return;
    }

    if (!formData.email.trim()) {
      toast.error('Please enter a valid email address');
      return;
    }

    if (!formData.password || formData.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setSubmitting(true);
    const result = await createCoordinatorAccount({
      email: formData.email,
      password: formData.password,
      name: formData.name,
      adminEmail: currentUser?.email || 'admin'
    });
    setSubmitting(false);

    if (result.success) {
      toast.success(`Account for "${formData.name}" created successfully!`);
      setShowAddModal(false);
      setFormData({
        name: '',
        email: '',
        password: 'fest@' + Math.floor(1000 + Math.random() * 9000)
      });
      fetchCoordinators();
    } else {
      toast.error('Error creating coordinator: ' + (result.error || ''));
    }
  };

  const handleToggleStatus = async (coord) => {
    const nextStatus = coord.status === 'suspended' ? 'active' : 'suspended';
    
    // Optimistic UI update
    setCoordinators(prev =>
      prev.map(c => (c.uid === coord.uid ? { ...c, status: nextStatus } : c))
    );

    const result = await updateCoordinatorStatus(coord.uid, nextStatus);
    if (result.success) {
      toast.success(
        nextStatus === 'suspended'
          ? `Account for ${coord.name} is now SUSPENDED`
          : `Account for ${coord.name} is now ACTIVE`
      );
    } else {
      toast.error('Failed to update status: ' + (result.error || ''));
      fetchCoordinators();
    }
  };

  const handleOpenDelete = (coord) => {
    setDeleteModal({
      isOpen: true,
      uid: coord.uid,
      name: coord.name,
      isDeleting: false
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteModal.uid) return;

    setDeleteModal(prev => ({ ...prev, isDeleting: true }));
    const result = await deleteCoordinatorAccount(deleteModal.uid);
    setDeleteModal({ isOpen: false, uid: null, name: '', isDeleting: false });

    if (result.success) {
      toast.success('Coordinator account deleted successfully');
      setCoordinators(prev => prev.filter(c => c.uid !== deleteModal.uid));
    } else {
      toast.error('Error deleting coordinator: ' + (result.error || ''));
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto">
        {/* ========================================================= */}
        {/* PAGE HEADER                                               */}
        {/* ========================================================= */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold shadow-2xs">
                <ShieldCheck size={13} className="text-emerald-600" />
                Access Control & Roles
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
              Attendance Coordinators
            </h1>
            <p className="text-sm text-gray-500">
              Provision coordinator accounts with restricted access to only mark event attendance.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleManualRefresh}
              disabled={refreshing}
              className="p-2.5 rounded-xl bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition shadow-2xs"
              title="Refresh list"
            >
              <RefreshCw size={17} className={refreshing ? 'animate-spin text-blue-600' : ''} />
            </button>

            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs shadow-md shadow-blue-500/25 transition hover:scale-105 active:scale-95"
            >
              <UserPlus size={16} />
              <span>Add Coordinator</span>
            </button>
          </div>
        </div>

        {/* ========================================================= */}
        {/* INFO NOTICE BANNER                                        */}
        {/* ========================================================= */}
        <div className="mb-6 p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-start gap-3">
            <AlertCircle size={20} className="text-blue-600 shrink-0 mt-0.5" />
            <div className="text-xs text-blue-900 leading-relaxed">
              <strong className="font-bold">Coordinator Login URL:</strong> Share <code className="bg-blue-100 font-bold px-2 py-0.5 rounded text-blue-800">/coordinator-login</code> with coordinators. They have dedicated access to the Attendance check-in page only, and all administrative pages remain strictly protected.
            </div>
          </div>
          <button
            onClick={() => {
              navigator.clipboard.writeText(`${window.location.origin}/coordinator-login`);
              toast.success('Coordinator login link copied to clipboard!');
            }}
            className="shrink-0 px-3.5 py-1.5 rounded-xl bg-white border border-blue-200 text-blue-700 text-xs font-bold hover:bg-blue-50 transition shadow-2xs self-end sm:self-center"
          >
            Copy Login Link
          </button>
        </div>

        {/* ========================================================= */}
        {/* COORDINATORS LIST TABLE                                   */}
        {/* ========================================================= */}
        <div className="bg-white rounded-2xl border border-gray-200/80 overflow-hidden shadow-2xs">
          {loading ? (
            <div className="text-center py-20">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-3" />
              <p className="text-sm font-semibold text-gray-500">Loading coordinator accounts...</p>
            </div>
          ) : coordinators.length === 0 ? (
            <div className="text-center py-16 px-4">
              <Users size={48} className="text-gray-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-gray-700">No Attendance Coordinators Found</h3>
              <p className="text-xs text-gray-400 mt-1 mb-4">
                Click below to create accounts for student coordinators or faculty leads.
              </p>
              <button
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs shadow-md hover:bg-blue-700 transition"
              >
                <UserPlus size={14} />
                <span>Create First Coordinator</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-600">
                <thead className="bg-slate-50/80 border-b border-gray-200 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                  <tr>
                    <th className="py-3.5 px-4 sm:px-6">Coordinator Name</th>
                    <th className="py-3.5 px-4">Email Address</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Default Password</th>
                    <th className="py-3.5 px-4">Created Date</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {coordinators.map((coord) => {
                    const isSuspended = coord.status === 'suspended';

                    return (
                      <tr key={coord.uid} className="hover:bg-slate-50/50 transition">
                        <td className="py-4 px-4 sm:px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                              {(coord.name || 'C').charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-gray-900 truncate">{coord.name}</p>
                              <span className="text-[10px] font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200 inline-block mt-0.5">
                                Attendance Coordinator
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-4 font-mono text-xs text-gray-700">
                          {coord.email}
                        </td>

                        <td className="py-4 px-4">
                          {isSuspended ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-800 border border-amber-200">
                              <XCircle size={12} />
                              Suspended
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              <CheckCircle2 size={12} />
                              Active
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-4 font-mono text-xs text-gray-500">
                          {coord.defaultPassword ? (
                            <span className="bg-slate-100 px-2 py-1 rounded-md text-gray-700 border border-gray-200">
                              {coord.defaultPassword}
                            </span>
                          ) : (
                            <span className="text-gray-400 italic">User set</span>
                          )}
                        </td>

                        <td className="py-4 px-4 text-xs text-gray-500">
                          {coord.createdAt ? new Date(coord.createdAt).toLocaleDateString() : 'N/A'}
                        </td>

                        <td className="py-4 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            {/* Suspend / Activate Button */}
                            <button
                              onClick={() => handleToggleStatus(coord)}
                              className={`px-3 py-1.5 rounded-xl font-bold text-xs transition border ${
                                isSuspended
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                              }`}
                            >
                              {isSuspended ? 'Reactivate' : 'Suspend'}
                            </button>

                            {/* Delete Button */}
                            <button
                              onClick={() => handleOpenDelete(coord)}
                              className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition"
                              title="Delete coordinator account"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ========================================================= */}
        {/* ADD COORDINATOR MODAL                                     */}
        {/* ========================================================= */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fade-in">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-gray-100 relative">
              <button
                onClick={() => setShowAddModal(false)}
                className="absolute top-5 right-5 p-1.5 rounded-xl text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition"
              >
                <X size={18} />
              </button>

              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100 shadow-2xs">
                  <UserPlus size={20} />
                </div>
                <div>
                  <h3 className="font-extrabold text-gray-900 text-lg">Add Attendance Coordinator</h3>
                  <p className="text-xs text-gray-500">Create an authorized check-in account</p>
                </div>
              </div>

              <form onSubmit={handleCreateCoordinator} className="space-y-4">
                {/* Full Name */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Coordinator Full Name *
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400" size={17} />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramesh Kumar"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full bg-slate-50 border border-gray-300 rounded-xl pl-10 pr-4 py-2.5 text-sm font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    />
                  </div>
                </div>

                {/* Email Address */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Email Address (Login ID) *
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400" size={17} />
                    <input
                      type="email"
                      required
                      placeholder="coordinator@fest.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full bg-slate-50 border border-gray-300 rounded-xl pl-10 pr-4 py-2.5 text-sm font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    />
                  </div>
                </div>

                {/* Default Password */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Default Password *
                    </label>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, password: 'fest@' + Math.floor(1000 + Math.random() * 9000) })}
                      className="text-[11px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
                    >
                      <KeyRound size={12} />
                      Generate New
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400" size={17} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full bg-slate-50 border border-gray-300 rounded-xl pl-10 pr-10 py-2.5 text-sm font-mono text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-1">
                    Share this initial password with the coordinator.
                  </p>
                </div>

                <div className="pt-3 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-sm transition"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-sm shadow-md shadow-blue-500/25 transition hover:scale-[1.02] disabled:opacity-50"
                  >
                    {submitting ? 'Creating...' : 'Create Account'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        <ConfirmModal
          isOpen={deleteModal.isOpen}
          onClose={() => setDeleteModal({ isOpen: false, uid: null, name: '', isDeleting: false })}
          onConfirm={handleConfirmDelete}
          title="Delete Coordinator Account?"
          message={`Are you sure you want to permanently delete the coordinator account for "${deleteModal.name}"? They will no longer be able to log in or mark attendance.`}
          confirmText="Yes, Delete"
          cancelText="Cancel"
          type="danger"
          loading={deleteModal.isDeleting}
        />
      </div>
    </AdminLayout>
  );
};

export default CoordinatorManager;
