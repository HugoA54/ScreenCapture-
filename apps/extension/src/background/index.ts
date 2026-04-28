import { EXT_MESSAGES } from '@screencapture/shared';
import type { CaptureRequest } from '@screencapture/shared';
import { performCapture } from './capture';
import { createLogger } from '../lib/logger';

const log = createLogger('bg');

chrome.runtime.onInstalled.addListener(({ reason }) => {
  log.info('onInstalled', reason);
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === EXT_MESSAGES.CAPTURE_REQUEST) {
    const req = message.payload as CaptureRequest;
    performCapture(req)
      .then(async (result) => {
        // Selection mode runs after the popup has closed; persist + reopen popup
        // so the user lands on the tagging form automatically.
        if (req.mode === 'selection' && result.ok) {
          await chrome.storage.session.set({ 'sc.lastCapture': result });
          await chrome.action.openPopup().catch(() => undefined);
        }
        sendResponse(result);
      })
      .catch((err: unknown) => {
        log.error('capture handler crashed', err);
        sendResponse({ ok: false, error: (err as Error).message ?? 'Unknown error' });
      });
    return true; // async response
  }
  return undefined;
});

chrome.commands.onCommand.addListener(async (command) => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;

  const sourceUrl = tab.url ?? '';
  const sourceTitle = tab.title ?? '';

  if (command === 'capture-visible') {
    const result = await performCapture({ mode: 'visible', sourceUrl, sourceTitle });
    if (result.ok) {
      await chrome.storage.session.set({ 'sc.lastCapture': result });
      await chrome.action.openPopup().catch(() => {
        /* openPopup is a no-op in some contexts; user can click the toolbar icon */
      });
    } else {
      log.warn('capture-visible failed', result.error);
    }
  }

  if (command === 'capture-selection') {
    const result = await performCapture({ mode: 'selection', sourceUrl, sourceTitle });
    if (result.ok) {
      await chrome.storage.session.set({ 'sc.lastCapture': result });
      await chrome.action.openPopup().catch(() => undefined);
    }
  }
});
