import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Award, Zap, Shield, CheckCircle2, Trophy, Star, ArrowLeft, HeartHandshake, UserPlus, Flame } from 'lucide-react';
import { toast } from 'sonner';

interface BadgeItem {
  id: string;
  title: string;
  desc: string;
  icon: string;
  unlocked: boolean;
  xpBonus: number;
}

export function RewardsCenter() {
  const navigate = useNavigate();
  const [xp, setXp] = useState(1450);
  const [tokens, setTokens] = useState(450);
  const [dailyClaimed, setDailyClaimed] = useState(false);

  const badges: BadgeItem[] = [
    { id: 'b1', title: 'Pothole Patrol', desc: 'Identified first road hazard successfully', icon: '🛠️', unlocked: true, xpBonus: 100 },
    { id: 'b2', title: 'Streetlight Savior', desc: 'Reported and verified faulty streetlight repairing', icon: '💡', unlocked: true, xpBonus: 150 },
    { id: 'b3', title: 'Sanitation Sentinel', desc: 'Enrolled and volunteered in localized ward sweep drive', icon: '🧹', unlocked: false, xpBonus: 200 },
    { id: 'b4', title: 'Water Warden', desc: 'Reported a critical municipal pipeline leakage', icon: '💧', unlocked: false, xpBonus: 100 },
  ];

  const leaderboard = [
    { rank: 1, name: 'Ravi Babu', points: '2,850 XP', active: false },
    { rank: 2, name: 'Priya Sharma', points: '1,450 XP', active: true }, // Operator / User
    { rank: 3, name: 'Ananya Rao', points: '1,200 XP', active: false },
    { rank: 4, name: 'Amit Patel', points: '950 XP', active: false },
    { rank: 5, name: 'Vikram Singh', points: '800 XP', active: false },
  ];

  const handleDailyCheckin = () => {
    if (dailyClaimed) return;
    setDailyClaimed(true);
    setXp(p => p + 50);
    setTokens(p => p + 10);
    toast.success("Daily Quest Synchronized! +50 XP / +10 Tokens", {
      description: "Holographic citizen reward points added successfully."
    });
  };

  const level = Math.floor(xp / 500) + 1;
  const levelProgress = (xp % 500) / 500 * 100;

  return (
    <Layout>
      <div className="px-6 pt-12 pb-32 max-w-4xl mx-auto space-y-10">
        
        {/* Header Overlay */}
        <div className="flex items-center gap-6">
          <button onClick={() => navigate(-1)} className="p-4 rounded-2xl glass-card text-slate-500 hover:text-white transition-all">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-3xl font-black text-white tracking-tighter uppercase leading-none">Rewards Center</h1>
            <p className="text-[10px] font-black text-amber-500 uppercase tracking-[0.3em] mt-2 flex items-center gap-2">
              <Trophy size={12} className="animate-bounce" /> Gamified Civic Matrix Active
            </p>
          </div>
        </div>

        {/* Gamified Citizen Rank Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-morph rounded-[40px] p-10 spatial-shadow border-white/5 relative overflow-hidden"
        >
          {/* Neon background light */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/[0.04] blur-[120px] -mr-48 -mt-48" />
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative z-10">
            {/* Rank Identity info */}
            <div className="flex flex-col justify-between space-y-4">
              <div className="space-y-1">
                <span className="text-[10px] font-black text-amber-500 uppercase tracking-[0.3em]">Citizen Rank #12</span>
                <h2 className="text-4xl font-black text-white uppercase tracking-tight leading-none">Priya Sharma</h2>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">Ward 07 Operational Unit</p>
              </div>

              <div className="flex gap-4">
                <div className="p-4 rounded-2xl bg-white/5 border border-white/5">
                  <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block mb-1">XP Points</span>
                  <span className="text-xl font-black text-white tracking-tight">{xp}</span>
                </div>
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
                  <span className="text-[8px] font-black text-amber-500 uppercase tracking-widest block mb-1">Tokens</span>
                  <span className="text-xl font-black text-amber-400 tracking-tight">{tokens}</span>
                </div>
              </div>
            </div>

            {/* Immersive Level dial */}
            <div className="flex flex-col items-center justify-center text-center">
              <div className="relative w-40 h-40 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90">
                  <circle cx="80" cy="80" r="70" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-white/[0.03]" />
                  <motion.circle cx="80" cy="80" r="70" stroke="currentColor" strokeWidth="8" fill="transparent" 
                    initial={{ strokeDashoffset: 440 }}
                    animate={{ strokeDashoffset: 440 - (440 * levelProgress / 100) }}
                    transition={{ duration: 1.5, ease: "easeOut" }}
                    strokeDasharray={440} className="text-amber-500 drop-shadow-[0_0_8px_rgba(245,158,11,0.5)]" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-5xl font-black text-white leading-none">{level}</span>
                  <span className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em] mt-2">Guardian Level</span>
                </div>
              </div>
            </div>

            {/* Daily checkin panel */}
            <div className="flex flex-col justify-center items-center md:items-end">
              <AnimatePresence mode="wait">
                {!dailyClaimed ? (
                  <motion.button
                    key="claim-btn"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleDailyCheckin}
                    className="px-8 py-5 bg-gradient-to-r from-amber-500 to-yellow-600 text-black font-black text-xs tracking-widest uppercase rounded-2xl shadow-[0_10px_25px_rgba(245,158,11,0.3)] flex items-center gap-2"
                  >
                    <Flame size={16} />
                    Claim Daily Quest
                  </motion.button>
                ) : (
                  <motion.div
                    key="claimed-box"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 text-center md:text-right"
                  >
                    <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest flex items-center justify-center md:justify-end gap-1.5 mb-1">
                      <CheckCircle2 size={12} /> Claimed Today
                    </p>
                    <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wide">Next sync ready in 14 hours</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>

        {/* Badges & Leaderboard layout */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
          {/* Badge Achievements */}
          <div className="lg:col-span-3 space-y-6">
            <h3 className="text-xs font-black text-slate-500 tracking-[0.4em] uppercase flex items-center gap-3">
              <Star size={14} className="text-amber-500" /> Badge Achievements
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {badges.map(badge => (
                <div 
                  key={badge.id} 
                  className={`p-6 rounded-[28px] border transition-all flex gap-4 ${
                    badge.unlocked 
                      ? 'glass-morph border-white/5 bg-gradient-to-br from-white/[0.01] to-white/[0.03]' 
                      : 'glass-card border-dashed border-white/5 opacity-55'
                  }`}
                >
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0 ${
                    badge.unlocked ? 'bg-amber-500/10 shadow-[0_0_10px_rgba(245,158,11,0.2)]' : 'bg-white/5'
                  }`}>
                    {badge.icon}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-black text-white uppercase tracking-tight">{badge.title}</h4>
                      {badge.unlocked && <CheckCircle2 size={12} className="text-emerald-500" />}
                    </div>
                    <p className="text-[10px] font-medium text-slate-400 leading-relaxed italic">"{badge.desc}"</p>
                    <span className="text-[8px] font-mono font-bold text-amber-500 uppercase tracking-widest block pt-1">
                      {badge.unlocked ? 'Unlocked · ' : 'Locked · '} +{badge.xpBonus} XP
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Ward Leaderboard */}
          <div className="lg:col-span-2 space-y-6">
            <h3 className="text-xs font-black text-slate-500 tracking-[0.4em] uppercase flex items-center gap-3">
              <Trophy size={14} className="text-amber-500" /> Ward 07 Leaderboard
            </h3>

            <div className="glass-morph rounded-[32px] overflow-hidden border-white/5 spatial-shadow">
              <div className="p-4 bg-white/[0.01] border-b border-white/5 text-[9px] font-black text-slate-500 uppercase tracking-[0.2em] text-center">
                Top Active Contributors
              </div>
              <div className="divide-y divide-white/5">
                {leaderboard.map(leader => (
                  <div 
                    key={leader.rank} 
                    className={`p-5 flex items-center justify-between transition-all ${
                      leader.active ? 'bg-amber-500/5' : 'hover:bg-white/[0.01]'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      {/* Rank Indicator */}
                      <span className={`w-6 h-6 rounded-lg flex items-center justify-center font-mono text-[10px] font-black uppercase ${
                        leader.rank === 1 
                          ? 'bg-yellow-500 text-black shadow-[0_0_8px_#fbbf24]' 
                          : leader.rank === 2
                            ? 'bg-slate-300 text-black'
                            : 'bg-white/5 text-slate-400'
                      }`}>
                        {leader.rank}
                      </span>
                      
                      <span className={`text-xs font-black uppercase tracking-wider ${
                        leader.active ? 'text-amber-400 font-bold' : 'text-slate-300'
                      }`}>
                        {leader.name} {leader.active && ' (You)'}
                      </span>
                    </div>

                    <span className="text-xs font-mono font-bold text-slate-500 tracking-tighter">
                      {leader.points}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

      </div>
    </Layout>
  );
}
export default RewardsCenter;
