import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Shield, Eye, EyeOff, ArrowRight, Mail, Lock, User, Phone, MapPin, Globe } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

interface AuthForm {
  name: string;
  email: string;
  phone: string;
  password: string;
  ward: string;
  otp: string;
}

interface LoginProps {
  initialMode?: 'login' | 'signup' | 'otp';
}

export function Login({ initialMode = 'login' }: LoginProps) {
  const navigate = useNavigate();
  const { login, signup, requestOtp, verifyOtp } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup' | 'otp'>(initialMode);
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [otpPending, setOtpPending] = useState(false);
  const [otpTarget, setOtpTarget] = useState<'email' | 'phone'>('email');
  const [otpMessage, setOtpMessage] = useState('');
  const [form, setForm] = useState<AuthForm>({ name: '', email: '', phone: '', password: '', ward: '', otp: '' });

  useEffect(() => {
    setMode(initialMode);
    setOtpPending(false);
    setOtpMessage('');
    setForm(prev => ({ ...prev, otp: '' }));
  }, [initialMode]);

  const handleModeChange = (newMode: 'login' | 'signup' | 'otp') => {
    setMode(newMode);
    setOtpPending(false);
    setOtpMessage('');
    setForm(prev => ({ ...prev, otp: '' }));
  };

  const handle = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const getIdentifier = () => {
    if (mode === 'otp') {
      return otpTarget === 'email' ? form.email.trim() : form.phone.trim();
    }

    return otpTarget === 'email' ? form.email.trim() : form.phone.trim();
  };

  const handleSendOtp = async () => {
    const identifier = getIdentifier();
    if (!identifier) {
      return toast.error(`Enter your ${otpTarget === 'email' ? 'email address' : 'phone number'}`);
    }

    setLoading(true);
    try {
      const purpose = mode === 'signup' ? 'signup' : 'login';
      await requestOtp(identifier, otpTarget, purpose);
      setOtpPending(true);
      setOtpMessage(`OTP sent to your ${otpTarget === 'email' ? 'email address' : 'phone number'}. It expires in 5 minutes.`);
      toast.success('OTP sent successfully.');
    } catch (err: any) {
      toast.error(err.message || 'Unable to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!form.otp.trim()) {
      return toast.error('Enter the OTP code');
    }

    const identifier = getIdentifier();
    if (!identifier) {
      return toast.error(`Enter your ${otpTarget === 'email' ? 'email address' : 'phone number'}`);
    }

    setLoading(true);
    try {
      await verifyOtp(identifier, form.otp.trim(), mode === 'signup' ? 'signup' : 'login', {
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
        ward: form.ward,
      });
      toast.success('Verified successfully. Redirecting...');
      navigate('/dashboard');
    } catch (err: any) {
      toast.error(err.message || 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (mode === 'otp') {
      return handleVerifyOtp();
    }

    if (mode === 'signup') {
      if (!otpPending) {
        toast.error('Please send an OTP to verify your mobile/email before creating your account.');
        return;
      }

      if (!form.otp.trim()) {
        toast.error('Enter the OTP code to complete registration.');
        return;
      }

      return handleVerifyOtp();
    }

    setLoading(true);
    try {
      await login(form.email, form.password);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err: any) {
      toast.error(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050508] text-white flex items-center justify-center relative overflow-hidden px-6">
      <div className="absolute inset-0">
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-red-600/8 blur-[120px] rounded-full" />
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-rose-900/8 blur-[100px] rounded-full" />
        <div className="absolute inset-0 bg-grid opacity-20" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-600 to-rose-600 flex items-center justify-center mx-auto mb-5 shadow-glow-md"
          >
            <Shield size={28} className="text-white" />
          </motion.div>
          <h1 className="text-3xl font-black tracking-tight mb-1">CivicCare</h1>
          <p className="text-sm text-slate-500">Smart City Complaint Management</p>
        </div>

        <div className="glass-morph rounded-3xl overflow-hidden">
          <div className="flex p-1.5 bg-black/30 border-b border-white/5">
            {(['login', 'signup', 'otp'] as const).map(m => (
              <button
                key={m}
                onClick={() => handleModeChange(m)}
                className={`flex-1 py-3 rounded-2xl text-sm font-semibold tracking-wide transition-all relative ${mode === m ? 'text-white' : 'text-slate-500 hover:text-slate-300'}`}
              >
                {m === 'login' ? 'Sign In' : m === 'signup' ? 'Create Account' : 'OTP Login'}
                {mode === m && (
                  <motion.div layoutId="auth-tab" className="absolute inset-0 bg-white/[0.06] border border-white/[0.08] rounded-2xl -z-10" />
                )}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="p-6 space-y-4">
            <AnimatePresence mode="wait">
              {mode === 'signup' && (
                <motion.div
                  key="signup"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-4 overflow-hidden"
                >
                  <div className="relative">
                    <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input name="name" value={form.name} onChange={handle} required placeholder="Full Name" className="input-field !pl-11" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="relative">
                      <Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                      <input name="phone" value={form.phone} onChange={handle} required placeholder="Mobile Number" className="input-field !pl-11" />
                    </div>
                    <div className="relative">
                      <MapPin size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                      <input name="ward" value={form.ward} onChange={handle} placeholder="Ward No." className="input-field !pl-11" />
                    </div>
                  </div>
                </motion.div>
              )}

              {mode === 'otp' && (
                <motion.div
                  key="otp"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-4 overflow-hidden"
                >
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setOtpTarget('email')}
                      className={`flex-1 py-2 rounded-2xl text-sm font-semibold transition-all ${otpTarget === 'email' ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                      Email OTP
                    </button>
                    <button
                      type="button"
                      onClick={() => setOtpTarget('phone')}
                      className={`flex-1 py-2 rounded-2xl text-sm font-semibold transition-all ${otpTarget === 'phone' ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-slate-300'}`}
                    >
                      Phone OTP
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="space-y-4">
              {(mode !== 'otp' || otpTarget === 'email') && (
                <div className="relative">
                  <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    name="email"
                    value={form.email}
                    onChange={handle}
                    type="email"
                    placeholder="Email Address"
                    className="input-field !pl-11"
                    required={mode !== 'otp' || otpTarget === 'email'}
                  />
                </div>
              )}

              {(mode === 'otp' && otpTarget === 'phone') || mode === 'signup' ? (
                <div className="relative">
                  <Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handle}
                    placeholder="Phone Number"
                    className="input-field !pl-11"
                    required={mode === 'signup' || otpTarget === 'phone'}
                  />
                </div>
              ) : null}

              {(mode === 'login' || mode === 'signup') && (
                <div className="relative">
                  <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    name="password"
                    value={form.password}
                    onChange={handle}
                    required={mode !== 'otp'}
                    type={showPass ? 'text' : 'password'}
                    placeholder={mode === 'login' ? 'Password' : 'Create Password'}
                    className="input-field !pl-11 !pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(p => !p)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              )}
            </div>

            {mode === 'signup' && (
              <div className="text-sm text-slate-400 bg-white/5 rounded-2xl p-4 border border-white/10">
                <p className="font-semibold text-slate-200 mb-2">Verify with OTP</p>
                <div className="flex gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setOtpTarget('email')}
                    className={`px-3 py-2 rounded-2xl border transition ${otpTarget === 'email' ? 'border-sky-400 bg-sky-500/10 text-white' : 'border-white/10 text-slate-400 hover:border-white/20'}`}
                  >
                    Email OTP
                  </button>
                  <button
                    type="button"
                    onClick={() => setOtpTarget('phone')}
                    className={`px-3 py-2 rounded-2xl border transition ${otpTarget === 'phone' ? 'border-sky-400 bg-sky-500/10 text-white' : 'border-white/10 text-slate-400 hover:border-white/20'}`}
                  >
                    Phone OTP
                  </button>
                </div>
                <p className="text-xs text-slate-500 mt-3">Send an OTP to your selected contact and verify before creating your account.</p>
              </div>
            )}

            {mode !== 'login' && (
              <div className="space-y-3 pt-2">
                {!otpPending ? (
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={loading}
                    className="btn-secondary w-full"
                  >
                    {loading ? 'Sending OTP...' : `Send OTP to ${otpTarget === 'email' ? 'Email' : 'Phone'}`}
                  </button>
                ) : (
                  <div className="space-y-3">
                    <div className="relative">
                      <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                      <input
                        name="otp"
                        value={form.otp}
                        onChange={handle}
                        placeholder="Enter OTP"
                        className="input-field !pl-11"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={handleVerifyOtp}
                        disabled={loading}
                        className="btn-primary flex-1"
                      >
                        {loading ? 'Verifying...' : 'Verify OTP'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOtpPending(false);
                          setForm(prev => ({ ...prev, otp: '' }));
                          setOtpMessage('');
                        }}
                        className="btn-secondary flex-1"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                )}
                {otpMessage && <p className="text-xs text-slate-400">{otpMessage}</p>}
              </div>
            )}

            {mode === 'login' && (
              <div className="text-right">
                <button type="button" className="text-xs text-slate-500 hover:text-red-400 font-medium transition-colors">
                  Forgot Password?
                </button>
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  {mode === 'login'
                    ? 'Sign In'
                    : mode === 'signup'
                      ? otpPending ? 'Complete Registration' : 'Request OTP'
                      : 'Start OTP Login'}
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>
        </div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-6 space-y-4">
          <div className="glass-card rounded-2xl p-4">
            <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider text-center mb-3">Demo Accounts</p>
            <div className="flex justify-center gap-8">
              <button type="button" onClick={() => setForm(p => ({ ...p, email: 'user@civic.com', password: 'password123' }))} className="text-left group">
                <p className="text-xs text-slate-400 font-semibold group-hover:text-sky-400 transition-colors">Citizen</p>
                <p className="text-[10px] text-slate-600 font-mono">user@civic.com</p>
              </button>
              <div className="w-px bg-white/10" />
              <button type="button" onClick={() => setForm(p => ({ ...p, email: 'admin@civic.com', password: 'admin123' }))} className="text-left group">
                <p className="text-xs text-slate-400 font-semibold group-hover:text-sky-400 transition-colors">Admin</p>
                <p className="text-[10px] text-slate-600 font-mono">admin@civic.com</p>
              </button>
            </div>
          </div>
          <div className="text-center text-[10px] uppercase tracking-[0.25em] text-slate-500">or continue with</div>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => toast.info('Social login integration coming soon.')} className="btn-secondary flex items-center justify-center gap-2">
              <Globe size={14} /> Google
            </button>
            <button type="button" onClick={() => toast.info('Social login integration coming soon.')} className="btn-secondary flex items-center justify-center gap-2">
              <Globe size={14} /> Gov ID
            </button>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
