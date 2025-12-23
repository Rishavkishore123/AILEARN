
import * as React from 'react';
import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { useAuth } from '../../hooks/useAuth';
import { doc, getDoc, setDoc, deleteDoc, collection, query, where, getDocs, serverTimestamp, addDoc } from '../firebaseConfig';
import { MOTIVATIONAL_QUOTES } from '../data/quotes';
import { extractJson } from '../../utils/json';
import { SYLLABUS_DB } from '../data/syllabusData';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import FloatingShapes from '../FloatingShapes';

// --- ICONS --- //
const LoaderIcon = () => <svg className="animate-spin h-12 w-12 text-cyan-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>;
const CheckIcon = (props) => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>;
const LockIcon = (props) => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" {...props}><path fillRule="evenodd" d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z" clipRule="evenodd" /></svg>;
const BackIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>;
const ChevronDownIcon = () => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>;
const FlagIcon = () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6"><path fillRule="evenodd" d="M3 2.25a.75.75 0 01.75.75v.54l1.838-.46a9.75 9.75 0 016.725.738l.108.054a8.25 8.25 0 005.58.652l3.109-.732a.75.75 0 01.917.81 47.784 47.784 0 00.005 10.337.75.75 0 01-.574.812l-3.114.733a9.75 9.75 0 01-6.594-.158l-.108-.054a8.25 8.25 0 00-5.69-.625l-2.202.55V21a.75.75 0 01-1.5 0V3A.75.75 0 013 2.25z" clipRule="evenodd" /></svg>;

const findSubjectForChapter = (chapterName, syllabus) => {
    for (const subject in syllabus) {
        for (const classKey in syllabus[subject]) {
            const chapters = syllabus[subject][classKey] || [];
            // Handle both array of strings and object keys
            const chapterList = Array.isArray(chapters) ? chapters : Object.keys(chapters);
            if (chapterList.includes(chapterName)) {
                return subject;
            }
        }
    }
    return 'Mixed'; // Fallback
};

