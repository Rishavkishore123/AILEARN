
import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { doc, setDoc } from './firebaseConfig';

const exams = ['NEET', 'JEE', 'Foundation'];
const levels = {
    'NEET': ['11th', '12th', 'Dropper'],
    'JEE': ['JEE Main', 'JEE Advanced'],
    'Foundation': ['Class 8', 'Class 9', 'Class 10'],
};

const OnboardingPage = ({ onOnboardingComplete }) => {
    const { user, db } = useAuth();
    const [exam, setExam] = useState('');
    const [examLevel, setExamLevel] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async () => {
        if (!exam || !examLevel) return;
        setLoading(true);
        
        // 1. Prepare data
        const profileUpdates = {
            exam,
            examLevel,
            onboardingComplete: true,
            lastUpdated: new Date().toISOString()
        };

        console.log("🚀 STARTING INSTANT ONBOARDING...");

        // 2. INSTANT: Save to LocalStorage (Bulletproof Persistence)
        if (user) {
            try {
                const key = `user_profile_${user.uid}`;
                const currentLocal = JSON.parse(localStorage.getItem(key) || '{}');
                const newProfile = { ...currentLocal, ...profileUpdates };
                localStorage.setItem(key, JSON.stringify(newProfile));
                console.log("✅ Saved to LocalStorage");
            } catch (e) {
                console.warn("LocalStorage save warning:", e);
            }
        }

        // 3. BACKGROUND: Fire-and-forget Cloud Sync (Does NOT block UI)
        if (db && user) {
            setDoc(doc(db, "users", user.uid), profileUpdates, { merge: true })
                .then(() => console.log("☁️ Background sync complete"))
                .catch(e => console.warn("☁️ Background sync queued (Offline):", e));
        }

        // 4. INSTANT: Proceed to Dashboard (Simulated Delay for Animation only)
        setTimeout(() => {
            onOnboardingComplete(profileUpdates);
        }, 500); // 0.5s delay just to show the "Calibrating" animation briefly for UX
    };
    
    const levelOptions = exam ? (exam === 'JEE' ? levels['JEE'] : levels[exam]) : [];

    return (
        <div className="w-full min-h-screen bg-[#050505] flex flex-col items-center justify-center p-6 relative overflow-hidden">
            {/* Background Ambience */}
            <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-violet-600/20 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-teal-600/10 rounded-full blur-[120px] pointer-events-none" />

            <div className="w-full max-w-lg mx-auto text-center relative z-10 animate-fade-in">
                <h2 className="text-4xl md:text-5xl font-light text-white mb-4 tracking-tight">
                    Design Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-violet-400 font-normal">Intelligence</span>
                </h2>
                <p className="text-white/50 text-lg mb-12 font-light">
                    Calibrating LrnAi Neural Network for your specific target.
                </p>

                <div className="space-y-8">
                    {/* Step 1: Exam */}
                    <div className="text-left">
                        <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-4 ml-1">1. Target Examination</label>
                        <div className="grid grid-cols-3 gap-4">
                            {exams.map(e => (
                                <button
                                    key={e}
                                    onClick={() => { setExam(e); setExamLevel(''); }}
                                    className={`py-4 rounded-2xl border transition-all duration-300 font-medium text-sm ${exam === e ? 'bg-white text-black border-white shadow-[0_0_20px_rgba(255,255,255,0.2)] scale-105' : 'bg-white/5 border-white/10 text-white/60 hover:border-white/30 hover:bg-white/10'}`}
                                >
                                    {e}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Step 2: Level (Conditional) */}
                    <div className={`text-left transition-all duration-500 ${exam ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}>
                        <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-4 ml-1">2. Current Status</label>
                        <div className="grid grid-cols-3 gap-4">
                            {levelOptions && levelOptions.map(l => (
                                <button
                                    key={l}
                                    onClick={() => setExamLevel(l)}
                                    className={`py-4 rounded-2xl border transition-all duration-300 font-medium text-sm ${examLevel === l ? 'bg-violet-500 text-white border-violet-500 shadow-[0_0_20px_rgba(139,92,246,0.3)] scale-105' : 'bg-white/5 border-white/10 text-white/60 hover:border-white/30 hover:bg-white/10'}`}
                                >
                                    {l}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <button
                    onClick={handleSubmit}
                    disabled={!exam || !examLevel || loading}
                    className="mt-16 w-full py-5 bg-gradient-to-r from-teal-500 to-blue-600 rounded-2xl font-bold text-white text-lg tracking-widest shadow-lg shadow-teal-500/20 hover:scale-[1.02] transition-transform disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                    {loading ? (
                        <>
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            <span>CALIBRATING...</span>
                        </>
                    ) : "INITIALIZE SYSTEM"}
                </button>
                
                {loading && (
                    <p className="mt-4 text-xs text-white/30 animate-pulse">
                        Configuring local neural pathways...
                    </p>
                )}
            </div>
        </div>
    );
};

export default OnboardingPage;