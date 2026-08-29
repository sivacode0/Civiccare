import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Layout } from '../components/Layout';
import {
  Send, MapPin, Camera, AlertTriangle, CheckCircle2,
  ChevronRight, ArrowLeft, Sparkles, FileText, Zap, Loader2, Eye,
  Video, Navigation, Flame, Shield, ChevronDown
} from 'lucide-react';
import { apiFetch } from '../utils/api';
import { toast } from 'sonner';

const CATEGORIES = [
  { id: 'Water Supply', icon: '💧', desc: 'Leakage, shortage, or quality issues' },
  { id: 'Street Lighting', icon: '💡', desc: 'Faulty or broken street lights' },
  { id: 'Sanitation & Waste', icon: '🗑️', desc: 'Garbage collection or drainage' },
  { id: 'Road & Infrastructure', icon: '🛣️', desc: 'Potholes or road damage' },
  { id: 'Public Health', icon: '🏥', desc: 'Mosquito control or clinics' },
  { id: 'Other', icon: '📋', desc: 'Miscellaneous civic issues' },
];

const PRIORITIES = [
  { id: 'Low', color: 'text-green-400', bg: 'bg-green-400/10 border-green-400/20', dot: 'priority-low', desc: 'Minor inconvenience' },
  { id: 'Medium', color: 'text-yellow-400', bg: 'bg-yellow-400/10 border-yellow-400/20', dot: 'priority-medium', desc: 'Needs attention' },
  { id: 'High', color: 'text-orange-400', bg: 'bg-orange-400/10 border-orange-400/20', dot: 'priority-high', desc: 'Urgent matter' },
  { id: 'Critical', color: 'text-red-400', bg: 'bg-red-400/10 border-red-400/20', dot: 'priority-critical', desc: 'Safety hazard' },
];

