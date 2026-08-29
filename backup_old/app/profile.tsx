import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, Pressable, ActivityIndicator, Alert, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { supabase } from '../src/utils/supabase';
import { 
  User, Mail, Phone, MapPin, Calendar, Shield, LogOut, 
  Settings, ChevronRight, History, Activity, 
  Database, Check, Map, Sparkles
} from 'lucide-react-native';

const { width } = Dimensions.get('window');

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [complaints, setComplaints] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    const fetchComplaints = async () => {
      try {
        const { data, error } = await supabase
          .from('complaints')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });
          
        if (error) throw error;
        setComplaints(data || []);
      } catch (err: any) {
        console.warn('Profile fetch error:', err.message);
        setComplaints([
          { id: '1', status: 'Resolved', location: 'Downtown' },
          { id: '2', status: 'Resolved', location: 'Westside' }
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchComplaints();
  }, [user]);

  const completedCount = complaints.filter(c => c.status === 'Resolved').length;
  const rewardPoints = completedCount * 45 + Math.max(0, complaints.length - completedCount) * 15;
  const rewardTier = completedCount >= 5 ? 'Civic Champion' : 'Active Contributor';

  const handleLogout = async () => {
    try {
      await logout();
      router.replace('/login');
    } catch (e) {
      Alert.alert('Error', 'Failed to terminate neural link');
    }
  };

  if (!user) {
    return (
      <View className="flex-1 bg-[#050508] items-center justify-center">
        <ActivityIndicator color="#ef4444" />
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 bg-[#050508]" contentContainerStyle={{ paddingBottom: 100 }}>
      <View className="px-6 pt-12 space-y-6">
        
        {/* User Identity Card */}
        <View className="bg-white/5 rounded-3xl p-6 border border-white/10 relative overflow-hidden mt-4">
          <View className="absolute top-0 right-0 w-48 h-48 bg-red-600/10 rounded-full blur-3xl -mr-24 -mt-24" />
          
          <View className="flex-row items-center gap-6 relative z-10">
            <View className="relative">
              <View className="w-24 h-24 rounded-3xl bg-gradient-to-br from-red-600 to-rose-700 flex items-center justify-center border-2 border-white/10">
                <Text className="text-4xl font-black text-white">{user.name?.charAt(0) || 'U'}</Text>
              </View>
              <View className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-[#050508] border border-white/10 flex items-center justify-center">
                <Shield size={16} color="#ef4444" />
              </View>
            </View>

            <View className="flex-1">
              <Text className="text-[8px] font-black text-red-500 uppercase tracking-widest mb-1">Authorized Operator</Text>
              <Text className="text-2xl font-black text-white uppercase tracking-tight mb-2">{user.name}</Text>
              <View className="flex-row flex-wrap gap-2">
                <View className="px-3 py-1 rounded-full bg-white/5 border border-white/10 flex-row items-center gap-1.5">
                  <View className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                  <Text className="text-[8px] font-black text-slate-400 uppercase tracking-widest">ID: #{user.id?.slice(0,6)}</Text>
                </View>
                <View className="px-3 py-1 rounded-full bg-sky-500/10 border border-sky-500/20">
                  <Text className="text-[8px] font-black text-sky-400 uppercase tracking-widest">{user.role === 'admin' ? 'System Root' : 'Sector Unit'}</Text>
                </View>
              </View>
            </View>
          </View>

          <View className="flex-row gap-3 mt-6 pt-6 border-t border-white/5">
            <View className="flex-1 bg-white/5 rounded-2xl p-4 border border-white/5">
              <Text className="text-[8px] font-bold text-slate-500 uppercase tracking-widest mb-1">Reward Points</Text>
              <Text className="text-2xl font-black text-white">{rewardPoints}</Text>
            </View>
            <View className="flex-1 bg-white/5 rounded-2xl p-4 border border-white/5">
              <Text className="text-[8px] font-bold text-slate-500 uppercase tracking-widest mb-1">Tier</Text>
              <Text className="text-sm font-black text-sky-400 uppercase tracking-tighter mt-1">{rewardTier}</Text>
            </View>
          </View>
        </View>

        {/* Operational Stats Grid */}
        <View className="flex-row flex-wrap justify-between mt-2">
          {[
            { label: 'Reports Filed', value: complaints.length, icon: Database, color: '#60a5fa' },
            { label: 'Cases Resolved', value: completedCount, icon: Check, color: '#34d399' },
            { label: 'Sectors Active', value: [...new Set(complaints.map(c => c.location))].length, icon: Map, color: '#fbbf24' },
          ].map((stat, i) => (
            <View key={stat.label} className="w-[48%] bg-white/5 rounded-3xl p-5 border border-white/10 mb-4">
              <Text className="text-2xl font-black text-white mb-1">{loading ? '—' : stat.value}</Text>
              <Text className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-3">{stat.label}</Text>
              <stat.icon size={18} color={stat.color} />
            </View>
          ))}
        </View>

        {/* Identity Matrix */}
        <View className="bg-white/5 rounded-3xl p-6 border border-white/10 mt-2">
          <View className="flex-row items-center gap-2 mb-6">
            <Activity size={14} color="#ef4444" />
            <Text className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Identity Matrix</Text>
          </View>
          
          <View className="space-y-4">
            {[
              { label: 'Communication Hub', value: user.email, icon: Mail },
              { label: 'Mobile Frequency', value: user.phone || 'Not Configured', icon: Phone },
              { label: 'Designated Sector', value: `Ward ${user.ward || '00'}`, icon: MapPin },
              { label: 'Registry Date', value: new Date(user.joinedAt).toLocaleDateString(), icon: Calendar },
            ].map(item => (
              <View key={item.label} className="flex-row items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/5 mb-3">
                <View className="p-3 rounded-xl bg-white/5 text-slate-500">
                  <item.icon size={16} color="#94a3b8" />
                </View>
                <View>
                  <Text className="text-[8px] font-bold text-slate-600 uppercase tracking-widest mb-1">{item.label}</Text>
                  <Text className="text-xs font-bold text-slate-300">{item.value}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Action Buttons */}
        <View className="mt-4 gap-3">
          <Pressable onPress={() => Alert.alert('Info', 'Synchronization protocol active')} className="flex-row items-center justify-center gap-3 py-4 rounded-2xl bg-white/10">
            <Settings size={16} color="#94a3b8" />
            <Text className="text-[10px] font-black text-white uppercase tracking-widest">Core Config</Text>
          </Pressable>
          <Pressable onPress={handleLogout} className="flex-row items-center justify-center gap-3 py-4 rounded-2xl bg-red-600/10 border border-red-600/20">
            <LogOut size={16} color="#ef4444" />
            <Text className="text-[10px] font-black text-red-500 uppercase tracking-widest">Eject Link</Text>
          </Pressable>
        </View>

      </View>
    </ScrollView>
  );
}
