import { useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Upload, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../lib/api';
import { motion } from 'framer-motion';

export default function MobileUpload() {
  const { roomId, userId, username, token } = useParams();
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !roomId || !userId || !username || !token) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('user_id', userId);
    formData.append('username', username);
    formData.append('upload_token', token);

    setUploading(true);
    setStatus('idle');

    try {
      await api.post(`/files/chat-upload/${roomId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setStatus('success');
    } catch (err) {
      console.error('Mobile upload failed', err);
      setStatus('error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center p-6 text-center relative overflow-hidden">
      {/* Background elements */}
      <div className="absolute top-0 inset-x-0 h-64 bg-linear-to-b from-purple-900/20 to-transparent"></div>
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-neutral-900/50 backdrop-blur-xl border border-neutral-800 rounded-3xl p-8 relative z-10 shadow-2xl"
      >
        {status === 'idle' && (
          <>
            <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Upload className="w-8 h-8 text-purple-400" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Upload File</h1>
            <p className="text-neutral-400 mb-8">
              Select a photo or document from your device. It will be sent directly to your study room.
            </p>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              className="hidden"
            />

            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="w-full bg-purple-600 hover:bg-purple-500 text-white font-medium py-4 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-5 h-5" />
                  Select File
                </>
              )}
            </button>
          </>
        )}

        {status === 'success' && (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
          >
            <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-8 h-8 text-green-400" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Upload Complete!</h1>
            <p className="text-neutral-400 mb-8">
              Your file has been successfully sent to the chat. You can now close this tab on your phone.
            </p>
          </motion.div>
        )}

        {status === 'error' && (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
          >
            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertCircle className="w-8 h-8 text-red-400" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Upload Failed</h1>
            <p className="text-neutral-400 mb-8">
              There was a problem sending your file. Please try again.
            </p>
            <button
              onClick={() => setStatus('idle')}
              className="w-full bg-neutral-800 hover:bg-neutral-700 text-white font-medium py-4 rounded-xl transition-colors"
            >
              Try Again
            </button>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
