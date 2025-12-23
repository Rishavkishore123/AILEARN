import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, where, getDocs, addDoc, serverTimestamp } from '../firebaseConfig';
import { GoogleGenAI } from "@google/genai";

// --- ICONS ---
const BackIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>;
const SparklesIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 9a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM9 2a1 1 0 011 1v1h1a1 1 0 110 2h-1v1a1 1 0 11-2 0V6H6a1 1 0 010-2h1V3a1 1 0 011-1zm5 4a1 1 0 011 1v1h1a1 1 0 110 2h-1v1a1 1 0 11-2 0V9h-1a1 1 0 110-2h1V6a1 1 0 011-1z" clipRule="evenodd" /></svg>;
const DownloadIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" /></svg>;
const EyeIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M10 12a2 2 0 100-4 2 2 0 000 4z" /><path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" /></svg>;

// --- COMPONENT: TEST REVIEW MODAL ---
const TestReviewModal = ({ test, onClose }) => (
    <div className="fixed inset-0 z-[250] bg-[#050505] flex flex-col animate-fade-in">
        <div className="p-4 border-b border-white/10 flex justify-between items-center bg-[#050505]/90 backdrop-blur">
            <div>
                <h2 className="text-white font-bold text-lg">Test Review</h2>
                <p className="text-white/50 text-xs">{test.subject} • Score: {Math.round(test.accuracy)}%</p>
            </div>
            <button onClick={onClose} className="px-4 py-2 bg-white/10 rounded-full text-xs font-bold text-white uppercase tracking-widest hover:bg-white/20">Close</button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-6 pb-32">
            {test.questions.map((q, i) => {
                const userAns = test.userAnswers[i];
                const correctAns = q.answer;
                const isCorrect = userAns === correctAns;
                return (
                    <div key={i} className={`bg-[#0f111a] border rounded-xl p-5 ${isCorrect ? 'border-green-500/30' : 'border-red-500/30'}`}>
                        <p className="text-white text-sm mb-4"><span className="text-teal-400 font-bold mr-2">{`Q${i+1}`}</span>{q.question}</p>
                        <div className="space-y-2 mb-4">
                            {Object.entries(q.options).map(([k, v]) => (
                                <div key={k} className={`p-2 rounded text-xs flex gap-2 ${k === correctAns ? 'bg-green-900/20 text-green-300' : (k === userAns ? 'bg-red-900/20 text-red-300' : 'bg-white/5 text-white/50')}`}>
                                    <span className="font-bold">{k}.</span> {String(v)}
                                </div>
                            ))}
                        </div>
                        <p className="text-xs text-white/70 bg-black/20 p-2 rounded">{q.explanation}</p>
                    </div>
                );
            })}
        </div>
    </div>
);

