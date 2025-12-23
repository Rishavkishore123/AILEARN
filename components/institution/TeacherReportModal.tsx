
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, where, getDocs } from '../firebaseConfig';
import { GoogleGenAI, Type } from "@google/genai";
import { extractJson } from '../../utils/json';

const Loader = () => <div className="flex justify-center items-center h-40"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div></div>;

const RadarChart = ({ data }) => {
    const size = 200;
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
        <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-auto filter drop-shadow-[0_0_10px_rgba(139,92,246,0.2)]">
            {[0.2, 0.4, 0.6, 0.8, 1].map(r => ( 
                <polygon 
                    key={r} 
                    points={labels.map((_, i) => { 
                        const a = (Math.PI * 2 * i) / labels.length - Math.PI/2; 
                        return `${center + Math.cos(a) * radius * r},${center + Math.sin(a) * radius * r}`; 
                    }).join(' ')} 
                    fill="none" 
                    stroke="rgba(255, 255, 255, 0.1)" 
                    strokeWidth="0.5"
                />
            ))}
            
            {labels.map((_, i) => {
                const angle = (Math.PI * 2 * i) / labels.length - Math.PI / 2;
                const x = center + Math.cos(angle) * radius;
                const y = center + Math.sin(angle) * radius;
                return <line key={i} x1={center} y1={center} x2={x} y2={y} stroke="rgba(255, 255, 255, 0.1)" strokeWidth="0.5" />;
            })}

            <polygon points={points} fill="rgba(167, 139, 250, 0.5)" stroke="#A78BFA" strokeWidth="1.5" />
            
            {labels.map((label, i) => {
                 const angle = (Math.PI * 2 * i) / labels.length - Math.PI / 2;
                 const x = center + Math.cos(angle) * radius * 1.3;
                 const y = center + Math.sin(angle) * radius * 1.3;
                 return <text key={label} x={x} y={y} fill="#fff" fontSize="8" fontWeight="600" textAnchor="middle" dy="0.3em">{label}</text>
            })}
        </svg>
    );
};

