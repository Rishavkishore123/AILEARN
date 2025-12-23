import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, where, getDocs, addDoc, doc, updateDoc, serverTimestamp, deleteDoc, getDoc } from '../firebaseConfig';
import StudentReportModal from '../teacher/StudentReportModal';
import TeacherReportModal from './TeacherReportModal';
import BatchReportModal from '../teacher/BatchReportModal';

const BackIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>;

const levels = {
    'NEET': ['11th', '12th', 'Dropper'],
    'JEE': ['11th', '12th', 'Dropper'],
    'Foundation': ['Class 8', 'Class 9', 'Class 10'],
};

// --- COMPONENT: CREATE BATCH MODAL ---
const CreateBatchModal = ({ onClose, onBatchCreated }) => {
    const { user, db } = useAuth();
    const [course, setCourse] = useState('NEET');
    const [level, setLevel] = useState('');
    const [batchName, setBatchName] = useState('');
    const [subject, setSubject] = useState('Physics');
    const [selectedTeacherId, setSelectedTeacherId] = useState('');
    const [teachers, setTeachers] = useState([]);
    const [isCreating, setIsCreating] = useState(false);

    const levelOptions = useMemo(() => levels[course] || [], [course]);

    useEffect(() => { setLevel(''); }, [course]);

    useEffect(() => {
        const fetchTeachers = async () => {
            if (!db || !user) return;
            try {
                const loadedTeachers = [];
                const qActive = query(collection(db, "users"), where("institutionId", "==", user.uid), where("role", "==", "teacher"));
                const snapActive = await getDocs(qActive);
                snapActive.docs.forEach(d => loadedTeachers.push({ id: d.id, ...d.data(), status: 'Active' }));
                
                const qPending = query(collection(db, "pre_approved_creds"), where("institutionId", "==", user.uid), where("role", "==", "teacher"));
                const snapPending = await getDocs(qPending);
                snapPending.docs.forEach(d => loadedTeachers.push({ id: d.id, ...d.data(), status: 'Pending' })); // Duplicates handled by UI choice usually, simplified here
                
                setTeachers(loadedTeachers);
            } catch (e) { console.error(e); }
        };
        fetchTeachers();
    }, [db, user]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const combinedClassName = `${level}${batchName ? ` - ${batchName}` : ''}`;
        if (!level || !user || !selectedTeacherId) { alert("Please fill all fields."); return; }
        
        const teacherObj = teachers.find(t => t.id === selectedTeacherId);
        setIsCreating(true);
        try {
            const batchCode = Math.random().toString(36).substring(2, 8).toUpperCase();
            const newBatch = {
                course, className: combinedClassName, subject,
                teacherId: selectedTeacherId, teacherName: teacherObj?.name || 'Unknown', teacherEmail: teacherObj?.email,
                institutionId: user.uid, createdAt: serverTimestamp(), batchCode
            };
            const docRef = await addDoc(collection(db, "batches"), newBatch);
            onBatchCreated({ id: docRef.id, ...newBatch });
            onClose();
        } catch (error) { console.error(error); alert("Failed."); } finally { setIsCreating(false); }
    };

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-[#16193a] border border-white/10 rounded-2xl p-6 w-full max-w-md animate-zoom-in-expand">
                <h2 className="text-xl font-semibold text-white/90 mb-4">Create New Batch</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div><label className="block text-sm text-white/70 mb-1">Course</label><select value={course} onChange={e => setCourse(e.target.value)} className="w-full bg-black/20 p-2 rounded-lg border border-white/20 text-white"><option>NEET</option><option>JEE</option><option>Foundation</option></select></div>
                    <div><label className="block text-sm text-white/70 mb-1">Level</label><select value={level} onChange={e => setLevel(e.target.value)} required className="w-full bg-black/20 p-2 rounded-lg border border-white/20 text-white"><option value="">Select Level</option>{levelOptions.map(l => <option key={l} value={l}>{l}</option>)}</select></div>
                    <div><label className="block text-sm text-white/70 mb-1">Batch Name</label><input type="text" value={batchName} onChange={e => setBatchName(e.target.value)} placeholder="e.g. Alpha" className="w-full bg-black/20 p-2 rounded-lg border border-white/20 text-white" /></div>
                    <div><label className="block text-sm text-white/70 mb-1">Subject</label><select value={subject} onChange={e => setSubject(e.target.value)} className="w-full bg-black/20 p-2 rounded-lg border border-white/20 text-white"><option>Physics</option><option>Chemistry</option><option>Biology</option><option>Maths</option></select></div>
                    <div><label className="block text-sm text-white/70 mb-1">Teacher</label><select value={selectedTeacherId} onChange={e => setSelectedTeacherId(e.target.value)} required className="w-full bg-black/20 p-2 rounded-lg border border-white/20 text-white"><option value="">Select Teacher</option>{teachers.map(t => <option key={t.id} value={t.id}>{t.name} {t.status === 'Pending' ? '(Pending)' : ''}</option>)}</select></div>
                    <div className="flex justify-end gap-4 pt-4"><button type="button" onClick={onClose} className="px-4 py-2 text-sm bg-white/10 rounded-lg text-white">Cancel</button><button type="submit" disabled={isCreating} className="px-4 py-2 text-sm font-semibold text-white bg-pink-500 rounded-lg">{isCreating ? "Creating..." : "Create"}</button></div>
                </form>
            </div>
        </div>
    );
};

