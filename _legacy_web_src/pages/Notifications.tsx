import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Bell, Flame, CloudLightning, ShieldAlert, CheckCircle2, UserCheck, Settings, ArrowLeft, Zap, Star } from 'lucide-react';
import { toast } from 'sonner';

interface AlertItem {
  id: string;
  type: 'disaster' | 'weather' | 'update' | 'system';
  title: string;
  message: string;
  time: string;
  read: boolean;
  priority: 'critical' | 'normal';
}

export function Notifications() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'all' | 'alerts' | 'updates'>('all');
  const [notifications, setNotifications] = useState<AlertItem[]>([
    {
      id: 'n1',
      type: 'disaster',
      title: 'DISASTER EMERGENCY WARNING',
      message: 'Cyclone alert issued for the coastal zone. Citizens are advised to seek shelter immediately and secure all digital credentials. Disaster response force deployed.',
      time: '10 Mins Ago',
      read: false,
      priority: 'critical'
    },
    {
      id: 'n2',
      type: 'weather',
      title: 'WEATHER EXTREME NOTICE',
      message: 'Intense heatwave warning: Temperature indices expected to touch 44°C. Avoid outdoor activity between 12:00 PM and 4:00 PM. Local hydration stations active.',
      time: '1 Hour Ago',
      read: false,
      priority: 'critical'
    },
    {
      id: 'n3',
      type: 'update',
      title: 'TECHNICIAN CREW ASSIGNED',
      message: 'Your reported water leakage complaint (CC2024/00045) has been assigned to Electrical & Water Team Alpha. Crew is expected to arrive within 2 hours.',
      time: '3 Hours Ago',
      read: true,
      priority: 'normal'
    },
    {
      id: 'n4',
      type: 'system',
      title: 'SYSTEM SECURITY SCAN STABLE',
      message: 'CivicCare primary encryption terminal scans completed. All citizen digital documents verify correctly. Latency is optimal at 14ms.',
      time: '1 Day Ago',
      read: true,
      priority: 'normal'
    },
  ]);

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    toast.success("All notifications categorized as read");
  };

  // Simulating an active push warning triggering in-app alert
  const simulateLiveWarning = () => {
    const liveAlert: AlertItem = {
      id: `live_${Date.now()}`,
      type: 'disaster',
      title: 'CRITICAL HAZARD BROADCAST',
      message: 'FLASH ALERT: Extreme cloudburst warning active for Sector 07. Heavy flooding predicted near main lowlands. Municipal emergency units dispatched.',
      time: 'Just Now',
      read: false,
      priority: 'critical'
    };
    
    setNotifications(prev => [liveAlert, ...prev]);
    toast.error("🚨 EMERGENCY DISASTER BROADCAST ENLISTED", {
      description: "Severe weather alert logged on terminal feed.",
      duration: 5000
    });
  };

  const filtered = notifications.filter(n => {
    if (tab === 'all') return true;
    if (tab === 'alerts') return n.type === 'disaster' || n.type === 'weather';
    if (tab === 'updates') return n.type === 'update' || n.type === 'system';
    return true;
  });

  return (
    <Layout>
      <div className="px-6 pt-12 pb-32 max-w-2xl mx-auto space-y-8">
        
        {/* Header Overlay */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate(-1)} className="p-3 rounded-xl glass-card text-slate-400 hover:text-white transition-all">
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="text-2xl font-black text-white uppercase tracking-tight leading-none">Notifications</h1>
              <p className="text-[10px] font-bold text-red-500/60 uppercase tracking-[0.2em] mt-2 flex items-center gap-1.5 animate-pulse">
                <Zap size={12} className="text-red-500" /> Operational Warning Feeds Active
              </p>
            </div>
          </div>
          
          <button 
            onClick={markAllRead}
            className="px-4 py-2 rounded-xl glass-card text-[9px] font-black uppercase text-slate-400 hover:text-white transition-all tracking-widest border border-white/5"
          >
            Clear Feeds
          </button>
        </div>

        {/* Dynamic Warning Simulator Card */}
        <div className="glass-morph rounded-[32px] p-6 border-red-500/10 spatial-shadow flex flex-col sm:flex-row items-center justify-between gap-6 relative overflow-hidden bg-gradient-to-br from-red-950/20 to-black/40">
          <div className="absolute inset-0 bg-red-600/[0.01] pointer-events-none" />
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="text-xs font-black text-red-500 tracking-[0.3em] uppercase flex items-center justify-center sm:justify-start gap-2">
              <ShieldAlert size={14} className="animate-pulse" /> Emergency Simulator
            </h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Test smart city disaster warnings and in-app alerts</p>
          </div>
          <button
            onClick={simulateLiveWarning}
            className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-red-600 to-rose-700 text-white font-black text-[9px] tracking-widest uppercase rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-all shrink-0"
          >
            Trigger Disaster Warning
          </button>
        </div>

        {/* Tabs Selection */}
        <div className="flex p-1 bg-black/40 rounded-2xl border border-white/5">
          {([
            { id: 'all', label: 'All Feeds' },
            { id: 'alerts', label: 'Disasters & Weather' },
            { id: 'updates', label: 'Department Updates' }
          ] as const).map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 py-3 rounded-xl text-[9px] font-black tracking-widest uppercase transition-all relative ${
                tab === t.id ? 'text-white' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {t.label}
              {tab === t.id && (
                <motion.div 
                  layoutId="notif-tab" 
                  className="absolute inset-0 bg-white/5 border border-white/10 rounded-xl -z-10" 
                />
              )}
            </button>
          ))}
        </div>

        {/* Alerts List */}
        <div className="space-y-4">
          <AnimatePresence mode="popLayout">
            {filtered.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-16 border-2 border-dashed border-white/5 rounded-[32px] glass-card"
              >
                <p className="text-xs font-bold text-slate-600 uppercase tracking-widest">No active communications found</p>
              </motion.div>
            ) : (
              filtered.map(item => {
                const isCritical = item.priority === 'critical';
                return (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className={`glass-morph rounded-3xl p-6 border transition-all flex gap-5 relative overflow-hidden ${
                      !item.read ? 'border-red-500/10 bg-white/[0.02]' : 'border-white/5 opacity-70'
                    }`}
                  >
                    {/* Background tint for critical updates */}
                    {isCritical && !item.read && (
                      <div className="absolute inset-0 bg-red-600/[0.02] pointer-events-none" />
                    )}

                    {/* Left Icon Status */}
                    <div className="shrink-0">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                        item.type === 'disaster' 
                          ? 'bg-red-500/10 text-red-500' 
                          : item.type === 'weather'
                            ? 'bg-amber-500/10 text-amber-500'
                            : item.type === 'update'
                              ? 'bg-blue-500/10 text-blue-500'
                              : 'bg-emerald-500/10 text-emerald-500'
                      }`}>
                        {item.type === 'disaster' && <ShieldAlert size={20} className="animate-pulse" />}
                        {item.type === 'weather' && <CloudLightning size={20} />}
                        {item.type === 'update' && <UserCheck size={20} />}
                        {item.type === 'system' && <CheckCircle2 size={20} />}
                      </div>
                    </div>

                    {/* Message Details */}
                    <div className="flex-1 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${
                          isCritical ? 'text-red-500' : 'text-slate-500'
                        }`}>
                          {item.title}
                        </span>
                        <span className="text-[9px] font-mono font-bold text-slate-600 uppercase tracking-widest shrink-0 ml-4">
                          {item.time}
                        </span>
                      </div>
                      
                      <p className="text-sm font-medium text-slate-300 leading-relaxed italic">
                        "{item.message}"
                      </p>

                      {/* Micro Unread badge */}
                      {!item.read && (
                        <div className="flex items-center gap-1.5 pt-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                          <span className="text-[8px] font-black text-red-500/80 uppercase tracking-widest">Active System Alert</span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </div>

      </div>
    </Layout>
  );
}
export default Notifications;
