import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { MapPin, Navigation, Eye, Compass, Filter, Sparkles, Clock, AlertTriangle, ChevronRight, Crosshair, HelpCircle, Activity } from 'lucide-react';
import { toast } from 'sonner';

interface MapNode {
  id: string;
  category: string;
  location: string;
  status: string;
  priority: 'High' | 'Medium' | 'Low';
  desc: string;
  x: number; // percentage coordinate on map canvas
  y: number;
}

const CATEGORY_ICONS: Record<string, string> = {
  'Water Supply': '💧',
  'Street Lighting': '💡',
  'Sanitation & Waste': '🧹',
  'Road & Infrastructure': '🛠️',
  'Public Health': '🩺',
  'Other': '❓',
};

export function MapView() {
  const navigate = useNavigate();
  const [selectedNode, setSelectedNode] = useState<MapNode | null>(null);
  const [filter, setFilter] = useState<string>('All');
  const [gpsActive, setGpsActive] = useState(false);
  const [userPos, setUserPos] = useState({ x: 30, y: 75 }); // Operator initial position
  const [scanning, setScanning] = useState(true);

  // In-memory geocoded complaints aligned with the backend
  const initialNodes: MapNode[] = [
    { id: 'CC2024/00045', category: 'Water Supply', location: 'MG Road, City Sector 07', status: 'In Progress', priority: 'High', desc: 'Water leaking on the road near the main gate which is causing traffic and wastage.', x: 45, y: 35 },
    { id: 'CC2024/00046', category: 'Street Lighting', location: 'Park Street, City Sector 07', status: 'Resolved', priority: 'Medium', desc: 'Street light not working for over a week near Park Street.', x: 72, y: 22 },
    { id: 'CC2024/00047', category: 'Sanitation & Waste', location: 'Sector 12, City Center', status: 'In Progress', priority: 'High', desc: 'Garbage overflow at Sector 12 main road for 3 days.', x: 55, y: 62 },
    { id: 'CC2024/00048', category: 'Road & Infrastructure', location: 'Ring Road, Sector 12', status: 'Rejected', priority: 'Low', desc: 'Road damage and potholes on Ring Road causing accidents.', x: 22, y: 50 },
    { id: 'CC2024/00049', category: 'Road & Infrastructure', location: 'Gandhi Nagar Crossroads', status: 'Pending', priority: 'High', desc: 'Deep pothole at main junction causing active traffic congestion.', x: 60, y: 48 },
  ];

  const categories = ['All', 'Water Supply', 'Street Lighting', 'Sanitation & Waste', 'Road & Infrastructure'];

  const filteredNodes = filter === 'All' 
    ? initialNodes 
    : initialNodes.filter(node => node.category === filter);

  useEffect(() => {
    const timer = setTimeout(() => setScanning(false), 1200);
    return () => clearTimeout(timer);
  }, []);

  const handleNodeSelect = (node: MapNode) => {
    setSelectedNode(node);
    if (gpsActive) {
      toast.success(`Navigation link computed to Sector Node ${node.id.slice(-5)}`, {
        description: `Path distance: 1.4 km | Direct GPS Link`
      });
    }
  };

  const triggerGpsRoute = () => {
    if (!selectedNode) {
      toast.error("Please select a target sector node on the map matrix");
      return;
    }
    setGpsActive(!gpsActive);
    if (!gpsActive) {
      toast.success("Holographic GPS Navigation Sync Activated!", {
        description: "Optimal walking path traced to selected target coordinates."
      });
    }
  };

  return (
    <Layout>
      <div className="relative h-[calc(100vh-80px)] overflow-hidden flex flex-col">
        {/* Header Overlay */}
        <div className="absolute top-12 left-6 right-6 z-20 pointer-events-none flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1 bg-[#050505]/60 backdrop-blur-md p-4 rounded-2xl border border-white/5 pointer-events-auto">
              <div className="flex items-center gap-2">
                <Compass className="text-red-500 animate-spin w-4 h-4" />
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Hologram Map Matrix</span>
              </div>
              <h1 className="text-xl font-black text-white uppercase tracking-tight leading-none">Spatial Tracker</h1>
            </div>
            
            <button 
              onClick={() => {
                setUserPos({ x: 30 + Math.floor(Math.random()*15), y: 65 + Math.floor(Math.random()*15) });
                toast.info("Operator geo-position updated");
              }}
              className="w-12 h-12 rounded-2xl glass-card flex items-center justify-center text-red-500 hover:text-white transition-all pointer-events-auto border border-white/5 spatial-shadow"
            >
              <Crosshair size={20} className="animate-pulse" />
            </button>
          </div>

          {/* Filter Bar */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar pointer-events-auto pb-2">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={`px-4 py-2 text-[9px] font-black uppercase tracking-wider rounded-xl border transition-all shrink-0 ${
                  filter === cat 
                    ? 'bg-red-600 border-red-500 text-white shadow-lg' 
                    : 'glass-card text-slate-400 border-white/5 hover:text-slate-200'
                }`}
              >
                {cat === 'All' ? '🌐 All' : `${CATEGORY_ICONS[cat] || ''} ${cat}`}
              </button>
            ))}
          </div>
        </div>

        {/* Map Canvas Box */}
        <div className="flex-1 w-full relative bg-[#030303] overflow-hidden select-none">
          {/* Scanning Sweep Line */}
          <AnimatePresence>
            {scanning && (
              <motion.div
                initial={{ top: '0%' }}
                animate={{ top: '100%' }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.2, ease: "easeInOut" }}
                className="absolute left-0 right-0 h-0.5 bg-red-500/80 shadow-[0_0_20px_#dc2626] z-10 pointer-events-none"
              />
            )}
          </AnimatePresence>

          {/* Radar Sweep Grid Background */}
          <div className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(220, 38, 38, 0.25) 1.5px, transparent 0)',
              backgroundSize: '32px 32px'
            }}
          />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none" />

          {/* Animated concentric scanning signals */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-10">
            <div className="w-[500px] h-[500px] rounded-full border-2 border-dashed border-red-500 animate-[spin_40s_linear_infinite]" />
            <div className="absolute w-[350px] h-[350px] rounded-full border border-dotted border-red-500 animate-[spin_20s_linear_infinite]" />
          </div>

          {/* SVG Connection Path Drawing */}
          {gpsActive && selectedNode && (
            <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
              <defs>
                <linearGradient id="gpsGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#dc2626" stopOpacity="0.8" />
                </linearGradient>
              </defs>
              <motion.path
                d={`M ${(userPos.x / 100) * window.innerWidth}, ${(userPos.y / 100) * window.innerHeight} 
                    Q ${((userPos.x + selectedNode.x) / 200) * window.innerWidth + 50}, ${((userPos.y + selectedNode.y) / 200) * window.innerHeight - 80} 
                    ${(selectedNode.x / 100) * window.innerWidth}, ${(selectedNode.y / 100) * window.innerHeight}`}
                fill="none"
                stroke="url(#gpsGrad)"
                strokeWidth="4"
                strokeDasharray="8,6"
                initial={{ strokeDashoffset: 100 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
              />
            </svg>
          )}

          {/* Operator Current Geo-Position Node */}
          <div 
            style={{ left: `${userPos.x}%`, top: `${userPos.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center justify-center"
          >
            <span className="px-2 py-0.5 rounded bg-blue-600 text-white font-mono text-[7px] font-black uppercase tracking-widest mb-1.5 shadow-[0_0_8px_#3b82f6]">OPERATOR</span>
            <div className="relative">
              <div className="w-4 h-4 bg-blue-500 rounded-full animate-ping absolute -inset-1 opacity-45" />
              <div className="w-4 h-4 bg-blue-500 rounded-full border-2 border-white shadow-[0_0_12px_#3b82f6]" />
            </div>
          </div>

          {/* Interactive Report Pin Nodes */}
          {filteredNodes.map(node => {
            const active = selectedNode?.id === node.id;
            return (
              <motion.button
                key={node.id}
                style={{ left: `${node.x}%`, top: `${node.y}%` }}
                onClick={() => handleNodeSelect(node)}
                whileHover={{ scale: 1.2 }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center group focus:outline-none"
              >
                {/* Micro Label */}
                <span className={`px-2 py-0.5 rounded text-[7px] font-black uppercase tracking-widest mb-1 shadow-md border transition-all ${
                  active 
                    ? 'bg-red-600 text-white border-red-500' 
                    : 'bg-[#0f0f0f]/90 text-slate-300 border-white/5 group-hover:text-white'
                }`}>
                  {CATEGORY_ICONS[node.category]} {node.id.slice(-5)}
                </span>
                
                {/* Dynamic Marker Dot */}
                <div className="relative flex items-center justify-center">
                  <div className={`w-6 h-6 rounded-full absolute -inset-1 opacity-20 animate-ping ${
                    node.status === 'Resolved' ? 'bg-emerald-500' : node.status === 'Rejected' ? 'bg-slate-500' : 'bg-red-500'
                  }`} />
                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center text-[7px] font-black shadow-lg transition-all ${
                    active 
                      ? 'bg-white border-red-500 scale-110 shadow-[0_0_15px_#dc2626]' 
                      : node.status === 'Resolved'
                        ? 'bg-[#0f0f0f] border-emerald-500 text-emerald-400'
                        : 'bg-[#0f0f0f] border-red-500 text-red-500'
                  }`}>
                    {active && <span className="w-1.5 h-1.5 bg-red-600 rounded-full" />}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Dynamic GPS Navigation Turn Panel */}
        <AnimatePresence>
          {gpsActive && selectedNode && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="absolute top-44 left-6 right-6 z-20 pointer-events-none"
            >
              <div className="glass-morph rounded-2xl p-5 border-blue-500/20 spatial-shadow flex items-center gap-4 bg-black/80 max-w-sm mx-auto pointer-events-auto">
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                  <Navigation size={20} className="rotate-45" />
                </div>
                <div>
                  <p className="text-[8px] font-black text-blue-400 uppercase tracking-widest mb-0.5">GPS Navigation Active</p>
                  <p className="text-xs font-black text-white uppercase tracking-tighter">Turn left on Sector Avenue in 200m</p>
                  <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mt-1">1.4 km · 4 min remaining</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Drawer Details Overlay */}
        <AnimatePresence>
          {selectedNode && (
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: "spring", bounce: 0.1, duration: 0.6 }}
              className="absolute bottom-24 left-0 right-0 z-30 px-6 pointer-events-none"
            >
              <div className="glass-morph rounded-t-[36px] rounded-b-[24px] p-8 border-t border-white/10 spatial-shadow bg-black/90 pointer-events-auto max-w-lg mx-auto relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/[0.03] blur-2xl -mr-12 -mt-12" />
                
                {/* Pull handle */}
                <div className="w-12 h-1 bg-white/10 rounded-full mx-auto mb-6" />

                <div className="flex items-center justify-between mb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-slate-500 font-bold uppercase tracking-widest">{selectedNode.id}</span>
                      <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${
                        selectedNode.priority === 'High' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                      }`}>
                        {selectedNode.priority} Priority
                      </span>
                    </div>
                    <h3 className="text-xl font-black text-white uppercase tracking-tight">{CATEGORY_ICONS[selectedNode.category]} {selectedNode.category}</h3>
                  </div>
                  
                  <button 
                    onClick={() => setSelectedNode(null)}
                    className="w-8 h-8 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center text-slate-500 hover:text-white transition-all text-xs font-black"
                  >
                    ✕
                  </button>
                </div>

                <p className="text-sm font-medium text-slate-300 leading-relaxed italic mb-6">
                  "{selectedNode.desc}"
                </p>

                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="glass-card rounded-xl p-4">
                    <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest block mb-1">Geospatial Target</span>
                    <p className="text-xs font-bold text-slate-300 truncate uppercase">{selectedNode.location}</p>
                  </div>
                  <div className="glass-card rounded-xl p-4">
                    <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest block mb-1">Current Sync Status</span>
                    <p className="text-xs font-bold text-red-400 uppercase tracking-widest">{selectedNode.status}</p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <button 
                    onClick={triggerGpsRoute}
                    className={`flex-1 py-4 font-black text-xs tracking-widest uppercase rounded-2xl flex items-center justify-center gap-2 transition-all ${
                      gpsActive 
                        ? 'bg-blue-600 text-white shadow-[0_0_15px_#3b82f6]' 
                        : 'glass-morph text-white border-white/10 hover:bg-white/5'
                    }`}
                  >
                    <Navigation size={14} className="rotate-45" />
                    {gpsActive ? 'Disable Path' : 'Trace Optimal Path'}
                  </button>
                  
                  <button 
                    onClick={() => navigate(`/complaints/${encodeURIComponent(selectedNode.id)}`)}
                    className="py-4 px-6 bg-gradient-to-r from-red-600 to-rose-700 text-white font-black text-xs tracking-widest uppercase rounded-2xl flex items-center justify-center gap-1 shadow-lg"
                  >
                    Audit
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Layout>
  );
}
export default MapView;
