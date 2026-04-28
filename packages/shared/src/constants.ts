export const PLAN_LIMITS = {
  free: { maxCaptures: 50, maxFolders: 3 },
  pro: { maxCaptures: Number.POSITIVE_INFINITY, maxFolders: Number.POSITIVE_INFINITY },
} as const;

export const STORAGE_BUCKETS = {
  screenshots: 'screenshots',
  thumbnails: 'thumbnails',
} as const;

export const IMAGE_DEFAULTS = {
  jpegQuality: 0.85,
  thumbnailMaxWidth: 480,
  maxOriginalBytes: 25 * 1024 * 1024,
} as const;

export const CAPTURE_MODES = ['visible', 'full', 'selection'] as const;
export type CaptureMode = (typeof CAPTURE_MODES)[number];

export const EXT_MESSAGES = {
  CAPTURE_REQUEST: 'CAPTURE_REQUEST',
  CAPTURE_RESULT: 'CAPTURE_RESULT',
  SELECTION_START: 'SELECTION_START',
  SELECTION_DONE: 'SELECTION_DONE',
  SELECTION_CANCEL: 'SELECTION_CANCEL',
} as const;
