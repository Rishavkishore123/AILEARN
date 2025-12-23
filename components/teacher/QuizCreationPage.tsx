import * as React from 'react';
import { useState, useRef, useEffect, useMemo } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, where, getDocs, addDoc, serverTimestamp } from '../firebaseConfig';
import { generateQuizFromContext, QuizConfig, GeneratedQuestion } from '../../utils/quizGenAI';
import * as pdfjsLib from 'pdfjs-dist';
import { SYLLABUS_DB } from '../data/syllabusData';


// --- ICONS ---
const BackIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>;
const TextIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>;
const PdfIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>;
const VideoIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>;
const SyllabusIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>;
const CheckIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>;
const ChevronDownIcon = ({ className = "w-5 h-5" }) => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>;

const BrainIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-violet-400 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363 1.118l-3.976-2.888c-.783-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" /></svg>;
const PlusIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>;
const TrashIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>;

// --- HELPER: Extract Text from PDF ---
const extractTextFromPdf = async (file: File, onProgress?: (ratio: number) => void): Promise<string> => {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map((item: any) => item.str).join(' ');
        fullText += pageText + '\n\n'; // Add space between pages
        if (onProgress) {
            onProgress(i / pdf.numPages);
        }
    }
    return fullText;
};


const TerminalLog = ({ logs }: { logs: string[] }) => {
    const endRef = useRef<HTMLDivElement>(null);
    useEffect(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), [logs]);
    
    return (
        <div className="bg-black/90 border border-green-500/20 rounded-xl p-4 font-mono text-xs h-64 overflow-y-auto custom-scrollbar shadow-inner shadow-black relative text-left">
            <div className="absolute top-2 right-2 text-[10px] text-green-500/50 animate-pulse">NEURAL AGENT: ACTIVE</div>
            {logs.map((log, i) => (
                <div key={i} className="mb-1 text-green-400/90 border-l-2 border-green-500/30 pl-2 animate-fade-in">
                    <span className="text-green-600 mr-2 opacity-50">[{new Date().toLocaleTimeString().split(' ')[0]}]</span>
                    {log}
                </div>
            ))}
            <div ref={endRef} />
            <div className="animate-pulse text-green-500 mt-2">_</div>
        </div>
    );
};

