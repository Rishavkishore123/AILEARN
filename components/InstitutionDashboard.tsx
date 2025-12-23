
import * as React from 'react';
import { useState } from 'react';
import ProfilePage from './ProfilePage';
import InstitutionHomePage from './institution/InstitutionHomePage';
import BatchesPage from './institution/BatchesPage';
import TeachersPage from './institution/TeachersPage';
import AIReportsPage from './institution/AIReportsPage';
import AnnouncementsPage from './institution/AnnouncementsPage';

// --- ICONS --- //
const DashboardIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>;
const BatchesIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283-.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
const TeachersIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M15 21v-2a4 4 0 00-4-4H9a4 4 0 00-4 4v2" /></svg>;
const ReportsIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>;
const AnnounceIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-2.236 9.168-5.514C18.358 1.84 19.17 1 20.243 1v1.518c0 .897-.243 1.743-.686 2.503l-1.638 2.953-2.61 4.705A1.76 1.76 0 0114.253 13H11" /></svg>;
const ProfileIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>;
const LogoutIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>;

// FIX: Add isLowPowerMode and setIsLowPowerMode to props
export const InstitutionDashboard = ({ userProfile, onLogout, isLowPowerMode, setIsLowPowerMode }) => {
  const [activeTab, setActiveTab] = useState('dashboard');

  const SidebarItem = ({ tab, label, icon }) => (
    <button
      onClick={() => setActiveTab(tab)}
      className={`flex items-center w-full px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
        activeTab === tab
          ? 'bg-pink-500/20 text-pink-300'
          : 'text-white/70 hover:bg-white/10 hover:text-white'
      }`}
    >
      {icon} {label}
    </button>
  );
  
  // FIX: Add handler for toggling low power mode
  const onToggleLowPowerMode = () => setIsLowPowerMode(prev => !prev);
  
  const renderContent = () => {
    switch(activeTab) {
        case 'dashboard': return <InstitutionHomePage />;
        case 'batches': return <BatchesPage />;
        case 'teachers': return <TeachersPage />;
        case 'reports': return <AIReportsPage />;
        case 'announcements': return <AnnouncementsPage />;
        // FIX: Pass isLowPowerMode and onToggleLowPowerMode to ProfilePage
        case 'profile': return <div className="p-6"><ProfilePage userProfile={userProfile} onLogout={onLogout} onNavigate={setActiveTab} isLowPowerMode={isLowPowerMode} onToggleLowPowerMode={onToggleLowPowerMode} /></div>;
        default: return <InstitutionHomePage />;
    }
  }

  return (
    <>
      <div className="w-full h-[100dvh] hidden md:flex bg-transparent text-white overflow-hidden">
          {/* Sidebar */}
          <aside className="w-64 bg-black/30 p-4 flex-shrink-0 flex flex-col border-r border-white/10">
              <header className="mb-8">
                  <h1 className="text-2xl font-thin tracking-widest">LrnAi</h1>
                  <p className="text-xs text-white/50">{userProfile.institutionName}</p>
              </header>
              <nav className="flex-grow space-y-2">
                  <SidebarItem tab="dashboard" label="Dashboard" icon={<DashboardIcon />} />
                  <SidebarItem tab="batches" label="Batches" icon={<BatchesIcon />} />
                  <SidebarItem tab="teachers" label="Teachers" icon={<TeachersIcon />} />
                  <SidebarItem tab="reports" label="AI Reports" icon={<ReportsIcon />} />
                  <SidebarItem tab="announcements" label="Announcements" icon={<AnnounceIcon />} />
              </nav>
              <div className="space-y-2">
                  <SidebarItem tab="profile" label="Profile" icon={<ProfileIcon />} />
                  <button onClick={onLogout} className="flex items-center w-full px-4 py-3 text-sm font-medium rounded-lg text-red-400/80 hover:bg-red-500/10 hover:text-red-400 transition-colors">
                      <LogoutIcon /> Logout
                  </button>
              </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1 overflow-y-auto custom-scrollbar">
              {renderContent()}
          </main>
      </div>
      <div className="w-full h-screen flex md:hidden flex-col items-center justify-center text-center p-6 bg-[#050816] text-white">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mb-4 text-pink-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 18h.01M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
          <h2 className="text-xl font-bold">Desktop View Recommended</h2>
          <p className="text-white/60 mt-2">The Institution Command Center is designed for a larger screen. Please switch to a desktop or tablet for the optimal experience.</p>
      </div>
    </>
  );
};
