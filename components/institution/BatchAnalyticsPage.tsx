
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, where, getDocs } from '../firebaseConfig';

// Standard component prop typing - Safer for Babel Standalone
const TopicMasteryItem: React.FC<{ topic: string; score: number; color: string }> = ({ topic, score, color }) => (
    <div>
        <div className="flex justify-between items-center text-sm mb-1">
            <span className="text-white/80">{topic}</span>
            <span className="font-semibold">{score}%</span>
        </div>
        <div className="w-full h-2 bg-black/30 rounded-full"><div className={`h-2 rounded-full`} style={{width: `${score}%`, backgroundColor: color}}></div></div>
    </div>
);

const BatchAnalyticsPage = ({ batch, onBack }) => {
    const { db } = useAuth();
    const [batchData, setBatchData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAnalytics = async () => {
            if (!db || !batch) return;
            setLoading(true);
            try {
                // 1. Get Students in Batch
                const studentsQ = query(collection(db, "users"), where("batchId", "==", batch.id));
                const studentsSnap = await getDocs(studentsQ);
                const students = studentsSnap.docs.map(doc => ({ id: doc.id, name: doc.data().name }));
                const studentIds = students.map(s => s.id);

                if (studentIds.length === 0) {
                    setBatchData({
                        avgAccuracy: 0,
                        totalStudents: 0,
                        assignedTeachers: 1, // Assumed the creator
                        topicMastery: [],
                        studentLeaderboard: []
                    });
                    setLoading(false);
                    return;
                }

                // 2. Get Exam Results for these students
                // Optimization: In real apps, query by batchId if available in examResults.
                // Currently, fetch all results for student list (limited by 'in' clause max 10)
                // For scalability, we iterate or rely on a new 'batchId' field in examResults.
                // Assuming we updated QuizPage to add batchId? No, we added institutionId.
                // Fallback: Query all results for students.
                
                let allResults = [];
                // Chunking for Firestore 'in' limit of 10
                const chunks = [];
                for (let i = 0; i < studentIds.length; i += 10) {
                    chunks.push(studentIds.slice(i, i + 10));
                }

                for (const chunk of chunks) {
                    const q = query(collection(db, "examResults"), where("studentId", "in", chunk));
                    const snap = await getDocs(q);
                    allResults = [...allResults, ...snap.docs.map(d => d.data())];
                }

                // 3. Process Data
                const totalAccuracy = allResults.reduce((acc, r) => acc + (r.accuracy || 0), 0);
                const avgAccuracy = allResults.length > 0 ? Math.round(totalAccuracy / allResults.length) : 0;

                // Topic Mastery
                const topicStats = {};
                allResults.forEach(r => {
                    r.questions?.forEach((q, idx) => {
                        const topic = q.topic || 'General';
                        if (!topicStats[topic]) topicStats[topic] = { correct: 0, total: 0 };
                        topicStats[topic].total++;
                        if (r.userAnswers?.[idx] === q.answer) topicStats[topic].correct++;
                    });
                });

                const topicMastery = Object.keys(topicStats).map(topic => {
                    const s = topicStats[topic];
                    const score = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
                    return { 
                        topic, 
                        score, 
                        color: score >= 80 ? '#34D399' : score >= 60 ? '#FBBF24' : '#F87171' 
                    };
                }).sort((a,b) => b.score - a.score).slice(0, 6);

                // Leaderboard
                const studentScores = {};
                allResults.forEach(r => {
                    if (!studentScores[r.studentId]) studentScores[r.studentId] = { total: 0, count: 0, name: r.studentName };
                    studentScores[r.studentId].total += r.accuracy || 0;
                    studentScores[r.studentId].count++;
                });

                const leaderboard = Object.values(studentScores).map((s: any) => ({
                    name: s.name,
                    score: s.count > 0 ? s.total / s.count : 0
                })).sort((a, b) => b.score - a.score).slice(0, 5);

                setBatchData({
                    avgAccuracy,
                    totalStudents: students.length,
                    assignedTeachers: 1,
                    topicMastery,
                    studentLeaderboard: leaderboard
                });

            } catch (e) {
                console.error("Batch analytics error", e);
            } finally {
                setLoading(false);
            }
        };
        fetchAnalytics();
    }, [db, batch]);

    return (
        <div className="p-4 md:p-6 w-full max-w-4xl mx-auto animate-content-fade-in">
             <header className="mb-8">
                <button onClick={onBack} className="text-sm text-white/70 hover:text-white mb-2">&larr; Back to Building</button>
                <h1 className="text-3xl md:text-4xl font-thin text-white/90">Batch Analytics: {batch.course} - {batch.className}</h1>
            </header>

            {loading ? (
                <div className="flex justify-center p-20"><div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin"/></div>
            ) : !batchData ? (
                <div className="text-center text-white/50">Data unavailable.</div>
            ) : (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                        <div className="bg-[#0d1025]/80 p-4 rounded-lg border-l-4 border-cyan-400">
                            <p className="text-4xl font-bold">{batchData.avgAccuracy}%</p>
                            <p className="text-xs text-white/60">Average Accuracy</p>
                        </div>
                         <div className="bg-[#0d1025]/80 p-4 rounded-lg border-l-4 border-violet-400">
                            <p className="text-4xl font-bold">{batchData.totalStudents}</p>
                            <p className="text-xs text-white/60">Total Students</p>
                        </div>
                         <div className="bg-[#0d1025]/80 p-4 rounded-lg border-l-4 border-pink-400">
                            <p className="text-4xl font-bold">{batchData.assignedTeachers}</p>
                            <p className="text-xs text-white/60">Assigned Teachers</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-[#0d1025]/80 border border-white/10 rounded-2xl p-4">
                            <h3 className="font-semibold text-lg text-white/80 mb-4">Topic Mastery</h3>
                            <div className="space-y-4">
                                {batchData.topicMastery.length > 0 ? (
                                    batchData.topicMastery.map(item => <TopicMasteryItem key={item.topic} topic={item.topic} score={item.score} color={item.color} />)
                                ) : <p className="text-white/40 text-sm text-center">No data yet.</p>}
                            </div>
                        </div>
                         <div className="bg-[#0d1025]/80 border border-white/10 rounded-2xl p-4">
                            <h3 className="font-semibold text-lg text-white/80 mb-4">Student Leaderboard</h3>
                            <div className="space-y-2">
                                 {batchData.studentLeaderboard.length > 0 ? (
                                     batchData.studentLeaderboard.map(student => (
                                        <div key={student.name} className="flex justify-between items-center text-sm p-2 rounded hover:bg-white/5">
                                            <p className="font-medium text-white/90">{student.name}</p>
                                            <p className="font-semibold text-teal-300">{student.score.toFixed(1)}%</p>
                                        </div>
                                    ))
                                 ) : <p className="text-white/40 text-sm text-center">No students ranked yet.</p>}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default BatchAnalyticsPage;
