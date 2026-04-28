import {
  EXT_MESSAGES,
  dataUrlToBlob,
  type CaptureMode,
  type CaptureRequest,
  type CaptureResponse,
} from '@screencapture/shared';
import { sendToTab } from '../lib/messaging';
import { createLogger } from '../lib/logger';

const log = createLogger('capture');

/**
 * Capture the visible viewport of the active tab as a PNG data URL.
 * Chrome rate-limits this to ~2 calls/sec; we retry with backoff on
 * MAX_CAPTURE_VISIBLE_TAB_CALLS_PER_SECOND quota errors.
 */
async function captureVisible(windowId: number): Promise<string> {
  let attempt = 0;
  // 4 attempts ≈ up to ~3.7s waiting in the worst case.
  while (true) {
    try {
      return await chrome.tabs.captureVisibleTab(windowId, { format: 'png' });
    } catch (err) {
      const message = (err as Error).message ?? String(err);
      const quotaHit = /MAX_CAPTURE_VISIBLE_TAB_CALLS_PER_SECOND/i.test(message);
      if (!quotaHit || attempt >= 3) throw err;
      attempt += 1;
      await sleep(600 * attempt);
    }
  }
}

interface CropRegion {
  x: number;
  y: number;
  width: number;
  height: number;
  devicePixelRatio: number;
}

/**
 * Crop a captured PNG to the user-selected region. Runs in the service worker
 * via OffscreenCanvas (no DOM available).
 */
async function cropDataUrl(dataUrl: string, region: CropRegion): Promise<string> {
  const blob = dataUrlToBlob(dataUrl);
  const bitmap = await createImageBitmap(blob);
  const dpr = region.devicePixelRatio || 1;
  const sx = Math.round(region.x * dpr);
  const sy = Math.round(region.y * dpr);
  const sw = Math.max(1, Math.round(region.width * dpr));
  const sh = Math.max(1, Math.round(region.height * dpr));

  const canvas = new OffscreenCanvas(sw, sh);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('OffscreenCanvas 2D context unavailable');
  ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, sw, sh);

  const cropped = await canvas.convertToBlob({ type: 'image/png' });
  return blobToDataUrl(cropped);
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return `data:${blob.type};base64,${btoa(bin)}`;
}

/**
 * "Full page" capture: scroll-and-stitch by asking the content script to scroll
 * the page step by step and capturing the visible area between each scroll.
 */
async function captureFullPage(tabId: number, windowId: number): Promise<string> {
  const metrics = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => ({
      scrollHeight: Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight,
      ),
      innerHeight: window.innerHeight,
      innerWidth: window.innerWidth,
      devicePixelRatio: window.devicePixelRatio || 1,
    }),
  });
  const m = metrics[0]?.result;
  if (!m) throw new Error('Unable to read page metrics');

  const dpr = m.devicePixelRatio;
  const totalHeightPx = Math.round(m.scrollHeight * dpr);
  const viewportHeightPx = Math.round(m.innerHeight * dpr);
  const widthPx = Math.round(m.innerWidth * dpr);

  const canvas = new OffscreenCanvas(widthPx, totalHeightPx);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('OffscreenCanvas 2D context unavailable');

  const originalScrollY = await getScroll(tabId);
  let y = 0;
  let firstFrame = true;
  while (y < m.scrollHeight) {
    await scrollTo(tabId, y);
    // First frame: short wait for paint. Subsequent frames: respect Chrome's
    // ~2 calls/sec captureVisibleTab quota plus give lazy images time to settle.
    await sleep(firstFrame ? 200 : 650);
    firstFrame = false;
    const dataUrl = await captureVisible(windowId);
    const blob = dataUrlToBlob(dataUrl);
    const bitmap = await createImageBitmap(blob);
    const drawY = Math.round(y * dpr);
    ctx.drawImage(bitmap, 0, drawY);
    y += m.innerHeight;
  }
  await scrollTo(tabId, originalScrollY);

  const out = await canvas.convertToBlob({ type: 'image/png' });
  return blobToDataUrl(out);
}

async function getScroll(tabId: number): Promise<number> {
  const r = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => window.scrollY,
  });
  return r[0]?.result ?? 0;
}

async function scrollTo(tabId: number, y: number): Promise<void> {
  await chrome.scripting.executeScript({
    target: { tabId },
    func: (top: number) => window.scrollTo({ top, behavior: 'instant' as ScrollBehavior }),
    args: [y],
  });
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Wait for the content script to reply with a selection rectangle.
 * Times out after 60 s if the user does nothing.
 */
async function awaitSelection(tabId: number): Promise<CropRegion> {
  await sendToTab(tabId, { type: EXT_MESSAGES.SELECTION_START });
  return new Promise<CropRegion>((resolve, reject) => {
    const timeout = setTimeout(() => {
      chrome.runtime.onMessage.removeListener(listener);
      reject(new Error('Selection timed out'));
    }, 60_000);

    const listener = (msg: { type: string; payload?: CropRegion }) => {
      if (msg.type === EXT_MESSAGES.SELECTION_DONE && msg.payload) {
        clearTimeout(timeout);
        chrome.runtime.onMessage.removeListener(listener);
        resolve(msg.payload);
      } else if (msg.type === EXT_MESSAGES.SELECTION_CANCEL) {
        clearTimeout(timeout);
        chrome.runtime.onMessage.removeListener(listener);
        reject(new Error('Selection cancelled'));
      }
    };
    chrome.runtime.onMessage.addListener(listener);
  });
}

export async function performCapture(req: CaptureRequest): Promise<CaptureResponse> {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || tab.windowId === undefined) {
      return { ok: false, error: 'No active tab found' };
    }

    let dataUrl: string;
    let bitmap: ImageBitmap;

    switch (req.mode satisfies CaptureMode) {
      case 'visible': {
        dataUrl = await captureVisible(tab.windowId);
        break;
      }
      case 'full': {
        dataUrl = await captureFullPage(tab.id, tab.windowId);
        break;
      }
      case 'selection': {
        const region = await awaitSelection(tab.id);
        const visible = await captureVisible(tab.windowId);
        dataUrl = await cropDataUrl(visible, region);
        break;
      }
      default: {
        return { ok: false, error: `Unsupported capture mode: ${String(req.mode)}` };
      }
    }

    bitmap = await createImageBitmap(dataUrlToBlob(dataUrl));
    return {
      ok: true,
      dataUrl,
      width: bitmap.width,
      height: bitmap.height,
      sourceUrl: req.sourceUrl,
      sourceTitle: req.sourceTitle,
      mode: req.mode,
    };
  } catch (err) {
    log.error('performCapture', err);
    return { ok: false, error: (err as Error).message ?? 'Capture failed' };
  }
}