const AIStudyPlanPage = ({ userProfile, onBack, onStartQuiz, initialConfig, progressMade, isLowPowerMode }) => {
    const { user, db } = useAuth();
    const isMountedRef = useRef(true);
    
    // Core State
    const [isLoading, setIsLoading] = useState(true);
    const [loadingMessage, setLoadingMessage] = useState('LOADING MISSION DATA...');
    const [quoteIndex, setQuoteIndex] = useState(0);
    const [activePlan, setActivePlan] = useState(null);
    const [currentDay, setCurrentDay] = useState(0);

    // View & Input State
    const [view, setView] = useState('choice'); // choice, custom_input, backlog_select, mission_path, mission_day_view, mission_test, test_result
    const [customInput, setCustomInput] = useState('');
    const [pace, setPace] = useState('medium');
    const [selectedTopics, setSelectedTopics] = useState([]);
    
    // Mission State
    const [activeDayData, setActiveDayData] = useState(null);
    const [missionTest, setMissionTest] = useState(null);
    const [missionTestAnswers, setMissionTestAnswers] = useState([]);
    const [missionTestResult, setMissionTestResult] = useState(null);

    // Confirmation Modal
    const [showScrapConfirm, setShowScrapConfirm] = useState(false);
    const [scrapStatus, setScrapStatus] = useState('idle'); // idle, scrapping, success
    
    useEffect(() => {
        isMountedRef.current = true;
        return () => { isMountedRef.current = false; };
    }, []);

    // Expand a specific day's content (Lazy Load)
    const expandDayContent = async (dayIndex, dayData) => {
        // If content is already detailed (length > 200 chars as a heuristic), don't regenerate
        if (dayData.study_material && dayData.study_material.length > 200) {
            return dayData;
        }

        setLoadingMessage("Downloading Neural Lesson...");
        setIsLoading(true);

        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            const prompt = `
            ROLE: Elite Academic Tutor.
            TASK: Create a detailed, high-yield study lesson for Day ${dayData.day}.
            TOPIC: ${dayData.focus_title}
            CONTEXT: The student is preparing for ${userProfile.exam}.
            
            REQUIREMENTS:
            1.  **Detailed Explanation**: Explain the core concepts clearly. Use markdown with headers, bold text, and bullet points.
            2.  **Examples**: Include 1-2 solved examples if applicable (Physics/Math/Chem).
            3.  **Mnemonics/Tricks**: Include a "Pro Tip" or mnemonic to remember key facts.
            4.  **Format**: Return ONLY the markdown string for the 'study_material'. No JSON. Just the text content.
            `;

            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
                config: { temperature: 0.3 }
            });

            const detailedMaterial = response.text;
            
            // Update local state
            const updatedPlan = { ...activePlan };
            updatedPlan.days[dayIndex].study_material = detailedMaterial;
            if (isMountedRef.current) setActivePlan(updatedPlan);

            // Save to DB
            if (db && user) {
                await setDoc(doc(db, "users", user.uid, "plans", "active_plan"), { plan: updatedPlan }, { merge: true });
            }
            sessionStorage.setItem('lrnai_study_plan', JSON.stringify({ plan: updatedPlan, currentDay: currentDay }));
            
            return updatedPlan.days[dayIndex];

        } catch (e) {
            console.error("Error expanding day content:", e);
            alert("Could not load detailed lesson. Please check connection.");
            return dayData;
        } finally {
            if (isMountedRef.current) setIsLoading(false);
        }
    };

    const generatePlan = useCallback(async (type, topicsForPlan = null) => {
        setIsLoading(true);
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            let analysisTopic = '';

            if (type === 'custom') {
                if (!customInput) { alert("Please describe your study goal."); setIsLoading(false); return; }
                analysisTopic = customInput;
                setLoadingMessage("Analyzing your custom request...");
            } else { // backlog
                const topicsToUse = topicsForPlan || selectedTopics;
                if (topicsToUse.length === 0) { alert("Please select at least one topic."); setIsLoading(false); return; }
                analysisTopic = `these topics to clear my backlog: ${topicsToUse.join(', ')}`;
                setLoadingMessage("Analyzing your backlog...");
            }

            // --- PACE CONFIGURATION ---
            let paceInstruction = "";
            switch (pace) {
                case 'easy': 
                    paceInstruction = "PACE: SLOW/DEEP. Assign ONLY 1 core concept or sub-topic per day. Focus on absolute mastery. Do not rush.";
                    break;
                case 'medium': 
                    paceInstruction = "PACE: STANDARD. Assign 2-3 core concepts per day. This is a balanced academic load.";
                    break;
                case 'fast': 
                    paceInstruction = "PACE: ACCELERATED. Assign 4-5 concepts per day. Designed for fast learners who want to maximize coverage.";
                    break;
                default: 
                    paceInstruction = "PACE: STANDARD. Assign 2-3 concepts per day.";
            }

            // --- STEP 1: DURATION ANALYSIS ---
            setLoadingMessage("Calculating realistic timeline...");
            const durationPrompt = `
            ROLE: Elite Academic Strategist.
            TASK: Estimate the MINIMUM days required to master the following scope based strictly on the student's pace.
            SCOPE: "${analysisTopic}"
            ${paceInstruction}
            
            RULES:
            1. **NO TIME LIMITS**: Do not artificially compress the schedule. If it takes 150 days to cover the syllabus at this pace, say 150.
            2. **Manageable Load**: Ensure the daily volume is realistic for a human student. Do not overload days just to shorten the plan.
            3. **Calculation**: (Total Concepts / Concepts Per Day) = Duration.
            
            RESPONSE FORMAT:
            Return ONLY a JSON object: {"duration": number, "justification": string}
            `;

            const durationResponseSchema = {
                type: Type.OBJECT,
                properties: {
                    duration: { type: Type.NUMBER },
                    justification: { type: Type.STRING }
                },
                required: ["duration", "justification"]
            };

            const durationResponse = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: durationPrompt,
                config: { responseMimeType: 'application/json', responseSchema: durationResponseSchema, temperature: 0.1 }
            });

            const durationResult = extractJson(durationResponse.text);
            if (!durationResult || !durationResult.duration || durationResult.duration < 1) {
                throw new Error("AI failed to estimate a valid duration. Please rephrase your request.");
            }
            
            // Allow long plans (up to 365 days) if necessary for the scope
            const calculatedDuration = Math.ceil(durationResult.duration); 
            setLoadingMessage(`Blueprint set for ${calculatedDuration} days. Generating schedule...`);

            // --- STEP 2: BLUEPRINT GENERATION (LIGHTWEIGHT) ---
            const planResponseSchema = {
                type: Type.OBJECT, properties: {
                    days: {
                        type: Type.ARRAY, items: {
                            type: Type.OBJECT, properties: {
                                day: { type: Type.NUMBER }, focus_title: { type: Type.STRING },
                                study_material: { type: Type.STRING },
                                test_focus_topics: { type: Type.ARRAY, items: {type: Type.STRING} }
                            },
                             required: ["day", "focus_title", "study_material", "test_focus_topics"]
                        }
                    }
                },
                required: ["days"]
            };

            const planPrompt = `
            ROLE: Elite Academic Strategist. ALGORITHM: "Anti-Cramming Protocol".
            TASK: Generate a ${calculatedDuration}-day study blueprint for: "${analysisTopic}".
            ${paceInstruction}

            CONSTRAINTS (MANDATORY):
            1.  **Schedule Only**: Generate the schedule.
            2.  **Daily Limit**: Stick strictly to the pace instruction. Do not assign more content than the pace allows.
            3.  **Study Material**: DO NOT generate full lessons yet. Provide a **brief 1-sentence summary** (max 30 words) for the 'study_material' field. We will expand this later.
            4.  **Logical Flow**: Start with foundational topics and build upon them.
            5.  **Targeted Tests**: The 'test_focus_topics' must be an array of strings corresponding to that day's specific topics.
            6.  **JSON ONLY**: The entire response must be ONLY the JSON object.
            `;

            const planResponse = await ai.models.generateContent({
                model: 'gemini-2.5-flash', 
                contents: planPrompt, 
                config: { 
                    responseMimeType: 'application/json', 
                    responseSchema: planResponseSchema,
                    maxOutputTokens: 8192,
                    temperature: 0.3
                }
            });
            const plan = extractJson(planResponse.text);
            
            if (plan && plan.days && plan.days.length > 0) {
                if (isMountedRef.current) {
                    setActivePlan(plan);
                    setCurrentDay(0);
                    setView('mission_path');
                }
                const planToStore = { plan, type, currentDay: 0, createdAt: serverTimestamp() };
                if (db && user) await setDoc(doc(db, "users", user.uid, "plans", "active_plan"), planToStore);
                sessionStorage.setItem('lrnai_study_plan', JSON.stringify({ plan: plan, currentDay: 0 }));
            } else { throw new Error("Generated plan was empty or invalid."); }
        } catch (e) { console.error("Plan Gen Error:", e); alert("Failed to generate plan. The AI might be overloaded. Please try again."); } 
        finally { if (isMountedRef.current) setIsLoading(false); }
    }, [user, db, userProfile, customInput, pace, selectedTopics]);

    useEffect(() => {
        const loadPlan = async () => {
            setIsLoading(true);
            const cachedPlanJSON = sessionStorage.getItem('lrnai_study_plan');
            if (cachedPlanJSON) {
                try {
                    const data = JSON.parse(cachedPlanJSON);
                    if (isMountedRef.current) {
                        setActivePlan(data.plan);
                        setCurrentDay(data.currentDay);
                        setView('mission_path');
                        setIsLoading(false);
                    }
                    return;
                } catch (e) { sessionStorage.removeItem('lrnai_study_plan'); }
            }
            if (initialConfig) {
                if (initialConfig.type === 'backlog' && initialConfig.topics) await generatePlan('backlog', initialConfig.topics);
                return;
            }
            if (!user || !db) { if (isMountedRef.current) setIsLoading(false); return; }
            try {
                const planRef = doc(db, "users", user.uid, "plans", "active_plan");
                const docSnap = await getDoc(planRef);
                if (docSnap.exists() && isMountedRef.current) {
                    const planData = docSnap.data();
                    const day = planData.currentDay || 0;
                    setActivePlan(planData.plan);
                    setCurrentDay(day);
                    setView('mission_path');
                    sessionStorage.setItem('lrnai_study_plan', JSON.stringify({ plan: planData.plan, currentDay: day }));
                }
            } catch (error) { console.error("Error fetching study plan:", error); } 
            finally { if (isMountedRef.current) setIsLoading(false); }
        };
        loadPlan();
    }, [user, db, initialConfig]);

    useEffect(() => {
        if (isLoading) {
            const interval = setInterval(() => { setQuoteIndex(prev => (prev + 1) % MOTIVATIONAL_QUOTES.length); }, 3000);
            return () => clearInterval(interval);
        }
    }, [isLoading]);
    
    // Handle opening a day: Lazy load content if needed
    const handleStartMission = async (dayData) => {
        const dayIndex = activePlan.days.findIndex(d => d.day === dayData.day);
        const detailedDay = await expandDayContent(dayIndex, dayData);
        if (isMountedRef.current) {
            setActiveDayData(detailedDay);
            setView('mission_day_view');
        }
    };

    const startMissionTest = async () => {
        setLoadingMessage("GENERATING VALIDATION TEST...");
        setIsLoading(true);
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            const topicsForTest = activeDayData.test_focus_topics.join(', ');
            const prompt = `
            ROLE: Elite Exam Architect & Trend Analyst for ${userProfile.exam}.
            TASK: Generate a high-stakes validation test for the following mission topics: [${topicsForTest}].
            
            ALGORITHM: "Mastery Validation Protocol"
            1.  **PYQ ANALYSIS**: For each topic, recall at least one relevant PYQ (Previous Year Question) from the last 10 years.
            2.  **TREND ANALYSIS**: Based on recent patterns, predict how these concepts will be tested in ${userProfile.exam}.
            3.  **QUESTION GENERATION**: Generate 8-12 high-quality questions. The mix MUST be:
                - ~50% "PYQ Adapted": Questions directly inspired by past papers, testing the core concept.
                - ~50% "AI Predicted": Novel, high-difficulty "Rank Decider" questions based on your trend analysis.
            4.  **COVERAGE**: Ensure EVERY topic from the list [${topicsForTest}] is tested by at least one question. No compromises.
            
            JSON SCHEMA REQUIREMENTS:
            - The 'tag' field is MANDATORY for every question.
            - Use 'tag': "PYQ Adapted" for questions based on past papers.
            - Use 'tag': "AI Predicted ${userProfile.exam}" for your novel, trend-based questions.
            
            CRITICAL INSTRUCTION: Your response MUST be a single, valid JSON object, starting with { and ending with }. No extra text or markdown.`;
            
            const responseSchema = { 
                type: Type.OBJECT, 
                properties: { 
                    qs: { 
                        type: Type.ARRAY, 
                        items: { 
                            type: Type.OBJECT, 
                            properties: { 
                                q: { type: Type.STRING }, 
                                o: { 
                                    type: Type.OBJECT, 
                                    properties: { A: { type: Type.STRING }, B: { type: Type.STRING }, C: { type: Type.STRING }, D: { type: Type.STRING } } 
                                }, 
                                a: { type: Type.STRING }, 
                                e: { type: Type.STRING }, 
                                t: { type: Type.STRING },
                                tag: { type: Type.STRING }
                            }, 
                            required: ["q", "o", "a", "e", "t", "tag"]
                        } 
                    } 
                }, 
                required: ["qs"] 
            };
    
            const res = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt, config: { responseMimeType: 'application/json', responseSchema } });
            const data = extractJson(res.text);
    
            if (!data || !data.qs || data.qs.length === 0) throw new Error("Failed to generate test questions. The AI may have returned an empty or invalid response.");
    
            const syllabusForExam = SYLLABUS_DB[userProfile.exam] || {};
            const primaryTopic = activeDayData.test_focus_topics[0] || 'General';
            const quizSubject = findSubjectForChapter(primaryTopic, syllabusForExam);

            const formattedQs = data.qs.map(q => ({ 
                question: q.q, 
                options: q.o, 
                answer: q.a, 
                explanation: q.e, 
                topic: q.t, 
                subject: quizSubject,
                tag: q.tag
            }));

            if (isMountedRef.current) {
                setMissionTest(formattedQs);
                setMissionTestAnswers(new Array(formattedQs.length).fill(null));
                setView('mission_test');
            }
        } catch (e) { 
            console.error("Mission test generation failed:", e); 
            alert("Failed to generate the mission test. The AI might be busy or the request was invalid. Please try again."); 
        } 
        finally { if (isMountedRef.current) setIsLoading(false); }
    };

    const submitMissionTest = async () => {
        let correctCount = 0;
        const weakTopicsSet = new Set();
        missionTest.forEach((q, i) => { 
            if (missionTestAnswers[i] === q.answer) correctCount++; 
            else weakTopicsSet.add(q.topic);
        });
        
        const accuracy = (correctCount / missionTest.length) * 100;
        const passed = accuracy >= 75;

        const resultData = { 
            type: 'Mission Exam', score: accuracy, totalQuestions: missionTest.length, accuracy,
            exam: userProfile.exam, subject: activeDayData.focus_title, 
            questions: missionTest, userAnswers: missionTestAnswers, 
            timestamp: serverTimestamp(), studentId: user?.uid
        };
        
        if (db && user) await addDoc(collection(db, "examResults"), resultData);

        setMissionTestResult({ accuracy, passed, weakTopics: Array.from(weakTopicsSet) });
        setView('test_result');
    };

    const advanceDay = async () => {
        const nextDay = currentDay + 1;
        setCurrentDay(nextDay);
        // Dispatch event for visual feedback
        window.dispatchEvent(new CustomEvent('userProgress'));
        if (db && user) {
            await setDoc(doc(db, "users", user.uid, "plans", "active_plan"), { currentDay: nextDay }, { merge: true });
            sessionStorage.setItem('lrnai_study_plan', JSON.stringify({ plan: activePlan, currentDay: nextDay }));
        }
        setView('mission_path');
        setActiveDayData(null); setMissionTest(null); setMissionTestResult(null);
    };

    const scrapPlan = async () => {
        if (!user || !db) return;
        setScrapStatus('scrapping');
        try {
            await deleteDoc(doc(db, "users", user.uid, "plans", "active_plan"));
            sessionStorage.removeItem('lrnai_study_plan');
            setScrapStatus('success');
            setTimeout(() => {
                if (isMountedRef.current) {
                    setShowScrapConfirm(false);
                    setActivePlan(null); 
                    setCurrentDay(0); 
                    setView('choice');
                    setScrapStatus('idle');
                }
            }, 1000);
        } catch (error) { 
            console.error("Failed to scrap plan:", error); 
            alert("Could not abort mission. Please try again.");
            setScrapStatus('idle');
        }
    };
    
    // --- RENDER FUNCTIONS ---
    if (isLoading) return (
        <div className="fixed inset-0 z-[150] flex flex-col items-center justify-center bg-[#050505] text-white p-6 text-center">
            <LoaderIcon />
            <h2 className="text-lg font-bold tracking-[0.2em] text-white my-6 uppercase">{loadingMessage}</h2>
            <div className="h-20 flex items-center justify-center"><p className="text-white/70 font-light text-sm italic animate-fade-in" key={quoteIndex}>"{MOTIVATIONAL_QUOTES[quoteIndex]}"</p></div>
        </div>
    );
    
    return (
        <>
            {view === 'choice' && <PlanChoiceView onBack={onBack} onChoice={setView} />}
            {view === 'custom_input' && <CustomPlanInputView onBack={() => setView('choice')} onSubmit={() => generatePlan('custom')} input={customInput} setInput={setCustomInput} pace={pace} setPace={setPace} />}
            {view === 'backlog_select' && <BacklogSelectView userProfile={userProfile} onBack={() => setView('choice')} onSubmit={() => generatePlan('backlog')} selectedTopics={selectedTopics} setSelectedTopics={setSelectedTopics} />}
            {view === 'mission_path' && activePlan && <MissionPathView plan={activePlan} currentDay={currentDay} onStartMission={handleStartMission} onBack={onBack} onScrap={() => setShowScrapConfirm(true)} progressMade={progressMade} isLowPowerMode={isLowPowerMode} />}
            {view === 'mission_day_view' && <MissionDayView dayData={activeDayData} onStartTest={startMissionTest} onBack={() => setView('mission_path')} />}
            {view === 'mission_test' && <MissionTestView test={missionTest} answers={missionTestAnswers} setAnswers={setMissionTestAnswers} onSubmit={submitMissionTest} />}
            {view === 'test_result' && <MissionResultView result={missionTestResult} onContinue={advanceDay} onRetry={() => setView('mission_day_view')} />}
            
            {showScrapConfirm && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[300] animate-fade-in p-4">
                    <div className="bg-gray-800 border border-white/10 rounded-2xl p-8 max-w-sm w-full m-4 text-center">
                        {scrapStatus === 'idle' && <>
                            <h2 className="text-2xl font-bold text-red-400 mb-4">Abort Mission?</h2>
                            <p className="text-white/70 mb-6">This will permanently delete your current study plan. Are you sure you want to proceed?</p>
                            <div className="flex justify-end space-x-4">
                                <button onClick={() => setShowScrapConfirm(false)} className="px-6 py-2 text-white/80 bg-white/10 rounded-lg hover:bg-white/20">Cancel</button>
                                <button onClick={scrapPlan} className="px-6 py-2 text-white bg-red-600 rounded-lg hover:bg-red-700">Confirm Abort</button>
                            </div>
                        </>}
                        {scrapStatus === 'scrapping' && <><div className="w-8 h-8 mx-auto border-2 border-white/20 border-t-white rounded-full animate-spin"/><p className="mt-4 text-sm text-white/50">Aborting...</p></>}
                        {scrapStatus === 'success' && <><div className="w-8 h-8 mx-auto rounded-full bg-green-500 flex items-center justify-center"><CheckIcon className="w-5 h-5" /></div><p className="mt-4 text-sm text-white/50">Success!</p></>}
                    </div>
                </div>
            )}
        </>
    );
};

