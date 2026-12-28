import React, { useId, useRef, useState } from "react";
import { uploadDriverDocumentAuto } from "../services/driverDocUpload";

interface SelfieUploadFieldProps {
  driverKey: string; // uid లేదా 9491954341 / phone
  valueUrl?: string;
  onUploaded: (result: { url: string; path: string }) => void;
  onError?: (message: string) => void;
}

export const SelfieUploadField: React.FC<SelfieUploadFieldProps> = ({
  driverKey,
  valueUrl,
  onUploaded,
  onError,
}) => {
  const cameraInputId = useId();
  const galleryInputId = useId();
  const cameraRef = useRef<HTMLInputElement | null>(null);
  const galleryRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [statusText, setStatusText] = useState("");

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setStatusText("సెల్ఫీ ఆటోమేటిక్‌గా అప్‌లోడ్ అవుతోంది...");
    try {
      const res = await uploadDriverDocumentAuto({
        driverKey,
        docType: "selfie",
        file,
      });
      onUploaded(res);
      setStatusText("సెల్ఫీ అప్‌లోడ్ పూర్తయింది ✓");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Selfie upload failed";
      setStatusText(msg);
      onError?.(msg);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="w-full min-w-0 overflow-x-clip rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-extrabold text-slate-900">Driver Selfie</p>
          <p className="text-xs text-slate-500">
            కెమెరాతో తీయవచ్చు లేదా ఫోన్ గ్యాలరీ నుండి అప్‌లోడ్ చేయవచ్చు
          </p>
        </div>
        {uploading && (
          <span className="text-xs font-bold text-emerald-700 shrink-0">
            Uploading...
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={uploading}
          onClick={() => cameraRef.current?.click()}
          className="rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold py-2.5 px-3"
        >
          📷 Camera Selfie
        </button>
        <button
          type="button"
          disabled={uploading}
          onClick={() => galleryRef.current?.click()}
          className="rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold py-2.5 px-3"
        >
          🖼️ Phone Storage
        </button>
      </div>

      {/* Live Front Camera */}
      <input
        ref={cameraRef}
        id={cameraInputId}
        type="file"
        accept="image/*"
        capture="user"
        onChange={handleFile}
        className="hidden"
      />

      {/* Phone Storage / Gallery (capture attribute లేదు కాబట్టి ఫైల్స్/గ్యాలరీ ఓపెన్ అవుతుంది) */}
      <input
        ref={galleryRef}
        id={galleryInputId}
        type="file"
        accept="image/*"
        onChange={handleFile}
        className="hidden"
      />

      {statusText && (
        <p className="text-xs font-medium text-slate-600 break-words">{statusText}</p>
      )}

      {valueUrl && (
        <div className="flex items-center gap-3 pt-1">
          <img
            src={valueUrl}
            alt="Uploaded selfie"
            className="h-16 w-16 rounded-full object-cover border border-slate-200 shrink-0"
          />
          <span className="text-xs text-emerald-700 font-semibold">
            Selfie attached &amp; ready for Admin KYC check
          </span>
        </div>
      )}
    </div>
  );
};
