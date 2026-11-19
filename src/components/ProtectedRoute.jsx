// // src/components/ProtectedRoute.jsx
// import React from 'react';
// import { Navigate } from 'react-router-dom';
// import { useAuth } from '../contexts/AuthContext';

// const ProtectedRoute = ({ children }) => {
//   const { currentUser } = useAuth();
//   return currentUser ? children : <Navigate to="/admin-login" />;
// };

// export default ProtectedRoute;













// src/components/ProtectedRoute.jsx
import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { currentUser, role, isCoordinator, loading } = useAuth();
  
  // Show loading state while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#ebf3fe] via-[#f7faff] to-[#dce9fd] flex items-center justify-center">
        <div className="text-center p-8 rounded-3xl bg-white/80 backdrop-blur-xl border border-white/90 shadow-xl">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-blue-950 font-bold text-sm">Verifying authentication & role permissions...</p>
        </div>
      </div>
    );
  }
  
  // If not logged in, redirect to admin login
  if (!currentUser) {
    return <Navigate to="/admin-login" replace />;
  }

  // Role-based route restriction
  if (allowedRoles && !allowedRoles.includes(role)) {
    if (isCoordinator) {
      return <Navigate to="/admin/attendance" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }
  
  // If logged in and permitted, show the protected page
  return children;
};

export default ProtectedRoute;