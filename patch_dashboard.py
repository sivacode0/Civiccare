import os

file_path = "app/admin/dashboard.tsx"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Add imports
import_str = """import { Platform, Modal, Animated } from 'react-native';
import { CriticalIncident, adminService } from '../../services/adminService';
import { api } from '../../services/api';
"""
if "import { Platform" not in content:
    content = content.replace("import { View, Text", "import { Platform, Modal, Animated, View, Text")
    content = content.replace("import { adminService, AdminStats, AdminComplaintSummary } from '../../services/adminService';",
                              "import { adminService, AdminStats, AdminComplaintSummary, CriticalIncident } from '../../services/adminService';")
    content = content.replace("import { api } from '../../services/api';", "")
    content = content.replace("import { useRouter } from 'expo-router';", "import { useRouter } from 'expo-router';\nimport { api } from '../../services/api';")

# 2. Add State and Audio Ref
state_str = """
  // Critical Incident States
  const [criticalIncidents, setCriticalIncidents] = useState<CriticalIncident[]>([]);
  const [criticalAudioEnabled, setCriticalAudioEnabled] = useState(false);
  const [showIncidentModal, setShowIncidentModal] = useState<CriticalIncident | null>(null);
  const [incidentDetails, setIncidentDetails] = useState<any>(null);
  const audioCtxRef = React.useRef<any>(null);
  
  const unacknowledgedIncidents = criticalIncidents.filter(i => !i.critical_alert_acknowledged);

  const startBuzzer = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && criticalAudioEnabled) {
      try {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioContext) return;
        if (!audioCtxRef.current) {
          const ctx = new AudioContext();
          const playBeep = () => {
            if(ctx.state === 'closed') return;
            try {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'square';
                osc.frequency.value = 600;
                osc.connect(gain);
                gain.connect(ctx.destination);
                gain.gain.value = 0.2;
                osc.start();
                setTimeout(() => { try { osc.stop(); } catch(e){} }, 300);
            } catch(e) {}
          };
          playBeep();
          const interval = setInterval(playBeep, 1000);
          audioCtxRef.current = { ctx, interval };
        }
      } catch(e) { console.log('Audio init failed', e); }
    }
  };

  const stopBuzzer = () => {
    if (audioCtxRef.current) {
      clearInterval(audioCtxRef.current.interval);
      try { audioCtxRef.current.ctx.close(); } catch(e){}
      audioCtxRef.current = null;
    }
  };

  useEffect(() => {
    if (unacknowledgedIncidents.length > 0 && criticalAudioEnabled) {
      startBuzzer();
    } else {
      stopBuzzer();
    }
    return () => stopBuzzer();
  }, [unacknowledgedIncidents.length, criticalAudioEnabled]);

  const loadCriticalIncidents = async () => {
    try {
      const data = await adminService.getCriticalIncidents();
      setCriticalIncidents(data);
    } catch (e) {}
  };

  const acknowledgeIncident = async (id: number) => {
    try {
      await adminService.acknowledgeCriticalIncident(id);
      loadCriticalIncidents();
      setShowIncidentModal(null);
    } catch (e) {
      console.error(e);
    }
  };

  const openIncidentDetails = async (incident: CriticalIncident) => {
    setShowIncidentModal(incident);
    try {
      const details = await adminService.getCriticalIncidentDetails(incident.id);
      setIncidentDetails(details);
    } catch (e) {
      console.error(e);
    }
  };

  // WebSocket for critical alerts
  useEffect(() => {
    loadCriticalIncidents();
    if (!user?.token) return;
    
    // Configure WebSocket URL
    let wsUrl = 'ws://localhost:3001/chat/ws';
    if (api.defaults.baseURL) {
        wsUrl = api.defaults.baseURL.replace('http://', 'ws://').replace('https://', 'wss://') + '/chat/ws';
    }
    wsUrl += `?token=${user.token}`;

    let ws: WebSocket;
    let reconnectTimeout: any;

    const connectWS = () => {
        ws = new WebSocket(wsUrl);
        ws.onopen = () => console.log('Admin WS connected for alerts');
        ws.onmessage = (e) => {
            try {
                const data = JSON.parse(e.data);
                if (data.type === 'CRITICAL_ALERT' || data.type === 'CRITICAL_ACKNOWLEDGED') {
                    loadCriticalIncidents();
                }
            } catch (err) {}
        };
        ws.onclose = () => {
            reconnectTimeout = setTimeout(connectWS, 5000);
        };
    };

    connectWS();
    return () => {
        clearTimeout(reconnectTimeout);
        if (ws) ws.close();
    };
  }, [user?.token]);

"""

if "// Critical Incident States" not in content:
    content = content.replace("const [error, setError] = useState('');", "const [error, setError] = useState('');\n" + state_str)

