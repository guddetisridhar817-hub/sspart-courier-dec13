import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';

interface AdminImagePreviewModalProps {
  imageUrl?: string | null;
  title?: string;
  onClose?: () => void;
}

const ZOOM_SIZE_CLASS: Record<number, string> = {
  1: 'max-h-[82vh] max-w-full w-auto',
  1.5: 'w-[150%] max-w-none h-auto',
  2: 'w-[200%] max-w-none h-auto',
  2.5: 'w-[250%] max-w-none h-auto',
  3: 'w-[300%] max-w-none h-auto',
};

export default function AdminImagePreviewModal({
  imageUrl,
  title = 'Document Verification',
  onClose,
}: AdminImagePreviewModalProps) {
  const [zoom, setZoom] = useState(1);
  const [loadError, setLoadError] = useState(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!imageUrl) return;
    setZoom(1);
    setLoadError(false);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [imageUrl]);

  if (!imageUrl || typeof document === 'undefined') return null;

  const sizeClass = ZOOM_SIZE_CLASS[zoom] ?? ZOOM_SIZE_CLASS[1];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[9999] flex flex-col bg-black/90 text-white"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {/* Top Toolbar */}
      <div className="flex items-center justify-between gap-2 bg-white px-4 py-3 text-black border-b border-gray-300 shrink-0">
        <h3 className="text-base font-extrabold truncate">{title}</h3>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
            className="rounded-lg border border-black bg-white px-2.5 py-1 text-sm font-black text-black cursor-pointer"
          >
            -
          </button>
          <span className="text-xs font-bold tabular-nums">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3, Number((z + 0.5).toFixed(1))))}
            className="rounded-lg border border-black bg-white px-2.5 py-1 text-sm font-black text-black cursor-pointer"
          >
            +
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose?.();
            }}
            className="ml-1 rounded-lg bg-black px-3 py-1 text-sm font-black text-white cursor-pointer"
          >
            Close ✕
          </button>
        </div>
      </div>

      {/* Scrollable Image Area */}
      <div className="flex-1 overflow-auto p-4 flex">
        {loadError ? (
          <div className="m-auto rounded-xl bg-white p-5 text-center text-black max-w-sm">
            <p className="text-sm font-bold text-red-700">
              ఇమేజ్ లోడ్ కాలేదు లేదా లింక్ పాతదైంది.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-3 rounded-lg bg-black px-4 py-2 text-sm font-bold text-white cursor-pointer"
            >
              వెనక్కి వెళ్లండి
            </button>
          </div>
        ) : (
          <img
            src={imageUrl}
            alt={title}
            onError={() => setLoadError(true)}
            className={`m-auto rounded-lg bg-white object-contain transition-all duration-150 ease-out ${sizeClass}`}
          />
        )}
      </div>
    </div>,
    document.body
  );
}
