// src/components/ConfirmModal.jsx
import React, { useEffect } from 'react';
import { AlertTriangle, Trash2, HelpCircle, X, Loader2 } from 'lucide-react';

const ConfirmModal = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  message = 'This action cannot be undone.',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  type = 'danger', // 'danger' | 'warning' | 'info'
  loading = false
}) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen && !loading) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const typeConfig = {
    danger: {
      icon: Trash2,
      badgeColor: 'bg-red-100 text-red-600',
      confirmButton: 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white shadow-red-200'
    },
    warning: {
      icon: AlertTriangle,
      badgeColor: 'bg-amber-100 text-amber-600',
      confirmButton: 'bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-600 hover:to-yellow-700 text-white shadow-amber-200'
    },
    info: {
      icon: HelpCircle,
      badgeColor: 'bg-blue-100 text-blue-600',
      confirmButton: 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-blue-200'
    }
  };

  const { icon: Icon, badgeColor, confirmButton } = typeConfig[type] || typeConfig.danger;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={() => !loading && onClose()}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden transform transition-all animate-modal-in z-10">
        <div className="p-6 md:p-8">
          <div className="flex items-start gap-4">
            <div className={`p-3.5 rounded-2xl ${badgeColor} shrink-0`}>
              <Icon size={26} />
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-bold text-gray-900 leading-tight">
                {title}
              </h3>
              <div className="mt-2 text-sm text-gray-600 leading-relaxed">
                {message}
              </div>
            </div>
            <button
              onClick={onClose}
              disabled={loading}
              className="text-gray-400 hover:text-gray-600 p-1 rounded-xl transition disabled:opacity-50"
            >
              <X size={18} />
            </button>
          </div>

          {/* Action Buttons */}
          <div className="mt-8 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-semibold text-sm hover:bg-gray-50 transition disabled:opacity-50"
            >
              {cancelText}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className={`px-6 py-2.5 rounded-xl font-semibold text-sm shadow-md transition-all flex items-center gap-2 disabled:opacity-50 ${confirmButton}`}
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              {loading ? 'Processing...' : confirmText}
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes modalIn {
          from {
            opacity: 0;
            transform: scale(0.95) translateY(10px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        .animate-modal-in {
          animation: modalIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>
    </div>
  );
};

export default ConfirmModal;
