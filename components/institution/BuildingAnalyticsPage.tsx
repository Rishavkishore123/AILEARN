
import React, { useState, useEffect } from 'react';
import BatchAnalyticsPage from './BatchAnalyticsPage';
import { useAuth } from '../../hooks/useAuth';
import { addDoc, collection, query, orderBy, limit, getDocs, serverTimestamp, where } from '../firebaseConfig';

// Standard component prop typing - Safer for Babel Standalone
// FIX: Explicitly typed as React.FC to correctly handle props like `key` passed during iteration.
const LeaderboardItem: React.FC<{ name: string; score: number }> = ({ name, score }) => (
    <div className="flex justify-between items-center text-sm p-2 rounded hover:bg-white/5">
        <p className="font-medium text-white/90">{name}</p>
        <div className="flex items-center gap-2">
            <div className="w-20 h-2 bg-black/30 rounded-full"><div className="h-2 bg-yellow-400 rounded-full" style={{width: `${score}%`}}></div></div>
            <p className="font-semibold w-10 text-right">{score.toFixed(1)}%</p>
        </div>
    </div>
);

const BuildingAnalyticsPage = ({ location, onBack }) => {
    const { user, db } = useAuth();
    const [selectedBatch, setSelectedBatch] = useState(null);
    const [insightText, setInsightText] = useState("");
    const [recentInsights, setRecentInsights] = useState([]);
    const [logging, setLogging] = useState(false);

    // Mock data specific to this building
    const buildingData = {
        name: 'Newton Block',
        overallPerformance: 66.1,
        totalStudents: 7,
        activeBatches: 2,
        activeTeachers: 3,
        batchLeaderboard: [
            { name: 'JEE - 12th Grade - Section C', score: 71.1 },
            { name: 'JEE - 11th Grade - Section B', score: 62.4 },
        ],
        teacherLeaderboard: [
            { name: 'Ms. Sunita Rao', score: 95 },
            { name: 'Mr. Vikram Singh', score: 88 },
            { name: 'Mr. Alok Nath', score: 85 },
        ]
    };

    // Load insights on mount
    useEffect(() => {
        const loadInsights = async () => {
            if (!db) return;
            try {
                const q = query(
                    collection(db, "insights"),
                    where("buildingId", "==", "default") // Filter by building in real app
                );
                const querySnapshot = await getDocs(q);
                const loaded = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

                // Sort and limit client-side to avoid composite index
                loaded.sort((a: any, b: any) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0));
                setRecentInsights(loaded.slice(0, 5));

            } catch (err) {
                console.error("Failed to load insights", err);
            }
        };
        loadInsights();
    }, [db]);

    const handleLogInsight = async () => {
        if (!insightText.trim() || !user) return;
        setLogging(true);
        try {
            const newInsight = {
                text: insightText,
                author: user.email,
                buildingId: 'default', // In real app, use building ID
                timestamp: serverTimestamp()
            };
            
            await addDoc(collection(db, "insights"), newInsight);
            
            // Optimistic update for UI
            setRecentInsights(prev => [{ ...newInsight, timestamp: { seconds: Date.now() / 1000 } }, ...prev].slice(0, 5));
            setInsightText("");
        } catch (e) {
            console.error("Error logging insight:", e);
            alert("Failed to save insight.");
        } finally {
            setLogging(false);
        }
    };

    if (selectedBatch) {
        return <BatchAnalyticsPage batch={selectedBatch} onBack={() => setSelectedBatch(null)} />;
    }

    return (
        <div className="p-4 md:p-6 w-full max-w-4xl mx-auto animate-content-fade-in">
            <header className="mb-8">
                <button onClick={onBack} className="text-sm text-white/70 hover:text-white mb-2">&larr; Back to Buildings</button>
                <h1 className="text-3xl md:text-4xl font-thin text-white/90">Building Analytics: {buildingData.name}</h1>
                <p className="text-white/60 mt-1">{location.name}</p>
            </header>

            <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-[#0d1025]/80 p-4 rounded-lg text-center border-l-4 border-cyan-400">
                        <p className="text-3xl font-bold">{buildingData.overallPerformance}%</p>
                        <p className="text-xs text-white/60">Overall Performance</p>
                    </div>
                     <div className="bg-[#0d1025]/80 p-4 rounded-lg text-center border-l-4 border-violet-400">
                        <p className="text-3xl font-bold">{buildingData.totalStudents}</p>
                        <p className="text-xs text-white/60">Total Students</p>
                    </div>
                     <div className="bg-[#0d1025]/80 p-4 rounded-lg text-center border-l-4 border-pink-400">
                        <p className="text-3xl font-bold">{buildingData.activeBatches}</p>
                        <p className="text-xs text-white/60">Active Batches</p>
                    </div>
                     <div className="bg-[#0d1025]/80 p-4 rounded-lg text-center border-l-4 border-yellow-400">
                        <p className="text-3xl font-bold">{buildingData.activeTeachers}</p>
                        <p className="text-xs text-white/60">Active Teachers</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-[#0d1025]/80 border border-white/10 rounded-2xl p-4">
                        <h3 className="font-semibold text-lg text-white/80 mb-2">Batch Leaderboard</h3>
                        <div className="space-y-1">
                            {buildingData.batchLeaderboard.map(batch => (
                                <button key={batch.name} className="w-full text-left" onClick={() => setSelectedBatch(batch)}>
                                    <LeaderboardItem name={batch.name} score={batch.score} />
                                </button>
                            ))}
                        </div>
                    </div>
                     <div className="bg-[#0d1025]/80 border border-white/10 rounded-2xl p-4">
                        <h3 className="font-semibold text-lg text-white/80 mb-2">Teacher Leaderboard</h3>
                        <div className="space-y-1">
                             {buildingData.teacherLeaderboard.map(teacher => (
                                <LeaderboardItem key={teacher.name} name={teacher.name} score={teacher.score} />
                            ))}
                        </div>
                    </div>
                </div>

                {/* LOG INSIGHTS SECTION (REAL FIREBASE WRITE) */}
                <div className="bg-[#0d1025]/80 border border-teal-500/30 rounded-2xl p-6">
                    <h3 className="font-semibold text-lg text-teal-300 mb-4">Admin Log</h3>
                    
                    <div className="flex gap-4 mb-6">
                        <input 
                            type="text" 
                            value={insightText}
                            onChange={(e) => setInsightText(e.target.value)}
                            placeholder="Log an observation about this building..."
                            className="flex-1 bg-black/30 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-teal-500 outline-none"
                        />
                        <button 
                            onClick={handleLogInsight}
                            disabled={logging}
                            className="bg-teal-600 hover:bg-teal-500 text-white font-bold px-6 py-3 rounded-xl transition-colors disabled:opacity-50"
                        >
                            {logging ? "Saving..." : "Log Insight"}
                        </button>
                    </div>

                    <div className="space-y-3">
                        <h4 className="text-xs font-bold text-white/40 uppercase tracking-widest">Recent Logs (Live from Firestore)</h4>
                        {recentInsights.length === 0 ? (
                            <p className="text-white/30 text-sm italic">No insights recorded yet.</p>
                        ) : (
                            recentInsights.map((insight, idx) => (
                                <div key={insight.id || idx} className="bg-white/5 p-3 rounded-lg border border-white/5">
                                    <p className="text-white/90 text-sm">{insight.text}</p>
                                    <div className="flex justify-between mt-2 text-[10px] text-white/40">
                                        <span>By: {insight.author}</span>
                                        <span>{insight.timestamp?.toDate ? insight.timestamp.toDate().toLocaleTimeString() : 'Just now'}</span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BuildingAnalyticsPage;
