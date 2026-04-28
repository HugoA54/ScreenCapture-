import { useEffect, useState, type FormEvent } from 'react';
import type { CaptureResult } from '@screencapture/shared';
import { Button } from '../components/Button';
import { Input, Textarea } from '../components/Input';
import { TagsField } from '../components/TagsField';
import { useUploadScreenshot } from '../../hooks/useUploadScreenshot';
import { useFoldersAndTags } from '../../hooks/useFoldersAndTags';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../components/Toast';
import { formatBytes } from '@screencapture/shared';

interface TagRouteProps {
  capture: CaptureResult;
  onDiscard: () => void;
  onSaved: () => void;
}

function deriveTitle(capture: CaptureResult): string {
  if (capture.sourceTitle) return capture.sourceTitle.slice(0, 100);
  try {
    return new URL(capture.sourceUrl).hostname;
  } catch {
    return 'Untitled';
  }
}

export function TagRoute({ capture, onDiscard, onSaved }: TagRouteProps) {
  const { user } = useAuth();
  const { folders, tags } = useFoldersAndTags(user?.id ?? null);
  const { upload, status, error, progress } = useUploadScreenshot();
  const toast = useToast();

  const [title, setTitle] = useState(deriveTitle(capture));
  const [note, setNote] = useState('');
  const [folderId, setFolderId] = useState<string | ''>('');
  const [tagNames, setTagNames] = useState<string[]>([]);

  useEffect(() => {
    setTitle(deriveTitle(capture));
  }, [capture]);

  const submitting = status === 'compressing' || status === 'uploading' || status === 'persisting';

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const result = await upload({
      capture,
      title,
      note,
      folderId: folderId || null,
      tagNames,
    });
    if (result) {
      toast.success('Saved to your library');
      onSaved();
    } else if (error) {
      toast.error(error);
    }
  };

  const dimensions = `${capture.width} × ${capture.height}`;

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between border-b border-ink-800/80 px-4 py-2.5">
        <button
          type="button"
          onClick={onDiscard}
          aria-label="Discard capture"
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-ink-300 hover:bg-ink-800 hover:text-ink-100"
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Back
        </button>
        <span className="text-[10px] uppercase tracking-wider text-ink-400">Tag &amp; save</span>
        <span className="w-12" aria-hidden="true" />
      </header>

      <div className="border-b border-ink-800/80 bg-ink-950">
        <div className="relative mx-4 my-3 overflow-hidden rounded-lg border border-ink-700/80 bg-ink-900">
          <img
            src={capture.dataUrl}
            alt="Captured screenshot preview"
            className="block max-h-[180px] w-full object-cover"
            loading="eager"
            decoding="async"
          />
          <div className="flex items-center justify-between border-t border-ink-800/80 bg-ink-950/60 px-2.5 py-1.5 text-[10px] text-ink-300">
            <span>{dimensions}</span>
            <span className="capitalize">{capture.mode}</span>
          </div>
        </div>
      </div>

      <form onSubmit={onSubmit} className="flex flex-1 flex-col gap-3 px-4 py-3">
        <Input
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Pricing page hero"
          maxLength={200}
          required
        />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="folder" className="text-xs font-medium text-ink-200">
            Folder
          </label>
          <select
            id="folder"
            value={folderId}
            onChange={(e) => setFolderId(e.target.value)}
            className="h-10 w-full rounded-lg border border-ink-700 bg-ink-900/80 px-3 text-sm text-ink-100 hover:border-ink-600 focus:border-accent"
          >
            <option value="">— No folder —</option>
            {folders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>

        <TagsField
          value={tagNames}
          onChange={setTagNames}
          suggestions={tags.map((t) => t.name)}
          placeholder="design, inspiration…"
        />

        <Textarea
          label="Note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional: add context, links, or thoughts."
          rows={3}
        />

        {capture.sourceUrl && (
          <p className="truncate text-[11px] text-ink-400" title={capture.sourceUrl}>
            from <span className="text-ink-200">{capture.sourceUrl}</span>
          </p>
        )}

        {submitting && (
          <div className="rounded-md border border-ink-700/80 bg-ink-900 p-2.5">
            <div className="flex items-center justify-between text-[11px] text-ink-300">
              <span>
                {status === 'compressing' && 'Compressing…'}
                {status === 'uploading' && 'Uploading…'}
                {status === 'persisting' && 'Saving metadata…'}
              </span>
              <span>{Math.round(progress * 100)}%</span>
            </div>
            <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-ink-800">
              <div
                className="h-full bg-lime-500 transition-all"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
          </div>
        )}

        {error && (
          <div role="alert" className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        )}

        <div className="mt-auto flex items-center gap-2 pt-2">
          <Button type="button" variant="secondary" fullWidth onClick={onDiscard} disabled={submitting}>
            Discard
          </Button>
          <Button type="submit" loading={submitting} fullWidth>
            Save
          </Button>
        </div>
      </form>
    </div>
  );
}