# 3. Inject UI
banner_ui = """
      {/* Critical Incident Banner */}
      {unacknowledgedIncidents.length > 0 && (
        <View style={{ backgroundColor: Colors.error, padding: 16, margin: 16, borderRadius: 12, borderWidth: 2, borderColor: '#fff' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <AlertOctagon color="#fff" size={24} style={{ marginRight: 8 }} />
            <Text style={{ color: '#fff', fontWeight: '900', fontSize: 18 }}>CRITICAL INCIDENT ALERT</Text>
          </View>
          {Platform.OS === 'web' && !criticalAudioEnabled && (
             <TouchableOpacity style={{ backgroundColor: '#fff', padding: 8, borderRadius: 6, alignSelf: 'flex-start', marginBottom: 8 }} onPress={() => setCriticalAudioEnabled(true)}>
               <Text style={{ color: Colors.error, fontWeight: '700' }}>🔊 Enable Audio Alerts</Text>
             </TouchableOpacity>
          )}
          {unacknowledgedIncidents.map(inc => (
            <View key={inc.id} style={{ backgroundColor: 'rgba(255,255,255,0.2)', padding: 12, borderRadius: 8, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
               <View>
                 <Text style={{ color: '#fff', fontWeight: '800' }}>{inc.complaint_number} - {inc.category}</Text>
                 <Text style={{ color: '#fff' }}>{inc.location}</Text>
               </View>
               <TouchableOpacity style={{ backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 }} onPress={() => openIncidentDetails(inc)}>
                 <Text style={{ color: Colors.error, fontWeight: '800' }}>OPEN</Text>
               </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {/* Critical Incident Modal */}
      <Modal visible={!!showIncidentModal} animationType="slide" presentationStyle="formSheet">
        <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background }}>
           <View style={{ padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: Colors.border }}>
             <Text style={{ fontSize: 20, fontWeight: '900', color: Colors.error }}>🚨 Critical Incident Details</Text>
             <TouchableOpacity onPress={() => setShowIncidentModal(null)}>
               <XCircle color={Colors.text} size={28} />
             </TouchableOpacity>
           </View>
           <ScrollView style={{ padding: 20 }}>
              {incidentDetails ? (
                <>
                  <View style={{ backgroundColor: Colors.card, padding: 16, borderRadius: 12, marginBottom: 16 }}>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 8 }}>Citizen Information</Text>
                    <Text style={{ color: Colors.secondaryText }}>Name: <Text style={{ color: Colors.text, fontWeight: '600' }}>{incidentDetails.citizen?.full_name}</Text></Text>
                    <Text style={{ color: Colors.secondaryText }}>Phone: <Text style={{ color: Colors.text, fontWeight: '600' }}>{incidentDetails.citizen?.phone}</Text></Text>
                    <Text style={{ color: Colors.secondaryText }}>Email: <Text style={{ color: Colors.text, fontWeight: '600' }}>{incidentDetails.citizen?.email}</Text></Text>
                    <Text style={{ color: Colors.secondaryText }}>User ID: <Text style={{ color: Colors.text, fontWeight: '600' }}>{incidentDetails.citizen?.user_id}</Text></Text>
                  </View>
                  
                  <View style={{ backgroundColor: Colors.card, padding: 16, borderRadius: 12, marginBottom: 24 }}>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.text, marginBottom: 8 }}>Complaint Details</Text>
                    <Text style={{ color: Colors.secondaryText }}>Number: <Text style={{ color: Colors.text, fontWeight: '600' }}>{incidentDetails.complaint.complaint_number}</Text></Text>
                    <Text style={{ color: Colors.secondaryText }}>Category: <Text style={{ color: Colors.text, fontWeight: '600' }}>{incidentDetails.complaint.category}</Text></Text>
                    <Text style={{ color: Colors.secondaryText }}>Priority: <Text style={{ color: Colors.error, fontWeight: '800' }}>{incidentDetails.complaint.priority}</Text></Text>
                    <Text style={{ color: Colors.secondaryText }}>Location: <Text style={{ color: Colors.text, fontWeight: '600' }}>{incidentDetails.complaint.location}</Text></Text>
                    <Text style={{ color: Colors.secondaryText, marginTop: 8 }}>Description:</Text>
                    <Text style={{ color: Colors.text, marginTop: 4 }}>{incidentDetails.complaint.description}</Text>
                  </View>
                  
                  {!incidentDetails.complaint.critical_alert_acknowledged ? (
                    <TouchableOpacity 
                      style={{ backgroundColor: Colors.error, padding: 16, borderRadius: 12, alignItems: 'center' }}
                      onPress={() => acknowledgeIncident(incidentDetails.complaint.id)}
                    >
                      <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>ACKNOWLEDGE INCIDENT</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={{ backgroundColor: Colors.success, padding: 16, borderRadius: 12, alignItems: 'center' }}>
                      <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>ACKNOWLEDGED</Text>
                    </View>
                  )}
                  
                  <TouchableOpacity 
                    style={{ backgroundColor: Colors.card, padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 12, borderWidth: 1, borderColor: Colors.border }}
                    onPress={() => {
                        setShowIncidentModal(null);
                        router.push({ pathname: '/complaint-details', params: { id: incidentDetails.complaint.id } });
                    }}
                  >
                    <Text style={{ color: Colors.text, fontSize: 16, fontWeight: '700' }}>Open in Standard View</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <ActivityIndicator size="large" color={Colors.error} />
              )}
           </ScrollView>
        </SafeAreaView>
      </Modal>
"""

if "{/* Critical Incident Banner */}" not in content:
    content = content.replace("<ScrollView \n        contentContainerStyle={styles.scrollContent}", 
                              banner_ui + "\n      <ScrollView \n        contentContainerStyle={styles.scrollContent}")


with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Patched dashboard.tsx successfully.")
