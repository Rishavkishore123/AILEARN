import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, getDocs, addDoc, serverTimestamp, where, deleteDoc, doc } from '../firebaseConfig';

const AdminIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>;
const PlusIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>;
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>;
const CopyIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>;

const CreateInstitutionModal = ({ onClose, onSuccess }) => {
    const { db } = useAuth();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            // Generate a unique Institution Code
            const institutionCode = `INST-${Math.floor(1000 + Math.random() * 9000)}`;

            const credData = {
                email: email.trim().toLowerCase(),
                password: password.trim(),
                role: 'institution',
                name: name.trim(),
                institutionName: name.trim(), // For institutions, name is the institution name
                institutionCode: institutionCode,
                createdAt: serverTimestamp(),
                createdBy: 'SUPER_ADMIN'
            };

            // Save to pre_approved_creds
            // CRITICAL: Email must be lowercase to match AuthPage normalization logic
            await addDoc(collection(db, "pre_approved_creds"), credData);
            
            console.log("Created Credential:", credData);

            onSuccess();
            onClose();
        } catch (error) {
            console.error("Error creating institution credentials:", error);
            alert("Failed to generate credentials.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
            <div className="bg-[#1a1a1a] border border-amber-500/30 rounded-2xl p-8 w-full max-w-md animate-zoom-in-expand">
                <h2 className="text-2xl font-light text-amber-400 mb-6">Initialize Institution Node</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-1">Institution Name</label>
                        <input value={name} onChange={e => setName(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-lg p-3 text-white focus:border-amber-500 outline-none" required />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-1">Assign Email ID</label>
                        <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-lg p-3 text-white focus:border-amber-500 outline-none" required />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-1">Initial Password (Share this)</label>
                        <input type="text" value={password} onChange={e => setPassword(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-lg p-3 text-white font-mono focus:border-amber-500 outline-none" required />
                    </div>
                    <div className="flex justify-end gap-4 mt-6">
                        <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-white/60 hover:text-white">Cancel</button>
                        <button type="submit" disabled={loading} className="px-6 py-2 bg-amber-600 hover:bg-amber-500 text-black font-bold rounded-lg transition-colors">
                            {loading ? 'Generating...' : 'Generate Credentials'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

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
            <defs><linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#f59e0b" stopOpacity="0.4"/><stop offset="100%" stopColor="#f59e0b" stopOpacity="0"/></linearGradient></defs>
            <polygon points={areaPoints} fill="url(#areaGradient)" />
            <polyline points={points} fill="none" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{filter: 'drop-shadow(0 0 8px rgba(245, 158, 11, 0.5))'}} />
            {xLabels.map((l, i) => <text key={i} x={l.x} y={height - paddingY + 20} textAnchor="middle" fill="rgba(255,255,255,0.4)" fontSize="10" fontFamily="sans-serif">{l.label}</text>)}
        </svg>
    );
};

const StatCard = ({ title, value, gradient }) => (
    <div className="group relative overflow-hidden rounded-[1.5rem] p-1 shadow-lg">
        <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-10`} />
        <div className="relative h-full bg-[#0a0c14]/80 backdrop-blur-xl rounded-[1.4rem] p-6 border border-white/5">
            <p className="text-xs text-white/50 uppercase tracking-widest font-bold mb-1">{title}</p>
            <p className="text-4xl font-thin text-white tracking-tight my-2">{value}</p>
        </div>
    </div>
);


const SuperAdminDashboard = ({ onLogout }) => {
    const { db } = useAuth();
    const [institutions, setInstitutions] = useState([]);
    const [pendingInstitutions, setPendingInstitutions] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [stats, setStats] = useState({ students: 0, teachers: 0, batches: 0 });
    const [enrollmentData, setEnrollmentData] = useState([]);

    const fetchData = async () => {
        if (!db) return;
        
        try {
            // Fetch active institutions
            const activeQ = query(collection(db, "users"), where("role", "==", "institution"));
            const activeSnap = await getDocs(activeQ);
            setInstitutions(activeSnap.docs.map(d => ({ id: d.id, ...d.data() })));

            // Fetch pending credentials
            const pendingQ = query(collection(db, "pre_approved_creds"), where("role", "==", "institution"));
            const pendingSnap = await getDocs(pendingQ);
            setPendingInstitutions(pendingSnap.docs.map(d => ({ id: d.id, ...d.data() })));

            // Fetch global stats
            const studentsQ = query(collection(db, "users"), where("role", "==", "student"));
            const studentsSnap = await getDocs(studentsQ);

            // Enrollment data logic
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

            const teachersQ = query(collection(db, "users"), where("role", "==", "teacher"));
            const teachersSnap = await getDocs(teachersQ);

            const batchesQ = query(collection(db, "batches"));
            const batchesSnap = await getDocs(batchesQ);
            
            setStats({ students: studentsSnap.size, teachers: teachersSnap.size, batches: batchesSnap.size });

        } catch (e) {
            console.error("Error fetching admin data:", e);
        }
    };

    useEffect(() => {
        fetchData();
    }, [db]);

    const handleDeletePending = async (id) => {
        if(confirm("Revoke these credentials?")) {
            try {
                await deleteDoc(doc(db, "pre_approved_creds", id));
                fetchData();
            } catch (error) {
                console.error("Failed to delete credential:", error);
                alert("Deletion failed.");
            }
        }
    }

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        alert(`Copied: ${text}`);
    }

    return (
        <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-amber-500/30">
            <header className="bg-black/50 backdrop-blur-md border-b border-white/10 sticky top-0 z-40">
                <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-amber-500/10 rounded-lg border border-amber-500/20 text-amber-500"><AdminIcon /></div>
                        <div>
                            <h1 className="text-xl font-bold tracking-tight text-white">LrnAi Command</h1>
                            <p className="text-[10px] text-white/40 uppercase tracking-widest">Super Admin Console</p>
                        </div>
                    </div>
                    <button onClick={onLogout} className="text-sm text-white/50 hover:text-white transition-colors">Logout</button>
                </div>
            </header>

            <main className="max-w-7xl mx-auto p-6 space-y-12">
                
                <section>
                    <h2 className="text-2xl font-light mb-6">Global Network Status</h2>
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <StatCard title="Total Students" value={stats.students} gradient="from-fuchsia-600 to-pink-600" />
                        <StatCard title="Active Teachers" value={stats.teachers} gradient="from-violet-600 to-purple-600" />
                        <StatCard title="Total Batches" value={stats.batches} gradient="from-blue-600 to-cyan-600" />
                    </div>
                </section>
                
                 <section className="bg-[#0f111a] border border-white/10 p-6 rounded-2xl">
                     <h2 className="text-2xl font-light mb-6">Student Enrollment Growth</h2>
                     <LineChart data={enrollmentData} />
                </section>

                {/* Active Nodes */}
                <section>
                    <h2 className="text-2xl font-light mb-6 flex items-center gap-2">Active Institutions <span className="text-sm bg-green-500/10 text-green-400 px-2 py-0.5 rounded-full border border-green-500/20">{institutions.length}</span></h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {institutions.map(inst => (
                            <div key={inst.uid} className="bg-[#0f111a] border border-white/10 p-6 rounded-2xl relative overflow-hidden group">
                                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                                    <AdminIcon />
                                </div>
                                <h3 className="text-lg font-bold text-white mb-1">{inst.institutionName}</h3>
                                <p className="text-sm text-white/60 mb-4">{inst.email}</p>
                                <div className="flex justify-between items-center border-t border-white/5 pt-4">
                                    <span className="text-xs text-white/30 font-mono">{inst.institutionCode || 'NO_CODE'}</span>
                                    <span className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_10px_#22c55e]"></span>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Pending Credentials */}
                <section>
                    <div className="flex justify-between items-end mb-6">
                        <div>
                            <h2 className="text-2xl font-light">Generated Credentials</h2>
                            <p className="text-white/40 text-sm mt-1">Share these with Institution admins to allow them to access the system.</p>
                        </div>
                        <button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2 bg-amber-600 hover:bg-amber-500 text-black font-bold px-6 py-3 rounded-xl transition-all shadow-lg hover:shadow-amber-500/20">
                            <PlusIcon /> Generate New
                        </button>
                    </div>

                    <div className="bg-[#0f111a] border border-white/10 rounded-2xl overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left min-w-full">
                                <thead className="bg-white/5 text-xs text-white/40 uppercase tracking-widest">
                                    <tr>
                                        <th className="p-4 whitespace-nowrap">Institution Name</th>
                                        <th className="p-4 whitespace-nowrap">Assigned Email</th>
                                        <th className="p-4 whitespace-nowrap">Assigned Password</th>
                                        <th className="p-4 whitespace-nowrap">Generated At</th>
                                        <th className="p-4 text-right whitespace-nowrap">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {pendingInstitutions.length === 0 ? (
                                        <tr><td colSpan={5} className="p-8 text-center text-white/30">No pending credentials generated.</td></tr>
                                    ) : (
                                        pendingInstitutions.map(creds => (
                                            <tr key={creds.id} className="hover:bg-white/5 transition-colors">
                                                <td className="p-4 font-medium text-white">{creds.institutionName}</td>
                                                <td className="p-4 text-white/70 select-all group cursor-pointer" onClick={() => copyToClipboard(creds.email)} title="Click to copy">
                                                    {creds.email} <span className="opacity-0 group-hover:opacity-50 ml-2 inline-block"><CopyIcon /></span>
                                                </td>
                                                <td className="p-4 font-mono text-amber-300 select-all group cursor-pointer" onClick={() => copyToClipboard(creds.password)} title="Click to copy">
                                                    {creds.password} <span className="opacity-0 group-hover:opacity-50 ml-2 inline-block"><CopyIcon /></span>
                                                </td>
                                                <td className="p-4 text-white/40 text-sm">{creds.createdAt?.toDate ? creds.createdAt.toDate().toLocaleDateString() : 'Just now'}</td>
                                                <td className="p-4 text-right">
                                                    <button onClick={() => handleDeletePending(creds.id)} className="text-white/30 hover:text-red-400 transition-colors"><TrashIcon /></button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>

            </main>

            {isModalOpen && <CreateInstitutionModal onClose={() => setIsModalOpen(false)} onSuccess={fetchData} />}
        </div>
    );
};

export default SuperAdminDashboard;