const BatchDetailPage = ({ batch, onBack }) => {
    const { db, user } = useAuth();
    const [students, setStudents] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [showBatchReport, setShowBatchReport] = useState(false);

    useEffect(() => {
        const fetchStudents = async () => {
            setIsLoading(true);
            try {
                const q = query(collection(db, "users"), where("batchId", "==", batch.id));
                const snap = await getDocs(q);
                setStudents(snap.docs.map(d => ({ uid: d.id, ...d.data() })));
            } catch (e) { console.error(e); } finally { setIsLoading(false); }
        };
        fetchStudents();
    }, [batch]);

    return (
        <div className="w-full max-w-4xl mx-auto animate-slide-in-up">
            {selectedStudent && <StudentReportModal student={selectedStudent} onClose={() => setSelectedStudent(null)} />}
            {showBatchReport && <BatchReportModal batch={batch} onClose={() => setShowBatchReport(false)} />}
            
            <header className="mb-6">
                <button onClick={onBack} className="flex items-center gap-2 text-white/50 hover:text-white transition-colors mb-4 text-xs font-bold uppercase tracking-widest"><BackIcon /> Back to Batches</button>
                <div className="flex justify-between items-start">
                    <div>
                        <h1 className="text-2xl font-semibold text-white/90">{batch.course} - {batch.className}</h1>
                        <p className="text-white/60 text-sm mt-1">Teacher: <span className="text-white">{batch.teacherName || 'Unknown'}</span></p>
                    </div>
                    <div className="flex gap-2">
                        <div className="text-right bg-white/5 px-4 py-2 rounded-xl border border-white/10">
                            <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold">Code</p>
                            <p className="text-xl font-mono text-pink-400 font-bold">{batch.batchCode}</p>
                        </div>
                    </div>
                </div>
            </header>

            <div className="flex justify-end mb-4">
                 <button onClick={() => setShowBatchReport(true)} className="px-4 py-2 bg-gradient-to-r from-teal-600 to-emerald-600 rounded-lg text-sm font-bold text-white shadow-lg hover:scale-105 transition-transform flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M2 10a8 8 0 018-8v8h8a8 8 0 11-16 0z" /><path d="M12 2.252A8.014 8.014 0 0117.748 8H12V2.252z" /></svg>
                    Generate Batch Report
                 </button>
            </div>

            <div className="card-base card-secondary p-6">
                <h3 className="font-semibold mb-3 text-white/90">{students.length} Student(s)</h3>
                {isLoading ? <p className="text-sm text-white/50">Loading...</p> : (
                    <div className="space-y-2">
                        {students.length > 0 ? students.map(s => (
                            <div key={s.uid} className="flex justify-between items-center bg-white/5 p-3 rounded-lg hover:bg-white/10 transition-colors">
                                <p className="font-medium text-white/90 text-sm">{s.name}</p>
                                <button onClick={() => setSelectedStudent(s)} className="text-xs text-violet-300 hover:text-violet-200 underline">View Report</button>
                            </div>
                        )) : <p className="text-sm text-center text-white/40 py-4">No students enrolled yet.</p>}
                    </div>
                )}
            </div>
        </div>
    );
};