// --- SUB-COMPONENTS for AIStudyPlanPage ---

const PlanChoiceView = ({ onBack, onChoice }) => (
    <div className="fixed inset-0 z-[150] flex flex-col items-center justify-center bg-[#050505] text-white p-6 animate-fade-in">
        <button onClick={onBack} className="absolute top-6 left-6 text-white/50 hover:text-white flex items-center gap-2"><BackIcon /> Back</button>
        <h1 className="text-4xl font-light text-white mb-4">Choose Your <span className="font-medium text-cyan-400">Mission</span></h1>
        <div className="flex flex-col md:flex-row gap-6 w-full max-w-2xl">
            <button onClick={() => onChoice('custom_input')} className="group flex-1 p-8 rounded-3xl border border-amber-500/30 bg-amber-900/20 hover:bg-amber-900/40 hover:scale-105 transition-all shadow-xl">
                <div className="text-5xl mb-4">✍️</div><h3 className="text-xl font-bold text-amber-200">Custom Study Plan</h3><p className="text-sm text-white/60">Tell the AI your goals.</p>
            </button>
            <button onClick={() => onChoice('backlog_select')} className="group flex-1 p-8 rounded-3xl border border-teal-500/30 bg-teal-900/20 hover:bg-teal-900/40 hover:scale-105 transition-all shadow-xl">
                <div className="text-5xl mb-4">🚀</div><h3 className="text-xl font-bold text-teal-200">Clear My Backlog</h3><p className="text-sm text-white/60">AI will find and fix weak spots.</p>
            </button>
        </div>
    </div>
);

