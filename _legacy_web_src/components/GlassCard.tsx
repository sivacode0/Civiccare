import React from 'react';
import { motion } from 'framer-motion';
import { BoxIcon } from 'lucide-react';
interface GlassCardProps {
  title: string;
  value: string;
  icon: any;
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  delay?: number;
}
export function GlassCard({
  title,
  value,
  icon: Icon,
  position,
  delay = 0
}: GlassCardProps) {
  const posClasses = {
    'top-left': 'top-12 left-12 md:top-24 md:left-24',
    'top-right': 'top-12 right-12 md:top-24 md:right-24',
    'bottom-left': 'bottom-12 left-12 md:bottom-32 md:left-24',
    'bottom-right': 'bottom-12 right-12 md:bottom-32 md:right-24'
  };
  return (
    <motion.div
      className={`absolute ${posClasses[position]} z-30 hidden lg:flex flex-col gap-2 p-4 rounded-2xl glass-panel glass-panel-highlight min-w-[180px]`}
      initial={{
        opacity: 0,
        y: 20
      }}
      animate={{
        opacity: 1,
        y: 0
      }}
      transition={{
        duration: 0.8,
        delay,
        ease: 'easeOut'
      }}>
      
      <div className="flex items-center gap-2 text-red-400">
        <Icon size={16} className="opacity-80" />
        <span className="text-xs font-medium tracking-wider uppercase opacity-80 font-sans">
          {title}
        </span>
      </div>
      <div className="text-2xl font-bold text-white font-sans tracking-tight">
        {value}
      </div>

      {/* Decorative corner accents */}
      <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-red-600/60 rounded-tl-xl" />
      <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-red-600/60 rounded-br-xl" />
    </motion.div>);

}