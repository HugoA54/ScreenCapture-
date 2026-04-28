import { useCallback, useEffect, useState } from 'react';
import type { CaptureMode, CaptureResult } from '@screencapture/shared';
import { sendCaptureRequest } from '../lib/messaging';
import { createLogger } from '../lib/logger';

const log = createLogger('useCapture');

interface CaptureState {
  result: CaptureResult | null;
  pending: CaptureMode | null;
  error: string | null;
}

const SESSION_KEY = 'sc.lastCapture';

export function useCapture() {
  const [state, setState] = useState<CaptureState>({ result: null, pending: null, error: null });

  // Hydrate from chrome.storage.session (e.g. capture triggered by keyboard command).
  useEffect(() => {
    let mounted = true;
    chrome.storage.session
      .get(SESSION_KEY)
      .then((data) => {
        if (!mounted) return;
        const stored = data?.[SESSION_KEY] as CaptureResult | undefined;
        if (stored?.ok) {
          setState((s) => ({ ...s, result: stored }));
        }
      })
      .catch((err) => log.error('hydrate', err));
    return () => {
      mounted = false;
    };
  }, []);

  const trigger = useCallback(async (mode: CaptureMode) => {
    setState({ result: null, pending: mode, error: null });
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const sourceUrl = tab?.url ?? '';
      const sourceTitle = tab?.title ?? '';

      // Selection mode requires the popup to close so the user can interact with the page.
      if (mode === 'selection') {
        // Defer the message slightly to let popup close handle gracefully.
        window.close();
        // eslint-disable-next-line no-restricted-globals
        chrome.runtime
          .sendMessage({ type: 'CAPTURE_REQUEST', payload: { mode, sourceUrl, sourceTitle } })
          .catch(() => undefined);
        return;
      }

      const response = await sendCaptureRequest({ mode, sourceUrl, sourceTitle });
      if (!response.ok) {
        setState({ result: null, pending: null, error: response.error });
        return;
      }
      await chrome.storage.session.set({ [SESSION_KEY]: response });
      setState({ result: response, pending: null, error: null });
    } catch (err) {
      log.error('trigger', err);
      setState({
        result: null,
        pending: null,
        error: (err as Error).message ?? 'Capture failed',
      });
    }
  }, []);

  const reset = useCallback(async () => {
    await chrome.storage.session.remove(SESSION_KEY);
    setState({ result: null, pending: null, error: null });
  }, []);

  return { ...state, trigger, reset };
}
