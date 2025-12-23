import React from 'react';

const SyllabusMastery = ({ hierarchy, syllabus, onSubjectClick }) => {
    
    const getSubjectStats = (subject) => {
        const subjectData = hierarchy?.[subject];
        if (!subjectData || !subjectData.totalAttempts) {
            return { proficiency: 0, status: 'Unexplored' };
        }
        const proficiency = Math.round((subjectData.correct / subjectData.totalAttempts) * 100);
        const status = proficiency >= 70 ? 'Good' : proficiency >= 50 ? 'Improving' : 'Weak';
        return { proficiency, status };
    };

    if (!syllabus || Object.keys(syllabus).length === 0) return null;

    const statusColorMap = {
        'Good': { bg: 'bg-teal-900/40', border: 'border-teal-500/30', text: 'text-teal-300' },
        'Improving': { bg: 'bg-yellow-900/40', border: 'border-yellow-500/30', text: 'text-yellow-300' },
        'Weak': { bg: 'bg-red-900/40', border: 'border-red-500/30', text: 'text-red-300' },
        'Unexplored': { bg: 'bg-gray-800/40', border: 'border-gray-500/30', text: 'text-gray-400' }
    };

    const subjectIconMap = {
        'Physics': '🔬',
        'Chemistry': '🧪',
        'Biology': '🧬',
        'Mathematics': '🧮',
        'Science': '🔬',
        'Social Science': '🌍'
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Object.keys(syllabus).map(subject => {
                const stats = getSubjectStats(subject);
                const colors = statusColorMap[stats.status] || statusColorMap['Unexplored'];
                const icon = subjectIconMap[subject] || '📚';
                
                return (
                    <button 
                        key={subject}
                        onClick={() => onSubjectClick(subject)}
                        className={`group relative p-6 rounded-2xl border transition-all duration-300 hover:scale-105 text-left ${colors.bg} ${colors.border} hover:border-violet-400/50`}
                    >
                        <div className="flex justify-between items-start">
                            <h4 className={`text-lg font-bold ${colors.text}`}>{subject}</h4>
                            <span className="text-2xl opacity-50 group-hover:opacity-100 transition-opacity">{icon}</span>
                        </div>
                        <div className="mt-8">
                            <div className="flex justify-between items-end">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-widest text-white/40">{stats.status}</p>
                                    <p className="text-white/80 font-semibold text-xl">{stats.proficiency}% Mastery</p>
                                </div>
                            </div>
                             <div className="w-full bg-black/30 rounded-full h-1.5 mt-2">
                                <div 
                                    className={`h-1.5 rounded-full transition-all duration-500 ${stats.proficiency >= 70 ? 'bg-teal-400' : stats.proficiency >= 50 ? 'bg-yellow-400' : 'bg-red-400'}`} 
                                    style={{ width: `${stats.proficiency}%`}}
                                ></div>
                            </div>
                        </div>
                    </button>
                );
            })}
        </div>
    );
};

export default SyllabusMastery;