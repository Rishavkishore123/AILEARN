
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { collection, doc, getDoc, query, where, getDocs } from '../firebaseConfig';

const MyTeachers = () => {
    const { userProfile, db } = useAuth();
    const [teacher, setTeacher] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchTeacher = async () => {
            if (!userProfile?.batchId || !db) {
                setLoading(false);
                return;
            }

            try {
                // 1. Get Batch Info
                const batchRef = doc(db, "batches", userProfile.batchId);
                const batchSnap = await getDoc(batchRef);

                if (batchSnap.exists()) {
                    const batchData = batchSnap.data();
                    const teacherId = batchData.teacherId;

                    // 2. Get Teacher Info
                    if (teacherId) {
                        const teacherRef = doc(db, "users", teacherId);
                        const teacherSnap = await getDoc(teacherRef);
                        if (teacherSnap.exists()) {
                            setTeacher({ id: teacherSnap.id, ...teacherSnap.data() });
                        }
                    }
                }
            } catch (err) {
                console.error("Error fetching teacher:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchTeacher();
    }, [userProfile, db]);

    if (loading) {
        return (
            <div className="rounded-[2rem] p-6 bg-[#0f111a] border border-white/5 animate-pulse">
                <div className="h-4 w-32 bg-white/10 rounded mb-4"></div>
                <div className="space-y-3">
                    <div className="h-16 w-full bg-white/5 rounded-2xl"></div>
                </div>
            </div>
        );
    }

    if (!teacher) {
        return (
            <div className="rounded-[2.5rem] p-8 bg-[#0f111a]/80 border border-white/10 text-center relative overflow-hidden">
                <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-3 text-white/20 border border-white/5">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" /></svg>
                </div>
                <h3 className="text-sm font-bold text-white mb-1">Link Account</h3>
                <p className="text-[10px] text-white/40">Join a batch to connect with faculty and unlock full access.</p>
            </div>
        );
    }

    return (
        <div className="rounded-[2.5rem] p-6 relative overflow-hidden bg-[#0f111a]/80 border border-white/10 shadow-2xl backdrop-blur-md">
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-amber-500/10 rounded-full blur-[50px] pointer-events-none" />
            
            <div className="flex justify-between items-center mb-5 relative z-10">
                <h3 className="text-xs font-bold text-white/80 tracking-[0.2em] uppercase flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]"></span>
                    My Faculty
                </h3>
            </div>

            <div className="relative z-10">
                <div className="flex items-center justify-between p-3 rounded-2xl bg-white/[0.03] hover:bg-white/[0.08] transition-all border border-white/5 cursor-pointer group hover:border-amber-500/20">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-600 to-orange-700 flex items-center justify-center text-sm font-bold text-white shadow-lg group-hover:scale-105 transition-transform border border-white/10 relative">
                            {teacher.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <p className="text-xs font-bold text-white group-hover:text-amber-300 transition-colors">{teacher.name}</p>
                            <div className="flex flex-wrap gap-1 mt-1">
                                {teacher.subjects?.length > 0 ? teacher.subjects.slice(0, 2).map((sub, i) => (
                                    <span key={i} className="text-[9px] bg-black/40 text-white/50 px-1.5 py-0.5 rounded border border-white/5">{sub}</span>
                                )) : <span className="text-[9px] text-white/30">Faculty</span>}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MyTeachers;
