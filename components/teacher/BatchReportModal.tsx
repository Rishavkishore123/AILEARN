import * as React from 'react';
import { useState, useEffect } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { extractJson } from '../../utils/json';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, where, getDocs } from '../firebaseConfig';

const Loader = () => <div className="flex justify-center items-center h-full"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div></div>;

const StrengthIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-green-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>;
const WeaknessIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-yellow-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M8.257 3.099c.636-1.21 2.27-1.21 2.906 0l4.257 8.122c.636 1.21-.24 2.779-1.453 2.779H5.453c-1.213 0-2.09-1.568-1.453-2.779l4.257-8.122zM10 14a1 1 0 11-2 0 1 1 0 012 0zm-1-7a1 1 0 00-1 1v2a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>;
const AtRiskIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-red-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>;
const SuggestionIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-cyan-400" viewBox="0 0 20 20" fill="currentColor"><path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.757a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM5.05 14.95a1 1 0 001.414 1.414l.707-.707a1 1 0 00-1.414-1.414l-.707.707zM4 10a1 1 0 01-1 1H2a1 1 0 110-2h1a1 1 0 011 1zM10 18a1 1 0 011-1v1a1 1 0 11-2 0v-1a1 1 0 011 1zM3.939 4.343a1 1 0 001.414 1.414l.707-.707a1 1 0 00-1.414-1.414l-.707.707zM10 6a4 4 0 100 8 4 4 0 000-8z" /></svg>;

