import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Layout } from '../components/Layout';
import { 
  User, Mail, Phone, MapPin, Calendar, Shield, LogOut, 
  Settings, Bell, ChevronRight, History, Activity, 
  Award, TrendingUp, Sparkles, Map, Database, Clock, FileText, CheckCircle2
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '../utils/api';
export function Profile() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [complaints, setComplaints] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    const fetchComplaints = async () => {
      setLoading(true);
      try {
        const data = await apiFetch(`/complaints?userId=${user.id}`);
        setComplaints(data);
      } catch (err) {
        toast.error('Failed to load complaints');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchComplaints();
  }, [user]);

  const completedCount = complaints.filter(c => c.status === 'Resolved').length;
  const rewardPoints = completedCount * 45 + Math.max(0, complaints.length - completedCount) * 15;
  const rewardTier = completedCount >= 5 ? 'Civic Champion' : 'Active Contributor';

  const handleLogout = () => {
    logout();
    toast.info("Neural link terminated");
    navigate('/login');
  };

  return (
    <Layout>
      <div className="px-6 pt-12 pb-32 max-w-5xl mx-auto space-y-10">
        {/* User Identity Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative group p-px rounded-[48px] overflow-hidden spatial-shadow"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-red-600/40 via-transparent to-rose-700/40 opacity-0 group-hover:opacity-100 transition-all duration-700" />
          
          <div className="relative glass-morph rounded-[47px] p-10 border-white/5 overflow-hidden">
            <div className="absolute top-0 right-0 w-96 h-96 bg-red-600/10 blur-[120px] -mr-48 -mt-48 animate-pulse" />
            
            <div className="flex flex-col md:flex-row items-center gap-12 relative z-10">
              <div className="relative group/avatar">
                {/* Holographic Ring */}
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                  className="absolute -inset-4 border border-dashed border-red-500/20 rounded-full"
                />
                {/* Biometric Scan Line */}
                <motion.div
                  animate={{ top: ['0%', '100%', '0%'] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute left-0 right-0 h-0.5 bg-red-400/40 blur-[2px] z-20"
                />
                <div className="w-40 h-40 rounded-[50px] bg-gradient-to-br from-red-600 to-rose-700 flex items-center justify-center text-6xl font-black text-white shadow-2xl relative border-4 border-white/10 group-hover:scale-105 transition-transform duration-500 overflow-hidden">
                  {user?.name.charAt(0)}
                  <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10" />
                </div>
                <div className="absolute -bottom-2 -right-2 w-12 h-12 rounded-2xl bg-[#050505] border border-white/10 flex items-center justify-center text-red-500 shadow-xl">
                  <Shield size={24} />
                </div>
              </div>

              <div className="text-center md:text-left space-y-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-black text-red-500 uppercase tracking-[0.4em]">Authorized Operator</span>
                  <h1 className="text-5xl font-black text-white tracking-tighter uppercase leading-none">{user?.name}</h1>
                </div>
                <div className="flex flex-wrap justify-center md:justify-start gap-3">
                  <div className="px-4 py-1.5 rounded-full bg-white/5 border border-white/10 flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">ID: #{user?.id.slice(0,8)}</span>
                  </div>
                  <div className="px-4 py-1.5 rounded-full bg-sky-600/10 border border-sky-500/20 text-[10px] font-black text-sky-400 uppercase tracking-widest">{user?.role === 'admin' ? 'System Root' : 'Sector Unit'}</div>
                </div>
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <div className="glass-card rounded-3xl p-4 border border-white/5">
                    <p className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.3em] mb-2">Reward Points</p>
                    <p className="text-3xl font-black text-white tracking-tight">{rewardPoints}</p>
                    <p className="text-[10px] text-slate-500 mt-2">Earned by active civic reporting.</p>
                  </div>
                  <div className="glass-card rounded-3xl p-4 border border-white/5">
                    <p className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.3em] mb-2">Tier</p>
                    <p className="text-2xl font-black text-sky-400 tracking-tight">{rewardTier}</p>
                    <p className="text-[10px] text-slate-500 mt-2">Keep filing issues to level up.</p>
                  </div>
                </div>
              </div>

              <div className="flex-1" />

              <div className="flex flex-col gap-3 w-full md:w-auto">
                <button onClick={() => toast.info("Synchronization protocol active")} className="group/btn relative px-8 py-4 rounded-2xl overflow-hidden transition-all">
                  <div className="absolute inset-0 bg-white/5 group-hover/btn:bg-white/10 transition-colors" />
                  <div className="relative flex items-center justify-center gap-3 text-[10px] font-black uppercase tracking-[0.2em] text-white">
                    <Settings size={16} className="text-slate-500 group-hover/btn:rotate-90 transition-transform" /> Core Config
                  </div>
                </button>
                <button onClick={handleLogout} className="group/btn relative px-8 py-4 rounded-2xl overflow-hidden transition-all">
                  <div className="absolute inset-0 bg-red-600/10 group-hover/btn:bg-red-600/20 transition-colors" />
                  <div className="relative flex items-center justify-center gap-3 text-[10px] font-black uppercase tracking-[0.2em] text-red-500">
                    <LogOut size={16} className="group-hover/btn:-translate-x-1 transition-transform" /> Eject Link
                  </div>
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Operational Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { label: 'Reports Filed', value: complaints.length, icon: Database, color: 'text-blue-400', progress: 65 },
            { label: 'Cases Resolved', value: complaints.filter(c => c.status === 'Resolved').length, icon: CheckCircle2, color: 'text-emerald-400', progress: 88 },
            { label: 'Sectors Active', value: [...new Set(complaints.map(c => c.location))].length, icon: Map, color: 'text-amber-400', progress: 42 },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.1 }}
              className="glass-morph rounded-[40px] p-8 spatial-shadow border-white/5 flex items-center justify-between group hover:border-white/10 transition-all"
            >
              <div className="space-y-1">
                <p className="text-3xl font-black text-white tracking-tighter">{loading ? '—' : stat.value}</p>
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{stat.label}</p>
                <div className="flex items-center gap-1.5 mt-2">
                  <div className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[8px] font-bold text-emerald-500/60 uppercase tracking-widest">Optimal Sync</span>
                </div>
              </div>
              <div className="relative w-16 h-16 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90">
                  <circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="4" fill="transparent" className="text-white/[0.03]" />
                  <motion.circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="4" fill="transparent" 
                    initial={{ strokeDashoffset: 176 }}
                    animate={{ strokeDashoffset: 176 - (176 * stat.progress / 100) }}
                    transition={{ duration: 2, delay: 0.5 }}
                    strokeDasharray={176} className={`${stat.color} opacity-40`} />
                </svg>
                <stat.icon size={18} className={`absolute ${stat.color} opacity-40 group-hover:opacity-100 transition-opacity`} />
              </div>
            </motion.div>
          ))}
        </div>

        {/* Detailed Records */}
        <div className="space-y-10">
          {/* Contribution Heatmap */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass-morph rounded-[40px] p-8 spatial-shadow border-white/5 space-y-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black text-slate-500 tracking-[0.3em] uppercase flex items-center gap-3">
                <Sparkles size={14} className="text-red-500" /> Civic Contribution Matrix
              </h3>
              <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Year: 2024</span>
            </div>

            <div className="flex flex-wrap gap-1.5 justify-center md:justify-start">
              {[...Array(112)].map((_, i) => {
                const activity = Math.random() > 0.7 ? (Math.random() > 0.5 ? 'high' : 'medium') : 'low';
                return (
                  <motion.div
                    key={i}
                    whileHover={{ scale: 1.2, zIndex: 10 }}
                    className={`w-3 h-3 rounded-sm transition-all duration-500 ${
                      activity === 'high' ? 'bg-red-600 shadow-[0_0_10px_#dc2626]' : 
                      activity === 'medium' ? 'bg-red-900/40' : 
                      'bg-white/[0.03]'
                    }`}
                  />
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-4">
              <div className="flex items-center gap-1.5">
                <span className="text-[8px] font-bold text-slate-600 uppercase">Less</span>
                <div className="flex gap-1">
                  <div className="w-2 h-2 rounded-sm bg-white/[0.03]" />
                  <div className="w-2 h-2 rounded-sm bg-red-900/40" />
                  <div className="w-2 h-2 rounded-sm bg-red-600" />
                </div>
                <span className="text-[8px] font-bold text-slate-600 uppercase">More</span>
              </div>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            {/* Identity Matrix */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass-morph rounded-[40px] p-8 spatial-shadow border-white/5 space-y-8"
            >
              <h3 className="text-xs font-black text-slate-500 tracking-[0.4em] uppercase flex items-center gap-3">
                <Activity size={14} className="text-red-500" /> Identity Matrix
              </h3>
              
              <div className="space-y-6">
                {[
                  { label: 'Communication Hub', value: user?.email, icon: Mail },
                  { label: 'Mobile Frequency', value: user?.phone || 'Not Configured', icon: Phone },
                  { label: 'Designated Sector', value: `Ward ${user?.ward || '00'}`, icon: MapPin },
                  { label: 'Registry Date', value: '12 May 2024', icon: Calendar },
                ].map(item => (
                  <div key={item.label} className="flex items-center gap-5 p-5 rounded-[28px] bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] transition-all group">
                    <div className="p-3 rounded-xl glass-card text-slate-500 group-hover:text-red-500 transition-colors">
                      <item.icon size={18} />
                    </div>
                    <div>
                      <p className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">{item.label}</p>
                      <p className="text-sm font-bold text-slate-300">{item.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* History Log */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="glass-morph rounded-[40px] p-8 spatial-shadow border-white/5 space-y-8"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-slate-500 tracking-[0.4em] uppercase flex items-center gap-3">
                  <History size={14} className="text-red-500" /> History Log
                </h3>
                <button onClick={() => navigate('/complaints')} className="text-[10px] font-black text-red-500 uppercase tracking-widest hover:text-red-400">Full Audit</button>
              </div>

              <div className="space-y-4">
                {loading ? [1,2,3].map(i => <div key={i} className="h-20 rounded-[28px] glass-card shimmer" />) : 
                 complaints.length === 0 ? (
                   <div className="text-center py-12 border-2 border-dashed border-white/5 rounded-[40px]">
                     <p className="text-xs font-bold text-slate-600 uppercase tracking-widest">No intelligence logs found</p>
                   </div>
                 ) :
                 complaints.slice(0, 4).map(c => (
                  <div key={c.id} onClick={() => navigate(`/complaints/${encodeURIComponent(c.id)}`)} className="p-5 rounded-[28px] bg-white/[0.02] border border-white/5 hover:border-red-500/20 cursor-pointer transition-all flex items-center justify-between group">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-slate-600 group-hover:text-red-500 transition-colors">
                        <Clock size={18} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-300 line-clamp-1">{c.description}</p>
                        <p className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">{c.category} · {new Date(c.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <ChevronRight size={16} className="text-slate-700 group-hover:text-red-500 transition-colors" />
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
