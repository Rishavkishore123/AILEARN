import React, { useState, useEffect, useMemo } from 'react';
import { GoogleGenAI } from "@google/genai";
import { useAuth } from '../../hooks/useAuth';
import { collection, getDocs, query, where } from '../firebaseConfig';
import { extractJson } from '../../utils/json';

const LineChart = ({ data }) => {
    if (data.length < 2) return <div className="text-white/50 text-sm text-center py-10">Not enough data for a trend line.</div>;
    const width = 500, height = 200, paddingX = 40, paddingY = 30;
    const maxY = Math.max(...data.map(d => d.y), 100); // Set max Y to 100 for percentage
    const points = data.map((d, i) => {
        const x = (i / (data.length - 1)) * (width - paddingX * 2) + paddingX;
        const y = height - paddingY - (d.y / maxY) * (height - paddingY * 2);
        return `${x},${y}`;
    }).join(' ');
    const xLabels = data.map((d, i) => ({ x: (i / (data.length - 1)) * (width - paddingX * 2) + paddingX, label: d.x }));
    return ( <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto"><polyline points={points} fill="none" stroke="#A78BFA" strokeWidth="2" />{xLabels.map((l, i) => <text key={i} x={l.x} y={height - paddingY + 15} textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize="10">{l.label}</text>)}</svg> );
};

const SparklesIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 9a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM9 2a1 1 0 011 1v1h1a1 1 0 110 2h-1v1a1 1 0 11-2 0V6H6a1 1 0 010-2h1V3a1 1 0 011-1zm5 4a1 1 0 011 1v1h1a1 1 0 110 2h-1v1a1 1 0 11-2 0V9h-1a1 1 0 110-2h1V6a1 1 0 011-1z" clipRule="evenodd" /></svg>;
const CalendarIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>;

export const TeacherReportsPage = ({ onNavigateToDailyAnalysis }) => {
    const { db, user } = useAuth();
    const [riskPeriod, setRiskPeriod] = useState('weekly');
    const [globalResults, setGlobalResults] = useState([]);
    const [loading, setLoading] = useState(true);
    
    const [riskAnalysis, setRiskAnalysis] = useState('');
    const [loadingRiskAnalysis, setLoadingRiskAnalysis] = useState(false);
    
    useEffect(() => {
        const fetchResults = async () => {
            if (!db || !user) { setLoading(false); return; };
            setLoading(true);
            try {
                const batchesQuery = query(collection(db, "batches"), where("teacherId", "==", user.uid));
                const batchesSnapshot = await getDocs(batchesQuery);
                const batchIds = batchesSnapshot.docs.map(doc => doc.id);

                if (batchIds.length === 0) {
                    setGlobalResults([]); setLoading(false); return;
                }
                
                let allStudentIds = [];
                for (let i = 0; i < batchIds.length; i += 30) {
                    const batchChunk = batchIds.slice(i, i + 30);
                    if (batchChunk.length > 0) {
                        const studentsQuery = query(collection(db, "users"), where("batchId", "in", batchChunk));
                        const studentsSnapshot = await getDocs(studentsQuery);
                        studentsSnapshot.docs.forEach(doc => allStudentIds.push(doc.id));
                    }
                }

                if (allStudentIds.length === 0) {
                     setGlobalResults([]); setLoading(false); return;
                }
                
                let allResults = [];
                for (let i = 0; i < allStudentIds.length; i += 30) {
                    const studentChunk = allStudentIds.slice(i, i + 30);
                     if (studentChunk.length > 0) {
                        const resultsQuery = query(collection(db, "examResults"), where("studentId", "in", studentChunk));
                        const snapshot = await getDocs(resultsQuery);
                        allResults = [...allResults, ...snapshot.docs.map(d => d.data())];
                    }
                }
                
                setGlobalResults(allResults);
            } catch (e) { console.error("Failed to fetch results", e); }
            finally { setLoading(false); }
        };
        fetchResults();
    }, [db, user]);

    const studentsAtRisk = useMemo(() => {
        const periodMilliseconds = (riskPeriod === 'daily' ? 1 : 7) * 24 * 60 * 60 * 1000;
        const cutoffDate = new Date(Date.now() - periodMilliseconds);

        const recentResults = globalResults.filter(r => {
            if (!r.timestamp) return false;
            const date = r.timestamp.seconds ? new Date(r.timestamp.seconds * 1000) : new Date(r.timestamp);
            return date >= cutoffDate;
        });

        const studentData: any = {};
        recentResults.forEach(r => {
            if (!studentData[r.studentId]) {
                studentData[r.studentId] = { name: r.studentName, totalAccuracy: 0, count: 0 };
            }
            studentData[r.studentId].totalAccuracy += r.accuracy || 0;
            studentData[r.studentId].count++;
        });

        return Object.values(studentData)
            .map((s: any) => ({ ...s, avgAccuracy: s.count > 0 ? Math.round(s.totalAccuracy / s.count) : 0 }))
            .filter((s: any) => s.avgAccuracy < 50)
            .sort((a: any, b: any) => a.avgAccuracy - b.avgAccuracy);

    }, [globalResults, riskPeriod]);

    const trendData = useMemo(() => {
        if (globalResults.length === 0) return [];

        const resultsByDate = globalResults.reduce((acc: any, result) => {
            if (!result.timestamp?.seconds) return acc;
            const date = new Date(result.timestamp.seconds * 1000);
            const dateString = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            
            if (!acc[dateString]) {
                acc[dateString] = { totalAccuracy: 0, count: 0, dateObj: date };
            }
            acc[dateString].totalAccuracy += result.accuracy || 0;
            acc[dateString].count++;
            return acc;
        }, {});

        const formattedData = Object.entries(resultsByDate).map(([dateString, data]) => {
            const d = data as any; 
            return {
                x: dateString,
                y: d.count > 0 ? Math.round(d.totalAccuracy / d.count) : 0,
                dateObj: d.dateObj
            };
        });

        formattedData.sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime());
        
        return formattedData.slice(-7);
    }, [globalResults]);
    
    const generateRiskAnalysis = async () => {
        if (studentsAtRisk.length === 0) {
            setRiskAnalysis("No students are currently flagged as 'at-risk' for this period. The batch is performing consistently well based on recent data.");
            return;
        }
        setLoadingRiskAnalysis(true);
        setRiskAnalysis('');
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            const studentDataString = studentsAtRisk.map(s => `${s.name} (Avg Accuracy: ${s.avgAccuracy}%)`).join(', ');
            const prompt = `Analyze this list of at-risk students: ${studentDataString}. Provide a concise summary and 2-3 actionable intervention strategies a teacher could implement immediately.`;
            const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
            setRiskAnalysis(response.text);
        } catch(e) {
            setRiskAnalysis("Could not generate AI analysis. Please try again.");
        } finally {
            setLoadingRiskAnalysis(false);
        }
    };
    
    return (
        <div className="p-4 md:p-6 w-full max-w-4xl mx-auto animate-content-fade-in pb-32">
            <header className="mb-8">
                <h1 className="text-3xl md:text-4xl font-thin text-white/90">Performance Analytics</h1>
                <p className="text-white/60 text-sm mt-1">Insights and improvement strategies.</p>
            </header>

            {loading ? (
                <div className="flex justify-center items-center h-64"><div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin"/></div>
            ) : (
                <div className="space-y-6">
                    <div 
                        onClick={onNavigateToDailyAnalysis}
                        className="bg-[#0d1025]/80 border border-white/10 rounded-2xl p-6 cursor-pointer group hover:border-violet-500/30 transition-all shadow-lg"
                    >
                        <div className="flex justify-between items-center">
                            <div>
                                <h3 className="font-semibold text-lg text-white/80 mb-1">Daily Quiz Reports</h3>
                                <p className="text-xs text-white/50">View detailed performance by date, topic, and student.</p>
                            </div>
                            <div className="p-4 bg-violet-500/10 rounded-xl text-violet-300 group-hover:scale-110 transition-transform">
                                <CalendarIcon />
                            </div>
                        </div>
                    </div>

                    <div className="bg-[#0d1025]/80 border border-white/10 rounded-2xl p-6"><h3 className="font-semibold text-lg text-white/80 mb-4">Student Understanding Trend</h3><LineChart data={trendData} /></div>
                    
                    <div className="bg-[#0d1025]/80 border border-white/10 rounded-2xl p-6">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <h3 className="font-semibold text-lg text-white/80">Students at Risk</h3>
                                <p className="text-xs text-white/50">Average accuracy below 50%</p>
                            </div>
                            <div className="flex p-1 bg-black/20 rounded-full">
                                <button onClick={() => { setRiskPeriod('daily'); setRiskAnalysis(''); }} className={`px-3 py-1 rounded-full text-xs transition-colors ${riskPeriod === 'daily' ? 'bg-violet-500 text-white' : 'text-white/50 hover:bg-white/10'}`}>Daily</button>
                                <button onClick={() => { setRiskPeriod('weekly'); setRiskAnalysis(''); }} className={`px-3 py-1 rounded-full text-xs transition-colors ${riskPeriod === 'weekly' ? 'bg-violet-500 text-white' : 'text-white/50 hover:bg-white/10'}`}>Weekly</button>
                            </div>
                        </div>

                        {studentsAtRisk.length > 0 ? (
                            <ul className="space-y-2">
                                {studentsAtRisk.map((student, i) => (
                                    <li key={i} className="flex justify-between items-center text-sm p-2 bg-white/5 rounded">
                                        <span className="text-white/90">{student.name}</span>
                                        <span className="text-red-400 font-bold">{student.avgAccuracy}% Avg</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-center text-sm text-white/50 py-4">No students currently at risk. Great work!</p>
                        )}

                        <div className="mt-6 border-t border-white/10 pt-4">
                            <button onClick={generateRiskAnalysis} disabled={loadingRiskAnalysis} className="w-full flex items-center justify-center py-2 text-sm bg-violet-600 rounded-lg hover:bg-violet-500 transition-colors disabled:bg-gray-600 disabled:opacity-50">
                                {loadingRiskAnalysis ? 'Analyzing...' : <><SparklesIcon /> Get AI Intervention Plan</>}
                            </button>
                            {riskAnalysis && (
                                <div className="mt-4 text-sm text-white/80 bg-black/20 p-3 rounded-lg whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: riskAnalysis.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
                            )}
                        </div>
                    </div>

                </div>
            )}
        </div>
    );
};