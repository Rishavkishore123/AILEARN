
import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, where, getDocs, addDoc, doc, updateDoc, serverTimestamp, deleteDoc } from '../firebaseConfig';
import StudentReportModal from './StudentReportModal';
import BatchReportModal from './BatchReportModal';

const BackIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>;
const CrownIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-yellow-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.582 7.952 12.93a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.616a1 1 0 01.894-1.79l1.599.8L9 4.323V3a1 1 0 011-1z" clipRule="evenodd" /></svg>;
const AlertIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-red-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M8.257 3.099c.636-1.21 2.27-1.21 2.906 0l4.257 8.122c.636 1.21-.24 2.779-1.453 2.779H5.453c-1.213 0-2.09-1.568-1.453-2.779l4.257-8.122zM10 14a1 1 0 11-2 0 1 1 0 012 0zm-1-7a1 1 0 00-1 1v2a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>;

const levels = {
    'NEET': ['11th', '12th', 'Dropper'],
    'JEE': ['11th', '12th', 'Dropper'],
    'Foundation': ['Class 8', 'Class 9', 'Class 10'],
};

// --- COMPONENT: CREATE BATCH MODAL ---
const CreateBatchModal = ({ onClose, onBatchCreated }) => {
    const { user, userProfile, db } = useAuth();
    const [course, setCourse] = useState('NEET');
    const [level, setLevel] = useState('');
    const [batchName, setBatchName] = useState('');
    const [subject, setSubject] = useState('Physics');
    const [isCreating, setIsCreating] = useState(false);

    const levelOptions = useMemo(() => levels[course] || [], [course]);

    useEffect(() => { setLevel(''); }, [course]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const combinedClassName = `${level}${batchName ? ` - ${batchName}` : ''}`;
        if (!level || !user) { alert("Please select a class level."); return; }
        setIsCreating(true);
        try {
            const batchCode = Math.random().toString(36).substring(2, 8).toUpperCase();
            const newBatch = {
                course, className: combinedClassName, subject, teacherId: user.uid,
                institutionId: userProfile.institutionId, createdAt: serverTimestamp(), batchCode
            };
            const docRef = await addDoc(collection(db, "batches"), newBatch);
            onBatchCreated({ id: docRef.id, ...newBatch });
            onClose();
        } catch (error) { console.error("Error creating batch:", error); alert("Failed to create batch."); } finally { setIsCreating(false); }
    };

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-[#16193a] border border-white/10 rounded-2xl p-6 w-full max-w-md animate-zoom-in-expand">
                <h2 className="text-xl font-semibold text-white/90 mb-4">Create New Batch</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div><label className="block text-sm text-white/70 mb-1">Course/Exam</label><select value={course} onChange={e => setCourse(e.target.value)} className="w-full bg-black/20 p-2 rounded-lg border border-white/20 text-white"><option>NEET</option><option>JEE</option><option>Foundation</option></select></div>
                    <div><label className="block text-sm text-white/70 mb-1">Class Level</label><select value={level} onChange={e => setLevel(e.target.value)} required className="w-full bg-black/20 p-2 rounded-lg border border-white/20 text-white"><option value="">Select Level</option>{levelOptions.map(l => <option key={l} value={l}>{l}</option>)}</select></div>
                    <div><label className="block text-sm text-white/70 mb-1">Batch Name / Section (Optional)</label><input type="text" value={batchName} onChange={e => setBatchName(e.target.value)} placeholder="e.g., Alpha, Weekend" className="w-full bg-black/20 p-2 rounded-lg border border-white/20 text-white" /></div>
                    <div><label className="block text-sm text-white/70 mb-1">Primary Subject</label><select value={subject} onChange={e => setSubject(e.target.value)} className="w-full bg-black/20 p-2 rounded-lg border border-white/20 text-white"><option>Physics</option><option>Chemistry</option><option>Biology</option><option>Mathematics</option></select></div>
                    <div className="flex justify-end gap-4 pt-4"><button type="button" onClick={onClose} className="px-4 py-2 text-sm bg-white/10 rounded-lg hover:bg-white/20 text-white">Cancel</button><button type="submit" disabled={isCreating} className="px-4 py-2 text-sm font-semibold text-white bg-pink-500 rounded-lg hover:bg-pink-600 disabled:bg-gray-500">{isCreating ? "Creating..." : "Create Batch"}</button></div>
                </form>
            </div>
        </div>
    );
};

