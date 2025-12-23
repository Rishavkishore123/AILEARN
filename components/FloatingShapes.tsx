
import React, { useMemo, useState, useEffect } from 'react';

const PARTICLE_COUNT = 100;
const STREAK_COUNT = 15;

const FloatingShapes = ({ progressMade, isLowPowerMode }: { progressMade: boolean; isLowPowerMode?: boolean }) => {
  const [showStreaks, setShowStreaks] = useState(false);

  if (isLowPowerMode) {
    return null;
  }

  useEffect(() => {
    if (progressMade) {
      setShowStreaks(true);
      const timer = setTimeout(() => setShowStreaks(false), 2500); // Match animation duration
      return () => clearTimeout(timer);
    }
  }, [progressMade]);

  const particles = useMemo(() => {
      return Array.from({ length: PARTICLE_COUNT }).map((_, i) => {
        const size = Math.random() * 2 + 1;
        const animationType = Math.random();

        let animClass;
        if (animationType < 0.3) animClass = 'animate-float';
        else if (animationType < 0.6) animClass = 'animate-twinkle';
        else if (animationType < 0.8) animClass = 'animate-drift';
        else animClass = 'animate-drift-reverse';

        let color, shadow;
        if (Math.random() > 0.95) {
            color = '#a78bfa'; // Violet
            shadow = `0 0 ${size * 3}px rgba(167, 139, 250, 0.5)`;
        } else if (Math.random() > 0.9) {
            color = '#2dd4bf'; // Teal
            shadow = `0 0 ${size * 3}px rgba(45, 212, 191, 0.4)`;
        } else {
            color = 'white';
            shadow = 'none';
        }
        
        return {
            id: i,
            animationClass: animClass,
            style: {
                left: `${Math.random() * 100}vw`,
                top: `${Math.random() * 100}vh`,
                width: `${size}px`,
                height: `${size}px`,
                opacity: Math.random() * 0.7 + 0.1,
                animationDuration: `${Math.random() * 50 + 70}s`,
                animationDelay: `-${Math.random() * 120}s`,
                backgroundColor: color,
                boxShadow: shadow,
            },
        };
      });
  }, []);

  const streakParticles = useMemo(() => {
    return Array.from({ length: STREAK_COUNT }).map((_, i) => ({
      id: `streak-${i}`,
      style: {
        top: `${Math.random() * 100}vh`,
        width: `${Math.random() * 70 + 30}px`,
        height: '1.5px',
        animationDelay: `${Math.random() * 1.5}s`,
        backgroundColor: ['#a78bfa', '#2dd4bf', '#ffffff'][i % 3],
      },
    }));
  }, []);

  return (
    <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
      {/* Default Particles */}
      {particles.map(p => (
        <div
          key={p.id}
          className={`absolute rounded-full ${p.animationClass}`}
          style={p.style}
        />
      ))}
      {/* Progress Streak Particles */}
      {showStreaks && streakParticles.map(p => (
        <div
          key={p.id}
          className="absolute animate-streak opacity-0"
          style={p.style}
        />
      ))}
    </div>
  );
};

export default FloatingShapes;
