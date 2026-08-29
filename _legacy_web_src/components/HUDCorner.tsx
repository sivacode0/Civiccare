import React from 'react';
import { motion } from 'framer-motion';
interface HUDCornerProps {
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
}
export function HUDCorner({ position }: HUDCornerProps) {
  const posClasses = {
    'top-left': 'top-8 left-8',
    'top-right': 'top-8 right-8',
    'bottom-left': 'bottom-8 left-8',
    'bottom-right': 'bottom-8 right-8'
  };
  return (
    <div
      className={`absolute ${posClasses[position]} z-20 pointer-events-none opacity-40 hidden md:block`}>
      
      <div className="relative w-32 h-32">
        {/* Outer Ring */}
        <motion.svg
          className="absolute inset-0 w-full h-full"
          viewBox="0 0 100 100"
          animate={{
            rotate: 360
          }}
          transition={{
            duration: 40,
            repeat: Infinity,
            ease: 'linear'
          }}>
          
          <circle cx="50" cy="50" r="48" fill="none" stroke="#dc2626" strokeWidth="0.5" strokeDasharray="4 8" />
          <circle cx="50" cy="50" r="48" fill="none" stroke="#dc2626" strokeWidth="1" strokeDasharray="20 80" strokeDashoffset="10" />
          
        </motion.svg>

        {/* Middle Ring */}
        <motion.svg
          className="absolute inset-0 w-full h-full"
          viewBox="0 0 100 100"
          animate={{
            rotate: -360
          }}
          transition={{
            duration: 60,
            repeat: Infinity,
            ease: 'linear'
          }}>
          
          <circle cx="50" cy="50" r="38" fill="none" stroke="#991b1b" strokeWidth="1" strokeDasharray="2 4" opacity="0.6" />
          <circle cx="50" cy="50" r="38" fill="none" stroke="#991b1b" strokeWidth="2" strokeDasharray="10 90" opacity="0.8" />
          
        </motion.svg>

        {/* Inner Ring */}
        <motion.svg
          className="absolute inset-0 w-full h-full"
          viewBox="0 0 100 100"
          animate={{
            rotate: 360
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: 'linear'
          }}>
          
          <circle cx="50" cy="50" r="28" fill="none" stroke="#7f1d1d" strokeWidth="0.5" strokeDasharray="1 3" opacity="0.4" />
          
        </motion.svg>

        {/* Center Dot */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-1 h-1 rounded-full bg-red-500 shadow-[0_0_8px_rgba(220,38,38,1)]" />
        </div>
      </div>
    </div>);

}