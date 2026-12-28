import {useEffect, useRef, useState, type PointerEvent, type TouchEvent, type TouchList, type WheelEvent} from 'react';
import {createPortal} from 'react-dom';
import {RotateCcw, RotateCw, X, ZoomIn, ZoomOut} from 'lucide-react';
import type {Lang} from '../types';

export type DocVerificationDecision = 'approved' | 'rejected';

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const ZOOM_STEP = 0.5;

function getTouchDistance(touches: TouchList): number {
  const a = touches[0];
  const b = touches[1];
  return Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
}

interface ZoomableDocImageProps {
  src: string;
  alt: string;
  lang: Lang;
  className?: string;
}

export function ZoomableDocImage({src, alt, lang, className = ''}: ZoomableDocImageProps) {
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({x: 0, y: 0});
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{x: number; y: number; origX: number; origY: number} | null>(null);
  const pinchStartRef = useRef<{dist: number; scale: number} | null>(null);

  useEffect(() => {
    setScale(1);
    setRotation(0);
    setOffset({x: 0, y: 0});
  }, [src]);

  const clampScale = (next: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, next));

  const applyScale = (nextRaw: number) => {
    const next = clampScale(nextRaw);
    setScale(next);
    if (next === 1) {
      setOffset({x: 0, y: 0});
    }
  };

  const handleReset = () => {
    setScale(1);
    setRotation(0);
    setOffset({x: 0, y: 0});
  };

  const handleDoubleClick = () => {
    if (scale > 1) {
      applyScale(1);
    } else {
      applyScale(2.2);
    }
  };

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || scale > 1 || e.deltaY < 0) {
      e.preventDefault();
      applyScale(scale + (e.deltaY < 0 ? 0.25 : -0.25));
    }
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (scale <= 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffset({
      x: dragStartRef.current.origX + dx,
      y: dragStartRef.current.origY + dy,
    });
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if capture was already released
      }
    }
    dragStartRef.current = null;
    setIsDragging(false);
  };

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      pinchStartRef.current = {
        dist: getTouchDistance(e.touches) || 1,
        scale,
      };
      dragStartRef.current = null;
      setIsDragging(false);
    }
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    if (pinchStartRef.current && e.touches.length === 2) {
      if (e.cancelable) e.preventDefault();
      const ratio = getTouchDistance(e.touches) / (pinchStartRef.current.dist || 1);
      applyScale(Number((pinchStartRef.current.scale * ratio).toFixed(2)));
    }
  };

  const handleTouchEnd = () => {
    pinchStartRef.current = null;
  };

  return (
    <div className={`flex flex-col gap-2.5 h-full min-h-[260px] ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-800/90 border border-slate-700 rounded-xl px-2.5 py-1.5 shrink-0">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => applyScale(scale - ZOOM_STEP)}
            disabled={scale <= MIN_SCALE}
            aria-label={lang === 'te' ? 'జూమ్ అవుట్' : 'Zoom out'}
            className="min-h-[34px] min-w-[34px] rounded-lg bg-slate-900 hover:bg-slate-700 disabled:opacity-40 border border-slate-600 text-white inline-flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="min-w-[48px] text-center text-xs font-mono font-bold text-amber-300 tabular-nums">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => applyScale(scale + ZOOM_STEP)}
            disabled={scale >= MAX_SCALE}
            aria-label={lang === 'te' ? 'జూమ్ ఇన్' : 'Zoom in'}
            className="min-h-[34px] min-w-[34px] rounded-lg bg-slate-900 hover:bg-slate-700 disabled:opacity-40 border border-slate-600 text-white inline-flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setRotation((prev) => (prev + 90) % 360)}
            aria-label={lang === 'te' ? 'తిప్పండి' : 'Rotate 90 degrees'}
            className="min-h-[34px] px-2.5 rounded-lg bg-slate-900 hover:bg-slate-700 border border-slate-600 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{lang === 'te' ? 'తిప్పండి' : 'Rotate'}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={scale === 1 && rotation === 0 && offset.x === 0 && offset.y === 0}
            aria-label={lang === 'te' ? 'రీసెట్' : 'Reset view'}
            className="min-h-[34px] px-2.5 rounded-lg bg-slate-900 hover:bg-slate-700 disabled:opacity-40 border border-slate-600 text-slate-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'te' ? 'రీసెట్' : 'Reset'}</span>
          </button>
        </div>

        <p className="text-[11px] text-slate-300">
          {scale > 1
            ? lang === 'te'
              ? 'డ్రాగ్ చేసి చూడండి'
              : 'Drag to pan'
            : lang === 'te'
              ? 'డబుల్ ట్యాప్ / పించ్ చేసి జూమ్ చేయండి'
              : 'Double-tap or pinch to zoom'}
        </p>
      </div>

      <div
        onWheel={handleWheel}
        onDoubleClick={handleDoubleClick}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={`flex-1 relative rounded-2xl border border-slate-700 bg-slate-950/90 overflow-hidden flex items-center justify-center min-h-[280px] select-none ${
          scale > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
        }`}
        style={{touchAction: 'none'}}
      >
        <img
          src={src}
          alt={alt}
          draggable={false}
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale}) rotate(${rotation}deg)`,
            transition: isDragging ? 'none' : 'transform 160ms ease-out',
            willChange: 'transform',
          }}
          className="max-w-full max-h-[65vh] w-auto object-contain rounded-xl bg-white shadow-lg pointer-events-none"
        />
      </div>
    </div>
  );
}

interface DocPreviewZoomModalProps {
  src: string;
  title: string;
  isPdf?: boolean;
  lang: Lang;
  onClose: () => void;
}

