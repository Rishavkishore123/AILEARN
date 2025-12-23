
import React, { useState, useEffect } from 'react';
import InstallPwaModal from './InstallPwaModal';
import { useAuth } from '../hooks/useAuth';
import { collection, query, where, getDocs, deleteDoc, doc, updateDoc } from './firebaseConfig';
import { Capacitor } from '@capacitor/core';

const InstallIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>;
const EditIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white/50 hover:text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L16.732 3.732z" /></svg>;

const LibraryIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
);

const ProfilePage = ({ userProfile, onLogout, onNavigate, isLowPowerMode, onToggleLowPowerMode }) => {
  const { user, db, updateLocalProfile } = useAuth();
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [confirmDeleteText, setConfirmDeleteText] = useState("");
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [savedTestsCount, setSavedTestsCount] = useState(0);
  const isNative = Capacitor.isNativePlatform();
  
  const role = userProfile?.role || 'student';
  const isInstitution = role === 'institution';
  const currentName = (isInstitution ? userProfile?.institutionName : userProfile?.name) || 'User';
  
  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState(currentName);

  const email = userProfile?.email || 'No email provided';

  useEffect(() => {
    const handler = (ev) => {
      ev.preventDefault();
      setInstallPrompt(ev);
    };
    window.addEventListener('beforeinstallprompt', handler);
    
    const fetchSavedCount = async () => {
        if (!user || !db) return;
        try {
            const q = query(collection(db, "savedTests"), where("studentId", "==", user.uid));
            const snap = await getDocs(q);
            setSavedTestsCount(snap.size);
        } catch(e) { console.error("Library count fetch failed", e); }
    };
    if (role === 'student') {
        fetchSavedCount();
    }

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, [user, db, role]);

  const handleInstallClick = () => {
    if (installPrompt) {
      installPrompt.prompt();
    } else {
      setIsInstallModalOpen(true);
    }
  };
  
  const handleNameUpdate = async () => {
    if (!isInstitution || !user || !db || !newName.trim()) return;
    const trimmedName = newName.trim();
    
    const userDocRef = doc(db, "users", user.uid);
    try {
        await updateDoc(userDocRef, {
            name: trimmedName,
            institutionName: trimmedName
        });
        const updatedProfile = { ...userProfile, name: trimmedName, institutionName: trimmedName };
        updateLocalProfile(updatedProfile);
        setIsEditingName(false);
    } catch (e) {
        console.error("Failed to update name", e);
        alert("Error updating name.");
    }
  };


  const handleResetConfirm = async () => {
    if (!user || !db) {
        alert("Authentication error. Cannot reset data.");
        setShowResetConfirm(false);
        return;
    }
    
    console.log("Initiating full data purge for user:", user.uid);

    try {
        // 1. Delete top-level collections (examResults, savedTests)
        // AND now scans (which are subcollections but let's check structure).
        // Scans are stored in `users/{uid}/scans`. We need to delete that subcollection.
        
        const collectionsToDelete = ['examResults', 'savedTests'];
        for (const coll of collectionsToDelete) {
            const q = query(collection(db, coll), where("studentId", "==", user.uid));
            const snap = await getDocs(q);
            const deletePromises = snap.docs.map(d => deleteDoc(d.ref));
            await Promise.all(deletePromises);
            console.log(`Purged ${snap.size} documents from ${coll}.`);
        }
        
        // 2. Delete study plan
        const planRef = doc(db, "users", user.uid, "plans", "active_plan");
        await deleteDoc(planRef).catch(e => console.log("No active plan to delete, which is fine."));
        console.log("Purged active study plan.");

        // 3. Delete scans subcollection
        const scansRef = collection(db, `users/${user.uid}/scans`);
        const scansSnap = await getDocs(scansRef);
        const scanDeletePromises = scansSnap.docs.map(d => deleteDoc(d.ref));
        await Promise.all(scanDeletePromises);
        console.log(`Purged ${scansSnap.size} scans.`);

        // 4. Delete all chat sessions and their subcollections
        const sessionsRef = collection(db, `users/${user.uid}/chatSessions`);
        const sessionsSnap = await getDocs(sessionsRef);
        
        for (const sessionDoc of sessionsSnap.docs) {
            // Delete messages subcollection for each session
            const messagesRef = collection(db, `users/${user.uid}/chatSessions/${sessionDoc.id}/messages`);
            const messagesSnap = await getDocs(messagesRef);
            const deleteMessagePromises = messagesSnap.docs.map(d => deleteDoc(d.ref));
            await Promise.all(deleteMessagePromises);
            
            // Delete the session doc itself
            await deleteDoc(sessionDoc.ref);
        }
        console.log(`Purged ${sessionsSnap.size} chat sessions and their messages.`);
        
        alert("All your data has been permanently deleted. The application will now reload.");
        // Reload to ensure all state is cleared
        window.location.reload();

    } catch (error) {
        console.error("Data Reset Failed:", error);
        alert("An error occurred while deleting your data. Please try again.");
    } finally {
        setShowResetConfirm(false);
        setConfirmDeleteText("");
    }
  };


  return (
    <>
        <div className="w-full flex-1 flex flex-col p-4 md:p-6 items-center overflow-y-auto custom-scrollbar pb-32">
            <div className="w-full max-w-lg mx-auto flex flex-col text-center">
                <div className="mb-8">
                    <div className="w-24 h-24 rounded-full bg-gradient-to-br from-pink-500 to-violet-500 mx-auto mb-4 flex items-center justify-center text-4xl font-thin shadow-lg ring-2 ring-white/10">
                        {currentName.charAt(0).toUpperCase()}
                    </div>
                    {isEditingName ? (
                        <div className="flex flex-col items-center gap-2 animate-fade-in">
                            <input 
                                value={newName}
                                onChange={(e) => setNewName(e.target.value)}
                                className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 text-2xl font-light text-white text-center w-full max-w-xs focus:border-violet-500 outline-none"
                                autoFocus
                                onKeyDown={(e) => e.key === 'Enter' && handleNameUpdate()}
                            />
                            <div className="flex gap-2 mt-2">
                                <button onClick={() => { setIsEditingName(false); setNewName(currentName); }} className="px-3 py-1 text-xs bg-white/10 rounded">Cancel</button>
                                <button onClick={handleNameUpdate} className="px-3 py-1 text-xs bg-violet-500 text-white rounded">Save</button>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center justify-center gap-3 group">
                            <h2 className="text-3xl font-light text-white">{currentName}</h2>
                            {isInstitution && (
                                <button onClick={() => setIsEditingName(true)} className="opacity-0 group-hover:opacity-100 transition-opacity p-1">
                                    <EditIcon />
                                </button>
                            )}
                        </div>
                    )}
                    <p className="text-white/60 mt-1">{email}</p>
                </div>
                
                {role === 'student' && (
                    <div className="w-full text-left mb-8">
                        <h3 className="text-sm font-bold text-white/50 uppercase tracking-widest mb-3">Performance</h3>
                        <div className="w-full bg-[#0f111a] border border-white/10 rounded-2xl p-4 flex justify-between items-center">
                            <div>
                                <h4 className="font-semibold text-white">Low Power Mode</h4>
                                <p className="text-xs text-white/50">Reduces animations and disables voice calls to save battery.</p>
                            </div>
                            <button onClick={onToggleLowPowerMode} className={`relative w-12 h-7 rounded-full transition-colors duration-300 ease-in-out ${isLowPowerMode ? 'bg-teal-500' : 'bg-gray-600'}`}>
                                <span className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full shadow-md transition-transform duration-300 ease-in-out ${isLowPowerMode ? 'transform translate-x-5' : ''}`} />
                            </button>
                        </div>
                    </div>
                )}
                
                {role === 'student' && (
                    <div className="w-full text-left mb-8">
                        <button 
                            onClick={() => onNavigate('digital-library')}
                            className="w-full bg-[#0f111a] border border-white/10 rounded-2xl p-6 flex justify-between items-center hover:bg-white/5 transition-colors group"
                        >
                            <div className="flex items-center gap-4">
                                <LibraryIcon />
                                <div> 
                                    <h3 className="font-semibold text-white">Digital Library</h3>
                                    <p className="text-xs text-white/50">{savedTestsCount} saved item(s)</p>
                                </div>
                            </div>
                            <span className="text-xs font-bold text-white/50 group-hover:text-white transition-colors">View →</span>
                        </button>
                    </div>
                )}

                <div className="space-y-4 max-w-sm mx-auto w-full">
                    {!isNative && (
                        <button
                            onClick={handleInstallClick}
                            className="w-full py-3 text-white/80 bg-violet-500/10 border border-violet-500/20 rounded-lg hover:bg-violet-500/20 transition-colors flex items-center justify-center font-semibold gap-2"
                        >
                            <InstallIcon /> Install App
                        </button>
                    )}

                    <button
                        onClick={onLogout}
                        className="w-full py-3 text-pink-400/90 bg-pink-500/10 border border-pink-500/20 rounded-lg hover:bg-pink-500/20 transition-colors"
                    >
                        Logout
                    </button>
                </div>
                
                {role === 'student' && (
                    <div className="mt-12 pt-8 border-t border-red-500/20 max-w-sm mx-auto w-full">
                        <h3 className="text-xl font-semibold text-red-400">Danger Zone</h3>
                        <p className="text-white/60 mt-2 mb-4 text-sm">This action is permanent and cannot be undone. This will delete all your quiz history, saved tests, study plans, scans, and chat history.</p>
                        <button
                            onClick={() => setShowResetConfirm(true)}
                            className="w-full py-3 text-white bg-red-600/80 border border-red-500/50 rounded-lg hover:bg-red-600 transition-colors"
                        >
                            Delete All Data
                        </button>
                    </div>
                )}
                
                <div className="mt-auto pt-8 text-center text-xs text-white/40">
                    <p>LrnAi v1.2 • Engineered for Excellence</p>
                </div>
            </div>
        </div>

        {showResetConfirm && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in p-4">
                <div className="bg-gray-800 border border-white/10 rounded-2xl p-8 max-w-sm w-full m-4">
                    <h2 className="text-2xl font-bold text-red-400 mb-4">Confirm Deletion</h2>
                    <p className="text-white/70 mb-4 text-sm">This action is permanent. To confirm, please type <strong className="text-white font-mono">DELETE</strong> in the box below.</p>
                    <input
                        type="text"
                        value={confirmDeleteText}
                        onChange={(e) => setConfirmDeleteText(e.target.value)}
                        className="w-full bg-black/30 p-3 rounded-lg border border-white/20 text-white text-center font-mono tracking-widest focus:outline-none focus:border-red-500"
                        autoCapitalize="off"
                        autoCorrect="off"
                    />
                    <div className="flex justify-end space-x-4 mt-6">
                        <button
                            onClick={() => { setShowResetConfirm(false); setConfirmDeleteText(""); }}
                            className="px-6 py-2 text-white/80 bg-white/10 rounded-lg hover:bg-white/20 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleResetConfirm}
                            disabled={confirmDeleteText !== 'DELETE'}
                            className="px-6 py-2 text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors disabled:bg-gray-500 disabled:cursor-not-allowed"
                        >
                            Confirm Reset
                        </button>
                    </div>
                </div>
            </div>
        )}
        <InstallPwaModal isOpen={isInstallModalOpen} onClose={() => setIsInstallModalOpen(false)} />
    </>
  );
};

export default ProfilePage;
