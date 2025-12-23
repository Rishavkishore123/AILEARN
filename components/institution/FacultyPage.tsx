
import * as React from 'react';
import { mockTeachers } from '../mockData';

const FacultyPage = () => {
    return (
        <div className="p-4 md:p-6 w-full max-w-4xl mx-auto animate-content-fade-in">
            <header className="mb-8">
                <h1 className="text-3xl md:text-4xl font-thin text-white/90">Manage Faculty</h1>
                <p className="text-white/60 mt-1">Oversee teacher performance and provide support.</p>
            </header>

            <div className="space-y-4">
                {mockTeachers.map(teacher => (
                    <div key={teacher.id} className="bg-[#0d1025]/80 border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row justify-between sm:items-center">
                        <div>
                            <h3 className="text-lg font-bold text-white/90">{teacher.name}</h3>
                            {/* FIX: Use teacher.subjects which is an array, and join it to display as a string. */}
                            <p className="text-sm text-white/70">{teacher.subjects.join(', ')}</p>
                        </div>
                        <div className="flex items-center gap-6 mt-3 sm:mt-0">
                            <div className="text-center">
                                <p className="text-2xl font-bold text-teal-300">{teacher.rating}%</p>
                                <p className="text-xs text-white/60">Rating</p>
                            </div>
                             <div className="text-center">
                                <p className="text-2xl font-bold text-green-400">+{teacher.scoreLift}%</p>
                                <p className="text-xs text-white/60">Score Lift</p>
                            </div>
                            <button className="text-sm px-4 py-2 bg-white/10 rounded-md hover:bg-white/20 transition-colors">View Report</button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default FacultyPage;