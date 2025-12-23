
import React from 'react';
import { useDatabaseError } from '../hooks/useAuth';

const FirebaseConfigErrorModal = () => {
  const { error } = useDatabaseError();

  if (!error) return null;

  return React.createElement('div', { className: "fixed bottom-4 right-4 z-[100] animate-slide-in-up" },
      React.createElement('div', { className: "bg-red-500/10 border border-red-500/50 backdrop-blur-md rounded-xl p-4 shadow-2xl flex items-center gap-4 max-w-sm" },
        React.createElement('div', { className: "w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center flex-shrink-0" },
            React.createElement('svg', { className: "w-6 h-6 text-red-400", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" },
                React.createElement('path', { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" })
            )
        ),
        React.createElement('div', null,
            React.createElement('h3', { className: "font-bold text-red-200 text-sm" }, "Connection Interrupted"),
            React.createElement('p', { className: "text-red-200/60 text-xs mt-1" },
                error === 'missing-db' ? "Database unreachable. Running in offline mode." : "Network error detected."
            )
        )
      )
  );
};

export default FirebaseConfigErrorModal;
