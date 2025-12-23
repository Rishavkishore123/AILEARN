import React, { useMemo } from 'react';

// --- ICONS ---
const BackIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>;
const StrengthIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>;
const WeaknessIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>;
const UnexploredIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" /></svg>;
const PlanIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" /></svg>;

const ChapterDetailPage = ({ subject, chapter, syllabus, hierarchy, onGeneratePlan, onBack }) => {

    const { strengths, weaknesses, unexplored } = useMemo(() => {
        const s = [], w = [], u = [];
        const allTopics = syllabus?.[subject]?.[chapter] || [];
        const topicStats = hierarchy?.[subject]?.chapters?.[chapter]?.topics || {};
        
        allTopics.forEach(topicName => {
            const stats = topicStats[topicName];
            if (!stats || stats.totalAttempts === 0) {
                u.push(topicName);
            } else {
                const accuracy = Math.round((stats.correct / stats.totalAttempts) * 100);
                if (accuracy >= 70) {
                    s.push({ name: topicName, accuracy });
                } else {
                    w.push({ name: topicName, accuracy });
                }
            }
        });
        
        return { strengths: s, weaknesses: w, unexplored: u };
    }, [subject, chapter, syllabus, hierarchy]);

    const handleGenerate = () => {
        const weakTopicNames = weaknesses.map(t => t.name);
        if (weakTopicNames.length > 0) {
            onGeneratePlan(weakTopicNames);
        } else {
            alert("No weak topics identified! You can create a custom plan from the AI Study Plan feature.");
        }
    };

    return (
        <div className="p-4 md:p-6 w-full animate-fade-in pb-32">
            <header className="mb-6">
                <button onClick={onBack} className="flex items-center gap-2 text-white/50 hover:text-white transition-colors mb-4 text-xs font-bold uppercase tracking-widest">
                    <BackIcon /> Back to Chapters
                </button>
                <h1 className="text-2xl font-semibold text-white/90">{chapter}</h1>
                <p className="text-white/60">{subject} Analysis</p>
            </header>

            <div className="space-y-6">
                {/* Weaknesses */}
                <div className="bg-red-900/20 border border-red-500/30 rounded-2xl p-6">
                    <div className="flex items-center gap-3 mb-4">
                        <WeaknessIcon />
                        <h3 className="text-lg font-bold text-red-300">Weaknesses</h3>
                    </div>
                    {weaknesses.length > 0 ? (
                        <div className="space-y-2">
                            {weaknesses.map(topic => (
                                <div key={topic.name} className="bg-black/20 p-3 rounded-lg flex justify-between items-center text-sm">
                                    <span className="text-white/80">{topic.name}</span>
                                    <span className="font-bold text-red-400">{topic.accuracy}%</span>
                                </div>
                            ))}
                        </div>
                    ) : <p className="text-sm text-white/50 italic">No weak topics found. Great job!</p>}
                </div>
                
                {weaknesses.length > 0 && (
                     <div className="bg-gradient-to-r from-blue-500 to-purple-600 p-6 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div>
                            <h4 className="font-bold text-white text-lg">Turn Weakness into Strength</h4>
                            <p className="text-sm text-white/80 mt-1">Generate a custom AI study plan to master these specific topics.</p>
                        </div>
                        <button onClick={handleGenerate} className="w-full sm:w-auto flex-shrink-0 px-6 py-3 bg-white text-black font-bold rounded-lg flex items-center justify-center gap-2 hover:scale-105 transition-transform">
                            <PlanIcon /> Generate Improvement Plan
                        </button>
                    </div>
                )}

                {/* Strengths */}
                <div className="bg-green-900/20 border border-green-500/30 rounded-2xl p-6">
                    <div className="flex items-center gap-3 mb-4">
                        <StrengthIcon />
                        <h3 className="text-lg font-bold text-green-300">Strengths</h3>
                    </div>
                    {strengths.length > 0 ? (
                        <div className="space-y-2">
                            {strengths.map(topic => (
                                <div key={topic.name} className="bg-black/20 p-3 rounded-lg flex justify-between items-center text-sm">
                                    <span className="text-white/80">{topic.name}</span>
                                    <span className="font-bold text-green-400">{topic.accuracy}%</span>
                                </div>
                            ))}
                        </div>
                    ) : <p className="text-sm text-white/50 italic">No strengths identified yet. Keep practicing!</p>}
                </div>

                {/* Unexplored */}
                <div className="bg-gray-800/20 border border-gray-500/30 rounded-2xl p-6">
                    <div className="flex items-center gap-3 mb-4">
                        <UnexploredIcon />
                        <h3 className="text-lg font-bold text-gray-300">Unexplored</h3>
                    </div>
                     {unexplored.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                            {unexplored.map(topic => (
                                <span key={topic} className="bg-black/20 p-2 rounded-lg text-xs text-white/60">{topic}</span>
                            ))}
                        </div>
                    ) : <p className="text-sm text-white/50 italic">You've attempted questions from all topics in this chapter!</p>}
                </div>
            </div>
        </div>
    );
};

export default ChapterDetailPage;