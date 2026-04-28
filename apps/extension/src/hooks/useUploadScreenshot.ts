import { useState } from 'react';
import {
  STORAGE_BUCKETS,
  PLAN_LIMITS,
  buildScreenshotPath,
  buildThumbnailPath,
  compressToJpeg,
  dataUrlToBlob,
  makeThumbnail,
  uniqStrings,
  type CaptureResult,
} from '@screencapture/shared';
import { getSupabase } from '../lib/supabase';
import { createLogger } from '../lib/logger';

const log = createLogger('upload');

export interface UploadInput {
  capture: CaptureResult;
  title: string;
  note?: string;
  folderId?: string | null;
  tagNames: string[];
}

export type UploadStatus = 'idle' | 'compressing' | 'uploading' | 'persisting' | 'done' | 'error';

interface UploadState {
  status: UploadStatus;
  progress: number; // 0..1
  error: string | null;
  screenshotId: string | null;
}

export function useUploadScreenshot() {
  const [state, setState] = useState<UploadState>({
    status: 'idle',
    progress: 0,
    error: null,
    screenshotId: null,
  });

  const upload = async (input: UploadInput): Promise<{ id: string } | null> => {
    const supabase = getSupabase();
    setState({ status: 'compressing', progress: 0.1, error: null, screenshotId: null });

    try {
      // 1) check user + plan quota
      const { data: userData, error: userErr } = await supabase.auth.getUser();
      if (userErr || !userData.user) throw new Error('Not authenticated');
      const userId = userData.user.id;

      const { data: profile, error: profileErr } = await supabase
        .from('profiles')
        .select('plan, capture_count')
        .eq('id', userId)
        .single();
      if (profileErr) throw profileErr;

      const plan = (profile?.plan ?? 'free') as keyof typeof PLAN_LIMITS;
      const limit = PLAN_LIMITS[plan].maxCaptures;
      if ((profile?.capture_count ?? 0) >= limit) {
        throw new Error(`You've reached your ${plan} plan limit of ${limit} captures.`);
      }

      // 2) compress to JPEG 85%
      const sourceBlob = dataUrlToBlob(input.capture.dataUrl);
      const { blob: jpegBlob, width, height } = await compressToJpeg(sourceBlob);
      const { blob: thumbBlob } = await makeThumbnail(jpegBlob);

      setState({ status: 'uploading', progress: 0.35, error: null, screenshotId: null });

      // 3) upload original + thumbnail
      const screenshotId = crypto.randomUUID();
      const originalPath = buildScreenshotPath(userId, screenshotId, 'jpg');
      const thumbnailPath = buildThumbnailPath(userId, screenshotId);

      const { error: upErr } = await supabase.storage
        .from(STORAGE_BUCKETS.screenshots)
        .upload(originalPath, jpegBlob, {
          contentType: 'image/jpeg',
          upsert: false,
          cacheControl: '3600',
        });
      if (upErr) throw upErr;

      setState({ status: 'uploading', progress: 0.6, error: null, screenshotId: null });

      const { error: thumbErr } = await supabase.storage
        .from(STORAGE_BUCKETS.thumbnails)
        .upload(thumbnailPath, thumbBlob, {
          contentType: 'image/jpeg',
          upsert: false,
          cacheControl: '86400',
        });
      if (thumbErr) throw thumbErr;

      setState({ status: 'persisting', progress: 0.8, error: null, screenshotId: null });

      // 4) insert screenshot row
      const { data: shot, error: insErr } = await supabase
        .from('screenshots')
        .insert({
          id: screenshotId,
          user_id: userId,
          folder_id: input.folderId ?? null,
          title: input.title.trim() || 'Untitled',
          note: input.note?.trim() || null,
          storage_path: originalPath,
          thumbnail_path: thumbnailPath,
          source_url: input.capture.sourceUrl || null,
          source_title: input.capture.sourceTitle || null,
          width,
          height,
          size_bytes: jpegBlob.size,
          mime_type: 'image/jpeg',
        })
        .select('id')
        .single();
      if (insErr) throw insErr;

      // 5) upsert tags + join rows
      const tagNames = uniqStrings(input.tagNames).slice(0, 12);
      if (tagNames.length) {
        const { data: tagsRows, error: tagErr } = await supabase
          .from('tags')
          .upsert(
            tagNames.map((name) => ({ user_id: userId, name })),
            { onConflict: 'user_id,name', ignoreDuplicates: false },
          )
          .select('id, name');
        if (tagErr) {
          log.error('tag upsert failed', tagErr);
          throw tagErr;
        }

        if (tagsRows?.length) {
          const links = tagsRows.map((t) => ({ screenshot_id: shot.id, tag_id: t.id }));
          const { error: joinErr } = await supabase
            .from('screenshot_tags')
            .upsert(links, { onConflict: 'screenshot_id,tag_id', ignoreDuplicates: true });
          if (joinErr) {
            log.error('screenshot_tags insert failed', joinErr);
            throw joinErr;
          }
        }
      }

      // 6) bump capture counter (best-effort)
      await supabase.rpc('increment_capture_count', { p_user_id: userId });

      setState({ status: 'done', progress: 1, error: null, screenshotId: shot.id });
      return { id: shot.id };
    } catch (err) {
      const message = (err as Error).message ?? 'Upload failed';
      log.error('upload', err);
      setState({ status: 'error', progress: 0, error: message, screenshotId: null });
      return null;
    }
  };

  const reset = () => setState({ status: 'idle', progress: 0, error: null, screenshotId: null });

  return { ...state, upload, reset };
}
