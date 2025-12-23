import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, where, getDocs } from '../firebaseConfig';
import { SYLLABUS_DB } from '../data/syllabusData';

const RadarChart = ({ data }) => {
    const size = 300;
    const center = size / 2;
    const radius = size * 0.35;
    const labels = Object.keys(data);
    if (!labels.length) return null;
    
    const points = labels.map((label, i) => {
        const angle = (Math.PI * 2 * i) / labels.length - Math.PI / 2;
        const value = data[label] || 0;
        const x = center + Math.cos(angle) * radius * (value / 100);
        const y = center + Math.sin(angle) * radius * (value / 100);
        return `${x},${y}`;
    }).join(' ');

    return (
        <div className="relative flex justify-center items-center py-6">
            <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-auto max-w-[280px] filter drop-shadow-[0_0_20px_rgba(139,92,246,0.2)]">
                {[0.2, 0.4, 0.6, 0.8, 1].map(r => (
                    <polygon 
                        key={r}
                        points={labels.map((_, i) => {
                            const angle = (Math.PI * 2 * i) / labels.length - Math.PI / 2;
                            const x = center + Math.cos(angle) * radius * r;
                            const y = center + Math.sin(angle) * radius * r;
                            return `${x},${y}`;
                        }).join(' ')}
                        fill="none" 
                        stroke="rgba(255, 255, 255, 0.1)" 
                        strokeWidth="1" 
                    />
                ))}
                
                {/* Axis Lines */}
                {labels.map((_, i) => {
                    const angle = (Math.PI * 2 * i) / labels.length - Math.PI / 2;
                    const x = center + Math.cos(angle) * radius;
                    const y = center + Math.sin(angle) * radius;
                    return <line key={i} x1={center} y1={center} x2={x} y2={y} stroke="rgba(255, 255, 255, 0.1)" strokeWidth="1" />;
                })}

                <polygon points={points} fill="rgba(167, 139, 250, 0.5)" stroke="#A78BFA" strokeWidth="2" />
                
                {labels.map((label, i) => {
                     const angle = (Math.PI * 2 * i) / labels.length - Math.PI / 2;
                     const x = center + Math.cos(angle) * radius * 1.25;
                     const y = center + Math.sin(angle) * radius * 1.25;
                     return <text key={label} x={x} y={y} fill="#fff" fontSize="11" fontWeight="600" textAnchor="middle" dy="0.3em" className="opacity-90">{label}</text>;
                })}
            </svg>
        </div>
    );
};

const StudentPerformanceReportUI = ({ metrics }) => {
    const { bestSubject, needsFocus, avgAccuracy, testsTaken, recentTestHistory, subjectProficiency } = metrics;
    
    return (
        <div className="p-4 space-y-6">
            
            {/* 1. METRICS ROW */}
            <div className="grid grid-cols-2 gap-4">
                <div className="bg-[#0f111a] border border-white/10 rounded-2xl p-5 flex flex-col items-center text-center">
                    <p className="text-xs text-white/50 uppercase tracking-widest font-bold">Avg Accuracy</p>
                    <p className="text-4xl font-light text-white mt-2">{avgAccuracy}%</p>
                </div>
                <div className="bg-[#0f111a] border border-white/10 rounded-2xl p-5 flex flex-col items-center text-center">
                    <p className="text-xs text-white/50 uppercase tracking-widest font-bold">Tests Taken</p>
                    <p className="text-4xl font-light text-white mt-2">{testsTaken}</p>
                </div>
            </div>

            {/* 2. PROJECTION CHART */}
            <div className="bg-[#0f111a] border border-white/10 rounded-3xl p-6 relative">
                 <h3 className="text-center text-sm font-bold text-white/60 uppercase tracking-widest mb-2">Subject Proficiency</h3>
                 <RadarChart data={subjectProficiency} />
            </div>
            
            {/* 3. INSIGHTS */}
            <div className="grid grid-cols-2 gap-4">
                 <div className="bg-green-900/10 border border-green-500/20 rounded-2xl p-4">
                    <p className="text-xs text-green-400 font-bold uppercase tracking-wide mb-1">Strongest</p>
                    <p className="text-lg font-medium text-white">{bestSubject}</p>
                </div>
                 <div className="bg-red-900/10 border border-red-500/20 rounded-2xl p-4">
                    <p className="text-xs text-red-400 font-bold uppercase tracking-wide mb-1">Needs Focus</p>
                    <p className="text-lg font-medium text-white">{needsFocus}</p>
                </div>
            </div>

            {/* 4. HISTORY */}
            <div className="bg-[#0f111a] border border-white/10 rounded-2xl p-6">
                <h3 className="text-sm font-bold text-white/60 uppercase tracking-widest mb-4">Recent Test History</h3>
                <div className="space-y-3">
                    {recentTestHistory.length > 0 ? recentTestHistory.map((test, index) => (
                        <div key={index} className="flex justify-between items-center text-sm p-3 rounded-xl bg-white/5 border border-white/5">
                            <div>
                                <p className="font-medium text-white/90">{test.name}</p>
                                <p className="text-[10px] text-white/50">{test.date}</p>
                            </div>
                            <div className="text-right">
                                <p className={`font-bold text-lg ${test.score >= 70 ? 'text-teal-300' : 'text-white/70'}`}>{test.score}%</p>
                                <p className="text-[10px] text-white/50">{test.correct}/{test.total}</p>
                            </div>
                        </div>
                    )) : (
                         <p className="text-xs text-white/50 text-center py-4">No recent tests found.</p>
                    )}
                </div>
            </div>
        </div>
    );
};


