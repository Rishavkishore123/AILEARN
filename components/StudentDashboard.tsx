
import * as React from 'react';
import { useState, useEffect } from 'react';
import StudentHomePage from './student/StudentHomePage';
import QuizConfigPage from './student/QuizConfigPage';
import { QuizPage } from './QuizPage';
import ChatPage from './ChatPage';
import ScanPage from './ScanPage';
import AIStudyPlanPage from './student/AIStudyPlanPage';
import ProfilePage from './ProfilePage';
import { StatisticsPage } from './StatisticsPage';
import { useAuth } from '../hooks/useAuth';
import { collection, query, where, getDocs } from './firebaseConfig';
import DigitalLibraryPage from './student/DigitalLibraryPage';
import FloatingShapes from './FloatingShapes';
import DailyQuizAnalysisPage from './student/DailyQuizAnalysisPage';
import TestHistoryPage from './student/TestHistoryPage';


// --- NAVIGATION ICONS --- //
const HomeIcon = ({ active }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth={active ? "0" : "2"} className={`w-6 h-6 transition-all duration-300 ${active ? 'scale-110' : ''}`}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
    </svg>
);

const StatsIcon = ({ active }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth={active ? "0" : "2"} className={`w-6 h-6 transition-all duration-300 ${active ? 'scale-110' : ''}`}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
    </svg>
);

const ProfileIcon = ({ active }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth={active ? "0" : "2"} className={`w-6 h-6 transition-all duration-300 ${active ? 'scale-110' : ''}`}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
);


