
import React, { useState, useEffect } from "react";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import RoleSelectionPage from "./components/RoleSelectionPage";
import AuthPage from "./components/auth/AuthPage";
import { StudentDashboard } from "./components/student/StudentDashboard";
import { TeacherDashboard } from "./components/teacher/TeacherDashboard";
import { InstitutionDashboard } from "./components/institution/InstitutionDashboard";
import SuperAdminDashboard from "./components/superadmin/SuperAdminDashboard";
import FloatingShapes from "./components/FloatingShapes";
import PromotionalPage from "./components/PromotionalPage";
import OnboardingPage from "./components/OnboardingPage";

// --- OFFLINE TOAST ---
const OfflineToast = () => {
    const [isOffline, setIsOffline] = useState(!navigator.onLine);

    useEffect(() => {
        const handleOnline = () => setIsOffline(false);
        const handleOffline = () => setIsOffline(true);
        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    if (!isOffline) return null;

    return (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] animate-slide-in-up">
            <div className="bg-amber-500/90 text-white px-6 py-3 rounded-full shadow-lg backdrop-blur-md border border-amber-400/50 flex items-center gap-3">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636a9 9 0 010 12.728m0 0l-2.829-2.829m2.829 2.829L21 21M15.536 8.464a5 5 0 010 7.072m0 0l-2.829-2.829m-4.243 2.829a4.978 4.978 0 01-1.414-2.83m-1.414 5.658a9 9 0 01-2.167-9.238m7.824 2.167a1 1 0 111.414 1.414m-1.414-1.414L3 3" />
                </svg>
                <span className="text-sm font-medium">Working offline – Your data is safe & will sync automatically.</span>
            </div>
        </div>
    );
};

const AppContent = ({ progressMade, isLowPowerMode, setIsLowPowerMode }) => {
  const { user, userProfile, logout, loading, updateLocalProfile } = useAuth();
  const [selectedRole, setSelectedRole] = useState(null);
  const [showPromo, setShowPromo] = useState(true);
  
  // Local state to handle immediate updates after onboarding
  const [localProfileUpdate, setLocalProfileUpdate] = useState(null);

  const effectiveProfile = localProfileUpdate ? { ...userProfile, ...localProfileUpdate } : userProfile;
  // Safe role access with default fallback
  const userRole = effectiveProfile?.role || 'student';

  const handleOnboardingComplete = (data) => {
      console.log("🚀 App: Onboarding Complete received:", data);
      setLocalProfileUpdate(data);
      // Immediately update local context so UI doesn't flicker
      if (userProfile) {
          const updated = { ...userProfile, ...data };
          updateLocalProfile(updated);
      }
  }

  // Loading State
  if (loading) {
    return (
      <div className="min-h-screen bg-[#050816] text-white flex flex-col items-center justify-center">
        <div className="w-16 h-16 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="animate-pulse text-white/50 font-light tracking-widest text-xs">INITIALIZING LRNAI NEURAL NETWORK...</p>
      </div>
    );
  }

  // Authenticated State
  if (user && effectiveProfile) {
    
    // --- SUPER ADMIN CHECK ---
    // STRICT SECURITY: Only lrnaitech@gmail.com can access the Super Admin Dashboard.
    if (user.email && user.email.trim().toLowerCase() === 'lrnaitech@gmail.com') {
        return <SuperAdminDashboard onLogout={logout} />;
    }

    // Check for incomplete Student Profile (Missing Exam Data)
    const needsOnboarding = userRole === 'student' && 
                           (!effectiveProfile?.exam || !effectiveProfile?.examLevel);

    if (needsOnboarding) {
        return <OnboardingPage onOnboardingComplete={handleOnboardingComplete} />;
    }

    if (userRole === 'student') return <StudentDashboard userProfile={effectiveProfile} onLogout={logout} progressMade={progressMade} isLowPowerMode={isLowPowerMode} setIsLowPowerMode={setIsLowPowerMode} />;
    if (userRole === 'teacher') return <TeacherDashboard userProfile={effectiveProfile} onLogout={logout} isLowPowerMode={isLowPowerMode} setIsLowPowerMode={setIsLowPowerMode} />;
    if (userRole === 'institution') return <InstitutionDashboard userProfile={effectiveProfile} onLogout={logout} isLowPowerMode={isLowPowerMode} setIsLowPowerMode={setIsLowPowerMode} />;
    
    // Fallback if role is completely broken
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-white">
        <h1 className="text-xl font-bold text-red-500">Error: Unknown Role</h1>
        <p className="text-white/50 mb-4">Your profile has an invalid role configuration.</p>
        <button onClick={logout} className="px-4 py-2 bg-white/10 rounded hover:bg-white/20">Logout & Reset</button>
      </div>
    );
  }

  // 1. Promotional Landing Page
  if (showPromo) {
      return <PromotionalPage onGetStarted={() => setShowPromo(false)} isLoggedIn={false} />;
  }

  // 2. Auth Page (Login/Signup)
  if (selectedRole) {
    return (
      <AuthPage 
        role={selectedRole} 
        onAuthSuccess={() => { /* Handled by AuthProvider */ }} 
        onBack={() => setSelectedRole(null)} 
      />
    );
  }

  // 3. Role Selection
  return <RoleSelectionPage onSelectRole={setSelectedRole} progressMade={progressMade} isLowPowerMode={isLowPowerMode} />;
};

export default function App() {
  const [progressMade, setProgressMade] = useState(false);
  const [isLowPowerMode, setIsLowPowerMode] = useState(
    () => localStorage.getItem('lrnai-low-power-mode') === 'true'
  );

  useEffect(() => {
    localStorage.setItem('lrnai-low-power-mode', String(isLowPowerMode));
  }, [isLowPowerMode]);

  useEffect(() => {
    const handleProgress = () => {
      setProgressMade(true);
      // Reset after animation duration to allow re-triggering
      setTimeout(() => setProgressMade(false), 3000);
    };
    window.addEventListener('userProgress', handleProgress);
    return () => window.removeEventListener('userProgress', handleProgress);
  }, []);


  return (
    <AuthProvider>
      <div className="relative min-h-screen bg-gradient-to-br from-[#0a0f1d] to-[#1a103c] overflow-hidden text-white font-sans selection:bg-teal-500/30">
        <FloatingShapes progressMade={progressMade} isLowPowerMode={isLowPowerMode} />
        
        {/* Main App Container */}
        <div className="relative z-10 w-full h-full">
           <AppContent 
              progressMade={progressMade} 
              isLowPowerMode={isLowPowerMode}
              setIsLowPowerMode={setIsLowPowerMode}
            />
           <OfflineToast />
        </div>
      </div>
    </AuthProvider>
  );
}
