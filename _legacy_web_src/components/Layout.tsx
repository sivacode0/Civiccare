import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { BottomNav } from './BottomNav';
import { Toaster } from 'sonner';
import { Search, Command, X, Home, PlusCircle, Bot, Activity, User, Shield, Bell } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface LayoutProps {
  children: React.ReactNode;
  showNav?: boolean;
  className?: string;
}

export function Layout({ children, showNav = true, className = "" }: LayoutProps) {
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsCommandOpen((open) => !open);
      }
      if (e.key === 'Escape') setIsCommandOpen(false);
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  const navItems = [
    { label: 'Dashboard', icon: Home, path: '/dashboard' },
    { label: 'Report Issue', icon: PlusCircle, path: '/submit' },
    { label: 'My Complaints', icon: Activity, path: '/complaints' },
    { label: 'AI Assistant', icon: Bot, path: '/ai' },
    { label: 'Community', icon: Activity, path: '/community' },
    { label: 'Map View', icon: Activity, path: '/map' },
    { label: 'Rewards', icon: Activity, path: '/rewards' },
    { label: 'Notifications', icon: Bell, path: '/notifications' },
    { label: 'Profile', icon: User, path: '/profile' },
    { label: 'Settings', icon: Activity, path: '/settings' },
    ...(isAdmin ? [{ label: 'Admin Panel', icon: Shield, path: '/admin' }] : []),
  ];

  const filteredItems = navItems.filter(item =>
    item.label.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className={`min-h-screen bg-[#050508] text-[#f1f5f9] relative overflow-hidden ${className}`}>
      {/* Subtle background mesh */}
      <div className="fixed inset-0 bg-mesh pointer-events-none" />

      <Toaster
        theme="dark"
        position="top-center"
        toastOptions={{
          style: {
            background: 'rgba(10, 10, 15, 0.95)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            color: '#f1f5f9',
            fontFamily: 'Inter, sans-serif',
            fontSize: '13px',
            fontWeight: '500',
            borderRadius: '16px',
            boxShadow: '0 10px 40px rgba(0, 0, 0, 0.5)',
          },
        }}
      />

      {/* Command Palette */}
      <AnimatePresence>
        {isCommandOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] px-6"
          >
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsCommandOpen(false)} />

            <motion.div
              initial={{ scale: 0.95, y: -10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: -10 }}
              className="relative w-full max-w-lg glass-morph rounded-3xl overflow-hidden"
            >
              <div className="p-5 flex items-center gap-3 border-b border-white/5">
                <Search className="text-slate-400" size={18} />
                <input
                  autoFocus
                  placeholder="Search pages..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="flex-1 bg-transparent border-none text-base text-white placeholder-slate-600 focus:outline-none font-medium"
                />
                <kbd className="px-2 py-1 bg-white/5 rounded-lg border border-white/10 text-[10px] text-slate-500 font-mono">ESC</kbd>
              </div>

              <div className="p-3 max-h-[50vh] overflow-y-auto no-scrollbar">
                <div className="px-3 py-2 text-[10px] font-semibold text-slate-600 uppercase tracking-wider">Pages</div>
                {filteredItems.map((item) => (
                  <button
                    key={item.path}
                    onClick={() => { navigate(item.path); setIsCommandOpen(false); setSearch(''); }}
                    className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-white/[0.04] group transition-all"
                  >
                    <div className="w-9 h-9 rounded-lg bg-white/[0.04] flex items-center justify-center text-slate-500 group-hover:text-red-400 transition-colors">
                      <item.icon size={16} />
                    </div>
                    <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">{item.label}</span>
                  </button>
                ))}
                {filteredItems.length === 0 && (
                  <div className="p-6 text-center text-slate-500 text-sm">No results found</div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Bar */}
      {showNav && (
        <div className="fixed top-0 left-0 right-0 z-50 px-6 py-3 flex items-center justify-between pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_6px_#10b981]" />
            <span className="text-[10px] font-medium text-slate-500">Online</span>
          </div>
          <button
            onClick={() => setIsCommandOpen(true)}
            className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1 bg-white/[0.04] rounded-lg border border-white/[0.06] text-[10px] text-slate-400 hover:text-white hover:bg-white/[0.06] transition-all"
          >
            <Command size={10} /> K
          </button>
        </div>
      )}

      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="relative z-10"
      >
        {children}
      </motion.main>

      {showNav && <BottomNav />}
    </div>
  );
}
