import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { Asset } from 'expo-asset';
import { useAuth } from './AuthContext';
import { api } from '../services/api';
import { Config } from '../constants/config';
import { adminService, CriticalIncident } from '../services/adminService';
import { notificationService } from '../services/notificationService';

interface AdminAlertContextType {
  incidents: CriticalIncident[];
  unacknowledgedIncidents: CriticalIncident[];
  audioEnabled: boolean;
  audioBlocked: boolean;
  audioStatusText: string;
  enableAudio: () => Promise<void>;
  acknowledgeIncident: (id: number) => Promise<void>;
  refreshIncidents: () => Promise<void>;
  loading: boolean;
}

const AdminAlertContext = createContext<AdminAlertContextType | null>(null);

export function AdminAlertProvider({ children }: { children: React.ReactNode }) {
  const { token, user } = useAuth();
  const [incidents, setIncidents] = useState<CriticalIncident[]>([]);
  const [loading, setLoading] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [audioStatusText, setAudioStatusText] = useState('Click Enable Audio Alerts');

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const unacknowledgedIncidents = incidents.filter(i => !i.critical_alert_acknowledged);

  // ----------------------------------------------------
  // Provided Emergency Buzzer Audio Controls (MP3 Asset)
  // ----------------------------------------------------
  const getAudioUrl = async (): Promise<string | null> => {
    try {
      const asset = Asset.fromModule(require('../assets/sounds/emergency-buzzer.mp3'));
      if (!asset.downloaded) {
        await asset.downloadAsync();
      }
      const uri = asset.localUri || asset.uri;
      console.log('[AUDIO DEBUG] resolved MP3 URL:', uri);
      return uri;
    } catch (err) {
      console.warn('[AUDIO WARNING] Failed to resolve MP3 asset via expo-asset:', err);
      return null;
    }
  };

  const getAudioElement = async (): Promise<HTMLAudioElement | null> => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null;
    }
    if (!audioRef.current) {
      try {
        const audioUrl = await getAudioUrl();
        if (!audioUrl) return null;
        const audio = new Audio(audioUrl);
        audio.preload = 'auto';
        audio.loop = true;
        audio.volume = 1.0;
        audio.muted = false;
        audioRef.current = audio;
      } catch (err) {
        console.warn('[AUDIO WARNING] Failed to initialize emergency-buzzer.mp3:', err);
      }
    }
    return audioRef.current;
  };

  const enableAudio = async () => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      // Non‑web platforms: mark enabled without audio test.
      setAudioEnabled(true);
      setAudioBlocked(false);
      setAudioStatusText('Audio Alerts: ON');
      return;
    }

    // Debug logging of environment state
    console.log('[AUDIO DEBUG] platform:', Platform.OS);

    // 1️⃣ Test Web Audio API unlock via a short oscillator tone
    let audioContext: AudioContext;
    try {
      // eslint-disable-next-line no-undef
      audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      console.log('[AUDIO DEBUG] AudioContext.state before resume:', audioContext.state);
      await audioContext.resume();
      console.log('[AUDIO DEBUG] AudioContext.state after resume:', audioContext.state);
      const oscillator = audioContext.createOscillator();
      oscillator.frequency.value = 440; // A4
      oscillator.connect(audioContext.destination);
      oscillator.start();
      setTimeout(() => oscillator.stop(), 100); // 100 ms beep
      console.log('[AUDIO DEBUG] Test tone: SUCCESS');
    } catch (toneErr: any) {
      console.error('[AUDIO DEBUG] Test tone: FAIL', toneErr);
      setAudioEnabled(false);
      setAudioBlocked(true);
      setAudioStatusText('Audio is blocked by the browser. Click Enable Audio Alerts.');
      return;
    }

    // 2️⃣ Load the actual emergency MP3
    const audio = await getAudioElement();
    if (!audio) {
      console.error('[AUDIO ERROR] Emergency MP3 element could not be created.');
      setAudioEnabled(false);
      setAudioBlocked(true);
      setAudioStatusText('Emergency audio file could not be loaded.');
      return;
    }

    audio.load();

    // Log audio element properties before playback
    console.log('[AUDIO DEBUG] audio.src:', audio.src);
    console.log('[AUDIO DEBUG] audio.readyState:', audio.readyState);
    console.log('[AUDIO DEBUG] audio.networkState:', audio.networkState);
    console.log('[AUDIO DEBUG] audio.paused:', audio.paused);
    console.log('[AUDIO DEBUG] audio.muted:', audio.muted);
    console.log('[AUDIO DEBUG] audio.volume:', audio.volume);
    console.log('[AUDIO DEBUG] audio.error:', audio.error);
    console.log('[AUDIO DEBUG] document.visibilityState:', document.visibilityState);

    try {
      // Attempt to play the MP3 – this must be called directly from the click gesture.
      await audio.play();
      // Immediately pause and reset – this confirms playback succeeded.
      audio.pause();
      audio.currentTime = 0;
      setAudioEnabled(true);
      setAudioBlocked(false);
      setAudioStatusText('Audio Alerts: ON (Ready)');
      console.log('[AUDIO DEBUG] MP3 play(): SUCCESS');
    } catch (playErr: any) {
      console.error('[AUDIO DEBUG] MP3 play(): FAIL');
      console.error('[AUDIO DEBUG] play error name:', playErr?.name);
      console.error('[AUDIO DEBUG] play error message:', playErr?.message);
      setAudioEnabled(false);
      setAudioBlocked(true);
      setAudioStatusText('Audio is blocked by the browser. Click Enable Audio Alerts.');
    }
  };

  const startBuzzer = async () => {
    if (Platform.OS === 'web' && audioEnabled) {
      const audio = await getAudioElement();
      if (audio) {
        audio.play().catch(err => {
          console.error('[AUDIO ERROR] Browser blocked emergency-buzzer.mp3 playback:', err);
          setAudioBlocked(true);
          setAudioEnabled(false);
          setAudioStatusText('Audio is blocked by the browser. Click Enable Audio Alerts.');
        });
        console.log('[AUDIO DEBUG] Playing provided emergency-buzzer.mp3 sound...');
      }
    }
  };

  const stopBuzzer = () => {
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch (e) {}
    }
    console.log('[AUDIO DEBUG] Provided emergency-buzzer.mp3 sound stopped.');
  };

  useEffect(() => {
    if (unacknowledgedIncidents.length > 0 && audioEnabled) {
      startBuzzer();
    } else {
      stopBuzzer();
    }
    return () => stopBuzzer();
  }, [unacknowledgedIncidents.length, audioEnabled]);

  // ----------------------------------------------------
  // Data Refresh
  // ----------------------------------------------------
  const refreshIncidents = async () => {
    if (!token || user?.role !== 'admin') return;
    try {
      const data = await adminService.getCriticalIncidents();
      setIncidents(data);
    } catch (err: any) {
      console.error('[WS DEBUG] Failed to fetch critical incidents:', err?.message || err);
    }
  };

  useEffect(() => {
    if (token && user?.role === 'admin') {
      refreshIncidents();
      // Register device push token if on mobile device
      notificationService.syncPushToken().catch(err => {
        console.log('[PUSH DEBUG] Admin push token sync notice:', err?.message || err);
      });
    }
  }, [token, user]);

  // ----------------------------------------------------
  // Persistent WebSocket Connection
  // ----------------------------------------------------
  useEffect(() => {
    if (!token || user?.role !== 'admin') return;

    const baseUrl = api.defaults.baseURL || Config.API_URL;
    let wsUrl = baseUrl.replace(/^http/, 'ws') + '/ws/admin?token=' + token;
    console.log(`[WS DEBUG] Connecting frontend WebSocket to: ${wsUrl}`);

    let ws: WebSocket;
    let reconnectTimeout: any;

    const connectWS = () => {
      ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        console.log('[WS DEBUG] WebSocket connection OPENED successfully.');
      };

      ws.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data);
          console.log('[WS DEBUG] WebSocket message RECEIVED:', data);
          if (data.type === 'CRITICAL_ALERT') {
            setIncidents(prev => {
              if (prev.some(i => i.id === data.complaint_id)) return prev;
              const newInc: CriticalIncident = {
                id: data.complaint_id,
                complaint_number: data.complaint_number,
                title: data.title || 'Critical Alert',
                category: data.category,
                location: data.location,
                priority: data.priority || 'CRITICAL',
                timestamp: data.timestamp || new Date().toISOString(),
                critical_alert_acknowledged: false,
                critical_alert_acknowledged_at: null,
                citizen: data.citizen,
              };
              return [newInc, ...prev];
            });
            refreshIncidents();
          } else if (data.type === 'CRITICAL_ACKNOWLEDGED') {
            refreshIncidents();
          }
        } catch (err) {
          console.error('[WS DEBUG] WebSocket message parse error:', err);
        }
      };

      ws.onerror = (err) => {
        console.warn('[WS DEBUG] WebSocket ERROR event:', err);
      };

      ws.onclose = (e) => {
        console.log(`[WS DEBUG] WebSocket CLOSED (code ${e.code}, reason: ${e.reason}). Reconnecting in 3s...`);
        reconnectTimeout = setTimeout(connectWS, 3000);
      };
    };

    connectWS();

    return () => {
      clearTimeout(reconnectTimeout);
      if (ws) {
        ws.onclose = null;
        ws.close();
      }
    };
  }, [token, user]);

  const acknowledgeIncident = async (id: number) => {
    try {
      // Immediately stop audio locally when admin clicks Acknowledge
      stopBuzzer();
      await adminService.acknowledgeCriticalIncident(id);
      await refreshIncidents();
    } catch (err: any) {
      console.error('[WS DEBUG] Acknowledge error:', err);
      throw err;
    }
  };

  return (
    <AdminAlertContext.Provider
      value={{
        incidents,
        unacknowledgedIncidents,
        audioEnabled,
        audioBlocked,
        audioStatusText,
        enableAudio,
        acknowledgeIncident,
        refreshIncidents,
        loading,
      }}
    >
      {children}
    </AdminAlertContext.Provider>
  );
}

export function useAdminAlerts() {
  const ctx = useContext(AdminAlertContext);
  if (!ctx) {
    return {
      incidents: [],
      unacknowledgedIncidents: [],
      audioEnabled: false,
      audioBlocked: false,
      audioStatusText: 'Audio Disabled',
      enableAudio: async () => {},
      acknowledgeIncident: async () => {},
      refreshIncidents: async () => {},
      loading: false,
    };
  }
  return ctx;
}
