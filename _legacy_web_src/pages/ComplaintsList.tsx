import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../utils/api';
import { toast } from 'sonner';
import {
  Search, Filter, MapPin, Clock, ArrowRight, Activity, AlertTriangle,
  CheckCircle2, XCircle, ChevronDown, ListFilter
} from 'lucide-react';

interface Complaint { id: string; category: string; location: string; status: string; createdAt: string; description: string; priority: string; }

const STATUS_STYLE: Record<string, { badge: string, icon: any }> = {
  'Pending':     { badge: 'badge-pending', icon: AlertTriangle },
  'In Progress': { badge: 'badge-progress', icon: Clock },
  'Resolved':    { badge: 'badge-resolved', icon: CheckCircle2 },
  'Rejected':    { badge: 'badge-rejected', icon: XCircle },
};

const PRIORITY_STYLE: Record<string, string> = {
  'Critical': 'priority-critical',
  'High':     'priority-high',
  'Medium':   'priority-medium',
  'Low':      'priority-low',
};

export function ComplaintsList() {
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const fetchComplaints = async () => {
      try {
        const data = await apiFetch(isAdmin ? '/complaints' : `/complaints?userId=${user?.id}`);
        setComplaints(data);
        setLoading(false);
      } catch (error) {
        console.error('Failed to fetch complaints', error);
        toast.error('Failed to load complaints');
        setLoading(false);
      }
    };
    fetchComplaints();
  }, [user, isAdmin]);

  const filtered = complaints.filter(c => {
    const matchesSearch = [c.category, c.description, c.location].some(f => 
      f?.toLowerCase().includes(search.toLowerCase())
    );
    const matchesFilter = filter === 'All' || c.status === filter;
    return matchesSearch && matchesFilter;
  });

  return (
    <Layout>
      <div className="px-6 pt-12 pb-32 max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight">{isAdmin ? 'All Complaints' : 'My Complaints'}</h1>
            <p className="text-xs text-slate-500 mt-0.5">{filtered.length} active records found</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600/20 to-rose-600/20 flex items-center justify-center">
            <Activity size={20} className="text-red-500" />
          </div>
        </div>

        {/* Search & Filter */}
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search issues, locations..."
              className="input-field !pl-10"
            />
          </div>
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${
              showFilters ? 'bg-red-500 text-white shadow-glow-sm' : 'glass-card text-slate-400'
            }`}
          >
            <ListFilter size={18} />
          </button>
        </div>

        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="flex gap-2 pb-2 overflow-x-auto no-scrollbar">
                {['All', 'Pending', 'In Progress', 'Resolved', 'Rejected'].map(status => (
                  <button
                    key={status}
                    onClick={() => setFilter(status)}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                      filter === status 
                        ? 'bg-red-500/10 border-red-500/30 text-red-400 shadow-glow-sm' 
                        : 'bg-white/[0.02] border-white/[0.06] text-slate-400 hover:text-white'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* List */}
        <div className="space-y-4">
          {loading ? (
            [1,2,3,4].map(i => <div key={i} className="h-32 rounded-3xl glass-card shimmer" />)
          ) : filtered.length === 0 ? (
            <div className="glass-card rounded-3xl p-12 text-center">
              <Search size={32} className="text-slate-600 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-white mb-2">No complaints found</h3>
              <p className="text-sm text-slate-500">Try adjusting your filters or search terms.</p>
            </div>
          ) : (
            filtered.map((c, i) => {
              const st = STATUS_STYLE[c.status] || STATUS_STYLE['Pending'];
              const prDot = PRIORITY_STYLE[c.priority || 'Medium'] || PRIORITY_STYLE['Medium'];
              
              return (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => navigate(`/complaints/${encodeURIComponent(c.id)}`)}
                  className="glass-card rounded-3xl p-5 cursor-pointer group"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={prDot} />
                      <h3 className="text-sm font-bold text-white group-hover:text-red-400 transition-colors">{c.category}</h3>
                    </div>
                    <span className={`${st.badge}`}>
                      <st.icon size={12} /> {c.status}
                    </span>
                  </div>
                  
                  <p className="text-sm text-slate-400 line-clamp-2 mb-4 group-hover:text-slate-300 transition-colors">
                    {c.description}
                  </p>
                  
                  <div className="flex items-center justify-between border-t border-white/5 pt-4">
                    <div className="flex items-center gap-5 text-[11px] font-medium text-slate-500">
                      <span className="flex items-center gap-1.5"><MapPin size={12} /> {c.location}</span>
                      <span className="flex items-center gap-1.5"><Clock size={12} /> {new Date(c.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-white/[0.04] flex items-center justify-center text-slate-400 group-hover:bg-red-500/10 group-hover:text-red-500 transition-all">
                      <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      </div>
    </Layout>
  );
}
