import { useState, useEffect, useRef } from 'react';
import { Bot, FileText, Send, Sparkles } from 'lucide-react';
import { api } from '../../lib/api';
import { cn } from '../../lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

interface AIAssistantProps {
  roomId: string;
}

export default function AIAssistant({ roomId }: AIAssistantProps) {
  const [activeTab, setActiveTab] = useState<'chat' | 'summaries'>('chat');
  
  // PDF Chat State
  const [question, setQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState<{role: 'user' | 'ai', content: string}[]>([{
    role: 'ai',
    content: 'Hi! Ask me anything about the processed PDFs in this room.'
  }]);
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Summaries State
  const [summaries, setSummaries] = useState<any[]>([]);
  const [loadingSummaries, setLoadingSummaries] = useState(false);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  useEffect(() => {
    if (activeTab === 'summaries') {
      fetchSummaries();
    }
  }, [activeTab, roomId]);

  const fetchSummaries = async () => {
    setLoadingSummaries(true);
    try {
      const { data } = await api.get(`/summaries/${roomId}`);
      setSummaries(data);
    } catch (err) {
      console.error('Failed to fetch summaries', err);
    } finally {
      setLoadingSummaries(false);
    }
  };

  const askQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;

    const userQ = question;
    setChatHistory(prev => [...prev, { role: 'user', content: userQ }]);
    setQuestion('');
    setLoading(true);

    try {
      // Note: We are doing a global search if file_id is null/undefined in backend now.
      const { data } = await api.post('/pdf-ai/chat', { question: userQ });
      setChatHistory(prev => [...prev, { role: 'ai', content: data.answer }]);
    } catch (err) {
      console.error('Failed to ask AI', err);
      setChatHistory(prev => [...prev, { role: 'ai', content: 'Sorry, I encountered an error answering that.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-neutral-900/50 backdrop-blur border-l border-neutral-800">
      <div className="p-4 border-b border-neutral-800 bg-neutral-900/80">
        <h2 className="font-medium flex items-center gap-2">
          <Bot className="w-4 h-4 text-purple-400" />
          AI Assistant
        </h2>
        
        <div className="flex gap-2 mt-4 bg-neutral-950 p-1 rounded-lg">
          <button
            onClick={() => setActiveTab('chat')}
            className={cn(
              "flex-1 py-1.5 text-xs font-medium rounded-md transition-colors",
              activeTab === 'chat' ? "bg-neutral-800 text-white" : "text-neutral-400 hover:text-neutral-200"
            )}
          >
            Ask PDF
          </button>
          <button
            onClick={() => setActiveTab('summaries')}
            className={cn(
              "flex-1 py-1.5 text-xs font-medium rounded-md transition-colors",
              activeTab === 'summaries' ? "bg-neutral-800 text-white" : "text-neutral-400 hover:text-neutral-200"
            )}
          >
            Auto Summaries
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {activeTab === 'chat' ? (
          <div className="flex flex-col h-full p-4">
            <div className="flex-1 space-y-4 mb-4">
              <AnimatePresence>
                {chatHistory.map((msg, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      "flex max-w-[85%]",
                      msg.role === 'user' ? "ml-auto" : "mr-auto"
                    )}
                  >
                    <div
                      className={cn(
                        "px-4 py-2.5 rounded-2xl text-sm leading-relaxed",
                        msg.role === 'user'
                          ? "bg-purple-600 text-white rounded-tr-sm"
                          : "bg-neutral-800 text-neutral-200 rounded-tl-sm border border-neutral-700 shadow-sm"
                      )}
                    >
                      {msg.role === 'ai' && <Sparkles className="w-3 h-3 text-purple-400 mb-1" />}
                      {msg.content}
                    </div>
                  </motion.div>
                ))}
                {loading && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex max-w-[85%] mr-auto"
                  >
                    <div className="px-4 py-3 rounded-2xl bg-neutral-800 rounded-tl-sm border border-neutral-700">
                      <div className="flex gap-1">
                        <div className="w-1.5 h-1.5 bg-neutral-500 rounded-full animate-bounce"></div>
                        <div className="w-1.5 h-1.5 bg-neutral-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-1.5 h-1.5 bg-neutral-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={askQuestion} className="relative mt-auto shrink-0">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about the materials..."
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl py-3 pl-4 pr-12 focus:outline-none focus:border-purple-500 transition-colors text-sm shadow-inner"
              />
              <button
                type="submit"
                disabled={!question.trim() || loading}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:hover:bg-purple-600 text-white rounded-lg transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        ) : (
          <div className="p-4 space-y-4">
            {loadingSummaries ? (
              <div className="flex justify-center py-10">
                <div className="w-6 h-6 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin"></div>
              </div>
            ) : summaries.length === 0 ? (
              <div className="text-center text-neutral-500 text-sm py-10">
                No summaries generated yet.<br/>The AI generates them every 5 minutes.
              </div>
            ) : (
              summaries.map((summary) => (
                <motion.div
                  key={summary.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 bg-neutral-900 border border-neutral-800 rounded-xl"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <FileText className="w-4 h-4 text-blue-400" />
                    <span className="text-xs text-neutral-400">
                      {new Date(summary.created_at).toLocaleString()}
                    </span>
                  </div>
                  <div className="text-sm text-neutral-300 leading-relaxed whitespace-pre-wrap">
                    {summary.summary}
                  </div>
                </motion.div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
