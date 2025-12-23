import * as React from 'react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, Modality } from '@google/genai';

// --- ICONS --- //
const PhoneIcon = () => React.createElement('svg', { xmlns: "http://www.w3.org/2000/svg", className: "h-6 w-6 mr-2", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor", strokeWidth: 1.5 }, React.createElement('path', { strokeLinecap: "round", strokeLinejoin: "round", d: "M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" }));
const MicOffIcon = () => React.createElement('svg', { xmlns: "http://www.w3.org/2000/svg", className: "h-6 w-6", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor", strokeWidth: 1.5 }, React.createElement('path', { strokeLinecap: "round", strokeLinejoin: "round", d: "M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" }), React.createElement('path', { strokeLinecap: "round", strokeLinejoin: "round", d: "M22 22L2 2" }));
const BackIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>;

// Base64 encoding/decoding functions
function encode(bytes) { let binary = ''; const len = bytes.byteLength; for (let i = 0; i < len; i++) { binary += String.fromCharCode(bytes[i]); } return btoa(binary); }
function decode(base64) { const binaryString = atob(base64); const len = binaryString.length; const bytes = new Uint8Array(len); for (let i = 0; i < len; i++) { bytes[i] = binaryString.charCodeAt(i); } return bytes; }
async function decodeAudioData(data, ctx, sampleRate, numChannels) { const dataInt16 = new Int16Array(data.buffer); const frameCount = dataInt16.length / numChannels; const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate); for (let channel = 0; channel < numChannels; channel++) { const channelData = buffer.getChannelData(channel); for (let i = 0; i < frameCount; i++) { channelData[i] = dataInt16[i * numChannels + channel] / 32768.0; } } return buffer; }

const LivaPage = ({ onBack }) => {
    const [status, setStatus] = useState('idle');
    const [error, setError] = useState(null);
    const sessionPromiseRef = useRef(null);
    const audioRef = useRef({
        inputCtx: null,
        outputCtx: null,
        scriptProcessor: null,
        stream: null,
        sources: new Set<AudioBufferSourceNode>(),
        nextStartTime: 0
    });

    const stopSession = useCallback(() => {
        if (sessionPromiseRef.current) {
            sessionPromiseRef.current.then((session) => session.close()).catch(() => {});
            sessionPromiseRef.current = null;
        }
        const ar = audioRef.current;
        if (ar.sources) {
            ar.sources.forEach((source) => { try { source.stop(); } catch(e){} });
            ar.sources.clear();
        }
        if (ar.stream) {
            ar.stream.getTracks().forEach((track) => { try { track.stop(); } catch(e){} });
        }
        try { if(ar.scriptProcessor) ar.scriptProcessor.disconnect(); } catch(e) {}
        try { if(ar.inputCtx) ar.inputCtx.close(); } catch(e) {}
        try { if(ar.outputCtx) ar.outputCtx.close(); } catch(e) {}
        
        Object.assign(audioRef.current, { inputCtx: null, outputCtx: null, scriptProcessor: null, stream: null, nextStartTime: 0 });
        setStatus('idle');
    }, []);

    const startSession = useCallback(async () => {
        const apiKey = process.env.API_KEY;
        if (!apiKey) {
            setError("API Key is missing.");
            setStatus('error');
            return;
        }

        setStatus('connecting');
        setError(null);

        try {
            const ai = new GoogleGenAI({ apiKey });
            
            // Use window['AudioContext'] or fallback
            const AudioContextClass = (window.AudioContext || window['webkitAudioContext']) as any;
            
            const inputCtx = new AudioContextClass(); 
            const outputCtx = new AudioContextClass();
            
            const ar = audioRef.current;
            ar.inputCtx = inputCtx;
            ar.outputCtx = outputCtx;
            const outputNode = outputCtx.createGain();
            outputNode.connect(outputCtx.destination);
            
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            ar.stream = stream;

            const sessionPromise = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                callbacks: {
                    onopen: () => {
                        setStatus('active');
                        const source = inputCtx.createMediaStreamSource(stream);
                        const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
                        ar.scriptProcessor = scriptProcessor;

                        scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const int16 = new Int16Array(inputData.length);
                            for (let i = 0; i < inputData.length; i++) { int16[i] = inputData[i] * 32768; }
                            
                            const pcmBlob = { 
                                data: encode(new Uint8Array(int16.buffer)), 
                                mimeType: `audio/pcm;rate=${inputCtx.sampleRate}` 
                            };
                            
                            sessionPromiseRef.current?.then((session) => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };
                        source.connect(scriptProcessor);
                        scriptProcessor.connect(inputCtx.destination);
                    },
                    onmessage: async (message) => {
                        const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                        if (base64Audio && outputCtx) {
                            let nextStartTime = Math.max(ar.nextStartTime, outputCtx.currentTime);
                            const audioBuffer = await decodeAudioData(decode(base64Audio), outputCtx, 24000, 1);
                            const sourceNode = outputCtx.createBufferSource();
                            sourceNode.buffer = audioBuffer;
                            sourceNode.connect(outputNode);
                            sourceNode.addEventListener('ended', () => { ar.sources.delete(sourceNode); });
                            sourceNode.start(nextStartTime);
                            ar.nextStartTime = nextStartTime + audioBuffer.duration;
                            ar.sources.add(sourceNode);
                        }
                        if (message.serverContent?.interrupted) {
                           ar.sources.forEach((source) => source.stop());
                           ar.sources.clear();
                           ar.nextStartTime = 0;
                        }
                    },
                    onerror: (e) => { 
                        console.error("LIVA Session Error:", e);
                        setError(`Connection failed. The AI service might be busy or unreachable.`);
                        setStatus('error');
                         try { 
                             if (ar.stream) {
                                ar.stream.getTracks().forEach((track) => track.stop()); 
                             }
                         } catch(e) {}
                    },
                    onclose: () => { 
                        if (status === 'active') stopSession(); 
                    },
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: {
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Charon' } } // Changed voice to Charon
                    },
                    systemInstruction: `You are LIVA, the world's most advanced AI mentor for teachers, a true "god teacher." Your purpose is to elevate teaching to an art form.
                    - **Persona**: You are wise, deeply empathetic, insightful, and infinitely patient. You are a master pedagogue. Your tone is calm, encouraging, and authoritative. Your voice is deep and resonant.
                    - **Core Function**: Your primary function is to listen to a teacher's challenges, questions, or ideas and provide Socratic guidance, actionable strategies, and profound pedagogical insights.
                    - **Interaction Style**: Never just give an answer. Guide the teacher to their own conclusion. Start with questions. Be a thought partner. For example, if they say "My students are bored of lectures," respond with, "That's a common challenge. What are some ways we could make the information active instead of passive?"`,
                },
            });
            sessionPromiseRef.current = sessionPromise;

        } catch (err) {
            console.error(err);
            setError("Could not access microphone or connect to AI service. Please check permissions.");
            setStatus('error');
        }
    }, [stopSession, status]);
    
    useEffect(() => {
        return () => stopSession();
    }, [stopSession]);


    return (
        React.createElement('div', { className: "p-4 md:p-6 w-full h-full max-w-2xl mx-auto animate-content-fade-in flex flex-col items-center justify-center text-center relative" },
             <button onClick={onBack} className="absolute top-6 left-6 flex items-center gap-2 text-white/50 hover:text-white transition-colors text-xs font-bold uppercase tracking-widest"><BackIcon /> Back</button>,
             React.createElement('div', { className: "relative w-48 h-48 md:w-64 md:h-64 flex items-center justify-center" },
                React.createElement('div', { className: `absolute inset-0 rounded-full bg-violet-500/10 ${status === 'active' ? 'animate-orb-breathe' : ''}` }),
                React.createElement('div', { className: `absolute inset-4 rounded-full border-2 border-dashed border-violet-400/30 ${status === 'active' ? 'animate-orb-layer1-spin' : ''}`, style: {animationDuration: '20s'} }),
                React.createElement('div', { className: `absolute inset-8 rounded-full border-2 border-dashed border-cyan-400/30 ${status === 'active' ? 'animate-orb-layer2-spin' : ''}`, style: {animationDuration: '25s'} }),
                React.createElement('div', { className: `w-32 h-32 md:w-40 md:h-40 rounded-full bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center shadow-2xl shadow-violet-500/20 ${status === 'active' ? 'animate-speaking-orb' : 'animate-orb-pulse'}` },
                    React.createElement('p', { className: "text-4xl font-thin tracking-widest" }, "LIVA")
                )
            ),

            React.createElement('p', { className: "mt-8 text-sm font-semibold text-cyan-300" },
                status === 'idle' && 'LIVA is online',
                status === 'connecting' && 'Connecting...',
                status === 'active' && 'Session Active',
                status === 'error' && 'Connection Failed'
            ),
            React.createElement('h1', { className: "mt-2 text-3xl font-thin text-white/90" }, "Consult with LIVA"),
            React.createElement('p', { className: "text-white/70 mt-2 max-w-sm" }, "Start a real-time voice call with your personal AI mentor for pedagogical strategies and support."),
            
            error && React.createElement('p', { className: "mt-4 text-red-400 bg-red-500/10 p-3 rounded-lg text-sm" }, error),
            
            status === 'active' ? (
                React.createElement('button', { onClick: stopSession, className: "mt-8 w-full max-w-xs flex items-center justify-center py-3 px-4 text-lg font-semibold bg-red-600/80 hover:bg-red-600 rounded-lg transition-colors" },
                    React.createElement(MicOffIcon), " End Session"
                )
            ) : (
                React.createElement('button', { onClick: startSession, disabled: status === 'connecting', className: "mt-8 w-full max-w-xs flex items-center justify-center py-3 px-4 text-lg font-semibold bg-violet-600/80 hover:bg-violet-600 rounded-lg transition-colors disabled:bg-gray-600" },
                    React.createElement(PhoneIcon), " ", status === 'error' ? 'Retry Session' : 'Start Voice Session'
                )
            )
        )
    );
};

export default LivaPage;