import React, { useEffect, useRef, useState } from 'react';
import { Download, ExternalLink, FileText, Loader2 } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  dataUrlToUint8Array,
  downloadFileSafely,
  isDataUrl,
  openFileInNewTabSafely,
} from '../utils/mediaUtils';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfCanvasViewerProps {
  url: string;
  fileName?: string;
  maxPages?: number;
  compact?: boolean;
  thumbnail?: boolean;
}

export function PdfCanvasViewer({
  url,
  fileName,
  maxPages,
  compact = false,
  thumbnail = false,
}: PdfCanvasViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const container = containerRef.current;
    if (!url.trim() || !container) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    setPageCount(0);
    container.innerHTML = '';

    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
    const activeRenderTasks: Array<{ cancel: () => void }> = [];

    const renderPdf = async () => {
      try {
        const trimmedUrl = url.trim();
        if (isDataUrl(trimmedUrl)) {
          loadingTask = pdfjsLib.getDocument({ data: dataUrlToUint8Array(trimmedUrl) });
        } else {
          try {
            loadingTask = pdfjsLib.getDocument({
              url: trimmedUrl,
              withCredentials: false,
            });
            await loadingTask.promise;
          } catch (directErr) {
            if (cancelled) return;
            try {
              if (loadingTask) {
                await loadingTask.destroy().catch(() => undefined);
                loadingTask = null;
              }
              const res = await fetch(trimmedUrl, {
                method: 'GET',
                mode: 'cors',
                cache: 'no-store',
              });
              if (!res.ok) {
                throw new Error(`HTTP ${res.status}`);
              }
              const buffer = await res.arrayBuffer();
              if (cancelled) return;
              loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
            } catch {
              throw directErr;
            }
          }
        }
        const pdfDoc = await loadingTask.promise;
        if (cancelled) return;

        const total = pdfDoc.numPages;
        const limit = maxPages ? Math.min(total, maxPages) : total;
        setPageCount(total);

        const availableWidth = Math.max(
          thumbnail ? 56 : compact ? 260 : 320,
          Math.min(container.clientWidth || (thumbnail ? 56 : 780), thumbnail ? 80 : compact ? 520 : 860),
        );
        const dpr = Math.min(window.devicePixelRatio || 1, thumbnail ? 1.5 : 2);

        for (let pageNum = 1; pageNum <= limit; pageNum += 1) {
          if (cancelled) return;
          const page = await pdfDoc.getPage(pageNum);
          if (cancelled) return;

          const baseViewport = page.getViewport({ scale: 1 });
          const targetCssWidth = thumbnail ? availableWidth : availableWidth - (compact ? 8 : 24);
          const scale = targetCssWidth / baseViewport.width;
          const viewport = page.getViewport({ scale: scale * dpr });

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.floor(viewport.width));
          canvas.height = Math.max(1, Math.floor(viewport.height));
          canvas.style.width = `${Math.floor(viewport.width / dpr)}px`;
          canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;
          canvas.className = thumbnail
            ? 'block h-full w-full object-cover'
            : 'mx-auto block rounded-lg border border-white/10 bg-white shadow-lg';

          const ctx = canvas.getContext('2d');
          if (!ctx) continue;

          if (!thumbnail && limit > 1) {
            const wrapper = document.createElement('div');
            wrapper.className = 'space-y-1.5';
            wrapper.appendChild(canvas);
            const caption = document.createElement('div');
            caption.className = 'text-center text-[11px] font-medium text-slate-400 tabular-nums';
            caption.textContent = `Page ${pageNum} of ${total}`;
            wrapper.appendChild(caption);
            container.appendChild(wrapper);
          } else {
            container.appendChild(canvas);
          }

          const renderTask = page.render({
            canvasContext: ctx,
            canvas,
            viewport,
          });
          activeRenderTasks.push(renderTask);
          await renderTask.promise;
        }

        if (!cancelled) {
          setLoading(false);
        }
      } catch (err) {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : 'Unable to render PDF preview.';
        setError(message);
        setLoading(false);
      }
    };

    void renderPdf();

    return () => {
      cancelled = true;
      for (const task of activeRenderTasks) {
        try {
          task.cancel();
        } catch {
          // Ignore cancellation errors
        }
      }
      if (loadingTask) {
        void loadingTask.destroy().catch(() => undefined);
      }
    };
  }, [url, maxPages, compact, thumbnail]);

  if (thumbnail) {
    return (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#071133]">
        {loading && !error && (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" aria-hidden="true" />
        )}
        {error && <FileText className="h-4 w-4 text-sky-400" aria-hidden="true" />}
        <div
          ref={containerRef}
          className={loading || error ? 'hidden' : 'h-full w-full overflow-hidden'}
        />
      </div>
    );
  }

  return (
    <div
      data-testid="pdf-canvas-viewer"
      className={
        compact
          ? 'relative max-h-60 overflow-y-auto rounded-lg border border-white/10 bg-[#050d28] p-2.5'
          : 'relative h-full w-full overflow-y-auto bg-[#050d28] p-4 sm:p-6'
      }
    >
      {loading && (
        <div className="flex flex-col items-center justify-center gap-2.5 py-10 text-xs text-slate-300">
          <Loader2 className="h-6 w-6 animate-spin text-sky-400" aria-hidden="true" />
          <span>Rendering PDF document...</span>
        </div>
      )}

      {error && (
        <div className="mx-auto max-w-md rounded-xl border border-white/15 bg-[#0b1947] p-6 text-center space-y-3">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/15 text-sky-300">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="text-sm font-semibold text-white">
            {fileName || 'PDF Document Ready'}
          </div>
          <p className="text-xs text-slate-300">
            {error.toLowerCase().includes('cors') || error.toLowerCase().includes('failed to fetch')
              ? 'Cross-origin access blocked inline preview (if using Firebase Storage, apply cors.json). You can still open or download the PDF directly.'
              : 'Inline preview could not be rendered here, but you can open or download the PDF directly.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => openFileInNewTabSafely(url)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-400 cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open in New Tab</span>
            </button>
            <button
              type="button"
              onClick={() => void downloadFileSafely(url, fileName || 'document.pdf', '.pdf')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/15 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download PDF</span>
            </button>
          </div>
        </div>
      )}

      <div
        ref={containerRef}
        data-page-count={pageCount}
        className={loading || error ? 'hidden' : 'space-y-4'}
      />
    </div>
  );
}
