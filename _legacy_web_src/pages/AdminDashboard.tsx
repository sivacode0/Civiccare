import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Layout } from '../components/Layout';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend, PieChart, Pie, Cell } from 'recharts';
import { 
  Users, AlertTriangle, CheckCircle2, Clock, 
  Map, Download, Filter, Search, TrendingUp,
  Activity, Shield, Zap, FileText, ArrowUpRight
} from 'lucide-react';
import { toast } from 'sonner';

export function AdminDashboard() {
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  
  const [stats, setStats] = useState<any>({ totalComplaints: 0, resolved: 0, inProgress: 0, avgResponse: '0h' });
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAdmin) {
      navigate('/dashboard');
      return;
    }
    const fetchData = async () => {
      try {
        const [sRes, hRes] = await Promise.all([
          fetch('/api/stats'),
          fetch('/api/history')
        ]);
        const sData = await sRes.json();
        const hData = await hRes.json();
        
        setStats(sData);
        setHistory(hData);
      } catch (err) {
        toast.error("Failed to load admin stats");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [isAdmin, navigate]);

  const downloadReport = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + "Date,Total Cases,Resolved\n"
      + history.map(h => `${h.date},${h.cases},${h.resolved}`).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "civiccare_report.csv");
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast.success("Report downloaded");
  };

  const pieData = [
    { name: 'Water Supply', value: 400 },
    { name: 'Roads', value: 300 },
    { name: 'Sanitation', value: 300 },
    { name: 'Lighting', value: 200 }
  ];
  const COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b'];

  return (
    <Layout>
      <div className="px-6 pt-12 pb-32 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Shield size={16} className="text-red-500" />
              <p className="text-[10px] font-bold text-red-500 uppercase tracking-wider">Command Center</p>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Admin Overview</h1>
          </div>
          <div className="flex gap-3">
            <button onClick={() => navigate('/complaints')} className="btn-secondary !py-2.5 !px-4 !text-xs flex items-center gap-2">
              <Filter size={14} /> All Complaints
            </button>
            <button onClick={downloadReport} className="btn-primary !py-2.5 !px-4 !text-xs flex items-center gap-2">
              <Download size={14} /> Export CSV
            </button>
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Cases', value: stats.totalComplaints, icon: FileText, color: 'text-white' },
            { label: 'Resolution Rate', value: stats.totalComplaints ? Math.round((stats.resolved/stats.totalComplaints)*100)+'%' : '0%', icon: CheckCircle2, color: 'text-emerald-400' },
            { label: 'Active Issues', value: stats.inProgress, icon: AlertTriangle, color: 'text-orange-400' },
            { label: 'Avg Resolution Time', value: stats.avgResponse, icon: Clock, color: 'text-blue-400' },
          ].map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="kpi-card group"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-9 h-9 rounded-xl bg-white/[0.05] flex items-center justify-center">
                  <s.icon size={16} className={`${s.color}`} />
                </div>
                <ArrowUpRight size={14} className="text-emerald-400" />
              </div>
              <p className="text-3xl font-black text-white mb-1 tracking-tight">{s.value}</p>
              <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{s.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="lg:col-span-2 glass-morph rounded-3xl p-6 relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="section-title"><TrendingUp size={14} className="text-red-500" /> Volume Trends</h3>
            </div>
            <div className="h-[300px] w-full">
              <ResponsiveContainer>
                <AreaChart data={history}>
                  <defs>
                    <linearGradient id="colorCasesA" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#dc2626" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#dc2626" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorResolvedA" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#475569', fontSize: 10, fontWeight: 600}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#475569', fontSize: 10, fontWeight: 600}} dx={-10} />
                  <Tooltip contentStyle={{ background: '#0a0a0f', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', fontSize: '11px' }} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', color: '#94a3b8' }} />
                  <Area type="monotone" name="Total Reported" dataKey="cases" stroke="#dc2626" strokeWidth={2.5} fillOpacity={1} fill="url(#colorCasesA)" />
                  <Area type="monotone" name="Resolved" dataKey="resolved" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorResolvedA)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* Category Distribution */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="glass-card rounded-3xl p-6"
          >
            <h3 className="section-title mb-6"><Activity size={14} className="text-red-500" /> By Category</h3>
            <div className="h-[200px] w-full">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value" stroke="none">
                    {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#0a0a0f', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-4">
              {pieData.map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span className="text-[10px] text-slate-400 font-medium">{entry.name}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </Layout>
  );
}
