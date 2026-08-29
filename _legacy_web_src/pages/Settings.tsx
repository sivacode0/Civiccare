import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Globe, Moon, ShieldCheck, HeartHandshake, Eye, ArrowLeft, Volume2, Key, QrCode, FileText, CheckCircle2, UserCheck, Loader2 } from 'lucide-react';
import { getTranslation, Language } from '../utils/translations';
import { toast } from 'sonner';

export function Settings() {
  const navigate = useNavigate();
  
  // Storage hooks for customizable parameters
  const [lang, setLang] = useState<Language>(
    (localStorage.getItem('civiccare_lang') as Language) || 'en'
  );
  
  const [theme, setTheme] = useState(
    localStorage.getItem('civiccare_theme') || 'red'
  );
  
  const [accessibilityMode, setAccessibilityMode] = useState(
    localStorage.getItem('civiccare_accessibility') === 'true'
  );

  const [voiceCommands, setVoiceCommands] = useState(
    localStorage.getItem('civiccare_voice') === 'true'
  );

  // Form for emergency contacts
  const [sosContacts, setSosContacts] = useState({
    phone: localStorage.getItem('civiccare_sos_phone') || '9876543210',
    agency: localStorage.getItem('civiccare_sos_agency') || 'Municipal Dispatch Center 07',
  });

  const [bioActive, setBioActive] = useState(false);
  const [bioScanning, setBioScanning] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);

  const saveSettings = () => {
    localStorage.setItem('civiccare_lang', lang);
    localStorage.setItem('civiccare_theme', theme);
    localStorage.setItem('civiccare_accessibility', String(accessibilityMode));
    localStorage.setItem('civiccare_voice', String(voiceCommands));
    localStorage.setItem('civiccare_sos_phone', sosContacts.phone);
    localStorage.setItem('civiccare_sos_agency', sosContacts.agency);
    
    toast.success("System configurations synchronized", {
      description: "Preferences saved to secure local device cache."
    });
    
    // Dispatch custom event to trigger dynamic language hot-reloading
    window.dispatchEvent(new Event('civiccare_config_change'));
  };

  const handleBiometricToggle = () => {
    if (bioActive) {
      setBioActive(false);
      toast.info("Biometric scan authentication deactivated");
      return;
    }
    setBioScanning(true);
    setTimeout(() => {
      setBioScanning(false);
      setBioActive(true);
      toast.success("BIOMETRIC LOCK REGISTERED SECURELY", {
        description: "Device touch ID bound to secure Citizen Credentials."
      });
    }, 2000);
  };

  const t = (key: any) => getTranslation(key, lang);

  return (
    <Layout>
      <div className={`px-6 pt-12 pb-32 max-w-3xl mx-auto space-y-10 ${accessibilityMode ? 'text-lg' : ''}`}>
        
        {/* Header Overlay */}
        <div className="flex items-center gap-6">
          <button onClick={() => navigate(-1)} className="p-4 rounded-2xl glass-card text-slate-500 hover:text-white transition-all">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-3xl font-black text-white tracking-tighter uppercase leading-none">{t('settings')}</h1>
            <p className="text-[10px] font-black text-red-500 uppercase tracking-[0.3em] mt-2 flex items-center gap-2">
              <Key size={12} /> Secure Configuration Registry
            </p>
          </div>
        </div>

        {/* Configurations Forms */}
        <div className="space-y-8">
          
          {/* Multi-language Selector */}
          <div className="glass-morph rounded-[32px] p-8 border-white/5 spatial-shadow space-y-6">
            <h3 className="text-xs font-black text-slate-500 tracking-[0.3em] uppercase flex items-center gap-3">
              <Globe size={14} className="text-red-500" /> {t('languageSelect')}
            </h3>
            
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { id: 'en', label: 'English', native: 'English' },
                { id: 'ta', label: 'Tamil', native: 'தமிழ்' },
                { id: 'te', label: 'Telugu', native: 'తెలుగు' },
                { id: 'hi', label: 'Hindi', native: 'हिन्दी' },
              ].map(item => (
                <button
                  key={item.id}
                  onClick={() => setLang(item.id as Language)}
                  className={`p-4 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-1 shrink-0 ${
                    lang === item.id 
                      ? 'bg-red-600 border-red-500 text-white shadow-lg' 
                      : 'glass-card text-slate-400 border-white/5 hover:text-slate-200'
                  }`}
                >
                  <span className="text-xs font-black uppercase tracking-wider">{item.label}</span>
                  <span className="text-[10px] opacity-75">{item.native}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Futuristic Neon Themes & Toggles */}
          <div className="glass-morph rounded-[32px] p-8 border-white/5 spatial-shadow space-y-6">
            <h3 className="text-xs font-black text-slate-500 tracking-[0.3em] uppercase flex items-center gap-3">
              <Moon size={14} className="text-red-500" /> {t('darkMode')}
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { id: 'red', label: 'Cyber Red', color: 'bg-red-600' },
                { id: 'blue', label: 'Neon Blue', color: 'bg-blue-500' },
                { id: 'amber', label: 'Amber HUD', color: 'bg-amber-500' },
                { id: 'green', label: 'Eco Green', color: 'bg-emerald-500' },
              ].map(item => (
                <button
                  key={item.id}
                  onClick={() => setTheme(item.id)}
                  className={`p-4 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-2 ${
                    theme === item.id 
                      ? 'bg-white/10 border-white/20 text-white' 
                      : 'glass-card text-slate-500 border-white/5 hover:text-slate-300'
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full ${item.color} shadow-[0_0_8px_currentColor]`} />
                  <span className="text-[9px] font-black uppercase tracking-wider">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Emergency SOS Manager */}
          <div className="glass-morph rounded-[32px] p-8 border-white/5 spatial-shadow space-y-6">
            <h3 className="text-xs font-black text-slate-500 tracking-[0.3em] uppercase flex items-center gap-3">
              <HeartHandshake size={14} className="text-red-500" /> {t('sosContacts')}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block ml-1">Primary SOS Contact</label>
                <input
                  type="text"
                  value={sosContacts.phone}
                  onChange={e => setSosContacts({ ...sosContacts, phone: e.target.value })}
                  placeholder="Input phone number..."
                  className="w-full px-5 py-4 bg-white/[0.03] border border-white/10 rounded-xl text-white placeholder-slate-700 focus:outline-none focus:border-red-500/50 transition-all text-xs font-mono tracking-widest"
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block ml-1">Dispatch Agency</label>
                <input
                  type="text"
                  value={sosContacts.agency}
                  onChange={e => setSosContacts({ ...sosContacts, agency: e.target.value })}
                  placeholder="Input dispatch unit..."
                  className="w-full px-5 py-4 bg-white/[0.03] border border-white/10 rounded-xl text-white placeholder-slate-700 focus:outline-none focus:border-red-500/50 transition-all text-xs font-black uppercase tracking-widest"
                />
              </div>
            </div>
          </div>

          {/* Biometrics Scan Trigger */}
          <div className="glass-morph rounded-[32px] p-8 border-white/5 spatial-shadow flex flex-col sm:flex-row items-center justify-between gap-6 relative overflow-hidden">
            <div className="space-y-1 text-center sm:text-left relative z-10">
              <h3 className="text-xs font-black text-slate-500 tracking-[0.3em] uppercase flex items-center justify-center sm:justify-start gap-2">
                <ShieldCheck size={14} className="text-red-500" /> {t('biometricLock')}
              </h3>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Configure high-security thumb ID lock</p>
              {bioActive && (
                <span className="text-[9px] font-black text-emerald-400 uppercase tracking-widest mt-1 block">✓ Biometric Authenticated</span>
              )}
            </div>

            <button
              onClick={handleBiometricToggle}
              disabled={bioScanning}
              className={`w-full sm:w-auto px-6 py-4 font-black text-[9px] tracking-widest uppercase rounded-2xl transition-all shrink-0 flex items-center justify-center gap-2 ${
                bioActive 
                  ? 'bg-emerald-600/10 border border-emerald-500/20 text-emerald-500' 
                  : 'bg-white/5 border border-white/10 text-white hover:bg-white/10'
              }`}
            >
              {bioScanning ? (
                <>
                  <Loader2 size={14} className="animate-spin text-red-500" />
                  Scanning...
                </>
              ) : bioActive ? (
                'Secure Lock Deactivate'
              ) : (
                'Initialize Scanner'
              )}
            </button>
          </div>

          {/* Accessibility Settings */}
          <div className="glass-morph rounded-[32px] p-8 border-white/5 spatial-shadow space-y-6">
            <h3 className="text-xs font-black text-slate-500 tracking-[0.3em] uppercase flex items-center gap-3">
              <Eye size={14} className="text-red-500" /> {t('accessibility')}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                onClick={() => setAccessibilityMode(!accessibilityMode)}
                className={`p-5 rounded-2xl border text-left transition-all flex flex-col gap-2 ${
                  accessibilityMode 
                    ? 'bg-red-600/10 border-red-500/30 text-white' 
                    : 'glass-card border-white/5 text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs font-black uppercase tracking-wider">{t('elderlyMode')}</span>
                  <div className={`w-6 h-3 rounded-full relative transition-all ${
                    accessibilityMode ? 'bg-red-600' : 'bg-white/10'
                  }`}>
                    <div className={`w-2.5 h-2.5 bg-white rounded-full absolute top-[1px] transition-all ${
                      accessibilityMode ? 'left-[13px]' : 'left-[1px]'
                    }`} />
                  </div>
                </div>
                <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest leading-relaxed">Increases display fonts throughout all dashboards</p>
              </button>

              <button
                onClick={() => setVoiceCommands(!voiceCommands)}
                className={`p-5 rounded-2xl border text-left transition-all flex flex-col gap-2 ${
                  voiceCommands 
                    ? 'bg-red-600/10 border-red-500/30 text-white' 
                    : 'glass-card border-white/5 text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs font-black uppercase tracking-wider">{t('voiceCommands')}</span>
                  <div className={`w-6 h-3 rounded-full relative transition-all ${
                    voiceCommands ? 'bg-red-600' : 'bg-white/10'
                  }`}>
                    <div className={`w-2.5 h-2.5 bg-white rounded-full absolute top-[1px] transition-all ${
                      voiceCommands ? 'left-[13px]' : 'left-[1px]'
                    }`} />
                  </div>
                </div>
                <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest leading-relaxed">Enables offline hands-free vocal report submission</p>
              </button>
            </div>
          </div>

          {/* Digital Document Storage Wallet */}
          <div className="glass-morph rounded-[32px] p-8 border-white/5 spatial-shadow space-y-6">
            <h3 className="text-xs font-black text-slate-500 tracking-[0.4em] uppercase flex items-center gap-3">
              <FileText size={14} className="text-red-500" /> {t('digiWallet')}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { id: 'w1', title: 'Citizen Smart ID', file: 'Verified · SEC-319' },
                { id: 'w2', title: 'Municipal Tax receipt', file: 'Sync: May 2024' },
                { id: 'w3', title: 'Local Water Bill', file: 'Verified on Chain' },
              ].map(doc => (
                <div key={doc.id} className="p-5 rounded-2xl glass-card border-white/5 relative overflow-hidden group">
                  <div className="flex justify-between items-start mb-4">
                    <FileText className="text-slate-500 group-hover:text-red-500 transition-colors" size={20} />
                    <button 
                      onClick={() => setQrOpen(true)}
                      className="p-2 rounded-lg bg-white/5 border border-white/5 text-slate-400 hover:text-white transition-colors"
                    >
                      <QrCode size={14} />
                    </button>
                  </div>
                  <h4 className="text-xs font-black text-white uppercase tracking-tight">{doc.title}</h4>
                  <p className="text-[8px] font-mono font-bold text-emerald-400 uppercase tracking-widest mt-1">{doc.file}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Unified Save Configuration Controls */}
          <button
            onClick={saveSettings}
            className="w-full py-5 bg-gradient-to-r from-red-600 to-rose-700 text-white font-black text-xs tracking-[0.3em] uppercase rounded-2xl shadow-[0_15px_30px_rgba(220,38,38,0.3)] hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2"
          >
            Synchronize Configurations
          </button>
        </div>

      </div>

      {/* Simulated QR Validation Modal */}
      <AnimatePresence>
        {qrOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center px-6"
          >
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setQrOpen(false)} />
            <motion.div 
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 10 }}
              className="relative w-full max-w-sm glass-morph rounded-[36px] p-8 border border-white/10 spatial-shadow text-center space-y-6"
            >
              <h3 className="text-xs font-black text-slate-500 tracking-[0.3em] uppercase">{t('qrVerify')}</h3>
              
              <div className="w-48 h-48 bg-white p-4 rounded-[24px] mx-auto shadow-inner flex items-center justify-center">
                <div className="w-full h-full bg-[url('https://www.qr-code-generator.com/wp-content/themes/qr/new_structure/markets/core_market/generator/dist/generator/assets/images/website_qr_code.png')] bg-cover opacity-90" />
              </div>

              <div className="space-y-1">
                <p className="text-xs font-black text-white uppercase tracking-wider">Doc-Ref: CIVIC-SEC-9804</p>
                <p className="text-[9px] font-mono font-bold text-emerald-400 uppercase tracking-widest">Digital Registry Signature: Authenticated</p>
              </div>

              <button
                onClick={() => setQrOpen(false)}
                className="w-full py-4 bg-white/5 border border-white/5 text-white font-black text-[9px] tracking-widest uppercase rounded-2xl hover:bg-white/10 transition-colors"
              >
                Close Wallet
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  );
}
export default Settings;
