
import React, { useState } from 'react';
import ProfilePage from './ProfilePage';
import TeacherHomePage from './teacher/TeacherHomePage';
import BatchesPage from './teacher/BatchesPage';
import QuizCreationPage from './teacher/QuizCreationPage';
import { TeacherReportsPage } from './teacher/TeacherReportsPage';
import LivaPage from './teacher/LivaPage';
import DailyQuizAnalysisPage from './teacher/DailyQuizAnalysisPage';

// --- ICONS --- //
const HomeIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5"><path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>;
const BatchesIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5"><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283-.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
const ReportsIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5"><path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>;
const LivaIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5"><path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-12v4m-2-2h4m5 4v4m-2-2h4M17 3l-1.17.29a2 2 0 00-1.66 1.66L14 5m4 0h-4m0 0v-4m-2 11l-1.17.29a2 2 0 00-1.66 1.66L9 17m4 0h-4m0 0v-4" /></svg>;
const ProfileIcon = ({ name }) => <div className="w-7 h-7 rounded-full bg-gradient-to-br from-pink-500 to-violet-500 flex items-center justify-center text-sm font-bold ring-1 ring-white/20">{name.charAt(0).toUpperCase()}</div>;


// FIX: Add isLowPowerMode and setIsLowPowerMode to props
export const TeacherDashboard = ({ userProfile, onLogout, isLowPowerMode, setIsLowPowerMode }) => {
  const [activeTab, setActiveTab] = useState('home');
  const [reportDetail, setReportDetail] = useState(null); // Can be 'daily-quiz-analysis'

  const NavItem = ({ tab, label, icon }) => (
    <button
      onClick={() => setActiveTab(tab)}
      className={`relative flex flex-col items-center justify-center p-2 rounded-lg transition-all duration-300 w-full h-16 ${
        activeTab === tab ? 'text-violet-300' : 'text-white/60 hover:text-white'
      }`}
    >
      {activeTab === tab && <div className="absolute inset-1 bg-violet-500/10 rounded-lg blur-sm" />}
      <div className="relative z-10">{icon}</div>
      <span className="text-xs mt-1 font-medium tracking-wide relative z-10">{label}</span>
    </button>
  );
  
  // FIX: Add handler for toggling low power mode
  const onToggleLowPowerMode = () => setIsLowPowerMode(prev => !prev);

  const renderContent = () => {
    if (activeTab === 'reports' && reportDetail === 'daily-quiz-analysis') {
        return <DailyQuizAnalysisPage onBack={() => setReportDetail(null)} />;
    }

    switch(activeTab) {
        case 'home': return <TeacherHomePage setActiveTab={setActiveTab} />;
        case 'batches': return <BatchesPage />;
        case 'create': return <QuizCreationPage onBack={() => setActiveTab('home')} />;
        case 'reports': return <TeacherReportsPage onNavigateToDailyAnalysis={() => setReportDetail('daily-quiz-analysis')} />;
        case 'liva': return <LivaPage onBack={() => setActiveTab('home')} />;
        // FIX: Pass isLowPowerMode and onToggleLowPowerMode to ProfilePage
        case 'profile': return <ProfilePage userProfile={userProfile} onLogout={onLogout} onNavigate={setActiveTab} isLowPowerMode={isLowPowerMode} onToggleLowPowerMode={onToggleLowPowerMode} />;
        default: return <TeacherHomePage setActiveTab={setActiveTab} />;
    }
  }
  
  const isFullScreenPage = ['create', 'liva'].includes(activeTab) || (activeTab === 'reports' && reportDetail);

  return (
    <div className="w-full h-[100dvh] flex flex-col bg-[#050816] text-white overflow-hidden">
      {/* --- FUTURISTIC BACKGROUND THEME --- */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#050816] via-[#0a0f1d] to-[#1a103c] z-0" />
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-20 animate-pulse-slow pointer-events-none z-0" />
      
      <main className={`relative z-10 flex-1 w-full overflow-hidden ${!isFullScreenPage ? 'overflow-y-auto custom-scrollbar pb-32' : ''}`}>
          {renderContent()}
      </main>
      
      {!isFullScreenPage && (
          <footer className="absolute bottom-4 left-0 right-0 flex items-center justify-center p-2 pointer-events-none z-20 flex-shrink-0">
            <nav className="bg-black/40 backdrop-blur-2xl border border-white/10 rounded-full w-full max-w-lg grid grid-cols-5 gap-1 items-center justify-around px-2 shadow-2xl shadow-black/30 pointer-events-auto">
              <NavItem tab="home" label="Home" icon={<HomeIcon />} />
              <NavItem tab="batches" label="Batches" icon={<BatchesIcon />} />
              <NavItem tab="reports" label="Reports" icon={<ReportsIcon />} />
              <NavItem tab="liva" label="LIVA" icon={<LivaIcon />} />
              <NavItem tab="profile" label="Profile" icon={<ProfileIcon name={userProfile.name} />} />
            </nav>
          </footer>
      )}
    </div>
  );
};
