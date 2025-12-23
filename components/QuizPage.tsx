
import * as React from 'react';
import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { useAuth } from '../hooks/useAuth';
import { addDoc, collection, serverTimestamp, doc, getDoc } from './firebaseConfig';
import { MOTIVATIONAL_QUOTES } from './data/quotes';
import { extractJson } from '../utils/json';
import { getInstantPaper } from './data/realPapers';

const HintIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.757a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM5.05 14.95a1 1 0 001.414 1.414l.707-.707a1 1 0 00-1.414-1.414l-.707.707zM4 10a1 1 0 01-1 1H2a1 1 0 110-2h1a1 1 0 011 1zM10 18a1 1 0 011-1v1a1 1 0 11-2 0v-1a1 1 0 011 1zM3.939 4.343a1 1 0 001.414 1.414l.707-.707a1 1 0 00-1.414-1.414l-.707.707zM10 6a4 4 0 100 8 4 4 0 000-8z" /></svg>;
const FiftyIcon = () => <span className="font-bold text-[10px] tracking-tighter">50:50</span>;
const FormulaIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 15a1 1 0 011-1h6a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" /></svg>;
const PhotoIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" /></svg>;

const TagBadge = ({ type }) => {
    if (!type) return null;
    const displayType = type.replace(/Predicted/gi, "High Yield").replace(/2026/g, "");
    
    let color = "bg-gray-800 text-gray-300";
    if (displayType.includes("Important") || displayType.includes("High Yield") || displayType.includes("Rank")) color = "bg-orange-900/40 text-orange-300 border-orange-500/30";
    if (displayType.includes("PYQ") || displayType.includes("Past")) color = "bg-blue-900/40 text-blue-300 border-blue-500/30";
    
    return (
        <span className={`text-[10px] px-2 py-0.5 rounded border ${color} uppercase tracking-wide font-bold`}>
            {displayType}
        </span>
    );
};

// Diagram Component for Physics/Hard questions
const TextbookDiagram = ({ description }) => (
    <div className="my-4 p-4 border border-white/10 rounded-xl bg-black/40 flex flex-col items-center justify-center text-center">
        <div className="w-full h-32 bg-white/5 rounded-lg flex items-center justify-center mb-2 border border-dashed border-white/20">
            <div className="text-white/30 flex flex-col items-center">
                <PhotoIcon />
                <span className="text-[10px] mt-1 uppercase tracking-widest font-bold">Textbook Diagram Reference</span>
            </div>
        </div>
        <p className="text-sm text-white/70 italic font-serif">"{description}"</p>
    </div>
);

