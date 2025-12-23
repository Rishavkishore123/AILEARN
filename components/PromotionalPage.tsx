
import React, { useEffect, useState } from 'react';
import Logo from './Logo';

// Futuristic SVG Icons
const StudentIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="w-10 h-10">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
    </svg>
);

const TeacherIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="w-10 h-10">
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
    </svg>
);

const InstitutionIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="w-10 h-10">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
    </svg>
);

const FeatureBlock = ({ title, desc, icon }) => (
    <div className="group p-8 rounded-3xl bg-[#0a0c14] border border-white/5 hover:border-teal-500/20 hover:bg-[#0f121e] transition-all duration-500 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity transform scale-150 text-teal-500 duration-500">{icon}</div>
        <div className="text-teal-400 mb-6 transform group-hover:scale-110 transition-transform duration-500 inline-block filter drop-shadow-[0_0_8px_rgba(45,212,191,0.3)]">{icon}</div>
        <h3 className="text-xl font-medium text-white mb-3 group-hover:text-teal-300 transition-colors tracking-tight">{title}</h3>
        <p className="text-white/50 text-sm leading-relaxed group-hover:text-white/70 transition-colors font-light">{desc}</p>
    </div>
);

const PromotionalPage = ({ onGetStarted, isLoggedIn }) => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="w-full bg-[#050505] text-white flex flex-col min-h-screen font-sans selection:bg-teal-500/30 overflow-x-hidden">
        
        {/* --- NAVBAR --- */}
        <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${scrolled ? 'bg-[#050505]/80 backdrop-blur-xl border-b border-white/5 py-3 shadow-lg' : 'bg-transparent py-6'}`}>
            <div className="max-w-7xl mx-auto px-6 flex justify-between items-center">
                {/* Brand */}
                <div className="flex items-center gap-3 cursor-pointer group" onClick={onGetStarted}>
                    <Logo className="w-8 h-8 opacity-90 group-hover:opacity-100 transition-opacity" variant="default" />
                    <span className="text-lg font-semibold tracking-tight text-white/90 group-hover:text-white transition-colors">LrnAi</span>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-4 sm:gap-6">
                    <button className="hidden md:block text-xs font-medium uppercase tracking-widest text-white/50 hover:text-white transition-colors">Manifesto</button>
                    <button 
                        onClick={onGetStarted}
                        className="px-5 py-2 text-xs sm:text-sm font-semibold bg-white text-black rounded-full hover:bg-gray-200 hover:scale-105 transition-all duration-300"
                    >
                        {isLoggedIn ? "Enter System" : "Initialize"}
                    </button>
                </div>
            </div>
        </nav>

        {/* --- HERO SECTION --- */}
        {/* Added pt-20 for mobile to push content down (adjust to bottom feeling), reset on md */}
        <main className="relative flex flex-col items-center justify-center px-4 h-[100dvh] w-full overflow-hidden pt-20 md:pt-0">
            
            {/* Ambient Background - Subtle & Premium */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-teal-500/10 rounded-full blur-[100px] pointer-events-none animate-pulse-slow" />
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-10 pointer-events-none mix-blend-overlay" />

            <div className="relative z-10 flex flex-col items-center text-center max-w-6xl mx-auto">
                
                {/* Hero Logo - Perfectly scaled */}
                <div className="mb-8 relative group">
                    <div className="absolute inset-0 bg-teal-500/20 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-1000 scale-150" />
                    {/* Size: Mobile w-32, Tablet w-40, Desktop w-56 */}
                    <Logo className="w-32 h-32 md:w-40 md:h-40 lg:w-56 lg:h-56 animate-float" variant="hero" />
                </div>
                
                {/* Main Heading - Fitted for Desktop */}
                <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-medium tracking-tighter text-white mb-6 leading-[1.1] drop-shadow-2xl">
                    The AI Operating System <br className="hidden sm:block" />
                    <span className="text-transparent bg-clip-text bg-gradient-to-b from-white via-white to-white/40">for Education.</span>
                </h1>
                
                <p className="text-sm sm:text-base md:text-lg text-white/50 max-w-sm sm:max-w-xl mx-auto leading-relaxed mb-10 font-light">
                    Unified intelligence connecting <span className="text-teal-400 font-normal">Students</span>, <span className="text-violet-400 font-normal">Teachers</span>, and <span className="text-fuchsia-400 font-normal">Institutions</span>.
                </p>
                
                {/* CTA Buttons */}
                <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto items-center max-w-xs sm:max-w-none mx-auto">
                    <button 
                        onClick={onGetStarted}
                        className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-white text-black font-bold hover:bg-gray-200 transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center gap-2 group shadow-[0_0_20px_rgba(255,255,255,0.15)]"
                    >
                        Get Started
                        <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                    </button>
                    <button className="w-full sm:w-auto px-8 py-3.5 rounded-full border border-white/10 text-white/70 hover:text-white hover:bg-white/5 hover:border-white/20 transition-all font-medium backdrop-blur-md">
                        Learn More
                    </button>
                </div>
            </div>
        </main>

        {/* --- FEATURES SECTION --- */}
        <section className="bg-[#08090f] border-t border-white/5 py-24 sm:py-32 px-6 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-teal-500/30 to-transparent" />
            
            <div className="max-w-7xl mx-auto relative z-10">
                <div className="mb-20 text-center">
                    <h2 className="text-xs font-mono text-teal-500 tracking-[0.3em] uppercase mb-4">Architecture</h2>
                    <h3 className="text-3xl sm:text-4xl md:text-5xl font-light text-white tracking-tight">
                        One ecosystem. <span className="text-white/30">Infinite potential.</span>
                    </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <FeatureBlock 
                        icon={<StudentIcon />}
                        title="Student Node"
                        desc="Personalized neural link. Elie (AI Tutor) provides instant doubt solving and adaptive roadmaps."
                    />
                    <FeatureBlock 
                        icon={<TeacherIcon />}
                        title="Teacher Node"
                        desc="Faculty Co-Pilot. LIVA (AI Mentor) automates lesson planning and generates deep insights."
                    />
                    <FeatureBlock 
                        icon={<InstitutionIcon />}
                        title="Admin Core"
                        desc="Strategic Command. Predictive analytics for academic health and growth oversight."
                    />
                </div>

                <div className="mt-24 sm:mt-32 p-8 sm:p-12 md:p-16 rounded-[2.5rem] bg-gradient-to-br from-[#0f111a] to-black border border-white/5 text-center relative overflow-hidden shadow-2xl">
                    <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5" />
                    <div className="absolute -top-40 -right-40 w-96 h-96 bg-violet-500/10 rounded-full blur-[100px]" />
                    <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-fuchsia-500/10 rounded-full blur-[100px]" />
                    
                    <div className="relative z-10">
                        <h3 className="text-2xl sm:text-3xl md:text-4xl font-light mb-8 text-white tracking-tight">Ready to upgrade your reality?</h3>
                        <button 
                            onClick={onGetStarted}
                            className="text-teal-300 hover:text-white text-base font-bold tracking-widest uppercase border-b-2 border-teal-500/30 hover:border-white pb-1 transition-all"
                        >
                            Begin Onboarding &rarr;
                        </button>
                    </div>
                </div>
            </div>
        </section>

        <footer className="py-12 text-center border-t border-white/5 bg-[#050505] text-white/30 relative">
            <div className="flex items-center justify-center gap-2 mb-4 opacity-50 hover:opacity-100 transition-opacity duration-300">
                <Logo className="w-5 h-5" variant="default" />
                <span className="font-semibold tracking-wider text-xs">LrnAi SYSTEMS</span>
            </div>
            <p className="text-[10px] font-mono">© 2025 LrnAi. Engineered for the future.</p>
        </footer>
    </div>
  );
};

export default PromotionalPage;