// --- ADD MANUAL QUESTION COMPONENT ---
const AddQuestionForm = ({ onAdd, onCancel }) => {
    const [qText, setQText] = useState('');
    const [optA, setOptA] = useState('');
    const [optB, setOptB] = useState('');
    const [optC, setOptC] = useState('');
    const [optD, setOptD] = useState('');
    const [ans, setAns] = useState('A');
    const [expl, setExpl] = useState('');

    const handleSubmit = () => {
        if(!qText || !optA || !optB || !optC || !optD) return alert("Please fill all fields");
        onAdd({
            id: `manual-${Date.now()}`,
            question: qText,
            options: { A: optA, B: optB, C: optC, D: optD },
            answer: ans,
            explanation: expl || "Teacher added question.",
            tag: "Manual",
            difficulty: "Medium",
            questionType: 'MCQ'
        });
    };

    return (
        <div className="bg-[#1a1d2e] border border-violet-500/30 rounded-2xl p-6 mb-6 animate-fade-in">
            <h3 className="text-white font-bold mb-4">Add Custom Question</h3>
            <textarea value={qText} onChange={e=>setQText(e.target.value)} placeholder="Question Text" className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white text-sm mb-3 focus:border-violet-500 outline-none" />
            <div className="grid grid-cols-2 gap-3 mb-3">
                <input value={optA} onChange={e=>setOptA(e.target.value)} placeholder="Option A" className="bg-black/40 border border-white/10 rounded-lg p-2 text-white text-xs" />
                <input value={optB} onChange={e=>setOptB(e.target.value)} placeholder="Option B" className="bg-black/40 border border-white/10 rounded-lg p-2 text-white text-xs" />
                <input value={optC} onChange={e=>setOptC(e.target.value)} placeholder="Option C" className="bg-black/40 border border-white/10 rounded-lg p-2 text-white text-xs" />
                <input value={optD} onChange={e=>setOptD(e.target.value)} placeholder="Option D" className="bg-black/40 border border-white/10 rounded-lg p-2 text-white text-xs" />
            </div>
            <div className="flex gap-4 mb-4">
                <div className="flex-1">
                    <label className="text-xs text-white/50 block mb-1">Correct Answer</label>
                    <select value={ans} onChange={e=>setAns(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white text-xs">
                        <option value="A">Option A</option>
                        <option value="B">Option B</option>
                        <option value="C">Option C</option>
                        <option value="D">Option D</option>
                    </select>
                </div>
                <div className="flex-[2]">
                    <label className="text-xs text-white/50 block mb-1">Explanation</label>
                    <input value={expl} onChange={e=>setExpl(e.target.value)} placeholder="Why is this correct?" className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-white text-xs" />
                </div>
            </div>
            <div className="flex justify-end gap-2">
                <button onClick={onCancel} className="px-4 py-2 text-xs text-white/60 hover:text-white">Cancel</button>
                <button onClick={handleSubmit} className="px-4 py-2 bg-violet-600 rounded-lg text-xs font-bold text-white hover:bg-violet-500">Add Question</button>
            </div>
        </div>
    );
};

const QuizCreationPage = ({ onBack }) => {
    const { db, user } = useAuth();
    
    // --- STATE ---
    const [view, setView] = useState<'input' | 'processing' | 'review'>('input');
    const [sourceType, setSourceType] = useState<'syllabus' | 'text' | 'pdf'>('syllabus');
    const [batches, setBatches] = useState([]);
    const [selectedBatch, setSelectedBatch] = useState('');
    
    // Configuration
    const [targetYear, setTargetYear] = useState('2026');
    const [difficulty, setDifficulty] = useState('Trend-Based');
    const [textInput, setTextInput] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [topicContext, setTopicContext] = useState('');

    // Syllabus State
    const [syllabusSubject, setSyllabusSubject] = useState('');
    const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
    const [expandedChapters, setExpandedChapters] = useState({});

    // Processing
    const [logs, setLogs] = useState<string[]>([]);
    const [progress, setProgress] = useState(0);
    const [generatedData, setGeneratedData] = useState<any>(null);
    const [isAddingQuestion, setIsAddingQuestion] = useState(false);

    // Daily Quiz Lock State
    const [dailyQuizExists, setDailyQuizExists] = useState(false);
    const [isCheckingQuiz, setIsCheckingQuiz] = useState(true);

    // UI Refs
    const fileInputRef = useRef<HTMLInputElement>(null);

    // --- BATCH-AWARE SYLLABUS LOGIC ---
    const { examType, foundationClass, subjects, chapters } = useMemo(() => {
        if (!selectedBatch || batches.length === 0) return { examType: 'NEET', foundationClass: null, subjects: [], chapters: {} };
        
        const batch = batches.find(b => b.id === selectedBatch);
        if (!batch) return { examType: 'NEET', foundationClass: null, subjects: [], chapters: {} };

        const exam = batch.course || 'NEET';
        let foundClass = null;

        if (exam === 'Foundation') {
            const match = batch.className.match(/Class (\d+|[6-9]|10)/i);
            if (match && match[1]) {
                foundClass = `Class ${match[1]}`;
            }
        }
        
        let availableSubjects = [];
        let availableChapters = {};

        if (exam === 'Foundation' && foundClass && SYLLABUS_DB.Foundation[foundClass]) {
            availableSubjects = Object.keys(SYLLABUS_DB.Foundation[foundClass]);
            if (syllabusSubject && SYLLABUS_DB.Foundation[foundClass][syllabusSubject]) {
                availableChapters = SYLLABUS_DB.Foundation[foundClass][syllabusSubject];
            }
        } else if (SYLLABUS_DB[exam]) {
            availableSubjects = Object.keys(SYLLABUS_DB[exam]);
            if (syllabusSubject && SYLLABUS_DB[exam][syllabusSubject]) {
                availableChapters = SYLLABUS_DB[exam][syllabusSubject];
            }
        }

        return { examType: exam, foundationClass: foundClass, subjects: availableSubjects, chapters: availableChapters };
    }, [selectedBatch, batches, syllabusSubject]);

    // --- DATA FETCH & STATE SYNC ---
    useEffect(() => {
        const fetchBatches = async () => {
            if (!db || !user) return;
            try {
                const q = query(collection(db, "batches"), where("teacherId", "==", user.uid));
                const snap = await getDocs(q);
                const batchList = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                setBatches(batchList);
                if (batchList.length > 0) setSelectedBatch(batchList[0].id);
            } catch(e) { console.error(e); }
        };
        fetchBatches();
    }, [db, user]);

    useEffect(() => {
        // When subjects become available, select the first one automatically
        if (subjects.length > 0 && !subjects.includes(syllabusSubject)) {
            setSyllabusSubject(subjects[0]);
        }
    }, [subjects, syllabusSubject]);
    
    useEffect(() => {
        // Reset selections when context changes
        setSelectedTopics([]);
        setExpandedChapters({});
    }, [syllabusSubject, selectedBatch]);

    // --- DAILY QUIZ LOCK LOGIC ---
    useEffect(() => {
        const checkForExistingQuiz = async () => {
            if (!selectedBatch || !db) {
                setIsCheckingQuiz(false);
                setDailyQuizExists(false);
                return;
            }
            setIsCheckingQuiz(true);
            try {
                const todayStr = new Date().toDateString();
                const q = query(
                    collection(db, "dailyQuizzes"),
                    where("batchId", "==", selectedBatch),
                    where("date", "==", todayStr)
                );
                const querySnapshot = await getDocs(q);
                setDailyQuizExists(!querySnapshot.empty);
            } catch (e) {
                console.error("Error checking for existing daily quiz:", e);
                setDailyQuizExists(false); // Fail safe
            } finally {
                setIsCheckingQuiz(false);
            }
        };
        checkForExistingQuiz();
    }, [selectedBatch, db]);


    // --- SYLLABUS INTERACTION HANDLERS ---
    const toggleChapterExpand = (chapterName) => setExpandedChapters(prev => ({...prev, [chapterName]: !prev[chapterName]}));
    const toggleTopic = (topicName) => setSelectedTopics(prev => prev.includes(topicName) ? prev.filter(t => t !== topicName) : [...prev, topicName]);
    const toggleWholeChapter = (chapterName) => {
        const topicsInChapter = chapters[chapterName] || [];
        const allSelected = topicsInChapter.every(t => selectedTopics.includes(t));
        if (allSelected) {
            setSelectedTopics(prev => prev.filter(t => !topicsInChapter.includes(t)));
        } else {
            setSelectedTopics(prev => [...new Set([...prev, ...topicsInChapter])]);
        }
    };


    // --- ACTIONS ---
    const addLog = (msg: string) => setLogs(prev => [...prev, msg]);

    const handleGenerate = async () => {
        if (sourceType === 'text' && !textInput.trim()) return alert("Please enter text context.");
        if (sourceType === 'pdf' && !file) return alert("Please upload a file.");
        if (sourceType === 'syllabus' && selectedTopics.length === 0) return alert("Please select at least one topic from the syllabus.");

        setView('processing');
        setLogs([]);
        setProgress(5);
        addLog(`INITIALIZING NEURAL ENGINE FOR ${examType} ${targetYear}...`);
        
        try {
            let contentPayload: string | { mimeType: string; data: string } = "";
            let contextTopic = topicContext;
            
            if (sourceType === 'syllabus') {
                addLog("GENERATING FROM SYLLABUS SELECTION...");
                contentPayload = `Topics: ${selectedTopics.join(', ')}`;
                contextTopic = syllabusSubject; // Use the subject as the main topic
                setProgress(20);
                addLog(`INGESTING TOPICS: ${selectedTopics.length} selected...`);
            } else if (sourceType === 'text') {
                contentPayload = textInput;
                contextTopic = topicContext || 'General Text';
                setProgress(20);
                addLog("INGESTING TEXT DATA...");
            } else if (file) {
                contextTopic = topicContext || file.name;
                if (sourceType === 'pdf') {
                    addLog("PARSING PDF DOCUMENT (may take a moment)...");
                    setProgress(15);
                    const text = await extractTextFromPdf(file, (ratio) => setProgress(15 + Math.round(ratio * 15)));
                    contentPayload = text;
                    addLog("PDF PARSING COMPLETE. ESTABLISHING AGENT SESSION...");
                }
            }

            const config: QuizConfig = {
                exam: examType as any,
                targetYear,
                difficulty: difficulty as any,
                sourceType: 'text', // AI processes all as text context
                topic: contextTopic
            };
            
            const result = await generateQuizFromContext(contentPayload, config, (logMsg) => {
                addLog(`> ${logMsg}`);
                setProgress(prev => Math.min(prev + 10, 95));
            });
            
            setProgress(100);
            addLog("GENERATION SUCCESSFUL. RENDERING UI...");
            setTimeout(() => { setGeneratedData(result); setView('review'); }, 1000);

        } catch (error) {
            console.error(error);
            addLog(`CRITICAL ERROR: ${error.message}`);
            setTimeout(() => { alert("Generation failed. See logs for details."); setView('input'); }, 3000);
        }
    };

    const handlePublish = async () => {
        if (!db || !generatedData || !user) return;
        
        const batch = batches.find(b => b.id === selectedBatch);
        if (!batch) return alert("Error: Selected batch not found.");

        try {
            // PRE-PUBLISH SAFETY CHECK for daily quiz
            const todayStr = new Date().toDateString();
            const qCheck = query(
                collection(db, "dailyQuizzes"),
                where("batchId", "==", selectedBatch),
                where("date", "==", todayStr)
            );
            const snapshot = await getDocs(qCheck);
            if (!snapshot.empty) {
                alert("A daily quiz has already been published for this batch today. This quiz cannot be published. The page will now reset.");
                setView('input');
                return;
            }

            await addDoc(collection(db, "dailyQuizzes"), {
                questions: generatedData.questions,
                subject: generatedData.metadata.focusArea || syllabusSubject || 'General',
                batchId: selectedBatch,
                institutionId: batch.institutionId,
                createdAt: serverTimestamp(),
                date: todayStr,
                title: generatedData.metadata.title,
                targetExam: examType,
                metadata: generatedData.metadata
            });
            alert("Quiz Published Successfully!");
            onBack();
        } catch(e) { console.error("Publish failed:", e); alert("Failed to publish quiz."); }
    };

    const deleteQuestion = (indexToDelete) => {
        if(confirm("Delete this question?")) {
            const newQuestions = generatedData.questions.filter((_, i) => i !== indexToDelete);
            setGeneratedData({ ...generatedData, questions: newQuestions });
        }
    };

    const addManualQuestion = (newQ) => {
        const newQuestions = [...generatedData.questions, newQ];
        setGeneratedData({ ...generatedData, questions: newQuestions });
        setIsAddingQuestion(false);
    }

    // --- SUB-COMPONENTS ---
    const quizMetadata = generatedData?.metadata || {};

    if (view === 'processing') {
        return (
            <div className="fixed inset-0 z-[200] bg-[#050505] flex flex-col items-center justify-center p-8 animate-fade-in">
                <div className="w-full max-w-2xl space-y-8 text-center">
                    <div className="relative inline-block"><div className="absolute inset-0 bg-violet-500/20 blur-3xl rounded-full animate-pulse-slow"></div><BrainIcon /></div>
                    <div><h2 className="text-2xl font-light text-white tracking-[0.2em] mb-2">NEURAL ARCHITECT</h2><p className="text-white/40 text-xs font-mono">EXTRACTING KNOWLEDGE & MAPPING TO {targetYear} TRENDS</p></div>
                    <div className="w-full bg-white/5 rounded-full h-1"><div className="bg-violet-500 h-1 rounded-full transition-all duration-500 ease-out" style={{ width: `${progress}%` }} /></div>
                    <TerminalLog logs={logs} />
                </div>
            </div>
        );
    }

    if (view === 'review') {
        return (
            <div className="fixed inset-0 z-[200] bg-[#050505] flex flex-col animate-slide-in-up">
                <header className="p-6 border-b border-white/10 bg-[#0a0c14] flex justify-between items-center">
                    <div><h1 className="text-xl font-bold text-white">{quizMetadata.title}</h1><div className="flex gap-3 mt-1 text-xs"><span className="text-violet-400 bg-violet-500/10 px-2 py-0.5 rounded border border-violet-500/20">{quizMetadata.focusArea}</span><span className="text-white/50">{generatedData.questions.length} Questions</span></div></div>
                    <div className="flex gap-3"><button onClick={() => setView('input')} className="px-4 py-2 text-xs font-bold text-white/60 hover:text-white transition-colors">Discard</button><button onClick={handlePublish} className="px-6 py-2 bg-white text-black text-xs font-bold rounded-lg hover:bg-gray-200 transition-colors shadow-[0_0_15px_rgba(255,255,255,0.3)]">Publish to Batch</button></div>
                </header>
                <main className="flex-1 overflow-y-auto p-6 max-w-5xl mx-auto w-full custom-scrollbar space-y-6">
                    <div className="bg-gradient-to-br from-violet-900/20 to-transparent border border-violet-500/30 p-6 rounded-2xl"><h3 className="text-violet-300 font-bold text-xs uppercase tracking-widest mb-2">AI Trend Analysis</h3><p className="text-white/80 text-sm leading-relaxed">{quizMetadata.summary}</p></div>
                    {generatedData.questions.map((q: GeneratedQuestion, i: number) => (
                        <div key={i} className="group bg-[#0f111a] border border-white/10 hover:border-violet-500/30 rounded-2xl p-6 transition-colors relative">
                            <button onClick={() => deleteQuestion(i)} className="absolute top-4 right-4 p-2 text-white/30 hover:text-red-400 transition-colors bg-white/5 rounded-lg opacity-0 group-hover:opacity-100"><TrashIcon /></button>
                            <div className="flex justify-between items-start mb-4 pr-10"><div className="flex flex-wrap gap-2"><span className="text-xs font-bold text-white/40 bg-white/5 px-2 py-1 rounded">Q{i+1}</span><span className={`text-xs font-bold px-2 py-1 rounded border ${q.tag.includes('Level') ? 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20' : 'text-amber-400 bg-amber-500/10 border-amber-500/20'}`}>{q.tag}</span></div></div>
                            <p className="text-white text-base font-medium mb-4 whitespace-pre-wrap">{q.question}</p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">{Object.entries(q.options).map(([k, v]) => <div key={k} className={`p-3 rounded-lg border text-sm ${k === q.answer ? 'bg-green-500/10 border-green-500/30 text-green-300' : 'bg-black/30 border-white/5 text-white/60'}`}><span className="font-bold mr-2">{k}.</span> {v}</div>)}</div>
                            <div className="bg-black/20 p-3 rounded-lg border-l-2 border-violet-500"><p className="text-[10px] text-violet-400 font-bold uppercase mb-1">Explanation & Trend Note</p><p className="text-xs text-white/70">{q.explanation}</p></div>
                        </div>
                    ))}
                    {isAddingQuestion ? <AddQuestionForm onAdd={addManualQuestion} onCancel={() => setIsAddingQuestion(false)} /> : <button onClick={() => setIsAddingQuestion(true)} className="w-full py-4 border-2 border-dashed border-white/10 rounded-2xl text-white/40 hover:text-white hover:border-violet-500/50 hover:bg-violet-500/5 transition-all flex items-center justify-center gap-2 font-bold text-sm"><PlusIcon /> Add Manual Question</button>}
                </main>
            </div>
        );
    }

    // --- INPUT VIEW ---
    return (
        <div className="w-full h-full flex flex-col bg-[#050505] p-6 overflow-y-auto custom-scrollbar">
            <header className="mb-8">
                <button onClick={onBack} className="flex items-center gap-2 text-white/50 hover:text-white text-xs font-bold uppercase tracking-widest mb-4"><BackIcon /> Back to Dashboard</button>
                <h1 className="text-3xl font-light text-white">Quiz <span className="font-normal text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-fuchsia-400">Architect</span></h1>
                <p className="text-white/40 text-sm mt-1">Generate prediction-based quizzes from PDF or Text sources.</p>
            </header>
            <div className="max-w-4xl mx-auto w-full grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="space-y-6">
                    <div className="bg-[#0f111a] border border-white/10 p-5 rounded-2xl"><label className="text-xs font-bold text-white/40 uppercase tracking-widest block mb-3">Target Batch</label><select value={selectedBatch} onChange={e => setSelectedBatch(e.target.value)} className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white text-sm focus:border-violet-500 outline-none">{batches.length === 0 ? <option>No batches found</option> : batches.map(b => <option key={b.id} value={b.id}>{b.course} - {b.className}</option>)}</select></div>
                    <div className="bg-[#0f111a] border border-white/10 p-5 rounded-2xl space-y-4"><div><label className="text-xs font-bold text-white/40 uppercase tracking-widest block mb-2">Exam & Trend Year</label><div className="flex gap-2"><input type="text" value={examType} disabled className="flex-1 bg-black/20 border border-white/5 rounded-xl px-3 py-2 text-white/50 text-sm" /><select value={targetYear} onChange={e => setTargetYear(e.target.value)} className="w-24 bg-black/40 border border-white/10 rounded-xl p-3 text-white text-sm focus:border-violet-500 outline-none"><option>2026</option><option>2025</option></select></div></div><div><label className="text-xs font-bold text-white/40 uppercase tracking-widest block mb-2">Difficulty Profile</label><div className="grid grid-cols-2 gap-2">{['Trend-Based', 'Hard', 'Medium', 'Easy'].map(d => <button key={d} onClick={() => setDifficulty(d)} className={`py-2 text-xs rounded-lg border transition-colors ${difficulty === d ? 'bg-violet-600 border-violet-500 text-white' : 'bg-white/5 border-white/5 text-white/50 hover:bg-white/10'}`}>{d}</button>)}</div></div></div>
                </div>

                <div className="lg:col-span-2 space-y-6">
                    <div className="flex bg-[#0f111a] p-1 rounded-xl border border-white/10 w-fit">
                        <button onClick={() => setSourceType('syllabus')} className={`px-6 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${sourceType === 'syllabus' ? 'bg-green-600 text-white shadow-lg' : 'text-white/50 hover:text-white'}`}><SyllabusIcon /> Syllabus</button>
                        <button onClick={() => setSourceType('text')} className={`px-6 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${sourceType === 'text' ? 'bg-violet-600 text-white shadow-lg' : 'text-white/50 hover:text-white'}`}><TextIcon /> Text</button>
                        <button onClick={() => setSourceType('pdf')} className={`px-6 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${sourceType === 'pdf' ? 'bg-red-600 text-white shadow-lg' : 'text-white/50 hover:text-white'}`}><PdfIcon /> PDF</button>
                    </div>

                    <div className="bg-[#0f111a] border border-white/10 p-4 rounded-[2rem] min-h-[350px] flex flex-col">
                        {sourceType === 'text' ? <textarea value={textInput} onChange={e => setTextInput(e.target.value)} placeholder="Paste lecture notes, chapter summaries, or raw content here for 'The Squeeze'..." className="w-full flex-1 bg-black/40 border border-white/5 rounded-xl p-4 text-white text-sm focus:outline-none focus:border-violet-500/50 resize-none placeholder-white/20" />
                        : sourceType === 'pdf' ? <div onClick={() => fileInputRef.current?.click()} className={`flex-1 border-2 border-dashed ${file ? 'border-green-500/30 bg-green-500/5' : 'border-white/10 hover:border-violet-500/30 hover:bg-white/5'} rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all group`}><div className={`p-4 rounded-full mb-3 transition-transform group-hover:scale-110 ${file ? 'bg-green-500/20 text-green-400' : 'bg-white/5 text-white/30'}`}><PdfIcon /></div><p className="text-white font-medium">{file ? file.name : `Upload PDF Context`}</p><p className="text-white/40 text-xs mt-1">{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : 'Click to browse'}</p><input type="file" ref={fileInputRef} onChange={e => setFile(e.target.files?.[0] || null)} className="hidden" accept=".pdf" /></div>
                        : (
                            <div className="flex flex-col h-full">
                                <div className="flex gap-2 p-2 bg-black/20 rounded-t-lg border-b border-white/10 overflow-x-auto custom-scrollbar">{subjects.map(s => <button key={s} onClick={() => setSyllabusSubject(s)} className={`px-3 py-1.5 text-xs font-bold rounded-md whitespace-nowrap ${syllabusSubject === s ? 'bg-white/10 text-white' : 'text-white/50 hover:bg-white/5'}`}>{s}</button>)}</div>
                                <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-2">
                                    {Object.keys(chapters).map(chapter => {
                                        const topics = chapters[chapter] || [];
                                        const isExpanded = expandedChapters[chapter];
                                        const selectedCount = topics.filter(t => selectedTopics.includes(t)).length;
                                        const isFullySelected = selectedCount === topics.length && topics.length > 0;
                                        const isPartiallySelected = selectedCount > 0 && selectedCount < topics.length;
                                        return (
                                            <div key={chapter} className={`rounded-lg overflow-hidden transition-all duration-300 border ${isExpanded ? 'bg-white/[0.03] border-white/10' : 'bg-black/20 border-white/5'}`}>
                                                <div className="flex items-center p-2 cursor-pointer hover:bg-white/5" onClick={() => toggleChapterExpand(chapter)}>
                                                    <button onClick={(e) => { e.stopPropagation(); toggleWholeChapter(chapter); }} className={`w-4 h-4 rounded border flex items-center justify-center mr-2 transition-colors flex-shrink-0 ${isFullySelected ? 'bg-violet-500 border-violet-500' : isPartiallySelected ? 'bg-violet-500/50 border-violet-500' : 'border-white/20'}`}>{isFullySelected && <CheckIcon />}</button>
                                                    <span className={`text-xs font-medium flex-1 ${isFullySelected || isPartiallySelected ? 'text-white' : 'text-white/70'}`}>{chapter}</span>
                                                    <ChevronDownIcon className={`w-4 h-4 text-white/30 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
                                                </div>
                                                {isExpanded && <div className="pl-5 pr-2 pb-2 pt-1 animate-fade-in space-y-1">{topics.map(topic => <button key={topic} onClick={() => toggleTopic(topic)} className={`w-full flex items-center text-left p-1.5 rounded text-[11px] transition-colors ${selectedTopics.includes(topic) ? 'text-violet-200' : 'text-white/50 hover:bg-white/5'}`}><div className={`w-3 h-3 rounded-full border mr-2 flex-shrink-0 ${selectedTopics.includes(topic) ? 'bg-violet-500 border-violet-500' : 'border-white/20'}`} />{topic}</button>)}</div>}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                        <div className="mt-4">
                            <input type="text" value={topicContext} onChange={e => setTopicContext(e.target.value)} placeholder="Optional: Add topic hint (e.g., 'Genetics', 'Kinematics')" className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white text-sm focus:border-violet-500 outline-none" />
                        </div>
                    </div>
                    <div className="mt-4">
                        <button 
                            onClick={handleGenerate} 
                            disabled={dailyQuizExists || isCheckingQuiz} 
                            className="w-full py-4 bg-gradient-to-r from-violet-600 to-fuchsia-600 rounded-xl font-bold text-white text-sm uppercase tracking-widest hover:shadow-[0_0_25px_rgba(139,92,246,0.3)] transition-all transform hover:scale-[1.01] disabled:opacity-50 disabled:cursor-not-allowed disabled:from-gray-600 disabled:to-gray-700 disabled:shadow-none"
                        >
                            {isCheckingQuiz ? 'VALIDATING...' : dailyQuizExists ? 'ALREADY PUBLISHED TODAY' : 'Initiate Neural Agent'}
                        </button>
                        {dailyQuizExists && (
                            <div className="bg-amber-900/50 border border-amber-500/30 rounded-xl p-3 mt-4 text-center">
                                <p className="font-bold text-amber-300 text-sm">Daily Quiz Limit Reached</p>
                                <p className="text-xs text-white/60 mt-1">A daily quiz has been published for this batch today. New quizzes can be created after midnight.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default QuizCreationPage;