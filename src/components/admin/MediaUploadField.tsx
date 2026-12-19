import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  FileText,
  Film,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Upload,
  UserCheck,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { uploadPortfolioFile } from '../../services/portfolioService';
import { UploadKind } from '../../utils/cmsValidation';
import {
  downloadFileSafely,
  getSafeDownloadFileName,
  isDataUrl,
  isPdfAssetUrl,
  openFileInNewTabSafely,
} from '../../utils/mediaUtils';
import { PdfCanvasViewer } from '../PdfCanvasViewer';

interface MediaUploadFieldProps {
  id: string;
  label: string;
  helperText?: string;
  kind: UploadKind;
  accept: string;
  value: string;
  fileName?: string;
  mediaTypeHint?: 'none' | 'image' | 'video';
  onUploaded: (result: {
    url: string;
    fileName: string;
    mediaType: 'image' | 'video' | 'pdf';
  }) => void;
  onUrlChange?: (url: string) => void;
  onClear?: () => void;
}

function inferPreviewKind(
  url: string,
  fileName?: string,
  hint?: 'none' | 'image' | 'video',
): 'pdf' | 'video' | 'image' | 'none' {
  if (!url.trim()) return 'none';
  if (hint === 'video') return 'video';
  if (isPdfAssetUrl(url, fileName)) {
    return 'pdf';
  }
  const cleanUrl = url.trim().toLowerCase().split('#')[0].split('?')[0];
  const cleanName = (fileName || '').trim().toLowerCase();
  if (
    cleanUrl.startsWith('data:video/') ||
    cleanUrl.endsWith('.mp4') ||
    cleanUrl.endsWith('.webm') ||
    cleanUrl.endsWith('.mov') ||
    cleanName.endsWith('.mp4') ||
    cleanName.endsWith('.webm') ||
    cleanName.endsWith('.mov')
  ) {
    return 'video';
  }
  try {
    if (cleanUrl.includes('/o/')) {
      const decoded = decodeURIComponent(cleanUrl.split('/o/')[1] || '').toLowerCase();
      if (decoded.endsWith('.mp4') || decoded.endsWith('.webm') || decoded.endsWith('.mov')) {
        return 'video';
      }
    }
  } catch {
    // Ignore malformed percent-encoding
  }
  return 'image';
}

