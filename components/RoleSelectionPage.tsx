
import * as React from 'react';
import FloatingShapes from './FloatingShapes';

// Minimalist, Futuristic Icons
const StudentIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-6 h-6 text-teal-200">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l9-5-9-5-9 5 9 5z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222" />
    </svg>
);
const TeacherIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-6 h-6 text-violet-200">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
);
const InstitutionIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-6 h-6 text-fuchsia-200">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
    </svg>
);

const RoleCard = ({ title, description, onClick, gradient, icon, glowColor, note = null }) => (
    <button
        onClick={onClick}
        className="group relative w-full md:w-[240px] p-1 rounded-2xl transition-all duration-500 hover:scale-[1.02] overflow-hidden"
    >
        {/* Card Background & Glass */}
        <div className="relative h-full bg-[#0a0c12]/80 backdrop-blur-md rounded-xl border border-white/5 flex flex-col items-center text-center p-5 overflow-hidden transition-colors group-hover:border-white/10 group-hover:bg-[#0f111a]">
            
            {/* INTERNAL BOTTOM ORB LIGHT (Subtle) */}
            <div 
                className="absolute -bottom-10 left-1/2 -translate-x-1/2 w-24 h-24 rounded-full blur-[40px] opacity-0 group-hover:opacity-40 transition-opacity duration-700 pointer-events-none"
                style={{ backgroundColor: glowColor }}
            />

            {/* Icon Container */}
            <div className={`p-3 rounded-2xl bg-white/5 border border-white/5 mb-3 group-hover:bg-white/10 transition-colors shadow-inner`}>
                {icon}
            </div>

            {/* Text Content */}
            <h3 className="text-lg font-medium text-white mb-1 tracking-wide">{title}</h3>
            <p className="text-white/40 text-[10px] font-light leading-relaxed max-w-[180px]">{description}</p>
            {note && <p className="text-xs text-white/30 mt-2 font-mono border-t border-white/5 pt-2 w-full">{note}</p>}
        </div>
    </button>
);

const RoleSelectionPage = ({ onSelectRole, progressMade, isLowPowerMode }) => {
  return (
    <div className="w-full min-h-screen flex flex-col items-center justify-center p-6 animate-fade-in relative z-20 overflow-hidden bg-[#020205]">
        {/* Deep Space Background */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_#0a0f1e_0%,_#000000_100%)] pointer-events-none" />
        
        <FloatingShapes progressMade={progressMade} isLowPowerMode={isLowPowerMode} />

        <div className="w-full max-w-4xl flex flex-col items-center relative z-10">
            <header className="text-center mb-8 md:mb-12">
                <div className="inline-block px-3 py-1 rounded-full border border-white/10 bg-white/5 backdrop-blur-md mb-4">
                    <span className="text-[10px] font-mono text-teal-400 tracking-[0.2em] uppercase">System Access</span>
                </div>
                <h1 className="text-3xl md:text-5xl font-thin text-white tracking-tight mb-2">
                    Identity <span className="font-normal text-white">Protocol</span>
                </h1>
                <p className="text-white/30 text-sm font-light">Select your designated interface.</p>
            </header>

            <div className="flex flex-col md:flex-row items-center justify-center gap-4 w-full">
                <RoleCard
                    title="Student"
                    description="Personalized learning path & AI tutor."
                    onClick={() => onSelectRole('student')}
                    gradient="from-teal-900 to-transparent"
                    glowColor="#2dd4bf"
                    icon={<StudentIcon />}
                />
                <RoleCard
                    title="Teacher"
                    description="Batch oversight & LIVA analytics."
                    onClick={() => onSelectRole('teacher')}
                    gradient="from-violet-900 to-transparent"
                    glowColor="#a78bfa"
                    icon={<TeacherIcon />}
                    note="Access Key Required"
                />
                <RoleCard
                    title="Institution"
                    description="Strategic admin command center."
                    onClick={() => onSelectRole('institution')}
                    gradient="from-fuchsia-900 to-transparent"
                    glowColor="#e879f9"
                    icon={<InstitutionIcon />}
                    note="Access Key Required"
                />
            </div>
        </div>
        
        <footer className="absolute bottom-6 text-center">
            <p className="text-[10px] text-white/20 font-mono tracking-widest">LrnAi OS v1.0 • SECURE CONNECTION</p>
        </footer>
    </div>
  );
};

export default RoleSelectionPage;