export const QuizPage = ({ userProfile, onBack, onQuizComplete, initialConfig }) => {
    const { user, db } = useAuth();
    const [status, setStatus] = useState('generating');
    const [generationProgress, setGenerationProgress] = useState('Analyzing Trends...');
    const [quoteIndex, setQuoteIndex] = useState(0);
    const [questions, setQuestions] = useState([]);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [userAnswers, setUserAnswers] = useState([]);
    const [timeLeft, setTimeLeft] = useState(null);
    const [hintsUsed, setHintsUsed] = useState({});
    const [fiftyUsed, setFiftyUsed] = useState({});
    const [formulasUsed, setFormulasUsed] = useState({});
    const [error, setError] = useState(null);
    
    // For Integer input
    const [integerInput, setIntegerInput] = useState("");
    
    const timerRef = useRef(null);
    const endTimeRef = useRef(null);
    const hasGeneratedRef = useRef(false);

    // Dynamic Duration Calculation
    const calculatedDuration = useMemo(() => {
        if (initialConfig?.durationMinutes) return initialConfig.durationMinutes;
        if (initialConfig?.mode === 'full_mock') return 180; // Standard 3 hours for JEE/NEET
        const qCount = questions.length || (initialConfig?.numQuestions || 10);
        return Math.ceil(qCount * 1.5); 
    }, [initialConfig, questions.length]);

    const finishQuiz = useCallback(async () => {
        if (timerRef.current) clearInterval(timerRef.current);
        
        const totalSeconds = calculatedDuration * 60;
        const remaining = timeLeft !== null ? timeLeft : totalSeconds;
        const timeTaken = Math.max(0, totalSeconds - remaining);

        let score = 0; let correctCount = 0; let incorrectCount = 0;
        
        // Determine if Negative Marking Applies
        const isNegativeMarkingEnabled = initialConfig?.mode === 'full_mock';

        questions.forEach((q, i) => { 
            const ans = userAnswers[i];
            const isInteger = q.questionType === 'INTEGER';
            
            let isCorrect = false;
            if (isInteger) {
                // Strict integer matching, parsing to ensure "5" == "5.0" if needed, but exams usually want integer
                isCorrect = ans && parseFloat(ans) === parseFloat(q.answer);
            } else {
                isCorrect = ans === q.answer;
            }

            if (isCorrect) { 
                score += 4; 
                correctCount++; 
            } else if (ans !== null && ans !== undefined && ans !== "") { 
                if (isNegativeMarkingEnabled) {
                    score -= 1; // Negative marking ONLY for mock tests
                }
                incorrectCount++;
            }
        });
        
        // --- ROBUST LINKING: RE-FETCH TO ENSURE DATA INTEGRITY ---
        let teacherId = null;
        let batchId = userProfile?.batchId || null;
        
        if (db && user) {
            try {
                // 1. Double check user's batch ID if not in profile
                if (!batchId) {
                    const uSnap = await getDoc(doc(db, "users", user.uid));
                    if (uSnap.exists()) batchId = uSnap.data().batchId;
                }

                // 2. Fetch Teacher ID from Batch
                if (batchId) {
                    const batchSnap = await getDoc(doc(db, "batches", batchId));
                    if (batchSnap.exists()) {
                        teacherId = batchSnap.data().teacherId;
                    }
                }
            } catch (e) {
                console.error("Error fetching linking data for result:", e);
            }
        }

        const resultData = { 
            type: initialConfig?.testType || 'Practice',
            score, 
            totalQuestions: questions.length, 
            accuracy: questions.length > 0 ? (correctCount / questions.length) * 100 : 0, 
            timeTaken: timeTaken, 
            exam: userProfile.exam, 
            subject: initialConfig?.subject || 'Mix', 
            questions, 
            userAnswers, 
            timestamp: serverTimestamp(), 
            studentId: user?.uid, 
            studentName: userProfile?.name,
            institutionId: userProfile?.institutionId || null,
            batchId: batchId,
            teacherId: teacherId 
        };

        if (db && user) { await addDoc(collection(db, "examResults"), resultData).catch(console.error); }
        onQuizComplete(resultData);
    }, [questions, userAnswers, onQuizComplete, initialConfig, userProfile, db, user, calculatedDuration, timeLeft]);

    const startTimer = useCallback(() => { 
        if (timerRef.current) clearInterval(timerRef.current);
        const durationSec = calculatedDuration * 60;
        setTimeLeft(durationSec);
        endTimeRef.current = Date.now() + durationSec * 1000;

        timerRef.current = setInterval(() => {
            const now = Date.now();
            const diff = Math.max(0, Math.ceil((endTimeRef.current - now) / 1000));
            setTimeLeft(diff);
            
            if (diff <= 0) { 
                clearInterval(timerRef.current); 
                finishQuiz(); 
            }
        }, 1000);
    }, [calculatedDuration, finishQuiz]);
    
    const stopTimer = useCallback(() => { if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; } }, []);

    const startExam = () => { setStatus('active'); startTimer(); };

    useEffect(() => {
        if (status === 'generating') {
            const interval = setInterval(() => { setQuoteIndex(prev => (prev + 1) % MOTIVATIONAL_QUOTES.length); }, 3000);
            return () => clearInterval(interval);
        }
    }, [status]);

    const generateQuestions = useCallback(async (config) => {
        if (hasGeneratedRef.current) return;
        hasGeneratedRef.current = true;
        setStatus('generating');
        setError(null);
        
        const finalize = (qs) => {
            setQuestions(qs);
            setUserAnswers(new Array(qs.length).fill(null));
            setStatus('ready'); 
        };

        if (config.questions && config.questions.length > 0) { finalize(config.questions); return; }

        // --- FULL MOCK OPTIMIZATION ---
        // Uses the Digital Twin generator for instant, structured papers
        if (config.mode === 'full_mock') {
            setGenerationProgress("Synthesizing Full Mock Paper...");
            setTimeout(() => {
                // Pass exam type correctly
                const mockQuestions = getInstantPaper('2026', config.exam);
                finalize(mockQuestions);
            }, 1500); 
            return;
        }

        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            const modelToUse = 'gemini-2.5-flash';

            const responseSchema = { 
                type: Type.OBJECT, 
                properties: { 
                    qs: { 
                        type: Type.ARRAY, 
                        items: { 
                            type: Type.OBJECT, 
                            properties: { 
                                q: { type: Type.STRING }, 
                                o: { type: Type.OBJECT, properties: { A: { type: Type.STRING }, B: { type: Type.STRING }, C: { type: Type.STRING }, D: { type: Type.STRING } }, required: ["A", "B", "C", "D"] }, 
                                a: { type: Type.STRING }, 
                                e: { type: Type.STRING }, 
                                t: { type: Type.STRING },
                                tag: { type: Type.STRING },
                                sub: { type: Type.STRING },
                                dia: { type: Type.STRING, nullable: true }, // Diagram description
                                type: { type: Type.STRING, nullable: true } // MCQ or INTEGER
                            }, 
                            required: ["q", "o", "a", "e", "t", "tag", "sub"] 
                        } 
                    } 
                }, 
                required: ["qs"] 
            };
            
            // --- OPTIMIZED FOR TRENDS ---
            const predictionInstruction = `
            ALGORITHM: "Trend-Master 2026"
            1. ACT AS A TREND ANALYST for ${config.exam}.
            2. ANALYZE past 10 years of papers.
            3. GENERATE highly probable questions for 2026.
            4. VISUALS: 'dia' string if diagram needed.
            5. JEE SPECIAL: 'type': 'INTEGER' for numeric answers.
            6. DATA INTEGRITY: Each question object MUST include a 'sub' field with the specific subject (e.g., "Physics", "Biology").
            `;

            const requestedCount = config.numQuestions || 15;
            const topicsList = config.topics && config.topics.length > 0 ? config.topics.join(", ") : config.subject;

            setGenerationProgress(`Targeting Trend: ${topicsList.substring(0, 30)}...`);

            let systemPrompt = `
                ${predictionInstruction}
                TASK: Generate ${requestedCount} questions on: ${topicsList}.
                CRITICAL INSTRUCTION: The entire response must be ONLY the JSON object, starting with { and ending with }. NO MARKDOWN, NO EXTRA TEXT, NO CONVERSATION.
            `;
            
            const res = await ai.models.generateContent({ 
                model: modelToUse, contents: systemPrompt, 
                config: { 
                    responseMimeType: 'application/json', 
                    responseSchema, 
                    temperature: 0.4,
                    maxOutputTokens: 8192
                } 
            });
            
            let data = extractJson(res.text);
            
            const finalQuestions = (data?.qs || []).map(q => ({ 
                question: q.q, options: q.o, answer: q.a, explanation: q.e,
                hint: `Review: ${q.t}`, formula: `Formula: ${q.t}`,
                topic: q.t || 'General Topic', 
                subject: q.sub || config.subject, 
                tag: q.tag || "High Yield",
                diagramDescription: q.dia || null,
                questionType: q.type || 'MCQ'
            }));

            if (finalQuestions.length === 0) throw new Error("No questions were generated by the AI.");
            finalize(finalQuestions);
            
        } catch (e) {
            console.error("Quiz Generation Error:", e);
            setError("Failed to generate quiz questions. The AI might be busy or the request was blocked. Please try again.");
            setStatus('error');
        }
    }, []);

    useEffect(() => { if (initialConfig && !hasGeneratedRef.current) generateQuestions(initialConfig); return () => stopTimer(); }, [initialConfig, generateQuestions, stopTimer]);

    const handleAnswer = (option) => { 
        const newAnswers = [...userAnswers]; 
        newAnswers[currentQuestionIndex] = option; 
        setUserAnswers(newAnswers); 
    };
    
    // Updates the integer answer in the array when input field changes blur
    const handleIntegerSubmit = () => {
        const newAnswers = [...userAnswers];
        newAnswers[currentQuestionIndex] = integerInput;
        setUserAnswers(newAnswers); 
    };

    // Sync input field with stored answer when navigating between questions
    useEffect(() => {
        if (questions[currentQuestionIndex]?.questionType === 'INTEGER') {
            setIntegerInput(userAnswers[currentQuestionIndex] || "");
        }
    }, [currentQuestionIndex, questions, userAnswers]);

    const useHint = () => setHintsUsed(p => ({...p, [currentQuestionIndex]: true}));
    const useFormula = () => setFormulasUsed(p => ({...p, [currentQuestionIndex]: true}));
    const useFifty = () => {
        if (fiftyUsed[currentQuestionIndex]) return;
        const q = questions[currentQuestionIndex];
        const wrongs = Object.keys(q.options).filter(k => k !== q.answer).sort(() => 0.5 - Math.random()).slice(0, 2);
        setFiftyUsed(p => ({...p, [currentQuestionIndex]: wrongs}));
    };

    const formatTime = (s) => {
        const h = Math.floor(s / 3600);
        const m = Math.floor((s % 3600) / 60);
        const sec = s % 60;
        return `${h > 0 ? h + ':' : ''}${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
    };

    if (status === 'generating') return (
        <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#050505] text-white p-6 text-center">
            <div className="w-16 h-16 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mb-6" />
            <h2 className="text-lg font-bold tracking-[0.2em] text-white mb-4 uppercase">{generationProgress}</h2>
            <div className="h-20 flex items-center justify-center"><p className="text-white/70 font-light text-sm italic animate-fade-in" key={quoteIndex}>"{MOTIVATIONAL_QUOTES[quoteIndex]}"</p></div>
        </div>
    );
    
    if (status === 'error') return (
        <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#050505] text-white p-6 text-center">
            <h2 className="text-lg font-bold text-red-400 mb-4">Generation Failed</h2>
            <p className="text-white/70 font-light text-sm mb-6 max-w-sm">{error}</p>
            <button onClick={onBack} className="px-6 py-2 bg-white/10 rounded-lg text-sm">Back to Config</button>
        </div>
    );

    if (status === 'ready') {
        const isMock = initialConfig?.mode === 'full_mock';
        return (
            <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#050505] text-white p-6 animate-fade-in">
                <div className="max-w-sm w-full bg-[#0a0c14] border border-white/10 rounded-3xl p-8 text-center shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-teal-500/10 rounded-full blur-[50px] pointer-events-none" />
                    
                    <h2 className="text-2xl font-light text-white mb-2">{initialConfig?.testType}</h2>
                    <div className="my-6 space-y-2">
                        <div className="flex justify-between text-sm text-white/60 border-b border-white/5 pb-2">
                            <span>Questions</span>
                            <span className="text-white">{questions.length}</span>
                        </div>
                        <div className="flex justify-between text-sm text-white/60 border-b border-white/5 pb-2">
                            <span>Time Limit</span>
                            <span className="text-white">{calculatedDuration} Mins</span>
                        </div>
                        <div className="flex justify-between text-sm text-white/60 border-b border-white/5 pb-2">
                            <span>Marking</span>
                            <span className="text-green-400 font-mono">
                                {isMock ? "+4 / -1" : "+4 / 0"}
                            </span>
                        </div>
                    </div>
                    
                    <button onClick={startExam} className="w-full py-4 bg-white text-black rounded-xl font-bold text-sm uppercase tracking-widest hover:scale-[1.02] transition-transform">Begin Examination</button>
                    <button onClick={onBack} className="mt-4 text-white/40 text-xs font-bold uppercase tracking-widest hover:text-white">Abort</button>
                </div>
            </div>
        );
    }

    const q = questions[currentQuestionIndex];
    if (!q) return <div className="fixed inset-0 bg-[#050505] flex items-center justify-center"><div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin"/></div>;

    const isIntegerType = q.questionType === 'INTEGER';

    return (
        <div className="fixed inset-0 z-[150] flex flex-col bg-[#050505] text-white font-sans">
             <div className="flex items-center justify-between px-4 py-3 bg-[#050505]/90 border-b border-white/5 z-20">
                <button onClick={onBack} className="text-white/50 hover:text-white text-xs font-bold uppercase">Exit</button>
                <div className={`px-3 py-1 rounded-lg font-mono font-bold text-sm ${timeLeft < 300 ? 'bg-red-500/20 text-red-400 animate-pulse' : 'bg-white/10'}`}>{formatTime(timeLeft)}</div>
             </div>

             <div className="flex-1 overflow-y-auto px-4 py-6 pb-32 custom-scrollbar">
                 <div className="w-full h-1 bg-white/10 mb-6 rounded-full overflow-hidden"><div className="h-full bg-gradient-to-r from-teal-400 to-violet-500 transition-all duration-300" style={{width: `${((currentQuestionIndex+1)/questions.length)*100}%`}} /></div>
                 
                 <div className="mb-6">
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                            <span className="text-teal-400 font-bold text-lg">Q{currentQuestionIndex + 1}</span>
                            {q.section && <span className="text-[10px] px-2 py-0.5 rounded border border-white/10 bg-white/5 text-white/60 uppercase">{q.section}</span>}
                            {isIntegerType && <span className="text-[10px] px-2 py-0.5 rounded border border-amber-500/30 bg-amber-900/20 text-amber-300">INTEGER TYPE</span>}
                        </div>
                        <TagBadge type={q.tag} />
                    </div>
                    <h3 className="text-lg md:text-xl font-light leading-relaxed text-white/90 whitespace-pre-wrap">{q.question}</h3>
                    
                    {/* VISUAL DIAGRAM SUPPORT */}
                    {q.diagramDescription && <TextbookDiagram description={q.diagramDescription} />}

                    <div className="flex gap-2 mt-4">
                         <button onClick={useHint} disabled={hintsUsed[currentQuestionIndex]} className={`flex-1 py-2 rounded-lg border text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1 ${hintsUsed[currentQuestionIndex] ? 'opacity-30' : 'border-yellow-500/30 text-yellow-400 bg-yellow-900/10'}`}><HintIcon /> Hint</button>
                         <button onClick={useFormula} disabled={formulasUsed[currentQuestionIndex]} className={`flex-1 py-2 rounded-lg border text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1 ${formulasUsed[currentQuestionIndex] ? 'opacity-30' : 'border-green-500/30 text-green-400 bg-green-900/10'}`}><FormulaIcon /> Eqn</button>
                         {!isIntegerType && <button onClick={useFifty} disabled={fiftyUsed[currentQuestionIndex]} className={`flex-1 py-2 rounded-lg border text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1 ${fiftyUsed[currentQuestionIndex] ? 'opacity-30' : 'border-blue-500/30 text-blue-400 bg-blue-900/10'}`}><FiftyIcon /></button>}
                    </div>

                    {hintsUsed[currentQuestionIndex] && <div className="mt-3 p-3 rounded-lg bg-yellow-900/20 border border-yellow-500/30 text-yellow-200 text-xs animate-fade-in"><strong>Hint:</strong> {q.hint || "Recall the core concept from NCERT."}</div>}
                    {formulasUsed[currentQuestionIndex] && <div className="mt-3 p-3 rounded-lg bg-green-900/20 border border-green-500/30 text-green-200 text-xs animate-fade-in font-mono"><strong>Formula:</strong> {q.formula || "Standard Equation Application"}</div>}
                 </div>

                 {/* OPTIONS (MCQ vs INTEGER) */}
                 <div className="grid grid-cols-1 gap-3">
                     {isIntegerType ? (
                         <div className="bg-[#0f121e] p-6 rounded-2xl border border-white/10 text-center animate-fade-in">
                             <p className="text-sm text-white/60 mb-4">Enter your numerical answer (Integer):</p>
                             <div className="relative inline-block">
                                 <input 
                                    type="number" 
                                    value={integerInput} 
                                    onChange={(e) => setIntegerInput(e.target.value)} 
                                    onBlur={handleIntegerSubmit}
                                    className="w-full max-w-[200px] bg-black/40 border border-white/20 rounded-xl p-4 text-center text-3xl text-white font-mono tracking-widest focus:border-violet-500 outline-none transition-colors"
                                    placeholder="0"
                                 />
                             </div>
                             <p className="text-[10px] text-teal-400 mt-3 font-medium">Answer automatically saved.</p>
                         </div>
                     ) : (
                         Object.entries(q.options || {}).map(([k, v]) => {
                             const isEliminated = fiftyUsed[currentQuestionIndex]?.includes(k);
                             const isSelected = userAnswers[currentQuestionIndex] === k;
                             if (isEliminated) return <div key={k} className="p-3 rounded-xl border border-white/5 bg-black/40 text-white/10 text-sm text-center">Eliminated</div>;
                             
                             return (
                                <button key={k} onClick={() => handleAnswer(k)} className={`text-left p-3 rounded-xl border transition-all flex items-start gap-3 ${isSelected ? 'border-violet-500 bg-violet-500/10' : 'border-white/10 hover:bg-white/5'}`}>
                                    <div className={`w-5 h-5 rounded flex shrink-0 items-center justify-center text-xs font-bold border ${isSelected ? 'bg-violet-500 border-violet-500 text-white' : 'border-white/20 text-white/50'}`}>{k}</div>
                                    <span className={`text-sm ${isSelected ? 'text-white' : 'text-white/70'}`}>{String(v)}</span>
                                </button>
                             );
                         })
                     )}
                 </div>
             </div>

             <div className="p-4 bg-[#050505] border-t border-white/5 flex justify-between items-center z-20">
                <button onClick={() => setCurrentQuestionIndex(p => Math.max(0, p - 1))} disabled={currentQuestionIndex === 0} className="px-4 py-3 rounded-xl text-white/40 hover:text-white disabled:opacity-20 font-bold text-xs uppercase tracking-widest">Prev</button>
                <button onClick={() => currentQuestionIndex < questions.length - 1 ? setCurrentQuestionIndex(p => p + 1) : finishQuiz()} className="px-6 py-3 rounded-xl font-bold text-black bg-white text-xs uppercase tracking-widest shadow-lg">{currentQuestionIndex === questions.length - 1 ? 'Submit' : 'Next'}</button>
             </div>
        </div>
    );
};
