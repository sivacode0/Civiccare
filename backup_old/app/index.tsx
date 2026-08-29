import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, Pressable, TextInput, Platform, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import {
  Activity, Clock, Check, AlertTriangle,
  Search, Shield, Bot, PlusCircle, TrendingUp,
  MapPin, ChevronRight, Bell, Sparkles, XCircle,
  Trophy, Navigation, Settings as SettingsIcon, AlertCircle,
  Users, FileText, ArrowUpRight, ArrowDownRight, Zap
} from 'lucide-react-native';
import { apiFetch } from '../src/utils/api';

const STATUS_STYLE: Record<string, { color: string; bg: string; icon: any }> = {
  'Pending':     { color: 'text-amber-400', bg: 'bg-amber-400/10', icon: AlertTriangle },
  'In Progress': { color: 'text-blue-400',  bg: 'bg-blue-400/10',  icon: Clock },
  'Resolved':    { color: 'text-emerald-400', bg: 'bg-emerald-400/10', icon: Check },
  'Rejected':    { color: 'text-slate-400', bg: 'bg-slate-400/10', icon: XCircle },
};

export default function Dashboard() {
  const router = useRouter();
  const { user, isAdmin } = useAuth();
  const [stats, setStats] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [sRes, cRes] = await Promise.all([
          apiFetch('/stats').catch(() => ({ totalComplaints: 124, resolved: 89, inProgress: 24, avgResponse: '2.3h' })),
          apiFetch(`/complaints${user ? `?userId=${user.id}` : ''}`).catch(() => [
            { id: '1', category: 'Pothole', location: 'Main St', status: 'Pending', createdAt: new Date().toISOString(), description: 'Deep pothole' },
            { id: '2', category: 'Streetlight', location: 'Oak Ave', status: 'In Progress', createdAt: new Date().toISOString(), description: 'Broken light' }
          ]),
        ]);

        setStats([
          { label: 'Total Cases', value: sRes.totalComplaints || 0, icon: FileText, color: 'text-white', trend: '+18%', trendDir: 'up' },
          { label: 'Resolved', value: sRes.resolved || 0, icon: Check, color: 'text-emerald-400', trend: '+12%', trendDir: 'up' },
          { label: 'In Progress', value: sRes.inProgress || 0, icon: Clock, color: 'text-blue-400', trend: 'Live', trendDir: 'up' },
          { label: 'Avg Response', value: sRes.avgResponse || '2.3h', icon: Zap, color: 'text-amber-400', trend: '-15%', trendDir: 'down' },
        ]);
        setComplaints(cRes.slice(0, 5));
      } catch (err) {
        console.error("Failed to load dashboard data", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  const filtered = complaints.filter(c =>
    [c.category, c.location, c.description].some(f => f?.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <ScrollView className="flex-1 bg-[#050508]" contentContainerStyle={{ paddingBottom: 100 }}>
      {/* Greeting Header */}
      <View className="px-6 pt-12 pb-6 flex-row items-center justify-between">
        <View className="space-y-1">
          <Text className="text-sm font-medium text-slate-400">
            Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 18 ? 'Afternoon' : 'Evening'},
          </Text>
          <Text className="text-3xl font-black text-white tracking-tight">
            {user?.name?.split(' ')[0] || 'Citizen'} 👋
          </Text>
        </View>
        <View className="flex-row gap-3">
          {isAdmin && (
            <Pressable onPress={() => router.push('/admin')} className="w-11 h-11 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10">
              <Shield size={18} color="#ef4444" />
            </Pressable>
          )}
          <Pressable onPress={() => router.push('/notifications')} className="w-11 h-11 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10 relative">
            <Bell size={18} color="#94a3b8" />
            <View className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full" />
          </Pressable>
        </View>
      </View>

      <View className="px-6 space-y-6">
        {/* SOS Emergency Card */}
        <View className="rounded-3xl p-5 flex-row items-center justify-between bg-red-950/20 border border-red-500/20">
          <View className="flex-row items-center gap-4">
            <View className="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center">
              <AlertCircle size={20} color="#ef4444" />
            </View>
            <View>
              <Text className="text-sm font-bold text-white">Emergency SOS</Text>
              <Text className="text-[11px] text-slate-400">Alert dispatch with GPS</Text>
            </View>
          </View>
          <Pressable className="px-5 py-2.5 bg-red-600 rounded-xl">
            <Text className="text-white font-bold text-xs uppercase tracking-wider">SOS</Text>
          </Pressable>
        </View>

        {/* Search */}
        <View className="relative w-full h-12 bg-white/5 rounded-2xl border border-white/10 flex-row items-center px-4">
          <Search size={18} color="#64748b" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search complaints, locations..."
            placeholderTextColor="#64748b"
            className="flex-1 ml-3 text-white h-full"
          />
        </View>

        {/* KPI Cards */}
        <View className="flex-row flex-wrap justify-between">
          {loading ? (
            <View className="w-full h-32 items-center justify-center"><ActivityIndicator color="#3b82f6" /></View>
          ) : (
            stats.map((s, i) => (
              <View key={i} className="w-[48%] bg-white/5 rounded-2xl border border-white/10 p-4 mb-4">
                <View className="flex-row items-center justify-between mb-4">
                  <View className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center">
                    <s.icon size={16} color={s.label === 'Resolved' ? '#10b981' : s.label === 'In Progress' ? '#3b82f6' : s.label === 'Avg Response' ? '#f59e0b' : '#fff'} />
                  </View>
                </View>
                <Text className="text-2xl font-black text-white mb-1">{s.value}</Text>
                <Text className="text-[10px] font-medium text-slate-500 uppercase">{s.label}</Text>
              </View>
            ))
          )}
        </View>

        {/* Quick Actions */}
        <View className="mb-4">
          <View className="flex-row items-center gap-2 mb-4">
            <Sparkles size={16} color="#ef4444" />
            <Text className="text-base font-bold text-white">Quick Actions</Text>
          </View>
          
          <View className="flex-row flex-wrap justify-between">
            {[
              { label: 'Map View', desc: 'GPS Tracking', icon: Navigation, path: '/map', color: '#3b82f6' },
              { label: 'Community', desc: 'Ward Forum', icon: Users, path: '/community', color: '#818cf8' },
              { label: 'Rewards', desc: 'Achievements', icon: Trophy, path: '/rewards', color: '#f59e0b' },
              { label: 'AI Assistant', desc: 'Smart Help', icon: Bot, path: '/ai', color: '#22d3ee' },
            ].map((app, i) => (
              <Pressable key={i} onPress={() => router.push(app.path as any)} className="w-[48%] bg-white/5 rounded-2xl p-4 mb-4 flex-row items-center gap-3 border border-white/5">
                <View className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                  <app.icon size={18} color={app.color} />
                </View>
                <View className="flex-1">
                  <Text className="text-xs font-bold text-white">{app.label}</Text>
                  <Text className="text-[10px] text-slate-500" numberOfLines={1}>{app.desc}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Recent Complaints */}
        <View>
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center gap-2">
              <Activity size={16} color="#ef4444" />
              <Text className="text-base font-bold text-white">Recent Complaints</Text>
            </View>
            <Pressable onPress={() => router.push('/complaints')}>
              <Text className="text-xs font-semibold text-red-500">View All →</Text>
            </Pressable>
          </View>

          {loading ? (
             <ActivityIndicator color="#3b82f6" />
          ) : filtered.length === 0 ? (
            <View className="items-center py-8 bg-white/5 rounded-2xl border border-white/10">
              <FileText size={32} color="#475569" className="mb-3" />
              <Text className="text-sm text-slate-500">No complaints found</Text>
            </View>
          ) : (
            filtered.map((c) => {
              const st = STATUS_STYLE[c.status] || STATUS_STYLE['Pending'];
              return (
                <Pressable
                  key={c.id}
                  onPress={() => router.push(`/complaints/${c.id}`)}
                  className="bg-white/5 rounded-2xl p-4 mb-3 border border-white/10"
                >
                  <View className="flex-row items-start justify-between mb-2">
                    <Text className="text-xs font-bold text-white">{c.category}</Text>
                    <View className={`px-2 py-1 rounded-md flex-row items-center gap-1 ${st.bg}`}>
                       <st.icon size={10} color={st.color.replace('text-', '')} />
                       <Text style={{ color: st.color === 'text-amber-400' ? '#fbbf24' : st.color === 'text-emerald-400' ? '#34d399' : '#60a5fa', fontSize: 10, fontWeight: '600' }}>
                         {c.status}
                       </Text>
                    </View>
                  </View>
                  <Text className="text-sm text-slate-400 mb-3" numberOfLines={1}>{c.description}</Text>
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center gap-4">
                      <View className="flex-row items-center gap-1">
                        <MapPin size={10} color="#64748b" />
                        <Text className="text-[10px] text-slate-500">{c.location}</Text>
                      </View>
                      <View className="flex-row items-center gap-1">
                        <Clock size={10} color="#64748b" />
                        <Text className="text-[10px] text-slate-500">{new Date(c.createdAt).toLocaleDateString()}</Text>
                      </View>
                    </View>
                    <ChevronRight size={14} color="#475569" />
                  </View>
                </Pressable>
              );
            })
          )}
        </View>

      </View>
    </ScrollView>
  );
}