export function DocPreviewZoomModal({
  src,
  title,
  isPdf = false,
  lang,
  onClose,
}: DocPreviewZoomModalProps) {
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className="fixed inset-0 z-[130] bg-slate-950/92 backdrop-blur-xs flex flex-col p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl mx-auto h-full flex flex-col gap-3"
      >
        <header className="flex items-center justify-between gap-3 rounded-2xl bg-slate-900 border border-slate-700 px-4 py-3 text-white shrink-0">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold truncate">{title}</h3>
            <p className="text-[11px] text-amber-300 mt-0.5">
              {lang === 'te'
                ? 'డాక్యుమెంట్ స్పష్టంగా ఉందో లేదో జూమ్ చేసి చెక్ చేసుకోండి'
                : 'Zoom in to verify that your document is clear and readable'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'te' ? 'మూసివేయండి' : 'Close'}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 min-h-0">
          {isPdf ? (
            <iframe
              title={title}
              src={src}
              className="w-full h-full min-h-[420px] rounded-2xl border border-slate-700 bg-white"
            />
          ) : (
            <ZoomableDocImage src={src} alt={title} lang={lang} />
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

interface ZoomableDocViewerProps {
  src: string;
  alt?: string;
  onStatusChange?: (status: DocVerificationDecision) => void | Promise<void>;
  disabled?: boolean;
}

interface TouchGestureState {
  mode: 'pinch' | 'pan' | null;
  x: number;
  y: number;
  dist: number;
  zoom: number;
}

export function ZoomableDocViewer({
  src,
  alt = 'Document',
  onStatusChange,
  disabled = false,
}: ZoomableDocViewerProps) {
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({x: 0, y: 0});
  const [rotate, setRotate] = useState(0);
  const startRef = useRef<TouchGestureState>({
    mode: null,
    x: 0,
    y: 0,
    dist: 0,
    zoom: 1,
  });

  useEffect(() => {
    setRotate(0);
    setZoom(1);
    setPos({x: 0, y: 0});
    startRef.current.mode = null;
  }, [src]);

  const clampZoom = (v: number) => Math.max(1, Math.min(5, Number(v.toFixed(2))));

  const applyZoom = (nextZoom: number) => {
    const z = clampZoom(nextZoom);
    setZoom(z);
    if (z === 1) setPos({x: 0, y: 0});
  };

  const onTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      startRef.current = {
        mode: 'pinch',
        x: 0,
        y: 0,
        dist: getTouchDistance(e.touches),
        zoom,
      };
    } else if (e.touches.length === 1 && zoom > 1) {
      startRef.current = {
        mode: 'pan',
        x: e.touches[0].clientX - pos.x,
        y: e.touches[0].clientY - pos.y,
        dist: 0,
        zoom,
      };
    }
  };

  const onTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    if (startRef.current.mode === 'pinch' && e.touches.length === 2) {
      if (e.cancelable) e.preventDefault();
      const baseDist = startRef.current.dist || 1;
      const ratio = getTouchDistance(e.touches) / baseDist;
      applyZoom(startRef.current.zoom * ratio);
    } else if (startRef.current.mode === 'pan' && e.touches.length === 1 && zoom > 1) {
      if (e.cancelable) e.preventDefault();
      setPos({
        x: e.touches[0].clientX - startRef.current.x,
        y: e.touches[0].clientY - startRef.current.y,
      });
    }
  };

  const onWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (e.cancelable) e.preventDefault();
    applyZoom(zoom + (e.deltaY < 0 ? 0.35 : -0.35));
  };

  const resetAll = () => {
    setRotate(0);
    setZoom(1);
    setPos({x: 0, y: 0});
    startRef.current.mode = null;
  };

  return (
    <div className="flex flex-col h-full w-full min-w-0 overflow-x-clip bg-black text-white select-none">
      {/* Controls */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-zinc-900 border-b border-zinc-800">
        <span className="text-xs font-semibold shrink-0">Zoom: {Math.round(zoom * 100)}%</span>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => applyZoom(zoom - 0.5)}
            className="px-3 py-1 rounded bg-zinc-700 font-bold cursor-pointer"
          >
            −
          </button>
          <button
            type="button"
            onClick={() => applyZoom(zoom + 0.5)}
            className="px-3 py-1 rounded bg-zinc-700 font-bold cursor-pointer"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => setRotate((r) => (r + 90) % 360)}
            className="px-2.5 py-1 rounded bg-zinc-700 text-xs cursor-pointer"
          >
            Rotate
          </button>
          <button
            type="button"
            onClick={resetAll}
            className="px-2.5 py-1 rounded bg-zinc-800 text-xs cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Stage */}
      <div
        className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden"
        style={{touchAction: 'none'}}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={() => {
          startRef.current.mode = null;
        }}
        onDoubleClick={() => (zoom > 1 ? resetAll() : applyZoom(2.2))}
        onWheel={onWheel}
      >
        <img
          src={src}
          alt={alt}
          draggable={false}
          className="max-w-full max-h-full object-contain bg-white"
          style={{
            transform: `translate3d(${pos.x}px, ${pos.y}px, 0) scale(${zoom}) rotate(${rotate}deg)`,
            transformOrigin: 'center center',
            willChange: 'transform',
          }}
        />
      </div>

      {/* Approve / Reject Footer */}
      {onStatusChange && (
        <div className="grid grid-cols-2 gap-2 p-3 bg-zinc-950 border-t border-zinc-800">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onStatusChange('rejected')}
            className="py-2.5 rounded-lg bg-red-600 disabled:opacity-50 font-semibold text-sm cursor-pointer"
          >
            Reject
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onStatusChange('approved')}
            className="py-2.5 rounded-lg bg-emerald-600 disabled:opacity-50 font-semibold text-sm cursor-pointer"
          >
            Approve
          </button>
        </div>
      )}
    </div>
  );
}

