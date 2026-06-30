import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { sendChatMessage } from '../utils/api';
import { MessageSquare, Send, Trash2, Globe, Brain, Loader2 } from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function SymptomChat() {
  const { user } = useAuth();
  const location = useLocation();
  
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hello! I am your SymptomSense conversational assistant. How can I help you understand your symptoms or health concerns today? (Please note I cannot provide final clinical diagnoses)."
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [language, setLanguage] = useState('English');
  const [loading, setLoading] = useState(false);

  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  // Handle navigation context from SymptomChecker
  useEffect(() => {
    if (location.state && location.state.symptoms) {
      const priorSymptoms = location.state.symptoms;
      const initialUserMsg = `I just ran a check for these symptoms: "${priorSymptoms}". Can we discuss this further?`;
      
      // We append user message, then call API
      const updatedMessages = [
        ...messages,
        { role: 'user', content: initialUserMsg }
      ];
      setMessages(updatedMessages);
      triggerChatReply(updatedMessages);
    }
  }, [location.state]);

  const triggerChatReply = async (messagesHistory) => {
    setLoading(true);
    try {
      const chatData = {
        messages: messagesHistory,
        language,
        age: user?.age || 30,
        gender: user?.gender || 'prefer_not_to_say'
      };

      const response = await sendChatMessage(chatData);
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: response.reply }
      ]);
    } catch (err) {
      console.error(err);
      const errorMsg = err.response?.data?.error || 'Failed to connect to the chatbot. Please try again.';
      toast.error(errorMsg);
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: "Sorry, I encountered an issue. Let me reset my connection. Please check your network and try again." }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const newUserMsg = { role: 'user', content: inputText };
    const updatedMessages = [...messages, newUserMsg];
    
    setMessages(updatedMessages);
    setInputText('');
    triggerChatReply(updatedMessages);
  };

  const handleClearChat = () => {
    setMessages([
      {
        role: 'assistant',
        content: "Conversation history cleared. How can I assist you with your health symptoms now?"
      }
    ]);
    toast.success('Chat history cleared.');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 h-[85vh] flex flex-col bg-[#0f0f13] space-y-4">
      
      {/* Top Header Card */}
      <div className="bg-[#13131b]/60 border border-indigo-950/40 px-6 py-4 rounded-2xl flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-500/10 p-2.5 rounded-xl border border-indigo-500/20">
            <Brain className="h-5 w-5 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-md font-bold text-white leading-tight">AI Health Assistant</h1>
            <p className="text-[10px] text-gray-500">Conversational clarifications regarding your symptom analysis</p>
          </div>
        </div>

        {/* Configuration Row */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-[#0f0f13] border border-indigo-950/40 rounded-xl px-2.5 py-1.5">
            <Globe className="h-3.5 w-3.5 text-gray-500" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-transparent text-xs text-gray-400 focus:outline-none cursor-pointer"
            >
              <option value="English">English</option>
              <option value="Hindi">Hindi (हिंदी)</option>
              <option value="Telugu">Telugu (తెలుగు)</option>
              <option value="Spanish">Spanish (Español)</option>
              <option value="French">French (Français)</option>
              <option value="German">German (Deutsch)</option>
              <option value="Arabic">Arabic (العربية)</option>
              <option value="Chinese">Chinese (中文)</option>
            </select>
          </div>

          <button
            onClick={handleClearChat}
            className="p-2 bg-indigo-950/20 border border-indigo-950/60 text-gray-400 hover:text-red-400 hover:border-red-500/30 rounded-xl transition-all"
            title="Clear Chat Logs"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Messages Room Container */}
      <div className="flex-1 bg-[#13131b]/40 border border-indigo-950/40 rounded-2xl p-6 overflow-y-auto space-y-4 shadow-inner">
        {messages.map((msg, idx) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={idx}
              className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                  isUser
                    ? 'bg-indigo-600 text-white rounded-tr-none'
                    : 'bg-[#181824] text-gray-200 border border-indigo-950/20 rounded-tl-none'
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>
              </div>
            </div>
          );
        })}

        {/* Typing Loader Indicator */}
        {loading && (
          <div className="flex w-full justify-start">
            <div className="bg-[#181824] text-gray-400 border border-indigo-950/20 rounded-2xl rounded-tl-none px-4 py-3 flex items-center gap-2">
              <span className="text-xs">Typing</span>
              <div className="flex gap-1">
                <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce delay-75" />
                <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce delay-150" />
                <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce delay-300" />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Chat Input Bar */}
      <form onSubmit={handleSendMessage} className="bg-[#13131b]/60 border border-indigo-950/40 p-3 rounded-2xl flex items-center gap-3">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Ask a follow-up question about your symptoms..."
          className="flex-1 rounded-xl border border-indigo-950/20 bg-[#0f0f13]/80 py-3 px-4 text-xs sm:text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
        />
        <button
          type="submit"
          disabled={loading || !inputText.trim()}
          className="p-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl transition-all shadow-md shadow-indigo-650/15"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
