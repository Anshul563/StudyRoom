import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Plus, Users, ArrowRight } from 'lucide-react';
import { api } from '../lib/api';
import { useAuthStore } from '../store/authStore';
import { motion, AnimatePresence } from 'framer-motion';

export default function Dashboard() {
  const [rooms, setRooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newRoomTitle, setNewRoomTitle] = useState('');
  const [newRoomDesc, setNewRoomDesc] = useState('');

  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    try {
      const { data } = await api.get('/rooms/');
      setRooms(data);
    } catch (err) {
      console.error('Failed to fetch rooms', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/rooms/', {
        title: newRoomTitle,
        description: newRoomDesc
      });
      setRooms([...rooms, data.room]);
      setIsCreateModalOpen(false);
      setNewRoomTitle('');
      setNewRoomDesc('');
      navigate(`/room/${data.room.id}`);
    } catch (err) {
      console.error('Failed to create room', err);
    }
  };

  const handleJoinRoom = async (roomId: string) => {
    try {
      await api.post(`/rooms/${roomId}/join`);
      navigate(`/room/${roomId}`);
    } catch (err: any) {
      // If already joined, we just navigate
      if (err.response?.data?.message === 'Already joined') {
        navigate(`/room/${roomId}`);
      } else {
        console.error('Failed to join room', err);
      }
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-8">
      <div className="max-w-6xl mx-auto">
        <header className="flex justify-between items-center mb-12 border-b border-neutral-800 pb-6">
          <div>
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-linear-to-r from-purple-400 to-blue-400">
              AI Study Hub
            </h1>
            <p className="text-neutral-400 mt-1">Welcome back, {user?.username}</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 transition-colors text-neutral-300 hover:text-white"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </header>

        <div className="flex justify-between items-center mb-8">
          <h2 className="text-2xl font-semibold">Active Study Rooms</h2>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white px-5 py-2.5 rounded-xl transition-colors font-medium shadow-lg shadow-purple-500/20"
          >
            <Plus className="w-5 h-5" />
            Create Room
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {rooms.length === 0 ? (
              <div className="col-span-full py-20 text-center text-neutral-500 border border-neutral-800 border-dashed rounded-2xl">
                No active study rooms. Create one to get started!
              </div>
            ) : (
              rooms.map((room) => (
                <motion.div
                  key={room.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-neutral-900/50 backdrop-blur border border-neutral-800 rounded-2xl p-6 hover:border-purple-500/50 transition-colors group cursor-pointer"
                  onClick={() => handleJoinRoom(room.id)}
                >
                  <h3 className="text-xl font-medium mb-2">{room.title}</h3>
                  <p className="text-neutral-400 text-sm line-clamp-2 mb-6">
                    {room.description || 'No description provided.'}
                  </p>
                  <div className="flex justify-between items-center mt-auto">
                    <span className="text-xs font-medium text-purple-400 bg-purple-400/10 px-3 py-1 rounded-full flex items-center gap-1">
                      <Users className="w-3 h-3" /> Group Room
                    </span>
                    <button className="text-white bg-white/5 p-2 rounded-lg group-hover:bg-purple-600 transition-colors">
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Create Room Modal */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setIsCreateModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-neutral-900 border border-neutral-800 p-6 rounded-2xl w-full max-w-md relative z-10 shadow-2xl"
            >
              <h2 className="text-2xl font-semibold mb-6">Create New Room</h2>
              <form onSubmit={handleCreateRoom} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-400 mb-1">Room Title</label>
                  <input
                    type="text"
                    value={newRoomTitle}
                    onChange={(e) => setNewRoomTitle(e.target.value)}
                    required
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg py-2.5 px-4 focus:outline-none focus:border-purple-500 transition-colors"
                    placeholder="e.g. Data Structures 101"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-400 mb-1">Description (Optional)</label>
                  <textarea
                    value={newRoomDesc}
                    onChange={(e) => setNewRoomDesc(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg py-2.5 px-4 focus:outline-none focus:border-purple-500 transition-colors min-h-[100px]"
                    placeholder="What will you be studying?"
                  />
                </div>
                <div className="flex justify-end gap-3 mt-8">
                  <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(false)}
                    className="px-4 py-2 rounded-lg text-neutral-400 hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-purple-600 hover:bg-purple-500 text-white px-6 py-2 rounded-lg font-medium transition-colors"
                  >
                    Create & Join
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