const StudentReportModal = ({ student, onClose }) => {
    const { db } = useAuth();
    const [reportData, setReportData] = useState(null);
    const [loading, setLoading] = useState(true);

    const examType = student?.exam || 'NEET';
    const syllabus = SYLLABUS_DB[examType] || SYLLABUS_DB['NEET'];

    useEffect(() => {
        const fetchStudentData = async () => {
            if (!student || !db) { setLoading(false); return; }
            setLoading(true);
            try {
                // Fetch without order to avoid index error
                const q = query(collection(db, "examResults"), where("studentId", "==", student.uid));
                const querySnapshot = await getDocs(q);
                const results = querySnapshot.docs.map(doc => doc.data());
                
                // Sort client-side
                results.sort((a, b) => {
                    const timeA = a.timestamp?.seconds || 0;
                    const timeB = b.timestamp?.seconds || 0;
                    return timeB - timeA;
                });
                
                // Initialize with 0s
                const subjectProficiency = {};
                Object.keys(syllabus).forEach(s => subjectProficiency[s] = 0);

                if (results.length === 0) {
                    setReportData({ avgAccuracy: 0, testsTaken: 0, bestSubject: 'N/A', needsFocus: 'N/A', subjectProficiency, recentTestHistory: [] });
                    setLoading(false); return;
                }

                let totalCorrect = 0, totalAttempted = 0;
                const subjectStats = {};
                Object.keys(syllabus).forEach(s => subjectStats[s] = { correct: 0, total: 0 });

                results.forEach(r => {
                    r.questions?.forEach((q, idx) => {
                        const subjectSource = q.subject || r.subject || 'General';
                        
                        const VALID_SUBJECTS = Object.keys(syllabus);
                        const matchedSubject = VALID_SUBJECTS.find(s => subjectSource.toLowerCase().includes(s.toLowerCase()));
                
                        if (matchedSubject) { // Only process if it's a real subject
                            const userAnswer = r.userAnswers?.[idx];
                            if (userAnswer !== null && userAnswer !== undefined) {
                                if (!subjectStats[matchedSubject]) subjectStats[matchedSubject] = { correct: 0, total: 0 };
                                
                                subjectStats[matchedSubject].total++;
                                if (userAnswer === q.answer) subjectStats[matchedSubject].correct++;
                                
                                totalAttempted++;
                                if (userAnswer === q.answer) totalCorrect++;
                            }
                        }
                    });
                });

                const avgAccuracy = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0;
                let bestSubject = 'N/A', needsFocus = 'N/A', maxAcc = -1, minAcc = 101;

                Object.keys(subjectStats).forEach(subject => {
                    const stats = subjectStats[subject];
                    const accuracy = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
                    subjectProficiency[subject] = accuracy;
                    if (stats.total > 0) {
                      if (accuracy > maxAcc) { maxAcc = accuracy; bestSubject = subject; }
                      if (accuracy < minAcc) { minAcc = accuracy; needsFocus = subject; }
                    }
                });
                
                const recentTestHistory = results.slice(0, 3).map(r => ({
                    name: r.type, date: r.timestamp?.toDate ? r.timestamp.toDate().toLocaleDateString() : 'Recent',
                    score: Math.round(r.accuracy || 0), correct: Math.round(((r.accuracy || 0) / 100) * r.totalQuestions), total: r.totalQuestions
                }));

                setReportData({ avgAccuracy, testsTaken: results.length, bestSubject, needsFocus, subjectProficiency, recentTestHistory });

            } catch (error) { console.error("Failed to fetch student report data:", error); } 
            finally { setLoading(false); }
        };
        fetchStudentData();
    }, [student, db, syllabus]);

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 animate-fade-in p-4" onClick={onClose}>
            <div 
                className="bg-[#181820] border border-white/10 rounded-3xl w-full max-w-md max-h-[90vh] flex flex-col animate-zoom-in-expand shadow-2xl shadow-black/50"
                onClick={(e) => e.stopPropagation()}
            >
                {loading ? (
                    <div className="flex justify-center items-center h-full p-10"><div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin"/></div>
                ) : !reportData ? (
                     <div className="text-center p-8 text-white/50">Failed to load report.</div>
                ) : (
                    <>
                        <header className="flex-shrink-0 p-5 border-b border-white/10 flex justify-between items-center bg-[#181820] rounded-t-3xl">
                            <div>
                                <h2 className="text-xl font-bold text-white">{student.name}</h2>
                                <p className="text-xs text-white/50 mt-0.5">{student.exam || 'Student'} Report</p>
                            </div>
                            <button onClick={onClose} className="px-4 py-2 text-xs font-bold text-black bg-white rounded-full hover:bg-gray-200 transition-colors">Close</button>
                        </header>

                        <main className="flex-1 overflow-y-auto custom-scrollbar">
                            <StudentPerformanceReportUI metrics={reportData} />
                        </main>
                    </>
                )}
            </div>
        </div>
    );
};
export default StudentReportModal;