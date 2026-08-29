import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, PlusSquare, Bot, Activity, User } from 'lucide-react';

const tabs = [
  { path: '/dashboard', icon: Home, label: 'Home' },
  { path: '/submit', icon: PlusSquare, label: 'Report' },
  { path: '/ai', icon: Bot, label: 'AI' },
  { path: '/complaints', icon: Activity, label: 'Complaints' },
  { path: '/profile', icon: User, label: 'Profile' },
];

export function BottomNav() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 px-4 pb-4 pt-2 sm:bottom-4 sm:left-1/2 sm:-translate-x-1/2 sm:w-auto sm:max-w-md sm:px-0">
      <div className="glass-morph rounded-2xl sm:rounded-3xl px-2 py-2 flex items-center justify-around relative">
        {tabs.map(tab => {
          const active = pathname === tab.path;
          return (
            <button
              key={tab.path}
              onClick={() => navigate(tab.path)}
              className="flex-1 flex flex-col items-center justify-center py-2 relative group outline-none"
            >
              <div className={`relative z-10 transition-all duration-300 ${active ? 'scale-110' : 'group-hover:scale-105'}`}>
                <tab.icon
                  size={20}
                  className={active ? 'text-sky-400' : 'text-slate-500 group-hover:text-slate-300 transition-colors'}
                />
              </div>
              <span className={`text-[9px] mt-1 tracking-wider font-semibold transition-all duration-300 ${active ? 'text-sky-400' : 'text-slate-600 group-hover:text-slate-400'}`}>
                {tab.label}
              </span>

              {active && (
                <motion.div
                  layoutId="nav-indicator"
                  className="absolute inset-1 bg-sky-400/[0.08] rounded-xl -z-0 border border-sky-400/10"
                  transition={{ type: "spring", bounce: 0.15, duration: 0.5 }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
