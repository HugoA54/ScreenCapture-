import { IMAGE_DEFAULTS } from '../constants';

export interface CompressedImage {
  blob: Blob;
  width: number;
  height: number;
}

/**
 * Encode a source bitmap as JPEG at the configured quality.
 * Runs in any browser context with `OffscreenCanvas` or DOM canvas.
 */
export async function compressToJpeg(
  source: Blob | ImageBitmap | HTMLImageElement,
  quality: number = IMAGE_DEFAULTS.jpegQuality,
  maxWidth?: number,
): Promise<CompressedImage> {
  const bitmap = await toBitmap(source);
  const scale = maxWidth && bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.drawImage(bitmap, 0, 0, width, height);

  const blob = await canvasToBlob(canvas, 'image/jpeg', quality);
  return { blob, width, height };
}

/**
 * Build a 480px thumbnail from an already-compressed JPEG (or any image blob).
 */
export async function makeThumbnail(source: Blob): Promise<CompressedImage> {
  return compressToJpeg(source, 0.8, IMAGE_DEFAULTS.thumbnailMaxWidth);
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [meta, b64] = dataUrl.split(',');
  if (!b64 || !meta) throw new Error('Invalid data URL');
  const mime = /data:([^;]+)/.exec(meta)?.[1] ?? 'application/octet-stream';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

async function toBitmap(source: Blob | ImageBitmap | HTMLImageElement): Promise<ImageBitmap> {
  if (typeof ImageBitmap !== 'undefined' && source instanceof ImageBitmap) return source;
  if (source instanceof Blob) return createImageBitmap(source);
  // HTMLImageElement
  return createImageBitmap(source as HTMLImageElement);
}

function createCanvas(width: number, height: number): HTMLCanvasElement | OffscreenCanvas {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(width, height);
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

async function canvasToBlob(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  type: string,
  quality: number,
): Promise<Blob> {
  if ('convertToBlob' in canvas) {
    return canvas.convertToBlob({ type, quality });
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Canvas toBlob returned null'))),
      type,
      quality,
    );
  });
}
