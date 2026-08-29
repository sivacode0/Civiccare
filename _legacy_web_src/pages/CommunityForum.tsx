import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { ArrowLeft, MessageSquare, ThumbsUp, Vote, UserCheck, ShieldAlert, Award, ChevronRight, Activity, Users } from 'lucide-react';
import { toast } from 'sonner';

interface ForumPost {
  id: string;
  name: string;
  category: string;
  description: string;
  location: string;
  upvotes: number;
  comments: number;
  voted: boolean;
  time: string;
}

interface CivicPoll {
  id: string;
  question: string;
  options: { label: string; votes: number; id: string }[];
  totalVotes: number;
  userVotedOptionId: string | null;
}

export function CommunityForum() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'posts' | 'polls' | 'volunteers'>('posts');
  
  // Localized ward posts
  const [posts, setPosts] = useState<ForumPost[]>([
    { id: 'p1', name: 'Ravi Babu', category: 'Sanitation & Waste', description: 'Major waste accumulation at the corner of Sector 12. Extremely foul smell and attracting stray animals. Requesting urgent sweep.', location: 'Sector 12 Circular Road', upvotes: 24, comments: 6, voted: false, time: '2 Hours Ago' },
    { id: 'p2', name: 'Ananya Rao', category: 'Street Lighting', description: 'Two main streetlights are completely blacked out near the children\'s play park. It gets extremely dark and unsafe after 7:00 PM.', location: 'Ward 7 Park Avenue', upvotes: 18, comments: 4, voted: false, time: '5 Hours Ago' },
    { id: 'p3', name: 'Vikram Singh', category: 'Water Supply', description: 'Municipal water pipeline leakage on MG Road is wasting hundreds of liters of clean water daily. Renders pavement extremely slippery.', location: 'MG Road Junction', upvotes: 32, comments: 11, voted: false, time: '1 Day Ago' },
  ]);

  // Public polls
  const [polls, setPolls] = useState<CivicPoll[]>([
    {
      id: 'poll1',
      question: 'Where should the municipal council allocate the new solar charging street terminals in Sector 07?',
      options: [
        { id: 'opt1', label: 'Near Central Ward Park', votes: 142 },
        { id: 'opt2', label: 'MG Road Retail Sector', votes: 98 },
        { id: 'opt3', label: 'Primary Transit Metro Station', votes: 204 },
      ],
      totalVotes: 444,
      userVotedOptionId: null,
    }
  ]);

  // Volunteering drives
  const [volunteers, setVolunteers] = useState([
    { id: 'v1', title: 'Ward 07 Green Drive', desc: 'Participate in our monthly tree-planting and garbage clearance drive around the primary lake bed.', date: 'Sunday, June 7th · 7:30 AM', spots: '12 Spots Left', joined: false },
    { id: 'v2', title: 'Streetlight Safety Audit', desc: 'Join the electrical department inspection squad to map dark hotspots and verify new LED installs.', date: 'Saturday, June 13th · 8:00 PM', spots: '5 Spots Left', joined: false },
  ]);

  const handleUpvote = (postId: string) => {
    setPosts(prev => prev.map(p => {
      if (p.id === postId) {
        const nextVoted = !p.voted;
        return {
          ...p,
          upvotes: nextVoted ? p.upvotes + 1 : p.upvotes - 1,
          voted: nextVoted
        };
      }
      return p;
    }));
    toast.success("Holographic Priority Endorsement Registered!", {
      description: "Priority scoring adjusted in primary intelligence database."
    });
  };

  const handleVotePoll = (pollId: string, optionId: string) => {
    setPolls(prev => prev.map(poll => {
      if (poll.id === pollId && !poll.userVotedOptionId) {
        return {
          ...poll,
          userVotedOptionId: optionId,
          totalVotes: poll.totalVotes + 1,
          options: poll.options.map(opt => 
            opt.id === optionId ? { ...opt, votes: opt.votes + 1 } : opt
          )
        };
      }
      return poll;
    }));
    toast.success("Community survey ballot recorded securely.");
  };

  const joinVolunteer = (id: string) => {
    setVolunteers(prev => prev.map(v => {
      if (v.id === id) {
        const joined = !v.joined;
        if (joined) {
          toast.success("Successfully registered for municipal initiative!", {
            description: "+150 XP pending attendance confirmation."
          });
        } else {
          toast.info("Registration withdrawn from initiative.");
        }
        return { ...v, joined };
      }
      return v;
    }));
  };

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
              <h1 className="text-2xl font-black text-white uppercase tracking-tight leading-none">Community Hub</h1>
              <p className="text-[10px] font-bold text-red-500/60 uppercase tracking-[0.2em] mt-2 flex items-center gap-1.5">
                <Users size={12} className="text-red-500" /> Sector Consensus Matrix Active
              </p>
            </div>
          </div>
          <button onClick={() => navigate('/rewards')} className="p-3 rounded-xl glass-card text-amber-500 hover:text-white transition-all flex items-center gap-2 border border-amber-500/10 spatial-shadow text-[10px] font-black uppercase tracking-widest">
            <Award size={16} /> Contributor Rewards
          </button>
        </div>

        {/* Tab Selector */}
        <div className="flex p-1 bg-black/40 rounded-2xl border border-white/5">
          {([
            { id: 'posts', label: 'Ward Feeds' },
            { id: 'polls', label: 'Surveys & Polls' },
            { id: 'volunteers', label: 'Volunteer Drives' }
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
                  layoutId="forum-tab" 
                  className="absolute inset-0 bg-white/5 border border-white/10 rounded-xl -z-10" 
                />
              )}
            </button>
          ))}
        </div>

        {/* Dynamic Display Panel */}
        <div className="space-y-4">
          <AnimatePresence mode="wait">
            
            {/* Posts Feed Tab */}
            {tab === 'posts' && (
              <motion.div 
                key="posts-feed"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                {posts.map(post => (
                  <div key={post.id} className="glass-morph rounded-3xl p-6 border-white/5 spatial-shadow space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-700 to-slate-800 flex items-center justify-center font-black text-white text-sm uppercase">
                          {post.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-xs font-black text-white uppercase">{post.name}</p>
                          <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">{post.time} · Ward 07</span>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 bg-white/5 rounded-lg border border-white/5 text-[9px] font-black uppercase text-slate-400 tracking-wider">
                        {post.category}
                      </span>
                    </div>

                    <p className="text-sm font-medium text-slate-300 leading-relaxed italic">
                      "{post.description}"
                    </p>

                    <div className="flex items-center justify-between pt-3 border-t border-white/5">
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                        📍 Sector: {post.location}
                      </span>
                      <div className="flex items-center gap-4">
                        <button 
                          onClick={() => handleUpvote(post.id)}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider border transition-all ${
                            post.voted 
                              ? 'bg-red-600 border-red-500 text-white shadow-lg' 
                              : 'glass-card text-slate-500 border-white/5 hover:text-slate-300'
                          }`}
                        >
                          <ThumbsUp size={10} className={post.voted ? 'animate-bounce' : ''} />
                          {post.upvotes} Upvotes
                        </button>
                        <span className="flex items-center gap-1.5 text-[9px] font-black text-slate-500 uppercase tracking-widest">
                          <MessageSquare size={10} /> {post.comments} Comments
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </motion.div>
            )}

            {/* Polls Tab */}
            {tab === 'polls' && (
              <motion.div 
                key="polls-feed"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                {polls.map(poll => (
                  <div key={poll.id} className="glass-morph rounded-[32px] p-8 border-white/5 spatial-shadow space-y-6">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Vote className="text-red-500 w-4 h-4" />
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Active Planning Survey</span>
                      </div>
                      <h3 className="text-base font-black text-white uppercase tracking-tight leading-relaxed">
                        {poll.question}
                      </h3>
                    </div>

                    <div className="space-y-4">
                      {poll.options.map(opt => {
                        const hasVoted = poll.userVotedOptionId !== null;
                        const isVoted = poll.userVotedOptionId === opt.id;
                        const pct = poll.totalVotes > 0 ? Math.round((opt.votes / poll.totalVotes) * 100) : 0;
                        
                        return (
                          <button
                            key={opt.id}
                            disabled={hasVoted}
                            onClick={() => handleVotePoll(poll.id, opt.id)}
                            className="w-full text-left focus:outline-none relative p-5 rounded-2xl overflow-hidden glass-card border-white/5 group hover:border-white/10 transition-all flex justify-between items-center"
                          >
                            {/* Animated progress fill */}
                            {hasVoted && (
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${pct}%` }}
                                transition={{ duration: 1, ease: "easeOut" }}
                                className={`absolute left-0 top-0 bottom-0 -z-10 ${
                                  isVoted ? 'bg-red-500/10 border-r border-red-500/20' : 'bg-white/[0.01]'
                                }`}
                              />
                            )}

                            <span className={`text-xs font-black uppercase tracking-wider ${
                              isVoted ? 'text-red-500' : 'text-slate-300'
                            }`}>
                              {opt.label}
                            </span>
                            
                            {hasVoted && (
                              <span className="text-xs font-mono font-bold text-slate-500">
                                {pct}% ({opt.votes} Votes)
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-black text-slate-600 uppercase tracking-widest">
                      <span>Total ballots: {poll.totalVotes}</span>
                      <span>Ballot closure: Active</span>
                    </div>
                  </div>
                ))}
              </motion.div>
            )}

            {/* Volunteer Drivers Tab */}
            {tab === 'volunteers' && (
              <motion.div 
                key="volunteers-feed"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                {volunteers.map(vol => (
                  <div key={vol.id} className="glass-morph rounded-[32px] p-8 border-white/5 spatial-shadow flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 relative overflow-hidden">
                    <div className="space-y-2">
                      <span className="text-[9px] font-black text-red-500 uppercase tracking-[0.2em]">Ward Initiative</span>
                      <h3 className="text-xl font-black text-white uppercase tracking-tight leading-none">{vol.title}</h3>
                      <p className="text-sm font-medium text-slate-400 leading-relaxed italic max-w-md">"{vol.desc}"</p>
                      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest pt-2">📅 {vol.date}</p>
                    </div>

                    <div className="flex flex-col gap-2.5 shrink-0 w-full sm:w-auto">
                      <span className="text-[9px] font-bold text-slate-600 uppercase tracking-widest text-center sm:text-right">
                        🔥 Spots Remaining: {vol.spots}
                      </span>
                      <button
                        onClick={() => joinVolunteer(vol.id)}
                        className={`w-full py-4 px-6 text-[10px] font-black tracking-widest uppercase rounded-2xl flex items-center justify-center gap-2 transition-all ${
                          vol.joined 
                            ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/10' 
                            : 'bg-white/5 border border-white/10 text-white hover:bg-white/10'
                        }`}
                      >
                        <UserCheck size={14} />
                        {vol.joined ? 'Assigned' : 'Register Drive'}
                      </button>
                    </div>
                  </div>
                ))}
              </motion.div>
            )}

          </AnimatePresence>
        </div>

      </div>
    </Layout>
  );
}
export default CommunityForum;
