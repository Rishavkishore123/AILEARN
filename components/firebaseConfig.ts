
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged, 
  signInWithPopup,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  sendPasswordResetEmail
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  doc, 
  addDoc, 
  setDoc, 
  getDoc, 
  getDocs, 
  deleteDoc,
  serverTimestamp, 
  query, 
  where, 
  orderBy, 
  limit,
  updateDoc,
  onSnapshot
} from 'firebase/firestore';
import { 
  getStorage, 
  ref, 
  uploadBytesResumable, 
  getDownloadURL 
} from 'firebase/storage';
import { getAnalytics, isSupported } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: "AIzaSyD3H2kzNWz4RMCqhO8MLPZ6olLvXCc68P8",
  authDomain: "lovelrnai.firebaseapp.com",
  projectId: "lovelrnai",
  storageBucket: "lovelrnai.firebasestorage.app",
  messagingSenderId: "429777678648",
  appId: "1:429777678648:web:7567fd2dcaceac1ac251cd",
  measurementId: "G-9TJ037TEJG"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export instances
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();

// Initialize Analytics (optional, handles environment check)
isSupported().then(supported => {
    if (supported) {
        getAnalytics(app);
    }
}).catch(() => {});

// Export functions directly (V9 Modular Syntax)
export { 
  collection, 
  doc, 
  addDoc, 
  setDoc, 
  getDoc, 
  getDocs, 
  deleteDoc,
  serverTimestamp, 
  query, 
  where, 
  orderBy, 
  limit,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  signInWithPopup,
  updateDoc,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  sendPasswordResetEmail,
  ref,
  uploadBytesResumable,
  getDownloadURL,
  onSnapshot
};
