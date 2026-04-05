import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Send, Loader2, Bot, User as UserIcon, Mic, MicOff } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GeminiService } from '../services/geminiService';
import { db } from '../firebase';
import { collection, addDoc, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { ChatMessage } from '../types';
import ReactMarkdown from 'react-markdown';
import { cn } from '../lib/utils';

export const ChatAssistant: React.FC = () => {
  const { profile, user } = useAuth();
  const lang = profile?.language || 'en';
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isListening, setIsListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user) {
      const q = query(
        collection(db, 'users', user.uid, 'chats'),
        orderBy('timestamp', 'asc'),
        limit(50)
      );
      return onSnapshot(q, (snapshot) => {
        setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatMessage)));
      }, (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${user.uid}/chats`);
      });
    }
  }, [user]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || !user || loading) return;

    const userMessage: ChatMessage = {
      userId: user.uid,
      role: 'user',
      content: input,
      timestamp: new Date().toISOString(),
    };

    setInput('');
    setLoading(true);

    try {
      await addDoc(collection(db, 'users', user.uid, 'chats'), userMessage);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/chats`);
    }

    try {
      const history = messages.map(m => ({
        role: m.role === 'user' ? 'user' as const : 'model' as const,
        parts: [{ text: m.content }]
      }));

      const aiResponse = await GeminiService.chat(input, history, lang);

      const assistantMessage: ChatMessage = {
        userId: user.uid,
        role: 'assistant',
        content: aiResponse || '',
        timestamp: new Date().toISOString(),
      };

      await addDoc(collection(db, 'users', user.uid, 'chats'), assistantMessage);
    } catch (error) {
      // If it's a Firestore error, handle it. If it's a Gemini error, we might want to show it differently.
      if (error instanceof Error && error.message.includes('Firestore Error')) {
        // Already handled or re-thrown
      } else {
        handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/chats`);
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleListening = () => {
    if (!('webkitSpeechRecognition' in window)) {
      alert(lang === 'ta' ? 'உங்கள் உலாவி குரல் உள்ளீட்டை ஆதரிக்கவில்லை.' : 'Your browser does not support speech recognition.');
      return;
    }

    const recognition = new (window as any).webkitSpeechRecognition();
    recognition.lang = lang === 'ta' ? 'ta-IN' : 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
    };

    if (isListening) {
      recognition.stop();
    } else {
      recognition.start();
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-12rem)] bg-white dark:bg-emerald-900 rounded-3xl shadow-xl border border-emerald-100 dark:border-emerald-800 overflow-hidden transition-colors duration-300">
      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
            <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-800 rounded-full flex items-center justify-center">
              <Bot className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-emerald-900 dark:text-emerald-50">
                {lang === 'ta' ? 'நான் உங்களுக்கு எப்படி உதவ முடியும்?' : 'How can I help you today?'}
              </h3>
              <p className="text-sm text-emerald-500 dark:text-emerald-400">
                {lang === 'ta' ? 'விவசாயம் குறித்த உங்கள் கேள்விகளைக் கேளுங்கள்.' : 'Ask me anything about farming, crops, or pests.'}
              </p>
            </div>
          </div>
        )}
        
        {messages.map((msg, i) => (
          <motion.div
            key={msg.id || i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              "flex gap-3 max-w-[85%]",
              msg.role === 'user' ? "ml-auto flex-row-reverse" : "mr-auto"
            )}
          >
            <div className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
              msg.role === 'user' ? "bg-emerald-600 dark:bg-emerald-500" : "bg-emerald-100 dark:bg-emerald-800"
            )}>
              {msg.role === 'user' ? <UserIcon className="w-5 h-5 text-white" /> : <Bot className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
            </div>
            <div className={cn(
              "p-3 rounded-2xl text-sm leading-relaxed shadow-sm",
              msg.role === 'user' ? "bg-emerald-600 dark:bg-emerald-500 text-white rounded-tr-none" : "bg-emerald-50 dark:bg-emerald-800 text-emerald-900 dark:text-emerald-50 rounded-tl-none"
            )}>
              <div className="prose prose-sm prose-emerald dark:prose-invert max-w-none">
                <ReactMarkdown>
                  {msg.content}
                </ReactMarkdown>
              </div>
            </div>
          </motion.div>
        ))}
        {loading && (
          <div className="flex gap-3 mr-auto">
            <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-800 flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="bg-emerald-50 dark:bg-emerald-800 p-3 rounded-2xl rounded-tl-none">
              <Loader2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 animate-spin" />
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      {/* Input Area */}
      <form onSubmit={handleSend} className="p-4 border-t border-emerald-100 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/50 flex gap-2 items-center">
        <button
          type="button"
          onClick={toggleListening}
          className={cn(
            "p-3 rounded-xl transition-all",
            isListening ? "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 animate-pulse" : "bg-white dark:bg-emerald-800 text-emerald-600 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-700"
          )}
        >
          {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={lang === 'ta' ? 'கேள்வியைக் கேட்கவும்...' : 'Ask a question...'}
          className="flex-1 bg-white dark:bg-emerald-800 border border-emerald-200 dark:border-emerald-700 rounded-xl px-4 py-3 text-sm text-emerald-900 dark:text-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="p-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 disabled:opacity-50 transition-all shadow-md"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
};
