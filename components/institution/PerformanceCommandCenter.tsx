
import React, { useState } from 'react';
import BuildingAnalyticsPage from './BuildingAnalyticsPage';

const MapIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}><path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l5.447 2.724A1 1 0 0021 16.382V5.618a1 1 0 00-1.447-.894L15 7m-6 13V7" /></svg>;

const locations = [
    { name: 'Maharashtra', buildings: 3, students: 35, performance: 66.8 },
    { name: 'Delhi', buildings: 2, students: 15, performance: 66.7 },
    { name: 'Karnataka', buildings: 2, students: 19, performance: 60.5 },
    { name: 'Tamil Nadu', buildings: 2, students: 17, performance: 71.6 },
];

const PerformanceCommandCenter = () => {
    const [selectedLocation, setSelectedLocation] = useState(null);

    if (selectedLocation) {
        return <BuildingAnalyticsPage location={selectedLocation} onBack={() => setSelectedLocation(null)} />;
    }

    return (
        <div className="p-4 md:p-6 w-full max-w-4xl mx-auto animate-content-fade-in">
            <header className="mb-8 text-center">
                <h1 className="text-3xl md:text-4xl font-thin text-white/90">Performance Command Center</h1>
                <p className="text-white/60 mt-1">Select a state to view its building analytics.</p>
            </header>
            <div className="space-y-4">
                {locations.map(loc => (
                    <div key={loc.name} className="bg-[#0d1025]/80 border border-white/10 rounded-2xl p-4 flex justify-between items-center">
                        <div>
                            <h3 className="text-lg font-bold text-white/90">{loc.name}</h3>
                            <div className="flex items-center gap-4 text-xs text-white/60 mt-1">
                                <span>{loc.buildings} Buildings</span>
                                <span>{loc.students} Students</span>
                            </div>
                             <div className="mt-2 flex items-center gap-2">
                                <p className="text-sm font-semibold">Overall Performance: <span className="text-teal-300">{loc.performance}%</span></p>
                                <div className="w-24 h-2 bg-black/30 rounded-full"><div className="h-2 bg-yellow-400 rounded-full" style={{width: `${loc.performance}%`}}></div></div>
                            </div>
                        </div>
                        <button onClick={() => setSelectedLocation(loc)} className="p-3 bg-cyan-500/10 rounded-lg hover:bg-cyan-500/20">
                            <MapIcon />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default PerformanceCommandCenter;