const CustomPlanInputView = ({ onBack, onSubmit, input, setInput, pace, setPace }) => (
    <div className="fixed inset-0 z-[150] flex flex-col items-center justify-center bg-[#050505] text-white p-6 animate-fade-in">
        <button onClick={onBack} className="absolute top-6 left-6 text-white/50 hover:text-white flex items-center gap-2"><BackIcon /> Back</button>
        <div className="w-full max-w-lg text-center">
            <h1 className="text-3xl font-light mb-2">Custom Mission</h1>
            <p className="text-white/60 mb-6">Describe your goal. Be specific for the best plan.</p>
            <textarea value={input} onChange={(e) => setInput(e.target.value)} placeholder="e.g., 'Master Rotational Motion and Thermodynamics' or 'Complete the full Class 12 Biology syllabus'" className="w-full h-24 bg-black/50 p-4 rounded-xl border border-white/10 text-white focus:outline-none focus:border-teal-500/50 focus:ring-2 focus:ring-teal-500/30 transition-all placeholder-white/30 mb-4" />
            <div className="mb-4">
                <label className="text-xs text-white/50 uppercase">Select Pace</label>
                <div className="flex gap-2 p-1 bg-black/20 rounded-lg mt-1">
                    <button onClick={() => setPace('easy')} className={`flex-1 py-2 text-xs rounded ${pace === 'easy' ? 'bg-green-600' : 'hover:bg-white/10'}`}>Easy (Deep Dive)</button>
                    <button onClick={() => setPace('medium')} className={`flex-1 py-2 text-xs rounded ${pace === 'medium' ? 'bg-blue-600' : 'hover:bg-white/10'}`}>Medium (Standard)</button>
                    <button onClick={() => setPace('fast')} className={`flex-1 py-2 text-xs rounded ${pace === 'fast' ? 'bg-red-600' : 'hover:bg-white/10'}`}>Fast (Intense)</button>
                </div>
                <p className="text-[10px] text-white/40 mt-2">
                    {pace === 'easy' && "1 core concept per day. Ideal for beginners."}
                    {pace === 'medium' && "2-3 concepts per day. Good balance."}
                    {pace === 'fast' && "4-5 concepts per day. Maximum efficiency."}
                </p>
            </div>
            <button onClick={() => onSubmit('custom')} className="w-full py-4 bg-gradient-to-r from-teal-500 to-blue-600 rounded-xl font-bold">Generate Plan</button>
        </div>
    </div>
);

