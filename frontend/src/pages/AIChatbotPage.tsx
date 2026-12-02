import React, { useState, useEffect, useRef } from 'react';
import { 
  Bot, Send, Sparkles, User as UserIcon, Trash2, 
  ChevronDown, ChevronUp, Database, ArrowRight, ShieldCheck 
} from 'lucide-react';
import { chatApi } from '../api/client';
import { ChatMessage } from '../types';
import { useAuth } from '../context/AuthContext';

const SUGGESTED_PROMPTS = [
  'How much money did I spend this month?',
  'Which category has my highest spending?',
  'Compare my spending with last month',
  'Can I afford a ₹3,000 purchase right now?',
  'What is my savings progress on active goals?',
];

export const AIChatbotPage: React.FC = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [openAuditIdx, setOpenAuditIdx] = useState<number | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchHistory = async () => {
    try {
      const res = await chatApi.getHistory();
      if (res.data.length > 0) {
        setMessages(res.data);
      } else {
        // Default greeting
        setMessages([
          {
            role: 'assistant',
            content: `👋 Hello **${user?.full_name || 'Aarav'}**! I am **FinMate Assistant**, your personal financial AI.\n\nI have verified access to your database accounts, transactions, and budgets. Ask me any question about your spending, budget adherence, or purchase affordability!`,
          },
        ]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || isLoading) return;

    setInput('');
    const newMsg: ChatMessage = { role: 'user', content: text };
    setMessages((prev) => [...prev, newMsg]);
    setIsLoading(true);

    try {
      const res = await chatApi.sendMessage(text);
      const assistantMsg: ChatMessage = {
        role: 'assistant',
        content: res.data.reply,
        executed_tools: res.data.executed_tools,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: '⚠️ I encountered an error communicating with the financial backend tools. Please try again.',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClear = async () => {
    try {
      await chatApi.clearHistory();
      fetchHistory();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="h-[calc(100vh-8.5rem)] flex flex-col glass-panel rounded-3xl overflow-hidden border border-slate-800">
      {/* Chat Header */}
      <div className="px-6 py-4 border-b border-slate-800/80 bg-slate-950/70 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-cyan-500 flex items-center justify-center shadow-glow-emerald">
            <Bot className="w-5 h-5 text-slate-950" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              FinMate Assistant
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800">
                Ground-Truth AI
              </span>
            </h3>
            <p className="text-[11px] text-slate-400">Strict zero-hallucination backend financial tools integration</p>
          </div>
        </div>

        <button
          onClick={handleClear}
          title="Clear Conversation"
          className="text-slate-400 hover:text-rose-400 p-2 rounded-xl hover:bg-slate-900 transition text-xs flex items-center gap-1.5"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Clear</span>
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.map((m, idx) => {
          const isUser = m.role === 'user';
          const hasTools = m.executed_tools && m.executed_tools.length > 0;
          const isAuditOpen = openAuditIdx === idx;

          return (
            <div key={idx} className={`flex gap-3.5 ${isUser ? 'justify-end' : 'justify-start'}`}>
              {!isUser && (
                <div className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-emerald-400 shrink-0 mt-1">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div className={`max-w-[85%] sm:max-w-[70%] space-y-2`}>
                <div
                  className={`p-4 rounded-3xl text-xs sm:text-sm leading-relaxed ${
                    isUser
                      ? 'bg-emerald-500 text-slate-950 font-medium rounded-tr-sm ml-auto'
                      : 'glass-panel border-slate-800 text-slate-200 rounded-tl-sm'
                  }`}
                >
                  <div className="prose prose-invert prose-xs max-w-none whitespace-pre-line">
                    {m.content}
                  </div>
                </div>

                {/* Collapsible Tool Execution Drawer for College Demonstrator */}
                {!isUser && hasTools && (
                  <div className="border border-slate-800/80 rounded-2xl bg-slate-950/60 overflow-hidden text-xs">
                    <button
                      onClick={() => setOpenAuditIdx(isAuditOpen ? null : idx)}
                      className="w-full px-3.5 py-2 flex items-center justify-between text-[11px] text-cyan-400 font-mono hover:bg-slate-900/60 transition"
                    >
                      <span className="flex items-center gap-1.5">
                        <Database className="w-3.5 h-3.5" />
                        <span>Backend Tool Audit ({m.executed_tools?.length} queries executed)</span>
                      </span>
                      {isAuditOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    {isAuditOpen && (
                      <div className="p-3 border-t border-slate-800 bg-slate-950/80 space-y-2 font-mono text-[10px] text-slate-400 max-h-48 overflow-y-auto">
                        {m.executed_tools?.map((tool, tIdx) => (
                          <div key={tIdx} className="p-2 rounded-lg bg-slate-900 border border-slate-800/60">
                            <span className="font-bold text-emerald-400">tool: {tool.name}()</span>
                            <pre className="mt-1 text-slate-300 overflow-x-auto whitespace-pre-wrap">
                              {JSON.stringify(tool.result, null, 2)}
                            </pre>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {isUser && (
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-bold text-xs shrink-0 mt-1">
                  {user?.full_name ? user.full_name[0] : 'U'}
                </div>
              )}
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-emerald-400 shrink-0">
              <Bot className="w-4 h-4 animate-pulse" />
            </div>
            <div className="px-4 py-3 rounded-2xl glass-panel text-xs text-slate-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>Querying database & computing financial metrics...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Prompt Chips */}
      <div className="px-6 py-2 border-t border-slate-800/80 bg-slate-950/50 flex items-center gap-2 overflow-x-auto shrink-0 no-scrollbar">
        {SUGGESTED_PROMPTS.map((prompt, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(prompt)}
            disabled={isLoading}
            className="px-3 py-1 rounded-full text-[11px] text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 whitespace-nowrap transition"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input Bar */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/90 shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-3"
        >
          <input
            type="text"
            placeholder="Ask about your expenses, budgets, savings, or purchase affordability..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading}
            className="flex-1 px-4 py-3 rounded-2xl glass-input text-xs sm:text-sm text-white"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="p-3 rounded-2xl font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-glow-emerald transition disabled:opacity-50 shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
