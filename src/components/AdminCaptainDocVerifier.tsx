import React, {useEffect, useState} from 'react';
import {createPortal} from 'react-dom';

export type DocKey =
  | 'aadhaar'
  | 'drivingLicense'
  | 'rc'
  | 'insurance'
  | 'fitness'
  | 'vehiclePhoto'
  | 'selfie';

export interface CaptainDocItem {
  key: DocKey;
  labelTe: string;
  labelEn: string;
  url?: string;
  docType?: 'image' | 'pdf';
}

interface AdminCaptainDocVerifierProps {
  captainId: string;
  captainName: string;
  vehicleModelBadge?: string | null;
  vehicleNumber?: string;
  docs: CaptainDocItem[];
  onAdminUploadDoc: (captainId: string, docKey: DocKey, file: File) => Promise<void> | void;
  onApproveAll?: (captainId: string) => void;
  onRejectAll?: (captainId: string, reason: string) => void;
  disabled?: boolean;
}

function isPdfItem(doc: CaptainDocItem): boolean {
  if (doc.docType === 'pdf') return true;
  if (!doc.url) return false;
  return (
    doc.url.startsWith('data:application/pdf') ||
    doc.url.toLowerCase().includes('.pdf')
  );
}

export function AdminCaptainDocVerifier({
  captainId,
  captainName,
  vehicleModelBadge,
  vehicleNumber,
  docs,
  onAdminUploadDoc,
  onApproveAll,
  onRejectAll,
  disabled = false,
}: AdminCaptainDocVerifierProps) {
  const [activeDoc, setActiveDoc] = useState<CaptainDocItem | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [uploadingKey, setUploadingKey] = useState<DocKey | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    if (!activeDoc) return;
    const updated = docs.find((d) => d.key === activeDoc.key);
    if (!updated?.url) {
      setActiveDoc(null);
      return;
    }
    if (updated.url !== activeDoc.url || updated.docType !== activeDoc.docType) {
      setActiveDoc(updated);
    }
  }, [docs, activeDoc]);

  useEffect(() => {
    if (!activeDoc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeViewer();
    };
    const onPopState = () => {
      setActiveDoc(null);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('popstate', onPopState);
    };
  }, [activeDoc]);

  const openViewer = (doc: CaptainDocItem) => {
    setActiveDoc(doc);
    setZoom(1);
    setRotation(0);
    if (typeof window !== 'undefined') {
      window.history.pushState({sspartView: 'doc_viewer_fullscreen'}, '');
    }
  };

  const closeViewer = () => {
    setActiveDoc(null);
    if (
      typeof window !== 'undefined' &&
      (window.history.state as {sspartView?: string} | null)?.sspartView ===
        'doc_viewer_fullscreen'
    ) {
      window.history.back();
    }
  };

  const handleFileChange = async (docKey: DocKey, file?: File) => {
    if (!file) return;
    try {
      setUploadingKey(docKey);
      await onAdminUploadDoc(captainId, docKey, file);
    } finally {
      setUploadingKey(null);
    }
  };

  return (
    <div className="w-full rounded-2xl border border-slate-700 bg-[#0b1320] p-4 text-white space-y-4">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-base font-bold text-amber-400">
            డాక్యుమెంట్స్ వెరిఫికేషన్ — {captainName}
          </h3>
          {vehicleModelBadge && (
            <span className="inline-flex items-center rounded-md bg-sky-500/20 border border-sky-400/40 px-2 py-0.5 text-[11px] font-bold text-sky-200">
              {vehicleModelBadge}
            </span>
          )}
          {vehicleNumber && (
            <span className="inline-flex items-center rounded-md bg-slate-800 border border-slate-600 px-2 py-0.5 text-[11px] font-mono font-semibold text-slate-200">
              {vehicleNumber}
            </span>
          )}
        </div>
        <p className="text-xs text-slate-400">
          డాక్యుమెంట్‌పై టచ్ చేసి జూమ్ చేసుకోవచ్చు. తప్పుగా ఉంటే అడ్మిన్ నుంచే కొత్తది అప్‌లోడ్ చేయవచ్చు.
        </p>
      </div>

      {/* డాక్యుమెంట్ కార్డుల గ్రిడ్ */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {docs.map((doc) => {
          const isPdf = isPdfItem(doc);
          return (
            <div
              key={doc.key}
              className="rounded-xl border border-slate-700 bg-slate-900 p-3 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-white">{doc.labelTe}</p>
                  <p className="text-[11px] text-slate-400">{doc.labelEn}</p>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    doc.url
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-rose-500/20 text-rose-400'
                  }`}
                >
                  {doc.url ? 'Uploaded' : 'Missing'}
                </span>
              </div>

              {doc.url ? (
                <button
                  type="button"
                  onClick={() => openViewer(doc)}
                  className="relative block w-full overflow-hidden rounded-lg border border-slate-700 bg-black/40 cursor-pointer"
                >
                  {isPdf ? (
                    <div className="flex h-32 flex-col items-center justify-center gap-1 bg-slate-950/70 text-amber-300">
                      <span className="text-2xl">📄</span>
                      <span className="text-xs font-bold">PDF Document</span>
                    </div>
                  ) : (
                    <img
                      src={doc.url}
                      alt={doc.labelEn}
                      className="h-32 w-full object-cover hover:opacity-90 transition"
                    />
                  )}
                  <span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-2 py-1 text-[10px] font-semibold text-amber-300">
                    🔍 Zoom / View
                  </span>
                </button>
              ) : (
                <div className="flex h-32 items-center justify-center rounded-lg border border-dashed border-slate-700 bg-slate-950/60 text-xs text-slate-500">
                  డాక్యుమెంట్ అప్‌లోడ్ కాలేదు
                </div>
              )}

              {/* Admin Replace / Upload బటన్ */}
              <label className="block w-full cursor-pointer rounded-xl border border-amber-400/50 bg-amber-400/10 py-2 text-center text-xs font-bold text-amber-300 hover:bg-amber-400/20 transition">
                {uploadingKey === doc.key
                  ? 'అప్‌లోడ్ అవుతోంది...'
                  : doc.url
                    ? 'అడ్మిన్ రీ-అప్‌లోడ్ (Replace)'
                    : 'అడ్మిన్ అప్‌లోడ్ చేయండి'}
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  disabled={uploadingKey === doc.key}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    void handleFileChange(doc.key, file);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          );
        })}
      </div>

      {/* Approve / Reject బటన్లు */}
      {(onApproveAll || onRejectAll) && (
        <div className="space-y-2 border-t border-slate-800 pt-3">
          {onRejectAll && (
            <input
              type="text"
              placeholder="రిజెక్ట్ కారణం (ఉదా: RC ఫోటో క్లియర్ లేదు)"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-500"
            />
          )}
          <div className="flex gap-2">
            {onApproveAll && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => onApproveAll(captainId)}
                className="flex-1 rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
              >
                Approve Captain
              </button>
            )}
            {onRejectAll && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => onRejectAll(captainId, rejectReason)}
                className="flex-1 rounded-xl bg-rose-500 py-2.5 text-sm font-bold text-white hover:bg-rose-400 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
              >
                Reject
              </button>
            )}
          </div>
        </div>
      )}

      {/* Fullscreen Zoom & Rotate Modal */}
      {activeDoc &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={closeViewer}
            className="fixed inset-0 z-[140] flex flex-col bg-black/95 p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800 bg-black/95"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={closeViewer}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  ← Back
                </button>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">{activeDoc.labelTe}</p>
                  <p className="text-xs text-slate-400">Zoom: {Math.round(zoom * 100)}%</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!isPdfItem(activeDoc) && (
                  <>
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                      className="rounded-lg bg-slate-800 px-3 py-1.5 text-sm font-bold text-white cursor-pointer"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.min(4, Number((z + 0.25).toFixed(2))))}
                      className="rounded-lg bg-slate-800 px-3 py-1.5 text-sm font-bold text-white cursor-pointer"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => setRotation((r) => (r + 90) % 360)}
                      className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-bold text-amber-300 cursor-pointer"
                    >
                      ↻ Rotate
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={closeViewer}
                  className="rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                >
                  Close ✕
                </button>
              </div>
            </div>
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex-1 overflow-auto flex items-center justify-center p-4"
            >
              {isPdfItem(activeDoc) ? (
                <iframe
                  title={activeDoc.labelEn}
                  src={activeDoc.url}
                  className="h-full w-full min-h-[420px] rounded-xl bg-white"
                />
              ) : (
                <img
                  src={activeDoc.url}
                  alt={activeDoc.labelEn}
                  style={{
                    transform: `scale(${zoom}) rotate(${rotation}deg)`,
                    transformOrigin: 'center center',
                  }}
                  className="max-h-full max-w-full object-contain transition-transform duration-150"
                />
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