// --- COMPONENT: BATCH DETAIL VIEW ---
const BatchDetailPage = ({ batch, onBack }) => {
    const { db, userProfile } = useAuth();
    const [students, setStudents] = useState([]);
    const [requests, setRequests] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);

    const refreshData = async () => {
        setIsLoading(true);
        try {
            // 1. Fetch Students
            const qStudents = query(collection(db, "users"), where("batchId", "==", batch.id));
            const snapStudents = await getDocs(qStudents);
            const studentList = snapStudents.docs.map(d => ({ uid: d.id, ...d.data() }));

            // 2. Fetch Requests
            const qRequests = query(collection(db, "batch_join_requests"), where("batchId", "==", batch.id));
            const snapRequests = await getDocs(qRequests);
            setRequests(snapRequests.docs.map(d => ({ id: d.id, ...d.data() })));

            // 3. PERFORMANCE LOGIC: Fetch all results for these students
            // Optimization: If batchId exists in examResults (added recently), query by that.
            // Else, fallback to querying by studentIds (chunked)
            let performanceMap = {}; 
            
            if (studentList.length > 0) {
                // Try query by batchId first (efficient)
                const qResults = query(collection(db, "examResults"), where("batchId", "==", batch.id));
                const snapResults = await getDocs(qResults);
                
                snapResults.docs.forEach(doc => {
                    const r = doc.data();
                    if (!performanceMap[r.studentId]) performanceMap[r.studentId] = { total: 0, count: 0 };
                    performanceMap[r.studentId].total += (r.accuracy || 0);
                    performanceMap[r.studentId].count++;
                });
            }

            // Merge stats into students
            const processedStudents = studentList.map(s => {
                const stats = performanceMap[s.uid] || { total: 0, count: 0 };
                const avg = stats.count > 0 ? Math.round(stats.total / stats.count) : 0;
                return { ...s, avgScore: avg, testsTaken: stats.count };
            });

            // Sort by performance desc
            processedStudents.sort((a, b) => b.avgScore - a.avgScore);
            setStudents(processedStudents);

        } catch (e) { console.error(e); } finally { setIsLoading(false); }
    };

    useEffect(() => { refreshData(); }, [batch]);

    const handleAcceptRequest = async (req) => {
        try {
            await updateDoc(doc(db, "users", req.studentId), { batchId: batch.id, institutionId: userProfile.institutionId, institutionName: userProfile.institutionName });
            await deleteDoc(doc(db, "batch_join_requests", req.id));
            refreshData();
        } catch (e) { console.error("Accept error:", e); alert("Failed to accept student."); }
    };

    const handleRejectRequest = async (reqId) => { if(confirm("Reject request?")) { await deleteDoc(doc(db, "batch_join_requests", reqId)); refreshData(); } };

    // Separate lists
    const topPerformers = students.filter(s => s.avgScore >= 70);
    const atRiskStudents = students.filter(s => s.avgScore > 0 && s.avgScore < 50);
    const midRange = students.filter(s => s.avgScore >= 50 && s.avgScore < 70);
    const noDataStudents = students.filter(s => s.testsTaken === 0);

    return (
        <div className="p-4 md:p-6 w-full max-w-4xl mx-auto animate-slide-in-up pb-32">
            {isReportModalOpen && <BatchReportModal batch={batch} onClose={() => setIsReportModalOpen(false)} />}
            {selectedStudent && <StudentReportModal student={selectedStudent} onClose={() => setSelectedStudent(null)} />}
            <header className="mb-6">
                <button onClick={onBack} className="flex items-center gap-2 text-white/50 hover:text-white transition-colors mb-4 text-xs font-bold uppercase tracking-widest"><BackIcon /> Back to Batches</button>
                <div className="flex justify-between items-start">
                    <div><h1 className="text-2xl font-semibold text-white/90">{batch.course} - {batch.className}</h1><p className="text-white/60">{batch.subject}</p></div>
                    <div className="text-right bg-white/5 px-4 py-2 rounded-xl border border-white/10"><p className="text-[10px] text-white/40 uppercase tracking-widest font-bold">Join Code</p><p className="text-2xl font-mono text-teal-400 font-bold tracking-wider select-all cursor-pointer" onClick={() => navigator.clipboard.writeText(batch.batchCode)}>{batch.batchCode}</p></div>
                </div>
            </header>

            {requests.length > 0 && (
                <div className="mb-6 bg-amber-900/20 border border-amber-500/30 rounded-2xl p-6">
                    <h3 className="font-bold text-amber-400 mb-4 flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>Pending Requests ({requests.length})</h3>
                    <div className="space-y-2">{requests.map(req => (<div key={req.id} className="flex justify-between items-center bg-black/20 p-3 rounded-lg"><div><p className="text-sm font-bold text-white">{req.studentName}</p><p className="text-xs text-white/50">{req.studentEmail}</p></div><div className="flex gap-2"><button onClick={() => handleRejectRequest(req.id)} className="px-3 py-1 text-xs font-bold text-red-400 bg-red-500/10 rounded hover:bg-red-500/20">Reject</button><button onClick={() => handleAcceptRequest(req)} className="px-3 py-1 text-xs font-bold text-green-400 bg-green-500/10 rounded hover:bg-green-500/20">Accept</button></div></div>))}</div>
                </div>
            )}

            <div className="bg-gradient-to-r from-teal-900/50 to-indigo-900/50 border border-teal-500/30 rounded-2xl p-6 mb-6 flex flex-col sm:flex-row justify-between items-center gap-4">
                <div><h3 className="font-semibold text-lg text-teal-200">Batch Performance Analysis</h3><p className="text-xs text-white/60 mt-1">AI-generated overview of this batch.</p></div>
                <button onClick={() => setIsReportModalOpen(true)} className="w-full sm:w-auto px-5 py-2 text-sm font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-500 transition-colors">Generate Report</button>
            </div>

            {isLoading ? <p className="text-sm text-white/50 text-center">Calculating performance metrics...</p> : (
                <div className="space-y-6">
                    {/* LEADERBOARD */}
                    {topPerformers.length > 0 && (
                        <div className="bg-green-900/10 border border-green-500/20 rounded-2xl p-4">
                            <h3 className="text-green-400 font-bold mb-3 flex items-center gap-2 text-sm uppercase tracking-wider"><CrownIcon /> Leaderboard (Top 70%+)</h3>
                            {topPerformers.map((s, i) => (
                                <div key={s.uid} className="flex justify-between items-center p-3 hover:bg-white/5 rounded-lg border-b border-white/5 last:border-0 cursor-pointer" onClick={() => setSelectedStudent(s)}>
                                    <div className="flex items-center gap-3"><span className="text-xs font-bold text-green-500/50 w-4">#{i+1}</span><p className="text-sm font-bold text-white">{s.name}</p></div>
                                    <span className="text-sm font-bold text-green-400">{s.avgScore}%</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* AT RISK */}
                    {atRiskStudents.length > 0 && (
                        <div className="bg-red-900/10 border border-red-500/20 rounded-2xl p-4">
                            <h3 className="text-red-400 font-bold mb-3 flex items-center gap-2 text-sm uppercase tracking-wider"><AlertIcon /> Students At Risk (&lt;50%)</h3>
                            {atRiskStudents.map(s => (
                                <div key={s.uid} className="flex justify-between items-center p-3 hover:bg-white/5 rounded-lg border-b border-white/5 last:border-0 cursor-pointer" onClick={() => setSelectedStudent(s)}>
                                    <p className="text-sm font-medium text-white">{s.name}</p>
                                    <span className="text-sm font-bold text-red-400">{s.avgScore}%</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* REST OF STUDENTS */}
                    <div className="bg-[#0a0c14]/60 border border-white/10 rounded-2xl p-4">
                        <h3 className="text-white/60 font-bold mb-3 text-sm uppercase tracking-wider">All Students</h3>
                        {students.length > 0 ? students.map(s => (
                            <div key={s.uid} className="flex justify-between items-center p-3 hover:bg-white/5 rounded-lg border-b border-white/5 last:border-0 cursor-pointer" onClick={() => setSelectedStudent(s)}>
                                <p className="text-sm font-medium text-white/90">{s.name}</p>
                                <div className="text-right">
                                    {s.testsTaken > 0 ? <span className={`text-sm font-bold ${s.avgScore >= 70 ? 'text-green-400' : s.avgScore >= 50 ? 'text-yellow-400' : 'text-red-400'}`}>{s.avgScore}%</span> : <span className="text-xs text-white/30">No Data</span>}
                                    <p className="text-[9px] text-white/30">{s.testsTaken} Tests</p>
                                </div>
                            </div>
                        )) : <p className="text-sm text-center text-white/40 py-4">No students enrolled.</p>}
                    </div>
                </div>
            )}
        </div>
    );
};

const BatchesPage = () => {
    const { user, db } = useAuth();
    const [allBatches, setAllBatches] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedBatch, setSelectedBatch] = useState(null);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

    useEffect(() => {
        const fetchBatches = async () => {
            if (!user) return;
            setIsLoading(true);
            try {
                const q = query(collection(db, "batches"), where("teacherId", "==", user.uid));
                const snap = await getDocs(q);
                setAllBatches(snap.docs.map(d => ({ id: d.id, ...d.data() })));
            } catch (error) { console.error("Error fetching batches: ", error); } finally { setIsLoading(false); }
        };
        fetchBatches();
    }, [user, db]);

    if (selectedBatch) return <BatchDetailPage batch={selectedBatch} onBack={() => setSelectedBatch(null)} />;

    return (
        <div className="p-4 md:p-6 w-full max-w-4xl mx-auto animate-content-fade-in">
            {isCreateModalOpen && <CreateBatchModal onClose={() => setIsCreateModalOpen(false)} onBatchCreated={(newBatch) => setAllBatches(prev => [newBatch, ...prev])} />}
            <header className="flex justify-between items-center mb-8">
                <h1 className="text-3xl md:text-4xl font-thin text-white/90">Manage Batches</h1>
                <button onClick={() => setIsCreateModalOpen(true)} className="px-4 py-2 text-sm font-semibold text-white bg-pink-500 rounded-lg hover:bg-pink-600 transition-colors">+ New Batch</button>
            </header>

            {isLoading ? <div className="text-center text-white/50">Loading batches...</div> : allBatches.length === 0 ? (
                <div className="text-center py-20 bg-white/5 rounded-2xl border border-dashed border-white/10">
                    <h3 className="font-semibold text-white">No batches created yet.</h3>
                    <p className="text-sm text-white/50 mt-1">Click "+ New Batch" to get started.</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {allBatches.map((batch, index) => (
                        <button key={batch.id} onClick={() => setSelectedBatch(batch)} className="w-full text-left bg-[#16193a]/80 border border-violet-500/20 rounded-2xl p-4 animate-slide-in-up hover:bg-violet-500/10 transition-colors relative overflow-hidden group" style={{ animationDelay: `${index * 50}ms`}}>
                            <h3 className="text-lg font-bold text-violet-300 group-hover:text-white transition-colors">{batch.course} - {batch.className}</h3>
                            <p className="text-sm text-white/70">{batch.subject}</p>
                            <span className="absolute top-4 right-4 bg-white/5 text-white/30 text-[10px] font-mono px-2 py-1 rounded group-hover:bg-white/10">{batch.batchCode}</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};
export default BatchesPage;
