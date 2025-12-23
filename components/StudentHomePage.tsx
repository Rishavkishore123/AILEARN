
import React, { useState, useEffect } from 'react';
import MyTeachers from './student/MyTeachers';
import { useAuth } from '../hooks/useAuth';
import { collection, query, where, getDocs, addDoc, serverTimestamp, doc, getDoc } from './firebaseConfig';

// --- PREMIUM ICONS --- //
const ScanIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 013.75 9.375v-4.5zM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 01-1.125-1.125v-4.5zM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0113.5 9.375v-4.5z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 6.75h.75v.75h-.75v-.75zM6.75 16.5h.75v.75h-.75v-.75zM16.5 6.75h.75v.75h-.75v-.75zM13.5 13.5h.75v.75h-.75v-.75zM13.5 19.5h.75v.75h-.75v-.75zM19.5 13.5h.75v.75h-.75v-.75zM16.5 16.5h.75v.75h-.75v-.75zM16.5 19.5h.75v.75h-.75v-.75zM19.5 16.5h.75v.75h-.75v-.75z" />
    </svg>
);

const QuizIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);

const ChatIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
    </svg>
);

const PlanIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159-.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z" />
    </svg>
);

const LockIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-gray-500">
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
    </svg>
);

const PremiumCard = ({ title, description, icon, onClick, delay, bgColor, borderColor }) => (
    <button
        onClick={onClick}
        className={`group relative w-full flex items-center p-6 rounded-[1.5rem] transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] shadow-lg border ${bgColor} ${borderColor}`}
        style={{ animationDelay: delay }}
    >
        {/* Icon Container */}
        <div className={`mr-5 w-14 h-14 rounded-2xl flex-shrink-0 flex items-center justify-center border border-white/20 text-white bg-white/10`}>
             {icon}
        </div>
        
        <div className="relative z-10 text-left">
            <h3 className="text-lg font-bold text-white mb-1 tracking-wide">{title}</h3>
            <p className="text-sm text-white/70 font-medium leading-snug">{description}</p>
        </div>
    </button>
);

