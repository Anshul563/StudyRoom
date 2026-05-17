import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { LiveKitRoom, VideoConference } from '@livekit/components-react';
import '@livekit/components-styles';
import { ArrowLeft, MessageSquare, BookOpen, Bot } from 'lucide-react';
import { api } from '../lib/api';
import ChatPanel from '../components/room/ChatPanel';
import MaterialsPanel from '../components/room/MaterialsPanel';
import AIAssistant from '../components/room/AIAssistant';
import { cn } from '../lib/utils';
import { useAuthStore } from '../store/authStore';

type ActivePanel = 'chat' | 'materials' | 'ai';

export default function Room() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  
  const [token, setToken] = useState('');
  const [livekitUrl, setLivekitUrl] = useState('');
  const [activePanel, setActivePanel] = useState<ActivePanel>('chat');

  useEffect(() => {
    if (!roomId) return;

    const fetchToken = async () => {
      try {
        const { data } = await api.get(`/livekit/token/room-${roomId}`);
        setToken(data.token);
        setLivekitUrl(data.url);
      } catch (err) {
        console.error('Failed to get LiveKit token', err);
      }
    };

    fetchToken();
  }, [roomId]);

  if (!token || !livekitUrl) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-neutral-950 text-white overflow-hidden">
      <header className="h-16 flex items-center justify-between px-6 border-b border-neutral-800 bg-neutral-900/50 backdrop-blur z-10 shrink-0">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/dashboard')}
            className="p-2 bg-neutral-800 hover:bg-neutral-700 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="text-lg font-semibold tracking-tight">Study Room #{roomId}</h1>
        </div>
        
        <div className="flex bg-neutral-900 border border-neutral-800 rounded-lg p-1">
          <button
            onClick={() => setActivePanel('chat')}
            className={cn(
              "px-4 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-2",
              activePanel === 'chat' ? "bg-neutral-700 text-white" : "text-neutral-400 hover:text-white"
            )}
          >
            <MessageSquare className="w-4 h-4" /> Chat
          </button>
          <button
            onClick={() => setActivePanel('materials')}
            className={cn(
              "px-4 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-2",
              activePanel === 'materials' ? "bg-neutral-700 text-white" : "text-neutral-400 hover:text-white"
            )}
          >
            <BookOpen className="w-4 h-4" /> Materials
          </button>
          <button
            onClick={() => setActivePanel('ai')}
            className={cn(
              "px-4 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-2",
              activePanel === 'ai' ? "bg-purple-600 text-white" : "text-neutral-400 hover:text-white"
            )}
          >
            <Bot className="w-4 h-4" /> AI Assistant
          </button>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        {/* Main Stage (LiveKit) */}
        <div className="flex-1 bg-neutral-950 relative">
          <LiveKitRoom
            video={true}
            audio={true}
            token={token}
            serverUrl={livekitUrl}
            data-lk-theme="default"
            style={{ height: '100%' }}
          >
            <VideoConference />
          </LiveKitRoom>
        </div>

        {/* Sidebar */}
        <div className="w-[400px] border-l border-neutral-800 bg-neutral-900/30 flex flex-col shrink-0 relative z-10">
          {activePanel === 'chat' && <ChatPanel roomId={roomId!} username={user?.username || 'Anonymous'} />}
          {activePanel === 'materials' && <MaterialsPanel roomId={roomId!} />}
          {activePanel === 'ai' && <AIAssistant roomId={roomId!} />}
        </div>
      </main>
    </div>
  );
}
