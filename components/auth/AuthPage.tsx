
import * as React from "react";
import { useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import { 
    collection, query, where, getDocs, doc, setDoc, updateDoc,
    createUserWithEmailAndPassword, auth, db, 
    sendPasswordResetEmail
} from "../firebaseConfig";

// --- EMAILJS CONFIGURATION ---
const EMAILJS_SERVICE_ID = "service_6xzo55u"; 
const EMAILJS_PUBLIC_KEY = "aMmSqr7fknNOf7thL"; 
const EMAILJS_TEMPLATE_ID = "5dsrabo"; 

const GoogleIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);

const EyeIcon = ({ visible }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-white/50 hover:text-white transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    {visible ? (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
    ) : (
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    )}
    {!visible && <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />}
  </svg>
);

const AuthPage = ({ role, onAuthSuccess, onBack }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [infoMessage, setInfoMessage] = useState(null);
  const [showResetButton, setShowResetButton] = useState(false);
  
  // OTP State
  const [verificationStep, setVerificationStep] = useState<'details' | 'otp'>('details');
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [otpInput, setOtpInput] = useState("");
  
  const [isSuperAdminMode, setIsSuperAdminMode] = useState(false);
  
  const { login, signup, loginWithGoogle, updateLocalProfile } = useAuth();
  
  const getRoleTitle = () => {
    if (isSuperAdminMode) return "Command Terminal";
    const r = role || "User";
    if ((role === 'institution' || role === 'teacher') && !isSignUp) return `${r.charAt(0).toUpperCase() + r.slice(1)} Login`;
    const action = isSignUp ? "Sign Up" : "Sign In";
    if (isSignUp && verificationStep === 'otp') return "Verify Email";
    return `${r.charAt(0).toUpperCase() + r.slice(1)} ${action}`;
  };

  const getErrorMessage = (err) => {
      const msg = err.message || "An unexpected error occurred.";
      if (msg.includes("Invalid Institution Code.")) return "The Institution Code provided is not valid.";
      if (msg.includes("auth/invalid-login-credentials") || msg.includes("invalid-credential")) return "Invalid Credentials. Please check your password.";
      if (msg.includes("auth/user-not-found")) return "Account not found. Please contact your administrator.";
      if (msg.includes("auth/wrong-password")) return "Incorrect password.";
      if (msg.includes("auth/email-already-in-use")) return "An account with this email already exists.";
      if (msg.includes("auth/weak-password")) return "Password is too weak (must be at least 6 characters).";
      if (msg.includes("auth/internal-error")) return "Security Check Failed. Please verify 'localhost' or your domain is in Firebase Auth settings.";
      if (msg.includes("permission-denied")) return "Database Permission Error: Please check Firestore Rules.";
      if (msg.includes("auth/too-many-requests")) return "Too many attempts. Please try again later.";
      return msg;
  };

  const handlePasswordReset = async () => {
      const normalizedEmail = email.trim().toLowerCase();
      if (!normalizedEmail) {
          setError("Please enter your email address to reset password.");
          return;
      }
      setIsLoading(true);
      setError(null);
      try {
          await sendPasswordResetEmail(auth, normalizedEmail);
          setInfoMessage("Password reset email sent! Check your inbox.");
          setShowResetButton(false);
      } catch (err) {
          console.error(err);
          setError("Failed to send reset email. Ensure the email is correct.");
      } finally {
          setIsLoading(false);
      }
  };

  const handlePreApprovedLogin = async (email, password, role) => {
      try {
          const q = query(collection(db, "pre_approved_creds"), where("email", "==", email));
          let snap;
          try { snap = await getDocs(q); } catch (dbErr) { throw new Error("Database Access Error: Firestore rules may be blocking this check. (permission-denied)"); }

          if (!snap.empty) {
              const credData = snap.docs[0].data();
              if (credData.role !== role) throw new Error(`Role Mismatch: This email is registered as '${credData.role}', not '${role}'.`);
              if (credData.password.trim() !== password.trim()) throw new Error("Incorrect Password for this pre-approved account.");

              const userCredential = await createUserWithEmailAndPassword(auth, email, password);
              const user = userCredential.user;
              const profileData: any = {
                  uid: user.uid,
                  name: credData.name,
                  email: user.email,
                  role: role,
                  createdAt: new Date().toISOString(),
                  onboardingComplete: true
              };
              if (role === 'institution') { profileData.institutionName = credData.institutionName; profileData.institutionCode = credData.institutionCode; }
              else if (role === 'teacher') { 
                  profileData.institutionId = credData.institutionId; 
                  profileData.institutionName = credData.institutionName; 
                  try {
                      const batchQ = query(collection(db, "batches"), where("teacherEmail", "==", email));
                      const batchSnap = await getDocs(batchQ);
                      await Promise.all(batchSnap.docs.map(b => updateDoc(b.ref, { teacherId: user.uid })));
                  } catch (batchErr) {}
              }
              await setDoc(doc(db, "users", user.uid), profileData);
              if (updateLocalProfile) updateLocalProfile(profileData);
              return true; 
          }
          return false; 
      } catch (e) {
          if (e.message.includes("Incorrect Password") || e.message.includes("Role Mismatch") || e.message.includes("Database Access Error")) throw e;
          if (e.message.includes("email-already-in-use")) throw new Error("Account exists but login failed. Please check your password or reset it.");
          return false;
      }
  };

  const sendOtpEmail = async (email, name, otp) => {
      console.log("Attempting to send OTP email to:", email);
      
      // IMMEDIATE FAILSAFE: 
      // If EmailJS script isn't loaded or fails to send quickly, show the code in an alert.
      // Increased timeout to 4000ms (4 seconds) to ensure real email has time to send on slow networks.
      const fallbackTimer = setTimeout(() => {
          console.warn("Email timeout reached. Triggering manual alert fallback.");
          alert(`[VERIFICATION CODE]\n\nYour Verification Code is: ${otp}\n\n(We displayed this alert because the email delivery was delayed)`);
      }, 4000);

      try {
          const emailjs = (window as any).emailjs;
          if (!emailjs) {
              console.warn("EmailJS SDK not loaded. Proceeding with fallback.");
              // Don't verify or return, let the fallback timer handle the alert.
              return true; 
          }

          emailjs.init(EMAILJS_PUBLIC_KEY);

          const templateParams = {
              to_name: name,
              to_email: email, 
              name: name,
              email: email,
              title: "Verification Code",
              message: `Your verification code is: ${otp}`,
              otp: otp
          };

          const response = await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, templateParams, EMAILJS_PUBLIC_KEY);
          console.log("Email sent successfully!", response.status, response.text);
          
          clearTimeout(fallbackTimer); // Email sent successfully, cancel fallback
          return true;
      } catch (error) {
          console.error("Failed to send email:", error);
          // Don't clear timeout, let the alert show as a backup.
          return true; 
      }
  };

  const handleEmailSubmit = async (evt) => {
    evt.preventDefault();
    setIsLoading(true);
    setError(null);
    setInfoMessage(null);
    setShowResetButton(false);

    const normalizedEmail = email.trim().toLowerCase();

    if (isSuperAdminMode) {
        if (normalizedEmail !== 'lrnaitech@gmail.com') { setError("Access Denied. Invalid Command Terminal Credentials."); setIsLoading(false); return; }
        if (password !== 'lrnai@1122@') { setError("Access Denied. Incorrect Command Terminal Password."); setIsLoading(false); return; }
    } else {
        if (normalizedEmail === 'lrnaitech@gmail.com') { setError("Super Admin must login via Command Terminal."); setIsLoading(false); return; }
    }

    try {
      if (isSignUp) {
        if (role !== 'student') throw new Error("Restricted Action.");
        if (!name.trim()) throw new Error("Name is required.");
        
        // --- OTP FLOW START ---
        if (verificationStep === 'details') {
            // Validation
            if (!normalizedEmail.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
                throw new Error("Invalid email format.");
            }
            if (password.length < 6) {
                throw new Error("Password must be at least 6 characters.");
            }

            // Generate OTP
            const code = Math.floor(100000 + Math.random() * 900000).toString();
            setGeneratedOtp(code);
            
            // SEND EMAIL (Non-blocking)
            sendOtpEmail(normalizedEmail, name, code);
            
            setVerificationStep('otp');
            setInfoMessage(`Sending verification code to ${normalizedEmail}...`);
            setIsLoading(false);
            return; // Stop here, wait for OTP input
        }

        // Verify OTP
        if (verificationStep === 'otp') {
            if (otpInput !== generatedOtp) {
                throw new Error("Invalid verification code. Please check and try again.");
            }
            // Proceed to actual signup
            await signup(name, normalizedEmail, password, role, null); 
        }
        // --- OTP FLOW END ---

      } else {
        try {
            const loginRole = isSuperAdminMode ? 'superadmin' : role;
            await login(normalizedEmail, password, loginRole);
        } catch (loginErr) {
            if (isSuperAdminMode && normalizedEmail === 'lrnaitech@gmail.com') {
                if (loginErr.message.includes("auth/wrong-password") || loginErr.message.includes("auth/invalid-login-credentials") || loginErr.message.includes("invalid-credential")) {
                    setError("Cloud Password Mismatch. The saved password for this account is different.");
                    setInfoMessage("You MUST reset the password to 'lrnai@1122@' (or any known password) to proceed.");
                    setShowResetButton(true); setIsLoading(false); return;
                }
                if (loginErr.message.includes("auth/user-not-found")) {
                    await signup("LrnAi Command", normalizedEmail, password, "superadmin", null);
                    if (onAuthSuccess) onAuthSuccess('superadmin'); return;
                }
            }
            if ((role === 'institution' || role === 'teacher') && (loginErr.message.includes("auth/user-not-found") || loginErr.message.includes("auth/invalid-login-credentials") || loginErr.message.includes("invalid-credential"))) {
                try {
                    const success = await handlePreApprovedLogin(normalizedEmail, password, role);
                    if (!success) throw new Error("Access Denied. You are not registered. Contact your administrator.");
                } catch (preApproveErr) { throw preApproveErr; }
            } else { throw loginErr; }
        }
      }
      if (onAuthSuccess && role) onAuthSuccess(role);
    } catch (err) { setError(getErrorMessage(err)); } finally { setIsLoading(false); }
  };

  const handleGoogleLogin = async () => {
      setIsLoading(true); setError(null);
      try { await loginWithGoogle(role); if (onAuthSuccess && role) onAuthSuccess(role); } 
      catch (err) { setError(getErrorMessage(err)); } finally { setIsLoading(false); }
  }

  const isStudent = role === 'student';

  return (
    <div className="w-full min-h-screen flex flex-col items-center justify-center p-4 z-20 relative">
        <div className="w-full max-w-md animate-fade-in">
            <button onClick={onBack} className="text-sm text-white/50 hover:text-white mb-8 flex items-center gap-2 transition-colors">
                <span>←</span> Back to Roles
            </button>
            
            <div className={`backdrop-blur-xl border p-8 md:p-10 rounded-3xl shadow-2xl relative overflow-hidden transition-colors duration-500 ${isSuperAdminMode ? 'bg-[#1a0f00]/90 border-amber-500/30' : 'bg-[#0d1025]/80 border-white/10'}`}>
                {isSuperAdminMode ? (
                    <div className="absolute -top-20 -right-20 w-40 h-40 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
                ) : (
                    <div className="absolute -top-20 -right-20 w-40 h-40 bg-teal-500/20 rounded-full blur-3xl pointer-events-none" />
                )}
                
                <h1 className={`text-3xl font-light text-white mb-2 relative z-10 ${isSuperAdminMode ? 'font-mono tracking-tighter' : ''}`}>{getRoleTitle()}</h1>
                <p className="text-white/40 text-sm mb-8 relative z-10">
                    {isSuperAdminMode ? "Authorized Personnel Only. Secure Channel." : (isStudent && isSignUp ? (verificationStep === 'otp' ? "Secure your account." : "Create your learning identity.") : "Enter credentials to access the neural network.")}
                </p>
                
                <form onSubmit={handleEmailSubmit} className="space-y-5 mt-4 relative z-10">
                    
                    {/* DETAILS FORM */}
                    {(!isSignUp || verificationStep === 'details') && (
                        <>
                            {isSignUp && (
                                <div>
                                    <label className="block text-xs font-bold text-white/40 uppercase tracking-widest mb-2">Full Name</label>
                                    <input type="text" value={name} onChange={(ev) => setName(ev.target.value)} className="w-full bg-black/30 p-4 rounded-xl border border-white/10 text-white focus:outline-none focus:border-teal-500/50 transition-colors placeholder-white/20" placeholder="John Doe" required />
                                </div>
                            )}
                            <div>
                                <label className={`block text-xs font-bold text-white/40 uppercase tracking-widest mb-2 ${isSuperAdminMode ? 'text-amber-500/50' : ''}`}>Email Identity</label>
                                <input type="email" value={email} onChange={(ev) => setEmail(ev.target.value)} className={`w-full bg-black/30 p-4 rounded-xl border border-white/10 text-white focus:outline-none transition-colors placeholder-white/20 ${isSuperAdminMode ? 'focus:border-amber-500/50 font-mono' : 'focus:border-teal-500/50'}`} placeholder="name@example.com" required />
                            </div>
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <label className={`block text-xs font-bold text-white/40 uppercase tracking-widest ${isSuperAdminMode ? 'text-amber-500/50' : ''}`}>Password</label>
                                    {!isSignUp && !isSuperAdminMode && <button type="button" onClick={handlePasswordReset} className="text-xs text-teal-400 hover:text-teal-300">Forgot Password?</button>}
                                </div>
                                <div className="relative">
                                    <input type={showPassword ? "text" : "password"} value={password} onChange={(ev) => setPassword(ev.target.value)} className={`w-full bg-black/30 p-4 rounded-xl border border-white/10 text-white focus:outline-none transition-colors placeholder-white/20 pr-12 ${isSuperAdminMode ? 'focus:border-amber-500/50 font-mono' : 'focus:border-teal-500/50'}`} placeholder="••••••••" required />
                                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:bg-white/5 rounded-full"><EyeIcon visible={showPassword} /></button>
                                </div>
                            </div>
                        </>
                    )}

                    {/* OTP FORM */}
                    {isSignUp && verificationStep === 'otp' && (
                        <div className="animate-fade-in space-y-4">
                            <div className="text-center p-4 bg-white/5 rounded-xl border border-white/5">
                                <p className="text-white/60 text-xs mb-2">Code sent to</p>
                                <p className="text-white font-medium text-sm">{email}</p>
                            </div>
                            
                            <div>
                                <label className="block text-xs font-bold text-teal-400 uppercase tracking-widest mb-2 text-center">Verification Code</label>
                                <input 
                                    type="text" 
                                    value={otpInput} 
                                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))} 
                                    className="w-full bg-black/40 p-4 rounded-xl border border-teal-500/50 text-white text-center text-3xl tracking-[0.5em] font-mono focus:outline-none focus:ring-2 focus:ring-teal-500/20 transition-all placeholder-white/10" 
                                    placeholder="••••••" 
                                    autoFocus
                                />
                            </div>
                            <div className="flex justify-between text-xs text-white/40 px-2">
                                <button type="button" onClick={() => { setVerificationStep('details'); setOtpInput(''); setError(null); }} className="hover:text-white transition-colors">Change Email</button>
                                <button type="button" onClick={() => { sendOtpEmail(email, name, generatedOtp); }} className="hover:text-teal-400 transition-colors font-semibold">Resend Code</button>
                            </div>
                        </div>
                    )}
                    
                    {error && (
                        <div className="text-red-200 text-sm text-center bg-red-900/30 p-4 rounded-xl border border-red-500/30 animate-pulse flex flex-col gap-3">
                            <div><span className="font-bold block mb-1">Error</span><span className="opacity-80 block">{error}</span></div>
                            {showResetButton && <button type="button" onClick={handlePasswordReset} className="w-full py-2 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors">Auto-Send Reset Link</button>}
                        </div>
                    )}
                    {infoMessage && <div className="text-green-200 text-sm text-center bg-green-900/30 p-4 rounded-xl border border-green-500/30 animate-fade-in">{infoMessage}</div>}
                    
                    <button type="submit" disabled={isLoading} className={`w-full py-4 bg-gradient-to-r text-white rounded-xl font-bold transition-all transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed mt-4 ${isSuperAdminMode ? 'from-amber-700 to-amber-600 hover:shadow-[0_0_20px_rgba(245,158,11,0.3)]' : 'from-teal-600 to-teal-500 hover:shadow-[0_0_20px_rgba(20,184,166,0.3)]'}`}>
                        {isLoading ? "Processing..." : (isSignUp ? (verificationStep === 'otp' ? "Verify & Create Account" : "Verify Email") : "Access System")}
                    </button>
                </form>

                {/* Social Login / Toggle Logic */}
                <div className="mt-6 relative z-10">
                    {isStudent && !isSignUp && (
                        <>
                            <div className="mb-6 flex items-center gap-4 text-white/20"><div className="h-px bg-white/10 flex-1"></div><span className="text-xs uppercase">Or</span><div className="h-px bg-white/10 flex-1"></div></div>
                            <button type="button" onClick={handleGoogleLogin} disabled={isLoading} className="w-full py-3 bg-white text-black rounded-xl font-bold hover:bg-gray-100 transition-colors flex items-center justify-center gap-3 mb-6"><GoogleIcon /> {isLoading ? "Connecting..." : "Sign in with Google"}</button>
                        </>
                    )}

                    {isStudent && (
                        <div className="text-center text-sm text-white/40 border-t border-white/5 pt-6">
                            {isSignUp ? "Already have an identity?" : "Need a new identity?"}
                            <button onClick={() => { setIsSignUp(!isSignUp); setError(null); setVerificationStep('details'); setOtpInput(''); }} className="font-bold text-teal-400 ml-2 hover:text-teal-300 transition-colors">{isSignUp ? "Sign In" : "Sign Up"}</button>
                        </div>
                    )}
                </div>

                {role === 'institution' && (
                    <div className="text-center mt-6 relative z-10 pt-4">
                        <button onClick={() => { setIsSuperAdminMode(!isSuperAdminMode); setError(null); setShowResetButton(false); }} className={`text-[10px] font-mono tracking-widest uppercase transition-colors ${isSuperAdminMode ? 'text-amber-500 hover:text-amber-400' : 'text-white/20 hover:text-white/40'}`}>
                            {isSuperAdminMode ? "[ Exit Terminal ]" : "Login Super Terminal"}
                        </button>
                    </div>
                )}
            </div>
        </div>
    </div>
  );
};

export default AuthPage;
