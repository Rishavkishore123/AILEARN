
import React from 'react';

const Logo = ({ className = "w-40 h-40", variant = 'default' }) => {
  const isHero = variant === 'hero';

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <svg 
          viewBox="0 0 100 100" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg" 
          className="w-full h-full overflow-visible"
      >
        <defs>
            {/* Main Gradient */}
            <linearGradient id="refinedGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#2DD4BF" /> {/* Teal-400 */}
                <stop offset="100%" stopColor="#A78BFA" /> {/* Violet-400 */}
            </linearGradient>
            
            {/* Aura Gradient - Distinctly colored */}
            <radialGradient id="auraGradient" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
                <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#A78BFA" stopOpacity="0" />
            </radialGradient>

            {/* Tech Ring Gradients - Vibrant */}
            <linearGradient id="techRing1" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.2" />
            </linearGradient>
            
            <linearGradient id="techRing2" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.2" />
            </linearGradient>

            <filter id="logoGlow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="1.5" result="blur" />
                <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                </feMerge>
            </filter>
            
            <filter id="coreGlow" x="-50%" y="-50%" width="200%" height="200%">
                 <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#2DD4BF" floodOpacity="0.6" />
            </filter>
        </defs>
        
        {/* Outer Atmospheric Effects (Hero Only) */}
        {isHero && (
            <g className="animate-pulse-slow origin-center"> {/* Swelling applied to the whole outer group */}
                {/* Pulsing Aura - Colored Radial Gradient */}
                <circle cx="50" cy="50" r="60" fill="url(#auraGradient)" className="animate-pulse" />
                
                {/* Rotating Tech Ring 1 (Violet) */}
                <circle 
                    cx="50" cy="50" r="68" 
                    stroke="url(#techRing1)" 
                    strokeWidth="0.4" 
                    strokeDasharray="4 8" 
                    fill="none"
                    className="animate-spin-slow origin-center" 
                />
                
                {/* Rotating Tech Ring 2 (Teal, Reverse, Larger) */}
                <circle 
                    cx="50" cy="50" r="78" 
                    stroke="url(#techRing2)" 
                    strokeWidth="0.3" 
                    strokeDasharray="15 25" 
                    strokeLinecap="round"
                    fill="none"
                    className="animate-spin-reverse-slow origin-center" 
                />
                
                {/* Thin orbital line - Colored */}
                <circle 
                    cx="50" cy="50" r="85" 
                    stroke="url(#refinedGradient)" 
                    strokeOpacity="0.3"
                    strokeWidth="0.1" 
                    fill="none"
                />
            </g>
        )}

        <g filter="url(#logoGlow)">
            {/* Outer Petals - Clockwise Rotation */}
            <g className="animate-spin-slow origin-center">
                {[0, 72, 144, 216, 288].map(angle => (
                    <path 
                        key={`outer-${angle}`}
                        d="M50 8 C 68 25, 70 40, 50 50 C 30 40, 32 25, 50 8 Z" 
                        transform={`rotate(${angle} 50 50)`} 
                        fill="url(#refinedGradient)" 
                        opacity="0.9" 
                    />
                ))}
            </g>
            
            {/* Inner Petals - Counter-Clockwise Rotation */}
            <g className="animate-spin-reverse-slow origin-center">
                {[36, 108, 180, 252, 324].map(angle => (
                    <path 
                        key={`inner-${angle}`}
                        d="M50 18 C 60 30, 65 40, 50 50 C 35 40, 40 30, 50 18 Z" 
                        transform={`rotate(${angle} 50 50)`} 
                        fill="url(#refinedGradient)" 
                        opacity="0.6" 
                    />
                ))}
            </g>
        </g>

        {/* Central Hexagon Core - Tinted & Colored Shadow */}
        <path 
            className="animate-orb-breathe origin-center"
            d="M50 43 L56.06 46.5 L56.06 53.5 L50 57 L43.94 53.5 L43.94 46.5 Z" 
            fill="#E0F2FE" // Very light blue-white
            filter="url(#coreGlow)"
        />
      </svg>
    </div>
  );
};

export default Logo;
