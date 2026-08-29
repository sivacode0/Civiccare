import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  useWindowDimensions,
  Animated,
  Keyboard,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Config } from '../../constants/config';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import ScreenContainer from '../../components/ScreenContainer';
import { api, handleApiError } from '../../services/api';
import { Send, Bot, User, AlertCircle, Sparkles } from 'lucide-react-native';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  timestamp: Date;
  temp_id?: string;
}

// Custom typing indicator for a premium feel
function TypingIndicator() {
  const { colors: Colors } = useTheme();
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animateDot = (value: Animated.Value, delay: number) => {
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(value, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
        ])
      );
    };

    const anim1 = animateDot(dot1, 0);
    const anim2 = animateDot(dot2, 150);
    const anim3 = animateDot(dot3, 300);

    anim1.start();
    anim2.start();
    anim3.start();

    return () => {
      anim1.stop();
      anim2.stop();
      anim3.stop();
    };
  }, [dot1, dot2, dot3]);

  const getStyle = (value: Animated.Value) => ({
    opacity: value.interpolate({
      inputRange: [0, 1],
      outputRange: [0.3, 1],
    }),
    transform: [
      {
        translateY: value.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -4],
        }),
      },
    ],
  });

  return (
    <View style={styles.typingContainer}>
      <Animated.View style={[styles.typingDot, { backgroundColor: Colors.secondaryText }, getStyle(dot1)]} />
      <Animated.View style={[styles.typingDot, { backgroundColor: Colors.secondaryText }, getStyle(dot2)]} />
      <Animated.View style={[styles.typingDot, { backgroundColor: Colors.secondaryText }, getStyle(dot3)]} />
    </View>
  );
}

function getGreeting(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  if (hour >= 17 && hour < 21) return 'Good evening';
  return 'Good night';
}

