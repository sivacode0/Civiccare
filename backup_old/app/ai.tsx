import React, { useState, useRef } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Bot, Send, User, Sparkles, ArrowLeft } from 'lucide-react-native';
import { apiFetch } from '../src/utils/api';
import { useAuth } from '../src/context/AuthContext';

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: Date;
}

export default function AIChatbot() {
  const { user } = useAuth();
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      sender: 'ai',
      text: `Hello ${user?.name?.split(' ')[0] || 'Citizen'}! I'm CivicCare AI. I can help you report issues, track complaints, or answer questions about municipal services. How can I assist you today?`,
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: Message = { id: Date.now().toString(), sender: 'user', text: input, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await apiFetch('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message: userMsg.text }),
      });
      const aiMsg: Message = { id: (Date.now() + 1).toString(), sender: 'ai', text: response.reply || "I'm sorry, I couldn't process that request.", timestamp: new Date() };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      setMessages(prev => [...prev, { id: Date.now().toString(), sender: 'ai', text: "Network error. Unable to reach AI servers.", timestamp: new Date() }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-[#050508]"
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <View className="flex-1 px-4 pt-12">
        {/* Header */}
        <View className="flex-row items-center gap-4 mb-6 shrink-0">
          <Pressable onPress={() => router.back()} className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
            <ArrowLeft size={18} color="#94a3b8" />
          </Pressable>
          <View className="flex-row items-center gap-3 flex-1">
            <View className="w-12 h-12 rounded-2xl bg-red-600 flex items-center justify-center">
              <Bot size={24} color="#fff" />
            </View>
            <View>
              <View className="flex-row items-center gap-2">
                <Text className="text-xl font-black text-white">CivicCare AI</Text>
                <Sparkles size={14} color="#f87171" />
              </View>
              <View className="flex-row items-center gap-2 mt-0.5">
                <View className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <Text className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Online & Ready</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Chat Area */}
        <View className="flex-1 bg-white/5 rounded-t-3xl border border-white/10 overflow-hidden pb-20">
          <ScrollView 
            ref={scrollViewRef}
            onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
            className="flex-1 p-4"
          >
            {messages.map((msg) => {
              const isAi = msg.sender === 'ai';
              return (
                <View key={msg.id} className={`flex-row gap-3 max-w-[85%] mb-6 ${isAi ? 'mr-auto' : 'ml-auto flex-row-reverse'}`}>
                  <View className={`w-8 h-8 rounded-full flex items-center justify-center ${isAi ? 'bg-red-500/20' : 'bg-white/10'}`}>
                    {isAi ? <Bot size={16} color="#ef4444" /> : <User size={16} color="#cbd5e1" />}
                  </View>
                  <View className={`p-4 rounded-2xl ${isAi ? 'bg-white/5 border border-white/10 rounded-tl-sm' : 'bg-red-600 rounded-tr-sm'}`}>
                    <Text className={`text-sm ${isAi ? 'text-slate-300' : 'text-white'}`}>{msg.text}</Text>
                    <Text className={`text-[9px] mt-2 font-medium uppercase tracking-wider ${isAi ? 'text-slate-500' : 'text-red-200'}`}>
                      {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                </View>
              );
            })}
            
            {isLoading && (
              <View className="flex-row gap-3 max-w-[80%] mr-auto mb-6">
                <View className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center">
                  <Bot size={16} color="#ef4444" />
                </View>
                <View className="p-4 rounded-2xl bg-white/5 border border-white/10 rounded-tl-sm flex-row items-center gap-2">
                  <ActivityIndicator size="small" color="#ef4444" />
                  <Text className="text-xs text-slate-400 font-medium tracking-wider uppercase">Processing</Text>
                </View>
              </View>
            )}
          </ScrollView>

          {/* Quick Suggestions (only show if few messages) */}
          {messages.length < 3 && (
            <View className="px-4 pb-4">
              <Text className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 ml-2">Suggested queries</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row gap-2">
                {['Report water leakage', 'Track my complaint', 'Sanitation issue'].map((q, i) => (
                  <Pressable
                    key={q}
                    onPress={() => setInput(q)}
                    className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 mr-2"
                  >
                    <Text className="text-xs font-semibold text-slate-300">{q}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Input Area */}
          <View className="p-4 bg-black/40 border-t border-white/5">
            <View className="relative flex-row items-center">
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder="Describe your issue or ask a question..."
                placeholderTextColor="#64748b"
                onSubmitEditing={sendMessage}
                className="flex-1 bg-white/5 border border-white/10 rounded-2xl py-4 pl-4 pr-14 text-sm text-white"
              />
              <Pressable
                onPress={sendMessage}
                disabled={!input.trim() || isLoading}
                className={`absolute right-2 w-10 h-10 rounded-xl flex items-center justify-center ${!input.trim() || isLoading ? 'bg-white/10' : 'bg-red-600'}`}
              >
                <Send size={16} color={!input.trim() || isLoading ? "#64748b" : "#fff"} />
              </Pressable>
            </View>
            <Text className="text-center mt-3 text-[9px] text-slate-600 font-medium tracking-wider uppercase">
              AI can make mistakes. Verify important information.
            </Text>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
