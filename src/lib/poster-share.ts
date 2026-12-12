"use client";

export type NativeShareOutcome = "shared" | "cancelled" | "unsupported" | "failed";

/**
 * Synchronously converts a PNG data URL into a File object so navigator.share()
 * can be invoked inside the same user-gesture call stack on iOS Safari & Android Chrome.
 */
export function dataUrlToPngFile(dataUrl: string, filename: string): File | null {
  try {
    const commaIdx = dataUrl.indexOf(",");
    if (commaIdx === -1) return null;
    const base64 = dataUrl.slice(commaIdx + 1);
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: "image/png" });
    return new File([blob], filename, { type: "image/png" });
  } catch {
    return null;
  }
}

export function isMobileBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Android|iPhone|iPad|iPod|Mobile|HarmonyOS/i.test(navigator.userAgent);
}

export function canNativeShareFile(file: File | null): boolean {
  if (typeof navigator === "undefined" || !file) return false;
  if (typeof navigator.share !== "function") return false;
  if (typeof navigator.canShare === "function") {
    try {
      return navigator.canShare({ files: [file] });
    } catch {
      return false;
    }
  }
  return isMobileBrowser();
}

/**
 * Invokes the OS native share sheet with the exported PNG file only (omitting `url`
 * intentionally so iOS Safari / WeChat / Xiaohongshu receive the image directly).
 */
export async function sharePosterImageFile(
  file: File,
  title: string
): Promise<NativeShareOutcome> {
  if (!canNativeShareFile(file)) return "unsupported";
  try {
    await navigator.share({
      files: [file],
      title,
    });
    return "shared";
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return "cancelled";
    }
    return "failed";
  }
}
