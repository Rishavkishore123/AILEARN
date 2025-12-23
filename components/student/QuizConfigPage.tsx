
import * as React from 'react';
import { useState, useEffect, useMemo } from 'react';
import { SYLLABUS_DB } from '../data/syllabusData';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, where, getDocs, addDoc, serverTimestamp } from '../firebaseConfig';

// --- ICONS ---
const BackIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>;
const TargetIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>;
const GlobeIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
const CheckIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>;
const ChevronDownIcon = ({ className }) => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className || "w-5 h-5"}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>;


// --- COMPONENT: TARGETED PRACTICE SETUP (MULTI-SELECT with FLOWCHART) ---
const TargetedSetup = ({ userProfile, onStart, onBack }) => {
    const examType = userProfile.exam?.includes('JEE') ? 'JEE' : userProfile.exam === 'Foundation' ? 'Foundation' : 'NEET';
    const syllabus = SYLLABUS_DB[examType] || SYLLABUS_DB['NEET'];
    const subjects = Object.keys(syllabus);

    const [subject, setSubject] = useState(subjects[0]);
    // State to track expanded chapters
    const [expandedChapters, setExpandedChapters] = useState({});
    // State to track selected topics (Granular Selection)
    const [selectedTopics, setSelectedTopics] = useState([]);
    
    const subjectChapters = useMemo(() => subject ? syllabus[subject] || {} : {}, [subject, syllabus]);

    useEffect(() => {
        // Reset selections when subject changes
        setExpandedChapters({});
        setSelectedTopics([]);
    }, [subject]);

    const toggleChapterExpand = (chapterName) => {
        setExpandedChapters(prev => ({
            ...prev,
            [chapterName]: !prev[chapterName]
        }));
    };

    const toggleTopic = (topicName) => {
        setSelectedTopics(prev => {
            if (prev.includes(topicName)) {
                return prev.filter(t => t !== topicName);
            } else {
                return [...prev, topicName];
            }
        });
    };

    const toggleWholeChapter = (chapterName) => {
        const topicsInChapter = subjectChapters[chapterName] || [];
        // Fix: Explicitly cast topicsInChapter to string[] for TypeScript/Context safety
        const castTopics = topicsInChapter as string[];
        const allSelected = castTopics.every(t => selectedTopics.includes(t));

        if (allSelected) {
            // Deselect all
            setSelectedTopics(prev => prev.filter(t => !castTopics.includes(t)));
        } else {
            // Select all
            setSelectedTopics(prev => [...new Set([...prev, ...castTopics])]);
        }
    };

    const handleStart = () => {
        if (selectedTopics.length === 0) return;
        
        // Find chapters based on selected topics
        const derivedChapters = new Set();
        Object.entries(subjectChapters).forEach(([chap, topics]) => {
            if ((topics as string[]).some(t => selectedTopics.includes(t))) {
                derivedChapters.add(chap);
            }
        });

        onStart({
            testType: 'Targeted Practice',
            exam: examType,
            subject: subject,
            chapters: Array.from(derivedChapters),
            topics: selectedTopics,
            mode: 'targeted',
            numQuestions: selectedTopics.length * 2 > 30 ? 30 : selectedTopics.length * 2 // Dynamic question count
        });
    };

    return (
        <div className="flex flex-col h-full bg-[#050505] animate-slide-in-up w-full">
            <div className="p-4 border-b border-white/10 bg-[#050505]/90 backdrop-blur sticky top-0 z-30">
                <div className="flex items-center gap-3 mb-4">
                    <button onClick={onBack} className="p-2 bg-white/5 rounded-full hover:bg-white/10 text-white/70"><BackIcon /></button>
                    <div>
                        <h1 className="text-lg font-light text-white">Targeted <span className="font-medium text-violet-400">Practice</span></h1>
                        <p className="text-white/40 text-xs">Select topics to build your custom module.</p>
                    </div>
                </div>
                
                <div className="flex gap-2 overflow-x-auto custom-scrollbar pb-1">
                    {subjects.map(s => (
                        <button key={s} onClick={() => setSubject(s)} className={`px-4 py-2 whitespace-nowrap rounded-lg text-xs font-bold uppercase tracking-wider transition-all border ${subject === s ? 'bg-white text-black border-white' : 'bg-white/5 border-white/10 text-white/50 hover:bg-white/10'}`}>
                            {s}
                        </button>
                    ))}
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar pb-32">
                <div className="max-w-xl mx-auto space-y-3">
                    <div className="flex justify-between items-end">
                        <h3 className="text-xs font-bold text-white/40 uppercase tracking-widest pl-1">Syllabus Tree</h3>
                        <span className="text-[10px] text-violet-400">{selectedTopics.length} Topics Selected</span>
                    </div>
                    
                    <div className="grid grid-cols-1 gap-3">
                        {Object.keys(subjectChapters).map(chapter => {
                            const topics = subjectChapters[chapter] || [];
                            const isExpanded = expandedChapters[chapter];
                            const selectedCount = topics.filter(t => selectedTopics.includes(t)).length;
                            const isFullySelected = selectedCount === topics.length && topics.length > 0;
                            const isPartiallySelected = selectedCount > 0 && selectedCount < topics.length;

                            return (
                                <div key={chapter} className={`rounded-xl overflow-hidden transition-all duration-300 border ${isExpanded ? 'bg-white/[0.03] border-white/10' : 'bg-[#0f111a] border-white/5'}`}>
                                    
                                    {/* CHAPTER HEADER */}
                                    <div className="flex items-center p-3 cursor-pointer hover:bg-white/5" onClick={() => toggleChapterExpand(chapter)}>
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); toggleWholeChapter(chapter); }}
                                            className={`w-5 h-5 rounded border flex items-center justify-center mr-3 transition-colors ${isFullySelected ? 'bg-violet-500 border-violet-500' : isPartiallySelected ? 'bg-violet-500/50 border-violet-500' : 'border-white/20'}`}
                                        >
                                            {isFullySelected && <CheckIcon />}
                                            {isPartiallySelected && <div className="w-2 h-2 bg-white rounded-full" />}
                                        </button>
                                        
                                        <span className={`text-sm font-medium flex-1 ${isFullySelected || isPartiallySelected ? 'text-white' : 'text-white/70'}`}>{chapter}</span>
                                        
                                        <ChevronDownIcon className={`text-white/30 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
                                    </div>

                                    {/* EXPANDED TOPICS (FLOWCHART STYLE) */}
                                    {isExpanded && (
                                        <div className="pl-6 pr-3 pb-3 pt-1 animate-fade-in relative">
                                            {/* Vertical connector line */}
                                            <div className="absolute left-[22px] top-0 bottom-4 w-px bg-white/10" />
                                            
                                            <div className="space-y-2 mt-1">
                                                {topics.map((topic, idx) => {
                                                    const isTopicSelected = selectedTopics.includes(topic);
                                                    return (
                                                        <div key={topic} className="relative flex items-center pl-6">
                                                            {/* Horizontal connector line */}
                                                            <div className="absolute left-[-2px] top-1/2 w-4 h-px bg-white/10" />
                                                            
                                                            <button 
                                                                onClick={() => toggleTopic(topic)}
                                                                className={`w-full flex items-center text-left p-2 rounded-lg text-xs transition-colors border ${isTopicSelected ? 'bg-violet-500/10 border-violet-500/30 text-violet-200' : 'bg-transparent border-transparent text-white/50 hover:bg-white/5'}`}
                                                            >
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
                            );
                        })}
                    </div>
                </div>
            </div>

            <div className="p-4 border-t border-white/10 bg-[#050505] sticky bottom-0 z-30">
                <button 
                    onClick={handleStart} 
                    disabled={selectedTopics.length === 0} 
                    className="w-full py-4 bg-gradient-to-r from-violet-600 to-fuchsia-600 rounded-xl font-bold text-white text-sm uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                >
                    {selectedTopics.length > 0 ? `Generate Quiz (${selectedTopics.length} Topics)` : 'Select Topics to Start'}
                </button>
            </div>
        </div>
    );
};


// --- COMPONENT: MAIN HUB ---
export default function QuizConfigPage({ userProfile, onBack, onStartQuiz }) {
    const [view, setView] = useState('hub');

    // Dynamic configuration based on exam type
    const examLabel = userProfile.exam || 'NEET';
    let questionCount = 100;
    let description = "Comprehensive Simulation.";

    if (examLabel.includes('NEET')) {
        questionCount = 180;
        description = "180 Questions (45 Phy, 45 Chem, 90 Bio). Real Pattern.";
    } else if (examLabel.includes('JEE')) {
        questionCount = 75;
        description = "75 Questions (25 Phy, 25 Chem, 25 Math). Includes Integers.";
    } else if (examLabel.includes('Foundation')) {
        questionCount = 60;
        description = "60 Questions (30 Science, 30 Math). Full Syllabus.";
    }

    const handleFullMock = () => {
        onStartQuiz({ 
            testType: 'Full Mock Test', 
            exam: examLabel, 
            subject: 'Full Syllabus Mock', 
            mode: 'full_mock',
            numQuestions: questionCount
        });
    };

    if (view === 'hub') {
        return (
            <div className="w-full h-full flex flex-col bg-[#050505] text-white p-4 md:p-6 animate-fade-in relative overflow-hidden">
                <div className="absolute top-[-10%] right-[-20%] w-[400px] h-[400px] bg-violet-900/20 rounded-full blur-[100px] pointer-events-none" />
                
                <header className="mb-8 relative z-10">
                    <button onClick={onBack} className="flex items-center gap-2 text-white/50 hover:text-white transition-colors mb-4 text-xs font-bold uppercase tracking-widest">← Dashboard</button>
                    <h1 className="text-3xl md:text-4xl font-thin tracking-tight">
                        Create a <span className="font-normal text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-violet-400">Quiz</span>
                    </h1>
                </header>

                <div className="max-w-lg mx-auto w-full grid grid-cols-1 gap-4 relative z-10 pb-20">
                    
                    <button onClick={() => setView('targeted')} className="group relative p-1 rounded-3xl transition-transform hover:scale-[1.02] active:scale-[0.98] text-left">
                        <div className="absolute inset-0 bg-gradient-to-r from-violet-600 to-indigo-600 rounded-3xl opacity-20 group-hover:opacity-40 transition-opacity blur-md" />
                        <div className="relative bg-[#0a0c14] border border-white/10 rounded-[1.4rem] p-6 flex flex-row items-center gap-5 overflow-hidden">
                             <div className="w-14 h-14 rounded-2xl bg-violet-500/10 flex items-center justify-center text-violet-300 shrink-0 border border-violet-500/20"><TargetIcon /></div>
                            <div>
                                <h3 className="text-lg font-bold text-white mb-1">Targeted Practice</h3>
                                <p className="text-white/50 text-xs">Select specific chapters and topics.</p>
                            </div>
                        </div>
                    </button>

                    <button 
                        onClick={handleFullMock} 
                        className="group relative p-1 rounded-3xl transition-transform hover:scale-[1.02] active:scale-[0.98] text-left"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-teal-600 to-emerald-600 rounded-3xl opacity-20 group-hover:opacity-40 transition-opacity blur-md" />
                        <div className="relative bg-[#0a0c14] border border-white/10 rounded-[1.4rem] p-6 flex flex-row items-center gap-5 overflow-hidden">
                            <div className="w-14 h-14 rounded-2xl bg-teal-500/10 flex items-center justify-center text-teal-300 shrink-0 border border-teal-500/20"><GlobeIcon /></div>
                            <div>
                                <h3 className="text-lg font-bold text-white mb-1">Full Mock Test</h3>
                                <p className="text-white/50 text-xs">{description}</p>
                            </div>
                        </div>
                    </button>
                </div>
            </div>
        );
    }

    if (view === 'targeted') return <TargetedSetup userProfile={userProfile} onBack={() => setView('hub')} onStart={onStartQuiz} />;
    
    return null;
}
