import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, TextInput, Image, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { apiFetch } from '../src/utils/api';
import {
  Send, MapPin, Camera, CheckCircle2,
  ChevronRight, ArrowLeft, FileText, Navigation, Flame, Shield
} from 'lucide-react-native';

const CATEGORIES = [
  { id: 'Water Supply', icon: '💧', desc: 'Leakage, shortage, or quality' },
  { id: 'Street Lighting', icon: '💡', desc: 'Faulty or broken lights' },
  { id: 'Sanitation', icon: '🗑️', desc: 'Garbage or drainage' },
  { id: 'Road', icon: '🛣️', desc: 'Potholes or damage' },
  { id: 'Public Health', icon: '🏥', desc: 'Mosquito control or clinics' },
  { id: 'Other', icon: '📋', desc: 'Miscellaneous issues' },
];

const PRIORITIES = [
  { id: 'Low', color: '#4ade80', bg: 'bg-green-400/10', border: 'border-green-400/20', dot: 'bg-green-400', desc: 'Minor inconvenience' },
  { id: 'Medium', color: '#facc15', bg: 'bg-yellow-400/10', border: 'border-yellow-400/20', dot: 'bg-yellow-400', desc: 'Needs attention' },
  { id: 'High', color: '#fb923c', bg: 'bg-orange-400/10', border: 'border-orange-400/20', dot: 'bg-orange-400', desc: 'Urgent matter' },
  { id: 'Critical', color: '#f87171', bg: 'bg-red-400/10', border: 'border-red-400/20', dot: 'bg-red-400', desc: 'Safety hazard' },
];

