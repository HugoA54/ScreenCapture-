'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  STORAGE_BUCKETS,
  formatBytes,
  formatRelativeTime,
  type Folder,
  type ScreenshotWithRelations,
} from '@screencapture/shared';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { TagPill } from '@/components/ui/Tag';
import { useToast } from '@/components/ui/Toast';
import { getBrowserSupabase } from '@/lib/supabase/browser';

interface ScreenshotModalProps {
  screenshot: ScreenshotWithRelations;
  folders: Folder[];
  onClose: () => void;
  onUpdated: (patch: Partial<ScreenshotWithRelations>) => void;
  onDeleted: () => void;
}

export function ScreenshotModal({
  screenshot,
  folders,
  onClose,
  onUpdated,
  onDeleted,
}: ScreenshotModalProps) {
  const toast = useToast();
  const [title, setTitle] = useState(screenshot.title);
  const [note, setNote] = useState(screenshot.note ?? '');
  const [folderId, setFolderId] = useState<string>(screenshot.folderId ?? '');
  const [savingMeta, setSavingMeta] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);

  const aspect =
    screenshot.width && screenshot.height ? screenshot.width / screenshot.height : 16 / 9;

  const onSave = async () => {
    if (savingMeta) return;
    setSavingMeta(true);
    try {
      const supabase = getBrowserSupabase();
      const patch = {
        title: title.trim() || 'Untitled',
        note: note.trim() || null,
        folder_id: folderId || null,
      };
      const { error } = await supabase.from('screenshots').update(patch).eq('id', screenshot.id);
      if (error) throw error;
      onUpdated({
        title: patch.title,
        note: patch.note,
        folderId: patch.folder_id,
        folder: folders.find((f) => f.id === patch.folder_id) ?? null,
      });
      toast.success('Saved');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSavingMeta(false);
    }
  };

  const onDelete = async () => {
    if (deleting) return;
    if (!window.confirm('Delete this screenshot? This cannot be undone.')) return;
    setDeleting(true);
    try {
      const supabase = getBrowserSupabase();
      // Best-effort storage cleanup; row deletion cascades tags via FK.
      await Promise.allSettled([
        supabase.storage.from(STORAGE_BUCKETS.screenshots).remove([screenshot.storagePath]),
        screenshot.thumbnailPath
          ? supabase.storage.from(STORAGE_BUCKETS.thumbnails).remove([screenshot.thumbnailPath])
          : Promise.resolve(),
      ]);
      const { error } = await supabase.from('screenshots').delete().eq('id', screenshot.id);
      if (error) throw error;
      toast.success('Deleted');
      onDeleted();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setDeleting(false);
    }
  };

  const onCopyShare = async () => {
    if (shareLoading) return;
    setShareLoading(true);
    try {
      const supabase = getBrowserSupabase();
      const { data: existing } = await supabase
        .from('share_links')
        .select('token')
        .eq('screenshot_id', screenshot.id)
        .limit(1)
        .maybeSingle();
      let token = existing?.token;
      if (!token) {
        const { data: ins, error } = await supabase
          .from('share_links')
          .insert({ screenshot_id: screenshot.id, user_id: screenshot.userId })
          .select('token')
          .single();
        if (error) throw error;
        token = ins.token;
      }
      const base = window.location.origin;
      const url = `${base}/share/${encodeURIComponent(token)}`;
      await navigator.clipboard.writeText(url);
      toast.success('Share link copied');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setShareLoading(false);
    }
  };

  const onDownload = async () => {
    if (!screenshot.imageUrl) return;
    const a = document.createElement('a');
    a.href = screenshot.imageUrl;
    a.download = `${screenshot.title.replace(/[^a-z0-9-_]+/gi, '_')}.jpg`;
    a.click();
  };

  return (
    <Modal open onClose={onClose} ariaLabel={screenshot.title}>
      <div className="flex max-h-[88vh] flex-col md:flex-row">
        <div className="relative flex flex-1 items-center justify-center bg-ink-950 p-4 md:p-6">
          <div className="relative w-full" style={{ aspectRatio: `${aspect}` }}>
            {screenshot.imageUrl ? (
              <Image
                src={screenshot.imageUrl}
                alt={screenshot.title}
                fill
                sizes="(min-width: 1280px) 60vw, 100vw"
                className="rounded-lg object-contain"
                priority
              />
            ) : (
              <div className="grid h-full place-items-center text-ink-400">No preview</div>
            )}
          </div>
        </div>

        <aside className="flex w-full shrink-0 flex-col gap-4 border-t border-ink-800 bg-ink-900 p-5 md:w-[360px] md:border-l md:border-t-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-ink-400">Screenshot</p>
              <p className="mt-0.5 text-xs text-ink-300">
                {formatRelativeTime(screenshot.createdAt)}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-md p-1 text-ink-300 hover:bg-ink-800 hover:text-ink-100"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />

          <div className="flex flex-col gap-1.5">
            <label htmlFor="folder-select" className="text-xs font-medium text-ink-200">
              Folder
            </label>
            <select
              id="folder-select"
              value={folderId}
              onChange={(e) => setFolderId(e.target.value)}
              className="h-11 w-full rounded-lg border border-ink-700 bg-ink-900/80 px-3 text-sm text-ink-100 hover:border-ink-600 focus:border-accent"
            >
              <option value="">— No folder —</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          {screenshot.tags.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-200">Tags</span>
              <div className="flex flex-wrap gap-1.5">
                {screenshot.tags.map((t) => (
                  <TagPill key={t.id} label={t.name} active />
                ))}
              </div>
            </div>
          )}

          <Textarea
            label="Note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={4}
            placeholder="Add a note…"
          />

          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 rounded-lg border border-ink-800 bg-ink-950 p-3 text-[11px]">
            <Stat label="Dimensions" value={`${screenshot.width ?? '—'} × ${screenshot.height ?? '—'}`} />
            <Stat label="Size" value={screenshot.sizeBytes ? formatBytes(screenshot.sizeBytes) : '—'} />
            <Stat label="Type" value={screenshot.mimeType} />
            <Stat label="Source" value={screenshot.sourceTitle ?? '—'} title={screenshot.sourceUrl ?? undefined} />
          </dl>

          <div className="mt-auto flex flex-wrap gap-2 pt-2">
            <Button onClick={onSave} loading={savingMeta} fullWidth size="md">
              Save
            </Button>
            <Button variant="outline" size="md" onClick={onCopyShare} loading={shareLoading}>
              Share link
            </Button>
            <Button variant="ghost" size="md" onClick={onDownload}>
              Download
            </Button>
            <Button variant="danger" size="md" onClick={onDelete} loading={deleting}>
              Delete
            </Button>
          </div>
        </aside>
      </div>
    </Modal>
  );
}

function Stat({ label, value, title }: { label: string; value: string; title?: string }) {
  return (
    <>
      <dt className="text-ink-400">{label}</dt>
      <dd className="truncate text-ink-200" title={title}>
        {value}
      </dd>
    </>
  );
}
