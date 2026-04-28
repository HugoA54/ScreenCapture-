import type { CaptureMode } from '../constants';

export interface CaptureRequest {
  mode: CaptureMode;
  sourceUrl: string;
  sourceTitle: string;
}

export interface CaptureResult {
  ok: true;
  dataUrl: string;
  width: number;
  height: number;
  sourceUrl: string;
  sourceTitle: string;
  mode: CaptureMode;
}

export interface CaptureError {
  ok: false;
  error: string;
}

export type CaptureResponse = CaptureResult | CaptureError;

export interface UploadScreenshotInput {
  blob: Blob;
  thumbnail: Blob;
  width: number;
  height: number;
  title: string;
  note?: string | null;
  folderId?: string | null;
  tagNames: string[];
  sourceUrl?: string | null;
  sourceTitle?: string | null;
}

export interface ScreenshotFilters {
  search?: string;
  folderId?: string | null;
  tagIds?: string[];
  limit?: number;
  cursor?: string | null;
}