// FIX: Add isLowPowerMode and setIsLowPowerMode to props
export const StudentDashboard = ({ userProfile, onLogout, progressMade, isLowPowerMode, setIsLowPowerMode }) => {
    const { db, user } = useAuth();
    const [view, setView] = useState('home');
    const [previousView, setPreviousView] = useState(null);
    const [quizConfig, setQuizConfig] = useState(null);
    const [chatContext, setChatContext] = useState(null);
    const [dailyQuiz, setDailyQuiz] = useState(null);
    const [isCheckingQuiz, setIsCheckingQuiz] = useState(true);
    const [dailyQuizCompleted, setDailyQuizCompleted] = useState(false);
    const [analysisDate, setAnalysisDate] = useState(null);
    const [studyPlanConfig, setStudyPlanConfig] = useState(null);


    // REAL-TIME FETCH: Get today's quiz and check completion status
    useEffect(() => {
        const fetchDailyQuiz = async () => {
            if (!db || !user || !userProfile.institutionId) {
                setIsCheckingQuiz(false);
                setDailyQuiz(null);
                setDailyQuizCompleted(false);
                return;
            }
            setIsCheckingQuiz(true);
            const todayStr = new Date().toDateString();
            
            try {
                // Fetch today's quizzes for the user's institution
                const q = query(
                    collection(db, "dailyQuizzes"), 
                    where("date", "==", todayStr),
                    where("institutionId", "==", userProfile.institutionId)
                );
                
                const querySnapshot = await getDocs(q);
                const validQuiz = !querySnapshot.empty ? querySnapshot.docs[0].data() : null;

                if (validQuiz) {
                    setDailyQuiz(validQuiz);
                    
                    const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
                    
                    const qResults = query(
                        collection(db, "examResults"),
                        where("studentId", "==", user.uid),
                        where("type", "==", "Daily Quiz")
                    );
                    
                    const snaps = await getDocs(qResults);
                    
                    const completedToday = snaps.docs.some(doc => {
                        const data = doc.data();
                        if (!data.timestamp) return false;
                        const resultDate = data.timestamp.toDate();
                        return resultDate >= startOfDay;
                    });
                    setDailyQuizCompleted(completedToday);

                } else {
                    setDailyQuiz(null);
                    setDailyQuizCompleted(false);
                }
            } catch (e) {
                console.error("Error fetching daily report:", e);
                setDailyQuiz(null);
            } finally {
                setIsCheckingQuiz(false);
            }
        };

        fetchDailyQuiz();
    }, [db, userProfile, user]);

    const handleLaunchTool = (toolName) => {
        if (toolName === 'quiz') setView('quiz-config');
        else if (toolName === 'chat') { setPreviousView('home'); setView('chat'); }
        else if (toolName === 'scan') setView('scan');
        else if (toolName === 'studyPlan') setView('study-plan');
        else if (toolName === 'stats') setView('stats');
        else if (toolName === 'profile') setView('profile');
        else if (toolName === 'library') setView('digital-library');
        else if (toolName === 'dailyQuiz') {
            // This action is from the HOMEPAGE banner to take the quiz
            if (dailyQuiz && !dailyQuizCompleted) {
                setQuizConfig({
                    testType: 'Daily Quiz',
                    subject: dailyQuiz.subject,
                    exam: userProfile.exam,
                    questions: dailyQuiz.questions,
                    durationMinutes: dailyQuiz.questions.length, // 1 min per question
                });
                setView('quiz-active');
            }
        }
    };
    
    const handleViewAnalysis = (date) => {
        setAnalysisDate(date);
        setView('daily-quiz-analysis');
    };

    const handleViewTestHistory = () => {
        setView('test-history');
    };

    const handleStartQuiz = (config) => {
        setQuizConfig(config);
        setView('quiz-active');
    };

    const handleQuizComplete = (results) => {
        if (results.type === 'Daily Quiz') {
            setDailyQuizCompleted(true);
        }
        setView('stats');
    };
    
    const handleExplainWithElie = (topic, summary) => {
        setChatContext({ topic, summary });
        setPreviousView('scan');
        setView('chat');
    };

    const handleChatBack = () => {
        setView(previousView || 'home');
        setChatContext(null);
    };

    const handleGenerateImprovementPlan = (topics) => {
        setStudyPlanConfig({
            type: 'backlog',
            topics: topics,
        });
        setView('study-plan');
    };
    
    // FIX: Add handler for toggling low power mode
    const onToggleLowPowerMode = () => {
        setIsLowPowerMode(prev => !prev);
    };

    const isFullScreenView = ['chat', 'scan', 'quiz-config', 'quiz-active', 'study-plan', 'digital-library', 'daily-quiz-analysis', 'test-history'].includes(view);

    const renderContent = () => {
        switch (view) {
            case 'home':
                return <StudentHomePage 
                            userProfile={userProfile} 
                            onLaunchTool={handleLaunchTool} 
                            dailyQuiz={dailyQuiz} 
                            isCheckingQuiz={isCheckingQuiz} 
                            dailyQuizCompleted={dailyQuizCompleted}
                        />;
            case 'quiz-config':
                return <QuizConfigPage userProfile={userProfile} onBack={() => setView('home')} onStartQuiz={handleStartQuiz} />;
            case 'quiz-active':
                return <QuizPage userProfile={userProfile} initialConfig={quizConfig} onBack={() => setView('home')} onQuizComplete={handleQuizComplete} />;
            case 'chat':
                // FIX: Pass isLowPowerMode to ChatPage
                return <ChatPage userProfile={userProfile} onBack={handleChatBack} chatContext={chatContext} onClearChatContext={() => setChatContext(null)} progressMade={progressMade} isLowPowerMode={isLowPowerMode} />;
            case 'scan':
                return <ScanPage userProfile={userProfile} onBack={() => setView('home')} onExplainWithElie={handleExplainWithElie} />;
            case 'study-plan':
                // FIX: Pass isLowPowerMode to AIStudyPlanPage
                return <AIStudyPlanPage userProfile={userProfile} onBack={() => { setView('home'); setStudyPlanConfig(null); }} onStartQuiz={handleStartQuiz} initialConfig={studyPlanConfig} progressMade={progressMade} isLowPowerMode={isLowPowerMode} />;
            case 'stats':
                return <StatisticsPage userProfile={userProfile} onViewAnalysis={handleViewAnalysis} onViewTestHistory={handleViewTestHistory} onGeneratePlanForTopics={handleGenerateImprovementPlan} />;
            case 'profile':
                // FIX: Pass isLowPowerMode and onToggleLowPowerMode to ProfilePage
                return <ProfilePage userProfile={userProfile} onLogout={onLogout} onNavigate={setView} isLowPowerMode={isLowPowerMode} onToggleLowPowerMode={onToggleLowPowerMode} />;
             case 'digital-library':
                return <DigitalLibraryPage onBack={() => setView('profile')} />;
             case 'daily-quiz-analysis':
                return <DailyQuizAnalysisPage onBack={() => setView('stats')} initialDate={analysisDate} />;
            case 'test-history':
                return <TestHistoryPage onBack={() => setView('stats')} />;
            default:
                return <StudentHomePage 
                            userProfile={userProfile} 
                            onLaunchTool={handleLaunchTool} 
                            dailyQuiz={dailyQuiz} 
                            isCheckingQuiz={isCheckingQuiz}
                            dailyQuizCompleted={dailyQuizCompleted} 
                        />;
        }
    };

    return (
        <div className="w-full h-[100dvh] overflow-hidden relative flex flex-col font-sans text-white bg-[#030712]">
            
            {/* Background */}
            <div className="absolute inset-0 z-0 pointer-events-none">
                <div className="absolute inset-0 bg-gradient-to-b from-[#0f172a] via-[#030712] to-black opacity-90" />
                <div className="absolute top-[-30%] left-[-20%] w-[800px] h-[800px] bg-indigo-900/10 rounded-full blur-[150px] animate-pulse-slow" />
                <div className="absolute bottom-[-30%] right-[-20%] w-[800px] h-[800px] bg-teal-900/10 rounded-full blur-[150px] animate-pulse-slow" />
                {/* FIX: Pass isLowPowerMode to FloatingShapes */}
                <FloatingShapes progressMade={progressMade} isLowPowerMode={isLowPowerMode} />
            </div>

            <main className="relative z-10 flex-1 w-full overflow-hidden">
                {isFullScreenView ? (
                    renderContent()
                ) : (
                    <div className="w-full h-full overflow-y-auto custom-scrollbar pb-32">
                        {renderContent()}
                    </div>
                )}
            </main>
            
            {!isFullScreenView && (
                <footer className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-center pb-6 pointer-events-none">
                    <div 
                        className="flex items-center justify-around px-8 h-16 pointer-events-auto transition-all duration-300"
                        style={{
                            width: '90%',
                            maxWidth: '360px',
                            background: 'rgba(15, 23, 42, 0.7)',
                            backdropFilter: 'blur(16px)',
                            borderRadius: '24px',
                            border: '1px solid rgba(255, 255, 255, 0.08)',
                            boxShadow: '0 20px 40px -10px rgba(0, 0, 0, 0.5)'
                        }}
                    >
                        <button 
                            onClick={() => setView('home')}
                            className={`flex flex-col items-center justify-center w-12 h-12 rounded-xl transition-all duration-300 ${view === 'home' ? 'text-white bg-white/10' : 'text-white/40 hover:text-white hover:bg-white/5'}`}
                        >
                            <HomeIcon active={view === 'home'} />
                        </button>
                        <button 
                            onClick={() => setView('stats')}
                            className={`flex flex-col items-center justify-center w-12 h-12 rounded-xl transition-all duration-300 ${view === 'stats' ? 'text-white bg-white/10' : 'text-white/40 hover:text-white hover:bg-white/5'}`}
                        >
                            <StatsIcon active={view === 'stats'} />
                        </button>
                        <button 
                            onClick={() => setView('profile')}
                            className={`flex flex-col items-center justify-center w-12 h-12 rounded-xl transition-all duration-300 ${view === 'profile' ? 'text-white bg-white/10' : 'text-white/40 hover:text-white hover:bg-white/5'}`}
                        >
                            <ProfileIcon active={view === 'profile'} />
                        </button>
                    </div>
                </footer>
            )}
        </div>
    );
};
