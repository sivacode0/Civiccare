import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Activity, Shield, Sparkles, Navigation, Award, ArrowRight, Check } from 'lucide-react';
import { getTranslation, Language } from '../utils/translations';

export function Onboarding() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<'splash' | 'slides'>('splash');
  const [langIdx, setLangIdx] = useState(0);
  const [activeSlide, setActiveSlide] = useState(0);
  const languages: Language[] = ['en', 'ta', 'te', 'hi'];

  // Splash language rotation effect
  useEffect(() => {
    if (phase !== 'splash') return;
    const interval = setInterval(() => {
      setLangIdx(prev => (prev + 1) % languages.length);
    }, 800);
    return () => clearInterval(interval);
  }, [phase]);

  // Automatic splash timeout to Onboarding slides
  useEffect(() => {
    const timer = setTimeout(() => {
      setPhase('slides');
    }, 3200);
    return () => clearTimeout(timer);
  }, []);

  const currentLang = languages[langIdx];

  const splashGreetings: Record<Language, string> = {
    en: "CivicCare AI: Smart City Portal Initializing...",
    ta: "சிவிக்கேర్ AI: ஸ்மார்ட் சிட்டி போர்டல் துவக்கப்படுக்கிறது...",
    te: "సివిక్‌కేర్ AI: స్మార్ట్ సిటీ పోర్టల్ ప్రారంభించబడుతోంది...",
    hi: "सिविककेयर AI: स्मार्ट सिटी पोर्टल बूट हो रहा है..."
  };

  const slides = [
    {
      title: "AI Vision Issue Detection",
      subtitle: "TensorFlow-powered Real-time Classification",
      desc: "Instantly capture and auto-classify road hazards, water leakage, streetlight blackouts, or garbage overflows using our advanced mobile neural network model.",
      icon: Sparkles,
      color: "from-red-600 to-rose-700",
      accent: "text-red-500",
      visual: (
        <div className="relative w-full h-48 rounded-2xl bg-black/40 border border-white/5 overflow-hidden flex flex-col items-center justify-center">
          <div className="absolute inset-0 bg-[linear-gradient(rgba(220,38,38,0.05)_1px,transparent_1px)] bg-[size:10px_10px] pointer-events-none" />
          <motion.div 
            animate={{ y: [-40, 40, -40] }} 
            transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
            className="absolute left-0 right-0 h-0.5 bg-red-500/80 shadow-[0_0_12px_rgba(239,68,68,0.8)] z-10" 
          />
          <Activity className="text-red-500 w-16 h-16 animate-pulse mb-3" />
          <span className="text-[10px] font-mono text-slate-500 font-bold uppercase tracking-widest">[ NEURAL_SCAN_ACTIVE ]</span>
          <span className="text-xs font-black text-white mt-1 uppercase tracking-wider">POTHOLE DETECTED · 98.6%</span>
        </div>
      )
    },
    {
      title: "Geospatial Live Map",
      subtitle: "Route Guidance & Active Sector Updates",
      desc: "Pinpoint municipal hazards, track nearby reports posted by fellow citizens, and view active navigation pathways dynamically calculated to the issue site.",
      icon: Navigation,
      color: "from-blue-600 to-indigo-700",
      accent: "text-blue-500",
      visual: (
        <div className="relative w-full h-48 rounded-2xl bg-black/40 border border-white/5 overflow-hidden flex items-center justify-center p-6">
          <div className="absolute inset-0 opacity-15"
            style={{
              backgroundImage: 'radial-gradient(circle at 2px 2px, #3b82f6 1px, transparent 0)',
              backgroundSize: '16px 16px'
            }}
          />
          <div className="relative w-full h-full border border-blue-500/20 rounded-xl flex items-center justify-center">
            {/* Animated path */}
            <svg className="absolute inset-0 w-full h-full">
              <motion.path 
                d="M 40,120 Q 120,30 200,100" 
                fill="none" 
                stroke="#3b82f6" 
                strokeWidth="3"
                strokeDasharray="6,6"
                animate={{ strokeDashoffset: [-20, 0] }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              />
            </svg>
            <div className="absolute left-[34px] bottom-[34px] w-4 h-4 bg-blue-500 rounded-full animate-ping" />
            <div className="absolute left-[38px] bottom-[38px] w-2 h-2 bg-blue-500 rounded-full" />
            
            <div className="absolute right-[54px] top-[44px] w-4 h-4 bg-red-500 rounded-full animate-ping" />
            <div className="absolute right-[58px] top-[48px] w-2 h-2 bg-red-500 rounded-full" />
            
            <span className="absolute bottom-3 right-4 text-[9px] font-mono text-blue-400 font-bold uppercase tracking-widest">Routing: 1.4km</span>
          </div>
        </div>
      )
    },
    {
      title: "Rewards & Local Badges",
      subtitle: "Inspiring Local Governance Participation",
      desc: "Earn XP points for every verified report or community clean drive, unlock levels, and showcase prestigious citizen badges such as Pothole Patrol on your profile.",
      icon: Award,
      color: "from-amber-500 to-yellow-600",
      accent: "text-amber-500",
      visual: (
        <div className="relative w-full h-48 rounded-2xl bg-black/40 border border-white/5 overflow-hidden flex flex-col items-center justify-center p-6">
          <motion.div 
            animate={{ rotateY: 360 }}
            transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
            className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-400 to-yellow-600 flex items-center justify-center shadow-[0_0_25px_rgba(245,158,11,0.4)] mb-4"
          >
            <Award className="text-black w-8 h-8 font-black" />
          </motion.div>
          <span className="text-xs font-black text-amber-400 uppercase tracking-widest">CITIZEN GOLD HERO LEVEL 4</span>
          <span className="text-[9px] font-mono text-slate-500 font-bold uppercase tracking-widest mt-1">Unlock Badge: SANITATION SENTINEL (+150 XP)</span>
        </div>
      )
    }
  ];

  return (
    <div className="min-h-screen bg-[#050505] text-[#e2e8f0] relative overflow-hidden flex flex-col justify-center items-center">
      {/* Dynamic Background Glows */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-red-600/10 blur-[130px] rounded-full pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-rose-900/10 blur-[110px] rounded-full pointer-events-none" />

      <AnimatePresence mode="wait">
        {phase === 'splash' ? (
          <motion.div
            key="splash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onClick={() => setPhase('slides')}
            className="relative z-10 w-full max-w-lg px-8 text-center flex flex-col items-center justify-center cursor-pointer"
          >
            {/* Holographic boot wheel */}
            <div className="relative mb-12 flex items-center justify-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                className="w-32 h-32 rounded-full border-2 border-dashed border-red-500/20"
              />
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
                className="absolute w-24 h-24 rounded-full border border-dotted border-red-500/40"
              />
              <div className="absolute w-16 h-16 bg-gradient-to-br from-red-600 to-rose-700 rounded-2xl flex items-center justify-center shadow-[0_0_40px_rgba(220,38,38,0.4)]">
                <Shield size={32} className="text-white animate-pulse" />
              </div>
            </div>

            {/* Language changing greeting */}
            <div className="h-16 flex items-center justify-center">
              <AnimatePresence mode="wait">
                <motion.p
                  key={langIdx}
                  initial={{ y: 15, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -15, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="text-lg md:text-xl font-bold font-mono tracking-wide text-slate-300 px-4"
                >
                  {splashGreetings[currentLang]}
                </motion.p>
              </AnimatePresence>
            </div>

            {/* Progress Log */}
            <div className="mt-12 space-y-2 font-mono text-[9px] text-slate-600 font-bold uppercase tracking-widest">
              <p className="animate-pulse">Connecting Smart City Grid Net...</p>
              <p>SECURE_LINK STATUS: ESTABLISHED (14ms)</p>
            </div>
            
            <p className="text-[10px] font-black text-red-500/50 uppercase tracking-[0.3em] mt-16 animate-bounce">
              Tap Screen to Begin
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="slides"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative z-10 w-full max-w-md px-6 py-12 flex flex-col min-h-screen justify-between"
          >
            {/* Header Badge */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" />
                <span className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em]">CivicCare AI Core</span>
              </div>
              <button 
                onClick={() => navigate('/login')}
                className="text-[10px] font-black text-slate-500 hover:text-white uppercase tracking-widest transition-colors"
              >
                Skip App Tour
              </button>
            </div>

            {/* Slide Visual + Info */}
            <div className="my-auto py-10 space-y-10">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSlide}
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -50 }}
                  transition={{ duration: 0.4 }}
                  className="space-y-8"
                >
                  {/* Mock Visual Panel */}
                  {slides[activeSlide].visual}

                  {/* Information Details */}
                  <div className="space-y-3">
                    <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${slides[activeSlide].accent}`}>
                      {slides[activeSlide].subtitle}
                    </span>
                    <h2 className="text-3xl font-black text-white uppercase tracking-tight leading-none">
                      {slides[activeSlide].title}
                    </h2>
                    <p className="text-sm font-medium text-slate-400 leading-relaxed italic">
                      "{slides[activeSlide].desc}"
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Bottom Controls */}
            <div className="space-y-6">
              {/* Dot Indicators */}
              <div className="flex gap-2.5 justify-center">
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveSlide(idx)}
                    className={`h-1.5 rounded-full transition-all duration-300 ${activeSlide === idx ? 'w-8 bg-red-600' : 'w-2 bg-white/10'}`}
                  />
                ))}
              </div>

              {/* Action Button */}
              {activeSlide === slides.length - 1 ? (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => navigate('/login')}
                  className="w-full py-5 bg-gradient-to-r from-red-600 to-rose-700 text-white font-black text-xs tracking-[0.2em] uppercase rounded-2xl shadow-[0_15px_30px_rgba(220,38,38,0.3)] flex items-center justify-center gap-2 group"
                >
                  Access Intelligence Portal
                  <Check size={16} />
                </motion.button>
              ) : (
                <button
                  onClick={() => setActiveSlide(prev => prev + 1)}
                  className="w-full py-5 glass-morph text-white border-white/5 font-black text-xs tracking-[0.2em] uppercase rounded-2xl flex items-center justify-center gap-2 hover:bg-white/5 transition-all"
                >
                  Proceed Tour
                  <ArrowRight size={16} className="text-red-500" />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
export default Onboarding;
