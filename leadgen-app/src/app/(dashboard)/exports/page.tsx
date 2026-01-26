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
  File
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
        return <CheckCircle className="w-5 h-5 text-success" />;
      case 'processing':
        return <Loader2 className="w-5 h-5 text-primary animate-spin" />;
      case 'failed':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Clock className="w-5 h-5 text-muted-foreground" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      completed: 'bg-success/10 text-success',
      processing: 'bg-primary/10 text-primary',
      failed: 'bg-red-500/10 text-red-500',
      pending: 'bg-muted text-muted-foreground',
    };
    return styles[status] || styles.pending;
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
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-1">Exports</h1>
          <p className="text-muted-foreground">
            Download your exported leads in CSV or Excel format.
          </p>
        </div>
        
        <button 
          onClick={loadExports}
          className="mt-4 md:mt-0 px-6 py-3 bg-muted/50 border border-border font-medium rounded-xl hover:bg-muted transition flex items-center gap-2"
        >
          <RefreshCw className="w-5 h-5" />
          Refresh
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : exports.length > 0 ? (
        <div className="space-y-4">
          {exports.map((exp) => (
            <div
              key={exp.id}
              className="bg-card border border-border rounded-2xl p-5 hover:border-primary/20 transition"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-muted rounded-xl flex items-center justify-center">
                    <FileText className="w-6 h-6 text-muted-foreground" />
                  </div>
                  
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold">
                        {exp.fileName || `export_${exp.id.slice(0, 8)}.${exp.format}`}
                      </h3>
                      <span className={`px-2 py-0.5 text-xs font-medium rounded-full uppercase ${getStatusBadge(exp.status)}`}>
                        {exp.status}
                      </span>
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <File className="w-4 h-4" />
                        {exp.format.toUpperCase()} • {formatFileSize(exp.fileSizeBytes)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {new Date(exp.createdAt).toLocaleString()}
                      </span>
                      <span>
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
                      className="px-4 py-2 bg-primary text-white font-medium rounded-xl hover:bg-orange-600 transition flex items-center gap-2 disabled:opacity-50"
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
                    <span className="text-sm text-muted-foreground">
                      Processing...
                    </span>
                  )}

                  {exp.status === 'failed' && (
                    <span className="text-sm text-red-500">
                      Export failed
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-card border border-border rounded-2xl">
          <Download className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
          <h3 className="text-xl font-semibold mb-2">No exports yet</h3>
          <p className="text-muted-foreground mb-6">
            Export your leads from the Explore or History page to download them here.
          </p>
          <button
            onClick={() => router.push('/explore')}
            className="px-6 py-3 bg-primary text-white font-medium rounded-xl hover:bg-orange-600 transition"
          >
            Go to Explore
          </button>
        </div>
      )}
    </div>
  );
}