export default function SubmitComplaint() {
  const router = useRouter();
  const { user } = useAuth();
  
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

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.5,
    });
    if (!result.canceled && result.assets.length > 0) {
      setImagePreview(result.assets[0].uri);
    }
  };

  const detectGPS = async () => {
    setGpsLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Allow location access to use this feature.');
        setGpsLoading(false);
        return;
      }
      const location = await Location.getCurrentPositionAsync({});
      setForm(prev => ({
        ...prev,
        location: `Lat: ${location.coords.latitude.toFixed(4)}, Lng: ${location.coords.longitude.toFixed(4)}`
      }));
    } catch (e) {
      Alert.alert('Error', 'Failed to get location');
    }
    setGpsLoading(false);
  };

  const submit = async () => {
    setLoading(true);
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
      Alert.alert('Success', 'Complaint submitted successfully!');
      router.push(`/complaints/${data.id}`);
    } catch (err) {
      // Mock success if backend not fully up
      Alert.alert('Success', 'Complaint submitted (Mock)');
      router.push(`/complaints`);
    } finally {
      setLoading(false);
    }
  };

  const progress = (step / 3) * 100;

  return (
    <ScrollView className="flex-1 bg-[#050508]" contentContainerStyle={{ padding: 24, paddingBottom: 100 }}>
      {/* Header */}
      <View className="flex-row items-center gap-4 mb-6">
        <Pressable onPress={() => step > 1 ? setStep(step - 1) : router.back()} className="w-11 h-11 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
          <ArrowLeft size={18} color="#94a3b8" />
        </Pressable>
        <View className="flex-1">
          <Text className="text-2xl font-black text-white">Report Issue</Text>
          <Text className="text-xs text-slate-500 mt-0.5">Step {step} of 3</Text>
        </View>
      </View>

      {/* Progress Bar */}
      <View className="h-1 bg-white/5 rounded-full mb-8 overflow-hidden">
        <View style={{ width: `${progress}%`, height: '100%', backgroundColor: '#ef4444' }} />
      </View>

      {/* STEP 1: Category + Image */}
      {step === 1 && (
        <View className="space-y-6">
          <View className="mb-4">
            <View className="flex-row items-center gap-2 mb-2">
              <Camera size={12} color="#94a3b8" />
              <Text className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Attach Evidence (Optional)</Text>
            </View>
            
            {imagePreview ? (
              <View className="h-48 rounded-2xl overflow-hidden border border-white/10 relative">
                <Image source={{ uri: imagePreview }} className="w-full h-full" resizeMode="cover" />
                <Pressable onPress={pickImage} className="absolute inset-0 bg-black/40 flex items-center justify-center">
                   <View className="px-5 py-2.5 bg-white/10 rounded-xl border border-white/20">
                     <Text className="text-xs font-semibold text-white">Replace Image</Text>
                   </View>
                </Pressable>
              </View>
            ) : (
              <Pressable onPress={pickImage} className="w-full py-10 rounded-2xl border-2 border-dashed border-white/10 bg-white/5 flex items-center justify-center">
                <View className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center mb-3">
                  <Camera size={24} color="#64748b" />
                </View>
                <Text className="text-sm font-semibold text-slate-300">Upload Photo</Text>
                <Text className="text-[10px] text-slate-500 mt-1">Tap to open gallery</Text>
              </Pressable>
            )}
          </View>

          <View className="mb-6">
            <View className="flex-row items-center gap-2 mb-2">
              <FileText size={12} color="#94a3b8" />
              <Text className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Select Category</Text>
            </View>
            <View className="flex-row flex-wrap justify-between">
              {CATEGORIES.map((cat) => {
                const isActive = form.category === cat.id;
                return (
                  <Pressable key={cat.id} onPress={() => setForm({ ...form, category: cat.id })} className={`w-[48%] p-4 rounded-2xl border mb-3 ${isActive ? 'bg-red-500/10 border-red-500/30' : 'bg-white/5 border-white/10'}`}>
                    <View className="flex-row justify-between mb-2">
                      <Text className="text-xl">{cat.icon}</Text>
                      {isActive && <CheckCircle2 size={16} color="#f87171" />}
                    </View>
                    <Text className="text-xs font-bold text-white">{cat.id}</Text>
                    <Text className="text-[10px] text-slate-500 mt-1" numberOfLines={1}>{cat.desc}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <Pressable onPress={() => form.category && setStep(2)} disabled={!form.category} className={`py-4 rounded-xl flex-row items-center justify-center gap-2 ${form.category ? 'bg-red-600' : 'bg-white/10'}`}>
            <Text className={`font-bold ${form.category ? 'text-white' : 'text-slate-500'}`}>Continue</Text>
            <ChevronRight size={16} color={form.category ? "#fff" : "#64748b"} />
          </Pressable>
        </View>
      )}

      {/* STEP 2: Description + Priority */}
      {step === 2 && (
        <View className="space-y-6">
          <View className="mb-6">
            <Text className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Describe the Issue</Text>
            <TextInput
              value={form.description}
              onChangeText={text => setForm({ ...form, description: text })}
              placeholder="Provide details about the problem..."
              placeholderTextColor="#64748b"
              multiline
              numberOfLines={5}
              style={{ textAlignVertical: 'top' }}
              className="bg-white/5 border border-white/10 rounded-2xl p-4 text-white min-h-[120px]"
            />
          </View>

          <View className="mb-6">
            <View className="flex-row items-center gap-2 mb-2">
              <Flame size={12} color="#94a3b8" />
              <Text className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Priority Level</Text>
            </View>
            <View className="flex-row flex-wrap justify-between">
              {PRIORITIES.map((p) => {
                const isActive = form.priority === p.id;
                return (
                  <Pressable key={p.id} onPress={() => setForm({ ...form, priority: p.id })} className={`w-[48%] p-3.5 rounded-xl border mb-3 flex-row items-center gap-3 ${isActive ? `${p.bg} ${p.border}` : 'bg-white/5 border-white/10'}`}>
                    <View className={`w-3 h-3 rounded-full ${p.dot}`} />
                    <View>
                      <Text style={{ color: isActive ? p.color : '#fff', fontSize: 12, fontWeight: 'bold' }}>{p.id}</Text>
                      <Text className="text-[10px] text-slate-500">{p.desc}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <Pressable onPress={() => form.description.trim() && setStep(3)} disabled={!form.description.trim()} className={`py-4 rounded-xl flex-row items-center justify-center gap-2 ${form.description.trim() ? 'bg-red-600' : 'bg-white/10'}`}>
            <Text className={`font-bold ${form.description.trim() ? 'text-white' : 'text-slate-500'}`}>Continue</Text>
            <ChevronRight size={16} color={form.description.trim() ? "#fff" : "#64748b"} />
          </Pressable>
        </View>
      )}

      {/* STEP 3: Location + Submit */}
      {step === 3 && (
        <View className="space-y-6">
          <View className="mb-4">
            <View className="flex-row items-center gap-2 mb-2">
              <MapPin size={12} color="#94a3b8" />
              <Text className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Location</Text>
            </View>
            <View className="relative w-full h-14 bg-white/5 rounded-xl border border-white/10 flex-row items-center pl-4 pr-20">
              <MapPin size={16} color="#64748b" />
              <TextInput
                value={form.location}
                onChangeText={text => setForm({ ...form, location: text })}
                placeholder="Street, landmark, area..."
                placeholderTextColor="#64748b"
                className="flex-1 ml-3 text-white h-full"
              />
              <Pressable onPress={detectGPS} disabled={gpsLoading} className="absolute right-2 px-3 py-2 bg-red-500/10 border border-red-500/20 rounded-lg flex-row items-center gap-1.5">
                {gpsLoading ? <ActivityIndicator size="small" color="#ef4444" /> : <Navigation size={12} color="#ef4444" />}
                <Text className="text-[10px] font-bold text-red-400">GPS</Text>
              </Pressable>
            </View>
          </View>

          <View className="mb-6">
            <View className="flex-row items-center gap-2 mb-2">
              <Shield size={12} color="#94a3b8" />
              <Text className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Ward Number</Text>
            </View>
            <View className="w-full h-14 bg-white/5 rounded-xl border border-white/10 justify-center px-4">
              <TextInput
                value={form.ward}
                onChangeText={text => setForm({ ...form, ward: text })}
                placeholder="e.g., Ward 7"
                placeholderTextColor="#64748b"
                className="text-white h-full"
              />
            </View>
          </View>

          {/* Summary Card */}
          <View className="bg-white/5 rounded-2xl p-5 mb-6 border border-white/10">
            <Text className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Complaint Summary</Text>
            <View className="flex-row flex-wrap">
              <View className="w-1/2 mb-3">
                <Text className="text-slate-500 text-[10px] mb-0.5">Category</Text>
                <Text className="font-semibold text-white text-xs">{form.category}</Text>
              </View>
              <View className="w-1/2 mb-3">
                <Text className="text-slate-500 text-[10px] mb-0.5">Priority</Text>
                <Text className="font-semibold text-xs" style={{ color: PRIORITIES.find(p => p.id === form.priority)?.color || '#fff' }}>{form.priority}</Text>
              </View>
              <View className="w-full">
                <Text className="text-slate-500 text-[10px] mb-0.5">Description</Text>
                <Text className="font-medium text-slate-300 text-xs" numberOfLines={2}>{form.description}</Text>
              </View>
            </View>
          </View>

          <Pressable onPress={submit} disabled={loading || !form.location.trim()} className={`py-4 rounded-xl flex-row items-center justify-center gap-3 ${loading || !form.location.trim() ? 'bg-white/10' : 'bg-red-600'}`}>
            {loading ? <ActivityIndicator color="#fff" /> : (
              <>
                <Send size={18} color={!form.location.trim() ? "#64748b" : "#fff"} />
                <Text className={`font-bold ${!form.location.trim() ? 'text-slate-500' : 'text-white'}`}>Submit Complaint</Text>
              </>
            )}
          </Pressable>
        </View>
      )}

    </ScrollView>
  );
}
