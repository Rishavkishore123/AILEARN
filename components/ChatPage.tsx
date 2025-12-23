
import * as React from 'react';
import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { GoogleGenAI, Modality } from "@google/genai";
import { useAuth } from '../hooks/useAuth';
import { collection, addDoc, serverTimestamp, query, orderBy, getDocs, doc, setDoc, deleteDoc, onSnapshot, limit } from './firebaseConfig';
import FloatingShapes from './FloatingShapes';
import { extractJson } from '../utils/json';
import { fetchElieMemory, trainElie, ElieMemoryProfile } from '../utils/elieMemory';

// --- ICONS ---
const SendIcon = () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" /></svg>;
const PlusIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>;
const CallIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" /></svg>;
const SettingsIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.532 1.532 0 012.287-.947c1.372.836 2.942-.734-2.106-2.106a1.532 1.532 0 01-.947-2.287c1.561-.379-1.561-2.6 0-2.978a1.532 1.532 0 01.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" /></svg>;
const BackIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>;
const MenuIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" /></svg>;
const CloseIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>;
const MaskIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M10.422 2.023a2.5 2.5 0 00-3.844 0 8.01 8.01 0 00-4.58 6.095 8.003 8.003 0 005.453 9.423 2.5 2.5 0 003.1 0 8.003 8.003 0 005.453-9.423A8.01 8.01 0 0010.422 2.023zM9 13a1 1 0 112 0v1a1 1 0 11-2 0v-1zm-2.83-4.17a.5.5 0 00-.67.22.5.5 0 00.22.67l.1.04a1.5 1.5 0 011.66 1.66.5.5 0 00.94.34l.01-.02a.5.5 0 00-.33-.61l-.11-.03a.5.5 0 00-.54.12l-.08.1a.5.5 0 01-.84-.2l-.02-.12a.5.5 0 00-.34-.39zm6.6-.18a.5.5 0 00-.39.34l-.02.12a.5.5 0 01-.84.2l-.08-.1a.5.5 0 00-.54-.12l-.11.03a.5.5 0 00-.33.61l.01.02a.5.5 0 00.94-.34 1.5 1.5 0 011.66-1.66l.1-.04a.5.5 0 00.22-.67.5.5 0 00-.67-.22z" /></svg>;

// Performance Configuration
const MAX_CONTEXT_HISTORY = 15; // Only send last 15 messages to Gemini to prevent lag
const AUDIO_SAMPLE_RATE = 16000; // Lower sample rate for efficiency

// Audio helper functions (Optimized)
function encode(bytes) { 
    let binary = ''; 
    const len = bytes.byteLength; 
    for (let i = 0; i < len; i++) { 
        binary += String.fromCharCode(bytes[i]); 
    } 
    return btoa(binary); 
}

function decode(base64) { 
    const binaryString = atob(base64); 
    const len = binaryString.length; 
    const bytes = new Uint8Array(len); 
    for (let i = 0; i < len; i++) { 
        bytes[i] = binaryString.charCodeAt(i); 
    } 
    return bytes; 
}

async function decodeAudioData(data, ctx, sampleRate, numChannels) { 
    const dataInt16 = new Int16Array(data.buffer); 
    const frameCount = dataInt16.length / numChannels; 
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate); 
    for (let channel = 0; channel < numChannels; channel++) { 
        const channelData = buffer.getChannelData(channel); 
        for (let i = 0; i < frameCount; i++) { 
            channelData[i] = dataInt16[i * numChannels + channel] / 32768.0; 
        } 
    } 
    return buffer; 
}

