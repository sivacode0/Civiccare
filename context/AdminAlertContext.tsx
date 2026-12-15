import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';
import { Asset } from 'expo-asset';
import { useAuth } from './AuthContext';
import { api } from '../services/api';
import { Config } from '../constants/config';
import { adminService, CriticalIncident } from '../services/adminService';
import { notificationService } from '../services/notificationService';
import { isTestAccount, isTestComplaint } from '../utils/genuineData';

interface AdminAlertContextType {
  incidents: CriticalIncident[];
  unacknowledgedIncidents: CriticalIncident[];
  audioEnabled: boolean;
  audioBlocked: boolean;
  audioStatusText: string;
  enableAudio: () => Promise<void>;
  acknowledgeIncident: (id: number) => Promise<void>;
  refreshIncidents: (options?: { triggerMissingAlerts?: boolean }) => Promise<void>;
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
  const alertedIncidentIdsRef = useRef<Set<number>>(new Set());
  const isInitialLoadRef = useRef(true);
  const prevUnackCountRef = useRef<number>(0);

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

  // Reset alert states and stop any alert effects on logout
  useEffect(() => {
    if (!token || user?.role?.toLowerCase() !== 'admin') {
      stopBuzzer();
      notificationService.stopEmergencyVibration();
      alertedIncidentIdsRef.current.clear();
      isInitialLoadRef.current = true;
      setIncidents([]);
    }
  }, [token, user]);

  // Audio buzzer control for web & cleanup when all emergencies are acknowledged.
  // Never cancel hardware vibration in the effect cleanup when unacknowledgedIncidents.length increases (0 -> 1),
  // otherwise React cancels Vibration.vibrate() milliseconds after a new CRITICAL_ALERT starts it.
  useEffect(() => {
    const prevCount = prevUnackCountRef.current;
    const nextCount = unacknowledgedIncidents.length;
    prevUnackCountRef.current = nextCount;

    if (nextCount === 0) {
      stopBuzzer();
      if (prevCount > 0) {
        notificationService.stopEmergencyVibration();
      }
    } else if (Platform.OS === 'web' && audioEnabled) {
      startBuzzer();
    }
  }, [unacknowledgedIncidents.length, audioEnabled]);

  useEffect(() => {
    return () => {
      stopBuzzer();
      notificationService.stopEmergencyVibration();
    };
  }, []);

  // ----------------------------------------------------
  // Data Refresh (Loads Historical & Synced Incidents)
  // ----------------------------------------------------
  const triggerNewAlertEffects = (inc: CriticalIncident) => {
    const complaintId = Number(inc.id);
    if (Platform.OS !== 'web') {
      notificationService.triggerEmergencyAlert(
        `🚨 EMERGENCY: ${inc.complaint_number || 'New Incident'}`,
        `${inc.category || 'Hazard'} at ${inc.location || inc.address || 'Reported Location'}. ${inc.title || ''}`,
        { complaint_id: complaintId, type: 'CRITICAL_ALERT' }
      );
    } else if (audioEnabled) {
      startBuzzer();
    }
  };

  const refreshIncidents = async (options?: { triggerMissingAlerts?: boolean }) => {
    if (!token || user?.role?.toLowerCase() !== 'admin') return;
    const allowAlertTrigger = options?.triggerMissingAlerts ?? true;
    try {
      const data = await adminService.getCriticalIncidents();
      setIncidents(data);

      if (isInitialLoadRef.current) {
        // Historical incidents loaded from DB on login are marked known so they NEVER trigger vibration
        data.forEach(i => alertedIncidentIdsRef.current.add(Number(i.id)));
        isInitialLoadRef.current = false;
        console.log(`[WS DEBUG] Initialized ${data.length} historical incidents (zero vibration on login/load).`);
        return;
      }

      // Mark already-acknowledged incidents so reconnects/refreshes never replay them
      const missedNew: CriticalIncident[] = [];
      for (const inc of data) {
        const incId = Number(inc.id);
        if (isNaN(incId)) continue;
        if (inc.critical_alert_acknowledged) {
          alertedIncidentIdsRef.current.add(incId);
          continue;
        }
        if (!isTestComplaint(inc) && !alertedIncidentIdsRef.current.has(incId)) {
          alertedIncidentIdsRef.current.add(incId);
          missedNew.push(inc);
        }
      }

      if (allowAlertTrigger && missedNew.length > 0) {
        triggerNewAlertEffects(missedNew[0]);
      }
    } catch (err: any) {
      console.error('[WS DEBUG] Failed to fetch critical incidents:', err?.message || 'request error');
    }
  };

