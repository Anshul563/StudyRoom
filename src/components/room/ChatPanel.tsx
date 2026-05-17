import { useState, useEffect, useRef } from 'react';
import { Send, Users, Plus, Upload, QrCode, FileText, Image as ImageIcon, X } from 'lucide-react';
import { api } from '../../lib/api';
import { cn } from '../../lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../../store/authStore';
import { QRCodeSVG } from 'qrcode.react';

interface Message {
  id: string;
  username: string;
  message: string | null;
  file_url?: string;
  file_name?: string;
  file_type?: string;
  created_at: string;
}

interface ChatPanelProps {
  roomId: string;
  username: string;
}

export default function ChatPanel({ roomId, username }: ChatPanelProps) {
  const user = useAuthStore(state => state.user);
  const [messages, setMessages] = useState<Message[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [ws, setWs] = useState<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [showMenu, setShowMenu] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [uploadToken, setUploadToken] = useState('');
  const [uploading, setUploading] = useState(false);

  // Generate a random token when opening QR modal
  useEffect(() => {
    if (showQrModal) {
      setUploadToken(Math.random().toString(36).substring(2, 15));
    }
  }, [showQrModal]);

  // Fetch message history
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const { data } = await api.get(`/messages/${roomId}`);
        setMessages(data);
      } catch (err) {
        console.error('Failed to fetch messages', err);
      }
    };
    fetchHistory();
  }, [roomId]);

  // Connect WebSocket
  useEffect(() => {
    const wsBase = window.location.hostname === 'localhost' ? 'ws://localhost:8000' : 'wss://ai-study-room-backend-production.up.railway.app';
    const socket = new WebSocket(`${wsBase}/ws/chat/${roomId}/${username}`);
    
    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'message') {
        setMessages((prev) => [...prev, data]);
      } else if (data.type === 'online_users') {
        setOnlineUsers(data.users);
      } else if (data.type === 'mobile_upload_success' && data.token === uploadToken) {
        setShowQrModal(false);
      }
    };

    setWs(socket);

    return () => {
      socket.close();
    };
  }, [roomId, username, uploadToken]);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !ws) return;

    ws.send(JSON.stringify({
      type: 'message',
      message: input,
      user_id: user?.id
    }));
    setInput('');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('user_id', user.id);
    formData.append('username', user.username);

    setUploading(true);
    setShowMenu(false);

    try {
      await api.post(`/files/chat-upload/${roomId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
    } catch (err) {
      console.error('Upload failed', err);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const mobileUploadUrl = `${window.location.origin}/mobile-upload/${roomId}/${user?.id}/${user?.username}/${uploadToken}`;

  const renderMessageContent = (msg: Message) => {
    if (msg.file_url) {
      if (msg.file_type === 'image') {
        return (
          <div className="flex flex-col gap-2">
            <img src={msg.file_url} alt={msg.file_name} className="max-w-[200px] rounded-lg cursor-pointer" onClick={() => window.open(msg.file_url, '_blank')} />
            {msg.message && <span>{msg.message}</span>}
          </div>
        );
      } else if (msg.file_type === 'pdf') {
        return (
          <div className="flex flex-col gap-2">
            <a href={msg.file_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 p-2 bg-black/20 rounded-lg hover:bg-black/30 transition-colors">
              <FileText className="w-5 h-5 text-red-400" />
              <span className="text-sm underline underline-offset-2">{msg.file_name}</span>
            </a>
            {msg.message && <span>{msg.message}</span>}
          </div>
        );
      } else {
        return (
          <div className="flex flex-col gap-2">
            <a href={msg.file_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 p-2 bg-black/20 rounded-lg hover:bg-black/30 transition-colors">
              <ImageIcon className="w-5 h-5 text-blue-400" />
              <span className="text-sm underline underline-offset-2">{msg.file_name}</span>
            </a>
            {msg.message && <span>{msg.message}</span>}
          </div>
        );
      }
    }
    return <span>{msg.message}</span>;
  };

  return (
    <div className="flex flex-col h-full bg-neutral-900/50 backdrop-blur border-l border-neutral-800 relative">
      <div className="p-4 border-b border-neutral-800 bg-neutral-900/80 shrink-0">
        <h2 className="font-medium flex items-center gap-2">
          <Users className="w-4 h-4 text-purple-400" />
          Live Chat
          <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full ml-auto">
            {onlineUsers.length} online
          </span>
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <AnimatePresence>
          {messages.map((msg, idx) => {
            const isMe = msg.username === username;
            return (
              <motion.div
                key={msg.id || idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "flex flex-col max-w-[85%]",
                  isMe ? "ml-auto items-end" : "items-start"
                )}
              >
                {!isMe && <span className="text-xs text-neutral-500 ml-1 mb-1">{msg.username}</span>}
                <div
                  className={cn(
                    "px-4 py-2 rounded-2xl text-sm",
                    isMe
                      ? "bg-purple-600 text-white rounded-tr-sm"
                      : "bg-neutral-800 text-neutral-200 rounded-tl-sm"
                  )}
                >
                  {renderMessageContent(msg)}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 bg-neutral-900/80 border-t border-neutral-800 shrink-0">
        <form onSubmit={sendMessage} className="relative flex items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowMenu(!showMenu)}
              className="p-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white rounded-full transition-colors shrink-0"
            >
              <Plus className="w-5 h-5" />
            </button>
            
            <AnimatePresence>
              {showMenu && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  className="absolute bottom-12 left-0 w-48 bg-neutral-800 border border-neutral-700 rounded-xl shadow-xl overflow-hidden z-50"
                >
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm text-neutral-300 hover:bg-neutral-700 hover:text-white transition-colors text-left"
                  >
                    <Upload className="w-4 h-4" />
                    From Device
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowMenu(false);
                      setShowQrModal(true);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm text-neutral-300 hover:bg-neutral-700 hover:text-white transition-colors text-left border-t border-neutral-700/50"
                  >
                    <QrCode className="w-4 h-4" />
                    By QR Code
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            className="hidden"
          />

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={uploading ? "Uploading..." : "Type a message..."}
            disabled={uploading}
            className="w-full bg-neutral-950 border border-neutral-800 rounded-full py-3 pl-4 pr-12 focus:outline-none focus:border-purple-500 transition-colors text-sm disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={(!input.trim() && !uploading) || uploading}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:hover:bg-purple-600 text-white rounded-full transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>

      <AnimatePresence>
        {showQrModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowQrModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-neutral-900 border border-neutral-800 p-8 rounded-3xl w-full max-w-sm relative z-10 shadow-2xl flex flex-col items-center text-center"
            >
              <button 
                onClick={() => setShowQrModal(false)}
                className="absolute top-4 right-4 p-2 text-neutral-500 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
              
              <div className="w-12 h-12 bg-purple-500/20 rounded-full flex items-center justify-center mb-4">
                <QrCode className="w-6 h-6 text-purple-400" />
              </div>
              <h2 className="text-xl font-semibold mb-2 text-white">Scan to Upload</h2>
              <p className="text-sm text-neutral-400 mb-8">
                Point your phone's camera at this code to quickly share a photo or file from your device.
              </p>

              <div className="bg-white p-4 rounded-2xl shadow-inner mb-6">
                <QRCodeSVG value={mobileUploadUrl} size={200} level="H" />
              </div>

              <div className="flex items-center gap-2 text-sm text-neutral-500">
                <div className="w-4 h-4 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin"></div>
                Waiting for mobile upload...
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