const TeacherReportModal = ({ teacher, onClose }) => {
    const { db } = useAuth();
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [aiSummary, setAiSummary] = useState('');

    useEffect(() => {
        const fetchRealStats = async () => {
            if (!db || !teacher) return;
            setLoading(true);
            try {
                const batchQ = query(collection(db, "batches"), where("teacherId", "==", teacher.id));
                const batchSnap = await getDocs(batchQ);
                const batchNames = batchSnap.docs.map(d => d.data().className);

                const resultsQ = query(collection(db, "examResults"), where("teacherId", "==", teacher.id));
                const resultsSnap = await getDocs(resultsQ);
                const results = resultsSnap.docs.map(d => d.data());

                const totalTests = results.length;
                let totalScore = 0;
                
                const subjectPerformance = {}; 

                results.forEach(r => {
                    totalScore += (r.accuracy || 0);
                    r.questions?.forEach((q, idx) => {
                        const sub = q.subject || 'General';
                        if (!subjectPerformance[sub]) subjectPerformance[sub] = { total: 0, count: 0 };
                        const userAnswer = r.userAnswers?.[idx];
                        if(userAnswer !== null && userAnswer !== undefined) {
                            subjectPerformance[sub].count++;
                            if (userAnswer === q.answer) subjectPerformance[sub].total++;
                        }
                    });
                });
                
                const subjectProficiency = {};
                // Ensure subjects from profile are initialized
                if (teacher.subjects) {
                    teacher.subjects.forEach(s => subjectProficiency[s] = 0);
                }

                Object.keys(subjectPerformance).forEach(sub => {
                    const data = subjectPerformance[sub];
                    subjectProficiency[sub] = data.count > 0 ? Math.round((data.total/data.count) * 100) : 0;
                });
                
                const avgRating = totalTests > 0 ? Math.round(totalScore / totalTests) : 0;
                let lift = 0;
                if (totalTests > 5) {
                    // Simple sort for basic lift calc
                    results.sort((a,b) => (a.timestamp?.seconds || 0) - (b.timestamp?.seconds || 0));
                    const recentTests = results.slice(-5);
                    const recentAvg = recentTests.reduce((acc, r) => acc + (r.accuracy || 0), 0) / 5;
                    lift = Math.round(recentAvg - avgRating);
                }

                const statsData = { batches: batchNames, totalTests, avgRating, lift, subjects: teacher.subjects || [], subjectProficiency };
                setStats(statsData);

                if (totalTests > 0) {
                    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
                    const prompt = `Analyze this teacher's performance: Name: ${teacher.name}, Batches: ${batchNames.join(', ')}, Total Tests: ${totalTests}, Avg Student Score: ${avgRating}%, Lift: ${lift}%. Generate a 2-sentence executive summary.`;
                    const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
                    setAiSummary(response.text);
                } else {
                    setAiSummary("Insufficient data for analysis.");
                }

            } catch (e) { console.error("Teacher report error:", e); setAiSummary("Error loading analysis."); } 
            finally { setLoading(false); }
        };
        fetchRealStats();
    }, [db, teacher]);

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[200] animate-fade-in p-4">
            <div className="bg-[#0d1025] border border-white/10 rounded-3xl w-full max-w-lg flex flex-col animate-zoom-in-expand shadow-2xl">
                <header className="flex justify-between items-center p-6 border-b border-white/10">
                    <div>
                        <h2 className="text-xl font-bold text-white/90">{teacher.name}</h2>
                        <p className="text-xs text-white/50 mt-1 uppercase tracking-widest">Faculty Report</p>
                    </div>
                    <button onClick={onClose} className="px-4 py-2 bg-white text-black font-bold text-xs rounded-full hover:bg-gray-200 transition-colors">Close</button>
                </header>
                
                <main className="p-6 space-y-6 overflow-y-auto custom-scrollbar max-h-[70vh]">
                    {loading ? <Loader /> : (
                        <>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-black/20 p-4 rounded-2xl text-center border border-white/5">
                                    <p className={`text-3xl font-bold ${stats.avgRating >= 80 ? 'text-green-400' : 'text-white'}`}>{stats.avgRating}%</p>
                                    <p className="text-[10px] text-white/40 uppercase tracking-widest mt-1">Class Avg</p>
                                </div>
                                <div className="bg-black/20 p-4 rounded-2xl text-center border border-white/5">
                                    <p className={`text-3xl font-bold ${stats.lift >= 0 ? 'text-teal-400' : 'text-red-400'}`}>{stats.lift > 0 ? '+' : ''}{stats.lift}%</p>
                                    <p className="text-[10px] text-white/40 uppercase tracking-widest mt-1">Recent Lift</p>
                                </div>
                            </div>

                            <div className="bg-black/20 p-4 rounded-3xl border border-white/5 relative">
                                <h3 className="text-center text-xs font-bold text-white/40 uppercase tracking-widest mb-2">Subject Mastery Projection</h3>
                                <div className="p-2">
                                    <RadarChart data={stats.subjectProficiency} />
                                </div>
                            </div>

                            <div>
                                <h3 className="text-xs font-bold text-white/40 uppercase tracking-widest mb-3">Batches Managed</h3>
                                <div className="flex flex-wrap gap-2">
                                    {stats.batches.length > 0 ? stats.batches.map((b, i) => (
                                        <span key={i} className="px-3 py-1.5 bg-white/5 text-white/80 rounded-lg text-xs border border-white/10">{b}</span>
                                    )) : <span className="text-xs text-white/30">No active batches</span>}
                                </div>
                            </div>
                            
                            <div className="bg-violet-900/10 border border-violet-500/20 p-4 rounded-2xl">
                                <h3 className="text-xs font-bold text-violet-300 mb-2 uppercase tracking-widest">AI Insight</h3>
                                <p className="text-sm text-white/80 leading-relaxed italic">{aiSummary || "Analyzing performance data..."}</p>
                            </div>
                        </>
                    )}
                </main>
            </div>
        </div>
    );
};

export default TeacherReportModal;
