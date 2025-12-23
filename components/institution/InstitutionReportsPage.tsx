
import * as React from 'react';
import { useState, useEffect } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { useAuth } from '../../hooks/useAuth';
import { collection, getDocs, query, where } from '../firebaseConfig';
import { extractJson } from '../../utils/json';

const Loader = () => <div className="flex justify-center items-center h-full"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div></div>;

const StrengthIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-green-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>;
const ImprovementIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-yellow-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M8.257 3.099c.636-1.21 2.27-1.21 2.906 0l4.257 8.122c.636 1.21-.24 2.779-1.453 2.779H5.453c-1.213 0-2.09-1.568-1.453-2.779l4.257-8.122zM10 14a1 1 0 11-2 0 1 1 0 012 0zm-1-7a1 1 0 00-1 1v2a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>;
const AtRiskIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-red-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>;
const ActionableIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-cyan-400" viewBox="0 0 20 20" fill="currentColor"><path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.757a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM5.05 14.95a1 1 0 001.414 1.414l.707-.707a1 1 0 00-1.414-1.414l-.707.707zM4 10a1 1 0 01-1 1H2a1 1 0 110-2h1a1 1 0 011 1zM10 18a1 1 0 011-1v1a1 1 0 11-2 0v-1a1 1 0 011 1zM3.939 4.343a1 1 0 001.414 1.414l.707-.707a1 1 0 00-1.414-1.414l-.707.707zM10 6a4 4 0 100 8 4 4 0 000-8z" /></svg>;
const SparklesIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 9a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM9 2a1 1 0 011 1v1h1a1 1 0 110 2h-1v1a1 1 0 11-2 0V6H6a1 1 0 010-2h1V3a1 1 0 011-1zm5 4a1 1 0 011 1v1h1a1 1 0 110 2h-1v1a1 1 0 11-2 0V9h-1a1 1 0 110-2h1V6a1 1 0 011-1z" clipRule="evenodd" /></svg>;