const BatchesPage = () => {
    const { user, db } = useAuth();
    const [batches, setBatches] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedBatch, setSelectedBatch] = useState(null);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    
    // NEW: State for showing teacher report from the batch card
    const [teacherForReport, setTeacherForReport] = useState(null);

    useEffect(() => {
        if (!user || !db) return;
        const fetchBatches = async () => {
            setIsLoading(true);
            try {
                const q = query(collection(db, "batches"), where("institutionId", "==", user.uid));
                const snap = await getDocs(q);
                const batchList = [];
                // Enrich with teacher names if missing (though CreateBatchModal now adds it)
                for (const d of snap.docs) {
                    const data = d.data();
                    let tName = data.teacherName;
                    if (!tName && data.teacherId) {
                        try {
                            const tSnap = await getDoc(doc(db, "users", data.teacherId));
                            if (tSnap.exists()) tName = tSnap.data().name;
                        } catch(e){}
                    }
                    batchList.push({ id: d.id, ...data, teacherName: tName || 'Unknown' });
                }
                setBatches(batchList);
            } catch (error) { console.error(error); } finally { setIsLoading(false); }
        };
        fetchBatches();
    }, [user, db]);

    if (selectedBatch) return <BatchDetailPage batch={selectedBatch} onBack={() => setSelectedBatch(null)} />;

    return (
        <div className="w-full max-w-7xl mx-auto animate-content-fade-in">
            {teacherForReport && <TeacherReportModal teacher={teacherForReport} onClose={() => setTeacherForReport(null)} />}
            {isCreateModalOpen && <CreateBatchModal onClose={() => setIsCreateModalOpen(false)} onBatchCreated={(nb) => setBatches(prev => [nb, ...prev])} />}
            
            <header className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-semibold text-white/90">Batches</h1>
                <button onClick={() => setIsCreateModalOpen(true)} className="px-4 py-2 text-sm font-semibold text-white bg-pink-500 rounded-lg hover:bg-pink-600 transition-colors">+ Create New Batch</button>
            </header>

            {isLoading ? <div className="text-center text-white/50">Loading...</div> : batches.length === 0 ? (
                <div className="card-base card-secondary p-8 flex flex-col items-center justify-center text-center">
                    <h2 className="text-xl font-semibold text-white/80">No Batches Created Yet</h2>
                    <p className="text-white/60 mt-2">Click "+ Create New Batch" to get started.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {batches.map(batch => (
                        <div key={batch.id} className="card-base card-secondary p-4 hover:bg-violet-500/10 transition-colors relative overflow-hidden flex flex-col justify-between group">
                            <div className="cursor-pointer" onClick={() => setSelectedBatch(batch)}>
                                <h3 className="text-lg font-bold text-violet-300">{batch.course} - {batch.className}</h3>
                                <p className="text-sm text-white/70 mb-4">{batch.subject}</p>
                                <span className="absolute top-4 right-4 text-[10px] font-mono text-white/30 bg-white/5 px-2 py-1 rounded">{batch.batchCode}</span>
                            </div>
                            
                            <div className="mt-4 pt-4 border-t border-white/5 flex justify-between items-center">
                                <div className="flex flex-col">
                                    <span className="text-[10px] text-white/40 uppercase tracking-wider font-bold">Faculty</span>
                                    <span className="text-sm text-white font-medium truncate max-w-[120px]">{batch.teacherName}</span>
                                </div>
                                <button 
                                    onClick={(e) => { e.stopPropagation(); setTeacherForReport({ id: batch.teacherId, name: batch.teacherName, subjects: [batch.subject] }); }}
                                    className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-bold text-white transition-colors"
                                >
                                    View Faculty Report
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default BatchesPage;