export default function ChatbotScreen() {
  const { colors: Colors } = useTheme();
  const { t } = useLanguage();
  const { width } = useWindowDimensions();

  const isWeb = Platform.OS === 'web';
  const isMobileApp = Platform.OS !== 'web';
  const isDesktopWeb = isWeb && width >= 768;

  // Ref for auto-scrolling
  const flatListRef = useRef<FlatList<Message>>(null);

  // States
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [wsConnected, setWsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUserMessage, setLastUserMessage] = useState<string>('');

  const messagesRef = useRef<Message[]>([]);

  // Keep messagesRef in sync with messages state
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Setup WebSocket connection with HTTP Long Polling fallback for true real-time synchronization
  useEffect(() => {
    let active = true;
    let ws: globalThis.WebSocket | null = null;
    let reconnectTimeout: any = null;
    let fallbackPollTimeout: any = null;
    let backoffDelay = 1000; // start with 1 second delay

    // Helper to get auth token
    const getToken = async () => {
      try {
        return Platform.OS === 'web'
          ? await AsyncStorage.getItem('auth_token')
          : await SecureStore.getItemAsync('auth_token');
      } catch (err) {
        return null;
      }
    };

    // Helper to add new messages to state safely
    const handleNewMessages = (newMsgs: Message[]) => {
      setMessages((prev) => {
        const updated = [...prev];
        let hasChanges = false;
        for (const newMsg of newMsgs) {
          const exists = updated.some(m => m.id === newMsg.id);
          if (exists) continue;
          
          if (newMsg.temp_id) {
            const tempIdx = updated.findIndex(m => m.id === newMsg.temp_id);
            if (tempIdx !== -1) {
              updated[tempIdx] = newMsg;
              hasChanges = true;
              continue;
            }
          }
          
          updated.push(newMsg);
          hasChanges = true;
        }
        return hasChanges ? updated : prev;
      });
    };

    // Fallback Long Polling loop (only runs when WebSocket is disconnected)
    const runFallbackPoll = async () => {
      if (!active) return;
      
      // If WebSocket is active and open, do not poll
      if (ws && ws.readyState === WebSocket.OPEN) {
        return;
      }

      try {
        const numericIds = messagesRef.current
          .map(m => parseInt(m.id))
          .filter(id => !isNaN(id));
        const lastId = numericIds.length > 0 ? Math.max(...numericIds) : 0;

        const response = await api.get(`/chat/sync?last_id=${lastId}`, { timeout: 30000 });
        
        if (!active) return;

        if (response.data && response.data.messages && response.data.messages.length > 0) {
          const formatted = response.data.messages.map((msg: any) => ({
            id: msg.id.toString(),
            text: msg.text,
            sender: msg.sender as 'user' | 'ai',
            timestamp: new Date(msg.timestamp),
            temp_id: msg.temp_id,
          }));
          handleNewMessages(formatted);
        }
        
        // Loop fallback poll immediately
        fallbackPollTimeout = setTimeout(runFallbackPoll, 500);
      } catch (err) {
        if (!active) return;
        // Wait 3 seconds on sync error before retrying
        fallbackPollTimeout = setTimeout(runFallbackPoll, 3000);
      }
    };

    // WebSocket connection initializer
    const connectWS = async () => {
      if (!active) return;

      try {
        const token = await getToken();
        if (!active) return;

        const wsUrl = Config.API_URL.replace(/^http/, 'ws') + '/chat/ws';
        const fullWsUrl = `${wsUrl}?token=${encodeURIComponent(token || '')}`;

        ws = new globalThis.WebSocket(fullWsUrl);

        ws.onopen = () => {
          if (!active) return;
          setWsConnected(true);
          backoffDelay = 1000; // Reset backoff on success
          if (fallbackPollTimeout) {
            clearTimeout(fallbackPollTimeout);
          }
          // Fetch any missed messages since the last loaded message ID
          fetchMissedMessages();
        };

        ws.onmessage = (event) => {
          if (!active) return;
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'new_message' && data.message) {
              const msg = data.message;
              const formattedMsg: Message = {
                id: msg.id.toString(),
                text: msg.text,
                sender: msg.sender as 'user' | 'ai',
                timestamp: new Date(msg.timestamp),
                temp_id: msg.temp_id,
              };
              handleNewMessages([formattedMsg]);
            }
          } catch (err) {
            // Ignore parse errors silently
          }
        };

        ws.onerror = () => {
          setWsConnected(false);
        };

        ws.onclose = () => {
          if (!active) return;
          setWsConnected(false);
          
          // Trigger fallback HTTP polling immediately
          if (!fallbackPollTimeout) {
            runFallbackPoll();
          }

          // Retry connection with exponential backoff
          reconnectTimeout = setTimeout(() => {
            connectWS();
          }, backoffDelay);
          backoffDelay = Math.min(backoffDelay * 2, 16000); // Back off up to 16s
        };
      } catch (err) {
        if (!active) return;
        setWsConnected(false);
        if (!fallbackPollTimeout) {
          runFallbackPoll();
        }
        reconnectTimeout = setTimeout(connectWS, 5000);
      }
    };

    // Utility to sync any messages that were created while offline
    const fetchMissedMessages = async () => {
      try {
        const numericIds = messagesRef.current
          .map(m => parseInt(m.id))
          .filter(id => !isNaN(id));
        const lastId = numericIds.length > 0 ? Math.max(...numericIds) : 0;

        const response = await api.get(`/chat/sync?last_id=${lastId}`);
        if (response.data && response.data.messages && response.data.messages.length > 0) {
          const formatted = response.data.messages.map((msg: any) => ({
            id: msg.id.toString(),
            text: msg.text,
            sender: msg.sender as 'user' | 'ai',
            timestamp: new Date(msg.timestamp),
            temp_id: msg.temp_id,
          }));
          handleNewMessages(formatted);
        }
      } catch (err) {
        // Missed messages will get caught by fallback loop if connection drops again
      }
    };

    connectWS();

    return () => {
      active = false;
      if (ws) {
        ws.close();
      }
      if (reconnectTimeout) {
        clearTimeout(reconnectTimeout);
      }
      if (fallbackPollTimeout) {
        clearTimeout(fallbackPollTimeout);
      }
    };
  }, []);

  // Fetch chat history from database on mount
  useEffect(() => {
    const loadChatHistory = async () => {
      try {
        setHistoryLoading(true);
        const response = await api.get('/chat/history');
        if (response.data && response.data.length > 0) {
          const formatted = response.data.map((msg: any) => ({
            id: msg.id.toString(),
            text: msg.text,
            sender: msg.sender as 'user' | 'ai',
            timestamp: new Date(msg.timestamp),
          }));
          setMessages(formatted);
        } else {
          // Empty history, set welcome message with correct local time greeting
          const hour = new Date().getHours();
          const greet = getGreeting(hour);
          setMessages([
            {
              id: 'welcome',
              text: `${greet}! 👋 I'm CivicCare AI. How can I help you with CivicCare?`,
              sender: 'ai',
              timestamp: new Date(),
            },
          ]);
        }
      } catch (err) {
        console.error('Failed to load chat history:', err);
        // Fallback to local timezone-based greeting
        const hour = new Date().getHours();
        const greet = getGreeting(hour);
        setMessages([
          {
            id: 'welcome',
            text: `${greet}! 👋 I'm CivicCare AI. How can I help you with CivicCare?`,
            sender: 'ai',
            timestamp: new Date(),
          },
        ]);
      } finally {
        setHistoryLoading(false);
      }
    };
    loadChatHistory();
  }, []);

  // Auto-scroll on new messages or loading state change
  const scrollToBottom = (animated = true) => {
    if (flatListRef.current) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated });
      }, 80);
    }
  };

  useEffect(() => {
    scrollToBottom(true);
  }, [messages, loading]);

  const handleSend = async () => {
    const textToSend = inputText.trim();
    if (!textToSend) return;

    await sendMessage(textToSend);
  };

  const sendMessage = async (textToSend: string) => {
    setError(null);
    setInputText('');
    setLastUserMessage(textToSend);

    const tempId = `user-${Date.now()}`;
    const userMsg: Message = {
      id: tempId,
      text: textToSend,
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      // Set timeout to 40 seconds (40000ms) to accommodate slow local Ollama prompt generation
      const response = await api.post('/chat', { 
        message: textToSend,
        local_hour: new Date().getHours(),
        temp_id: tempId
      }, { timeout: 40000 });
      
      const aiReply = response.data.response || response.data.reply;

      if (aiReply) {
        setMessages((prev) => {
          const aiMsgIdStr = response.data.ai_message_id?.toString();
          if (aiMsgIdStr && prev.some(m => m.id === aiMsgIdStr)) {
            return prev;
          }
          const exists = prev.some(m => 
            m.sender === 'ai' && m.text === aiReply && Math.abs(new Date(m.timestamp).getTime() - Date.now()) < 15000
          );
          if (exists) return prev;
          
          const aiMsg: Message = {
            id: aiMsgIdStr || `ai-${Date.now()}`,
            text: aiReply,
            sender: 'ai',
            timestamp: response.data.ai_timestamp ? new Date(response.data.ai_timestamp) : new Date(),
          };
          return [...prev, aiMsg];
        });
      }
    } catch (err) {
      console.error('Chatbot API Error:', err);
      const errorMsg = handleApiError(err);
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const formatMessageTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Keyboard dismiss utility for mobile
  const handleKeyPress = (e: any) => {
    if (Platform.OS === 'web' && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const containerStyle = isDesktopWeb ? styles.webChatContainer : styles.mobileChatContainer;
  const messageRowMaxWidth = isDesktopWeb ? '70%' : '85%';

  if (historyLoading) {
    return (
      <ScreenContainer scrollable={false} noBottomInset={true}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background }}>
          <ActivityIndicator size="large" color={Colors.primaryLight} />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer 
      scrollable={false} 
      noBottomInset={true}
      contentContainerStyle={{
        paddingHorizontal: 0,
        paddingVertical: 0,
        flex: 1,
        width: '100%',
      }}
    >
      <View style={[containerStyle, { backgroundColor: isDesktopWeb ? Colors.card : 'transparent' }]}>
        {/* CivicCare AI Header */}
        <View style={[styles.chatHeader, { borderBottomColor: Colors.border }]}>
          <View style={styles.headerInfo}>
            <View style={[styles.avatarIconBg, { backgroundColor: Colors.primary + '15' }]}>
              <Bot size={22} color={Colors.primaryLight} />
            </View>
            <View>
              <View style={styles.headerTitleRow}>
                <Text style={[styles.headerTitleText, { color: Colors.text }]}>CivicCare AI</Text>
                <View style={[styles.statusIndicator, { backgroundColor: wsConnected ? '#22c55e' : '#eab308' }]} />
              </View>
              <Text style={[styles.headerSubtitleText, { color: Colors.secondaryText }]}>
                {t('Chatbot')} Assistant • {wsConnected ? 'Online' : 'Reconnecting...'}
              </Text>
            </View>
          </View>
          <Sparkles size={18} color={Colors.primaryLight} style={styles.sparkIcon} />
        </View>

        {/* Conversation Area */}
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          style={{ flex: 1 }}
          contentContainerStyle={styles.messageList}
          showsVerticalScrollIndicator={Platform.OS === 'web'}
          renderItem={({ item }) => {
            const isUser = item.sender === 'user';
            return (
              <View style={[styles.messageRow, isUser ? styles.userRow : styles.aiRow, { maxWidth: messageRowMaxWidth }]}>
                {!isUser && (
                  <View style={[styles.bubbleAvatar, { backgroundColor: Colors.secondaryCard }]}>
                    <Bot size={14} color={Colors.primaryLight} />
                  </View>
                )}
                <View
                  style={[
                    styles.messageBubble,
                    isUser
                      ? [styles.userBubble, { backgroundColor: Colors.primary }]
                      : [styles.aiBubble, { backgroundColor: Colors.secondaryCard, borderColor: Colors.border }],
                  ]}
                >
                  <Text style={[styles.messageText, { color: isUser ? '#ffffff' : Colors.text }]}>
                    {item.text}
                  </Text>
                  <Text style={[styles.messageTime, { color: isUser ? '#ffffff90' : Colors.secondaryText }]}>
                    {formatMessageTime(item.timestamp)}
                  </Text>
                </View>
                {isUser && (
                  <View style={[styles.bubbleAvatar, { backgroundColor: Colors.primary + '20' }]}>
                    <User size={14} color={Colors.primaryLight} />
                  </View>
                )}
              </View>
            );
          }}
          ListFooterComponent={
            loading ? (
              <View style={[styles.messageRow, styles.aiRow, { maxWidth: messageRowMaxWidth }]}>
                <View style={[styles.bubbleAvatar, { backgroundColor: Colors.secondaryCard }]}>
                  <Bot size={14} color={Colors.primaryLight} />
                </View>
                <View style={[styles.messageBubble, styles.aiBubble, { backgroundColor: Colors.secondaryCard, borderColor: Colors.border, flexShrink: 1 }]}>
                  <TypingIndicator />
                </View>
              </View>
            ) : null
          }
        />

        {/* Error Handler Alert Banner */}
        {error && (
          <View style={[styles.errorBanner, { backgroundColor: Colors.error + '10', borderColor: Colors.error }]}>
            <View style={styles.errorContent}>
              <AlertCircle size={18} color={Colors.error} />
              <Text style={[styles.errorText, { color: Colors.text }]} numberOfLines={2}>
                {error}
              </Text>
            </View>
            {lastUserMessage ? (
              <TouchableOpacity
                style={[styles.retryBtn, { backgroundColor: Colors.error }]}
                onPress={() => sendMessage(lastUserMessage)}
              >
                <Text style={styles.retryBtnText}>Retry</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}

        {/* Message Input Bottom Area */}
        <View style={[styles.inputWrapper, { borderTopColor: Colors.border, backgroundColor: isDesktopWeb ? Colors.card : Colors.background }]}>
          <View style={[styles.inputContainer, { backgroundColor: Colors.card, borderColor: Colors.border }]}>
            <TextInput
              style={[styles.textInput, { color: Colors.text }]}
              placeholder="Type your message..."
              placeholderTextColor={Colors.secondaryText}
              value={inputText}
              onChangeText={setInputText}
              onKeyPress={handleKeyPress}
              multiline
              maxLength={500}
            />
            <TouchableOpacity
              onPress={handleSend}
              disabled={!inputText.trim() || loading}
              style={[
                styles.sendBtn,
                { backgroundColor: inputText.trim() && !loading ? Colors.primary : Colors.secondaryCard },
              ]}
            >
              <Send size={16} color={inputText.trim() && !loading ? '#ffffff' : Colors.secondaryText} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  webChatContainer: {
    flex: 1,
    maxWidth: 1050,
    width: '100%',
    alignSelf: 'center',
    borderRadius: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 4,
    marginVertical: 10,
    overflow: 'hidden',
  },
  mobileChatContainer: {
    flex: 1,
    width: '100%',
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarIconBg: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerTitleText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#22c55e',
  },
  headerSubtitleText: {
    fontSize: 12,
    fontWeight: '500',
  },
  sparkIcon: {
    opacity: 0.8,
  },
  messageList: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    flexGrow: 1,
    gap: 14,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  userRow: {
    alignSelf: 'flex-end',
  },
  aiRow: {
    alignSelf: 'flex-start',
  },
  bubbleAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 2,
  },
  messageBubble: {
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 4,
    flexShrink: 1,
  },
  userBubble: {
    borderBottomRightRadius: 2,
  },
  aiBubble: {
    borderBottomLeftRadius: 2,
    borderWidth: 1,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  messageTime: {
    fontSize: 10,
    alignSelf: 'flex-end',
  },
  typingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
    paddingHorizontal: 8,
    height: 20,
  },
  typingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    gap: 12,
  },
  errorContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  retryBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  retryBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  inputWrapper: {
    padding: 12,
    borderTopWidth: 1,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 24,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    maxHeight: 100,
    paddingVertical: Platform.OS === 'ios' ? 6 : 4,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
});
