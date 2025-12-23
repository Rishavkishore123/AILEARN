
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, where, getDocs, deleteDoc, doc } from '../firebaseConfig';

const BackIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>;
const DeleteIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>;
const ScanIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-pink-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 4a1 1 0 011-1h3a1 1 0 011 1v3a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm2 2V5h1v1H5zM3 13a1 1 0 011-1h3a1 1 0 011 1v3a1 1 0 01-1 1H4a1 1 0 01-1-1v-3zm2 2v-1h1v1H5zM13 3a1 1 0 00-1 1v3a1 1 0 001 1h3a1 1 0 001-1V4a1 1 0 00-1-1h-3zm1 2v1h1V5h-1z" clipRule="evenodd" /><path d="M11 11a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1h-6a1 1 0 01-1-1v-6z" /></svg>;
const QuizIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-teal-400" viewBox="0 0 20 20" fill="currentColor"><path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" /><path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" /></svg>;

// --- SCAN REVIEW MODAL ---
const ScanReviewModal = ({ data, onClose }) => {
    const result = data.result || {};
    return (
        <div className="fixed inset-0 z-[300] bg-[#050505] flex flex-col animate-fade-in">
            <div className="p-4 border-b border-white/10 flex justify-between items-center bg-[#050505]/90 backdrop-blur">
                <h2 className="text-white font-bold">Neural Scan Insight</h2>
                <button onClick={onClose} className="px-4 py-2 bg-white/10 rounded-full text-xs font-bold text-white uppercase">Close</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar pb-20">
                <div className="max-w-2xl mx-auto space-y-6">
                    {/* Concept */}
                    <div className="bg-[#0f111a] border border-white/10 rounded-2xl p-6">
                        <h3 className="text-xl font-bold text-white mb-2">{result.summary?.topic || 'Topic'}</h3>
                        <p className="text-white/80 text-sm leading-relaxed whitespace-pre-wrap">{result.summary?.explanation}</p>
                        {result.summary?.key_takeaways && (
                            <div className="mt-4 pt-4 border-t border-white/5">
                                <h4 className="text-cyan-300 text-xs font-bold uppercase mb-2">Key Takeaways</h4>
                                <ul className="list-disc list-inside space-y-1 text-white/70 text-xs">
                                    {result.summary.key_takeaways.map((k, i) => <li key={i}>{k}</li>)}
                                </ul>
                            </div>
                        )}
                    </div>

                    {/* Brain Glue */}
                    {result.brain_glue && (
                        <div className="grid grid-cols-1 gap-4">
                            <div className="bg-pink-900/10 border border-pink-500/20 p-4 rounded-xl">
                                <span className="text-[10px] text-pink-400 font-bold uppercase tracking-widest block mb-2">Analogy</span>
                                <p className="text-white text-sm italic">"{result.brain_glue.analogy}"</p>
                            </div>
                            <div className="bg-yellow-900/10 border border-yellow-500/20 p-4 rounded-xl">
                                <span className="text-[10px] text-yellow-400 font-bold uppercase tracking-widest block mb-2">Mnemonic</span>
                                <p className="text-white text-sm font-mono tracking-wide">{result.brain_glue.mnemonic}</p>
                            </div>
                        </div>
                    )}

                    {/* Archives */}
                    {result.pyqs && result.pyqs.length > 0 && (
                        <div className="space-y-3">
                            <h3 className="text-xs font-bold text-white/40 uppercase tracking-widest">PYQ Archive</h3>
                            {result.pyqs.map((q, i) => (
                                <div key={i} className="bg-[#0f111a] p-4 rounded-xl border border-white/5">
                                    <div className="flex justify-between mb-2">
                                        <span className="text-amber-400/80 text-[10px] border border-amber-500/20 px-2 py-0.5 rounded">{q.year || 'PYQ'}</span>
                                    </div>
                                    <p className="text-white text-sm mb-2">{q.question}</p>
                                    <p className="text-green-400 text-xs">Ans: {q.answer}</p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const TestReviewModal = ({ test, onClose }) => (
    <div className="fixed inset-0 z-[300] bg-[#050505] flex flex-col animate-fade-in">
        <div className="p-4 border-b border-white/10 flex justify-between items-center bg-[#050505]/90 backdrop-blur">
            <h2 className="text-white font-bold">Saved Test Review</h2>
            <button onClick={onClose} className="px-4 py-2 bg-white/10 rounded-full text-xs font-bold text-white uppercase">Close</button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-6 pb-20">
            {test.questions && test.questions.map((q, i) => {
                const userAns = test.userAnswers?.[i];
                const correctAns = q.answer;
                return (
                    <div key={i} className="bg-[#0f111a] border border-white/10 rounded-xl p-5">
                        <p className="text-white text-sm mb-4"><span className="text-teal-400 font-bold mr-2">{`Q${i+1}`}</span>{q.question}</p>
                        <div className="space-y-2">
                            {q.options && Object.entries(q.options).map(([k, v]) => (
                                <div key={k} className={`p-2 rounded text-xs flex gap-2 ${k === correctAns ? 'bg-green-900/20 text-green-300' : (k === userAns ? 'bg-red-900/20 text-red-300' : 'bg-white/5 text-white/50')}`}>
                                    <span className="font-bold">{`${k}.`}</span>{String(v)}
                                </div>
                            ))}
                        </div>
                    </div>
                );
            })}
        </div>
    </div>
);


const DigitalLibraryPage = ({ onBack }) => {
    const { user, db } = useAuth();
    const [libraryItems, setLibraryItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedItem, setSelectedItem] = useState(null);

    useEffect(() => {
        const fetchLibrary = async () => {
            if (!user || !db) { setLoading(false); return; }
            setLoading(true);
            try {
                // 1. Fetch Saved Tests
                const qTests = query(collection(db, "savedTests"), where("studentId", "==", user.uid));
                const snapTests = await getDocs(qTests);
                const tests = snapTests.docs.map(d => {
                    const data = d.data();
                    return {
                        id: d.id,
                        type: 'test',
                        title: data.testData?.subject || "Untitled Test",
                        dateObj: data.savedAt?.toDate ? data.savedAt.toDate() : new Date(),
                        score: data.testData?.score != null ? Math.round(data.testData.score) : 0,
                        data: data.testData,
                        ref: d.ref
                    };
                });

                // 2. Fetch Saved Scans (Unified Repository)
                const qScans = query(collection(db, "users", user.uid, "scans"));
                const snapScans = await getDocs(qScans);
                const scans = snapScans.docs.map(d => {
                    const data = d.data();
                    return {
                        id: d.id,
                        type: 'scan',
                        title: data.topic || "Unknown Topic",
                        dateObj: data.timestamp?.toDate ? data.timestamp.toDate() : new Date(),
                        data: data,
                        ref: d.ref
                    };
                });

                // 3. Merge and Sort
                const allItems = [...tests, ...scans].sort((a, b) => b.dateObj - a.dateObj);
                setLibraryItems(allItems);

            } catch(e) { 
                console.error("Library fetch failed", e); 
            } finally {
                setLoading(false);
            }
        };
        fetchLibrary();
    }, [user, db]);

    const handleDelete = async (e, item) => {
        e.stopPropagation();
        if (!confirm("Permanently delete this item?")) return;
        try {
            await deleteDoc(item.ref);
            setLibraryItems(prev => prev.filter(i => i.id !== item.id));
        } catch (err) {
            console.error("Failed to delete item:", err);
            alert("Could not delete item.");
        }
    };

    return (
        <div className="fixed inset-0 z-[150] flex flex-col bg-[#050505] text-white font-sans animate-fade-in">
            <header className="p-4 border-b border-white/10 bg-[#050505]/90 backdrop-blur sticky top-0 z-30 flex items-center gap-4">
                <button onClick={onBack} className="p-2 bg-white/5 rounded-full hover:bg-white/10"><BackIcon /></button>
                <h1 className="text-lg font-medium tracking-wide">Digital Library</h1>
            </header>

            <main className="flex-1 overflow-y-auto p-4 custom-scrollbar pb-32">
                {loading ? (
                    <div className="flex justify-center mt-20"><div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" /></div>
                ) : libraryItems.length === 0 ? (
                    <div className="text-center mt-20 text-white/50">
                        <p>Your library is empty.</p>
                        <p className="text-xs mt-1">Saved quizzes and scans will appear here.</p>
                    </div>
                ) : (
                    <div className="space-y-3 max-w-2xl mx-auto">
                        {libraryItems.map(item => (
                            <div key={item.id} onClick={() => setSelectedItem(item)} className="bg-[#0f111a] border border-white/10 rounded-xl p-4 flex justify-between items-center hover:bg-white/5 transition-colors cursor-pointer group">
                                <div className="flex items-center gap-4">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center border ${item.type === 'test' ? 'bg-teal-900/20 border-teal-500/20' : 'bg-pink-900/20 border-pink-500/20'}`}>
                                        {item.type === 'test' ? <QuizIcon /> : <ScanIcon />}
                                    </div>
                                    <div className="text-left">
                                        <p className="text-white font-medium text-sm">{item.title}</p>
                                        <p className="text-white/40 text-[10px] uppercase tracking-wider">{item.dateObj.toLocaleDateString()} • {item.type === 'test' ? 'Saved Result' : 'Neural Insight'}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    {item.type === 'test' && <span className="text-teal-400 font-bold text-sm">{item.score}%</span>}
                                    <button onClick={(e) => handleDelete(e, item)} className="p-2 bg-red-500/10 text-red-400 rounded-full hover:bg-red-500/20 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <DeleteIcon />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>

            {selectedItem && selectedItem.type === 'test' && (
                <TestReviewModal test={selectedItem.data} onClose={() => setSelectedItem(null)} />
            )}
            {selectedItem && selectedItem.type === 'scan' && (
                <ScanReviewModal data={selectedItem.data} onClose={() => setSelectedItem(null)} />
            )}
        </div>
    );
};

export default DigitalLibraryPage;