const BatchReportModal = ({ batch, onClose }) => {
    const { db } = useAuth();
    const [report, setReport] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [noData, setNoData] = useState(false);

    useEffect(() => {
        const generateReport = async () => {
            if (!db || !batch) return;
            setIsLoading(true);
            setNoData(false);

            try {
                // 1. Fetch REAL results for this batch
                const q = query(
                    collection(db, "examResults"),
                    where("batchId", "==", batch.id)
                );
                const querySnapshot = await getDocs(q);
                
                if (querySnapshot.empty) {
                    setNoData(true);
                    setIsLoading(false);
                    return;
                }

                const results = querySnapshot.docs.map(doc => doc.data());

                // 2. Process Data for AI
                const totalTests = results.length;
                let totalAccuracySum = 0;
                
                const topicStats = {}; // { topic: { correct: 0, total: 0 } }
                const studentStats = {}; // { studentName: { scoreSum: 0, count: 0 } }

                results.forEach(r => {
                    totalAccuracySum += (r.accuracy || 0);
                    
                    // Student Stats
                    if (!studentStats[r.studentName]) {
                        studentStats[r.studentName] = { scoreSum: 0, count: 0 };
                    }
                    studentStats[r.studentName].scoreSum += (r.accuracy || 0);
                    studentStats[r.studentName].count += 1;

                    // Topic Stats
                    if (r.questions && r.userAnswers) {
                        r.questions.forEach((q, idx) => {
                            const topic = q.topic || 'General';
                            if (!topicStats[topic]) topicStats[topic] = { correct: 0, total: 0 };
                            
                            topicStats[topic].total += 1;
                            if (r.userAnswers[idx] === q.answer) {
                                topicStats[topic].correct += 1;
                            }
                        });
                    }
                });

                const avgBatchAccuracy = Math.round(totalAccuracySum / totalTests);

                // Prepare Topics String
                const weakTopics = [];
                const strongTopics = [];
                
                Object.entries(topicStats).forEach(([topic, stats]: [string, any]) => {
                    const acc = Math.round((stats.correct / stats.total) * 100);
                    if (acc < 60) weakTopics.push(`${topic} (${acc}%)`);
                    if (acc >= 80) strongTopics.push(`${topic} (${acc}%)`);
                });

                // Prepare Students At Risk String
                const atRiskStudents = [];
                Object.entries(studentStats).forEach(([name, stats]: [string, any]) => {
                    const avg = Math.round(stats.scoreSum / stats.count);
                    if (avg < 50) atRiskStudents.push(`${name} (Avg: ${avg}%)`);
                });

                // 3. Generate Prompt with REAL DATA
                const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
                const prompt = `
                    Analyze the REAL performance data for the batch: "${batch.course} - ${batch.className}".
                    
                    **DATA SUMMARY:**
                    - Total Tests Taken: ${totalTests}
                    - Average Batch Accuracy: ${avgBatchAccuracy}%
                    - Strong Topics (High Accuracy): ${strongTopics.join(', ') || "None yet."}
                    - Weak Topics (Needs Improvement): ${weakTopics.join(', ') || "None detected."}
                    - Students At Risk (<50% Avg): ${atRiskStudents.join(', ') || "None. All students perform adequately."}

                    Based strictly on this data, generate a teacher's report.
                    1.  "overallSummary": A professional insight summarizing the batch's current academic standing.
                    2.  "classStrengths": An array of strings listing the strong topics.
                    3.  "classWeaknesses": An array of strings listing the weak topics.
                    4.  "studentsAtRisk": An array of strings describing at-risk students.
                    5.  "reteachingSuggestions": An array of objects ({ "topic": string, "suggestion": string }) providing specific teaching strategies for the WEAK topics identified.

                    CRITICAL INSTRUCTION: Your response MUST be a single, valid JSON object and nothing else. Do not wrap it in markdown. Do not add any conversational text before or after the JSON.
                `;

                const responseSchema = { type: Type.OBJECT, properties: { overallSummary: { type: Type.STRING }, classStrengths: { type: Type.ARRAY, items: { type: Type.STRING } }, classWeaknesses: { type: Type.ARRAY, items: { type: Type.STRING } }, studentsAtRisk: { type: Type.ARRAY, items: { type: Type.STRING } }, reteachingSuggestions: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { topic: { type: Type.STRING }, suggestion: { type: Type.STRING } } } } } };

                const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt, config: { responseMimeType: 'application/json', responseSchema } });
                const data = extractJson(response.text);
                
                if (data) {
                    setReport(data);
                } else {
                    throw new Error("Failed to parse AI response.");
                }

            } catch (error) {
                console.error("Failed to generate batch report:", error);
                setReport({ error: "Could not generate report. Please check connection." });
            } finally {
                setIsLoading(false);
            }
        };

        generateReport();
    }, [batch, db]);

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in p-4">
            <div className="bg-[#0d1025] border border-white/10 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col animate-zoom-in-expand">
                <header className="flex-shrink-0 flex justify-between items-center p-4 border-b border-white/10">
                    <div>
                        <h2 className="text-xl font-bold text-white/90">Batch Performance Report</h2>
                        <p className="text-sm text-white/60">{batch.course} - {batch.className}</p>
                    </div>
                </header>
                <main className="flex-1 p-6 overflow-y-auto custom-scrollbar">
                    {isLoading && <Loader />}
                    
                    {noData && !isLoading && (
                        <div className="text-center py-10 text-white/50">
                            <p className="text-lg">No Data Available</p>
                            <p className="text-sm mt-2">Students in this batch haven't taken any tests yet.</p>
                        </div>
                    )}

                    {report && !isLoading && !noData && (
                        <div className="space-y-6">
                            {report.error && <p className="text-red-400">{report.error}</p>}
                            
                            {report.overallSummary && (
                                <div>
                                    <h3 className="font-semibold text-lg text-white/80 mb-2">Executive Summary</h3>
                                    <p className="text-white/70 text-sm leading-relaxed bg-black/20 p-3 rounded-lg border-l-4 border-violet-500">{report.overallSummary}</p>
                                </div>
                            )}
                            
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="bg-green-500/10 p-4 rounded-lg border border-green-500/20">
                                    <h4 className="font-semibold text-green-400 mb-2 flex items-center"><StrengthIcon/> Top Performing Areas</h4>
                                    {report.classStrengths?.length > 0 ? (
                                        <ul className="space-y-1 list-disc list-inside text-sm text-white/90">{report.classStrengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
                                    ) : <p className="text-xs text-white/50">No significant strengths detected yet.</p>}
                                </div>
                                <div className="bg-yellow-500/10 p-4 rounded-lg border border-yellow-500/20">
                                    <h4 className="font-semibold text-yellow-400 mb-2 flex items-center"><WeaknessIcon/> Critical Gaps</h4>
                                    {report.classWeaknesses?.length > 0 ? (
                                        <ul className="space-y-1 list-disc list-inside text-sm text-white/90">{report.classWeaknesses.map((w, i) => <li key={i}>{w}</li>)}</ul>
                                    ) : <p className="text-xs text-white/50">No critical weaknesses detected.</p>}
                                </div>
                            </div>

                            {report.studentsAtRisk?.length > 0 && (
                                <div className="bg-red-500/10 p-4 rounded-lg border border-red-500/20">
                                    <h4 className="font-semibold text-red-400 mb-2 flex items-center"><AtRiskIcon/> Intervention Required</h4>
                                    <ul className="space-y-2 text-sm text-white/90">{report.studentsAtRisk.map((s, i) => <li key={i}>{s}</li>)}</ul>
                                </div>
                            )}

                            {report.reteachingSuggestions?.length > 0 && (
                                <div className="bg-cyan-500/10 p-4 rounded-lg border border-cyan-500/20">
                                    <h4 className="font-semibold text-cyan-400 mb-2 flex items-center"><SuggestionIcon/> AI Reteaching Strategy</h4>
                                    <ul className="space-y-3 text-sm text-white/90">
                                        {report.reteachingSuggestions.map((s, i) => (
                                            <li key={i}>
                                                <strong className="text-cyan-300 block mb-1">{s.topic}</strong> 
                                                <span className="text-white/70">{s.suggestion}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    )}
                </main>
                 <footer className="p-4 border-t border-white/10 flex-shrink-0 flex justify-end">
                    <button onClick={onClose} className="px-6 py-2 text-sm font-semibold bg-white text-black rounded-lg hover:bg-gray-200 transition-colors">Close Report</button>
                </footer>
            </div>
        </div>
    );
};

export default BatchReportModal;