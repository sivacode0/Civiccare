import React from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';

export function CenterTitle() {
  return (
    <div className="absolute inset-0 z-40 flex flex-col items-center justify-center pointer-events-none">
      <motion.div
        className="flex flex-col items-center justify-center text-center max-w-5xl px-6"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.2, ease: 'easeOut' }}>

        {/* Badge */}
        <motion.div
          className="flex items-center gap-2 px-5 py-1.5 mb-8 rounded-full border border-red-800/50 bg-red-950/30 backdrop-blur-sm"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}>
          <ShieldCheck size={13} className="text-red-500" />
          <span className="text-xs font-medium tracking-[0.25em] text-red-300/80 uppercase font-sans">
            Powered by AI Governance
          </span>
        </motion.div>

        {/* Decorative top line */}
        <motion.div
          className="w-24 h-px bg-gradient-to-r from-transparent via-red-700 to-transparent mb-6"
          initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
          transition={{ duration: 0.8, delay: 0.6 }} />

        {/* Main Title */}
        <motion.h1
          className="text-6xl md:text-8xl lg:text-9xl font-black tracking-[0.15em] text-white font-['Cinzel'] text-glow-red mb-2 uppercase"
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}>
          CIVIC
        </motion.h1>
        <motion.h1
          className="text-6xl md:text-8xl lg:text-9xl font-black tracking-[0.15em] text-red-600 font-['Cinzel'] text-glow-crimson mb-6 uppercase"
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}>
          CARE
        </motion.h1>

        {/* Divider */}
        <motion.div
          className="w-full max-w-lg h-px bg-gradient-to-r from-transparent via-red-700/60 to-transparent mb-8"
          initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
          transition={{ duration: 1, delay: 0.8 }} />

        {/* Subtitle */}
        <motion.p
          className="text-xs md:text-sm text-red-200/50 font-sans tracking-[0.35em] uppercase max-w-xl leading-relaxed"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 1 }}>
          AI-Based Smart Civic Complaint{' '}
          <br className="hidden md:block" />
          Management System
        </motion.p>
      </motion.div>
    </div>
  );
}