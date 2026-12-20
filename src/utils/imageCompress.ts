export interface PreparedKycDocument {
  blob: Blob;
  contentType: 'image/jpeg' | 'application/pdf';
  extension: 'jpg' | 'pdf';
  fileName: string;
  isPdf: boolean;
  fallbackDataUrl: string | null;
}

function dataUrlToBlob(dataUrl: string, contentType: string): Blob {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], {type: contentType});
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

export async function compressDocumentImage(
  file: File,
  maxDimension = 760,
  quality = 0.6,
  maxDataUrlLength = 340000
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please upload an image file (JPG, PNG, or WebP).');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Image file is too large (max 15 MB).');
  }

  const rawDataUrl = await readFileAsDataUrl(file);

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid or corrupted image file.'));
    el.src = rawDataUrl;
  });

  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  if (!width || !height) {
    throw new Error('Could not read image dimensions.');
  }

  const scale = Math.min(1, maxDimension / Math.max(width, height));
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas compression is unavailable.');
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  let encoded = canvas.toDataURL('image/jpeg', quality);
  if (encoded.length > maxDataUrlLength) {
    encoded = canvas.toDataURL('image/jpeg', Math.min(0.42, quality));
  }
  if (encoded.length > maxDataUrlLength) {
    let workingCanvas = canvas;
    let currentW = targetW;
    let currentH = targetH;
    for (const ratio of [0.72, 0.72, 0.75]) {
      const smallerCanvas = document.createElement('canvas');
      currentW = Math.max(1, Math.round(currentW * ratio));
      currentH = Math.max(1, Math.round(currentH * ratio));
      smallerCanvas.width = currentW;
      smallerCanvas.height = currentH;
      const smallCtx = smallerCanvas.getContext('2d');
      if (smallCtx) {
        smallCtx.fillStyle = '#FFFFFF';
        smallCtx.fillRect(0, 0, currentW, currentH);
        smallCtx.drawImage(workingCanvas, 0, 0, currentW, currentH);
        encoded = smallerCanvas.toDataURL('image/jpeg', 0.38);
        workingCanvas = smallerCanvas;
        if (encoded.length <= maxDataUrlLength) break;
      }
    }
  }
  if (encoded.length > maxDataUrlLength) {
    throw new Error('Compressed document image is still too large. Please use a clearer smaller photo.');
  }
  return encoded;
}

export interface PrepareKycDocumentOptions {
  maxDimension?: number;
  quality?: number;
  maxDataUrlLength?: number;
  imagesOnly?: boolean;
}

export async function prepareKycDocument(
  file: File,
  options?: PrepareKycDocumentOptions
): Promise<PreparedKycDocument> {
  const lowerName = file.name.toLowerCase();
  const isPdf = file.type === 'application/pdf' || lowerName.endsWith('.pdf');
  const maxDataUrlLength = options?.maxDataUrlLength ?? 340000;
  const maxPdfFallback = Math.min(360000, maxDataUrlLength);

  if (options?.imagesOnly && isPdf) {
    throw new Error('Please upload a photo (JPG, PNG, or WebP) instead of a PDF.');
  }

  if (isPdf) {
    if (file.size > 10 * 1024 * 1024) {
      throw new Error('PDF file is too large (max 10 MB).');
    }
    const buffer = await file.arrayBuffer();
    const blob = new Blob([buffer], {type: 'application/pdf'});
    const dataUrl = await readFileAsDataUrl(file);
    return {
      blob,
      contentType: 'application/pdf',
      extension: 'pdf',
      fileName: file.name,
      isPdf: true,
      fallbackDataUrl: dataUrl.length <= maxPdfFallback ? dataUrl : null,
    };
  }

  if (!file.type.startsWith('image/')) {
    throw new Error(
      options?.imagesOnly
        ? 'Please upload an image file (JPG, PNG, or WebP).'
        : 'Please upload an image (JPG/PNG) or PDF document.'
    );
  }

  const compressedDataUrl = await compressDocumentImage(
    file,
    options?.maxDimension ?? 760,
    options?.quality ?? 0.6,
    maxDataUrlLength
  );
  const blob = dataUrlToBlob(compressedDataUrl, 'image/jpeg');
  return {
    blob,
    contentType: 'image/jpeg',
    extension: 'jpg',
    fileName: file.name,
    isPdf: false,
    fallbackDataUrl: compressedDataUrl,
  };
}

export function isPdfDocUrl(url?: string, docType?: 'image' | 'pdf'): boolean {
  if (docType === 'pdf') return true;
  if (docType === 'image') return false;
  if (!url) return false;
  const trimmed = url.trim().toLowerCase();
  if (trimmed.startsWith('data:application/pdf')) return true;
  if (trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(url);
      return parsed.pathname.toLowerCase().includes('.pdf');
    } catch {
      return trimmed.includes('.pdf');
    }
  }
  return false;
}

export function isSafeDocumentUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('https://')) return true;
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('data:application/pdf;base64,')) {
    return true;
  }
  return false;
}
