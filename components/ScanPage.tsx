
import * as React from 'react';
import { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { MOTIVATIONAL_QUOTES } from './data/quotes';
import { extractJson } from '../utils/json';
import { useAuth } from '../hooks/useAuth';
import { addDoc, collection, serverTimestamp } from './firebaseConfig';

// --- FUTURISTIC ICONS --- //
const BackIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>;
const GalleryIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" /></svg>;
const BrainIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.757a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM5.05 14.95a1 1 0 001.414 1.414l.707-.707a1 1 0 00-1.414-1.414l-.707.707zM4 10a1 1 0 01-1 1H2a1 1 0 110-2h1a1 1 0 011 1zM10 18a1 1 0 011-1v1a1 1 0 11-2 0v-1a1 1 0 011 1zM3.939 4.343a1 1 0 001.414 1.414l.707-.707a1 1 0 00-1.414-1.414l-.707.707zM10 6a4 4 0 100 8 4 4 0 000-8z" /></svg>;
const FlashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" /></svg>;
const DownloadIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" /></svg>;

const ScanPage = ({ userProfile, onBack, onExplainWithElie }) => {
    const { user, db } = useAuth();
    const [image, setImage] = useState(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [result, setResult] = useState(null);
    const [activeTab, setActiveTab] = useState(0); 
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const galleryInputRef = useRef(null);
    const [cameraActive, setCameraActive] = useState(true);
    const [quoteIndex, setQuoteIndex] = useState(0);
    const [isSaved, setIsSaved] = useState(false);

    // Cycle quotes
    useEffect(() => {
        if (analyzing) {
            const interval = setInterval(() => {
                setQuoteIndex(prev => (prev + 1) % MOTIVATIONAL_QUOTES.length);
            }, 3000);
            return () => clearInterval(interval);
        }
    }, [analyzing]);

    // RESTORE STATE ON MOUNT (Persistence)
    useEffect(() => {
        const savedResult = sessionStorage.getItem('last_scan_result');
        const savedImage = sessionStorage.getItem('last_scan_image');
        if (savedResult && savedImage) {
            setResult(JSON.parse(savedResult));
            setImage(savedImage);
            setCameraActive(false);
        } else {
            startCamera();
        }
        return () => stopCamera();
    }, []);

    const startCamera = async () => {
        setCameraActive(true);
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ 
                video: { facingMode: 'environment' }, 
                audio: false 
            });
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
        } catch (err) {
            console.error("Camera access denied:", err);
            setCameraActive(false);
        }
    };

    const stopCamera = () => {
        if (videoRef.current && videoRef.current.srcObject) {
            const tracks = videoRef.current.srcObject.getTracks();
            tracks.forEach(track => track.stop());
            videoRef.current.srcObject = null;
        }
    };

    const captureImage = () => {
        if (videoRef.current && canvasRef.current) {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            const context = canvas.getContext('2d');
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            context.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imgData = canvas.toDataURL('image/jpeg', 0.85);
            setImage(imgData);
            stopCamera();
            analyzeImage(imgData);
        }
    };

    const handleFileUpload = (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (ev) => {
                const resultStr = ev.target?.result as string;
                if (!resultStr) return;

                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const MAX_DIMENSION = 1200; // Limit size to optimize API payload
                    let width = img.width;
                    let height = img.height;

                    if (width > height) {
                        if (width > MAX_DIMENSION) {
                            height *= MAX_DIMENSION / width;
                            width = MAX_DIMENSION;
                        }
                    } else {
                        if (height > MAX_DIMENSION) {
                            width *= MAX_DIMENSION / height;
                            height = MAX_DIMENSION;
                        }
                    }

                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    if (ctx) {
                        ctx.drawImage(img, 0, 0, width, height);
                        // Standardize to JPEG 0.85 for consistent high quality & low size
                        const optimizedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
                        setImage(optimizedDataUrl);
                        stopCamera();
                        analyzeImage(optimizedDataUrl);
                    }
                };
                img.src = resultStr;
            };
            reader.readAsDataURL(file);
        }
        e.target.value = ''; // Reset file input
    };

    const analyzeImage = async (imgData) => {
        setAnalyzing(true);
        setResult(null);
        setIsSaved(false);
        
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            
            // Robustly parse data URL to get correct mime type (e.g. image/png from gallery)
            let mimeType = 'image/jpeg';
            let base64Data = '';
            
            if (imgData.includes(',')) {
                const parts = imgData.split(',');
                base64Data = parts[1];
                const mimeMatch = parts[0].match(/:(.*?);/);
                if (mimeMatch) {
                    mimeType = mimeMatch[1];
                }
            } else {
                base64Data = imgData;
            }
            
            // --- TREND-BASED PROMPT (UPDATED & REINFORCED) ---
            const prompt = `
            ROLE: Chief Trend Analyst for ${userProfile.exam || 'NEET/JEE'} 2026.
            TASK: Analyze this image content. BASED ON 10 YEARS OF PYQ TRENDS, GENERATE 2026 PREDICTIONS.
            
            ALGORITHM: "Trend-Master 2026"
            1. **Validate:** Is it study material? (Yes/No).
            2. **Extract:** Core topic and a BRIEF trend-focused explanation (why is this topic important for next year?).
            3. **Brain Glue:** 1 weird analogy, 1 mnemonic.
            4. **PYQ ARCHIVE:** Identify the top 5 most repeated question patterns on this topic from the last decade. **MANDATORY: Include exact Year (e.g., "NEET 2022")**.
            5. **2026 PREDICTIONS:** Generate 3 "Rank Decider" questions that are HIGHLY PROBABLE for the next exam based on current syllabus trends.
            
            CRITICAL INSTRUCTION: The entire response must be ONLY the JSON object, starting with { and ending with }. NO MARKDOWN, NO EXTRA TEXT, NO CONVERSATION.
            `;

            const responseSchema = {
                type: Type.OBJECT,
                properties: {
                    valid: { type: Type.BOOLEAN },
                    reason: { type: Type.STRING, nullable: true },
                    summary: {
                        type: Type.OBJECT,
                        properties: {
                            topic: { type: Type.STRING },
                            explanation: { type: Type.STRING },
                            key_takeaways: { type: Type.ARRAY, items: { type: Type.STRING } },
                        },
                    },
                    brain_glue: {
                        type: Type.OBJECT,
                        properties: {
                            analogy: { type: Type.STRING },
                            mnemonic: { type: Type.STRING },
                            visual_hook: { type: Type.STRING },
                        },
                    },
                    pyqs: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                year: { type: Type.STRING },
                                question: { type: Type.STRING },
                                answer: { type: Type.STRING },
                                type: { type: Type.STRING },
                            },
                        },
                    },
                    ai_predictions: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                probability: { type: Type.STRING },
                                logic: { type: Type.STRING },
                                question: { type: Type.STRING },
                                answer: { type: Type.STRING },
                            },
                        },
                    },
                },
                required: ["valid"],
            };

            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: { parts: [{ inlineData: { data: base64Data, mimeType: mimeType } }, { text: prompt }] },
                config: { 
                    responseMimeType: 'application/json',
                    responseSchema,
                    temperature: 0.3,
                    maxOutputTokens: 8192
                }
            });
            
            const parsedResult = extractJson(response.text);
            
            if (!parsedResult) {
                console.error("Failed to parse JSON from AI response. Raw text:", response.text);
                const finishReason = response?.candidates?.[0]?.finishReason;
                if (finishReason && finishReason !== 'STOP') {
                    setResult({ valid: false, reason: `Analysis was stopped by the AI (${finishReason}). This could be due to safety filters or content length. Please try a different image.` });
                } else {
                    setResult({ valid: false, reason: "The AI returned an invalid response. This can happen during high traffic. Please try again." });
                }
            } else {
                setResult(parsedResult);
                try {
                    sessionStorage.setItem('last_scan_result', JSON.stringify(parsedResult));
                    // Check size before saving image
                    if (imgData.length < 5 * 1024 * 1024) { // 5MB limit check
                        sessionStorage.setItem('last_scan_image', imgData);
                    }
                } catch (e) {
                    console.warn("Storage quota exceeded, could not save scan history locally.", e);
                }
            }

        } catch (e) {
            console.error("AI Analysis API call failed:", e);
            setResult({ valid: false, reason: "A network error occurred during analysis. Please check your connection and try again." });
        } finally {
            setAnalyzing(false);
        }
    };

    const handleSaveToLibrary = async () => {
        if (!user || !db || !result) return;
        try {
            await addDoc(collection(db, "users", user.uid, "scans"), {
                result: result,
                timestamp: serverTimestamp(),
                topic: result.summary?.topic || "Unknown",
                type: "scan_insight"
            });
            setIsSaved(true);
        } catch (e) {
            console.error("Save failed:", e);
            alert("Failed to save to library.");
        }
    };

    const resetScan = () => {
        setImage(null);
        setResult(null);
        setIsSaved(false);
        sessionStorage.removeItem('last_scan_result');
        sessionStorage.removeItem('last_scan_image');
        startCamera();
    };

    // --- RENDER: CAMERA / PREVIEW ---
    if (!image) {
        return (
            <div className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center overflow-hidden">
                {cameraActive && <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 w-full h-full object-cover" />}
                <canvas ref={canvasRef} className="hidden" />
                
                {/* Overlays */}
                <div className="absolute inset-0 pointer-events-none border-[20px] border-black/30" />
                <div className="absolute top-0 left-0 right-0 p-6 z-20 flex justify-between items-center bg-gradient-to-b from-black/80 to-transparent">
                    <button onClick={onBack} className="p-3 rounded-full bg-black/40 text-white backdrop-blur-md border border-white/10"><BackIcon /></button>
                    <div className="px-4 py-1 rounded-full border border-teal-500/50 bg-teal-900/40 text-teal-300 text-xs font-bold tracking-widest animate-pulse shadow-[0_0_15px_rgba(20,184,166,0.5)]">
                        NEURAL SCAN ACTIVE
                    </div>
                    <div className="w-10" /> 
                </div>

                {/* Reticle */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] aspect-[3/4] border-2 border-white/30 rounded-3xl">
                    <div className="absolute top-0 left-0 w-full h-1 bg-teal-400 shadow-[0_0_20px_#2dd4bf] animate-[scan-line-anim_2s_linear_infinite]" />
                    <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-teal-400 rounded-tl-xl"/>
                    <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-teal-400 rounded-tr-xl"/>
                    <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-teal-400 rounded-bl-xl"/>
                    <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-teal-400 rounded-br-xl"/>
                </div>

                {/* Controls */}
                <div className="absolute bottom-0 left-0 right-0 p-10 pb-16 bg-gradient-to-t from-black via-black/80 to-transparent flex items-center justify-center gap-10 z-20">
                    <button onClick={() => galleryInputRef.current?.click()} className="flex flex-col items-center gap-2 group">
                        <div className="w-12 h-12 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-white group-hover:bg-white/20 transition-all"><GalleryIcon /></div>
                    </button>
                    {cameraActive && <button onClick={captureImage} className="w-20 h-20 rounded-full border-4 border-white/30 flex items-center justify-center relative group">
                        <div className="w-16 h-16 bg-white rounded-full group-active:scale-90 transition-transform duration-100 shadow-[0_0_30px_rgba(255,255,255,0.5)]" />
                    </button>}
                    <div className="w-12" />
                </div>
                <input type="file" ref={galleryInputRef} className="hidden" accept="image/*" onChange={handleFileUpload} />
            </div>
        );
    }

    // --- RENDER: RESULTS ---
    return (
        <div className="fixed inset-0 z-[100] flex flex-col bg-[#050816] text-white font-sans overflow-hidden">
            <div className="shrink-0 bg-[#0a0c14] px-4 py-4 flex items-center justify-between border-b border-white/10 z-20">
                <button onClick={resetScan} className="flex items-center gap-2 text-white/70 hover:text-white"><BackIcon /> <span className="text-xs font-bold uppercase">Rescan</span></button>
                <div className="flex items-center gap-2">
                    <button 
                        onClick={handleSaveToLibrary} 
                        disabled={isSaved || !result} 
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${isSaved ? 'bg-green-500/20 text-green-400' : 'bg-white/10 text-white hover:bg-white/20'}`}
                    >
                        {isSaved ? "Saved" : <><DownloadIcon /> Save to Library</>}
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-0 relative">
                {analyzing && (
                    <div className="absolute inset-0 z-30 bg-black/90 flex flex-col items-center justify-center text-center p-8">
                        <div className="w-24 h-24 rounded-full border-t-4 border-teal-500 animate-spin mb-6" />
                        <h2 className="text-2xl font-bold text-white tracking-widest mb-2">ANALYZING TRENDS</h2>
                        
                        <div className="h-16 flex items-center justify-center">
                            <p className="text-white/70 font-light italic text-sm animate-fade-in" key={quoteIndex}>"{MOTIVATIONAL_QUOTES[quoteIndex]}"</p>
                        </div>
                        
                        <p className="text-teal-400 font-mono text-xs animate-pulse mt-4">Checking last 10 years PYQs...</p>
                    </div>
                )}

                <div className="max-w-3xl mx-auto w-full pb-32">
                    <div className="w-full h-48 bg-black relative overflow-hidden shrink-0 border-b border-white/10">
                        <img src={image} alt="Scanned" className="w-full h-full object-cover opacity-50" />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#050816] to-transparent" />
                    </div>

                    {result && (
                        <div className="px-4 py-6">
                            {result.valid === false ? (
                                <div className="bg-red-900/20 border border-red-500/30 p-6 rounded-2xl text-center">
                                    <h3 className="text-red-400 font-bold mb-2">Analysis Failed</h3>
                                    <p className="text-white/70 text-sm">"{result.reason}"</p>
                                    <button onClick={resetScan} className="mt-4 px-6 py-2 bg-red-600 rounded-full text-sm font-bold">Try Again</button>
                                </div>
                            ) : (
                                <>
                                    <div className="flex p-1 bg-white/5 rounded-xl border border-white/10 mb-6 sticky top-0 z-20 backdrop-blur-md">
                                        {['Concept', 'Neural Imprint', 'Archives', 'Trend 2026'].map((tab, idx) => (
                                            <button key={tab} onClick={() => setActiveTab(idx)} className={`flex-1 py-3 text-[10px] sm:text-xs font-bold uppercase tracking-wide rounded-lg transition-all ${activeTab === idx ? 'bg-indigo-600 text-white shadow-lg' : 'text-white/40'}`}>{tab}</button>
                                        ))}
                                    </div>

                                    {/* TAB 0: CONCEPT */}
                                    {activeTab === 0 && (
                                        <div className="space-y-6 animate-fade-in">
                                            <div className="bg-[#0f121e] border border-white/5 rounded-[1.5rem] p-6 shadow-xl relative overflow-hidden">
                                                <div className="absolute top-0 right-0 w-32 h-32 bg-teal-500/10 rounded-full blur-[50px]" />
                                                <h2 className="text-2xl font-bold text-white mb-2">{result.summary?.topic}</h2>
                                                <div className="bg-black/30 p-4 rounded-xl border-l-2 border-teal-500 mb-4">
                                                    <h4 className="text-teal-300 text-xs font-bold uppercase mb-2">Core Concept & Trend</h4>
                                                    <p className="text-white/90 text-sm leading-relaxed whitespace-pre-wrap">{result.summary?.explanation}</p>
                                                </div>
                                                {result.summary?.key_takeaways && (
                                                     <div className="bg-black/30 p-4 rounded-xl border-l-2 border-cyan-500 mb-4">
                                                         <h4 className="text-cyan-300 text-xs font-bold uppercase mb-2">Short Notes (Revision)</h4>
                                                         <ul className="list-disc list-inside space-y-1 text-white/80 text-sm">
                                                            {(result.summary.key_takeaways || []).map((point, i) => <li key={i}>{point}</li>)}
                                                         </ul>
                                                     </div>
                                                )}
                                                <button 
                                                    onClick={() => onExplainWithElie(result.summary?.topic, result.summary?.explanation)}
                                                    className="w-full mt-6 py-4 bg-gradient-to-r from-violet-600 to-fuchsia-600 rounded-xl font-bold text-white shadow-lg flex items-center justify-center gap-2 hover:scale-[1.02] transition-transform"
                                                >
                                                    <span className="text-xl">👩‍🏫</span>
                                                    <span>Ask Tutor Didi (Elie) to Explain</span>
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {/* TAB 1: NEURAL IMPRINT */}
                                    {activeTab === 1 && (
                                        <div className="space-y-6 animate-fade-in">
                                            <div className="p-6 rounded-[2rem] bg-gradient-to-br from-pink-900/20 to-black border border-pink-500/30 relative overflow-hidden">
                                                <div className="absolute -top-20 -right-20 w-64 h-64 bg-pink-500/10 rounded-full blur-[80px]" />
                                                <div className="flex items-center gap-2 mb-4 relative z-10">
                                                    <BrainIcon />
                                                    <h3 className="text-pink-300 font-bold text-lg">Brain Glue Protocol</h3>
                                                </div>
                                                
                                                {result.brain_glue ? (
                                                    <div className="space-y-4 relative z-10">
                                                        <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                                                            <span className="text-[10px] text-pink-400 font-bold uppercase tracking-widest block mb-2">Weird Analogy</span>
                                                            <p className="text-white text-sm font-medium italic">"{result.brain_glue.analogy}"</p>
                                                        </div>
                                                        <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                                                            <span className="text-[10px] text-yellow-400 font-bold uppercase tracking-widest block mb-2">Mnemonic</span>
                                                            <p className="text-white text-lg font-mono text-center tracking-wide">{result.brain_glue.mnemonic}</p>
                                                        </div>
                                                        <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                                                            <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest block mb-2">Visual Hook</span>
                                                            <p className="text-white/80 text-sm">{result.brain_glue.visual_hook}</p>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <p className="text-white/50 text-sm">No specific hacks generated.</p>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {/* TAB 2: ARCHIVES */}
                                    {activeTab === 2 && (
                                        <div className="space-y-4 animate-fade-in">
                                            <h3 className="text-white/60 text-xs font-bold uppercase tracking-widest pl-2 mb-2">High-Yield Archive (10 Year Analysis)</h3>
                                            {(result.pyqs || []).map((pyq, i) => (
                                                <div key={i} className="bg-[#0f121e] border border-white/5 p-5 rounded-2xl relative">
                                                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-500" />
                                                    <div className="flex justify-between items-start mb-2">
                                                        {pyq.year ? (
                                                            <span className="text-amber-400 font-mono text-xs bg-amber-900/50 px-2 py-1 rounded border border-amber-500/20 shadow-[0_0_10px_rgba(245,158,11,0.2)]">
                                                                {pyq.year}
                                                            </span>
                                                        ) : (
                                                            <span className="text-amber-400/50 font-mono text-xs border border-amber-500/10 px-2 py-1 rounded">PYQ</span>
                                                        )}
                                                        {pyq.type && <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded text-white/50">{pyq.type}</span>}
                                                    </div>
                                                    <p className="text-white text-sm font-medium mb-3">{pyq.question}</p>
                                                    <div className="bg-black/40 p-3 rounded-lg"><p className="text-green-400 text-xs font-mono"><span className="text-white/40">Ans:</span> {pyq.answer}</p></div>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* TAB 3: PREDICTIONS */}
                                    {activeTab === 3 && (
                                        <div className="space-y-6 animate-fade-in">
                                            <div className="p-6 rounded-[2rem] bg-gradient-to-br from-indigo-900/20 to-black border border-indigo-500/30">
                                                <div className="flex items-center gap-2 mb-4"><FlashIcon /><h3 className="text-indigo-300 font-bold">Trend-Breaker 2026</h3></div>
                                                {(result.ai_predictions || []).map((pred, i) => (
                                                    <div key={i} className="mb-6 last:mb-0 bg-white/5 p-4 rounded-xl border border-white/5">
                                                        <div className="flex items-center gap-2 mb-2"><span className="px-2 py-0.5 rounded bg-fuchsia-500 text-white text-[10px] font-bold">{(pred.probability || 'High').toUpperCase()} PROBABILITY</span></div>
                                                        <p className="text-white text-sm font-medium mb-3">"{pred.question}"</p>
                                                        <p className="text-white/50 text-xs italic border-t border-white/10 pt-2">Trend Logic: {pred.logic}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ScanPage;