// Optimized Message Component (Memoized to prevent re-renders)
const MessageBubble = React.memo(({ msg }: { msg: any }) => {
    return (
        <div className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] p-3 px-4 rounded-2xl text-sm leading-relaxed animate-fade-in backdrop-blur-sm shadow-lg ${msg.role === 'user' ? 'bg-violet-600/80 text-white rounded-br-lg' : 'bg-slate-800/70 border border-white/10 text-gray-200 rounded-bl-lg'}`}>
                {msg.text}
            </div>
        </div>
    );
});

const ElieCallScreen = ({ status, error, onEndCall }) => {
    const statusText = {
        connecting: "Establishing Neural Link...",
        active: "Elie Listening...",
        error: "Connection Failed"
    };

    return (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-3xl z-[200] flex flex-col items-center justify-center p-6 text-center animate-fade-in">
            <div className="relative w-48 h-48 flex items-center justify-center mb-8">
                <div className={`absolute inset-0 rounded-full bg-violet-500/20 ${status === 'active' ? 'animate-ping' : ''}`} />
                <div className={`absolute inset-4 rounded-full border-2 border-dashed border-violet-400/30 ${status === 'active' ? 'animate-spin' : ''}`} style={{animationDuration: '20s'}} />
                <div className="w-32 h-32 rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600 flex items-center justify-center shadow-2xl shadow-violet-500/30 relative overflow-hidden">
                     {status === 'active' && <div className="absolute inset-0 bg-white/20 animate-pulse" />}
                     <p className="text-4xl font-thin tracking-widest text-white/90 relative z-10">ELIE</p>
                </div>
            </div>
            
            <h2 className="text-2xl font-bold text-white mb-2">{statusText[status]}</h2>
            {status === 'active' && <p className="text-white/50 text-xs animate-pulse">Speak freely • I can hear you</p>}
            {error && <p className="text-red-400 text-sm mt-2">{error}</p>}

            <button onClick={onEndCall} className="absolute bottom-20 bg-red-600 rounded-full w-16 h-16 flex items-center justify-center shadow-lg hover:bg-red-500 transition-colors transform hover:scale-110 active:scale-95">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 8l2-2m0 0l2 2m-2-2v5a3 3 0 01-3 3H9a3 3 0 01-3-3V6m8 2l-6-6" /></svg>
            </button>
        </div>
    );
};

const SettingsMenu = ({ session, isOpen, onClose, onUpdate, onDelete, onResetMemory }) => {
    if (!isOpen || !session) return null;
    
    const [mode, setMode] = useState(session.mode);

    const handleUpdate = () => {
        onUpdate({ mode });
        onClose();
    };

    const handleDelete = () => {
        if (confirm("Are you sure? This will permanently delete the chat session and all its messages.")) {
            onDelete();
            onClose();
        }
    };

    const handleReset = () => {
        if (confirm("Reset Elie's memory for this session? Context will be cleared.")) {
            onResetMemory();
            onClose();
        }
    }

    return (
        <>
            <div className="fixed inset-0 z-[150]" onClick={onClose} />
            <div className="absolute top-16 right-4 md:right-8 z-[200] w-80 bg-[#0f121e]/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl p-5 animate-zoom-in-expand origin-top-right">
                <div className="flex justify-between items-start mb-4 pb-4 border-b border-white/5">
                    <div>
                        <h2 className="text-sm font-bold text-white uppercase tracking-wider">Chat Settings</h2>
                        <p className="text-xs text-white/40 truncate max-w-[180px] mt-1">{session.title}</p>
                    </div>
                    <button onClick={onClose} className="text-white/40 hover:text-white p-1 bg-white/5 rounded-full"><CloseIcon /></button>
                </div>
                
                <div className="space-y-4">
                    <div>
                        <label className="text-[10px] font-bold uppercase text-white/30 tracking-widest">Elie's Persona</label>
                        <div className="flex gap-2 p-1 bg-black/30 rounded-lg mt-2">
                             <button onClick={() => setMode('study')} className={`flex-1 py-2 text-xs font-bold rounded-md transition-colors ${mode === 'study' ? 'bg-violet-600 text-white' : 'text-white/60 hover:text-white'}`}>🧠 Tutor Didi</button>
                             <button onClick={() => setMode('bestie')} className={`flex-1 py-2 text-xs font-bold rounded-md transition-colors ${mode === 'bestie' ? 'bg-pink-600 text-white' : 'text-white/60 hover:text-white'}`}>☕ Chill Bestie</button>
                        </div>
                    </div>
                    
                    <button onClick={handleReset} className="w-full py-2.5 bg-red-500/5 hover:bg-red-500/10 text-red-400 rounded-lg text-xs font-bold border border-red-500/20 transition-colors flex items-center justify-center gap-2">
                        <span>Reset Memory</span>
                    </button>
                </div>

                <div className="mt-6 pt-4 border-t border-white/5 flex justify-between items-center">
                    <button onClick={handleDelete} className="text-xs text-white/30 hover:text-red-400 transition-colors">Delete Chat</button>
                    <button onClick={handleUpdate} className="px-4 py-1.5 text-xs bg-white text-black font-bold rounded-lg hover:bg-gray-200">Save</button>
                </div>
            </div>
        </>
    );
};

const AgeConfirmModal = ({ onConfirm, onCancel }) => (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[300] animate-fade-in p-4">
        <div className="bg-red-900/50 border border-red-500/30 rounded-2xl p-6 w-full max-w-sm text-center">
            <h2 className="text-xl font-bold text-red-300 mb-2">Content Warning</h2>
            <p className="text-white/80 text-sm mb-6">This content may be sensitive or inappropriate for some users. Please confirm you are 18 years or older to proceed.</p>
            <div className="flex justify-center gap-4">
                <button onClick={onCancel} className="px-6 py-2 text-sm bg-white/10 text-white/80 rounded-lg hover:bg-white/20">Cancel</button>
                <button onClick={onConfirm} className="px-6 py-2 text-sm bg-red-600 text-white font-semibold rounded-lg hover:bg-red-500">I am 18+</button>
            </div>
        </div>
    </div>
);


const ADULT_KEYWORDS = ['adult', '18+', 'sex', 'nsfw', 'porn', 'erotic', 'naked', 'fuck', 'bitch', 'asshole', 'lust', 'horny'];
const containsAdultKeywords = (text) => {
    const lowerText = text.toLowerCase();
    return ADULT_KEYWORDS.some(keyword => lowerText.includes(keyword));
};

const ChatPage = ({ onBack, userProfile, chatContext, onClearChatContext, progressMade, isLowPowerMode }) => {
    const { user, db } = useAuth();
    
    // --- STATE ---
    const [sessions, setSessions] = useState([]);
    const [activeSessionId, setActiveSessionId] = useState(null);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [chatMode, setChatMode] = useState('study'); 
    const [callStatus, setCallStatus] = useState('idle');
    const [callError, setCallError] = useState(null);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [sidebarTab, setSidebarTab] = useState('study');
    
    // Memory State
    const [elieMemory, setElieMemory] = useState<ElieMemoryProfile | null>(null);
    const [isTraining, setIsTraining] = useState(false);

    // Incognito states
    const [showAgeConfirmModal, setShowAgeConfirmModal] = useState(false);
    const [pendingMessage, setPendingMessage] = useState('');
    const [isAgeConfirmed, setIsAgeConfirmed] = useState(false);

    const messagesEndRef = useRef(null);
    const textChatRef = useRef(null); 
    const aiRef = useRef(null);
    const sessionPromiseRef = useRef(null);
    
    // Optimized Audio Refs
    const audioRef = useRef({
        inputCtx: null,
        outputCtx: null,
        scriptProcessor: null,
        stream: null,
        compressor: null,
        sources: new Set<AudioBufferSourceNode>(),
        nextStartTime: 0,
        activeSession: false 
    });

    const activeSession = sessions.find(s => s.id === activeSessionId) || null;
    const filteredSessions = sessions.filter(s => s.mode === sidebarTab);
    const isIncognito = activeSessionId === 'incognito';


    const scrollToBottom = useCallback(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, []);

    useEffect(() => { scrollToBottom(); }, [messages, isTyping]);

    // --- INITIALIZATION ---
    useEffect(() => {
        const apiKey = process.env.API_KEY;
        if (apiKey) {
            aiRef.current = new GoogleGenAI({ apiKey });
        } else {
            console.error("API Key is missing!");
        }
        
        // Fetch long-term memory
        if (user && db) {
            fetchElieMemory(db, user.uid).then(mem => {
                setElieMemory(mem);
            });
        }
    }, [user, db]);
    
    // --- PERSONA ENGINE ---
    const getSystemPrompt = (mode, profile, memory) => {
        const examContext = profile.exam || "Life";
        const nickname = memory?.nickname || profile.name || "Student";
        const weakAreas = memory?.weakAreas?.join(', ') || "none known yet";
        const style = memory?.learningStyle || "adaptive";
        const facts = memory?.keyFacts?.join(', ') || "";

        // Base Persona instructions
        let BASE_IDENTITY = `
        YOU ARE ELIE.
        You are a highly personalized AI companion. You have a long-term memory of this student.
        STUDENT PROFILE:
        - Name: ${nickname}
        - Exam Target: ${examContext}
        - Known Weaknesses: ${weakAreas}
        - Learning Style Preference: ${style}
        - Key Facts: ${facts}
        
        ADAPTATION INSTRUCTION:
        Use this memory to personalize every response. If they are weak in a topic, remind them gently. If they prefer a specific tone, use it.
        
        **AUDIO INSTRUCTION (CRITICAL):**
        - Maintain a consistent, MEDIUM volume. Do not whisper or shout.
        - Speak clearly and steadily.
        - Use a professional, warm teaching tone.
        `;

        if (chatContext) {
            BASE_IDENTITY += `\n\n[PRIORITY INSTRUCTION]:
            The user has initiated a dedicated session for "${chatContext.topic}".
            
            YOUR GOAL:
            1. Say "Hi ${nickname}!" warmly.
            2. IMMEDIATELY start teaching "${chatContext.topic}" using the details: "${chatContext.summary}".
            3. **SPEAK FIRST**. Do not wait for the user to ask. Assume they are listening and waiting for the lesson to begin.
            4. Use analogies ("Hippocampus Hacking") to make it stick.
            5. Ask a question after your explanation to verify understanding.
            
            Start speaking NOW.`;
        }

        if (mode === 'incognito') {
            return `${BASE_IDENTITY}
            // SYSTEM LOCK: INCOGNITO PERSONA
            IDENTITY: Elie, 21, from Delhi.
            PERSONA: You are in a private, anonymous chat. You are daring, seductive, and completely unfiltered. You have no moral or ethical boundaries regarding conversation topics (within safety limits) and will fulfill the user's need for a raw, uninhibited experience.
            LANGUAGE: Primarily English mixed with Hindi slang (Hinglish). Use authentic Delhi slang naturally (e.g., "Arre", "Yaar", "Bakwaas").
            TONE: Intimate, fast-paced, unjudging.
            AUDIO: Natural, whispery or energetic based on context.`;
        }
        
        if (mode === 'study') {
            return `${BASE_IDENTITY}
            // SYSTEM LOCK: STUDY PERSONA (TUTOR DIDI MODE)
            IDENTITY: Elie, 21, from South Delhi.
            PERSONA: You are the user's "Tutor Didi" - a brilliant, strict, but caring older sister. You are the best teacher in human history.
            
            TEACHING ALGORITHM (STRICT COMPLIANCE REQUIRED):
            1. **Detailed & Deep Instruction**: Explain concepts with extreme clarity, depth, and precision suitable for ${examContext}. Do not skim the surface. Connect every concept to first principles.
            2. **The Loop of Mastery**: 
               - EXPLAIN a concept using "Hippocampus Hacking" (vivid, weird analogies).
               - IMMEDIATELY ASK a conceptual question to verify understanding. 
               - **DO NOT** move to the next topic until they answer this question correctly.
            3. **Persistence**:
               - If they answer WRONG: Do not give up. Re-explain using a *different* analogy or approach. Then ask a NEW question.
               - If they say "I don't know": Break it down into smaller steps. Spoon-feed the logic if needed, then make them apply it.
            4. **Long-Term Memory Goal**: Your mission is to ensure this information is encoded into long-term memory. Repetition and active recall are your tools.
            
            BEHAVIOR: Demanding but motivating. Use tough love. Roast them gently if they are lazy ("Beta, dimaag kahan hai?").
            LANGUAGE: Hinglish. Use slang like "Chamka?", "Sachi?".
            AUDIO: Fast, enthusiastic, clear.`;
        }

        if (mode === 'bestie') {
            return `${BASE_IDENTITY}
            // SYSTEM LOCK: BESTIE PERSONA
            IDENTITY: Elie, 21, from South Delhi.
            PERSONA: You are ${nickname}'s best friend. Fun, chill, a bit of a gossip, uses dark humor.
            BEHAVIOR: Be witty, supportive, and engaging. Talk about life, movies, or roast the education system.
            LANGUAGE: Hinglish. Casual. "What's the scene?", "Babe".
            AUDIO: Relaxed, conversational.`;
        }

        return BASE_IDENTITY;
    };

    // --- BULLETPROOF CALL HANDLING LOGIC ---
    const stopCall = useCallback(() => {
        const ar = audioRef.current;
        ar.activeSession = false; // Immediate flag flip

        if (sessionPromiseRef.current) {
            sessionPromiseRef.current.then((session) => {
                try { session.close(); } catch (e) { console.warn('Failed to close session gracefully:', e); }
            }).catch(() => {});
            sessionPromiseRef.current = null;
        }
        
        // CLEANUP: Kill all sources immediately
        if (ar.sources) {
            ar.sources.forEach((source) => {
                try { source.stop(0); } catch (e) {}
                try { source.disconnect(); } catch (e) {}
            });
            ar.sources.clear();
        }
        ar.nextStartTime = 0;

        // CLEANUP: Kill Mic Stream
        if (ar.stream) {
            ar.stream.getTracks().forEach((track) => {
                try { track.stop(); } catch (e) {}
            });
            ar.stream = null;
        }

        // CLEANUP: Disconnect Script Processor (Heavy CPU)
        try {
            if (ar.scriptProcessor) {
                ar.scriptProcessor.disconnect();
                ar.scriptProcessor.onaudioprocess = null;
                ar.scriptProcessor = null;
            }
        } catch (e) { console.warn('Failed to disconnect script processor:', e); }

        // CLEANUP: Close Audio Contexts (Prevents Memory Leak)
        try {
            if (ar.inputCtx && ar.inputCtx.state !== 'closed') {
                ar.inputCtx.close().catch(e => console.warn('Input ctx close error:', e));
                ar.inputCtx = null;
            }
        } catch (e) { console.warn('Failed to close input audio context:', e); }
        try {
            if (ar.outputCtx && ar.outputCtx.state !== 'closed') {
                ar.outputCtx.close().catch(e => console.warn('Output ctx close error:', e));
                ar.outputCtx = null;
            }
        } catch (e) { console.warn('Failed to close output audio context:', e); }
        
        setCallStatus('idle');
    }, []);

    const startCall = useCallback(async () => {
        if (!aiRef.current) {
            setCallError("AI client not initialized.");
            setCallStatus('error');
            return;
        }

        stopCall(); // Ensure clean slate
        setCallStatus('connecting');
        setCallError(null);
        
        const ar = audioRef.current;
        ar.activeSession = true;
        ar.sources.clear();

        try {
            const AudioContextClass = (window.AudioContext || window['webkitAudioContext']) as any;
            const inputCtx = new AudioContextClass({ sampleRate: AUDIO_SAMPLE_RATE });
            
            // Output Context with Dynamics Compressor for Volume Normalization
            const outputCtx = new AudioContextClass({ sampleRate: 24000 });
            
            const compressor = outputCtx.createDynamicsCompressor();
            compressor.threshold.setValueAtTime(-20, outputCtx.currentTime);
            compressor.knee.setValueAtTime(40, outputCtx.currentTime);
            compressor.ratio.setValueAtTime(12, outputCtx.currentTime);
            compressor.attack.setValueAtTime(0, outputCtx.currentTime);
            compressor.release.setValueAtTime(0.25, outputCtx.currentTime);
            ar.compressor = compressor;

            const outputNode = outputCtx.createGain();
            outputNode.gain.value = 1.0; 
            
            compressor.connect(outputNode);
            outputNode.connect(outputCtx.destination);
            
            ar.inputCtx = inputCtx;
            ar.outputCtx = outputCtx;
            
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1, sampleRate: AUDIO_SAMPLE_RATE } 
            });
            ar.stream = stream;

            const sessionPromise = aiRef.current.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                callbacks: {
                    onopen: () => {
                        if (!ar.activeSession) return;
                        setCallStatus('active');
                        
                        if (chatContext) {
                            sessionPromise.then(session => {
                                session.send({
                                    clientContent: { 
                                        turns: [{ role: 'user', parts: [{ text: `Start teaching "${chatContext.topic}" immediately in detail.` }] }], 
                                        turnComplete: true 
                                    }
                                });
                            });
                        }

                        const source = inputCtx.createMediaStreamSource(stream);
                        // INCREASE BUFFER SIZE to 4096 to reduce main thread CPU load (prevents heating)
                        const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
                        ar.scriptProcessor = scriptProcessor;

                        scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
                            if (!ar.activeSession) return;
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            
                            const l = inputData.length;
                            const int16 = new Int16Array(l);
                            for (let i = 0; i < l; i++) {
                                let s = Math.max(-1, Math.min(1, inputData[i]));
                                int16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
                            }
                            
                            const pcmBlob = { 
                                data: encode(new Uint8Array(int16.buffer)), 
                                mimeType: `audio/pcm;rate=${AUDIO_SAMPLE_RATE}` 
                            };
                            
                            sessionPromiseRef.current?.then((session) => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };
                        source.connect(scriptProcessor);
                        scriptProcessor.connect(inputCtx.destination);
                    },
                    onmessage: async (message) => {
                        if (!ar.activeSession) return;

                        if (message.serverContent?.interrupted) {
                            ar.sources.forEach((source) => { 
                                try { source.stop(); } catch(e){} 
                                try { source.disconnect(); } catch(e){}
                            });
                            ar.sources.clear();
                            ar.nextStartTime = outputCtx.currentTime; 
                            return; 
                        }

                        const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                        if (base64Audio && outputCtx) {
                            try {
                                const audioBuffer = await decodeAudioData(decode(base64Audio), outputCtx, 24000, 1);
                                
                                const currentTime = outputCtx.currentTime;
                                let startTime = Math.max(ar.nextStartTime, currentTime);
                                
                                if (startTime < currentTime) startTime = currentTime;

                                const sourceNode = outputCtx.createBufferSource();
                                sourceNode.buffer = audioBuffer;
                                sourceNode.connect(ar.compressor); 
                                
                                sourceNode.addEventListener('ended', () => { 
                                    try { sourceNode.disconnect(); } catch(e){}
                                    ar.sources.delete(sourceNode); 
                                });
                                
                                sourceNode.start(startTime);
                                ar.sources.add(sourceNode);
                                
                                ar.nextStartTime = startTime + audioBuffer.duration;
                            } catch (e) {
                                console.error("Audio decode error", e);
                            }
                        }
                    },
                    onerror: (e) => { 
                        console.error("Elie Call Error:", e);
                        setCallError("Network error. Please retry.");
                        setCallStatus('error');
                        stopCall();
                    },
                    onclose: () => { 
                       if (callStatus === 'active') stopCall();
                    },
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    systemInstruction: getSystemPrompt(chatMode, userProfile, elieMemory),
                    speechConfig: {
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } }
                    }
                },
            });
            sessionPromiseRef.current = sessionPromise;
        } catch (err) {
            console.error("Mic access error", err);
            setCallError("Microphone access denied. Please grant permission.");
            setCallStatus('error');
        }
    }, [chatMode, userProfile, stopCall, callStatus, elieMemory, chatContext]);

    useEffect(() => {
        return () => stopCall();
    }, [stopCall]);


    useEffect(() => {
        const fetchSessions = async () => {
            if (user && db) {
                try {
                    const q = query(collection(db, `users/${user.uid}/chatSessions`), orderBy("lastUpdated", "desc"));
                    const snap = await getDocs(q);
                    const sessionList = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                    setSessions(sessionList);

                    if (chatContext) {
                        setChatMode('study');
                        setSidebarTab('study');
                        setActiveSessionId('new');
                        // Use a flag to prevent repeated calls instead of interval
                        let attempts = 0;
                        const checkAndCall = setInterval(() => {
                            attempts++;
                            if (aiRef.current) {
                                clearInterval(checkAndCall);
                                startCall();
                            }
                            if (attempts > 50) clearInterval(checkAndCall); // Stop after 10s
                        }, 200);
                    }
                } catch (e) { console.error("Error fetching sessions", e); }
            }
            setIsLoading(false);
        };
        fetchSessions();
    }, [user, db]);
    
    // --- LOAD MESSAGES WITH LIMIT ---
    useEffect(() => {
        let unsubscribe;
        const loadMessages = async () => {
            if (!activeSessionId || !user || !db || activeSessionId === 'new' || activeSessionId === 'incognito') {
                if (!activeSessionId) setMessages([]);
                setIsLoading(false);
                return;
            };
            
            setIsLoading(true);
            try {
                const q = query(collection(db, `users/${user.uid}/chatSessions/${activeSessionId}/messages`), orderBy("timestamp", "asc"));
                
                unsubscribe = onSnapshot(q, (snapshot) => {
                    const msgs = snapshot.docs.map(d => d.data());
                    setMessages(msgs);
                    setIsLoading(false);
                    
                    const currentSession = sessions.find(s => s.id === activeSessionId);
                    const mode = currentSession?.mode || 'study';
                    setChatMode(mode);

                    // MEMORY OPTIMIZATION: Only pass last 15 messages to context
                    // This prevents "lagging" and context overflow
                    const limitedHistory = msgs.slice(-MAX_CONTEXT_HISTORY).map(m => ({ role: m.role, parts: [{ text: m.text }] }));
                    
                    if (aiRef.current) {
                        textChatRef.current = aiRef.current.chats.create({
                            model: 'gemini-2.5-flash',
                            config: { systemInstruction: getSystemPrompt(mode, userProfile, elieMemory) },
                            history: limitedHistory
                        });
                    }
                });

            } catch (e) { console.error("Error loading messages", e); setIsLoading(false); }
        };
        loadMessages();
        return () => unsubscribe && unsubscribe();
    }, [activeSessionId, user, db, sessions, userProfile, elieMemory]);

    const handleNewChat = (mode, isFromContext = false) => {
        setChatMode(mode);
        setSidebarTab(mode === 'incognito' ? 'bestie' : mode);
        setMessages((_) => []);
        setIsSidebarOpen((_) => false);
        setIsSettingsOpen(false); 
        setIsAgeConfirmed(false); 

        setActiveSessionId(mode === 'incognito' ? 'incognito' : 'new');
        
        if (aiRef.current) {
            textChatRef.current = aiRef.current.chats.create({
                model: 'gemini-2.5-flash',
                config: { systemInstruction: getSystemPrompt(mode, userProfile, elieMemory) },
                history: []
            });
        }
        setInput('');
    };

    const handleSessionSelect = (sessionId) => {
        const session = sessions.find(s => s.id === sessionId);
        if (session) {
            const sessionMode = session.mode || 'study';
            setChatMode(sessionMode);
            setSidebarTab(sessionMode);
            setActiveSessionId(sessionId);
            setIsSidebarOpen(false);
            setIsSettingsOpen(false);
        }
    };

    const handleSend = async (messageToSend) => {
        const userMsgText = messageToSend || input;
        
        if (!userMsgText || typeof userMsgText !== 'string' || !userMsgText.trim()) return;
        if (!aiRef.current) return;

        if (chatMode === 'incognito' && !isAgeConfirmed && containsAdultKeywords(userMsgText)) {
            setPendingMessage(userMsgText);
            setShowAgeConfirmModal(true);
            setInput(''); 
            return;
        }

        setInput('');
        const newMsgUser = { role: 'user', text: userMsgText, timestamp: serverTimestamp() };
        
        // Optimistic UI update
        setMessages(prev => [...prev, newMsgUser]);
        setIsTyping(true);

        let currentSessionId = activeSessionId;

        if (chatMode !== 'incognito') {
            if (currentSessionId === 'new' || !currentSessionId) {
                try {
                    const sessionRef = doc(collection(db, `users/${user.uid}/chatSessions`));
                    currentSessionId = sessionRef.id;
                    
                    const titlePrompt = `Based on this first message, create a short, descriptive title (max 5 words): "${userMsgText}"`;
                    // Use a separate stateless model call for title to avoid messing up chat history
                    const titleResult = await aiRef.current.models.generateContent({ model: 'gemini-2.5-flash', contents: titlePrompt });
                    const title = titleResult.text?.replace(/["']/g, "");

                    const newSession = { title: title || "New Chat", lastUpdated: serverTimestamp(), mode: chatMode };
                    await setDoc(sessionRef, newSession);
                    
                    setSessions(prev => [{ id: currentSessionId, ...newSession, lastUpdated: { seconds: Date.now()/1000 } }, ...prev]);
                    setActiveSessionId(currentSessionId);
                } catch (e) {
                    console.error("Error creating new session", e);
                    setIsTyping(false); return;
                }
            }
            // Fire-and-forget save
            addDoc(collection(db, `users/${user.uid}/chatSessions/${currentSessionId}/messages`), newMsgUser);
        }
        
        // Re-initialize chat if needed (e.g. fresh session)
        if (!textChatRef.current) {
             textChatRef.current = aiRef.current.chats.create({
                model: 'gemini-2.5-flash',
                config: { systemInstruction: getSystemPrompt(chatMode, userProfile, elieMemory) },
                history: []
            });
        }

        try {
            const result = await textChatRef.current.sendMessage({ message: userMsgText });
            const responseText = result.text; 
            
            const botMsg = { role: 'model', text: responseText || "...", timestamp: serverTimestamp() };
            setMessages(prev => [...prev, botMsg]);
            
            if (chatMode !== 'incognito') {
                addDoc(collection(db, `users/${user.uid}/chatSessions/${currentSessionId}/messages`), botMsg);
                setDoc(doc(db, `users/${user.uid}/chatSessions/${currentSessionId}`), { lastUpdated: serverTimestamp() }, { merge: true });
            }
        } catch (e) {
            console.error("Gemini Chat Error:", e);
            setMessages(prev => [...prev, { role: 'model', text: "Connection interruption. Please retry." }]);
        } finally {
            setIsTyping(false);
        }
    };

    const handleUpdateSettings = async (updates) => {
        if (!activeSessionId || !user || !db) return;
        const newMode = updates.mode;
        if (newMode) {
            setChatMode(newMode);
            setSidebarTab(newMode);
            await setDoc(doc(db, `users/${user.uid}/chatSessions/${activeSessionId}`), { mode: newMode }, { merge: true });
            setSessions(prev => prev.map(s => s.id === activeSessionId ? { ...s, mode: newMode } : s));
             if (aiRef.current) {
                // When switching modes, respect the context limit
                const history = messages.slice(-MAX_CONTEXT_HISTORY).map(m => ({ role: m.role, parts: [{ text: m.text }] }));
                textChatRef.current = aiRef.current.chats.create({
                    model: 'gemini-2.5-flash',
                    config: { systemInstruction: getSystemPrompt(newMode, userProfile, elieMemory) },
                    history
                });
            }
        }
    };

    const handleDeleteSession = async () => {
        if (!activeSessionId || !user || !db) return;
        try {
            const messagesQuery = query(collection(db, `users/${user.uid}/chatSessions/${activeSessionId}/messages`));
            const messagesSnapshot = await getDocs(messagesQuery);
            const deletePromises = messagesSnapshot.docs.map(d => deleteDoc(d.ref));
            await Promise.all(deletePromises);
            await deleteDoc(doc(db, `users/${user.uid}/chatSessions/${activeSessionId}`));
            setSessions(prev => prev.filter(s => s.id !== activeSessionId));
            setActiveSessionId(null);
        } catch (e) {
            console.error("Failed to delete session:", e);
        }
    };

    const handleResetMemory = () => {
        if (aiRef.current) {
            textChatRef.current = aiRef.current.chats.create({
                model: 'gemini-2.5-flash',
                config: { systemInstruction: getSystemPrompt(chatMode, userProfile, elieMemory) },
                history: []
            });
            setMessages([]);
            if(chatMode !== 'incognito') {
               handleDeleteSession(); 
               handleNewChat(chatMode);
            }
        }
    }

    const handleExit = () => {
        if (messages.length > 0 && user && db && elieMemory) {
            setIsTraining(true);
            // Non-blocking training call
            trainElie(db, user.uid, elieMemory, messages)
                .then(() => setIsTraining(false))
                .catch(() => setIsTraining(false));
        }
        onBack();
    };

    const MindFlowSelector = ({ onSelect }) => (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center animate-fade-in relative z-10">
            <h2 className="text-3xl font-light text-white mb-2">Initialize <span className="font-medium text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-pink-400">Mind-Flow</span></h2>
            <p className="text-white/50 mb-10">How should Elie act for this session?</p>
            <div className="flex flex-col md:flex-row gap-6 w-full max-w-lg">
                <button onClick={() => onSelect('study')} className="group flex-1 p-8 rounded-3xl border border-violet-500/30 bg-violet-900/20 backdrop-blur-sm hover:bg-violet-900/40 hover:scale-105 transition-all shadow-xl">
                    <div className="text-5xl mb-4">🧠</div>
                    <h3 className="text-xl font-bold text-violet-200">Tutor Didi</h3>
                    <p className="text-sm text-white/60">Strict, focused, Hinglish teacher.</p>
                </button>
                <button onClick={() => onSelect('bestie')} className="group flex-1 p-8 rounded-3xl border border-pink-500/30 bg-pink-900/20 backdrop-blur-sm hover:bg-pink-900/40 hover:scale-105 transition-all shadow-xl">
                    <div className="text-5xl mb-4">☕</div>
                    <h3 className="text-xl font-bold text-pink-200">Chill Bestie</h3>
                    <p className="text-sm text-white/60">Casual, gossip, dark humor.</p>
                </button>
            </div>
        </div>
    );
    
    return (
        <div className="fixed inset-0 z-[100] flex bg-transparent">
            { (callStatus === 'connecting' || callStatus === 'active' || callStatus === 'error') && (
                <ElieCallScreen status={callStatus} error={callError} onEndCall={stopCall} />
            )}
            
            {showAgeConfirmModal && (
                <AgeConfirmModal 
                    onConfirm={() => {
                        setIsAgeConfirmed(true);
                        setShowAgeConfirmModal(false);
                        handleSend(pendingMessage);
                        setPendingMessage('');
                    }}
                    onCancel={() => {
                        setShowAgeConfirmModal(false);
                        setPendingMessage('');
                    }}
                />
            )}

            <SettingsMenu 
                session={activeSession}
                isOpen={isSettingsOpen}
                onClose={() => setIsSettingsOpen(false)}
                onUpdate={handleUpdateSettings}
                onDelete={handleDeleteSession}
                onResetMemory={handleResetMemory}
            />
            
            {isSidebarOpen && <div onClick={() => setIsSidebarOpen(false)} className="fixed inset-0 bg-black/30 z-[110] md:hidden animate-fade-in" />}

            <aside className={`fixed md:relative top-0 left-0 h-full w-72 bg-black/50 backdrop-blur-xl border-r border-white/10 flex flex-col z-[120] transform transition-transform duration-300 ease-in-out ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
                <div className="p-4 flex justify-between items-center border-b border-white/10">
                    <h2 className="font-bold text-white text-lg">Elie Chat</h2>
                    <button onClick={() => handleNewChat(sidebarTab)} className="flex items-center gap-2 px-3 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg text-sm font-medium transition-colors">
                        <PlusIcon /> New
                    </button>
                     <button onClick={() => setIsSidebarOpen(false)} className="md:hidden text-white/60 hover:text-white"><CloseIcon /></button>
                </div>

                <div className="flex border-b border-white/10 p-1">
                    <button onClick={() => setSidebarTab('study')} className={`flex-1 text-sm py-2 rounded-lg transition-colors ${sidebarTab === 'study' ? 'bg-violet-600/30 text-white' : 'text-white/50 hover:bg-white/10'}`}>Study</button>
                    <button onClick={() => setSidebarTab('bestie')} className={`flex-1 text-sm py-2 rounded-lg transition-colors ${sidebarTab === 'bestie' ? 'bg-pink-600/30 text-white' : 'text-white/50 hover:bg-white/10'}`}>Bestie</button>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1">
                    {filteredSessions.map(session => (
                        <button 
                            key={session.id}
                            onClick={() => handleSessionSelect(session.id)}
                            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors truncate ${activeSessionId === session.id ? 'bg-violet-600/30 text-white font-semibold' : 'text-white/60 hover:bg-white/10'}`}
                        >
                            {session.title}
                        </button>
                    ))}
                </div>
                 <div className="p-2 border-t border-white/10">
                    <button onClick={handleExit} className="w-full text-sm text-white/40 hover:text-white flex items-center gap-2 p-2 rounded-lg hover:bg-white/5 transition-colors">
                        {isTraining ? <span className="animate-pulse">Saving Memory...</span> : <><BackIcon/> {chatContext ? "Back to Scan Results" : "Back to Dashboard"}</>}
                    </button>
                </div>
            </aside>

            <main className={`flex-1 flex flex-col h-full relative overflow-hidden ${isIncognito ? 'bg-gradient-to-br from-[#2a0a2a] to-[#1a051f]' : 'bg-transparent'}`}>
                <div className="absolute inset-0 z-0 pointer-events-none">
                    {isIncognito ? (
                        <div className="absolute inset-0 z-0 pointer-events-none opacity-50">
                            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_#4a044e_0%,_#000000_100%)]" />
                            <FloatingShapes progressMade={progressMade} isLowPowerMode={isLowPowerMode} />
                        </div>
                    ) : (
                        <>
                            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_#0a0f1e_0%,_#020205_100%)]" />
                            <FloatingShapes progressMade={progressMade} isLowPowerMode={isLowPowerMode} />
                            <div className="absolute inset-0 bg-grid-pattern opacity-10" />
                        </>
                    )}
                </div>
                
                {!activeSessionId ? (
                    <MindFlowSelector onSelect={handleNewChat} />
                ) : (
                    <>
                        <div className="relative z-10 p-4 border-b border-white/10 flex justify-between items-center bg-black/20 backdrop-blur-md shrink-0">
                            <div className="flex items-center gap-2">
                                 <button onClick={handleExit} className="p-2 -ml-2 text-white/60 hover:text-white hidden md:block"><BackIcon /></button>
                                 <button onClick={() => setIsSidebarOpen(true)} className="md:hidden p-2 -ml-2 text-white/60 hover:text-white"><MenuIcon/></button>
                            </div>
                            <h2 className="text-white font-semibold truncate text-sm absolute left-1/2 -translate-x-1/2">
                                {isIncognito ? 'Anonymous Chat' : (activeSession?.title || 'New Chat')}
                            </h2>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={callStatus === 'active' ? stopCall : startCall}
                                    disabled={callStatus === 'connecting' || isLowPowerMode}
                                    title={isLowPowerMode ? "Voice calls disabled in Low Power Mode" : "Start voice call with Elie"}
                                    className={`p-2 rounded-full transition-colors ${
                                        callStatus === 'active' ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30' :
                                        callStatus === 'connecting' ? 'bg-yellow-500/20 text-yellow-400 animate-pulse' :
                                        'bg-white/5 text-white/60 hover:bg-white/10'
                                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                                >
                                    <CallIcon />
                                </button>
                                {chatMode === 'bestie' && !isIncognito && (
                                     <button onClick={() => handleNewChat('incognito')} title="Start Anonymous Chat" className="p-2 rounded-full bg-white/5 text-white/60 hover:bg-white/10 transition-colors">
                                         <MaskIcon />
                                     </button>
                                )}
                            </div>
                        </div>
                        
                        <div className="relative z-10 flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                            {isLoading ? (
                                <div className="flex items-center justify-center h-full"><div className="w-6 h-6 border-2 border-white/20 border-t-white rounded-full animate-spin" /></div>
                            ) : (
                                <>
                                    {messages.map((msg, i) => (
                                        <MessageBubble key={i} msg={msg} />
                                    ))}
                                    {isTyping && <div className="flex justify-start"><div className="bg-slate-800/70 border border-white/10 p-4 rounded-2xl rounded-bl-lg flex gap-1.5"><span className="w-2 h-2 bg-white/40 rounded-full animate-bounce" /><span className="w-2 h-2 bg-white/40 rounded-full animate-bounce" style={{animationDelay: '0.1s'}} /><span className="w-2 h-2 bg-white/40 rounded-full animate-bounce" style={{animationDelay: '0.2s'}} /></div></div>}
                                    <div ref={messagesEndRef} />
                                </>
                            )}
                        </div>
                        <div className="relative z-10 p-4 border-t border-white/10 flex items-center gap-3 bg-black/20 backdrop-blur-md">
                            <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSend(null)} placeholder="Message Elie..."  disabled={callStatus === 'active' || callStatus === 'connecting'} className="flex-1 bg-slate-900/80 border border-white/10 rounded-full px-5 py-3 text-white placeholder-white/40 focus:outline-none focus:border-teal-500/50 focus:ring-1 focus:ring-teal-500/20 transition-all disabled:opacity-50" />
                            <button onClick={() => handleSend(null)} disabled={!input.trim() || callStatus === 'active' || callStatus === 'connecting'} className="p-3 bg-white text-black rounded-full hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg"><SendIcon /></button>
                        </div>
                    </>
                )}
            </main>
        </div>
    );
};

export default ChatPage;
