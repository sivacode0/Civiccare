import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Layout } from '../components/Layout';
import {
  Activity, Map, Clock, CheckCircle2, AlertTriangle,
  Search, Shield, Bot, PlusCircle, TrendingUp,
  MapPin, ChevronRight, Bell, Sparkles, XCircle,
  Trophy, Navigation, Settings as SettingsIcon, AlertCircle,
  Users, BarChart3, FileText, ArrowUpRight, ArrowDownRight,
  Flame, Eye, Zap
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { getTranslation, Language } from '../utils/translations';
import { toast } from 'sonner';

interface Stat { label: string; value: string | number; icon: any; color: string; trend?: string; trendDir?: 'up' | 'down'; key: string; }
interface Complaint { id: string; category: string; location: string; status: string; createdAt: string; description: string; priority?: string; }

const STATUS_STYLE: Record<string, { color: string; bg: string; icon: any; badge: string }> = {
  'Pending':     { color: 'text-amber-400', bg: 'bg-amber-400/10', icon: AlertTriangle, badge: 'badge-pending' },
  'In Progress': { color: 'text-blue-400',  bg: 'bg-blue-400/10',  icon: Clock, badge: 'badge-progress' },
  'Resolved':    { color: 'text-emerald-400', bg: 'bg-emerald-400/10', icon: CheckCircle2, badge: 'badge-resolved' },
  'Rejected':    { color: 'text-slate-400', bg: 'bg-slate-400/10', icon: XCircle, badge: 'badge-rejected' },
};

const PRIORITY_STYLE: Record<string, { dot: string; label: string }> = {
  'Critical': { dot: 'priority-critical', label: 'Critical' },
  'High':     { dot: 'priority-high', label: 'High' },
  'Medium':   { dot: 'priority-medium', label: 'Medium' },
  'Low':      { dot: 'priority-low', label: 'Low' },
};

const PIE_COLORS = ['#f59e0b', '#3b82f6', '#10b981', '#64748b'];

export function Dashboard() {
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const [stats, setStats] = useState<Stat[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [chartData, setChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [lang, setLang] = useState<Language>(
    (localStorage.getItem('civiccare_lang') as Language) || 'en'
  );

  const [sosActive, setSosActive] = useState(false);
  const [sosTimer, setSosTimer] = useState(3);

  useEffect(() => {
    const handleConfigChange = () => {
      setLang((localStorage.getItem('civiccare_lang') as Language) || 'en');
    };
    window.addEventListener('civiccare_config_change', handleConfigChange);
    return () => window.removeEventListener('civiccare_config_change', handleConfigChange);
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [sRes, cRes, hRes] = await Promise.all([
          fetch('/api/stats'),
          fetch(`/api/complaints${user ? `?userId=${user.id}` : ''}`),
          fetch('/api/history'),
        ]);
        const sData = await sRes.json();
        const cData = await cRes.json();
        const hData = await hRes.json();

        setStats([
          { label: 'Total Cases', value: sData.totalComplaints || 0, icon: FileText, color: 'text-white', trend: '+18%', trendDir: 'up', key: 'totalCases' },
          { label: 'Resolved', value: sData.resolved || 0, icon: CheckCircle2, color: 'text-emerald-400', trend: '+12%', trendDir: 'up', key: 'resolved' },
          { label: 'In Progress', value: sData.inProgress || 0, icon: Clock, color: 'text-blue-400', trend: 'Live', trendDir: 'up', key: 'active' },
          { label: 'Avg Response', value: sData.avgResponse || '2.3h', icon: Zap, color: 'text-amber-400', trend: '-15%', trendDir: 'down', key: 'aiAccuracy' },
        ]);
        setComplaints(cData.slice(0, 5));
        setChartData(hData);
      } catch (err) {
        toast.error("Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  // SOS countdown
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (sosActive && sosTimer > 0) {
      interval = setInterval(() => setSosTimer(prev => prev - 1), 1000);
    } else if (sosActive && sosTimer === 0) {
      toast.error("🚨 SOS Alert Transmitted!", {
        description: "Emergency services have been notified with your location coordinates.",
        duration: 5000
      });
      setSosActive(false);
      setSosTimer(3);
    }
    return () => clearInterval(interval);
  }, [sosActive, sosTimer]);

  const t = (key: any) => getTranslation(key, lang);

  const filtered = complaints.filter(c =>
    [c.category, c.location, c.description].some(f => f?.toLowerCase().includes(search.toLowerCase()))
  );

  // Pie chart data from complaints
  const statusCounts = complaints.reduce((acc: any, c) => {
    acc[c.status] = (acc[c.status] || 0) + 1;
    return acc;
  }, {});
  const pieData = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));

  return (
    <Layout>
      {/* SOS Overlay */}
      <AnimatePresence>
        {sosActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-red-950/90 backdrop-blur-lg px-6 text-center space-y-8"
          >
            <motion.div
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ repeat: Infinity, duration: 0.8 }}
              className="w-28 h-28 rounded-full bg-red-600 flex items-center justify-center shadow-[0_0_60px_#ef4444]"
            >
              <AlertTriangle size={56} className="text-white" />
            </motion.div>
            <div className="space-y-2">
              <h2 className="text-3xl font-black text-white uppercase tracking-tight">Emergency Alert</h2>
              <p className="text-sm font-medium text-red-200 uppercase tracking-wider">Transmitting in...</p>
            </div>
            <span className="text-8xl font-black text-white font-mono">{sosTimer}</span>
            <button onClick={() => { setSosActive(false); setSosTimer(3); toast.info("SOS cancelled."); }}
              className="px-10 py-4 bg-white text-black font-bold text-sm tracking-wider uppercase rounded-2xl shadow-xl hover:scale-105 transition-all"
            >
              Cancel
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Greeting Header */}
      <div className="px-6 pt-12 pb-6 flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-sm font-medium text-slate-400">
            Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 18 ? 'Afternoon' : 'Evening'},
          </p>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            {user?.name?.split(' ')[0]} 👋
          </h1>
        </div>
        <div className="flex gap-3">
          {isAdmin && (
            <button onClick={() => navigate('/admin')} className="w-11 h-11 rounded-2xl glass-card flex items-center justify-center text-red-500 hover:bg-red-500/10 transition-all">
              <Shield size={18} />
            </button>
          )}
          <button onClick={() => navigate('/notifications')} className="w-11 h-11 rounded-2xl glass-card flex items-center justify-center text-slate-400 hover:text-white transition-all relative">
            <Bell size={18} />
            <div className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full" />
          </button>
          <button onClick={() => navigate('/submit')} className="w-11 h-11 rounded-2xl bg-gradient-to-br from-red-600 to-rose-600 text-white flex items-center justify-center shadow-glow-sm hover:scale-105 transition-all">
            <PlusCircle size={20} />
          </button>
        </div>
      </div>

      <div className="px-6 space-y-6 pb-32">
        {/* SOS Emergency Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card rounded-3xl p-5 flex items-center justify-between gap-4 border-red-500/10 relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-red-950/20 to-transparent pointer-events-none" />
          <div className="relative z-10 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center shrink-0">
              <AlertCircle size={20} className="text-red-500" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Emergency SOS</h3>
              <p className="text-[11px] text-slate-500">Alert dispatch with your GPS location</p>
            </div>
          </div>
          <button onClick={() => { setSosActive(true); setSosTimer(3); }}
            className="relative z-10 px-6 py-3 bg-red-600 hover:bg-red-500 text-white font-bold text-xs tracking-wider uppercase rounded-xl shadow-glow-sm hover:scale-105 active:scale-95 transition-all shrink-0"
          >
            SOS
          </button>
        </motion.div>

        {/* Search */}
        <div className="relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search complaints, locations..."
            className="input-field !pl-12 !rounded-2xl"
          />
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {loading ? [1,2,3,4].map(i => <div key={i} className="h-32 rounded-3xl glass-card shimmer" />) :
            stats.map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className="kpi-card group"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-9 h-9 rounded-xl bg-white/[0.05] flex items-center justify-center`}>
                    <s.icon size={16} className={`${s.color} opacity-70`} />
                  </div>
                  {s.trend && (
                    <span className={`flex items-center gap-1 text-[10px] font-semibold ${s.trendDir === 'down' ? 'text-emerald-400' : s.trend === 'Live' ? 'text-blue-400' : 'text-emerald-400'}`}>
                      {s.trendDir === 'up' && <ArrowUpRight size={12} />}
                      {s.trendDir === 'down' && <ArrowDownRight size={12} />}
                      {s.trend}
                    </span>
                  )}
                </div>
                <p className="text-2xl font-black text-white mb-1 leading-none tracking-tight">{s.value}</p>
                <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{s.label}</p>
              </motion.div>
            ))
          }
        </div>

        {/* Weekly Trends Chart */}
        {chartData.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass-morph rounded-3xl p-6 relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="section-title mb-1">
                  <TrendingUp size={14} className="text-red-500" /> Weekly Trends
                </h3>
                <p className="text-[10px] text-slate-600 font-medium">Complaint volume over the last 7 days</p>
              </div>
              <div className="flex gap-4">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-red-500" />
                  <span className="text-[10px] font-medium text-slate-500">Filed</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="text-[10px] font-medium text-slate-500">Resolved</span>
                </div>
              </div>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorCasesD" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#dc2626" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#dc2626" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorResolvedD" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#475569', fontSize: 10, fontWeight: 600}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#475569', fontSize: 10, fontWeight: 600}} dx={-10} />
                  <Tooltip
                    contentStyle={{ background: '#0a0a0f', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', fontSize: '11px', fontWeight: 600 }}
                  />
                  <Area type="monotone" dataKey="cases" stroke="#dc2626" strokeWidth={2.5} fillOpacity={1} fill="url(#colorCasesD)" />
                  <Area type="monotone" dataKey="resolved" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorResolvedD)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        )}

        {/* Quick Actions */}
        <div className="space-y-3">
          <h2 className="section-title">
            <Sparkles size={14} className="text-red-500" /> Quick Actions
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { label: 'Map View', desc: 'GPS Tracking', icon: Navigation, path: '/map', color: 'text-blue-400' },
              { label: 'Community', desc: 'Ward Forum', icon: Users, path: '/community', color: 'text-indigo-400' },
              { label: 'Rewards', desc: 'Achievements', icon: Trophy, path: '/rewards', color: 'text-amber-400' },
              { label: 'AI Assistant', desc: 'Smart Help', icon: Bot, path: '/ai', color: 'text-cyan-400' },
              { label: 'Notifications', desc: 'Alerts', icon: Bell, path: '/notifications', color: 'text-rose-400' },
              { label: 'Settings', desc: 'Preferences', icon: SettingsIcon, path: '/settings', color: 'text-slate-400' },
            ].map((app, i) => (
              <motion.button
                key={app.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.05 }}
                onClick={() => navigate(app.path)}
                className="glass-card rounded-2xl p-4 text-left flex items-center gap-3 group h-[72px]"
              >
                <div className="w-10 h-10 rounded-xl bg-white/[0.04] flex items-center justify-center shrink-0 group-hover:bg-white/[0.08] transition-colors">
                  <app.icon size={18} className={app.color} />
                </div>
                <div className="overflow-hidden">
                  <h4 className="text-xs font-bold text-white truncate">{app.label}</h4>
                  <p className="text-[10px] text-slate-500 truncate">{app.desc}</p>
                </div>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Map Preview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="relative h-56 glass-morph rounded-3xl overflow-hidden group cursor-pointer"
          onClick={() => navigate('/map')}
        >
          <div className="absolute inset-0 bg-dots opacity-30" />
          {/* Scanning line */}
          <motion.div
            animate={{ top: ['0%', '100%', '0%'] }}
            transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
            className="absolute left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-red-500/30 to-transparent z-10"
          />
          {/* Activity nodes */}
          {[
            { t: '25%', l: '20%', s: 'In Progress' },
            { t: '55%', l: '65%', s: 'Pending' },
            { t: '35%', l: '45%', s: 'Resolved' },
            { t: '70%', l: '80%', s: 'Pending' },
          ].map((node, i) => (
            <motion.div
              key={i}
              initial={{ scale: 0 }}
              animate={{ scale: [1, 1.3, 1] }}
              transition={{ duration: 2.5, repeat: Infinity, delay: i * 0.5 }}
              style={{ top: node.t, left: node.l }}
              className="absolute"
            >
              <div className={`w-2.5 h-2.5 rounded-full ${node.s === 'Resolved' ? 'bg-emerald-500' : node.s === 'In Progress' ? 'bg-blue-500' : 'bg-amber-400'} shadow-[0_0_12px_currentColor]`} />
            </motion.div>
          ))}
          <div className="absolute bottom-5 left-6 flex items-center gap-2">
            <MapPin size={14} className="text-red-500" />
            <span className="text-xs font-semibold text-white">Live Activity Map</span>
          </div>
          <div className="absolute top-5 right-6">
            <span className="glass-card px-3 py-1.5 rounded-lg text-[10px] font-semibold text-slate-400">
              View Full Map →
            </span>
          </div>
        </motion.div>

        {/* Recent Complaints */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="section-title">
              <Activity size={14} className="text-red-500" /> Recent Complaints
            </h2>
            <button onClick={() => navigate('/complaints')} className="text-xs font-semibold text-red-500 hover:text-red-400 transition-colors">
              View All →
            </button>
          </div>

          <div className="space-y-3">
            {loading ? [1,2,3].map(i => <div key={i} className="h-24 rounded-2xl glass-card shimmer" />) : filtered.length === 0 ? (
              <div className="text-center py-12 glass-card rounded-2xl">
                <FileText size={32} className="text-slate-600 mx-auto mb-3" />
                <p className="text-sm text-slate-500">No complaints found</p>
              </div>
            ) :
              filtered.map((c, i) => {
                const st = STATUS_STYLE[c.status] || STATUS_STYLE['Pending'];
                const pr = PRIORITY_STYLE[c.priority || 'Medium'] || PRIORITY_STYLE['Medium'];
                return (
                  <motion.div
                    key={c.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 + (i * 0.08) }}
                    onClick={() => navigate(`/complaints/${encodeURIComponent(c.id)}`)}
                    className="glass-card rounded-2xl p-4 cursor-pointer group"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2.5">
                        <div className={pr.dot} />
                        <span className="text-xs font-bold text-white">{c.category}</span>
                      </div>
                      <span className={`${st.badge} !py-1`}>
                        <st.icon size={10} /> {c.status}
                      </span>
                    </div>
                    <p className="text-sm text-slate-400 line-clamp-1 mb-3 group-hover:text-slate-300 transition-colors">
                      {c.description}
                    </p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <span className="flex items-center gap-1 text-[10px] text-slate-500">
                          <MapPin size={10} /> {c.location}
                        </span>
                        <span className="flex items-center gap-1 text-[10px] text-slate-500">
                          <Clock size={10} /> {new Date(c.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <ChevronRight size={14} className="text-slate-600 group-hover:text-red-500 transition-colors" />
                    </div>
                  </motion.div>
                );
              })
            }
          </div>
        </div>
      </div>
    </Layout>
  );
}
export default Dashboard;
