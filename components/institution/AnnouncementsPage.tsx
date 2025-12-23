
import React from 'react';

const AnnouncementsPage = () => {
  return (
    <div className="w-full max-w-7xl mx-auto animate-content-fade-in">
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold text-white/90">Announcements</h1>
        <button className="px-4 py-2 text-sm font-semibold text-white bg-pink-500 rounded-lg hover:bg-pink-600 transition-colors">
            + New Announcement
        </button>
      </header>

      <div className="card-base card-secondary p-8 min-h-[400px] flex flex-col items-center justify-center text-center">
            <h2 className="text-xl font-semibold text-white/80">No announcements have been made yet.</h2>
            <p className="text-white/60 mt-2">Click "New Announcement" to get started.</p>
      </div>
    </div>
  );
};

export default AnnouncementsPage;