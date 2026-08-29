import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, Pressable, TextInput, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { supabase } from '../../src/utils/supabase';
import {
  ArrowLeft, MapPin, Clock, Check, AlertTriangle, XCircle,
  User, Phone, Shield, FileText, Zap, History
} from 'lucide-react-native';

const STATUS_STYLE: Record<string, { color: string; bg: string; icon: any }> = {
  'Pending':     { color: '#fbbf24', bg: 'bg-amber-400/10', icon: AlertTriangle },
  'In Progress': { color: '#ef4444', bg: 'bg-red-400/10',   icon: Clock },
  'Resolved':    { color: '#34d399', bg: 'bg-emerald-400/10', icon: Check },
  'Rejected':    { color: '#64748b', bg: 'bg-slate-500/10',   icon: XCircle },
};

export default function ComplaintDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { isAdmin } = useAuth();
  
  const [complaint, setComplaint] = useState<any>(null);
  const [updates, setUpdates] = useState<any[]>([]);
  const [reporter, setReporter] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [newUpdate, setNewUpdate] = useState('');

  const fetchData = async () => {
    try {
      // Fetch complaint
      const { data: compData, error: compErr } = await supabase.from('complaints').select('*').eq('id', id).single();
      if (compErr) throw compErr;
      setComplaint(compData);

      // Fetch reporter info
      if (compData.user_id) {
        const { data: repData } = await supabase.from('profiles').select('name, phone').eq('id', compData.user_id).single();
        if (repData) setReporter(repData);
      }

      // Fetch timeline updates
      const { data: updData, error: updErr } = await supabase.from('complaint_updates').select('*').eq('complaint_id', id).order('created_at', { ascending: true });
      if (updErr) throw updErr;
      setUpdates(updData || []);
    } catch (err: any) {
      console.warn('Fetch complaint error:', err.message);
      setComplaint({
        id: id, ticket_id: 'TKT-123', category: 'Infrastructure', description: 'Sample detailed description',
        location: 'Main Street', ward: 'Ward 1', priority: 'High', status: 'Pending', created_at: new Date().toISOString()
      });
      setUpdates([{ id: '1', created_at: new Date().toISOString(), message: 'Initial report filed', is_system_generated: true }]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const updateStatus = async (status: string) => {
    setUpdating(true);
    try {
      const { error } = await supabase.from('complaints').update({ status }).eq('id', id);
      if (error) throw error;
      Alert.alert('Success', `Status updated to ${status}`);
      await fetchData();
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  const addUpdate = async () => {
    if (!newUpdate.trim()) return;
    setUpdating(true);
    try {
      const { error } = await supabase.from('complaint_updates').insert([{
        complaint_id: id,
        message: newUpdate,
        is_system_generated: false
      }]);
      if (error) throw error;
      setNewUpdate('');
      await fetchData();
      Alert.alert('Success', 'Log entry added');
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to add update');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 bg-[#050508] items-center justify-center">
        <ActivityIndicator size="large" color="#ef4444" />
      </View>
    );
  }

  if (!complaint) {
    return (
      <View className="flex-1 bg-[#050508] items-center justify-center px-6">
        <XCircle size={64} color="#ef4444" className="mb-6 opacity-50" />
        <Text className="text-2xl font-black text-white uppercase tracking-widest mb-2">Record Not Found</Text>
        <Text className="text-slate-500 font-medium uppercase tracking-[0.2em] text-[10px] mb-8">Data unavailable or corrupted</Text>
        <Pressable onPress={() => router.back()} className="px-10 py-4 bg-red-600 rounded-2xl">
          <Text className="text-white font-black uppercase tracking-[0.3em] text-[10px]">Return</Text>
        </Pressable>
      </View>
    );
  }

  const st = STATUS_STYLE[complaint.status] || STATUS_STYLE['Pending'];

  return (
    <View className="flex-1 bg-[#050508]">
      {/* Header */}
      <View className="px-6 pt-12 pb-6 flex-row items-center justify-between bg-black/40 border-b border-white/5">
        <View className="flex-row items-center gap-4">
          <Pressable onPress={() => router.back()} className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
            <ArrowLeft size={18} color="#94a3b8" />
          </Pressable>
          <View>
            <Text className="text-[9px] font-black text-slate-600 uppercase tracking-[0.3em] mb-0.5">Audit Log</Text>
            <Text className="text-lg font-black text-white uppercase">{complaint.ticket_id || id?.slice(0, 12)}</Text>
          </View>
        </View>
        <View className={`flex-row items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 ${st.bg}`}>
          <st.icon size={12} color={st.color} />
          <Text style={{ color: st.color, fontSize: 10, fontWeight: '900', textTransform: 'uppercase' }}>{complaint.status}</Text>
        </View>
      </View>

      <ScrollView className="flex-1 px-6 pt-6" contentContainerStyle={{ paddingBottom: 100 }}>
        
        {/* Core Details */}
        <View className="bg-white/5 rounded-3xl p-6 border border-white/10 mb-6">
          <View className="flex-row items-center justify-between mb-6">
            <View className="flex-row items-center gap-3">
              <View className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center border border-white/10">
                <FileText size={20} color="#ef4444" />
              </View>
              <Text className="text-xl font-black text-white uppercase">{complaint.category}</Text>
            </View>
            <View className="items-end">
              <Text className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">Enlisted On</Text>
              <Text className="text-[10px] font-bold text-slate-300">{new Date(complaint.created_at).toLocaleDateString()}</Text>
            </View>
          </View>
          
          <View className="p-4 bg-white/5 rounded-2xl border border-white/5 mb-6">
            <Text className="text-sm text-slate-300 leading-relaxed italic">"{complaint.description}"</Text>
          </View>

          <View className="flex-row gap-3 mb-6">
            <View className="flex-1 bg-white/5 rounded-2xl p-4 border border-white/5 flex-row items-center gap-3">
              <View className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center">
                <MapPin size={16} color="#64748b" />
              </View>
              <View>
                <Text className="text-[8px] font-black text-slate-600 uppercase tracking-widest mb-0.5">Location</Text>
                <Text className="text-xs font-bold text-slate-300" numberOfLines={1}>{complaint.location}</Text>
              </View>
            </View>
            <View className="flex-1 bg-white/5 rounded-2xl p-4 border border-white/5 flex-row items-center gap-3">
              <View className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center">
                <Shield size={16} color="#64748b" />
              </View>
              <View>
                <Text className="text-[8px] font-black text-slate-600 uppercase tracking-widest mb-0.5">Division</Text>
                <Text className="text-xs font-bold text-slate-300" numberOfLines={1}>{complaint.ward}</Text>
              </View>
            </View>
          </View>

          <View className="flex-row items-center justify-between pt-4 border-t border-white/5">
            <View>
              <Text className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">Priority Index</Text>
              <Text className={`text-xs font-black uppercase ${complaint.priority === 'High' || complaint.priority === 'Critical' ? 'text-red-500' : 'text-amber-500'}`}>
                {complaint.priority || 'Medium'} Assessment
              </Text>
            </View>
          </View>
        </View>

        {/* Reporter Info */}
        {reporter && (
          <View className="bg-white/5 rounded-3xl p-6 border border-white/10 mb-6">
            <View className="flex-row items-center gap-2 mb-4">
              <User size={14} color="#ef4444" />
              <Text className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Reporter Registry</Text>
            </View>
            <View className="flex-row items-center gap-4 p-3 bg-white/5 rounded-2xl border border-white/5 mb-3">
              <View className="w-10 h-10 rounded-xl bg-red-600 flex items-center justify-center">
                <Text className="text-lg font-black text-white">{reporter.name?.charAt(0)}</Text>
              </View>
              <View>
                <Text className="text-sm font-black text-white uppercase">{reporter.name}</Text>
                <Text className="text-[9px] font-black text-slate-500 uppercase">Citizen</Text>
              </View>
            </View>
            <View className="flex-row items-center gap-3 p-3 bg-white/5 rounded-2xl border border-white/5">
              <Phone size={14} color="#64748b" />
              <Text className="text-xs font-bold text-slate-400">{reporter.phone || 'COMMS_OFFLINE'}</Text>
            </View>
          </View>
        )}

        {/* Timeline */}
        <View className="bg-white/5 rounded-3xl p-6 border border-white/10 mb-6">
          <View className="flex-row items-center gap-2 mb-6">
            <History size={14} color="#ef4444" />
            <Text className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Neural Timeline</Text>
          </View>
          
          <View className="space-y-6 relative ml-2">
            <View className="absolute left-[3px] top-2 bottom-2 w-px bg-white/10" />
            {updates.length === 0 ? (
              <Text className="text-xs text-slate-500 ml-6">No updates logged yet.</Text>
            ) : (
              updates.map((up, i) => (
                <View key={up.id} className="relative pl-8 mb-4">
                  <View className="absolute left-[-2px] top-1 w-3 h-3 rounded-full bg-red-600" />
                  <Text className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">
                    {new Date(up.created_at).toLocaleString()} · {up.is_system_generated ? 'SYS' : 'USR'}_LOG
                  </Text>
                  <View className="p-4 bg-white/5 rounded-2xl border border-white/5">
                    <Text className="text-xs font-medium text-slate-300">{up.message}</Text>
                  </View>
                </View>
              ))
            )}
          </View>
        </View>

        {/* Admin Tools */}
        {isAdmin && (
          <View className="bg-red-500/5 rounded-3xl p-6 border border-red-500/20 mb-6">
            <View className="flex-row items-center gap-2 mb-4">
              <Shield size={14} color="#ef4444" />
              <Text className="text-[10px] font-black text-red-500 uppercase tracking-widest">Override Terminal (Admin)</Text>
            </View>

            <View className="flex-row flex-wrap justify-between mb-6 gap-y-2">
              {['Pending', 'In Progress', 'Resolved', 'Rejected'].map(s => (
                <Pressable
                  key={s}
                  onPress={() => updateStatus(s)}
                  disabled={updating}
                  className={`w-[48%] py-3 rounded-xl border items-center justify-center ${complaint.status === s ? 'bg-red-600 border-red-500' : 'bg-white/5 border-white/10'}`}
                >
                  <Text className={`text-[9px] font-black uppercase tracking-widest ${complaint.status === s ? 'text-white' : 'text-slate-400'}`}>{s}</Text>
                </Pressable>
              ))}
            </View>

            <View className="pt-4 border-t border-white/10">
              <Text className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2 ml-1">Manual Audit Entry</Text>
              <TextInput
                value={newUpdate}
                onChangeText={setNewUpdate}
                multiline
                numberOfLines={3}
                placeholder="Input neural update..."
                placeholderTextColor="#64748b"
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-2xl text-white text-xs mb-3"
                style={{ textAlignVertical: 'top' }}
              />
              <Pressable
                onPress={addUpdate}
                disabled={updating || !newUpdate.trim()}
                className={`w-full py-4 rounded-xl flex-row items-center justify-center gap-2 ${updating || !newUpdate.trim() ? 'bg-white/10' : 'bg-white/20 border border-white/20'}`}
              >
                <Zap size={14} color={updating || !newUpdate.trim() ? '#64748b' : '#ef4444'} />
                <Text className={`text-[10px] font-black uppercase tracking-widest ${updating || !newUpdate.trim() ? 'text-slate-500' : 'text-white'}`}>
                  Synchronize Log
                </Text>
              </Pressable>
            </View>
          </View>
        )}

      </ScrollView>
    </View>
  );
}
