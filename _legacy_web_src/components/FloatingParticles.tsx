import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
export function FloatingParticles() {
  const particles = useMemo(() => {
    return Array.from({
      length: 40
    }).map((_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 3 + 1,
      duration: Math.random() * 20 + 20,
      delay: Math.random() * 10,
      opacity: Math.random() * 0.5 + 0.1
    }));
  }, []);
  return (
    <div className="absolute inset-0 z-10 pointer-events-none overflow-hidden">
      {particles.map((p) =>
      <motion.div
        key={p.id}
        className="absolute rounded-full bg-cyan-300"
        style={{
          left: `${p.x}%`,
          top: `${p.y}%`,
          width: p.size,
          height: p.size,
          opacity: p.opacity,
          boxShadow: `0 0 ${p.size * 2}px rgba(34, 211, 238, 0.8)`
        }}
        animate={{
          y: [0, -100, -200],
          x: [0, Math.random() * 50 - 25, Math.random() * 50 - 25],
          opacity: [0, p.opacity, 0]
        }}
        transition={{
          duration: p.duration,
          repeat: Infinity,
          ease: 'linear',
          delay: p.delay
        }} />

      )}
    </div>);

}