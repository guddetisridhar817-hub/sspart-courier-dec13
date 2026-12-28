import { getAuth } from "firebase/auth";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { app } from "../firebase";

interface StorageErrorShape {
  code?: string;
  message?: string;
  customData?: {
    serverResponse?: string | null;
    status?: number | null;
  };
}

export interface StorageDiagnosticInfo {
  code: string;
  message: string;
  serverResponse: string | null;
  status: number | null;
  bucket: string;
  authUid: string | null;
  path: string;
}

function buildStorageDiagError(
  err: unknown,
  bucket: string,
  authUid: string | null,
  path: string
): Error {
  const e = err as StorageErrorShape;
  const details: StorageDiagnosticInfo = {
    code: e?.code || "storage/unknown",
    message: e?.message || "Unknown error",
    serverResponse: e?.customData?.serverResponse || null,
    status: e?.customData?.status || null,
    bucket,
    authUid,
    path,
  };
  console.error("[STORAGE_DIAG]", details);
  const responseText = details.serverResponse || details.message;
  const wrapped = new Error(
    `Cloud Storage upload failed (${details.code} | bucket=${bucket} | uid=${authUid ?? "anon"} | serverResponse=${responseText})`
  );
  Object.assign(wrapped, { storageDiag: details, code: details.code });
  return wrapped;
}

export async function compressImageForUpload(
  file: File | Blob,
  maxDim = 1600,
  quality = 0.8,
  fallbackName = "upload.jpg",
  fallbackType = "image/jpeg"
): Promise<{ blob: Blob; contentType: string; ext: string }> {
  const fileName = file instanceof File ? file.name : fallbackName;
  const mimeType = file.type || fallbackType;

  if (!mimeType.startsWith("image/")) {
    const rawExt = fileName.split(".").pop()?.toLowerCase() || "bin";
    const ext = rawExt.replace(/[^a-z0-9]/g, "") || "bin";
    return { blob: file, contentType: mimeType || "application/octet-stream", ext };
  }

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close?.();
      return { blob: file, contentType: mimeType || "image/jpeg", ext: "jpg" };
    }

    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    const blob = await new Promise<Blob>((resolve) => {
      canvas.toBlob((b) => resolve(b || file), "image/jpeg", quality);
    });

    const isCompressedJpeg = blob !== file && blob.type === "image/jpeg";
    return {
      blob,
      contentType: isCompressedJpeg ? "image/jpeg" : mimeType || "image/jpeg",
      ext: isCompressedJpeg
        ? "jpg"
        : fileName.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg",
    };
  } catch {
    // ఏదైనా ఫార్మాట్ కంప్రెస్ కాకపోయినా ఆపకుండా ఒరిజినల్ ఫైల్‌నే పంపండి
    const rawExt = fileName.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "");
    return { blob: file, contentType: mimeType || "image/jpeg", ext: rawExt || "jpg" };
  }
}

export async function uploadWithDiagnostics(params: {
  driverKey: string;
  docType: string;
  file: File | Blob;
  contentType?: string;
  ext?: string;
  timeoutMs?: number;
}): Promise<{ url: string; path: string; bucket: string; uid: string | null }> {
  const auth = getAuth(app);
  const diagStorage = getStorage(app);
  const bucket = diagStorage.app.options.storageBucket || "missing-bucket";
  const uid = auth.currentUser?.uid || null;
  const safeDriverKey = params.driverKey.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80) || "driver";
  const safeDocType = params.docType.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40) || "doc";
  const rawExt =
    params.ext ||
    (params.file instanceof File
      ? params.file.name.split(".").pop()?.toLowerCase()
      : "jpg") ||
    "jpg";
  const safeExt = rawExt.replace(/[^a-z0-9]/g, "") || "jpg";
  const contentType = params.contentType || params.file.type || "image/jpeg";
  const path = `driver_docs/${safeDriverKey}/${Date.now()}_${safeDocType}.${safeExt}`;
  const storageRef = ref(diagStorage, path);

  try {
    const uploadPromise = (async () => {
      const snap = await uploadBytes(storageRef, params.file, { contentType });
      return getDownloadURL(snap.ref);
    })();
    const url =
      params.timeoutMs && params.timeoutMs > 0
        ? await Promise.race([
            uploadPromise,
            new Promise<never>((_, reject) => {
              setTimeout(
                () =>
                  reject(
                    Object.assign(new Error("STORAGE_UPLOAD_TIMEOUT"), {
                      code: "storage/timeout",
                    })
                  ),
                params.timeoutMs
              );
            }),
          ])
        : await uploadPromise;
    return { url, path, bucket, uid };
  } catch (err: unknown) {
    throw buildStorageDiagError(err, bucket, uid, path);
  }
}

export async function uploadDriverDocumentAuto(params: {
  driverKey: string; // uid లేదా 9491954341 / phone
  docType: string;   // rc, permit, insurance, fitness, aadhaar, dl, selfie
  file: File | Blob;
  contentType?: string;
  fileName?: string;
  timeoutMs?: number;
}): Promise<{ url: string; path: string; bucket: string; uid: string | null }> {
  const { driverKey, docType, file, contentType: forcedType, fileName, timeoutMs } = params;

  // సైజ్ లిమిట్ లేదు: ఏ ఫోటో అయినా ఆటోమేటిక్‌గా ప్రాసెస్ చేసి అప్‌లోడ్ చేస్తుంది
  const { blob, contentType, ext } = await compressImageForUpload(
    file,
    1600,
    0.8,
    fileName || `${docType}.jpg`,
    forcedType || file.type || "image/jpeg"
  );

  return uploadWithDiagnostics({
    driverKey,
    docType,
    file: blob,
    contentType,
    ext,
    timeoutMs,
  });
}
