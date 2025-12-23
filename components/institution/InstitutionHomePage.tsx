import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, where, getDocs, orderBy, limit } from '../firebaseConfig';

const LineChart = ({ data }) => {
    if (!data || data.length < 2 || data.every(d => d.y === 0)) return <div className="text-white/30 text-sm flex items-center justify-center h-full">No trend data available yet.</div>;
    const width = 500, height = 200, paddingX = 40, paddingY = 30;
    const maxY = Math.max(...data.map(d => d.y), 0) || 1;

    const points = data.map((d, i) => {
        const x = (i / (data.length - 1)) * (width - paddingX * 2) + paddingX;
        const y = height - paddingY - (d.y / maxY) * (height - paddingY * 2);
        return `${x},${y}`;
    }).join(' ');

    const areaPoints = `${paddingX},${height - paddingY} ${points} ${width - paddingX},${height - paddingY}`;

    const xLabels = data.map((d, i) => ({ x: (i / (data.length - 1)) * (width - paddingX * 2) + paddingX, label: d.x }));

    return (
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
            <defs>
                <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#d946ef" stopOpacity="0.4"/>
                    <stop offset="100%" stopColor="#d946ef" stopOpacity="0"/>
                </linearGradient>
            </defs>
            <polygon points={areaPoints} fill="url(#areaGradient)" />
            <polyline points={points} fill="none" stroke="#d946ef" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{filter: 'drop-shadow(0 0 8px rgba(217, 70, 239, 0.5))'}} />
            {xLabels.map((l, i) => <text key={i} x={l.x} y={height - paddingY + 20} textAnchor="middle" fill="rgba(255,255,255,0.4)" fontSize="10" fontFamily="sans-serif">{l.label}</text>)}
        </svg>
    );
};