const LinkInstituteModal = ({ onClose, onSuccess }) => {
    const [code, setCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const { db, user } = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            // 1. Find Batch by Code
            const q = query(collection(db, "batches"), where("batchCode", "==", code.trim()));
            const querySnapshot = await getDocs(q);

            if (querySnapshot.empty) {
                throw new Error("Invalid Batch Code. Please check and try again.");
            }

            const batchDoc = querySnapshot.docs[0];
            const batchData = batchDoc.data();

            // 2. Create Request
            await addDoc(collection(db, "batch_join_requests"), {
                studentId: user.uid,
                studentName: user.displayName || 'Student',
                studentEmail: user.email,
                batchId: batchDoc.id,
                batchName: batchData.className,
                institutionId: batchData.institutionId,
                teacherId: batchData.teacherId,
                status: 'pending',
                timestamp: serverTimestamp()
            });

            onSuccess();
            onClose();
            alert("Request sent to Teacher! You will be linked once approved.");
            window.location.reload(); // Reload to reflect changes if immediate

        } catch (err) {
            console.error(err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-fade-in">
            <div className="bg-[#1a1d2d] border border-white/10 rounded-2xl p-6 w-full max-w-sm">
                <h3 className="text-xl font-bold text-white mb-2">Link with Institute</h3>
                <p className="text-white/50 text-sm mb-4">Enter the unique code provided by your teacher.</p>
                
                <form onSubmit={handleSubmit}>
                    <input 
                        type="text" 
                        value={code}
                        onChange={(e) => setCode(e.target.value.toUpperCase())}
                        placeholder="e.g. PHY-X92"
                        className="w-full bg-black/40 border border-white/20 rounded-xl p-3 text-white text-center font-mono tracking-widest text-lg focus:border-teal-500 outline-none mb-4"
                    />
                    
                    {error && <p className="text-red-400 text-xs mb-4 text-center">{error}</p>}

                    <div className="flex gap-3">
                        <button type="button" onClick={onClose} className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white text-sm">Cancel</button>
                        <button type="submit" disabled={loading || !code} className="flex-1 py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-sm disabled:opacity-50">
                            {loading ? "Sending..." : "Send Request"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const StudentHomePage = ({ userProfile, onLaunchTool, dailyQuiz, isCheckingQuiz, dailyQuizCompleted }) => {
    const [showLinkModal, setShowLinkModal] = useState(false);
    const [displayInstName, setDisplayInstName] = useState(userProfile?.institutionName || null);
    const { db } = useAuth();
    
    // Check if student is linked to an institution
    const isLinked = !!userProfile?.institutionId || !!userProfile?.batchId;

    useEffect(() => {
        // Robustly resolve the institution name
        const resolveName = async () => {
            // Check if existing name is generic or missing, and force a refresh
            const needsRefresh = !displayInstName || displayInstName === 'Institution Linked';

            if (isLinked && db && needsRefresh) {
                try {
                    let finalName = null;

                    // 1. Try to get it from a batch link if available
                    if (userProfile.batchId) {
                        const batchRef = doc(db, 'batches', userProfile.batchId);
                        const batchSnap = await getDoc(batchRef);
                        
                        if (batchSnap.exists()) {
                            const bData = batchSnap.data();
                            // Case A: Batch has cached name
                            if (bData.institutionName) {
                                finalName = bData.institutionName;
                            } 
                            // Case B: Check Teacher to find Institution
                            else if (bData.teacherId) {
                                const teacherRef = doc(db, 'users', bData.teacherId);
                                const teacherSnap = await getDoc(teacherRef);
                                if (teacherSnap.exists()) {
                                    // Teacher profile usually has institutionName
                                    finalName = teacherSnap.data().institutionName;
                                }
                            }
                            // Case C: Check Institution ID direct
                            else if (bData.institutionId) {
                                const instRef = doc(db, 'users', bData.institutionId);
                                const instSnap = await getDoc(instRef);
                                if (instSnap.exists()) {
                                    finalName = instSnap.data().institutionName || instSnap.data().name;
                                }
                            }
                        }
                    } 
                    // 2. Or if institutionId is directly on profile
                    else if (userProfile.institutionId) {
                        const instRef = doc(db, 'users', userProfile.institutionId);
                        const instSnap = await getDoc(instRef);
                        if (instSnap.exists()) {
                            finalName = instSnap.data().institutionName || instSnap.data().name;
                        }
                    }

                    if (finalName) setDisplayInstName(finalName);

                } catch (e) {
                    console.error("Error resolving institution name", e);
                }
            }
        };
        resolveName();
    }, [userProfile, isLinked, db, displayInstName]);

    const renderBanner = () => {
        // 1. Locked State (Not linked)
        if (!isLinked) {
            return (
                <div className="w-full rounded-2xl p-6 flex items-center justify-between mb-8 relative overflow-hidden transition-all shadow-xl border bg-gray-900 border-gray-700 opacity-80">
                    <div className="relative z-10">
                        <h2 className="text-2xl font-bold mb-2 text-gray-400">Daily Quiz Locked</h2>
                        <p className="text-sm font-medium text-gray-500">
                            Link with a Coaching Institute to unlock.
                        </p>
                    </div>
                    <div className="relative z-10">
                        <div className="w-14 h-14 rounded-xl flex items-center justify-center border bg-black/20 border-white/5">
                           <LockIcon />
                        </div>
                    </div>
                </div>
            );
        }

        // 2. Loading State
        if (isCheckingQuiz) {
             return (
                <div className="w-full rounded-2xl p-6 bg-[#1e293b] animate-pulse flex items-center justify-between mb-8">
                    <div>
                        <div className="h-5 w-32 bg-white/10 rounded mb-2"/>
                        <div className="h-4 w-48 bg-white/5 rounded"/>
                    </div>
                    <div className="w-12 h-12 bg-white/5 rounded-xl"/>
                </div>
             );
        }
        
        // 3. Determine UI based on quiz state
        const hasActiveQuiz = dailyQuiz && Array.isArray(dailyQuiz.questions) && dailyQuiz.questions.length > 0;
        const isActionable = hasActiveQuiz && !dailyQuizCompleted;

        const bannerClasses = isActionable
            ? "bg-gradient-to-r from-violet-800 to-indigo-900 border-violet-700 cursor-pointer group hover:border-violet-500"
            : "bg-gradient-to-r from-slate-800 to-slate-900 border-slate-700 cursor-default";

        const iconContainerClasses = isActionable
            ? "bg-white/10 text-white border-white/5 group-hover:bg-white/20"
            : "bg-black/20 text-white/40 border-white/5";

        const titleText = "Daily AI Quiz";
        const subText = dailyQuizCompleted ? "Completed for Today" : (hasActiveQuiz ? "Today's Challenge is Ready" : "No Quiz Assigned Today");
        
        const icon = dailyQuizCompleted ? (
            <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-green-400" viewBox="0 0 24 24" fill="currentColor"><path fillRule="evenodd" d="M19.916 4.626a.75.75 0 01.208 1.04l-9 13.5a.75.75 0 01-1.154.114l-6-6a.75.75 0 011.06-1.06l5.353 5.353 8.493-12.739a.75.75 0 011.04-.208z" clipRule="evenodd" /></svg>
        ) : hasActiveQuiz ? (
             <span className="text-2xl font-bold">!</span>
        ) : (
             <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" /></svg>
        );

        // 4. Render Banner
        return (
            <div 
                onClick={() => isActionable && onLaunchTool('dailyQuiz')}
                className={`w-full rounded-2xl p-6 flex items-center justify-between mb-8 relative overflow-hidden transition-all shadow-xl border ${bannerClasses}`}
            >
                <div className="relative z-10">
                    <h2 className={`text-2xl font-bold mb-2 ${isActionable ? 'text-white' : 'text-white/60'}`}>{titleText}</h2>
                    <div className="flex items-center gap-2">
                        {isActionable && <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>}
                        <p className={`text-sm font-medium ${isActionable ? 'text-slate-300' : 'text-slate-400'}`}>
                            {subText}
                        </p>
                    </div>
                </div>
                <div className="relative z-10">
                    <div className={`w-14 h-14 rounded-xl flex items-center justify-center border transition-colors ${iconContainerClasses}`}>
                       {icon}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 w-full max-w-2xl mx-auto flex flex-col min-h-screen pb-32 font-sans">
            
            {showLinkModal && <LinkInstituteModal onClose={() => setShowLinkModal(false)} onSuccess={() => window.location.reload()} />}

            <div className="mb-6 mt-2">
                <h1 className="text-3xl font-light text-white">Welcome, {userProfile?.name}</h1>
                
                {isLinked ? (
                    <div className="flex items-center gap-2 mt-1">
                        <span className="w-2 h-2 rounded-full bg-teal-400 shadow-[0_0_8px_#2dd4bf]"></span>
                        <p className="text-sm text-teal-300 font-medium">
                            {displayInstName || 'Institute Linked'}
                        </p>
                    </div>
                ) : (
                    <button onClick={() => setShowLinkModal(true)} className="mt-2 text-sm text-teal-400 hover:text-teal-300 flex items-center gap-2 font-bold underline decoration-teal-500/30 underline-offset-4">
                        Link Institute Account <span>→</span>
                    </button>
                )}
            </div>

            {renderBanner()}

            <div className="mb-8">
                <div className="flex items-center gap-3 mb-4">
                    <h3 className="text-lg font-bold text-white/90">Core Features</h3>
                </div>
                
                <div className="space-y-4">
                    <PremiumCard 
                        title="Scan & Learn" 
                        description="Get instant insights from your textbook."
                        icon={<ScanIcon />} 
                        onClick={() => onLaunchTool('scan')} 
                        bgColor="bg-[#113030]"
                        borderColor="border-[#1a4d4d]"
                        delay="0.1s"
                    />

                    <PremiumCard 
                        title="Practice Quiz" 
                        description="Personalized tests on any topic."
                        icon={<QuizIcon />} 
                        onClick={() => onLaunchTool('quiz')} 
                        bgColor="bg-[#331828]"
                        borderColor="border-[#592342]"
                        delay="0.15s"
                    />

                    <PremiumCard 
                        title="AI Study Buddy" 
                        description="Chat with Elie for support and guidance."
                        icon={<ChatIcon />} 
                        onClick={() => onLaunchTool('chat')} 
                        bgColor="bg-[#1e1b4b]"
                        borderColor="border-[#312e81]"
                        delay="0.2s"
                    />

                    <PremiumCard 
                        title="AI Study Plan" 
                        description="Your roadmap to success."
                        icon={<PlanIcon />} 
                        onClick={() => onLaunchTool('studyPlan')} 
                        bgColor="bg-[#0f2e3a]"
                        borderColor="border-[#164e63]"
                        delay="0.25s"
                    />
                </div>
            </div>

            <div className="mt-auto animate-fade-in" style={{ animationDelay: '0.4s' }}>
                <MyTeachers />
            </div>
        </div>
    );
};

export default StudentHomePage;
