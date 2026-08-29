import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Shield, ArrowRight, MapPin, BarChart3, Users, Zap,
  CheckCircle2, Clock, FileText, Bot, Star, ChevronRight,
  Globe, Lock, Sparkles, TrendingUp, Eye, AlertTriangle
} from 'lucide-react';

const STATS = [
  { label: 'Complaints Resolved', value: '12,847', icon: CheckCircle2, color: 'text-emerald-400' },
  { label: 'Active Citizens', value: '54,200+', icon: Users, color: 'text-blue-400' },
  { label: 'Avg Response Time', value: '2.3 hrs', icon: Clock, color: 'text-amber-400' },
  { label: 'Wards Covered', value: '142', icon: MapPin, color: 'text-rose-400' },
];

const FEATURES = [
  {
    icon: FileText, title: 'Smart Complaint Filing',
    desc: 'Submit complaints with image, video & GPS location. AI auto-categorizes and assigns priority.',
    gradient: 'from-red-500/20 to-rose-600/20',
  },
  {
    icon: BarChart3, title: 'Real-time Analytics',
    desc: 'Interactive dashboards with charts, heatmaps and KPI tracking for complete oversight.',
    gradient: 'from-blue-500/20 to-cyan-600/20',
  },
  {
    icon: Bot, title: 'AI-Powered Assistant',
    desc: 'Intelligent chatbot for instant guidance, complaint categorization and sentiment analysis.',
    gradient: 'from-violet-500/20 to-purple-600/20',
  },
  {
    icon: MapPin, title: 'GIS Map Integration',
    desc: 'Visual heatmap of civic issues across wards with real-time tracking and navigation.',
    gradient: 'from-emerald-500/20 to-teal-600/20',
  },
  {
    icon: Lock, title: 'Secure & Role-Based',
    desc: 'JWT authentication, email verification, and role-based access control for all users.',
    gradient: 'from-amber-500/20 to-orange-600/20',
  },
  {
    icon: TrendingUp, title: 'Performance Reports',
    desc: 'Export PDF & Excel reports, department analytics, and resolution efficiency metrics.',
    gradient: 'from-pink-500/20 to-rose-600/20',
  },
];

const TESTIMONIALS = [
  { name: 'Priya Sharma', role: 'Citizen, Ward 7', text: 'My water leakage complaint was resolved within 4 hours. The tracking feature kept me informed at every step!', rating: 5 },
  { name: 'Ravi Kumar', role: 'Ward Officer', text: 'The admin dashboard gives us complete visibility. We can now prioritize critical issues in real-time.', rating: 5 },
  { name: 'Dr. Meena Patel', role: 'Municipal Commissioner', text: 'CivicCare has transformed how we manage citizen grievances. Resolution rate improved by 340%.', rating: 5 },
];