const BacklogSelectView = ({ userProfile, onBack, onSubmit, selectedTopics, setSelectedTopics }) => {
    const syllabus = SYLLABUS_DB[userProfile.exam] || {};
    const [expandedChapters, setExpandedChapters] = useState({});
    const CheckIconSmall = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>;

    // Filter relevant syllabus keys based on user profile (Class Level)
    const relevantKeys = useMemo(() => {
        const level = userProfile.examLevel || ''; // e.g. "11th", "12th", "Dropper", "Class 9"
        
        if (userProfile.exam === 'Foundation') {
            // Extract number from "Class X"
            const currentClassNum = parseInt(level.replace(/[^0-9]/g, '')) || 10; 
            const allFoundationClasses = ['Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'];
            
            // Return all classes up to and including current class
            return allFoundationClasses.filter(c => {
                const cNum = parseInt(c.replace(/[^0-9]/g, ''));
                return cNum <= currentClassNum;
            });
        }
        
        // NEET / JEE
        if (level === '11th') return ['Class 11'];
        // 12th and Droppers get both 11 and 12
        return ['Class 11', 'Class 12'];
    }, [userProfile.exam, userProfile.examLevel]);

    // Auto-expand the student's current class level for convenience
    useEffect(() => {
        if (!userProfile.examLevel) return;
        
        if (relevantKeys.length > 0) {
             const initExpand = {};
             relevantKeys.forEach(k => initExpand[k] = true);
             setExpandedChapters(initExpand);
        }
    }, [relevantKeys]);

    const toggleChapterExpand = (chapterName) => setExpandedChapters(prev => ({ ...prev, [chapterName]: !prev[chapterName] }));
    const toggleTopic = (topicName) => setSelectedTopics(prev => prev.includes(topicName) ? prev.filter(t => t !== topicName) : [...prev, topicName]);
    
    const toggleWholeChapter = (chapterName, subject) => {
        let topicsInChapter = [];
        // Handle syllabus structure where chapters might be array or object keys
        if (syllabus[subject] && syllabus[subject][chapterName]) {
             const chapData = syllabus[subject][chapterName];
             topicsInChapter = Array.isArray(chapData) ? chapData : Object.keys(chapData);
        }
        
        const allSelected = topicsInChapter.every(t => selectedTopics.includes(t));
        if (allSelected) setSelectedTopics(prev => prev.filter(t => !topicsInChapter.includes(t)));
        else setSelectedTopics(prev => [...new Set([...prev, ...topicsInChapter])]);
    };

    return (
        <div className="fixed inset-0 z-[150] flex flex-col bg-[#050505] text-white animate-fade-in">
            <div className="p-4 border-b border-white/10 flex items-center gap-3">
                <button onClick={onBack} className="p-2 bg-white/5 rounded-full hover:bg-white/10"><BackIcon/></button>
                <div>
                    <h1 className="text-lg">Select Backlog Topics</h1>
                    <p className="text-xs text-white/50">{userProfile.exam} - {userProfile.examLevel} Syllabus • {selectedTopics.length} selected</p>
                </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                <div className="max-w-2xl mx-auto space-y-4">
                {Object.keys(syllabus).map(subject => (
                    <div key={subject}>
                        <h2 className="text-sm font-bold text-violet-300 uppercase tracking-widest mb-2">{subject}</h2>
                        <div className="grid grid-cols-1 gap-2">
                        {/* Only map keys that are relevant to the user's level or are categories */}
                        {Object.keys(syllabus[subject])
                            .filter(key => {
                                // If the key starts with "Class", apply the level filter. 
                                // Otherwise (e.g. "Physical", "Algebra"), assume it's a category and show it.
                                if (key.startsWith("Class")) {
                                    return relevantKeys.includes(key);
                                }
                                return true; 
                            })
                            .map(classKey => {
                                 const rawTopics = syllabus[subject][classKey] || [];
                                 const topics = Array.isArray(rawTopics) ? rawTopics : Object.keys(rawTopics);
                                 
                                 // Auto-expand if it's the only relevant key, or if user toggled it
                                 const isExpanded = expandedChapters[classKey];
                                 
                                 const selectedCount = topics.filter(t => selectedTopics.includes(t)).length;
                                 const isFullySelected = selectedCount === topics.length && topics.length > 0;
                                 const isPartiallySelected = selectedCount > 0 && selectedCount < topics.length;

                                 // Logic to show header:
                                 // Show header if it's a Category (doesn't start with Class) OR if there are multiple class keys (e.g. 11 & 12).
                                 // If it's just "Class 11" (and user is 11th), we can hide the header to save clicks, effectively auto-expanding.
                                 const isClassBased = classKey.startsWith("Class");
                                 const showHeader = !isClassBased || relevantKeys.length > 1;

                                 return (
                                    <div key={classKey} className={`rounded-xl overflow-hidden transition-all duration-300 border ${isExpanded ? 'bg-white/[0.03] border-white/10' : 'bg-[#0f111a] border-white/5'}`}>
                                        
                                        {showHeader && (
                                            <div className="flex items-center p-3 cursor-pointer hover:bg-white/5" onClick={() => toggleChapterExpand(classKey)}>
                                                <button onClick={(e) => { e.stopPropagation(); toggleWholeChapter(classKey, subject); }} className={`w-5 h-5 rounded border flex items-center justify-center mr-3 transition-colors ${isFullySelected ? 'bg-violet-500 border-violet-500' : isPartiallySelected ? 'bg-violet-500/50 border-violet-500' : 'border-white/20'}`}>
                                                    {isFullySelected && <CheckIconSmall />}
                                                    {isPartiallySelected && <div className="w-2 h-2 bg-white rounded-full" />}
                                                </button>
                                                <span className={`text-sm font-medium flex-1 ${isFullySelected || isPartiallySelected ? 'text-white' : 'text-white/70'}`}>{classKey}</span>
                                                <ChevronDownIcon />
                                            </div>
                                        )}
                                        
                                        {/* List Items */}
                                        {/* Show list if explicitly expanded OR if header is hidden (auto-show) */}
                                        {(isExpanded || !showHeader) && (
                                            <div className={`${showHeader ? 'pl-6 pr-3 pb-3 pt-1' : 'p-3'} animate-fade-in relative`}>
                                                {showHeader && <div className="absolute left-[22px] top-0 bottom-4 w-px bg-white/10" />}
                                                <div className="space-y-2 mt-1">
                                                    {topics.map(topic => {
                                                        const isTopicSelected = selectedTopics.includes(topic);
                                                        return (
                                                            <div key={topic} className={`relative flex items-center ${showHeader ? 'pl-6' : ''}`}>
                                                                {showHeader && <div className="absolute left-[-2px] top-1/2 w-4 h-px bg-white/10" />}
                                                                <button onClick={() => toggleTopic(topic)} className={`w-full flex items-center text-left p-2 rounded-lg text-xs transition-colors border ${isTopicSelected ? 'bg-violet-500/10 border-violet-500/30 text-violet-200' : 'bg-transparent border-transparent text-white/50 hover:bg-white/5'}`}>
                                                                    <div className={`w-3 h-3 rounded-full border mr-3 flex-shrink-0 ${isTopicSelected ? 'bg-violet-500 border-violet-500' : 'border-white/20'}`} />
                                                                    {topic}
                                                                </button>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                 )
                        })}
                        </div>
                    </div>
                ))}
                </div>
            </div>
            <div className="p-4 border-t border-white/10"><button onClick={() => onSubmit('backlog')} disabled={selectedTopics.length === 0} className="w-full py-3 bg-teal-600 rounded-lg font-bold disabled:opacity-50">Generate Recovery Plan</button></div>
        </div>
    );
};

// --- NEW SCROLLABLE TIMELINE COMPONENTS ---

const MissionPathView = ({ plan, currentDay, onStartMission, onBack, onScrap, progressMade, isLowPowerMode }) => {
    const daysRemaining = plan.days.length - currentDay;
    const progressPercent = Math.min(100, Math.round((currentDay / plan.days.length) * 100));
    
    // Auto-scroll to active day
    const containerRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (containerRef.current) {
            // Scroll to center the active day approximately
            const scrollPos = (currentDay * 180) - (window.innerHeight / 2) + 200;
            containerRef.current.scrollTo({ top: Math.max(0, scrollPos), behavior: 'smooth' });
        }
    }, [currentDay]);

    // Calculate node positions for the entire path
    const { nodePositions, pathData, totalHeight } = useMemo(() => {
        const positions = plan.days.map((_, i) => ({
            // Alternating zig-zag pattern
            x: 50 + Math.sin(i * 0.8) * 30, // x percentage (50% is center)
            // Or use fixed offsets for simpler SVG logic
            cx: 180 + Math.sin(i * 0.8) * 80, // Center X coordinate (assuming ~360px width SVG logic)
            cy: 100 + i * 180 // Vertical spacing
        }));
        
        const path = positions.map((p, i) => {
            if (i === 0) return `M ${p.cx} ${p.cy}`;
            const prev = positions[i-1];
            const cp1x = prev.cx; const cp1y = prev.cy + 90;
            const cp2x = p.cx; const cp2y = p.cy - 90;
            return `C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p.cx},${p.cy}`;
        }).join(' ');

        const height = positions.length > 0 ? positions[positions.length - 1].cy + 200 : 200;
        return { nodePositions: positions, pathData: path, totalHeight: height };
    }, [plan.days]);

    return (
        <div className="fixed inset-0 z-[150] flex flex-col bg-[#020205] text-white font-sans overflow-hidden">
            {/* Ambient Background */}
            <div className="absolute inset-0 z-0 pointer-events-none">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_#0a0f1e_0%,_#000000_100%)]" />
                <FloatingShapes progressMade={progressMade} isLowPowerMode={isLowPowerMode} />
            </div>

            {/* Header */}
            <header className="relative z-20 flex-shrink-0 p-4 border-b border-white/10 bg-black/60 backdrop-blur-xl flex justify-between items-center shadow-lg">
                <button onClick={onBack} className="flex items-center gap-2 text-white/50 hover:text-white text-xs uppercase tracking-wider font-bold transition-colors">
                    <BackIcon /> Dashboard
                </button>
                <div className="text-center">
                    <h2 className="text-sm font-bold text-white uppercase tracking-wider">Mission Roadmap</h2>
                    <p className="text-[10px] text-cyan-400 font-mono tracking-widest">{currentDay} / {plan.days.length} COMPLETED</p>
                </div>
                <button onClick={onScrap} className="text-xs text-red-400/70 hover:text-red-400 font-bold uppercase tracking-wider px-3 py-1 rounded-full border border-red-500/20 hover:bg-red-900/20 transition-all">
                    Abort
                </button>
            </header>

            {/* Scrollable Roadmap Container */}
            <div ref={containerRef} className="flex-1 overflow-y-auto relative custom-scrollbar scroll-smooth z-10 pb-32">
                <div className="w-full relative mx-auto max-w-lg" style={{ height: totalHeight }}>
                    
                    {/* SVG Path Layer */}
                    <svg className="absolute top-0 left-0 w-full h-full overflow-visible pointer-events-none" viewBox={`0 0 360 ${totalHeight}`} preserveAspectRatio="xMidYMin slice">
                        <defs>
                            <linearGradient id="neonGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.8" />
                                <stop offset="50%" stopColor="#a78bfa" stopOpacity="0.8" />
                                <stop offset="100%" stopColor="#f472b6" stopOpacity="0.8" />
                            </linearGradient>
                            <filter id="glow"><feGaussianBlur stdDeviation="4" result="coloredBlur"/><feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
                        </defs>
                        {/* Background Guide Line */}
                        <path d={pathData} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="4" strokeDasharray="10 10" strokeLinecap="round" />
                        {/* Active Progress Line */}
                        <path d={pathData} fill="none" stroke="url(#neonGradient)" strokeWidth="3" strokeLinecap="round" style={{ filter: 'url(#glow)' }} />
                    </svg>

                    {/* Nodes & Boxes Layer */}
                    {plan.days.map((day, i) => {
                        const status = i < currentDay ? 'completed' : i === currentDay ? 'active' : 'locked';
                        const pos = nodePositions[i];
                        const isLeft = i % 2 === 0; 
                        
                        return (
                            <div 
                                key={day.day} 
                                className="absolute w-full flex justify-center pointer-events-none"
                                style={{ top: pos.cy - 20 }}
                            >
                                <div className="relative flex items-center justify-center w-[360px] h-10">
                                    <div 
                                        className={`absolute w-4 h-4 rounded-full transition-all duration-500 z-20 shadow-[0_0_15px_rgba(0,0,0,0.8)]
                                            ${status === 'active' ? 'bg-cyan-400 scale-150 shadow-[0_0_20px_#2dd4bf]' : 
                                              status === 'completed' ? 'bg-green-500 scale-100' : 'bg-slate-700 border border-white/20'}`}
                                        style={{ left: pos.cx - 8 }}
                                    />
                                    {status === 'active' && <div className="absolute w-8 h-8 rounded-full border border-cyan-400/50 animate-ping z-10" style={{ left: pos.cx - 16 }} />}

                                    <div 
                                        className={`absolute pointer-events-auto transition-all duration-500 transform
                                            ${isLeft ? 'right-[55%] pr-8 text-right origin-right' : 'left-[55%] pl-8 text-left origin-left'}
                                            ${status === 'locked' ? 'opacity-50 scale-95 blur-[1px]' : 'opacity-100 scale-100'}
                                        `}
                                        style={{ width: '160px', top: '-20px' }}
                                    >
                                        <div 
                                            onClick={() => status !== 'locked' && onStartMission(day)}
                                            className={`
                                                relative p-4 rounded-2xl border backdrop-blur-md transition-all duration-300 group cursor-pointer
                                                ${status === 'active' ? 'bg-gradient-to-br from-cyan-900/80 to-violet-900/80 border-cyan-400/50 shadow-[0_0_30px_rgba(45,212,191,0.2)] hover:scale-105' : 
                                                  status === 'completed' ? 'bg-green-900/20 border-green-500/30 hover:bg-green-900/40' : 
                                                  'bg-white/5 border-white/10 hover:bg-white/10'}
                                            `}
                                        >
                                            <div className={`absolute top-1/2 w-8 h-[2px] ${isLeft ? '-right-8' : '-left-8'} ${status === 'active' ? 'bg-cyan-400' : 'bg-white/10'}`} />

                                            <div className="flex flex-col">
                                                <span className={`text-[10px] font-bold tracking-widest uppercase mb-1 ${status === 'active' ? 'text-cyan-300' : status === 'completed' ? 'text-green-400' : 'text-white/30'}`}>Day {day.day}</span>
                                                <h3 className={`text-xs font-bold leading-tight line-clamp-2 ${status === 'locked' ? 'text-white/40' : 'text-white'}`}>{day.focus_title}</h3>
                                                
                                                {status === 'active' && (
                                                    <button className="mt-3 w-full py-1.5 rounded bg-cyan-500 text-black text-[10px] font-bold uppercase tracking-wider hover:bg-cyan-400 transition-colors shadow-lg">
                                                        Start Mission
                                                    </button>
                                                )}
                                                {status === 'completed' && (
                                                    <div className="mt-2 flex items-center justify-end gap-1 text-green-400 text-[10px] font-bold">
                                                        <CheckIcon className="w-3 h-3" /> Complete
                                                    </div>
                                                )}
                                                {status === 'locked' && <div className="mt-2 text-[10px] text-white/20 flex items-center gap-1 justify-end"><LockIcon className="w-3 h-3"/> Locked</div>}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Days Remaining Floating HUD */}
            <div className="absolute bottom-6 right-6 z-50 animate-slide-in-up">
                <div className="bg-black/80 backdrop-blur-xl border border-white/10 rounded-2xl p-4 flex items-center gap-4 shadow-2xl shadow-violet-900/20">
                    <div className="relative w-12 h-12 flex items-center justify-center">
                        <svg className="w-full h-full transform -rotate-90">
                            <circle cx="24" cy="24" r="20" stroke="rgba(255,255,255,0.1)" strokeWidth="4" fill="none" />
                            <circle cx="24" cy="24" r="20" stroke="#a78bfa" strokeWidth="4" fill="none" strokeDasharray="126" strokeDashoffset={126 - (126 * progressPercent / 100)} className="transition-all duration-1000 ease-out" />
                        </svg>
                        <span className="absolute text-[10px] font-bold text-white">{progressPercent}%</span>
                    </div>
                    <div>
                        <p className="text-2xl font-bold text-white leading-none">{daysRemaining}</p>
                        <p className="text-[10px] text-white/50 uppercase tracking-widest font-semibold mt-1">Days Remaining</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

const MissionDayView = ({ dayData, onStartTest, onBack }) => (
    <div className="fixed inset-0 z-[200] bg-[#050816] flex flex-col animate-fade-in">
        <header className="p-4 border-b border-white/10 flex items-center gap-3 bg-[#050816]/90 backdrop-blur sticky top-0 z-30">
            <button onClick={onBack} className="p-2 bg-white/5 rounded-full hover:bg-white/10"><BackIcon/></button>
            <div>
                <h1 className="text-lg">Mission: Day {dayData.day}</h1>
                <p className="text-sm text-cyan-300">{dayData.focus_title}</p>
            </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar">
            <div className="max-w-3xl mx-auto markdown-content">
                <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                    {dayData.study_material}
                </ReactMarkdown>
            </div>
        </main>
        <footer className="p-4 border-t border-white/10 sticky bottom-0 z-30 bg-[#050816]/90 backdrop-blur">
            <button onClick={onStartTest} className="w-full py-3 bg-violet-600 rounded-lg font-bold hover:bg-violet-500 transition-colors">Start Validation Test</button>
        </footer>
    </div>
);

const TagBadge = ({ type }) => {
    if (!type) return null;
    const displayType = type.replace(/Predicted/gi, "AI PREDICTED").replace(/adapted/gi, "ADAPTED");
    
    let color = "bg-gray-800 text-gray-300 border-gray-600";
    if (displayType.includes("AI PREDICTED")) color = "bg-orange-900/40 text-orange-300 border-orange-500/30";
    if (displayType.includes("PYQ")) color = "bg-blue-900/40 text-blue-300 border-blue-500/30";
    
    return (
        <span className={`text-[9px] px-2 py-0.5 rounded border ${color} uppercase tracking-wider font-bold whitespace-nowrap`}>
            {displayType}
        </span>
    );
};

const MissionTestView = ({ test, answers, setAnswers, onSubmit }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const q = test[currentIndex];

    const handleAnswer = (option) => {
        const newAnswers = [...answers];
        newAnswers[currentIndex] = option;
        setAnswers(newAnswers);
    };

    return (
        <div className="fixed inset-0 z-[250] bg-black flex flex-col">
            <div className="p-4 border-b border-white/10"><div className="w-full h-1 bg-white/10 rounded-full"><div className="h-full bg-violet-500 transition-all duration-300" style={{width: `${((currentIndex+1)/test.length)*100}%`}} /></div></div>
            <main className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar">
                <div className="max-w-3xl mx-auto">
                    <div className="flex justify-between items-start mb-4">
                        <p className="text-lg font-bold text-white/80">Question {currentIndex + 1}</p>
                        <TagBadge type={q.tag} />
                    </div>
                    <p className="text-lg leading-relaxed text-white/90 mb-6">{q.question}</p>
                    <div className="grid grid-cols-1 gap-3">
                        {Object.entries(q.options).map(([k,v]) => 
                            <button key={k} onClick={() => handleAnswer(k)} className={`text-left p-4 rounded-xl border transition-all flex items-start gap-4 ${answers[currentIndex] === k ? 'border-violet-500 bg-violet-500/10' : 'border-white/10 hover:bg-white/5'}`}>
                                <div className={`w-6 h-6 rounded-md flex-shrink-0 flex items-center justify-center text-xs font-bold border-2 ${answers[currentIndex] === k ? 'bg-violet-500 border-violet-500 text-white' : 'border-white/20 text-white/50'}`}>{k}</div>
                                <span className={`text-sm ${answers[currentIndex] === k ? 'text-white' : 'text-white/80'}`}>{String(v)}</span>
                            </button>
                        )}
                    </div>
                </div>
            </main>
            <footer className="p-4 border-t border-white/10 flex justify-between items-center bg-black/50">
                <button onClick={() => setCurrentIndex(p => Math.max(0, p-1))} disabled={currentIndex===0} className="px-5 py-3 rounded-xl text-white/60 hover:text-white disabled:opacity-30 font-bold text-sm uppercase tracking-widest">Prev</button>
                <div className="text-xs text-white/40">{currentIndex + 1} / {test.length}</div>
                <button onClick={() => currentIndex < test.length-1 ? setCurrentIndex(p => p+1) : onSubmit()} className="px-5 py-3 rounded-xl font-bold text-black bg-white text-sm uppercase tracking-widest shadow-lg hover:bg-gray-200 transition-colors">
                    {currentIndex === test.length-1 ? 'Submit' : 'Next'}
                </button>
            </footer>
        </div>
    );
};

const MissionResultView = ({ result, onContinue, onRetry }) => {
    const { accuracy, passed, weakTopics } = result;
    return (
        <div className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
            <div className={`w-full max-w-sm p-8 rounded-2xl border ${passed ? 'bg-green-900/30 border-green-500/50' : 'bg-red-900/30 border-red-500/50'} text-center`}>
                <h1 className="text-2xl font-bold mb-2">{passed ? 'Mission Passed!' : 'Mission Failed'}</h1>
                <p className={`text-6xl font-thin my-4 ${passed ? 'text-green-300' : 'text-red-300'}`}>{Math.round(accuracy)}%</p>
                <p className="text-sm text-white/70 mb-6">{passed ? 'You have mastered the concepts for today.' : 'Your accuracy is below 75%. Please review the material and try again.'}</p>
                {!passed && weakTopics?.length > 0 && (
                    <div className="text-left bg-black/20 p-3 rounded-lg mb-6 border border-red-500/20">
                        <p className="text-xs font-bold text-red-300 uppercase mb-2">Areas to re-study:</p>
                        <ul className="list-disc list-inside text-xs text-white/70 space-y-1">
                            {weakTopics.map(topic => <li key={topic}>{topic}</li>)}
                        </ul>
                    </div>
                )}
                {passed ? (
                    <button onClick={onContinue} className="w-full py-3 bg-green-600 rounded-lg font-bold">Continue to Next Day</button>
                ) : (
                    <button onClick={onRetry} className="w-full py-3 bg-red-600 rounded-lg font-bold">Review & Retry</button>
                )}
            </div>
        </div>
    );
};


export default AIStudyPlanPage;
