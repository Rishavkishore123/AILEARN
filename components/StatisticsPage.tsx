import * as React from 'react';
import { useState, useMemo, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { collection, query, where, getDocs } from './firebaseConfig';
import { SYLLABUS_DB } from './data/syllabusData';
import SyllabusMastery from './student/SyllabusMastery';
import ChapterDetailPage from './student/ChapterDetailPage';

// --- ICONS ---
const BackIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>;

const RadarChart = ({ data }) => {
    const size = 300;
    const center = size / 2;
    const radius = size * 0.35;
    const labels = Object.keys(data);
    
    if (!labels.length) return <div className="text-white/30 text-xs h-[200px] flex items-center justify-center">No proficiency data available</div>;

    const points = labels.map((label, i) => {
        const angle = (Math.PI * 2 * i) / labels.length - Math.PI / 2;
        const value = data[label] || 0;
        const x = center + Math.cos(angle) * radius * (value / 100);
        const y = center + Math.sin(angle) * radius * (value / 100);
        return `${x},${y}`;
    }).join(' ');

    return (
        <div className="relative flex justify-center items-center py-6">
            {/* Background Grid */}
            <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-auto max-w-[320px] filter drop-shadow-[0_0_20px_rgba(139,92,246,0.2)]">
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

                {/* Data Shape */}
                <polygon points={points} fill="rgba(167, 139, 250, 0.5)" stroke="#A78BFA" strokeWidth="2" className="animate-fade-in" />
                
                {/* Labels */}
                {labels.map((label, i) => {
                     const angle = (Math.PI * 2 * i) / labels.length - Math.PI / 2;
                     const x = center + Math.cos(angle) * radius * 1.25;
                     const y = center + Math.sin(angle) * radius * 1.25;
                     
                     return (
                        <g key={label}>
                            <text x={x} y={y} fill="#fff" fontSize="11" fontWeight="600" textAnchor="middle" dy="0.3em" className="opacity-90">{label}</text>
                        </g>
                     );
                })}
            </svg>
        </div>
    );
};

const StudentPerformanceReportUI = ({ metrics, onChartClick, onViewTestHistory }) => {
    const { bestSubject, needsFocus, moderateSubject, avgAccuracy, testsTaken, recentTestHistory, subjectProficiency } = metrics;
    
    return (
        <div className="p-4 md:p-6 max-w-5xl mx-auto w-full animate-fade-in pb-32 space-y-6">
            
            {/* 1. KEY METRICS ROW */}
            <div className="grid grid-cols-2 gap-4">
                <div className="bg-[#181820] border border-white/10 rounded-2xl p-5 flex flex-col justify-center items-center text-center">
                    <p className="text-xs text-white/50 uppercase tracking-widest font-bold">Avg Accuracy</p>
                    <p className="text-4xl font-light text-white mt-2">{Math.round(avgAccuracy)}%</p>
                </div>
                <div className="bg-[#181820] border border-white/10 rounded-2xl p-5 flex flex-col justify-center items-center text-center">
                    <p className="text-xs text-white/50 uppercase tracking-widest font-bold">Tests Taken</p>
                    <p className="text-4xl font-light text-white mt-2">{testsTaken}</p>
                </div>
            </div>

            {/* 2. PROJECTION (RADAR CHART) - CLICKABLE */}
            <div 
                onClick={onChartClick}
                className="bg-[#181820] border border-white/10 rounded-3xl p-6 relative overflow-hidden group cursor-pointer hover:border-violet-500/30 transition-all"
            >
                <div className="absolute top-0 right-0 p-4 opacity-50 group-hover:opacity-100 transition-opacity">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white/50" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                </div>
                <h3 className="text-center text-sm font-bold text-white/60 uppercase tracking-widest mb-2">Subject Proficiency</h3>
                <RadarChart data={subjectProficiency} />
                <p className="text-center text-xs text-violet-400 mt-2 font-medium opacity-0 group-hover:opacity-100 transition-opacity">Click to view Detailed Breakdown</p>
            </div>

            {/* 3. INSIGHTS - DYNAMIC GRID */}
            <div className={`grid gap-4 ${moderateSubject ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2'}`}>
                 <div className="bg-green-900/10 border border-green-500/20 rounded-2xl p-4">
                    <p className="text-xs text-green-400 font-bold uppercase tracking-wide mb-1">Strongest</p>
                    <p className="text-lg font-medium text-white">{bestSubject}</p>
                </div>
                
                {moderateSubject && (
                    <div className="bg-yellow-900/10 border border-yellow-500/20 rounded-2xl p-4">
                        <p className="text-xs text-yellow-400 font-bold uppercase tracking-wide mb-1">Moderate</p>
                        <p className="text-lg font-medium text-white">{moderateSubject}</p>
                    </div>
                )}

                 <div className="bg-red-900/10 border border-red-500/20 rounded-2xl p-4">
                    <p className="text-xs text-red-400 font-bold uppercase tracking-wide mb-1">Needs Focus</p>
                    <p className="text-lg font-medium text-white">{needsFocus}</p>
                </div>
            </div>
            
            {/* 4. RECENT HISTORY */}
            <div className="bg-[#181820] border border-white/10 rounded-2xl p-6">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-sm font-bold text-white/60 uppercase tracking-widest">Recent Activity</h3>
                    <button onClick={onViewTestHistory} className="text-xs text-violet-400 hover:text-violet-300 font-bold uppercase tracking-wider flex items-center gap-1 transition-colors">
                        View All <span className="text-lg">→</span>
                    </button>
                </div>
                <div className="space-y-3">
                    {recentTestHistory.length > 0 ? recentTestHistory.map((test, index) => (
                        <div key={index} className="flex justify-between items-center text-sm p-3 rounded-xl bg-white/5 border border-white/5">
                            <div>
                                <p className="font-medium text-white/90">{test.name}</p>
                                <p className="text-[10px] text-white/50">{test.date}</p>
                            </div>
                            <div className="text-right">
                                <p className={`font-bold text-lg ${test.accuracy >= 70 ? 'text-teal-300' : 'text-white/70'}`}>
                                    {test.scoreDisplay}
                                </p>
                                <p className="text-[10px] text-white/50 uppercase">Score</p>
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

// ... (SubjectChaptersPage and ChapterDetailPage remain same, imported or defined) ...
const SubjectChaptersPage = ({ subject, syllabus, hierarchy, onChapterClick, onBack }) => {
    const getChapterStats = (subject, chapter) => {
        const chapData = hierarchy?.[subject]?.chapters?.[chapter];
        if (!chapData || chapData.totalAttempts === 0) return { accuracy: 0, status: 'Unexplored' };
        const accuracy = Math.round((chapData.correct / chapData.totalAttempts) * 100);
        return { accuracy, status: accuracy >= 70 ? 'Good' : 'Weak' };
    };
    const getStatusInfo = (status) => {
        if (status === 'Unexplored') return { text: 'UNEXPLORED', color: 'text-white/40', bg: 'bg-white/5', border: 'border-white/10' };
        if (status === 'Good') return { text: 'GOOD', color: 'text-green-300', bg: 'bg-green-500/10', border: 'border-green-500/20' };
        return { text: 'WEAK', color: 'text-red-300', bg: 'bg-red-500/10', border: 'border-red-500/20' };
    };

    return (
        <div className="p-4 md:p-6 w-full animate-fade-in pb-32">
            <header className="mb-6">
                <button onClick={onBack} className="flex items-center gap-2 text-white/50 hover:text-white transition-colors mb-4 text-xs font-bold uppercase tracking-widest"><BackIcon /> Back to Report</button>
                <h1 className="text-3xl font-semibold text-white/90">{subject}</h1>
                <p className="text-white/60">Chapter-wise Breakdown</p>
            </header>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-fade-in">
                {Object.keys(syllabus[subject] || {}).map((chapter) => {
                    const stats = getChapterStats(subject, chapter);
                    const status = getStatusInfo(stats.status);
                    return (<button key={chapter} onClick={() => onChapterClick(chapter)} className={`group p-4 rounded-xl border flex flex-col justify-between h-28 transition-all duration-300 hover:scale-[1.03] hover:shadow-lg text-left ${status.bg} ${status.border}`}><h5 className={`font-bold text-sm line-clamp-3 leading-snug ${status.color}`}>{chapter}</h5><div className={`mt-auto text-[10px] font-black tracking-widest px-2 py-0.5 rounded-full self-end ${status.bg} border ${status.border}`}>{status.text}</div></button>);
                })}
            </div>
        </div>
    );
};

// --- MAIN STATISTICS PAGE ---
export const StatisticsPage = ({ userProfile, onViewAnalysis, onViewTestHistory, onGeneratePlanForTopics }) => {
    const { user, db } = useAuth();
    
    const [view, setView] = useState('report'); 
    const [selectedSubject, setSelectedSubject] = useState(null);
    const [selectedChapter, setSelectedChapter] = useState(null);
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(true);
    
    const examType = userProfile?.exam || 'NEET';
    const syllabus = SYLLABUS_DB[examType] || SYLLABUS_DB['NEET'];

    useEffect(() => {
        const fetchData = async () => {
            if (!user || !db) { setLoading(false); return; }
            setLoading(true);
            try {
                // Fetch without sorting to avoid index error
                const q = query(collection(db, "examResults"), where("studentId", "==", user.uid));
                const querySnapshot = await getDocs(q);
                
                const fetchedResults = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                
                // Client-side sorting (Newest first)
                fetchedResults.sort((a: any, b: any) => {
                    const timeA = a.timestamp?.seconds || 0;
                    const timeB = b.timestamp?.seconds || 0;
                    return timeB - timeA; 
                });

                setResults(fetchedResults);
            } catch (error) { console.error("Error fetching exam results:", error); } 
            finally { setLoading(false); }
        };
        fetchData();
    }, [user, db]);

    const metrics = useMemo(() => {
        // 1. Initialize Hierarchy & Stats from Syllabus (Source of Truth)
        const hierarchy = {};
        const subjectStats = {};
        
        // Define valid subjects from syllabus keys (e.g. Physics, Chemistry, Biology)
        const VALID_SUBJECTS = Object.keys(syllabus);
        
        VALID_SUBJECTS.forEach(s => {
            subjectStats[s] = { correct: 0, total: 0 };
            hierarchy[s] = { 
                chapters: {},
                correct: 0,       // Track root stats for SyllabusMastery
                totalAttempts: 0
            };
        });

        // Initialize Output Data
        const subjectProficiency = {};
        VALID_SUBJECTS.forEach(s => subjectProficiency[s] = 0);

        if (!results.length) return { avgAccuracy: 0, testsTaken: 0, bestSubject: 'N/A', needsFocus: 'N/A', moderateSubject: null, subjectProficiency, recentTestHistory: [], hierarchy };

        let totalCorrect = 0;
        let totalAttempted = 0;

        // 2. Iterate Results
        results.forEach(r => {
            r.questions?.forEach((q, idx) => {
                let subject = q.subject || r.subject || 'General';
                
                // Normalize Subject: Check if 'subject' string contains any valid syllabus key
                const matchedSubject = VALID_SUBJECTS.find(vs => subject.toLowerCase().includes(vs.toLowerCase()));
                
                if (matchedSubject) {
                    subject = matchedSubject;
                } else {
                    // Skip if not a core subject (e.g. "Mock Test", "NEET", "General")
                    return; 
                }

                const userAnswer = r.userAnswers?.[idx];
                
                if (userAnswer !== null && userAnswer !== undefined) {
                    const isCorrect = userAnswer === q.answer;

                    // Update Stats
                    if (!subjectStats[subject]) subjectStats[subject] = { correct: 0, total: 0 };
                    
                    subjectStats[subject].total++;
                    if (isCorrect) subjectStats[subject].correct++;
                    
                    totalAttempted++;
                    if (isCorrect) totalCorrect++;

                    // Populate Hierarchy for Drill-down
                    if (hierarchy[subject]) {
                        // Update Root Hierarchy
                        hierarchy[subject].totalAttempts++;
                        if (isCorrect) hierarchy[subject].correct++;

                        let chapterName = 'General';
                        // Fuzzy Match Topic to Chapter
                        if (q.topic) {
                            for (const chap in syllabus[subject]) {
                                const topics = syllabus[subject][chap];
                                if (topics && topics.some(t => t.toLowerCase().includes(q.topic.toLowerCase()))) {
                                    chapterName = chap;
                                    break;
                                }
                            }
                        }
                        
                        if (!hierarchy[subject].chapters[chapterName]) {
                            hierarchy[subject].chapters[chapterName] = { correct: 0, totalAttempts: 0, topics: {} };
                        }
                        
                        const chapRef = hierarchy[subject].chapters[chapterName];
                        chapRef.totalAttempts++;
                        if (isCorrect) chapRef.correct++;
                        
                        // Topic Level
                        const topicName = q.topic || 'Unknown Topic';
                        if (!chapRef.topics[topicName]) chapRef.topics[topicName] = { correct: 0, totalAttempts: 0 };
                        chapRef.topics[topicName].totalAttempts++;
                        if (isCorrect) chapRef.topics[topicName].correct++;
                    }
                }
            });
        });

        // 3. Final Calculations
        const avgAccuracy = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0;
        
        // Find Strongest, Weakest, and Moderate
        const activeSubjects = [];
        VALID_SUBJECTS.forEach(subject => {
            const stats = subjectStats[subject];
            const accuracy = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
            subjectProficiency[subject] = accuracy;
            
            if (stats.total > 0) { 
                activeSubjects.push({ name: subject, acc: accuracy });
            }
        });

        activeSubjects.sort((a, b) => b.acc - a.acc); // Descending order

        let bestSubject = 'N/A', needsFocus = 'N/A', moderateSubject = null;

        if (activeSubjects.length > 0) {
            bestSubject = activeSubjects[0].name;
            
            if (activeSubjects.length > 1) {
                needsFocus = activeSubjects[activeSubjects.length - 1].name;
                
                // Logic for Moderate:
                // If 3 or more subjects, pick the middle one
                if (activeSubjects.length >= 3) {
                    const midIndex = Math.floor((activeSubjects.length - 1) / 2);
                    // Ensure it's not the same as best or focus (shouldn't happen if length >= 3)
                    if (activeSubjects[midIndex].name !== bestSubject && activeSubjects[midIndex].name !== needsFocus) {
                        moderateSubject = activeSubjects[midIndex].name;
                    }
                }
            }
        }

        const recentTestHistory = results.slice(0, 3).map(r => {
            // Dynamic Score Recalculation for History List
            let calculatedScore = 0;
            const totalMarks = (r.questions?.length || 0) * 4;
            if (r.questions && r.userAnswers) {
                r.questions.forEach((q, i) => {
                    if (r.userAnswers[i] === q.answer) calculatedScore += 4;
                    else if (r.userAnswers[i]) calculatedScore -= 1;
                });
            } else {
                calculatedScore = r.score || 0;
            }

            return {
                name: r.type,
                date: r.timestamp?.toDate ? r.timestamp.toDate().toLocaleDateString() : 'Recent',
                accuracy: Math.round(r.accuracy || 0),
                scoreDisplay: `${Math.round(calculatedScore)} / ${totalMarks}`,
                total: r.totalQuestions
            };
        });

        return { avgAccuracy, testsTaken: results.length, bestSubject, needsFocus, moderateSubject, subjectProficiency, recentTestHistory, hierarchy };
    }, [results, syllabus]);


    const handleSubjectClick = (subject) => { setSelectedSubject(subject); setView('subject'); };
    const handleChapterClick = (chapter) => { setSelectedChapter(chapter); setView('chapter'); };
    
    if (loading) {
        return <div className="flex flex-col items-center justify-center h-full w-full pt-20"><div className="w-12 h-12 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" /><p className="mt-4 text-sm text-white/50">Loading Performance Data...</p></div>;
    }

    if (view === 'subjects_overview') {
        return <div className="p-4 md:p-6 w-full animate-fade-in pb-32"><header className="mb-6"><button onClick={() => setView('report')} className="flex items-center gap-2 text-white/50 hover:text-white transition-colors mb-4 text-xs font-bold uppercase tracking-widest"><BackIcon /> Back to Report</button><h1 className="text-3xl font-semibold text-white/90">Syllabus Mastery</h1><p className="text-white/60">Subject-wise Breakdown</p></header><SyllabusMastery hierarchy={metrics.hierarchy} syllabus={syllabus} onSubjectClick={handleSubjectClick} /></div>;
    }
    
    if (view === 'subject') {
        return <SubjectChaptersPage subject={selectedSubject} syllabus={syllabus} hierarchy={metrics.hierarchy} onChapterClick={handleChapterClick} onBack={() => setView('subjects_overview')} />;
    }
    
    if (view === 'chapter') {
        return <ChapterDetailPage subject={selectedSubject} chapter={selectedChapter} syllabus={syllabus} hierarchy={metrics.hierarchy} onGeneratePlan={onGeneratePlanForTopics} onBack={() => setView('subject')} />;
    }

    return (
        <StudentPerformanceReportUI 
            metrics={metrics} 
            onChartClick={() => setView('subjects_overview')}
            onViewTestHistory={onViewTestHistory}
        />
    );
};