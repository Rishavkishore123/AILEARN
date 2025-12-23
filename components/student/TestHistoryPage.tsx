
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, where, getDocs, addDoc, serverTimestamp } from '../firebaseConfig';

// --- ICONS ---
const BackIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>;
const DownloadIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>;

// --- COMPONENT: TEST REVIEW MODAL ---
const TestReviewModal = ({ test, onClose }) => {
    // Dynamic score calculation for the modal header
    // Only deduct marks if it's a full mock test
    const isMock = test.type === 'Full Mock Test';
    const calculatedScore = test.questions.reduce((acc, q, i) => {
        const userAns = test.userAnswers[i];
        if (userAns === q.answer) return acc + 4;
        if (userAns && isMock) return acc - 1;
        return acc;
    }, 0);
    const totalMarks = test.questions.length * 4;

    return (
        <div className="fixed inset-0 z-[250] bg-[#050505] flex flex-col animate-fade-in">
            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-[#050505]/90 backdrop-blur">
                <div>
                    <h2 className="text-white font-bold text-lg">Test Review</h2>
                    <p className="text-white/50 text-xs">{test.subject} • Score: {calculatedScore} / {totalMarks}</p>
                </div>
                <button onClick={onClose} className="px-4 py-2 bg-white/10 rounded-full text-xs font-bold text-white uppercase tracking-widest hover:bg-white/20">Close</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-6 pb-32">
                {test.questions.map((q, i) => {
                    const userAns = test.userAnswers[i];
                    const correctAns = q.answer;
                    const isCorrect = userAns === correctAns;
                    const isSkipped = !userAns;

                    let borderColor = "border-white/10";
                    if (!isSkipped) borderColor = isCorrect ? "border-green-500/50" : "border-red-500/50";

                    const pointsText = isCorrect 
                        ? 'Correct (+4)' 
                        : isSkipped 
                            ? 'Skipped (0)' 
                            : (isMock ? 'Incorrect (-1)' : 'Incorrect (0)');

                    return (
                        <div key={i} className={`bg-[#0f111a] border ${borderColor} rounded-xl p-5`}>
                            <div className="flex justify-between mb-3">
                                <span className="text-teal-400 font-bold text-sm">Q{i+1}</span>
                                <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded ${isCorrect ? 'bg-green-500/10 text-green-400' : isSkipped ? 'bg-yellow-500/10 text-yellow-400' : 'bg-red-500/10 text-red-400'}`}>
                                    {pointsText}
                                </span>
                            </div>
                            <p className="text-white text-sm mb-4 leading-relaxed">{q.question}</p>
                            
                            <div className="space-y-2 mb-4">
                                {Object.entries(q.options).map(([k, v]) => (
                                    <div key={k} className={`p-2 rounded text-xs flex gap-2 ${k === correctAns ? 'bg-green-900/20 text-green-300 border border-green-500/20' : (k === userAns ? 'bg-red-900/20 text-red-300 border border-red-500/20' : 'bg-white/5 text-white/50')}`}>
                                        <span className="font-bold">{k}.</span> {v as string}
                                    </div>
                                ))}
                            </div>
                            
                            <div className="p-3 bg-blue-900/10 border border-blue-500/10 rounded-lg">
                                <p className="text-[10px] text-blue-300 font-bold uppercase mb-1">Explanation</p>
                                <p className="text-xs text-white/70">{q.explanation || "No explanation provided."}</p>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

const TestHistoryPage = ({ onBack }) => {
    const { user, db } = useAuth();
    const [history, setHistory] = useState([]);
    const [loadingHistory, setLoadingHistory] = useState(true);
    const [selectedTest, setSelectedTest] = useState(null);

    useEffect(() => {
        const fetchData = async () => {
            if (!user || !db) { setLoadingHistory(false); return; }
            setLoadingHistory(true);
            try {
                const q = query(collection(db, "examResults"), where("studentId", "==", user.uid));
                const querySnapshot = await getDocs(q);
                const fetchedResults = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                fetchedResults.sort((a: any, b: any) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0));
                setHistory(fetchedResults);
            } catch (error) { console.error("Error fetching exam results:", error); } 
            finally { setLoadingHistory(false); }
        };
        fetchData();
    }, [user, db]);

    const handleDownload = async (e, test) => {
        e.stopPropagation();
        if (!db || !user) return;
        try {
            await addDoc(collection(db, "savedTests"), {
                studentId: user.uid,
                testId: test.id,
                testData: test,
                savedAt: serverTimestamp()
            });
            alert("Test saved to your Digital Library (Profile).");
        } catch (err) {
            console.error(err);
            alert("Failed to save test.");
        }
    };

    // Helper to recalculate score on the fly to avoid data inconsistencies
    const getScoreDisplay = (test) => {
        let score = 0;
        const total = (test.questions?.length || 0) * 4;
        const isMock = test.type === 'Full Mock Test';
        
        if (test.questions && test.userAnswers) {
            test.questions.forEach((q, i) => {
                const ua = test.userAnswers[i];
                if (ua === q.answer) score += 4;
                else if (ua && isMock) score -= 1; // Only deduct for Full Mock Tests
            });
        } else {
            score = test.score || 0;
        }
        
        return { score: Math.round(score), total };
    };

    return (
        <div className="fixed inset-0 z-[200] bg-[#050505] flex flex-col animate-slide-in-up">
            <header className="p-4 border-b border-white/10 flex items-center gap-3 bg-[#050505]/90 backdrop-blur sticky top-0 z-10">
                 <button onClick={onBack} className="p-2 bg-white/5 rounded-full hover:bg-white/10"><BackIcon/></button>
                 <div>
                    <h1 className="text-lg font-bold text-white">Full Test History</h1>
                    <p className="text-xs text-white/50">Review all your past performance.</p>
                 </div>
            </header>
            <main className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-3 pb-20">
                {loadingHistory ? (
                    <div className="flex justify-center p-8"><div className="w-6 h-6 border-2 border-white/20 border-t-white rounded-full animate-spin" /></div>
                 ) : history.length === 0 ? (
                    <div className="text-center py-20 text-white/40">
                        <p className="font-semibold">No Tests Taken Yet</p>
                        <p className="text-sm">Your test history will appear here once you complete a quiz.</p>
                    </div>
                 ) : (
                    <div className="max-w-3xl mx-auto space-y-3">
                        {history.map((test, i) => {
                             const { score, total } = getScoreDisplay(test);
                             return (
                                 <div key={test.id || i} onClick={() => setSelectedTest(test)} className="bg-[#0f111a] border border-white/5 rounded-xl p-4 flex justify-between items-center relative overflow-hidden cursor-pointer hover:bg-[#161a25] transition-colors group">
                                    <div className={`absolute left-0 top-0 bottom-0 w-1 ${test.accuracy >= 75 ? 'bg-green-500' : 'bg-red-500'}`} />
                                    <div className="pl-2">
                                        <h3 className="text-sm font-bold text-white mb-1">{test.subject}</h3>
                                        <div className="flex gap-2 text-[10px] text-white/40">
                                            <span>{test.type}</span>
                                            <span>•</span>
                                            <span>{test.timestamp?.seconds ? new Date(test.timestamp.seconds * 1000).toLocaleDateString() : 'Recent'}</span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="text-right">
                                            <span className={`text-xl font-bold ${test.accuracy >= 75 ? 'text-green-400' : 'text-white/60'}`}>
                                                {score} / {total}
                                            </span>
                                            <p className="text-[9px] text-white/30 uppercase">Marks Scored</p>
                                        </div>
                                        <button 
                                            onClick={(e) => handleDownload(e, test)}
                                            className="p-2 bg-white/5 rounded-full hover:bg-white/10 text-white/40 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity"
                                            title="Save to Library"
                                        >
                                            <DownloadIcon />
                                        </button>
                                    </div>
                                </div>
                             );
                        })}
                    </div>
                 )}
            </main>
            {selectedTest && <TestReviewModal test={selectedTest} onClose={() => setSelectedTest(null)} />}
        </div>
    );
}

export default TestHistoryPage;
