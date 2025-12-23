import React from 'react';

const InstallBanner = ({ installPrompt, onInstall, onDismiss }) => {
  if (!installPrompt) {
    return null;
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 animate-slide-in-up">
      <div className="max-w-xl mx-auto bg-gray-800/80 backdrop-blur-md border border-violet-500/30 rounded-2xl shadow-2xl shadow-violet-500/20 flex items-center justify-between p-4">
        <div className="flex items-center gap-4">
          <img src="icons/icon-192x192.png" alt="LrnAi Logo" className="w-12 h-12 rounded-lg" />
          <div>
            <h3 className="font-bold text-white">Install LrnAi</h3>
            <p className="text-sm text-white/70">Get the full-screen, native app experience.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onDismiss}
            className="px-4 py-2 text-sm font-medium text-white/70 hover:bg-white/10 rounded-md transition-colors"
          >
            Dismiss
          </button>
          <button
            onClick={onInstall}
            className="px-5 py-2 text-sm font-semibold text-white bg-violet-500 rounded-md hover:bg-violet-600 transition-colors"
          >
            Install
          </button>
        </div>
      </div>
    </div>
  );
};

export default InstallBanner;
