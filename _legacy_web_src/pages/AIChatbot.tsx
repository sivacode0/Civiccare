import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Bot, Send, User, Loader2, Sparkles, Zap, Shield, ArrowLeft } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { useAuth } from '../context/AuthContext';

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: Date;
}

export function AIChatbot() {
  const { user } = useAuth();
  const navigate = useNavigate();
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
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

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
    <Layout>
      <div className="h-screen flex flex-col pt-16 pb-20 px-4 sm:px-6 max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6 shrink-0">
          <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-xl glass-card flex items-center justify-center text-slate-400 hover:text-white transition-all">
            <ArrowLeft size={18} />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-red-600 to-rose-600 flex items-center justify-center shadow-glow-sm">
              <Bot size={24} className="text-white" />
            </div>
            <div>
              <h1 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
                CivicCare AI <Sparkles size={14} className="text-red-400" />
              </h1>
              <div className="flex items-center gap-2 mt-0.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Online & Ready</p>
              </div>
            </div>
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 glass-morph rounded-3xl overflow-hidden flex flex-col relative border-white/5">
          <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-red-900/10 to-transparent pointer-events-none" />
          
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
            {messages.map((msg, i) => {
              const isAi = msg.sender === 'ai';
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-3 max-w-[85%] ${isAi ? 'mr-auto' : 'ml-auto flex-row-reverse'}`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${isAi ? 'bg-red-500/20 text-red-500' : 'bg-white/10 text-slate-300'}`}>
                    {isAi ? <Bot size={16} /> : <User size={16} />}
                  </div>
                  <div className={`p-4 rounded-2xl ${isAi ? 'bg-white/[0.03] border border-white/5 text-slate-300 rounded-tl-sm' : 'bg-red-600 text-white rounded-tr-sm shadow-glow-sm'}`}>
                    <p className="text-sm leading-relaxed">{msg.text}</p>
                    <p className={`text-[9px] mt-2 font-medium uppercase tracking-wider ${isAi ? 'text-slate-500' : 'text-red-200'}`}>
                      {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </motion.div>
              );
            })}
            
            {isLoading && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3 max-w-[80%] mr-auto">
                <div className="w-8 h-8 rounded-full bg-red-500/20 text-red-500 flex items-center justify-center shrink-0">
                  <Bot size={16} />
                </div>
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 rounded-tl-sm flex items-center gap-2">
                  <Loader2 size={14} className="text-red-500 animate-spin" />
                  <span className="text-xs text-slate-400 font-medium tracking-wider uppercase">Processing</span>
                </div>
              </motion.div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestions */}
          {messages.length < 3 && (
            <div className="px-4 pb-4">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 ml-2">Suggested queries</p>
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
                {['Report water leakage', 'Track my complaint', 'Sanitation issue'].map((q) => (
                  <button
                    key={q}
                    onClick={() => {
                      setInput(q);
                    }}
                    className="whitespace-nowrap px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 bg-white/[0.04] border border-white/[0.06] hover:bg-white/[0.08] transition-all"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input Area */}
          <div className="p-4 bg-black/40 border-t border-white/5 backdrop-blur-md">
            <form onSubmit={sendMessage} className="relative flex items-center">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Describe your issue or ask a question..."
                className="w-full bg-white/[0.05] border border-white/10 rounded-2xl py-4 pl-4 pr-14 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-red-500/30 focus:bg-white/[0.08] transition-all"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="absolute right-2 w-10 h-10 rounded-xl bg-red-600 hover:bg-red-500 disabled:bg-slate-800 disabled:text-slate-500 text-white flex items-center justify-center transition-all"
              >
                <Send size={16} className={input.trim() ? "translate-x-0.5" : ""} />
              </button>
            </form>
            <p className="text-center mt-3 text-[9px] text-slate-600 font-medium tracking-wider uppercase">
              AI can make mistakes. Verify important information.
            </p>
          </div>
        </div>
      </div>
    </Layout>
  );
}
