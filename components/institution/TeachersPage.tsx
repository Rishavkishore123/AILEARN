import React, { useState, useEffect } from 'react';
import TeacherReportModal from './TeacherReportModal';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, where, getDocs, addDoc, serverTimestamp, deleteDoc } from '../firebaseConfig';

const CrownIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.582 7.952 12.93a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.616a1 1 0 01.894-1.79l1.599.8L9 4.323V3a1 1 0 011-1z" clipRule="evenodd" /></svg>;
const TrendingUpIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>;

const GenerateTeacherCredsModal = ({ onClose, onSuccess, institutionCode }) => {
    const { user, db } = useAuth();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await addDoc(collection(db, "pre_approved_creds"), {
                email: email.trim().toLowerCase(),
                password: password.trim(),
                role: 'teacher',
                name: name.trim(),
                institutionId: user.uid,
                institutionName: user.displayName || 'Institution',
                institutionCode: institutionCode,
                createdAt: serverTimestamp(),
                createdBy: user.uid
            });
            onSuccess();
            onClose();
        } catch (error) {
            console.error("Error generating teacher credentials:", error);
            alert("Failed to generate credentials.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-[#16193a] border border-white/10 rounded-2xl p-6 w-full max-w-md animate-zoom-in-expand">
                <h2 className="text-xl font-semibold text-white/90 mb-4">Generate Teacher Credentials</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div><label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-1">Teacher Name</label><input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full bg-black/20 p-2 rounded-lg border border-white/20 text-white focus:border-pink-400 outline-none" required /></div>
                    <div><label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-1">Assign Email</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-black/20 p-2 rounded-lg border border-white/20 text-white focus:border-pink-400 outline-none" required /></div>
                    <div><label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-1">Assign Password</label><input type="text" value={password} onChange={e => setPassword(e.target.value)} className="w-full bg-black/20 p-2 rounded-lg border border-white/20 text-white font-mono focus:border-pink-400 outline-none" required /></div>
                    <div className="flex justify-end gap-4 pt-4"><button type="button" onClick={onClose} className="px-4 py-2 text-sm bg-white/10 rounded-lg hover:bg-white/20 text-white">Cancel</button><button type="submit" disabled={loading} className="px-4 py-2 text-sm font-semibold text-white bg-pink-500 rounded-lg hover:bg-pink-600 disabled:bg-gray-500">{loading ? "Generating..." : "Generate"}</button></div>
                </form>
            </div>
        </div>
    );
};

