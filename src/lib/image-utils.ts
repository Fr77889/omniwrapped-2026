export interface CompressedImageResult {
  dataUrl: string;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
}

/**
 * Compresses large mobile screenshots (often 3~6MB PNG on iOS/Android) on-device using Canvas
 * down to ~120~260KB JPEG at maxWidth=1080px so 4G/5G upload is instant and serverless-safe.
 */
export async function compressImageForMobile(
  file: File,
  maxWidth = 1080,
  quality = 0.78
): Promise<CompressedImageResult> {
  const originalBytes = file.size;

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("读取相册图片失败"));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("图片解码失败"));
    el.src = rawDataUrl;
  });

  const scale = img.width > maxWidth ? maxWidth / img.width : 1;
  const targetW = Math.max(1, Math.round(img.width * scale));
  const targetH = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return {
      dataUrl: rawDataUrl,
      originalBytes,
      compressedBytes: originalBytes,
      width: img.width,
      height: img.height,
    };
  }

  // Dark canvas fill so transparent PNGs stay clean when encoded to JPEG
  ctx.fillStyle = "#09090C";
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const compressedUrl = canvas.toDataURL("image/jpeg", quality);
  const base64Body = compressedUrl.split(",")[1] || "";
  const compressedBytes = Math.round((base64Body.length * 3) / 4);

  return {
    dataUrl: compressedUrl,
    originalBytes,
    compressedBytes,
    width: targetW,
    height: targetH,
  };
}

export function formatBytesShort(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}