export function SubmitComplaint() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [form, setForm] = useState({
    category: '',
    description: '',
    location: '',
    ward: user?.ward || '',
    priority: 'Medium',
  });

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result as string);
      toast.success("Evidence captured successfully");
    };
    reader.readAsDataURL(file);
  };

  const detectGPS = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation not supported by your browser");
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setForm(prev => ({
          ...prev,
          location: `Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`
        }));
        toast.success("GPS location captured successfully");
        setGpsLoading(false);
      },
      (error) => {
        toast.error("Location access denied. Please enter manually.");
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      try {
        const data = await apiFetch('/complaints', {
          method: 'POST',
          body: JSON.stringify({
            ...form,
            userId: user?.id,
            name: user?.name,
            phone: user?.phone,
          }),
        });
        toast.success("Complaint submitted successfully!", {
          description: `Ticket ID: ${data.id}`,
        });
        setTimeout(() => navigate(`/complaints/${encodeURIComponent(data.id)}`), 1000);
      } catch (err) {
        toast.error('Failed to submit complaint');
      } finally {
        setLoading(false);
      }
    } catch (err) {
      toast.error("Failed to submit complaint. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const totalSteps = 3;
  const progress = (step / totalSteps) * 100;

  return (
    <Layout>
      <div className="px-6 pt-12 pb-32 max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <button onClick={() => step > 1 ? setStep(step - 1) : navigate(-1)} className="w-11 h-11 rounded-2xl glass-card flex items-center justify-center text-slate-400 hover:text-white transition-all">
            <ArrowLeft size={18} />
          </button>
          <div className="flex-1">
            <h1 className="text-2xl font-black text-white tracking-tight">Report Issue</h1>
            <p className="text-xs text-slate-500 mt-0.5">Step {step} of {totalSteps}</p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1 bg-white/5 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-red-600 to-rose-500 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        </div>

        {/* Form Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            className="glass-morph rounded-3xl p-6 sm:p-8 relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-48 h-48 bg-red-600/5 blur-[80px] -mr-24 -mt-24 pointer-events-none" />

            <form onSubmit={submit} className="space-y-6 relative z-10">

              {/* STEP 1: Category + Image */}
              {step === 1 && (
                <div className="space-y-6">
                  {/* Image Upload */}
                  <div className="space-y-2">
                    <label className="input-label flex items-center gap-2">
                      <Camera size={12} /> Attach Evidence (Optional)
                    </label>
                    <input type="file" hidden ref={fileInputRef} accept="image/*,video/*" onChange={handleImageUpload} />

                    {imagePreview ? (
                      <div className="relative rounded-2xl overflow-hidden border border-white/10 h-48 group">
                        <img src={imagePreview} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="Evidence" />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <button type="button" onClick={() => fileInputRef.current?.click()} className="px-5 py-2.5 bg-white/10 backdrop-blur-md rounded-xl text-xs font-semibold text-white border border-white/10">
                            Replace Image
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button type="button" onClick={() => fileInputRef.current?.click()}
                        className="w-full py-10 rounded-2xl border-2 border-dashed border-white/[0.06] bg-white/[0.01] hover:bg-red-500/[0.02] hover:border-red-500/20 transition-all flex flex-col items-center gap-3 group"
                      >
                        <div className="w-12 h-12 rounded-full bg-white/[0.04] flex items-center justify-center text-slate-500 group-hover:text-red-400 transition-colors">
                          <Camera size={24} />
                        </div>
                        <div className="text-center">
                          <p className="text-sm font-semibold text-slate-300">Upload Photo or Video</p>
                          <p className="text-[10px] text-slate-600 mt-0.5">JPG, PNG, MP4 — Max 10MB</p>
                        </div>
                      </button>
                    )}
                  </div>

                  {/* Category Selection */}
                  <div className="space-y-2">
                    <label className="input-label flex items-center gap-2">
                      <FileText size={12} /> Select Category
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      {CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setForm({ ...form, category: cat.id })}
                          className={`p-4 rounded-2xl border text-left transition-all group ${
                            form.category === cat.id
                              ? 'bg-red-600/10 border-red-500/30 shadow-glow-sm'
                              : 'bg-white/[0.02] border-white/[0.06] hover:border-white/[0.12]'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xl">{cat.icon}</span>
                            {form.category === cat.id && <CheckCircle2 size={16} className="text-red-400" />}
                          </div>
                          <p className="text-xs font-bold text-white">{cat.id}</p>
                          <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">{cat.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <button type="button" onClick={() => form.category && setStep(2)} disabled={!form.category}
                    className="btn-primary w-full flex items-center justify-center gap-2"
                  >
                    Continue <ChevronRight size={16} />
                  </button>
                </div>
              )}

              {/* STEP 2: Description + Priority */}
              {step === 2 && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="input-label">Describe the Issue</label>
                    <textarea
                      autoFocus
                      value={form.description}
                      onChange={e => setForm({ ...form, description: e.target.value })}
                      rows={5}
                      placeholder="Provide details about the problem, its location, and how long it has persisted..."
                      className="input-field !rounded-2xl resize-none leading-relaxed"
                    />
                  </div>

                  {/* Priority Level */}
                  <div className="space-y-2">
                    <label className="input-label flex items-center gap-2">
                      <Flame size={12} /> Priority Level
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      {PRIORITIES.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setForm({ ...form, priority: p.id })}
                          className={`p-3.5 rounded-xl border text-left transition-all flex items-center gap-3 ${
                            form.priority === p.id
                              ? `${p.bg} border-current ${p.color}`
                              : 'bg-white/[0.02] border-white/[0.06] hover:border-white/[0.12]'
                          }`}
                        >
                          <div className={p.dot} />
                          <div>
                            <p className={`text-xs font-bold ${form.priority === p.id ? p.color : 'text-white'}`}>{p.id}</p>
                            <p className="text-[10px] text-slate-500">{p.desc}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <button type="button" onClick={() => form.description.trim() && setStep(3)} disabled={!form.description.trim()}
                    className="btn-primary w-full flex items-center justify-center gap-2"
                  >
                    Continue <ChevronRight size={16} />
                  </button>
                </div>
              )}

              {/* STEP 3: Location + Submit */}
              {step === 3 && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="input-label flex items-center gap-2">
                      <MapPin size={12} /> Location
                    </label>
                    <div className="relative">
                      <MapPin size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                      <input
                        autoFocus
                        value={form.location}
                        onChange={e => setForm({ ...form, location: e.target.value })}
                        placeholder="Street, landmark, area..."
                        className="input-field !pl-11 !pr-24"
                      />
                      <button type="button" onClick={detectGPS} disabled={gpsLoading}
                        className="absolute right-2 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-red-500/10 border border-red-500/20 rounded-lg text-[10px] font-semibold text-red-400 hover:bg-red-500/20 transition-all flex items-center gap-1.5 disabled:opacity-50"
                      >
                        {gpsLoading ? <Loader2 size={12} className="animate-spin" /> : <Navigation size={12} />}
                        GPS
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="input-label flex items-center gap-2">
                      <Shield size={12} /> Ward Number
                    </label>
                    <input
                      value={form.ward}
                      onChange={e => setForm({ ...form, ward: e.target.value })}
                      placeholder="e.g., Ward 7"
                      className="input-field"
                    />
                  </div>

                  {/* Summary Card */}
                  <div className="glass-card rounded-2xl p-5 space-y-3">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Complaint Summary</h4>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <p className="text-slate-500 mb-0.5">Category</p>
                        <p className="font-semibold text-white">{form.category}</p>
                      </div>
                      <div>
                        <p className="text-slate-500 mb-0.5">Priority</p>
                        <p className={`font-semibold ${PRIORITIES.find(p => p.id === form.priority)?.color || 'text-white'}`}>{form.priority}</p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-slate-500 mb-0.5">Description</p>
                        <p className="font-medium text-slate-300 line-clamp-2">{form.description}</p>
                      </div>
                    </div>
                  </div>

                  <button type="submit" disabled={loading || !form.location.trim()}
                    className="btn-primary w-full flex items-center justify-center gap-3 !py-5"
                  >
                    {loading ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <Send size={18} /> Submit Complaint
                      </>
                    )}
                  </button>
                </div>
              )}
            </form>
          </motion.div>
        </AnimatePresence>
      </div>
    </Layout>
  );
}
