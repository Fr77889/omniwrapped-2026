"use client";

import { toPng } from "html-to-image";

function isWebKitSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isSafari = /Safari/i.test(ua) && !/Chrome|CriOS|FxiOS|Edg/i.test(ua);
  return isIOS || isSafari;
}

function loadDecodedImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (typeof img.decode === "function") {
        img
          .decode()
          .then(() => resolve(img))
          .catch(() => resolve(img));
      } else {
        resolve(img);
      }
    };
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export interface ExportPosterOptions {
  node: HTMLElement;
  exportBg: string;
  /** Same-origin art plate path for Soundwave editorial themes (drawn directly onto canvas for 100% iOS Safari reliability) */
  artSrc?: string;
  pixelRatio?: number;
}

/**
 * Exports a poster DOM node to a crisp PNG data URL.
 *
 * For Soundwave editorial posters with a large raster art background (`artSrc`),
 * iOS Safari WebKit frequently drops embedded `<foreignObject>` JPEGs and outputs a solid black background.
 * We bypass WebKit's `<foreignObject>` image decode bug completely by drawing the art plate + gradient veil
 * natively onto an HTML5 `<canvas>`, exporting only the transparent typography/SVG/QR foreground via `toPng`,
 * and compositing them pixel-for-pixel.
 */
export async function exportPosterToPng({
  node,
  exportBg,
  artSrc,
  pixelRatio = 2.5,
}: ExportPosterOptions): Promise<string> {
  const webkit = isWebKitSafari();

  if (!artSrc) {
    const opts = {
      cacheBust: false,
      pixelRatio,
      backgroundColor: exportBg,
    };
    if (webkit) {
      // Warm-up pass ensures iOS Safari finishes decoding inline data-URL QR images inside <foreignObject>
      await toPng(node, opts).catch(() => undefined);
    }
    return toPng(node, opts);
  }

  const rect = node.getBoundingClientRect();
  const cw = Math.max(1, Math.round(rect.width * pixelRatio));
  const ch = Math.max(1, Math.round(rect.height * pixelRatio));

  const fgOpts = {
    cacheBust: false,
    pixelRatio,
    style: {
      background: "transparent",
      backgroundColor: "transparent",
    },
    filter: (el: HTMLElement) => {
      if (el instanceof HTMLElement && el.dataset?.posterArtBg === "true") {
        return false;
      }
      return true;
    },
  };

  // Load art plate in parallel with foreground serialization
  const artImgPromise = loadDecodedImage(artSrc);

  if (webkit) {
    await toPng(node, fgOpts).catch(() => undefined);
  }
  const [artImg, fgDataUrl] = await Promise.all([
    artImgPromise,
    toPng(node, fgOpts),
  ]);
  const fgImg = await loadDecodedImage(fgDataUrl);

  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context unavailable");
  }

  // 1. Base export background color (fills outer corners cleanly)
  ctx.fillStyle = exportBg;
  ctx.fillRect(0, 0, cw, ch);

  // 2. Clipped art plate (`object-cover object-top`) + readability gradient veil
  ctx.save();
  traceRoundedRect(ctx, 0, 0, cw, ch, 22 * pixelRatio);
  ctx.clip();

  const natW = artImg.naturalWidth || artImg.width;
  const natH = artImg.naturalHeight || artImg.height;
  if (natW > 0 && natH > 0) {
    const scale = Math.max(cw / natW, ch / natH);
    const drawW = natW * scale;
    const drawH = natH * scale;
    const drawX = (cw - drawW) / 2;
    const drawY = 0; // object-top
    ctx.drawImage(artImg, drawX, drawY, drawW, drawH);
  }

  const grad = ctx.createLinearGradient(0, 0, 0, ch);
  grad.addColorStop(0.0, "rgba(16,17,18,0.02)");
  grad.addColorStop(0.2, "rgba(16,17,18,0.34)");
  grad.addColorStop(0.48, "rgba(16,17,18,0.64)");
  grad.addColorStop(0.82, "rgba(16,17,18,0.48)");
  grad.addColorStop(1.0, "rgba(16,17,18,0.16)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cw, ch);
  ctx.restore();

  // 3. Composite transparent typography, bars, border, and QR foreground directly on top
  ctx.drawImage(fgImg, 0, 0, cw, ch);

  return canvas.toDataURL("image/png");
}
