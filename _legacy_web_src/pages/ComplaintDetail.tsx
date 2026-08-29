import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { Layout } from '../components/Layout';
import { ArrowLeft, MapPin, Calendar, Clock, CheckCircle2, AlertTriangle, XCircle, User, Phone, Shield, Send, Trash2, Camera, FileText, Sparkles, Activity, History, Zap } from 'lucide-react';
import { toast } from 'sonner';

const STATUS_STYLE: Record<string, { color: string; icon: React.ReactNode; bg: string }> = {
  'Pending':     { color: 'text-amber-400', bg: 'bg-amber-400/10 border-amber-400/20', icon: <AlertTriangle size={14} /> },
  'In Progress': { color: 'text-red-400',   bg: 'bg-red-400/10 border-red-400/20',     icon: <Clock size={14} /> },
  'Resolved':    { color: 'text-emerald-400', bg: 'bg-emerald-400/10 border-emerald-400/20', icon: <CheckCircle2 size={14} /> },
  'Rejected':    { color: 'text-slate-500', bg: 'bg-slate-500/10 border-slate-500/20',   icon: <XCircle size={14} /> },
};

export function ComplaintDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const [complaint, setComplaint] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [newUpdate, setNewUpdate] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await apiFetch(`/complaints/${id}`);
        setComplaint(data);
      } catch (err) {
        toast.error("SYNCHRONIZATION ERROR: Neural log retrieval failed");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const updateStatus = async (status: string) => {
    setUpdating(true);
    const promise = (async () => {
        await apiFetch(`/complaints/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status, message: `System status synchronized to ${status}` }),
        });
        const updated = await apiFetch(`/complaints/${id}`);
        setComplaint(updated);
    })();

    toast.promise(promise, {
      loading: 'Updating neural records...',
      success: `Status synchronized to ${status}`,
      error: 'Synchronization failed',
    });

    try { await promise; } finally { setUpdating(false); }
  };

  const addUpdate = async () => {
    if (!newUpdate.trim()) return;
    setUpdating(true);
    const promise = (async () => {
        await apiFetch(`/complaints/${id}/updates`, {
            method: 'POST',
            body: JSON.stringify({ message: newUpdate }),
        });
        const updated = await apiFetch(`/complaints/${id}`);
        setComplaint(updated);
        setNewUpdate('');
    })();

    toast.promise(promise, {
      loading: 'Logging intelligence update...',
      success: 'Audit log updated successfully',
      error: 'Log entry failed',
    });

    try { await promise; } finally { setUpdating(false); }
  };

  if (loading) return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center relative bg-mesh">
      <div className="w-12 h-12 border-2 border-red-500/30 border-t-red-600 rounded-full animate-spin" />
    </div>
  );

  if (!complaint) return (
    <Layout showNav={false} className="flex flex-col items-center justify-center p-8">
      <XCircle size={64} className="text-red-500/20 mb-6" />
      <h2 className="text-2xl font-black text-white uppercase tracking-widest mb-2">Record Corrupted</h2>
      <p className="text-slate-500 font-medium uppercase tracking-[0.2em] text-[10px] mb-8">Intelligence sequence unavailable</p>
      <button onClick={() => navigate(-1)} className="px-10 py-4 bg-red-600 text-white font-black rounded-2xl uppercase tracking-[0.3em] text-[10px] shadow-lg">Return Terminal</button>
    </Layout>
  );

  const st = STATUS_STYLE[complaint.status] || STATUS_STYLE['Pending'];

  return (
    <Layout>
      {/* Header Area */}
      <div className="px-6 pt-12 pb-6 flex items-center justify-between sticky top-0 bg-[#050505]/40 backdrop-blur-xl z-20 border-b border-white/5">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-3 rounded-xl glass-card text-slate-400 hover:text-white transition-all">
            <ArrowLeft size={18} />
          </button>
          <div>
            <span className="text-[9px] font-black text-slate-600 uppercase tracking-[0.3em] block mb-0.5">Neural Audit Log</span>
            <h1 className="text-lg font-black text-white tracking-tight uppercase leading-none">Case ID: {complaint.id.slice(0,12).toUpperCase()}</h1>
          </div>
        </div>
        <span className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider border ${st.bg} ${st.color} spatial-shadow`}>
          {st.icon} {complaint.status}
        </span>
      </div>

      <div className="px-6 max-w-5xl mx-auto py-10 space-y-10 pb-32">
        
        {/* Core Intelligence Matrix */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {/* Primary Details */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="glass-morph rounded-[40px] p-10 spatial-shadow border-white/5 space-y-8 relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/5 blur-[100px] -mr-32 -mt-32" />
              
              <div className="flex items-center justify-between relative z-10">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-red-500 shadow-inner">
                    <FileText size={24} />
                  </div>
                  <h3 className="text-2xl font-black text-white uppercase tracking-tight">{complaint.category}</h3>
                </div>
                <div className="text-right">
                  <p className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em] mb-1">Enlisted On</p>
                  <p className="text-xs font-bold font-mono text-slate-300">{new Date(complaint.createdAt).toLocaleString()}</p>
                </div>
              </div>
              
              <div className="p-8 bg-white/[0.02] rounded-[32px] border border-white/5 relative z-10">
                <p className="text-base text-slate-300 leading-relaxed font-medium italic">"{complaint.description}"</p>
              </div>

              <div className="grid grid-cols-2 gap-6 relative z-10">
                <div className="glass-card rounded-[24px] p-6 flex items-center gap-5">
                  <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-slate-500">
                    <MapPin size={24} />
                  </div>
                  <div>
                    <p className="text-[9px] font-black text-slate-600 uppercase tracking-[0.3em] mb-1">Geospatial Sector</p>
                    <p className="text-sm font-black text-slate-300 uppercase tracking-tighter">{complaint.location}</p>
                  </div>
                </div>
                <div className="glass-card rounded-[24px] p-6 flex items-center gap-5">
                  <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-slate-500">
                    <Shield size={24} />
                  </div>
                  <div>
                    <p className="text-[9px] font-black text-slate-600 uppercase tracking-[0.3em] mb-1">Assigned Division</p>
                    <p className="text-sm font-black text-slate-300 uppercase tracking-tighter">WARD_SEC_{complaint.ward}</p>
                  </div>
                </div>
              </div>

              {/* Holographic Verification QR (Mock) */}
              <div className="mt-8 pt-8 border-t border-white/5 flex items-center justify-between px-2">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-white p-2 rounded-xl opacity-20 hover:opacity-100 transition-opacity cursor-crosshair">
                    <div className="w-full h-full bg-[url('https://www.qr-code-generator.com/wp-content/themes/qr/new_structure/markets/core_market/generator/dist/generator/assets/images/website_qr_code.png')] bg-cover opacity-80" />
                  </div>
                  <div>
                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em]">Record Verification</p>
                    <p className="text-[8px] font-bold text-emerald-500/60 uppercase tracking-widest mt-1">Status: Authenticated on Chain</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em] mb-1">Urgency Index</p>
                  <p className={`text-xs font-black uppercase tracking-tighter ${complaint.priority === 'High' ? 'text-red-500' : 'text-amber-500'}`}>{complaint.priority || 'Medium'} Assessment</p>
                </div>
              </div>
            </motion.div>

            {/* Neural Evolution Timeline */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="glass-morph rounded-[40px] p-10 spatial-shadow border-white/5"
            >
              <h3 className="text-[10px] font-black text-slate-500 tracking-[0.4em] uppercase mb-10 flex items-center gap-3">
                <History size={16} className="text-red-500" /> Neural Evolution Archive
              </h3>
              <div className="space-y-10 relative">
                <div className="absolute left-[23px] top-2 bottom-2 w-px bg-white/5" />
                {complaint.updates?.map((up: any, i: number) => (
                  <div key={i} className="relative pl-16">
                    <div className="absolute left-0 top-1 w-12 h-12 rounded-full bg-[#050505] border border-white/10 flex items-center justify-center spatial-shadow">
                      <div className="w-2.5 h-2.5 rounded-full bg-red-600 shadow-[0_0_12px_rgba(220,38,38,0.6)]" />
                    </div>
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-2">{new Date(up.time).toLocaleString()} · SEC_LOG_{i}</p>
                    <div className="text-sm font-medium text-slate-300 bg-white/[0.02] p-6 rounded-[24px] border border-white/5">
                      {up.message}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Operator Feed */}
          <div className="space-y-8">
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
              className="glass-morph rounded-[40px] p-8 spatial-shadow border-white/5"
            >
              <h3 className="text-[10px] font-black text-slate-500 tracking-[0.4em] uppercase mb-8 flex items-center gap-3">
                <User size={14} className="text-red-500" /> Reporter Registry
              </h3>
              <div className="space-y-6">
                <div className="flex items-center gap-5 p-4 rounded-[28px] bg-white/[0.02] border border-white/5">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-600 to-rose-700 flex items-center justify-center text-2xl font-black text-white uppercase shadow-xl border border-white/10">
                    {complaint.name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-base font-black text-white tracking-tight uppercase">{complaint.name}</p>
                    <p className="text-[9px] font-black text-slate-600 uppercase tracking-[0.3em] mt-0.5">Community Reporter</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 px-6 py-4 rounded-[20px] glass-card text-xs font-bold text-slate-400">
                  <Phone size={18} className="text-slate-600" /> {complaint.phone || 'COMMS_OFFLINE'}
                </div>
              </div>
            </motion.div>

            {isAdmin && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}
                className="glass-morph rounded-[40px] p-8 spatial-shadow border-red-500/5 space-y-8 relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-red-600/5 blur-3xl -mr-12 -mt-12" />
                <h3 className="text-[10px] font-black text-red-500 tracking-[0.4em] uppercase mb-2 flex items-center gap-3">
                  <Shield size={14} /> Root Override Terminal
                </h3>
                
                <div className="grid grid-cols-2 gap-3 relative z-10">
                  {['Pending', 'In Progress', 'Resolved', 'Rejected'].map(s => (
                    <button key={s} onClick={() => updateStatus(s)} disabled={updating}
                      className={`py-4 rounded-2xl text-[9px] font-black tracking-[0.3em] uppercase border transition-all ${complaint.status === s ? 'bg-red-600 text-white border-red-500 shadow-[0_10px_20px_rgba(220,38,38,0.2)]' : 'glass-card text-slate-500 border-white/5 hover:text-slate-300'}`}>
                      {s}
                    </button>
                  ))}
                </div>

                <div className="space-y-4 pt-6 border-t border-white/5 relative z-10">
                  <label className="text-[9px] font-black text-slate-600 uppercase tracking-[0.4em] block ml-1">Archive Entry</label>
                  <textarea value={newUpdate} onChange={e => setNewUpdate(e.target.value)} rows={4}
                    placeholder="Input neural update..."
                    className="w-full px-5 py-4 bg-white/[0.03] border border-white/10 rounded-2xl text-white placeholder-slate-700 focus:outline-none focus:border-red-500/50 transition-all text-xs font-bold uppercase tracking-widest resize-none" />
                  <button onClick={addUpdate} disabled={updating || !newUpdate.trim()}
                    className="w-full py-4 bg-white/5 text-white font-black text-[9px] tracking-[0.4em] uppercase rounded-2xl hover:bg-white/10 transition-all flex items-center justify-center gap-3 border border-white/5"
                  >
                    <Zap size={14} className="text-red-500" /> Synchronize Log
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
