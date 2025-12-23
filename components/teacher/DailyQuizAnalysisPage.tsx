
import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, where, getDocs } from '../firebaseConfig';
import StudentReportModal from './StudentReportModal';

// --- ICONS ---
const BackIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>;
const AtRiskIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M8.257 3.099c.636-1.21 2.27-1.21 2.906 0l4.257 8.122c.636 1.21-.24 2.779-1.453 2.779H5.453c-1.213 0-2.09-1.568-1.453-2.779l4.257-8.122zM10 14a1 1 0 11-2 0 1 1 0 012 0zm-1-7a1 1 0 00-1 1v2a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>;


const getScoreDisplay = (test) => {
    let score = 0;
    const total = (test.questions?.length || 0) * 4;
    
    if (test.questions && test.userAnswers) {
        test.questions.forEach((q, i) => {
            const ua = test.userAnswers[i];
            if (ua === q.answer) score += 4;
            // No negative marking for daily quizzes, they are practice.
        });
    } else {
        score = test.score || 0;
    }
    return { score: Math.round(score), total };
};


const DailyQuizAnalysisPage = ({ onBack }) => {
    const { user, db } = useAuth();
    const [selectedDate, setSelectedDate] = useState(new Date().toLocaleDateString('en-CA'));
    const [results, setResults] = useState([]);
    const [quizTitle, setQuizTitle] = useState('');
    const [loading, setLoading] = useState(true);
    const [selectedStudent, setSelectedStudent] = useState(null);

    useEffect(() => {
        const fetchDailyData = async () => {
            if (!user || !db) return;
            setLoading(true);
            setResults([]);
            setQuizTitle('');

            try {
                const [y, m, d] = selectedDate.split('-').map(Number);
                const startOfDay = new Date(y, m - 1, d, 0, 0, 0, 0);
                const endOfDay = new Date(y, m - 1, d, 23, 59, 59, 999);

                const batchesQ = query(collection(db, "batches"), where("teacherId", "==", user.uid));
                const batchesSnap = await getDocs(batchesQ);
                const myBatchIds = batchesSnap.docs.map(doc => doc.id);

                if (myBatchIds.length === 0) {
                    setLoading(false);
                    return;
                }

                let allResults = [];
                for (let i = 0; i < myBatchIds.length; i += 30) {
                    const batchChunk = myBatchIds.slice(i, i + 30);
                    if (batchChunk.length > 0) {
                        const resultsQuery = query(
                            collection(db, "examResults"),
                            where("type", "==", "Daily Quiz"),
                            where("batchId", "in", batchChunk)
                        );
                        const resultsSnapshot = await getDocs(resultsQuery);
                        allResults.push(...resultsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
                    }
                }
                
                const dateFilteredResults = allResults.filter(result => {
                    if (!result.timestamp?.toDate) return false;
                    const timestamp = result.timestamp.toDate();
                    return timestamp >= startOfDay && timestamp <= endOfDay;
                });
                
                dateFilteredResults.sort((a, b) => {
                    const scoreA = getScoreDisplay(a).score;
                    const scoreB = getScoreDisplay(b).score;
                    return scoreB - scoreA;
                });
                setResults(dateFilteredResults);

                if (dateFilteredResults.length > 0) {
                    setQuizTitle(dateFilteredResults[0].subject);
                }
            } catch (e) { console.error("Error fetching daily analysis:", e); }
            finally { setLoading(false); }
        };
        fetchDailyData();
    }, [user, db, selectedDate]);

    const { analysis, studentsAtRisk } = useMemo(() => {
        if (results.length === 0) return { analysis: null, studentsAtRisk: [] };
        
        const totalAccuracy = results.reduce((acc, r) => acc + (r.accuracy || 0), 0);
        const avgScore = Math.round(totalAccuracy / results.length);
        const topScore = Math.round(Math.max(...results.map(r => r.accuracy || 0)));

        const topicMap = {};
        results.forEach(r => {
            r.questions?.forEach((q, idx) => {
                const topic = q.topic;
                if (!topic || topic.toLowerCase() === 'general' || topic.toLowerCase() === 'general topic') return;
                
                if (!topicMap[topic]) topicMap[topic] = { correct: 0, total: 0 };
                topicMap[topic].total++;
                if (r.userAnswers?.[idx] === q.answer) topicMap[topic].correct++;
            });
        });
        
        const topicUnderstanding = Object.keys(topicMap).map(t => ({
            topic: t,
            score: topicMap[t].total > 0 ? Math.round(topicMap[t].correct / topicMap[t].total * 100) : 0
        })).sort((a, b) => a.score - b.score);

        const riskList = results
            .filter(r => (r.accuracy || 0) < 50)
            .sort((a, b) => (a.accuracy || 0) - (b.accuracy || 0));

        return {
            analysis: { participation: results.length, avgScore, topScore, topicUnderstanding },
            studentsAtRisk: riskList
        };
    }, [results]);


    return (
        <div className="w-full h-full flex flex-col bg-[#050816] text-white overflow-hidden">
            {selectedStudent && <StudentReportModal student={selectedStudent} onClose={() => setSelectedStudent(null)} />}

            <header className="p-4 border-b border-white/10 bg-[#0a0c14] flex justify-between items-center flex-shrink-0">
                <div className="flex items-center gap-3">
                    <button onClick={onBack} className="p-2 bg-white/5 rounded-full hover:bg-white/10"><BackIcon/></button>
                    <div>
                        <h1 className="text-lg font-bold text-white">Daily Quiz Analysis</h1>
                        <p className="text-xs text-white/50">{quizTitle || 'Select a date'}</p>
                    </div>
                </div>
                <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:border-violet-500 outline-none"
                />
            </header>

            <main className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar">
                {loading ? (
                    <div className="flex justify-center mt-20"><div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" /></div>
                ) : !analysis ? (
                    <div className="text-center mt-20 text-white/50 bg-white/5 border border-dashed border-white/10 p-10 rounded-2xl">
                        <p className="font-bold text-lg">No Data Available</p>
                        <p className="text-sm mt-1">No students took the daily quiz on this date.</p>
                    </div>
                ) : (
                    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                            <div className="bg-white/5 border border-white/10 rounded-xl p-4"><p className="text-3xl font-bold text-teal-300">{analysis.participation}</p><p className="text-xs text-white/60">Participation</p></div>
                            <div className="bg-white/5 border border-white/10 rounded-xl p-4"><p className="text-3xl font-bold">{analysis.avgScore}%</p><p className="text-xs text-white/60">Average Score</p></div>
                            <div className="bg-white/5 border border-white/10 rounded-xl p-4"><p className="text-3xl font-bold text-green-400">{analysis.topScore}%</p><p className="text-xs text-white/60">Top Score</p></div>
                        </div>

                        <div className="bg-[#0f111a] border border-white/10 rounded-2xl p-6">
                            <h3 className="font-semibold text-white/80 mb-4">Topic-wise Understanding</h3>
                            {analysis.topicUnderstanding.length > 0 ? (
                                <div className="space-y-3">
                                    {analysis.topicUnderstanding.map(topic => (
                                        <div key={topic.topic}>
                                            <div className="flex justify-between text-xs text-white/80 mb-1"><span>{topic.topic}</span><span>{topic.score}%</span></div>
                                            <div className="w-full bg-black/30 rounded-full h-2"><div className={`h-2 rounded-full ${topic.score >= 70 ? 'bg-green-500' : topic.score >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`} style={{ width: `${topic.score}%`}}></div></div>
                                        </div>
                                    ))}
                                </div>
                            ) : <p className="text-sm text-center text-white/40 py-4">No specific topics were found in today's quiz data.</p>}
                        </div>

                        {studentsAtRisk.length > 0 && (
                            <div className="bg-red-900/10 border border-red-500/20 rounded-2xl p-6">
                                <h3 className="font-bold text-red-300 mb-3 flex items-center gap-2 text-sm uppercase tracking-wider"><AtRiskIcon /> Students At Risk (&lt;50%)</h3>
                                <div className="space-y-2">
                                {studentsAtRisk.map(res => (
                                    <button key={res.id} onClick={() => setSelectedStudent({uid: res.studentId, name: res.studentName, exam: res.exam})} className="w-full flex justify-between items-center p-3 hover:bg-white/5 rounded-lg text-left">
                                        <span className="text-sm font-medium text-white">{res.studentName}</span>
                                        <span className="font-bold text-sm text-red-400">{Math.round(res.accuracy)}%</span>
                                    </button>
                                ))}
                                </div>
                            </div>
                        )}

                        <div className="bg-[#0f111a] border border-white/10 rounded-2xl p-6">
                             <h3 className="font-semibold text-white/80 mb-4">Student Leaderboard</h3>
                             <div className="space-y-2">
                                {results.map((res, i) => {
                                    const { score, total } = getScoreDisplay(res);
                                    return (
                                        <button key={res.id} onClick={() => setSelectedStudent({uid: res.studentId, name: res.studentName, exam: res.exam})} className="w-full flex justify-between items-center p-3 rounded-lg hover:bg-white/5 transition-colors text-left">
                                            <div className="flex items-center gap-3">
                                                <span className="font-mono text-xs text-white/40 w-6">#{i+1}</span>
                                                <span className="text-sm font-medium text-white">{res.studentName}</span>
                                            </div>
                                            <span className="font-bold text-sm text-teal-300">{score}/{total}</span>
                                        </button>
                                    );
                                })}
                             </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default DailyQuizAnalysisPage;
