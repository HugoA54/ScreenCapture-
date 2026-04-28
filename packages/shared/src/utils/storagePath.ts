/**
 * Storage layout: <userId>/<screenshotId>.<ext>
 * Using userId as a path prefix lets RLS scope reads/writes via storage.foldername.
 */
export function buildScreenshotPath(userId: string, screenshotId: string, ext = 'jpg'): string {
  return `${userId}/${screenshotId}.${ext}`;
}

export function buildThumbnailPath(userId: string, screenshotId: string): string {
  return `${userId}/${screenshotId}-thumb.jpg`;
}