  useEffect(() => {
    if (token && user?.role?.toLowerCase() === 'admin') {
      notificationService.initNotificationChannelsAsync().catch(err => {
        console.log('[NOTIF DEBUG] Channel init notice:', err?.message || 'init notice');
      });
      if (Platform.OS !== 'web') {
        notificationService.requestNotificationPermissionsAsync().catch(err => {
          console.log('[NOTIF DEBUG] Permission request notice:', err?.message || 'permission notice');
        });
      }
      refreshIncidents({ triggerMissingAlerts: false });
      // Register device push token if on mobile device (skipped on Expo Go Android)
      notificationService.syncPushToken().catch(err => {
        console.log('[PUSH DEBUG] Admin push token sync notice:', err?.message || 'push sync notice');
      });
    }
  }, [token, user]);

  // ----------------------------------------------------
  // Persistent WebSocket Connection + Foreground Sync
  // ----------------------------------------------------
  useEffect(() => {
    if (!token || user?.role?.toLowerCase() !== 'admin') return;

    const baseUrl = api.defaults.baseURL || Config.API_URL;
    const wsBase = baseUrl.replace(/^http/, 'ws') + '/ws/admin';
    const wsUrl = `${wsBase}?token=${token}`;
    console.log(`[WS DEBUG] Connecting frontend WebSocket to: ${wsBase}`);

    let ws: WebSocket | null = null;
    let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
    let isDisposed = false;

    const connectWS = () => {
      if (isDisposed) return;
      if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
        return;
      }

      ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        if (isDisposed) return;
        console.log('[WS DEBUG] WebSocket connection OPENED successfully.');
        if (!isInitialLoadRef.current) {
          refreshIncidents({ triggerMissingAlerts: true });
        }
      };

      ws.onmessage = (e) => {
        if (isDisposed) return;
        try {
          const data = JSON.parse(e.data);
          console.log('[WS DEBUG] WebSocket message RECEIVED:', data?.type, 'complaint:', data?.complaint_id);
          if (data.type === 'CRITICAL_ALERT') {
            const complaintId = Number(data.complaint_id);

            // 1. Isolate automated test alerts and ignore already acknowledged events
            if (data.critical_alert_acknowledged === true || isTestComplaint(data) || (data.citizen && isTestAccount(data.citizen))) {
              console.log('[WS DEBUG] Ignored/suppressed alert for complaint:', complaintId);
              return;
            }

            // 2. Prevent duplicate alerts or re-triggering during reconnection
            if (!isNaN(complaintId) && alertedIncidentIdsRef.current.has(complaintId)) {
              console.log('[WS DEBUG] Duplicate/already alerted incident (no repeat alert):', complaintId);
              return;
            }
            if (!isNaN(complaintId)) {
              alertedIncidentIdsRef.current.add(complaintId);
            }

            console.log('[WS DEBUG] Genuinely new emergency alert received:', complaintId);

            // 3. Update incidents state in real time for dashboard banner & badge
            const newInc: CriticalIncident = {
              id: complaintId,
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

            setIncidents(prev => {
              if (prev.some(i => Number(i.id) === complaintId)) return prev;
              return [newInc, ...prev];
            });

            // 4. Trigger vibration and local notification ONCE for this genuinely new emergency
            triggerNewAlertEffects(newInc);
            refreshIncidents({ triggerMissingAlerts: false });
          } else if (data.type === 'CRITICAL_ACKNOWLEDGED') {
            const ackId = Number(data.complaint_id);
            if (!isNaN(ackId)) {
              alertedIncidentIdsRef.current.add(ackId);
              setIncidents(prev =>
                prev.map(inc =>
                  Number(inc.id) === ackId
                    ? { ...inc, critical_alert_acknowledged: true }
                    : inc
                )
              );
            }
            refreshIncidents({ triggerMissingAlerts: false });
          }
        } catch (err: any) {
          console.error('[WS DEBUG] WebSocket message parse error:', err?.message || 'parse error');
        }
      };

      ws.onerror = () => {
        if (!isDisposed) {
          console.warn('[WS DEBUG] WebSocket connection error.');
        }
      };

      ws.onclose = (e) => {
        if (isDisposed) return;
        console.log(`[WS DEBUG] WebSocket CLOSED (code ${e.code}). Reconnecting in 3s...`);
        if (reconnectTimeout) clearTimeout(reconnectTimeout);
        reconnectTimeout = setTimeout(connectWS, 3000);
      };
    };

    connectWS();

    const appStateSub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (isDisposed || nextState !== 'active') return;
      if (!ws || ws.readyState === WebSocket.CLOSED || ws.readyState === WebSocket.CLOSING) {
        if (reconnectTimeout) {
          clearTimeout(reconnectTimeout);
          reconnectTimeout = null;
        }
        connectWS();
      }
      refreshIncidents({ triggerMissingAlerts: true });
    });

    return () => {
      isDisposed = true;
      appStateSub.remove();
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      if (ws) {
        ws.onclose = null;
        ws.close();
      }
    };
  }, [token, user]);

  const acknowledgeIncident = async (id: number) => {
    try {
      // Immediately stop audio & vibration locally when admin clicks Acknowledge
      stopBuzzer();
      notificationService.stopEmergencyVibration();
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