export function LandingPage() {
  const navigate = useNavigate();
  const [activeTestimonial, setActiveTestimonial] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveTestimonial(prev => (prev + 1) % TESTIMONIALS.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-[#050508] text-white overflow-hidden">
      {/* Navigation Bar */}
      <nav className="fixed top-0 left-0 right-0 z-50 px-6 lg:px-12 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600 to-rose-600 flex items-center justify-center shadow-glow-sm">
              <Shield size={20} className="text-white" />
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight">CivicCare</h1>
              <p className="text-[8px] font-bold text-red-500/60 uppercase tracking-[0.25em]">Smart City Platform</p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex flex-wrap items-center gap-4"
          >
            <button
              onClick={() => navigate('/login')}
              className="px-5 py-2.5 text-sm font-semibold text-slate-300 hover:text-white transition-colors"
            >
              Sign In
            </button>
            <button
              onClick={() => navigate('/register')}
              className="px-5 py-2.5 text-sm font-semibold text-cyan-300 hover:text-white transition-colors"
            >
              Register
            </button>
            <button
              onClick={() => navigate('/login')}
              className="btn-primary !py-2.5 !px-6 !text-xs flex items-center gap-2"
            >
              Get Started <ArrowRight size={14} />
            </button>
          </motion.div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center px-6 pt-20">
        {/* Background Effects */}
        <div className="absolute inset-0">
          <div className="absolute top-1/4 left-1/4 w-[600px] h-[600px] bg-red-600/8 blur-[150px] rounded-full" />
          <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-rose-900/10 blur-[120px] rounded-full" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-red-950/5 blur-[200px] rounded-full" />
          <div className="absolute inset-0 bg-grid opacity-30" />
        </div>

        {/* Animated floating dots */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-1 h-1 bg-red-500/30 rounded-full"
              style={{ left: `${15 + i * 15}%`, top: `${20 + (i % 3) * 25}%` }}
              animate={{
                y: [0, -30, 0],
                opacity: [0.2, 0.6, 0.2],
              }}
              transition={{ duration: 4 + i, repeat: Infinity, ease: 'easeInOut' }}
            />
          ))}
        </div>

        <div className="relative z-10 max-w-5xl mx-auto text-center">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/10 border border-red-500/20 mb-8"
          >
            <Sparkles size={14} className="text-red-400" />
            <span className="text-xs font-semibold text-red-300 tracking-wider uppercase">AI-Powered Civic Management</span>
          </motion.div>

          {/* Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.8 }}
            className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.1] mb-6"
          >
            <span className="text-gradient">Smart City</span>
            <br />
            <span className="text-white">Complaint Management</span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="text-lg sm:text-xl text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            A modern, AI-driven platform for citizens to report civic issues, track resolutions in real-time,
            and empower municipal governance with data-driven decisions.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16"
          >
            <button
              onClick={() => navigate('/login')}
              className="btn-primary !py-4 !px-10 !text-sm flex items-center gap-3 group"
            >
              Sign In
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={() => navigate('/register')}
              className="btn-secondary !py-4 !px-10 !text-sm flex items-center gap-3"
            >
              Register Now
            </button>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto mb-16">
            <div className="glass-card rounded-3xl p-6 text-center">
              <p className="text-xs uppercase tracking-[0.35em] text-slate-500 mb-3">Already a user?</p>
              <h3 className="text-2xl font-bold text-white mb-3">Sign in to your account</h3>
              <p className="text-slate-400 mb-6">Access your dashboard, submit complaints, and track updates in real-time.</p>
              <button onClick={() => navigate('/login')} className="btn-primary w-full py-3">
                Sign In Now
              </button>
            </div>
            <div className="glass-card rounded-3xl p-6 text-center">
              <p className="text-xs uppercase tracking-[0.35em] text-slate-500 mb-3">New to CivicCare?</p>
              <h3 className="text-2xl font-bold text-white mb-3">Create your account</h3>
              <p className="text-slate-400 mb-6">Register now and start reporting civic issues with secure role-based access.</p>
              <button onClick={() => navigate('/register')} className="btn-secondary w-full py-3">
                Register Today
              </button>
            </div>
          </div>

          {/* Live Stats Bar */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto"
          >
            {STATS.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 1 + i * 0.1 }}
                className="glass-card rounded-2xl p-5 text-center group hover:border-red-500/20"
              >
                <stat.icon size={20} className={`${stat.color} mx-auto mb-3 opacity-60 group-hover:opacity-100 transition-opacity`} />
                <p className="text-2xl font-black text-white mb-1">{stat.value}</p>
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{stat.label}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="absolute bottom-10 left-1/2 -translate-x-1/2"
        >
          <div className="w-6 h-10 rounded-full border-2 border-white/20 flex items-start justify-center p-1.5">
            <div className="w-1.5 h-2.5 rounded-full bg-red-500/60" />
          </div>
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="relative py-24 px-6" id="features">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <span className="section-title justify-center mb-4">
              <Zap size={14} className="text-red-500" /> Platform Features
            </span>
            <h2 className="text-4xl sm:text-5xl font-black tracking-tight mb-4">
              Everything You Need for
              <br />
              <span className="text-gradient">Urban Governance</span>
            </h2>
            <p className="text-slate-400 max-w-xl mx-auto">
              A comprehensive suite of tools designed for citizens, officers, and administrators.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="glass-card-elevated rounded-3xl p-8 group cursor-default"
              >
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                  <feature.icon size={24} className="text-white" />
                </div>
                <h3 className="text-lg font-bold text-white mb-3">{feature.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="relative py-24 px-6">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-red-950/5 to-transparent" />
        <div className="max-w-5xl mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <span className="section-title justify-center mb-4">
              <Globe size={14} className="text-red-500" /> How It Works
            </span>
            <h2 className="text-4xl sm:text-5xl font-black tracking-tight">
              Report. Track. <span className="text-gradient">Resolve.</span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: '01', title: 'Report Issue', desc: 'Upload photos, select category, and pin your location on the map. Our AI will auto-classify priority.', icon: FileText },
              { step: '02', title: 'Track Progress', desc: 'Get real-time updates via timeline tracking, push notifications, and visual progress indicators.', icon: Clock },
              { step: '03', title: 'Issue Resolved', desc: 'Rate the resolution, provide feedback, and earn civic reward points for community participation.', icon: CheckCircle2 },
            ].map((item, i) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.2 }}
                className="relative text-center"
              >
                <div className="text-6xl font-black text-red-500/10 mb-4 font-display">{item.step}</div>
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-red-600/20 to-rose-600/20 border border-red-500/20 flex items-center justify-center mx-auto mb-5">
                  <item.icon size={28} className="text-red-400" />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{item.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
                {i < 2 && (
                  <ChevronRight size={24} className="hidden md:block absolute top-1/2 -right-4 text-red-500/20" />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="relative py-24 px-6">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <span className="section-title justify-center mb-4">
              <Star size={14} className="text-red-500" /> Testimonials
            </span>
            <h2 className="text-4xl font-black tracking-tight">
              Trusted by <span className="text-gradient">Citizens & Officials</span>
            </h2>
          </motion.div>

          <div className="glass-morph rounded-4xl p-10 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-red-500/5 blur-[80px]" />
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTestimonial}
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                className="text-center"
              >
                <div className="flex justify-center gap-1 mb-6">
                  {[...Array(TESTIMONIALS[activeTestimonial].rating)].map((_, i) => (
                    <Star key={i} size={18} className="text-amber-400 fill-amber-400" />
                  ))}
                </div>
                <p className="text-lg sm:text-xl text-slate-300 leading-relaxed mb-8 italic max-w-2xl mx-auto">
                  "{TESTIMONIALS[activeTestimonial].text}"
                </p>
                <div>
                  <p className="font-bold text-white">{TESTIMONIALS[activeTestimonial].name}</p>
                  <p className="text-sm text-slate-500">{TESTIMONIALS[activeTestimonial].role}</p>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Dots */}
            <div className="flex justify-center gap-2 mt-8">
              {TESTIMONIALS.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setActiveTestimonial(i)}
                  className={`w-2 h-2 rounded-full transition-all duration-300 ${i === activeTestimonial ? 'bg-red-500 w-6' : 'bg-white/20 hover:bg-white/40'}`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative py-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="glass-morph rounded-4xl p-12 sm:p-16 relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-red-600/10 via-transparent to-rose-600/10" />
            <div className="relative z-10">
              <h2 className="text-4xl sm:text-5xl font-black tracking-tight mb-4">
                Ready to Transform Your City?
              </h2>
              <p className="text-slate-400 text-lg mb-10 max-w-xl mx-auto">
                Join thousands of citizens making their neighborhoods better through smart civic engagement.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <button
                  onClick={() => navigate('/login')}
                  className="btn-primary !py-4 !px-12 !text-sm flex items-center gap-3 group"
                >
                  Start Now — It's Free
                  <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </button>
                <button
                  onClick={() => navigate('/login')}
                  className="btn-secondary !py-4 !px-12 !text-sm"
                >
                  Admin Login
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-red-600 to-rose-600 flex items-center justify-center">
              <Shield size={14} className="text-white" />
            </div>
            <span className="font-bold text-sm text-slate-400">CivicCare AI</span>
          </div>
          <p className="text-xs text-slate-600">
            © 2024 CivicCare Smart City Platform. Built for better urban governance.
          </p>
          <div className="flex gap-6">
            <span className="text-xs text-slate-500 hover:text-white cursor-pointer transition-colors">Privacy</span>
            <span className="text-xs text-slate-500 hover:text-white cursor-pointer transition-colors">Terms</span>
            <span className="text-xs text-slate-500 hover:text-white cursor-pointer transition-colors">Contact</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
