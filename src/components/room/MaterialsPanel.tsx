import { useState, useEffect, useRef } from 'react';
import { Upload, FileText, Cpu, CheckCircle } from 'lucide-react';
import { api } from '../../lib/api';
import { cn } from '../../lib/utils';
import { motion } from 'framer-motion';

interface FileItem {
  id: string;
  filename: string;
  url: string;
}

interface MaterialsPanelProps {
  roomId: string;
}

export default function MaterialsPanel({ roomId }: MaterialsPanelProps) {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [processedIds, setProcessedIds] = useState<Set<string>>(new Set());
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchFiles();
  }, [roomId]);

  const fetchFiles = async () => {
    try {
      const { data } = await api.get(`/files/${roomId}`);
      setFiles(data);
    } catch (err) {
      console.error('Failed to fetch files', err);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    try {
      const { data } = await api.post(`/files/upload/${roomId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setFiles([...files, data.file]);
    } catch (err) {
      console.error('Upload failed', err);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleProcess = async (fileId: string) => {
    setProcessingId(fileId);
    try {
      await api.post(`/pdf-ai/process/${fileId}`);
      setProcessedIds((prev) => new Set(prev).add(fileId));
    } catch (err) {
      console.error('Processing failed', err);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="flex flex-col h-full bg-neutral-900/50 backdrop-blur border-l border-neutral-800">
      <div className="p-4 border-b border-neutral-800 bg-neutral-900/80">
        <h2 className="font-medium flex items-center gap-2">
          <FileText className="w-4 h-4 text-purple-400" />
          Study Materials
        </h2>
      </div>

      <div className="p-4 border-b border-neutral-800">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleUpload}
          className="hidden"
          accept=".pdf"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="w-full py-8 border-2 border-dashed border-neutral-700 hover:border-purple-500 rounded-xl bg-neutral-900/50 flex flex-col items-center justify-center gap-2 transition-colors disabled:opacity-50"
        >
          {uploading ? (
            <div className="w-6 h-6 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin mb-1"></div>
          ) : (
            <Upload className="w-6 h-6 text-neutral-400" />
          )}
          <span className="text-sm font-medium text-neutral-300">
            {uploading ? 'Uploading...' : 'Upload PDF Document'}
          </span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {files.length === 0 ? (
          <div className="text-center text-neutral-500 text-sm py-10">
            No materials uploaded yet.
          </div>
        ) : (
          files.map((file) => (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              key={file.id}
              className="p-3 bg-neutral-900 border border-neutral-800 rounded-xl flex items-start gap-3"
            >
              <div className="p-2 bg-neutral-800 rounded-lg shrink-0">
                <FileText className="w-5 h-5 text-neutral-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-medium text-neutral-200 truncate" title={file.filename}>
                  {file.filename}
                </h3>
                <div className="flex items-center gap-2 mt-2">
                  <a
                    href={file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-400 hover:underline"
                  >
                    View
                  </a>
                  <span className="text-neutral-700 text-xs">•</span>
                  <button
                    onClick={() => handleProcess(file.id)}
                    disabled={processingId === file.id || processedIds.has(file.id)}
                    className={cn(
                      "text-xs flex items-center gap-1 transition-colors",
                      processedIds.has(file.id) 
                        ? "text-emerald-400" 
                        : "text-purple-400 hover:text-purple-300 disabled:opacity-50"
                    )}
                  >
                    {processingId === file.id ? (
                      <span className="animate-pulse">Processing...</span>
                    ) : processedIds.has(file.id) ? (
                      <><CheckCircle className="w-3 h-3" /> Processed for AI</>
                    ) : (
                      <><Cpu className="w-3 h-3" /> Train AI</>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
