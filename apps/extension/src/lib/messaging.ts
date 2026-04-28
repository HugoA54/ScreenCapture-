import { EXT_MESSAGES } from '@screencapture/shared';
import type { CaptureRequest, CaptureResponse } from '@screencapture/shared';

export interface CapturePayload {
  type: typeof EXT_MESSAGES.CAPTURE_REQUEST;
  payload: CaptureRequest;
}

export interface SelectionStartPayload {
  type: typeof EXT_MESSAGES.SELECTION_START;
}

export interface SelectionDonePayload {
  type: typeof EXT_MESSAGES.SELECTION_DONE;
  payload: { x: number; y: number; width: number; height: number; devicePixelRatio: number };
}

export interface SelectionCancelPayload {
  type: typeof EXT_MESSAGES.SELECTION_CANCEL;
}

export type ExtMessage =
  | CapturePayload
  | SelectionStartPayload
  | SelectionDonePayload
  | SelectionCancelPayload;

export async function sendMessage<R = unknown>(message: ExtMessage): Promise<R> {
  return chrome.runtime.sendMessage(message);
}

export async function sendCaptureRequest(payload: CaptureRequest): Promise<CaptureResponse> {
  return sendMessage<CaptureResponse>({ type: EXT_MESSAGES.CAPTURE_REQUEST, payload });
}

export async function sendToTab<R = unknown>(tabId: number, message: ExtMessage): Promise<R> {
  return chrome.tabs.sendMessage(tabId, message);
}
