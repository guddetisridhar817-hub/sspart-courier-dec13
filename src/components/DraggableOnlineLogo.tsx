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
      aria-label="S Spot Courier Live Logo"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      className="fixed top-0 left-0 z-50 h-16 w-16 cursor-grab active:cursor-grabbing select-none touch-none"
    >
      <div className="relative h-full w-full">
        <span className="pointer-events-none absolute inset-0 animate-ping rounded-full bg-emerald-400/30" />
        <img
          src={logoSrc}
          alt="S Spot Courier Live"
          draggable={false}
          referrerPolicy="no-referrer"
          className="h-full w-full rounded-full bg-white object-cover ring-2 ring-emerald-400 shadow-2xl"
        />
        <span className="pointer-events-none absolute top-0.5 right-0.5 h-3.5 w-3.5 rounded-full bg-emerald-400 ring-2 ring-[#08131d]" />
      </div>
    </div>
  );
}