const StatCard = ({ title, value, change, buttonText, gradient }) => (
    <div className="group relative overflow-hidden rounded-[1.5rem] p-1 shadow-lg hover:-translate-y-1 transition-transform duration-300">
        <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-10 group-hover:opacity-20 transition-opacity`} />
        <div className="relative h-full bg-[#0a0c14]/80 backdrop-blur-xl rounded-[1.4rem] p-6 border border-white/5 flex flex-col">
            <p className="text-xs text-white/50 uppercase tracking-widest font-bold mb-1">{title}</p>
            <p className="text-4xl font-thin text-white tracking-tight my-2">{value}</p>
            <p className="text-xs text-green-400 bg-green-500/10 px-2 py-1 rounded w-fit mb-4 border border-green-500/20">{change}</p>
            <button className="text-xs text-white/40 mt-auto pt-4 border-t border-white/5 hover:text-white transition-colors text-left flex items-center gap-1 group-hover:gap-2">
                {buttonText} <span>→</span>
            </button>
        </div>
    </div>
);

const InstitutionHomePage = () => {
    const { user, db } = useAuth();
    const [stats, setStats] = useState({ students: 0, teachers: 0, batches: 0, avgPerformance: 0 });
    const [enrollmentData, setEnrollmentData] = useState([]);
    const [broadcasts, setBroadcasts] = useState([]);
    const [loading, setLoading] = useState(true);
    
    useEffect(() => {
        const fetchStats = async () => {
            if (!user || !db) return;
            try {
                // 1. Students
                const studentsQ = query(collection(db, "users"), where("institutionId", "==", user.uid), where("role", "==", "student"));
                const studentsSnap = await getDocs(studentsQ);
                const studentsCount = studentsSnap.size;

                // Process Enrollment Trajectory (Last 6 Months)
                const now = new Date();
                const last6Months = Array.from({length: 6}, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); return { label: d.toLocaleString('default', { month: 'short' }), key: `${d.getFullYear()}-${d.getMonth()}`, count: 0 }; });

                studentsSnap.docs.forEach(doc => {
                    const data = doc.data();
                    if (data.createdAt) {
                        const date = data.createdAt.toDate ? data.createdAt.toDate() : new Date(data.createdAt);
                        const key = `${date.getFullYear()}-${date.getMonth()}`;
                        const bucket = last6Months.find(m => m.key === key);
                        if (bucket) bucket.count++;
                    }
                });
                setEnrollmentData(last6Months.reverse().map(m => ({ x: m.label, y: m.count })));

                // 2. Teachers
                const teachersQ = query(collection(db, "users"), where("institutionId", "==", user.uid), where("role", "==", "teacher"));
                const teachersSnap = await getDocs(teachersQ);
                const teachersCount = teachersSnap.size;

                // 3. Batches
                const batchesQ = query(collection(db, "batches"), where("institutionId", "==", user.uid));
                const batchesSnap = await getDocs(batchesQ);
                const batchesCount = batchesSnap.size;

                // 4. Performance
                let avgPerformance = 0;
                try {
                    const resultsQ = query(collection(db, "examResults"), where("institutionId", "==", user.uid));
                    const resultsSnap = await getDocs(resultsQ);
                    if (!resultsSnap.empty) {
                        const totalScore = resultsSnap.docs.reduce((acc, doc) => acc + (doc.data().accuracy || 0), 0);
                        avgPerformance = Math.round(totalScore / resultsSnap.size);
                    }
                } catch (e) {
                    console.warn("Performance fetch failed (likely missing index):", e);
                }

                // 5. Broadcasts (Announcements)
                let broadcastsData = [];
                try {
                    const announceQ = query(collection(db, "announcements"), where("institutionId", "==", user.uid));
                    const announceSnap = await getDocs(announceQ);
                    // Sort client-side to avoid composite index issues for now
                    broadcastsData = announceSnap.docs
                        .map(d => ({ id: d.id, ...d.data() }))
                        .sort((a: any, b: any) => {
                            const timeA = a.createdAt?.seconds || new Date(a.createdAt).getTime() || 0;
                            const timeB = b.createdAt?.seconds || new Date(b.createdAt).getTime() || 0;
                            return timeB - timeA;
                        })
                        .slice(0, 3);
                } catch(e) {
                    console.error("Broadcasts fetch error", e);
                }
                setBroadcasts(broadcastsData);

                setStats({ 
                    students: studentsCount, 
                    teachers: teachersCount, 
                    batches: batchesCount, 
                    avgPerformance 
                });

            } catch (e) {
                console.error("Dashboard fetch error:", e);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, [user, db]);

    return (
        <div className="w-full max-w-7xl mx-auto animate-content-fade-in p-6">
            <header className="mb-10">
                <h1 className="text-4xl font-thin text-white tracking-tight">
                    Strategic <span className="font-normal text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-400 to-pink-400">Overview</span>
                </h1>
                <p className="text-white/40 font-light mt-2">Institutional health metrics and growth analytics.</p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <StatCard 
                    title="Total Students" 
                    value={loading ? "..." : stats.students} 
                    change="▲ Active" 
                    buttonText="Manage Students" 
                    gradient="from-fuchsia-600 to-pink-600"
                />
                <StatCard 
                    title="Active Teachers" 
                    value={loading ? "..." : stats.teachers} 
                    change="Stable" 
                    buttonText="Manage Faculty" 
                    gradient="from-violet-600 to-purple-600"
                />
                <StatCard 
                    title="Total Batches" 
                    value={loading ? "..." : stats.batches} 
                    change="Optimized" 
                    buttonText="View Batches" 
                    gradient="from-blue-600 to-cyan-600"
                />
                <StatCard 
                    title="Avg Performance" 
                    value={loading ? "..." : `${stats.avgPerformance}%`} 
                    change="▲ Aggregate" 
                    buttonText="Detailed Reports" 
                    gradient="from-teal-500 to-emerald-500"
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-[#0a0c14]/60 backdrop-blur-xl border border-white/10 rounded-[2rem] p-8 shadow-2xl">
                    <h3 className="text-lg font-light text-white mb-6">Enrollment Trajectory (New Students)</h3>
                    {loading ? (
                        <div className="h-48 flex items-center justify-center text-white/30 animate-pulse">Loading trajectory...</div>
                    ) : (
                        <LineChart data={enrollmentData} />
                    )}
                </div>
                
                <div className="lg:col-span-1 bg-[#0a0c14]/60 backdrop-blur-xl border border-white/10 rounded-[2rem] p-8 shadow-2xl relative overflow-hidden flex flex-col">
                    <div className="absolute top-0 right-0 w-40 h-40 bg-pink-600/10 rounded-full blur-[60px]" />
                    <h3 className="text-lg font-light text-white mb-6 relative z-10">Live Broadcasts</h3>
                    
                    <div className="space-y-6 relative z-10 flex-1">
                        {loading ? (
                            <div className="text-white/30 text-sm">Loading...</div>
                        ) : broadcasts.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center text-white/30">
                                <p className="text-sm">No active broadcasts.</p>
                                <p className="text-xs mt-1">Create an announcement to see it here.</p>
                            </div>
                        ) : (
                            broadcasts.map((b, i) => (
                                <div key={b.id || i} className="group">
                                    <p className="font-medium text-white group-hover:text-pink-300 transition-colors line-clamp-2">{b.title || "Announcement"}</p>
                                    <p className="text-xs text-white/40 mt-1">
                                        {b.createdAt?.seconds ? new Date(b.createdAt.seconds * 1000).toLocaleDateString() : 'Recent'} • {b.author || 'Admin'}
                                    </p>
                                </div>
                            ))
                        )}
                    </div>
                    
                    <button className="mt-8 w-full py-3 rounded-xl border border-white/10 text-xs font-bold uppercase tracking-widest hover:bg-white/5 transition-colors text-white/60 hover:text-white">
                        View All
                    </button>
                </div>
            </div>
        </div>
    );
};

export default InstitutionHomePage;