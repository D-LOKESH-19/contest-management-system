// // src/contexts/AuthContext.jsx
// import React, { createContext, useContext, useEffect, useState } from 'react';
// import { auth } from '../firebase/firebase.init';
// import { signInWithEmailAndPassword, signOut } from 'firebase/auth';

// const AuthContext = createContext();

// export const useAuth = () => useContext(AuthContext);

// export const AuthProvider = ({ children }) => {
//   const [currentUser, setCurrentUser] = useState(null);
//   const [loading, setLoading] = useState(true);

//   useEffect(() => {
//     const unsubscribe = auth.onAuthStateChanged((user) => {
//       setCurrentUser(user);
//       setLoading(false);
//     });
//     return unsubscribe;
//   }, []);

//   const login = async (email, password) => {
//     try {
//       await signInWithEmailAndPassword(auth, email, password);
//       return { success: true };
//     } catch (error) {
//       return { success: false, error: error.message };
//     }
//   };

//   const logout = async () => {
//     await signOut(auth);
//   };

//   return (
//     <AuthContext.Provider value={{ currentUser, login, logout, loading }}>
//       {!loading && children}
//     </AuthContext.Provider>
//   );
// };











// src/contexts/AuthContext.jsx
import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth } from '../firebase/firebase.init';
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import { getUserProfile } from '../firebase/realtime.service';
import toast from 'react-hot-toast';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Listen for auth state changes
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const profileRes = await getUserProfile(user.uid);
          if (profileRes.success && profileRes.profile) {
            const prof = profileRes.profile;
            if (prof.status === 'suspended') {
              await signOut(auth);
              setCurrentUser(null);
              setUserProfile(null);
              setLoading(false);
              toast.error('Your account has been suspended by the administrator.');
              return;
            }
            setUserProfile(prof);
          } else {
            setUserProfile({ uid: user.uid, role: 'admin', status: 'active' });
          }
        } catch (err) {
          console.warn('[AuthContext] Error loading user profile:', err);
          setUserProfile({ uid: user.uid, role: 'admin', status: 'active' });
        }
        setCurrentUser(user);
      } else {
        setCurrentUser(null);
        setUserProfile(null);
      }
      setLoading(false);
    });

    // Cleanup subscription
    return unsubscribe;
  }, []);

  const login = async (email, password) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Verify profile & suspension status
      const profileRes = await getUserProfile(user.uid);
      if (profileRes.success && profileRes.profile) {
        if (profileRes.profile.status === 'suspended') {
          await signOut(auth);
          return { success: false, error: 'Your account has been suspended by the administrator.' };
        }
        setUserProfile(profileRes.profile);
      }
      return { success: true, user };
    } catch (error) {
      let errorMessage = 'Invalid email or password';
      if (error.code === 'auth/user-not-found') {
        errorMessage = 'No account found with this email';
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = 'Incorrect password';
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Too many failed attempts. Try again later';
      }
      return { success: false, error: errorMessage };
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      setUserProfile(null);
      setCurrentUser(null);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const role = userProfile?.role || 'admin';
  const isCoordinator = role === 'attendance_coordinator';
  const isAdmin = role === 'admin';

  const value = {
    currentUser,
    userProfile,
    role,
    isCoordinator,
    isAdmin,
    login,
    logout,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};