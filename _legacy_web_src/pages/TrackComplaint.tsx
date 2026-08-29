import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Layout } from '../components/Layout';
import {
  ArrowLeft, Clock, CheckCircle2, AlertTriangle, 
  MapPin, Flame, Calendar, Image as ImageIcon, Check, Loader2, Navigation,
  XCircle, Shield
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../utils/api';
import { toast } from 'sonner';

interface Complaint {
  id: string; category: string; description: string;
  location: string; status: string; priority: string;
  department?: string; estimatedResolution?: string;
  createdAt: string; name?: string; phone?: string;
  duplicateOf?: string;
  timeline?: { status: string; timestamp: string; note: string }[];
}

const STATUS_STYLE: Record<string, { badge: string, icon: any, color: string }> = {
  'Pending':     { badge: 'badge-pending', icon: AlertTriangle, color: 'text-amber-400' },
  'In Progress': { badge: 'badge-progress', icon: Clock, color: 'text-blue-400' },
  'Resolved':    { badge: 'badge-resolved', icon: CheckCircle2, color: 'text-emerald-400' },
  'Rejected':    { badge: 'badge-rejected', icon: XCircle, color: 'text-slate-400' },
};

export function TrackComplaint() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const fetchComplaint = async () => {
      try {
        const data = await apiFetch(`/complaints/${id}`);
        setComplaint(data);
      } catch (err) {
        toast.error("Failed to load complaint details");
        navigate('/complaints');
      } finally {
        setLoading(false);
      }
    };
    fetchComplaint();
  }, [id, navigate]);

  const handleStatusUpdate = async (newStatus: string) => {
    setActionLoading(true);
    try {
      const data = await apiFetch(`/complaints/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      setComplaint(data);
  
      toast.success(`Status updated to ${newStatus}`);
    } catch (err) {
      toast.error("Failed to update status");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading || !complaint) {
    return (
      <Layout>
        <div className="h-screen flex items-center justify-center">
          <Loader2 size={32} className="text-red-500 animate-spin" />
        </div>
      </Layout>
    );
  }

  const st = STATUS_STYLE[complaint.status] || STATUS_STYLE['Pending'];

  // Mock timeline if backend doesn't provide it yet
  const timeline = complaint.timeline || [
    { status: 'Pending', timestamp: complaint.createdAt, note: 'Complaint registered by citizen.' },
    ...(complaint.status !== 'Pending' ? [{ status: 'In Progress', timestamp: new Date(Date.now() - 86400000).toISOString(), note: 'Assigned to Ward Officer.' }] : []),
    ...(complaint.status === 'Resolved' ? [{ status: 'Resolved', timestamp: new Date().toISOString(), note: 'Issue fixed and verified.' }] : []),
    ...(complaint.status === 'Rejected' ? [{ status: 'Rejected', timestamp: new Date().toISOString(), note: 'Duplicate or invalid complaint.' }] : []),
  ];

  return (
    <Layout>
      <div className="px-6 pt-12 pb-32 max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate(-1)} className="w-11 h-11 rounded-2xl glass-card flex items-center justify-center text-slate-400 hover:text-white transition-all">
              <ArrowLeft size={18} />
            </button>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-0.5">Ticket #{id?.slice(0, 8)}</p>
              <h1 className="text-xl font-black text-white tracking-tight">{complaint.category}</h1>
            </div>
          </div>
          <span className={`${st.badge} !px-4 !py-2`}>
            <st.icon size={12} /> {complaint.status}
          </span>
        </div>

        {/* Main Details Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-morph rounded-3xl p-6 sm:p-8 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/5 blur-[100px] -mr-32 -mt-32 pointer-events-none" />
          
          <div className="space-y-6 relative z-10">
            {complaint.duplicateOf && (
              <div className="rounded-3xl border border-amber-500/15 bg-amber-500/10 p-4 text-sm font-bold text-amber-200">
                Potential duplicate detected of ticket <span className="text-white">{complaint.duplicateOf}</span>. The issue is still recorded for review and department routing.
              </div>
            )}
            <div className="flex flex-wrap gap-3">
              <div className="glass-card px-4 py-2 rounded-xl flex items-center gap-2 text-xs font-bold text-white border-white/5">
                <Flame size={14} className={complaint.priority === 'Critical' ? 'text-red-500' : 'text-orange-400'} />
                {complaint.priority || 'Medium'} Priority
              </div>
              <div className="glass-card px-4 py-2 rounded-xl flex items-center gap-2 text-xs font-semibold text-slate-300 border-white/5">
                <Calendar size={14} className="text-slate-500" />
                {new Date(complaint.createdAt).toLocaleDateString()}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Description</h3>
              <p className="text-sm text-slate-300 leading-relaxed bg-white/[0.02] p-4 rounded-2xl border border-white/5">
                {complaint.description}
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5"><MapPin size={12} /> Location</h3>
                <div className="glass-card p-4 rounded-2xl flex items-center justify-between group cursor-pointer">
                  <span className="text-xs font-medium text-white truncate pr-4">{complaint.location}</span>
                  <Navigation size={14} className="text-slate-500 group-hover:text-sky-400 transition-colors shrink-0" />
                </div>
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5"><Shield size={12} /> Department</h3>
                <div className="glass-card p-4 rounded-2xl flex items-center justify-between group">
                  <span className="text-xs font-medium text-white truncate pr-4">{complaint.department || 'Municipal Services'}</span>
                  <Shield size={14} className="text-slate-500" />
                </div>
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5"><ImageIcon size={12} /> Evidence</h3>
                <div className="glass-card p-4 rounded-2xl border-dashed border-white/10 flex flex-col items-center justify-center text-center">
                  <p className="text-xs font-medium text-slate-500">No media attached</p>
                </div>
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5"><Clock size={12} /> ETA</h3>
                <div className="glass-card p-4 rounded-2xl flex items-center justify-between group">
                  <span className="text-xs font-medium text-white">{complaint.estimatedResolution || 'TBD'}</span>
                  <Clock size={14} className="text-slate-500" />
                </div>
              </div>
            </div>

            {isAdmin && (
              <div className="pt-6 border-t border-white/5 space-y-3">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5"><Shield size={12} /> Admin Actions</h3>
                <div className="flex flex-wrap gap-3">
                  {['In Progress', 'Resolved', 'Rejected'].map(s => (
                    <button
                      key={s}
                      disabled={actionLoading || complaint.status === s}
                      onClick={() => handleStatusUpdate(s)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50 ${
                        complaint.status === s ? 'bg-white/10 text-white cursor-not-allowed' : 'btn-secondary'
                      }`}
                    >
                      {actionLoading && complaint.status !== s ? <Loader2 size={14} className="animate-spin inline mr-1" /> : null}
                      Mark {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.div>

        {/* Timeline */}
        <div className="space-y-4">
          <h2 className="section-title"><Clock size={14} className="text-red-500" /> Resolution Timeline</h2>
          
          <div className="glass-card rounded-3xl p-6 sm:p-8 relative">
            <div className="timeline-line" />
            
            <div className="space-y-8 relative z-10">
              {timeline.map((event, i) => {
                const est = STATUS_STYLE[event.status] || STATUS_STYLE['Pending'];
                const isLast = i === timeline.length - 1;
                
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="relative pl-10"
                  >
                    <div className={`absolute left-0 top-0 w-10 h-10 -ml-[19px] rounded-full bg-[#0a0a0f] border-2 border-[#0a0a0f] flex items-center justify-center z-10 ${isLast ? 'shadow-[0_0_15px_rgba(220,38,38,0.3)]' : ''}`}>
                      <div className={`w-8 h-8 rounded-full ${est.badge.replace('badge-', 'bg-').replace('-400', '-500/20')} flex items-center justify-center`}>
                        <est.icon size={14} className={est.color} />
                      </div>
                    </div>
                    
                    <div>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-1 gap-1">
                        <h4 className="text-sm font-bold text-white">{event.status}</h4>
                        <span className="text-[10px] font-medium text-slate-500">{new Date(event.timestamp).toLocaleString()}</span>
                      </div>
                      <p className="text-xs text-slate-400">{event.note}</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
