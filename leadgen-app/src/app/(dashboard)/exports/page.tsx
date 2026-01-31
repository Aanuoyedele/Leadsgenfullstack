'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Download,
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
  Loader2,
  RefreshCw,
  File,
  FileSpreadsheet
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';

interface Export {
  id: string;
  format: string;
  status: string;
  rowCount?: number;
  fileSizeBytes?: number;
  fileUrl?: string;
  expiresAt?: string;
  createdAt: string;
  fileName?: string;
}

export default function ExportsPage() {
  const router = useRouter();
  const { isLoading: authLoading, isAuthenticated } = useAuth();
  const [exports, setExports] = useState<Export[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/auth/login');
      return;
    }

    if (isAuthenticated) {
      loadExports();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isAuthenticated]);

  const loadExports = async () => {
    setIsLoading(true);
    try {
      const result = await api.getExports(1, 50);
      if (result.data) {
        setExports(result.data.exports || []);
      }
    } catch (error) {
      console.error('Failed to load exports:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = async (exp: Export) => {
    setDownloadingId(exp.id);
    try {
      const result = await api.downloadExport(exp.id);
      if (result.data?.url) {
        // Handle data URL download - create a link and click it
        const link = document.createElement('a');
        link.href = result.data.url;
        link.download = exp.fileName || `export_${exp.id.slice(0, 8)}.${exp.format}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        alert('Download not ready yet. Please try again in a moment.');
      }
    } catch (error) {
      console.error('Failed to download:', error);
      alert('Failed to download export. Please try again.');
    } finally {
      setDownloadingId(null);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-[#22c55e]" />;
      case 'processing':
        return <Loader2 className="w-5 h-5 text-[#6366f1] animate-spin" />;
      case 'failed':
        return <AlertCircle className="w-5 h-5 text-[#ef4444]" />;
      default:
        return <Clock className="w-5 h-5 text-[#94a3b8]" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      completed: 'bg-[#dcfce7] text-[#22c55e] border-[#bbf7d0]',
      processing: 'bg-[#ede9fe] text-[#6366f1] border-[#ddd6fe]',
      failed: 'bg-[#fee2e2] text-[#ef4444] border-[#fecaca]',
      pending: 'bg-[#f1f5f9] text-[#64748b] border-[#e2e8f0]',
    };
    return styles[status] || styles.pending;
  };

  const getFileIcon = (format: string) => {
    if (format === 'xlsx' || format === 'excel') {
      return <FileSpreadsheet className="w-6 h-6 text-[#22c55e]" />;
    }
    return <FileText className="w-6 h-6 text-[#6366f1]" />;
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'Unknown';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-[#6366f1]" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8">
        <div>
          <p className="text-sm text-[#94a3b8] font-medium">Files</p>
          <h1 className="text-2xl font-bold text-[#1e1b4b]">My Exports</h1>
        </div>
        
        <button 
          onClick={loadExports}
          className="mt-4 md:mt-0 px-6 py-3 bg-white border border-[#e8eef7] font-medium rounded-xl hover:bg-[#f8fafc] hover:border-[#6366f1]/30 transition-all flex items-center gap-2 text-[#64748b]"
        >
          <RefreshCw className="w-5 h-5" />
          Refresh
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-[#6366f1]" />
        </div>
      ) : exports.length > 0 ? (
        <div className="space-y-4">
          {exports.map((exp) => (
            <div
              key={exp.id}
              className="bg-white border border-[#e8eef7] rounded-2xl p-5 hover:shadow-lg hover:shadow-purple-500/5 hover:border-[#6366f1]/30 transition-all"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-[#f8fafc] rounded-xl flex items-center justify-center">
                    {getFileIcon(exp.format)}
                  </div>
                  
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-[#1e1b4b]">
                        {exp.fileName || `export_${exp.id.slice(0, 8)}.${exp.format}`}
                      </h3>
                      <span className={`px-2.5 py-0.5 text-xs font-medium rounded-full uppercase border ${getStatusBadge(exp.status)}`}>
                        {exp.status}
                      </span>
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-4 text-sm text-[#64748b]">
                      <span className="flex items-center gap-1.5">
                        <File className="w-4 h-4" />
                        {exp.format.toUpperCase()} • {formatFileSize(exp.fileSizeBytes)}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-4 h-4" />
                        {new Date(exp.createdAt).toLocaleString()}
                      </span>
                      <span className="bg-[#ede9fe] text-[#6366f1] px-2 py-0.5 rounded-full text-xs font-medium">
                        {exp.rowCount || 0} leads
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {getStatusIcon(exp.status)}
                  
                  {exp.status === 'completed' && (
                    <button
                      onClick={() => handleDownload(exp)}
                      disabled={downloadingId === exp.id}
                      className="px-5 py-2.5 bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white font-medium rounded-xl hover:shadow-lg hover:shadow-purple-500/30 transition-all flex items-center gap-2 disabled:opacity-50"
                    >
                      {downloadingId === exp.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                      Download
                    </button>
                  )}

                  {exp.status === 'processing' && (
                    <span className="text-sm text-[#6366f1] font-medium bg-[#ede9fe] px-3 py-1.5 rounded-lg">
                      Processing...
                    </span>
                  )}

                  {exp.status === 'failed' && (
                    <span className="text-sm text-[#ef4444] font-medium bg-[#fee2e2] px-3 py-1.5 rounded-lg">
                      Export failed
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-white border border-[#e8eef7] rounded-2xl">
          <div className="w-20 h-20 mx-auto bg-[#ede9fe] rounded-full flex items-center justify-center mb-4">
            <Download className="w-10 h-10 text-[#6366f1]" />
          </div>
          <h3 className="text-xl font-semibold text-[#1e1b4b] mb-2">No exports yet</h3>
          <p className="text-[#64748b] mb-6">
            Export your leads from the Explore or History page to download them here.
          </p>
          <button
            onClick={() => router.push('/explore')}
            className="px-6 py-3 bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white font-medium rounded-xl hover:shadow-lg hover:shadow-purple-500/30 transition-all"
          >
            Go to Explore
          </button>
        </div>
      )}
    </div>
  );
}