export function MediaUploadField({
  id,
  label,
  helperText,
  kind,
  accept,
  value,
  fileName,
  mediaTypeHint,
  onUploaded,
  onUrlChange,
  onClear,
}: MediaUploadFieldProps) {
  const { signInAdmin } = usePortfolio();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [signingInGoogle, setSigningInGoogle] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [previewImgFailed, setPreviewImgFailed] = useState(false);

  useEffect(() => {
    setPreviewImgFailed(false);
  }, [value]);

  const previewKind = inferPreviewKind(value, fileName, mediaTypeHint);
  const isEmbeddedDataUrl = isDataUrl(value);
  const isFirebaseStorageUrl = value.trim().startsWith('https://firebasestorage.googleapis.com/');
  const displayFileName =
    fileName ||
    (isEmbeddedDataUrl
      ? 'Embedded file ready'
      : value
        ? getSafeDownloadFileName(value, undefined, previewKind === 'pdf' ? '.pdf' : '')
        : 'No file uploaded yet');

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setSuccessMsg(null);
    setUploading(true);
    setUploadProgress(0);
    try {
      const res = await uploadPortfolioFile(file, kind, {
        onProgress: (percent) => setUploadProgress(percent),
      });
      const detectedType: 'image' | 'video' | 'pdf' = res.mimeType.startsWith('video/')
        ? 'video'
        : res.mimeType === 'application/pdf'
          ? 'pdf'
          : 'image';
      onUploaded({
        url: res.url,
        fileName: res.fileName,
        mediaType: detectedType,
      });
      setSuccessMsg(`Uploaded "${res.fileName}" successfully.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="block text-xs font-semibold text-slate-200">
          {label}
        </label>
        {value && onClear && (
          <button
            type="button"
            onClick={() => {
              setError(null);
              setSuccessMsg(null);
              onClear();
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-400/30 bg-rose-500/10 px-2 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/20 cursor-pointer"
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" />
            <span>Remove</span>
          </button>
        )}
      </div>

      {helperText && <p className="text-[11px] text-slate-400">{helperText}</p>}

      <div className="flex flex-col gap-3 rounded-xl border border-dashed border-sky-400/35 bg-[#071133]/85 p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-sky-400/25 bg-sky-500/15 text-sky-300">
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : previewKind === 'video' ? (
              <Film className="h-4 w-4" aria-hidden="true" />
            ) : previewKind === 'pdf' ? (
              <FileText className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ImageIcon className="h-4 w-4" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-white">
              {displayFileName}
            </div>
            <div className="truncate text-[11px] text-slate-400">
              {uploading
                ? `Uploading... ${uploadProgress}%`
                : isFirebaseStorageUrl
                  ? 'Stored persistently in Firebase Cloud Storage'
                  : isEmbeddedDataUrl
                    ? 'Legacy embedded file (re-upload to move to Cloud Storage)'
                    : value || 'Select a file from your computer'}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <input
            ref={inputRef}
            id={id}
            type="file"
            accept={accept}
            onChange={(e) => void handleFileSelected(e.target.files?.[0])}
            className="sr-only"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-400 disabled:opacity-60 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{uploading ? `Uploading ${uploadProgress}%` : 'Upload from PC'}</span>
          </button>
        </div>
      </div>

      {uploading && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-sky-400 transition-all duration-150"
            style={{ width: `${Math.max(4, uploadProgress)}%` }}
          />
        </div>
      )}

      {onUrlChange && (
        <input
          type="text"
          value={isEmbeddedDataUrl ? '' : value}
          onChange={(e) => {
            setError(null);
            onUrlChange(e.target.value);
          }}
          placeholder={
            isEmbeddedDataUrl
              ? 'Legacy embedded file (upload a new file or paste https://... URL to replace)'
              : 'Or paste /uploads/... or https://... URL'
          }
          aria-label={`${label} URL`}
          className="w-full rounded-lg border border-white/15 bg-[#071133] px-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
        />
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-rose-400/35 bg-rose-950/45 px-3 py-2.5 text-xs text-rose-200"
        >
          <span className="min-w-0 flex-1 leading-relaxed">{error}</span>
          {error.toLowerCase().includes('google admin') && (
            <button
              type="button"
              disabled={signingInGoogle}
              onClick={() => {
                setSigningInGoogle(true);
                void signInAdmin()
                  .then(() => {
                    setError(null);
                    setSuccessMsg('Signed in with Google Admin. Click "Upload from PC" to upload your file.');
                  })
                  .catch((signErr) => {
                    setError(
                      signErr instanceof Error ? signErr.message : 'Google Admin sign-in failed.',
                    );
                  })
                  .finally(() => setSigningInGoogle(false));
              }}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-sky-400 disabled:opacity-60 cursor-pointer"
            >
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{signingInGoogle ? 'Signing in...' : 'Sign in with Google Admin'}</span>
            </button>
          )}
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="rounded-lg border border-emerald-400/35 bg-emerald-950/45 px-3 py-2 text-xs text-emerald-200"
        >
          {successMsg}
        </div>
      )}

      {/* Compact Live Preview */}
      {previewKind === 'image' && value && (
        <div className="overflow-hidden rounded-lg border border-white/10 bg-[#050d28] p-2">
          {previewImgFailed ? (
            <div className="flex flex-col items-center justify-center gap-1.5 py-6 text-center text-xs text-slate-400">
              <ImageIcon className="h-5 w-5 text-slate-500" aria-hidden="true" />
              <span>Preview could not be loaded. Check that the URL is public and reachable.</span>
            </div>
          ) : (
            <img
              src={value}
              alt="Uploaded asset preview"
              referrerPolicy="no-referrer"
              onError={() => setPreviewImgFailed(true)}
              className="max-h-44 w-full rounded object-contain"
            />
          )}
        </div>
      )}

      {previewKind === 'video' && value && (
        <div className="overflow-hidden rounded-lg border border-white/10 bg-black">
          <video src={value} controls playsInline preload="metadata" className="max-h-48 w-full" />
        </div>
      )}

      {previewKind === 'pdf' && value && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#071133] px-3 py-2 text-xs">
            <span className="inline-flex min-w-0 items-center gap-2 text-slate-200">
              <FileText className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
              <span className="truncate">PDF ready: {displayFileName}</span>
            </span>
            <div className="flex shrink-0 items-center gap-3">
              <button
                type="button"
                onClick={() => openFileInNewTabSafely(value)}
                className="inline-flex items-center gap-1 font-semibold text-sky-300 hover:text-white cursor-pointer"
              >
                <span>Open</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => void downloadFileSafely(value, fileName || 'document.pdf', '.pdf')}
                className="inline-flex items-center gap-1 font-semibold text-sky-300 hover:text-white cursor-pointer"
              >
                <span>Download</span>
                <Download className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          </div>
          <PdfCanvasViewer url={value} fileName={fileName} maxPages={1} compact />
        </div>
      )}
    </div>
  );
}
