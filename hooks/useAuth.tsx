
import * as React from 'react';
import { useState, useEffect, createContext, useContext } from 'react';
import { 
    auth, 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    signOut, 
    onAuthStateChanged,
    db,
    doc,
    getDoc, 
    setDoc, 
    signInWithPopup,
    googleProvider,
    collection,
    query,
    where,
    getDocs
} from '../components/firebaseConfig'; 

const AuthContext = createContext(null);

export const AuthProvider = ({ children }: { children?: React.ReactNode }) => {
    const [user, setUser] = useState(null);
    const [userProfile, setUserProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    // --- CORE LOGIC: Ensure Profile Exists ---
    const ensureUserProfile = async (firebaseUser, role = 'student', expectedRole = null) => {
        if (!firebaseUser) return null;

        try {
            const userDocRef = doc(db, "users", firebaseUser.uid);
            
            // 1. Try to get existing
            let snapshot = null;
            try {
                snapshot = await getDoc(userDocRef);
            } catch (e) {
                console.warn("Firestore read failed, checking cache or creating default.");
            }

            if (snapshot && snapshot.exists()) {
                const data = snapshot.data();

                // UNIVERSAL LOGIN: We accept the profile as-is from the database.
                // App.tsx handles routing based on data.role.
                console.log("✅ Existing Profile Found:", data?.role);
                localStorage.setItem(`user_profile_${firebaseUser.uid}`, JSON.stringify(data));
                setUserProfile(data);
                return data;
            } else {
                console.log("⚠️ No Profile Found. Auto-creating default profile...");
                
                const defaultProfile = {
                    uid: firebaseUser.uid,
                    name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
                    email: firebaseUser.email,
                    role: role,
                    photoURL: firebaseUser.photoURL,
                    createdAt: new Date().toISOString(),
                    onboardingComplete: false
                };

                setUserProfile(defaultProfile);
                localStorage.setItem(`user_profile_${firebaseUser.uid}`, JSON.stringify(defaultProfile));

                setDoc(userDocRef, defaultProfile, { merge: true })
                    .then(() => console.log("✅ Default profile synced to DB"))
                    .catch(err => console.warn("⚠️ Profile sync queued (Offline):", err));
                
                return defaultProfile;
            }
        } catch (err) {
            console.error("CRITICAL: Error ensuring profile:", err);
            // Fallback to allow app entry even if DB fails
            const fallback = { uid: firebaseUser.uid, role: role || 'student', name: 'User' };
            setUserProfile(fallback);
            return fallback;
        }
    };

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            if (firebaseUser) {
                console.log("🔥 Auth Hook: User detected", firebaseUser.email);
                setUser(firebaseUser);
                
                const cachedProfileStr = localStorage.getItem(`user_profile_${firebaseUser.uid}`);
                let cachedProfile = null;
                try {
                    cachedProfile = cachedProfileStr ? JSON.parse(cachedProfileStr) : null;
                } catch (e) {
                    console.error("Error parsing cached profile", e);
                }

                if (cachedProfile && typeof cachedProfile === 'object') {
                    console.log("📂 Local Cache Hit.");
                    setUserProfile(cachedProfile);
                    setLoading(false);
                    // On session restoration, just verify.
                    ensureUserProfile(firebaseUser, cachedProfile?.role || 'student');
                } else {
                    await ensureUserProfile(firebaseUser);
                    setLoading(false);
                }
            } else {
                console.log("👋 User signed out.");
                setUser(null);
                setUserProfile(null);
                setLoading(false);
            }
        });

        return () => unsubscribe();
    }, []);

    const updateLocalProfile = (profileData) => {
        setUserProfile(profileData);
        if (user) {
            localStorage.setItem(`user_profile_${user.uid}`, JSON.stringify(profileData));
        }
    };

    const login = async (email, password, expectedRole) => {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const firebaseUser = userCredential.user;

        if (firebaseUser) {
            await ensureUserProfile(firebaseUser, expectedRole);
        }
        return userCredential;
    };

    const loginWithGoogle = async (role) => {
        try {
            console.log("🔵 Starting Google Login with role:", role);
            const result = await signInWithPopup(auth, googleProvider);
            const user = result.user;
            
            if (user) {
                await ensureUserProfile(user, role || 'student');
            }
            return user;
        } catch (error) {
            console.error("❌ Google Sign In Error:", error);
            throw error;
        }
    };

    const signup = async (name, email, password, role, institutionCode = null) => {
        try {
            const { user: newUser } = await createUserWithEmailAndPassword(auth, email, password);
            
            const profileData: any = {
                uid: newUser.uid,
                name,
                email,
                role: role || 'student',
                createdAt: new Date().toISOString(),
                onboardingComplete: false
            };
            
            if (role === 'student') {
                if (!institutionCode) throw new Error("Institution Code is required for students.");
                
                const instQuery = query(collection(db, "users"), where("role", "==", "institution"), where("institutionCode", "==", institutionCode));
                const instSnap = await getDocs(instQuery);

                if (instSnap.empty) {
                    await newUser.delete();
                    throw new Error("Invalid Institution Code.");
                }
                
                const instDoc = instSnap.docs[0];
                profileData.institutionId = instDoc.id;
                profileData.institutionName = instDoc.data().institutionName;
            }

            setUser(newUser);
            setUserProfile(profileData);
            localStorage.setItem(`user_profile_${newUser.uid}`, JSON.stringify(profileData));
            await setDoc(doc(db, "users", newUser.uid), profileData);
            
            return newUser;
        } catch (error) {
            throw error;
        }
    };

    const logout = async () => {
        try {
            await signOut(auth);
            setUser(null);
            setUserProfile(null);
        } catch (error) {
            console.error("Logout failed", error);
        }
    };

    return (
        <AuthContext.Provider value={{ 
            user, 
            userProfile, 
            loading, 
            login, 
            loginWithGoogle,
            signup, 
            logout, 
            db,
            updateLocalProfile 
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
};

export const useDatabaseError = () => {
    return { error: null };
};
