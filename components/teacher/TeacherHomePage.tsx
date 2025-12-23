
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, where, getDocs, doc, updateDoc, deleteDoc } from '../firebaseConfig';

// Standard component prop typing
const StatCard = ({ title, value, subtext, gradient, onClick }) => (
    <div 
        onClick={onClick}
        className={`group relative overflow-hidden rounded-[1.5rem] p-1 shadow-lg transition-all duration-300 ${onClick ? 'cursor-pointer hover:-translate-y-1 hover:shadow-2xl' : ''}`}
    >
        <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-20 group-hover:opacity-30 transition-opacity`} />
        <div className="relative h-full bg-[#0a0c14]/80 backdrop-blur-xl rounded-[1.4rem] p-6 border border-white/5 flex flex-col justify-between">
            <div>
                <p className="text-xs text-white/50 uppercase tracking-widest font-bold mb-2">{title}</p>
                <p className="text-4xl font-thin text-white tracking-tight">{value}</p>
            </div>
            <p className="text-xs text-white/40 mt-4 flex items-center gap-2">
                <span className={`w-1.5 h-1.5 rounded-full ${parseInt(value) > 0 && title === 'Pending Tasks' ? 'bg-red-500 animate-pulse' : 'bg-white/50'}`} /> 
                {subtext}
            </p>
        </div>
    </div>
);

const LoadingSkeleton = () => (
    <div className="group relative overflow-hidden rounded-[1.5rem] p-1 shadow-lg bg-[#0a0c14]/80 border border-white/5 animate-pulse">
        <div className="relative h-full rounded-[1.4rem] p-6 flex flex-col justify-between">
            <div>
                <div className="h-4 bg-white/10 rounded w-3/4 mb-4"></div>
                <div className="h-10 bg-white/10 rounded w-1/2"></div>
            </div>
            <div className="h-4 bg-white/10 rounded w-1/2 mt-4"></div>
        </div>
    </div>
);

const CreateQuizBanner = ({ onClick }) => (
    <button onClick={onClick} className="group w-full text-left bg-gradient-to-r from-teal-900/50 to-emerald-900/50 border border-teal-500/30 rounded-2xl p-6 flex flex-col sm:flex-row justify-between items-center gap-4 hover:border-teal-400/50 transition-all hover:scale-[1.01] shadow-lg">
        <div>
            <h3 className="font-semibold text-lg text-teal-200">Generate a Daily AI Quiz</h3>
            <p className="text-xs text-white/60 mt-1">Create high-quality quizzes in seconds from text, PDFs, or video links.</p>
        </div>
        <div className="w-full sm:w-auto flex-shrink-0 px-5 py-2 text-sm font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-500 transition-colors flex items-center justify-center gap-2">
            Create Now
        </div>
    </button>
);

// --- MODALS ---

const PendingRequestsModal = ({ requests, onClose, onRefresh }) => {
    const { db, userProfile } = useAuth();
    
    const handleAction = async (req, action) => {
        try {
            if (action === 'accept') {
                await updateDoc(doc(db, "users", req.studentId), { 
                    batchId: req.batchId, 
                    institutionId: userProfile.institutionId || req.institutionId, 
                    institutionName: userProfile.institutionName 
                });
            }
            await deleteDoc(doc(db, "batch_join_requests", req.id));
            onRefresh();
        } catch (e) {
            console.error("Action failed:", e);
            alert("Failed to process request.");
        }
    };

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[200] p-4 animate-fade-in">
            <div className="bg-[#16193a] border border-white/10 rounded-2xl w-full max-w-md animate-zoom-in-expand overflow-hidden flex flex-col max-h-[80vh]">
                <div className="p-5 border-b border-white/10 flex justify-between items-center">
                    <h3 className="text-lg font-bold text-white">Pending Requests</h3>
                    <button onClick={onClose} className="text-white/50 hover:text-white">&times;</button>
                </div>
                <div className="p-5 overflow-y-auto custom-scrollbar space-y-3">
                    {requests.length === 0 ? (
                        <p className="text-center text-white/40 text-sm py-4">No pending requests.</p>
                    ) : (
                        requests.map(req => (
                            <div key={req.id} className="bg-black/20 p-4 rounded-xl border border-white/5">
                                <div className="mb-3">
                                    <p className="text-sm font-bold text-white">{req.studentName}</p>
                                    <p className="text-xs text-white/50">{req.studentEmail}</p>
                                    <p className="text-xs text-teal-300 mt-1">Requesting: {req.batchName}</p>
                                </div>
                                <div className="flex gap-2">
                                    <button onClick={() => handleAction(req, 'accept')} className="flex-1 py-2 bg-green-500/20 text-green-400 text-xs font-bold rounded-lg hover:bg-green-500/30 transition-colors">Accept</button>
                                    <button onClick={() => handleAction(req, 'reject')} className="flex-1 py-2 bg-red-500/20 text-red-400 text-xs font-bold rounded-lg hover:bg-red-500/30 transition-colors">Reject</button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

const LeaderboardModal = ({ students, onClose }) => (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[200] p-4 animate-fade-in">
        <div className="bg-[#16193a] border border-white/10 rounded-2xl w-full max-w-md animate-zoom-in-expand overflow-hidden flex flex-col max-h-[80vh]">
            <div className="p-5 border-b border-white/10 flex justify-between items-center bg-gradient-to-r from-violet-900/20 to-transparent">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.582 7.952 12.93a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.616a1 1 0 01.894-1.79l1.599.8L9 4.323V3a1 1 0 011-1z" clipRule="evenodd" /></svg>
                    Global Leaderboard
                </h3>
                <button onClick={onClose} className="text-white/50 hover:text-white">&times;</button>
            </div>
            <div className="p-2 overflow-y-auto custom-scrollbar">
                {students.length === 0 ? (
                    <p className="text-center text-white/40 text-sm py-8">No student performance data yet.</p>
                ) : (
                    <table className="w-full text-left text-sm">
                        <thead className="text-white/40 text-xs uppercase tracking-wider border-b border-white/5">
                            <tr>
                                <th className="p-3">Rank</th>
                                <th className="p-3">Student</th>
                                <th className="p-3 text-right">Avg Score</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {students.map((s, i) => (
                                <tr key={s.id} className="hover:bg-white/5 transition-colors">
                                    <td className="p-3 font-mono text-white/50">#{i + 1}</td>
                                    <td className="p-3 font-medium text-white">{s.name}</td>
                                    <td className={`p-3 text-right font-bold ${s.avgScore >= 80 ? 'text-green-400' : s.avgScore >= 60 ? 'text-teal-400' : 'text-white/70'}`}>{s.avgScore}%</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    </div>
);

const TeacherHomePage = ({ setActiveTab }) => {
    const { user, db } = useAuth();
    const [stats, setStats] = useState({ batchCount: 0, studentCount: 0 });
    const [recentBatches, setRecentBatches] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    
    const [pendingRequests, setPendingRequests] = useState([]);
    const [showPendingModal, setShowPendingModal] = useState(false);
    const [leaderboardData, setLeaderboardData] = useState([]);
    const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);

    const fetchData = async () => {
        if (!user || !db) {
            setIsLoading(false);
            return;
        }
        setIsLoading(true);
        try {
            const allBatchesQuery = query(collection(db, "batches"), where("teacherId", "==", user.uid));
            const allBatchesSnapshot = await getDocs(allBatchesQuery);
            const allBatches = allBatchesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

            // Fix: Added safety check for createdAt before accessing seconds
            allBatches.sort((a, b) => ((b as any).createdAt?.seconds || 0) - ((a as any).createdAt?.seconds || 0));
            setRecentBatches(allBatches.slice(0, 3));

            const batchIds = allBatches.map(batch => batch.id);
            let studentCount = 0;
            if (batchIds.length > 0) {
                for (let i = 0; i < batchIds.length; i += 30) {
                    const batchIdChunk = batchIds.slice(i, i + 30);
                    if (batchIdChunk.length > 0) {
                        const studentsQuery = query(collection(db, "users"), where("batchId", "in", batchIdChunk));
                        const studentsSnapshot = await getDocs(studentsQuery);
                        studentCount += studentsSnapshot.size;
                    }
                }
            }
            setStats({ batchCount: allBatches.length, studentCount });

            const requestsQuery = query(collection(db, "batch_join_requests"), where("teacherId", "==", user.uid));
            const requestsSnapshot = await getDocs(requestsQuery);
            setPendingRequests(requestsSnapshot.docs.map(d => ({ id: d.id, ...d.data() })));

            if (batchIds.length > 0) {
                const resultsQuery = query(collection(db, "examResults"), where("teacherId", "==", user.uid));
                const resultsSnap = await getDocs(resultsQuery);
                
                const studentScores = {};
                resultsSnap.forEach(doc => {
                    const r = doc.data();
                    if (!studentScores[r.studentId]) studentScores[r.studentId] = { name: r.studentName, total: 0, count: 0 };
                    studentScores[r.studentId].total += r.accuracy || 0;
                    studentScores[r.studentId].count += 1;
                });

                const lb = Object.entries(studentScores).map(([id, data]: [string, any]) => ({
                    id,
                    name: data.name || 'Unknown',
                    avgScore: Math.round(data.total / data.count)
                })).sort((a, b) => b.avgScore - a.avgScore).slice(0, 50);
                
                setLeaderboardData(lb);
            }

        } catch (error) {
            console.error("Error fetching homepage data:", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [user, db]);

    return (
        <div className="p-6 w-full max-w-6xl mx-auto animate-content-fade-in">
            {showPendingModal && (
                <PendingRequestsModal 
                    requests={pendingRequests} 
                    onClose={() => setShowPendingModal(false)} 
                    onRefresh={fetchData}
                />
            )}
            {showLeaderboardModal && (
                <LeaderboardModal 
                    students={leaderboardData} 
                    onClose={() => setShowLeaderboardModal(false)} 
                />
            )}

            <header className="mb-10 flex flex-col gap-2">
                <h1 className="text-4xl font-thin text-white tracking-tight">
                    Teacher <span className="font-normal text-transparent bg-clip-text bg-gradient-to-r from-violet-300 to-indigo-300">Command Center</span>
                </h1>
                <p className="text-white/40 font-light">Real-time academic oversight and streamlined content creation.</p>
            </header>

            <div className="mb-10">
                 <CreateQuizBanner onClick={() => setActiveTab('create')} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                {isLoading ? (
                    <><LoadingSkeleton /><LoadingSkeleton /><LoadingSkeleton /></>
                ) : (
                    <>
                        <StatCard 
                            title="Active Batches" 
                            value={stats.batchCount} 
                            subtext="Manage Batches" 
                            gradient="from-violet-500 to-indigo-600"
                            onClick={() => setActiveTab('batches')}
                        />
                        <StatCard 
                            title="Total Students" 
                            value={stats.studentCount} 
                            subtext="Global Leaderboard" 
                            gradient="from-fuchsia-600 to-pink-600"
                            onClick={() => setShowLeaderboardModal(true)}
                        />
                        <StatCard 
                            title="Pending Requests" 
                            value={pendingRequests.length} 
                            subtext={pendingRequests.length > 0 ? "Review Requests" : "All Caught Up"} 
                            gradient="from-amber-600 to-orange-600"
                            onClick={() => setShowPendingModal(true)}
                        />
                    </>
                )}
            </div>

            <div className="grid grid-cols-1 gap-6">
                <div className="bg-[#0a0c14]/60 border border-white/10 rounded-[1.5rem] p-6">
                    <h3 className="text-lg font-light text-white mb-6">Recent Batches</h3>
                    {isLoading ? (
                        <div className="space-y-4">
                            <div className="h-16 bg-white/5 rounded-xl animate-pulse" />
                            <div className="h-16 bg-white/5 rounded-xl animate-pulse" />
                        </div>
                    ) : recentBatches.length === 0 ? (
                        <p className="text-white/40 text-sm">No batches created yet.</p>
                    ) : (
                        <div className="space-y-4">
                            {recentBatches.map(batch => (
                                <div key={batch.id} className="flex justify-between items-center p-4 bg-white/5 rounded-xl border border-white/5">
                                    <div>
                                        <h4 className="font-semibold text-white">{batch.course} - {batch.className}</h4>
                                        <p className="text-xs text-white/50">{batch.subject}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs font-mono text-white/30 bg-black/20 px-2 py-1 rounded">Code: {batch.batchCode}</p>
                                    </div>
                                </div>
                            ))}
                            <button onClick={() => setActiveTab('batches')} className="w-full text-center text-xs text-white/40 hover:text-white mt-4 transition-colors uppercase tracking-widest font-bold">
                                View All Batches
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default TeacherHomePage;