const DailyQuizAnalysisPage = ({ onBack, initialDate }) => {
    const { user, db } = useAuth();
    const [selectedDate, setSelectedDate] = useState(initialDate || new Date().toISOString().split('T')[0]);
    const [report, setReport] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [showReview, setShowReview] = useState(false);
    const [aiSuggestions, setAiSuggestions] = useState('');
    const [loadingSuggestions, setLoadingSuggestions] = useState(false);

    const fetchReportForDate = async (dateStr) => {
        if (!user || !db) return;
        setIsLoading(true);
        setReport(null);
        setAiSuggestions(''); // Clear previous suggestions
        setSelectedDate(dateStr);

        const startOfDay = new Date(dateStr);
        startOfDay.setUTCHours(0, 0, 0, 0);
        const endOfDay = new Date(dateStr);
        endOfDay.setUTCHours(23, 59, 59, 999);

        try {
            const q = query(
                collection(db, "examResults"),
                where("studentId", "==", user.uid),
                where("type", "==", "Daily Quiz")
            );
            const querySnapshot = await getDocs(q);

            const reportDoc = querySnapshot.docs.find(doc => {
                const data = doc.data();
                if (!data.timestamp) return false;
                const timestamp = data.timestamp.toDate();
                return timestamp >= startOfDay && timestamp <= endOfDay;
            });
            
            if (reportDoc) {
                setReport({ id: reportDoc.id, ...reportDoc.data() });
            }
        } catch (error) {
            console.error("Error fetching daily report:", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchReportForDate(selectedDate);
    }, [user, db, selectedDate]);

    const { strengths, weaknesses } = useMemo(() => {
        if (!report?.questions) return { strengths: [], weaknesses: [] };

        const topics = {};
        report.questions.forEach((q, idx) => {
            const topic = q.topic || 'General';
            if (!topics[topic]) topics[topic] = { correct: 0, total: 0 };
            
            const userAnswer = report.userAnswers?.[idx];
            if (userAnswer !== null && userAnswer !== undefined) {
                topics[topic].total++;
                if (userAnswer === q.answer) topics[topic].correct++;
            }
        });

        const sList = [], wList = [];
        for (const topicName in topics) {
            const data = topics[topicName];
            if (data.total === 0) continue;
            const accuracy = Math.round((data.correct / data.total) * 100);
            const entry = { topic: topicName, stats: `${data.correct}/${data.total}` };
            if (accuracy >= 70) sList.push(entry); else wList.push(entry);
        }
        return { strengths: sList, weaknesses: wList };
    }, [report]);
    
    const getAiSuggestions = async () => {
        if (!weaknesses.length) {
            setAiSuggestions("No weak areas detected. Great job!");
            return;
        }
        setLoadingSuggestions(true);
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            const weakTopicsStr = weaknesses.map(t => t.topic).join(', ');
            const prompt = `I struggled with these topics in my daily quiz: ${weakTopicsStr}. Give me a short, actionable 3-step plan to fix these weaknesses.`;
            const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
            setAiSuggestions(response.text);
        } catch (error) { setAiSuggestions("Could not generate AI advice. Please try again."); } 
        finally { setLoadingSuggestions(false); }
    };
    
    const handleDownload = async () => {
        if (!db || !user || !report) return;
        try {
            // FIX: Standardized on `studentId` for data consistency across collections.
            await addDoc(collection(db, "savedTests"), {
                studentId: user.uid,
                testId: report.id,
                testData: report,
                savedAt: serverTimestamp()
            });
            alert("Test saved to your Digital Library (Profile).");
        } catch (err) {
            alert("Failed to save test.");
        }
    };

    return (
        <div className="fixed inset-0 z-[150] flex flex-col bg-[#050505] text-white font-sans animate-fade-in">
            {showReview && report && <TestReviewModal test={report} onClose={() => setShowReview(false)} />}

            <header className="p-4 border-b border-white/10 bg-[#050505]/90 backdrop-blur sticky top-0 z-30 flex items-center gap-4">
                <button onClick={onBack} className="p-2 bg-white/5 rounded-full hover:bg-white/10"><BackIcon /></button>
                <h1 className="text-lg font-medium tracking-wide">Daily Quiz Analysis</h1>
            </header>

            <main className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar pb-32">
                <div className="max-w-3xl mx-auto">
                    <div className="mb-6">
                        <label className="text-xs font-bold text-white/50 uppercase tracking-widest">Select Date</label>
                        <input 
                            type="date"
                            value={selectedDate}
                            onChange={(e) => fetchReportForDate(e.target.value)}
                            className="w-full mt-2 bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-violet-500 outline-none"
                        />
                    </div>

                    {isLoading ? (
                        <div className="flex justify-center mt-20"><div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" /></div>
                    ) : !report ? (
                        <div className="text-center mt-20 text-white/50 bg-white/5 border border-white/10 p-8 rounded-2xl">
                            <p className="font-bold">No Daily Quiz Data</p>
                            <p className="text-xs mt-1">No test was found for the selected date.</p>
                        </div>
                    ) : (
                        <div className="space-y-6 animate-fade-in">
                            <div className="text-center p-6 bg-gradient-to-br from-violet-900/30 to-transparent border border-violet-500/20 rounded-2xl">
                                <p className="text-5xl font-thin tracking-tighter">{`${Math.round(report.accuracy)}%`}</p>
                                <p className="text-sm text-violet-300 font-bold uppercase tracking-widest mt-1">Overall Score</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="bg-green-900/20 border border-green-500/30 rounded-2xl p-6">
                                    <h3 className="text-lg font-bold text-green-300 mb-4">Strengths</h3>
                                    {strengths.length > 0 ? strengths.map(s => <p key={s.topic} className="text-sm p-2 bg-black/20 rounded-lg mb-2">{s.topic} ({s.stats})</p>) : <p className="text-sm text-white/50">None identified.</p>}
                                </div>
                                <div className="bg-red-900/20 border border-red-500/30 rounded-2xl p-6">
                                    <h3 className="text-lg font-bold text-red-300 mb-4">Weaknesses</h3>
                                    {weaknesses.length > 0 ? weaknesses.map(w => <p key={w.topic} className="text-sm p-2 bg-black/20 rounded-lg mb-2">{w.topic} ({w.stats})</p>) : <p className="text-sm text-white/50">None identified.</p>}
                                </div>
                            </div>

                            <div className="bg-cyan-900/20 border border-cyan-500/30 rounded-2xl p-6">
                                <h3 className="text-lg font-bold text-cyan-300 mb-4">AI Suggestions</h3>
                                <button onClick={getAiSuggestions} disabled={loadingSuggestions} className="w-full flex items-center justify-center py-3 bg-cyan-600 rounded-lg text-sm font-bold hover:bg-cyan-500 disabled:bg-gray-600">
                                    {loadingSuggestions ? <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin"/> : <SparklesIcon />}
                                    <span className="ml-2">{loadingSuggestions ? 'Generating...' : 'Generate Improvement Plan'}</span>
                                </button>
                                {aiSuggestions && <p className="text-sm text-white/80 mt-4 whitespace-pre-wrap bg-black/20 p-3 rounded">{aiSuggestions}</p>}
                            </div>

                            <div className="flex gap-4">
                                <button onClick={() => setShowReview(true)} className="flex-1 flex items-center justify-center gap-2 py-3 bg-white/5 border border-white/10 rounded-lg text-sm font-semibold hover:bg-white/10"><EyeIcon /> Review Test</button>
                                <button onClick={handleDownload} className="flex-1 flex items-center justify-center gap-2 py-3 bg-white/5 border border-white/10 rounded-lg text-sm font-semibold hover:bg-white/10"><DownloadIcon /> Save to Library</button>
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default DailyQuizAnalysisPage;
