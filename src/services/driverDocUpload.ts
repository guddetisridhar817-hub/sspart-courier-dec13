import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { app } from "../firebase";

const storage = getStorage(app);

export async function compressImageForUpload(
  file: File,
  maxDim = 1600,
  quality = 0.8
): Promise<{ blob: Blob; contentType: string; ext: string }> {
  if (!file.type.startsWith("image/")) {
    const rawExt = file.name.split(".").pop()?.toLowerCase() || "bin";
    const ext = rawExt.replace(/[^a-z0-9]/g, "") || "bin";
    return { blob: file, contentType: file.type || "application/octet-stream", ext };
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
      return { blob: file, contentType: file.type || "image/jpeg", ext: "jpg" };
    }

    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    const blob = await new Promise<Blob>((resolve) => {
      canvas.toBlob((b) => resolve(b || file), "image/jpeg", quality);
    });

    const isCompressedJpeg = blob !== file && blob.type === "image/jpeg";
    return {
      blob,
      contentType: isCompressedJpeg ? "image/jpeg" : file.type || "image/jpeg",
      ext: isCompressedJpeg ? "jpg" : file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg",
    };
  } catch {
    // ఏదైనా ఫార్మాట్ కంప్రెస్ కాకపోయినా ఆపకుండా ఒరిజినల్ ఫైల్‌నే పంపండి
    const rawExt = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "");
    return { blob: file, contentType: file.type || "image/jpeg", ext: rawExt || "jpg" };
  }
}

export async function uploadDriverDocumentAuto(params: {
  driverKey: string; // uid లేదా 9491954341 / phone
  docType: string;   // rc, permit, insurance, fitness, aadhaar, dl, selfie
  file: File;
}): Promise<{ url: string; path: string }> {
  const { driverKey, docType, file } = params;

  const safeDriverKey = driverKey.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80) || "driver";
  const safeDocType = docType.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40) || "doc";

  // సైజ్ లిమిట్ లేదు: ఏ ఫోటో అయినా ఆటోమేటిక్‌గా ప్రాసెస్ చేసి అప్‌లోడ్ చేస్తుంది
  const { blob, contentType, ext } = await compressImageForUpload(file);
  const safeName = `${Date.now()}_${safeDocType}.${ext}`;
  const path = `driver_docs/${safeDriverKey}/${safeName}`;
  const storageRef = ref(storage, path);

  try {
    const snap = await uploadBytes(storageRef, blob, { contentType });
    const url = await getDownloadURL(snap.ref);
    return { url, path };
  } catch (err: unknown) {
    const e = err as { code?: string; message?: string };
    throw new Error(
      `Storage upload failed (${e?.code || "storage/unknown"}): ${e?.message || "Try again"}`
    );
  }
}