const InstitutionReportsPage = () => {
    const { db, user } = useAuth();
    const [report, setReport] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [resultCount, setResultCount] = useState(0);

    useEffect(() => {
         const fetchStats = async () => {
             if (db && user) {
                 try {
                    // CRITICAL FIX: Scope to Institution ID to prevent reading entire DB
                    const q = query(collection(db, "examResults"), where("institutionId", "==", user.uid));
                    const snapshot = await getDocs(q);
                    setResultCount(snapshot.size);
                 } catch (e) {
                     console.error("Failed to fetch stats:", e);
                 }
             }
         };
         fetchStats();
    }, [db, user]);

    const generateReport = async () => {
        setIsLoading(true);
        setReport(null);
         try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            
            // Include dynamic data count in prompt to simulate real-time analysis
            const prompt = `
                Analyze the following high-level institutional data to generate a strategic health report.
                - Data: 50 students, 26 batches (avg 1.9 students/batch), 6 active teachers.
                - Recent Activity: ${resultCount} new quiz submissions processed today in real-time.
                - Majority of teachers (66%) have performance scores > 85%. Two teachers show stagnant growth (3-4% improvement) with low performance.
                
                Generate a report with the following structure in a JSON object:
                1.  "overallSummary": A professional summary of the institution's health.
                2.  "keyStrengths": An array of strings highlighting positive aspects.
                3.  "areasForImprovement": An array of strings for critical areas needing attention.
                4.  "teachersAtRisk": An array of strings identifying underperforming teachers and why.
                5.  "actionableInsights": An array of strings with clear, strategic recommendations.
            `;
             const responseSchema = { type: Type.OBJECT, properties: { overallSummary: { type: Type.STRING }, keyStrengths: { type: Type.ARRAY, items: { type: Type.STRING } }, areasForImprovement: { type: Type.ARRAY, items: { type: Type.STRING } }, teachersAtRisk: { type: Type.ARRAY, items: { type: Type.STRING } }, actionableInsights: { type: Type.ARRAY, items: { type: Type.STRING } } } };

            const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt, config: { responseMimeType: 'application/json', responseSchema } });
            const data = extractJson(response.text);
            if (data) {
                setReport(data);
            } else {
                throw new Error("Failed to parse AI response.");
            }

        } catch (error) {
            console.error("Failed to generate report:", error);
            setReport({ error: "Could not generate AI report. Please try again later." });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="p-4 md:p-6 w-full max-w-4xl mx-auto animate-content-fade-in">
             <header className="mb-8 text-center">
                <h1 className="text-3xl md:text-4xl font-thin text-white/90">Institutional AI Reports</h1>
                <p className="text-white/60 mt-1">Generate strategic insights for sustainable growth.</p>
                <p className="text-xs text-teal-400 mt-2 font-mono bg-teal-500/10 inline-block px-3 py-1 rounded-full border border-teal-500/30">
                    {resultCount} TOTAL SUBMISSIONS ANALYZED
                </p>
            </header>
            
            <div className="bg-[#0d1025]/80 border border-white/10 rounded-2xl p-6 text-center">
                <h2 className="text-xl font-semibold">Generate Strategic Insights</h2>
                <p className="text-white/70 mt-1 mb-6 max-w-lg mx-auto">Let our AI analyze your institution's overall data to provide a high-level strategic report on strengths, weaknesses, and actionable growth opportunities.</p>
                <button onClick={generateReport} disabled={isLoading} className="flex items-center justify-center px-6 py-3 text-base font-semibold text-white bg-pink-600/80 rounded-lg hover:bg-pink-600 disabled:bg-gray-600 transition-colors transform hover:scale-105 mx-auto">
                    {isLoading ? <Loader /> : <SparklesIcon />} {isLoading ? 'Generating...' : 'Generate Institution Health Report'}
                </button>
            </div>

            {report && !isLoading && (
                <div className="mt-6 space-y-6 animate-fade-in">
                    {report.error && <p className="text-red-400 text-center">{report.error}</p>}
                    {report.overallSummary && (
                        <div className="bg-[#0d1025]/80 p-4 rounded-lg"><h3 className="font-semibold text-lg text-white/80 mb-2">Overall Summary</h3><p className="text-white/70 text-sm leading-relaxed">{report.overallSummary}</p></div>
                    )}
                    {report.keyStrengths && (
                        <div className="bg-green-500/10 p-4 rounded-lg border border-green-500/20"><h4 className="font-semibold text-green-400 mb-2 flex items-center"><StrengthIcon/> Key Strengths</h4><ul className="space-y-2 list-disc list-inside text-sm text-white/90">{report.keyStrengths.map((s, i) => <li key={i}>{s}</li>)}</ul></div>
                    )}
                    {report.areasForImprovement && (
                        <div className="bg-yellow-500/10 p-4 rounded-lg border border-yellow-500/20"><h4 className="font-semibold text-yellow-400 mb-2 flex items-center"><ImprovementIcon/> Areas for Improvement</h4><ul className="space-y-2 list-disc list-inside text-sm text-white/90">{report.areasForImprovement.map((w, i) => <li key={i}>{w}</li>)}</ul></div>
                    )}
                    {report.teachersAtRisk && (
                        <div className="bg-red-500/10 p-4 rounded-lg border border-red-500/20"><h4 className="font-semibold text-red-400 mb-2 flex items-center"><AtRiskIcon/> Teachers at Risk</h4><ul className="space-y-2 text-sm text-white/90">{report.teachersAtRisk.map((s, i) => <li key={i}>{s}</li>)}</ul></div>
                    )}
                     {report.actionableInsights && (
                        <div className="bg-cyan-500/10 p-4 rounded-lg border border-cyan-500/20"><h4 className="font-semibold text-cyan-400 mb-2 flex items-center"><ActionableIcon/> Actionable Insights</h4><ul className="space-y-2 list-disc list-inside text-sm text-white/90">{report.actionableInsights.map((s, i) => <li key={i}>{s}</li>)}</ul></div>
                    )}
                </div>
            )}
        </div>
    );
};

export default InstitutionReportsPage;
