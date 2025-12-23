import * as React from 'react';

const ShareIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 inline-block mx-1" viewBox="0 0 20 20" fill="currentColor">
    <path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z" />
  </svg>
);

const AddIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 inline-block mx-1" viewBox="0 0 20 20" fill="currentColor">
    <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
  </svg>
);

const InstallPwaModal = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in" onClick={onClose}>
      <div 
        className="bg-gray-800 border border-violet-500/30 rounded-2xl p-6 max-w-lg w-full m-4 text-left transform transition-all animate-content-fade-in shadow-[0_0_25px_rgba(139,92,246,0.2)]"
        onClick={(ev) => ev.stopPropagation()}
      >
        <h2 className="text-xl font-bold text-violet-300 mb-4">How to Install LrnAi</h2>
        <div className="space-y-4 text-sm text-white/80">
          <div>
            <h3 className="font-semibold text-white/90">Chrome / Edge (Desktop)</h3>
            <p>Click the 'Install' icon in the address bar, then click 'Install' in the prompt.</p>
          </div>
          <div>
            <h3 className="font-semibold text-white/90">Chrome (Android)</h3>
            <p>Tap the three dots (⋮) in the top-right corner, then tap 'Install app'.</p>
          </div>
          <div>
            <h3 className="font-semibold text-white/90">Safari (iPhone / iPad)</h3>
            <p>Tap the 'Share' icon (<ShareIcon />) in the bottom toolbar, scroll down, and tap 'Add to Home Screen' (<AddIcon />).</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="mt-6 w-full py-2 bg-violet-500/80 rounded-lg hover:bg-violet-500 transition-colors font-semibold text-white"
        >Got it</button>
      </div>
    </div>
  );
};

export default InstallPwaModal;
