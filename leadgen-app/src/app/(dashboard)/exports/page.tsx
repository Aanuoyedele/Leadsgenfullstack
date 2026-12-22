'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Download, FileText, Clock, AlertCircle, Loader2, RefreshCw, FileSpreadsheet } from 'lucide-react';
import Link from 'next/link';
import { Page, PageHeader, Panel, StatusPill, EmptyState, PageLoader } from '@/components/dashboard/ui';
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

  const getFileIcon = (format: string) =>
    format === 'xlsx' || format === 'excel' ? <FileSpreadsheet className="h-5 w-5" /> : <FileText className="h-5 w-5" />;

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'Unknown';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (authLoading) return <PageLoader />;

  const completed = exports.filter((e) => e.status === 'completed');
  const rows = completed.reduce((s, e) => s + (e.rowCount || 0), 0);

  return (
    <Page>
      <PageHeader
        eyebrow="Files"
        title="Your"
        accent="exports"
        description={exports.length ? `${completed.length} ready to download · ${rows.toLocaleString()} leads exported` : undefined}
        actions={
          <button type="button" onClick={loadExports} className="btn-outline">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        }
      />

      {isLoading ? (
        <PageLoader />
      ) : exports.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {exports.map((exp) => {
            const name = exp.fileName || `export_${exp.id.slice(0, 8)}.${exp.format}`;
            const excel = exp.format === 'xlsx' || exp.format === 'excel';
            return (
              <Panel key={exp.id} className="flex flex-col">
                <div className="flex items-start gap-3">
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] ${
                      excel ? 'bg-[rgba(55,95,68,0.1)] text-[#375F44]' : 'bg-[rgba(228,86,46,0.1)] text-[#E4562E]'
                    }`}
                  >
                    {getFileIcon(exp.format)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-medium text-[#141a16]" title={name}>{name}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[12px] text-black/45">
                      <Clock className="h-3.5 w-3.5" />
                      {new Date(exp.createdAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <StatusPill status={exp.status} />
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2">
                  {[
                    { label: 'Leads', value: (exp.rowCount || 0).toLocaleString() },
                    { label: 'Format', value: exp.format.toUpperCase() },
                    { label: 'Size', value: formatFileSize(exp.fileSizeBytes) },
                  ].map((m) => (
                    <div key={m.label} className="rounded-[14px] bg-[#f6f7f4] px-3 py-2">
                      <p className="truncate text-[15px] font-medium tabular-nums text-[#141a16]">{m.value}</p>
                      <p className="text-[11px] text-black/45">{m.label}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-4">
                  {exp.status === 'completed' && (
                    <button
                      type="button"
                      onClick={() => handleDownload(exp)}
                      disabled={downloadingId === exp.id}
                      className="btn-primary w-full"
                    >
                      {downloadingId === exp.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                      Download
                    </button>
                  )}
                  {(exp.status === 'processing' || exp.status === 'pending') && (
                    <p className="flex items-center justify-center gap-2 rounded-[12px] bg-[#f6f7f4] py-2.5 text-[13px] text-black/55">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Preparing file…
                    </p>
                  )}
                  {exp.status === 'failed' && (
                    <p className="flex items-center justify-center gap-2 rounded-[12px] bg-red-50 py-2.5 text-[13px] text-red-600">
                      <AlertCircle className="h-4 w-4" />
                      Export failed
                    </p>
                  )}
                </div>
              </Panel>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Download className="h-6 w-6" />}
          title="No exports yet"
          body="Export your leads from the Leads or History page and they'll be ready to download here."
          action={
            <Link href="/explore" className="btn-primary">
              Go to Leads
            </Link>
          }
        />
      )}
    </Page>
  );
}
