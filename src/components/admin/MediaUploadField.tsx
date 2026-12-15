import React, { useRef, useState } from 'react';
import {
  ExternalLink,
  FileText,
  Film,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import { uploadPortfolioFile } from '../../services/portfolioService';
import { UploadKind } from '../../utils/cmsValidation';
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
  const cleanUrl = url.trim().toLowerCase().split('?')[0];
  const cleanName = (fileName || '').trim().toLowerCase();
  if (
    cleanUrl.startsWith('data:application/pdf') ||
    cleanUrl.endsWith('.pdf') ||
    cleanName.endsWith('.pdf')
  ) {
    return 'pdf';
  }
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
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const previewKind = inferPreviewKind(value, fileName, mediaTypeHint);
  const isEmbeddedDataUrl = value.trim().toLowerCase().startsWith('data:');

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setSuccessMsg(null);
    setUploading(true);
    try {
      const res = await uploadPortfolioFile(file, kind);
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
              {fileName ||
                (isEmbeddedDataUrl
                  ? 'Embedded file ready'
                  : value
                    ? value.split('/').pop()
                    : 'No file uploaded yet')}
            </div>
            <div className="truncate text-[11px] text-slate-400">
              {isEmbeddedDataUrl
                ? 'Uploaded file stored inline for cloud persistence'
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
            <span>{uploading ? 'Uploading...' : 'Upload from PC'}</span>
          </button>
        </div>
      </div>

      {onUrlChange && (
        <input
          type="text"
          value={isEmbeddedDataUrl ? '' : value}
          onChange={(e) => onUrlChange(e.target.value)}
          placeholder={
            isEmbeddedDataUrl
              ? 'Uploaded file embedded inline (or paste https://... URL to replace)'
              : 'Or paste /uploads/... or https://... URL'
          }
          aria-label={`${label} URL`}
          className="w-full rounded-lg border border-white/15 bg-[#071133] px-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
        />
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-rose-400/35 bg-rose-950/45 px-3 py-2 text-xs text-rose-200"
        >
          {error}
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
          <img
            src={value}
            alt="Uploaded asset preview"
            referrerPolicy="no-referrer"
            className="max-h-44 w-full rounded object-contain"
          />
        </div>
      )}

      {previewKind === 'video' && value && (
        <div className="overflow-hidden rounded-lg border border-white/10 bg-black">
          <video src={value} controls playsInline preload="metadata" className="max-h-48 w-full" />
        </div>
      )}

      {previewKind === 'pdf' && value && (
        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#071133] px-3 py-2 text-xs">
            <span className="inline-flex min-w-0 items-center gap-2 text-slate-200">
              <FileText className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
              <span className="truncate">
                PDF ready: {fileName || (isEmbeddedDataUrl ? 'certificate.pdf' : value.split('/').pop())}
              </span>
            </span>
            {!isEmbeddedDataUrl ? (
              <a
                href={value}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 font-semibold text-sky-300 hover:text-white"
              >
                <span>Open in New Tab</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            ) : (
              <a
                href={value}
                download={fileName || 'document.pdf'}
                className="inline-flex shrink-0 items-center gap-1 font-semibold text-sky-300 hover:text-white"
              >
                <span>Download PDF</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>
          <PdfCanvasViewer url={value} fileName={fileName} maxPages={1} compact />
        </div>
      )}
    </div>
  );
}