const TeachersPage = () => {
    const { user, db, userProfile } = useAuth();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [teachers, setTeachers] = useState([]);
    const [pendingTeachers, setPendingTeachers] = useState([]);
    const [selectedTeacher, setSelectedTeacher] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchAllData = async () => {
        if (!user || !db) return;
        setLoading(true);
        try {
            // 1. Fetch Teachers
            const qTeachers = query(collection(db, "users"), where("institutionId", "==", user.uid), where("role", "==", "teacher"));
            const teachersSnap = await getDocs(qTeachers);
            const teacherList = teachersSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

            // 2. Fetch ALL Exam Results for this Institution to calculate leaderboard
            const qResults = query(collection(db, "examResults"), where("institutionId", "==", user.uid));
            const resultsSnap = await getDocs(qResults);
            
            // 3. Aggregate Performance
            const teacherPerformance = {}; // { teacherId: { totalAccuracy: 0, count: 0, recentTotal: 0, recentCount: 0 } }
            
            const now = new Date();
            const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

            resultsSnap.docs.forEach(doc => {
                const r = doc.data();
                if (r.teacherId) {
                    if (!teacherPerformance[r.teacherId]) {
                        teacherPerformance[r.teacherId] = { totalAccuracy: 0, count: 0, recentTotal: 0, recentCount: 0 };
                    }
                    
                    const acc = r.accuracy || 0;
                    teacherPerformance[r.teacherId].totalAccuracy += acc;
                    teacherPerformance[r.teacherId].count += 1;

                    // Calculate recent performance for trend/lift
                    const rDate = r.timestamp?.toDate ? r.timestamp.toDate() : new Date(r.timestamp);
                    if (rDate >= sevenDaysAgo) {
                        teacherPerformance[r.teacherId].recentTotal += acc;
                        teacherPerformance[r.teacherId].recentCount += 1;
                    }
                }
            });

            // 4. Merge Data
            const processedTeachers = teacherList.map(t => {
                const perf = teacherPerformance[t.id] || { totalAccuracy: 0, count: 0, recentTotal: 0, recentCount: 0 };
                const avgRating = perf.count > 0 ? Math.round(perf.totalAccuracy / perf.count) : 0;
                
                // Calculate Score Lift (Recent Avg - Overall Avg)
                const recentAvg = perf.recentCount > 0 ? Math.round(perf.recentTotal / perf.recentCount) : 0;
                const scoreLift = (perf.recentCount > 0 && perf.count > 0) ? (recentAvg - avgRating) : 0;

                return {
                    ...t,
                    rating: avgRating,
                    scoreLift: scoreLift,
                    totalTests: perf.count
                };
            });

            // 5. Sort by Rating (Leaderboard Logic)
            processedTeachers.sort((a, b) => b.rating - a.rating);

            setTeachers(processedTeachers);

            // 6. Fetch Pending
            const pendingQ = query(collection(db, "pre_approved_creds"), where("institutionId", "==", user.uid), where("role", "==", "teacher"));
            const pendingSnap = await getDocs(pendingQ);
            setPendingTeachers(pendingSnap.docs.map(d => ({ id: d.id, ...d.data() })));

        } catch (error) {
            console.error("Error fetching teachers:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAllData();
    }, [user, db]);

    return (
        <div className="w-full max-w-7xl mx-auto animate-content-fade-in">
            <header className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-semibold text-white/90">Faculty Leaderboard</h1>
                <button onClick={() => setIsModalOpen(true)} className="px-4 py-2 text-sm font-semibold text-white bg-pink-500 rounded-lg hover:bg-pink-600 transition-colors">+ Add Faculty</button>
            </header>

            {pendingTeachers.length > 0 && (
                <div className="mb-8">
                    <h3 className="text-sm font-bold text-white/50 uppercase tracking-widest mb-3">Pending Activation</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {pendingTeachers.map(pt => (
                            <div key={pt.id} className="bg-[#1a1a2e] border border-pink-500/30 p-4 rounded-xl relative overflow-hidden">
                                <p className="font-bold text-white">{pt.name}</p>
                                <div className="mt-2 space-y-1 text-xs text-white/60">
                                    <p>Email: <span className="text-white select-all">{pt.email}</span></p>
                                    <p>Pass: <span className="text-pink-300 font-mono select-all">{pt.password}</span></p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="card-base card-secondary p-6 min-h-[400px]">
                <h3 className="text-sm font-bold text-white/50 uppercase tracking-widest mb-4">Real-time Performance Rankings</h3>
                {loading ? (
                    <div className="flex justify-center p-10"><div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin"/></div>
                ) : teachers.length === 0 ? (
                    <div className="text-center text-white/40 py-10">No active teachers found.</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-white/10 text-xs text-white/50 uppercase tracking-widest">
                                    <th className="p-3">Rank</th>
                                    <th className="p-3">Faculty Name</th>
                                    <th className="p-3">Subjects</th>
                                    <th className="p-3 text-center">Avg Score</th>
                                    <th className="p-3 text-center">Recent Lift</th>
                                    <th className="p-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {teachers.map((teacher, index) => (
                                    <tr key={teacher.id} className={`group border-b border-white/5 hover:bg-white/5 transition-colors ${index === 0 ? 'bg-gradient-to-r from-yellow-900/10 to-transparent' : ''}`}>
                                        <td className="p-3 font-mono text-white/60">
                                            {index === 0 ? <div className="flex items-center gap-1"><CrownIcon /><span className="text-yellow-400 font-bold">#1</span></div> : `#${index + 1}`}
                                        </td>
                                        <td className="p-3 font-medium text-white">{teacher.name}</td>
                                        <td className="p-3 text-sm text-white/70">{teacher.subjects ? (Array.isArray(teacher.subjects) ? teacher.subjects.join(', ') : teacher.subjects) : 'N/A'}</td>
                                        <td className="p-3 text-center">
                                            <span className={`px-2 py-1 rounded text-xs font-bold ${teacher.rating >= 85 ? 'bg-green-500/20 text-green-300' : teacher.rating >= 70 ? 'bg-blue-500/20 text-blue-300' : 'bg-red-500/20 text-red-300'}`}>
                                                {teacher.rating}%
                                            </span>
                                        </td>
                                        <td className="p-3 text-center text-xs">
                                            {teacher.scoreLift > 0 ? (
                                                <span className="text-green-400 flex items-center justify-center gap-1"><TrendingUpIcon /> +{teacher.scoreLift}%</span>
                                            ) : teacher.scoreLift < 0 ? (
                                                <span className="text-red-400">{teacher.scoreLift}%</span>
                                            ) : (
                                                <span className="text-white/30">-</span>
                                            )}
                                        </td>
                                        <td className="p-3 text-right">
                                            <button onClick={() => setSelectedTeacher(teacher)} className="text-xs text-pink-400 hover:text-white underline font-medium">View Report</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
            {isModalOpen && <GenerateTeacherCredsModal onClose={() => setIsModalOpen(false)} onSuccess={fetchAllData} institutionCode={userProfile.institutionCode} />}
            {selectedTeacher && <TeacherReportModal teacher={selectedTeacher} onClose={() => setSelectedTeacher(null)} />}
        </div>
    );
};

export default TeachersPage;