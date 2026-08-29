import React from 'react';
import { motion } from 'framer-motion';

export const GridOverlay: React.FC = () => {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
      {/* Primary Grid */}
      <div 
        className="absolute inset-0 opacity-[0.15]"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(220, 38, 38, 0.1) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(220, 38, 38, 0.1) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px',
        }}
      />
      
      {/* Secondary Dot Grid */}
      <div 
        className="absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.2) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />

      {/* Animated Beams */}
      <motion.div
        animate={{
          x: ['-100%', '100%'],
          opacity: [0, 1, 0],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "linear",
        }}
        className="absolute top-[20%] left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-red-600/30 to-transparent"
      />

      <motion.div
        animate={{
          y: ['-100%', '100%'],
          opacity: [0, 1, 0],
        }}
        transition={{
          duration: 12,
          repeat: Infinity,
          ease: "linear",
          delay: 2,
        }}
        className="absolute top-0 left-[30%] w-[1px] h-full bg-gradient-to-b from-transparent via-red-600/20 to-transparent"
      />

      {/* Radial Gradient Mask */}
      <div 
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(circle at 50% 50%, transparent 0%, #050505 85%)',
        }}
      />
    </div>
  );
};