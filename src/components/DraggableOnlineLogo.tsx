import {useEffect, useRef, useState, type KeyboardEvent, type PointerEvent} from 'react';
import {BRAND_LOGO_URL} from '../constants';

const STORAGE_KEY = 'sspart_live_logo_pos_v1';

export interface DraggableOnlineLogoProps {
  isOnline: boolean;
  logoSrc?: string;
  size?: number;
  onLogoTap?: () => void;
}

interface LogoPos {
  x: number;
  y: number;
}

function clampPosition(x: number, y: number, size: number): LogoPos {
  const width = typeof window !== 'undefined' ? window.innerWidth : 390;
  const height = typeof window !== 'undefined' ? window.innerHeight : 844;
  const maxX = Math.max(8, width - size - 8);
  const maxY = Math.max(8, height - size - 8);
  return {
    x: Math.min(Math.max(8, x), maxX),
    y: Math.min(Math.max(8, y), maxY),
  };
}

export function DraggableOnlineLogo({
  isOnline,
  logoSrc = BRAND_LOGO_URL,
  size = 64,
  onLogoTap,
}: DraggableOnlineLogoProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pipVideoRef = useRef<HTMLVideoElement | null>(null);
  const pipActiveRef = useRef(false);
  const [pipSupported, setPipSupported] = useState(false);
  const [pipActive, setPipActive] = useState(false);
  const dragRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });

  const [pos, setPos] = useState<LogoPos>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') as
        | Partial<LogoPos>
        | null;
      if (saved && typeof saved.x === 'number' && typeof saved.y === 'number') {
        return clampPosition(saved.x, saved.y, size);
      }
    } catch {
      // ignore storage errors
    }
    const width = typeof window !== 'undefined' ? window.innerWidth : 390;
    return {x: Math.max(12, width - size - 16), y: 12};
  });

  const posRef = useRef<LogoPos>(pos);
  posRef.current = pos;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const supported =
      Boolean(document.pictureInPictureEnabled) &&
      typeof HTMLCanvasElement !== 'undefined' &&
      'captureStream' in HTMLCanvasElement.prototype;
    setPipSupported(supported);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !isOnline) return;
    el.style.width = `${size}px`;
    el.style.height = `${size}px`;
    el.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
    el.style.touchAction = 'none';
  }, [isOnline, pos.x, pos.y, size]);

  useEffect(() => {
    if (!isOnline) return;
    const handleResize = () => {
      setPos((prev) => clampPosition(prev.x, prev.y, size));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isOnline, size]);

  // Auto-exit Picture-in-Picture immediately when driver goes Offline or logs out
  useEffect(() => {
    if (isOnline) return;
    if (
      typeof document !== 'undefined' &&
      document.pictureInPictureElement &&
      typeof document.exitPictureInPicture === 'function'
    ) {
      void document.exitPictureInPicture().catch(() => {});
    }
    if (pipVideoRef.current) {
      const stream = pipVideoRef.current.srcObject as MediaStream | null;
      stream?.getTracks().forEach((track) => track.stop());
      pipVideoRef.current.srcObject = null;
      pipVideoRef.current = null;
    }
    pipActiveRef.current = false;
    setPipActive(false);
  }, [isOnline]);

  useEffect(() => {
    return () => {
      if (
        typeof document !== 'undefined' &&
        document.pictureInPictureElement &&
        typeof document.exitPictureInPicture === 'function'
      ) {
        void document.exitPictureInPicture().catch(() => {});
      }
      if (pipVideoRef.current) {
        const stream = pipVideoRef.current.srcObject as MediaStream | null;
        stream?.getTracks().forEach((track) => track.stop());
        pipVideoRef.current.srcObject = null;
        pipVideoRef.current = null;
      }
    };
  }, []);

  const togglePictureInPicture = async () => {
    if (!pipSupported || !isOnline) return;
    if (document.pictureInPictureElement) {
      await document.exitPictureInPicture().catch(() => {});
      setPipActive(false);
      pipActiveRef.current = false;
      return;
    }
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const drawCard = (img?: HTMLImageElement) => {
        ctx.fillStyle = '#08131d';
        ctx.fillRect(0, 0, 256, 256);

        ctx.save();
        ctx.beginPath();
        ctx.arc(128, 108, 72, 0, Math.PI * 2);
        ctx.fillStyle = '#10b981';
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.arc(128, 108, 66, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = '#fff200';
        ctx.fillRect(62, 42, 132, 132);
        if (img) {
          ctx.drawImage(img, 62, 42, 132, 132);
        }
        ctx.restore();

        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(178, 58, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#08131d';
        ctx.stroke();

        ctx.fillStyle = '#34d399';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('ONLINE LIVE', 128, 212);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '600 15px sans-serif';
        ctx.fillText('MitroSpot.online', 128, 236);
      };

      drawCard();
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve) => {
        img.onload = () => {
          drawCard(img);
          resolve();
        };
        img.onerror = () => resolve();
        img.src = logoSrc;
      });

      const stream = canvas.captureStream(10);
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;
      await video.play();
      video.addEventListener('leavepictureinpicture', () => {
        setPipActive(false);
        pipActiveRef.current = false;
        stream.getTracks().forEach((track) => track.stop());
      });
      pipVideoRef.current = video;
      await video.requestPictureInPicture();
      pipActiveRef.current = true;
      setPipActive(true);
    } catch {
      setPipActive(false);
      pipActiveRef.current = false;
    }
  };

  // Hide immediately when offline
  if (!isOnline) return null;

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      originX: posRef.current.x,
      originY: posRef.current.y,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 6) {
      dragRef.current.moved = true;
    }
    const next = clampPosition(
      dragRef.current.originX + dx,
      dragRef.current.originY + dy,
      size
    );
    posRef.current = next;
    const el = containerRef.current;
    if (el) {
      el.style.transform = `translate3d(${next.x}px, ${next.y}px, 0)`;
    }
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const finalPos = posRef.current;
    if (dragRef.current.moved) {
      setPos(finalPos);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(finalPos));
      } catch {
        // ignore
      }
    } else {
      onLogoTap?.();
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onLogoTap?.();
    }
  };

  return (
    <div
      ref={containerRef}
      role="button"
      tabIndex={0}
      aria-label="MitroSpot Live Logo"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      className="fixed top-0 left-0 z-[95] h-16 w-16 cursor-grab active:cursor-grabbing select-none touch-none"
    >
      <div className="relative h-full w-full">
        <span className="pointer-events-none absolute inset-0 animate-ping rounded-full bg-emerald-400/30" />
        <img
          src={logoSrc}
          alt="MitroSpot Live"
          draggable={false}
          referrerPolicy="no-referrer"
          className="h-full w-full rounded-full bg-[#fff200] object-contain p-0.5 ring-2 ring-emerald-400 shadow-2xl"
        />
        <span className="pointer-events-none absolute top-0.5 right-0.5 h-3.5 w-3.5 rounded-full bg-emerald-400 ring-2 ring-[#08131d]" />
        {pipSupported && (
          <button
            type="button"
            aria-label={pipActive ? 'Close floating window' : 'Float over other apps'}
            title={pipActive ? 'Close float' : 'Float over apps (PiP)'}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              void togglePictureInPicture();
            }}
            className={`absolute -bottom-1 -right-1 h-6 w-6 rounded-full border border-white/80 text-[11px] font-bold flex items-center justify-center shadow-md cursor-pointer ${
              pipActive
                ? 'bg-emerald-500 text-white'
                : 'bg-[#08131d] text-emerald-300 hover:bg-slate-800'
            }`}
          >
            ↗
          </button>
        )}
      </div>
    </div>
  );
}
