import React, { useEffect, useState } from "react";

export type DriverDocKey =
  | "aadhaarFront"
  | "aadhaarBack"
  | "drivingLicence"
  | "selfie"
  | "rc"
  | "permit"
  | "insurance"
  | "fitness";

export interface DriverDocumentItem {
  key: DriverDocKey;
  label: string;
  category: "driver" | "vehicle";
  url: string;
  status?: "pending" | "approved" | "rejected";
  uploadedAt?: string;
}

interface DriverDocZoomModalProps {
  driverName: string;
  driverPhone: string;
  documents: DriverDocumentItem[];
  initialIndex?: number;
  onClose: () => void;
  onDecision: (
    docKey: DriverDocKey,
    decision: "approved" | "rejected",
    note?: string
  ) => Promise<void> | void;
}

export const DriverDocZoomModal: React.FC<DriverDocZoomModalProps> = ({
  driverName,
  driverPhone,
  documents,
  initialIndex = 0,
  onClose,
  onDecision,
}) => {
  const safeInitial =
    documents.length > 0 ? Math.max(0, Math.min(documents.length - 1, initialIndex)) : 0;
  const [activeIndex, setActiveIndex] = useState(safeInitial);
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [rejectNote, setRejectNote] = useState("");
  const [saving, setSaving] = useState(false);

  const currentDoc = documents[activeIndex];

  const resetTransform = () => {
    setScale(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  };

  useEffect(() => {
    resetTransform();
  }, [activeIndex]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  if (!currentDoc) return null;

  const zoomBy = (delta: number) => {
    setScale((prev) => {
      const next = Math.min(4, Math.max(1, Number((prev + delta).toFixed(2))));
      if (next === 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scale <= 1) return;
    setDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || scale <= 1) return;
    setOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handlePointerUp = () => setDragging(false);

  const handleAction = async (decision: "approved" | "rejected") => {
    try {
      setSaving(true);
      await onDecision(
        currentDoc.key,
        decision,
        decision === "rejected" ? rejectNote.trim() : undefined
      );
      setRejectNote("");
      if (activeIndex < documents.length - 1) {
        setActiveIndex((i) => i + 1);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] bg-slate-950/90 text-white flex flex-col overflow-x-clip"
      role="dialog"
      aria-modal="true"
      aria-label="Driver Document Zoom Inspector"
    >
      {/* Top Bar */}
      <div className="px-4 py-3 bg-[#0B1938] border-b border-white/10 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-bold truncate">
            {driverName} · <span className="text-amber-300">{driverPhone}</span>
          </p>
          <p className="text-xs text-slate-300 truncate">
            {currentDoc.category === "vehicle" ? "Vehicle Doc" : "Driver KYC"}: {currentDoc.label} (
            {activeIndex + 1}/{documents.length})
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-sm font-bold cursor-pointer"
        >
          Close ✕
        </button>
      </div>

      {/* Document Switcher Pills */}
      <div className="px-3 py-2 bg-slate-900 border-b border-white/10 flex gap-2 overflow-x-auto">
        {documents.map((doc, idx) => (
          <button
            key={doc.key}
            type="button"
            onClick={() => setActiveIndex(idx)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
              idx === activeIndex
                ? "bg-emerald-500 text-slate-950 border-emerald-400"
                : "bg-white/5 text-slate-200 border-white/15"
            }`}
          >
            {doc.label}
            {doc.status === "approved" ? " ✓" : doc.status === "rejected" ? " ✕" : ""}
          </button>
        ))}
      </div>

      {/* Zoom / Pan Canvas */}
      <div
        className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden select-none touch-none bg-black"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={() => (scale > 1 ? resetTransform() : setScale(2.2))}
      >
        <img
          src={currentDoc.url}
          alt={currentDoc.label}
          draggable={false}
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale}) rotate(${rotation}deg)`,
            transformOrigin: "center center",
          }}
          className="max-h-full max-w-full object-contain transition-transform duration-100 cursor-grab active:cursor-grabbing"
        />
        <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-black/70 text-xs text-amber-300 font-semibold">
          Zoom: {Math.round(scale * 100)}% · Double-tap to zoom
        </div>
      </div>

      {/* Controls & Approve/Reject */}
      <div className="p-3 bg-[#0B1938] border-t border-white/10 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => zoomBy(-0.5)}
              className="px-3 py-1.5 rounded-lg bg-white/10 text-sm font-bold cursor-pointer"
            >
              - Zoom
            </button>
            <button
              type="button"
              onClick={() => zoomBy(0.5)}
              className="px-3 py-1.5 rounded-lg bg-white/10 text-sm font-bold cursor-pointer"
            >
              + Zoom
            </button>
            <button
              type="button"
              onClick={() => setRotation((r) => (r + 90) % 360)}
              className="px-3 py-1.5 rounded-lg bg-white/10 text-sm font-bold cursor-pointer"
            >
              Rotate ↻
            </button>
            <button
              type="button"
              onClick={resetTransform}
              className="px-3 py-1.5 rounded-lg bg-white/10 text-xs font-semibold cursor-pointer"
            >
              Reset
            </button>
          </div>
          <a
            href={currentDoc.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-sky-300 underline font-semibold"
          >
            Original Open ↗
          </a>
        </div>

        <input
          type="text"
          value={rejectNote}
          onChange={(e) => setRejectNote(e.target.value)}
          placeholder="Reject చేస్తే కారణం రాయండి (ఉదా: RC blurry / Insurance expired)"
          className="w-full rounded-lg bg-slate-900 border border-white/15 px-3 py-2 text-sm text-white placeholder:text-slate-400"
        />

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleAction("rejected")}
            className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-sm font-extrabold cursor-pointer"
          >
            Reject Document
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleAction("approved")}
            className="py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-slate-950 text-sm font-extrabold cursor-pointer"
          >
            Approve Document
          </button>
        </div>
      </div>
    </div>
  );
};
