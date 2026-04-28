'use client';

import { useState, type FormEvent } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { getBrowserSupabase } from '@/lib/supabase/browser';

const PRESET_COLORS = ['#A3E635', '#60A5FA', '#F472B6', '#FB923C', '#A78BFA', '#34D399'];

interface NewFolderDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export function NewFolderDialog({ open, onClose, onCreated }: NewFolderDialogProps) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [color, setColor] = useState(PRESET_COLORS[0]!);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setName('');
    setColor(PRESET_COLORS[0]!);
    setError(null);
    setSubmitting(false);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Name is required');
      return;
    }

    setSubmitting(true);
    setError(null);
    const supabase = getBrowserSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError('Not authenticated');
      setSubmitting(false);
      return;
    }

    const { error: insertErr } = await supabase
      .from('folders')
      .insert({ user_id: user.id, name: trimmed, color });

    if (insertErr) {
      setError(insertErr.message);
      setSubmitting(false);
      return;
    }

    toast.success('Folder created');
    reset();
    onCreated();
    onClose();
  };

  return (
    <Modal open={open} onClose={() => { reset(); onClose(); }} ariaLabel="New folder">
      <form onSubmit={onSubmit} className="flex w-full max-w-md flex-col gap-5 p-6">
        <header className="flex flex-col gap-1">
          <h2 className="text-base font-semibold text-ink-100">New folder</h2>
          <p className="text-xs text-ink-300">Group related screenshots together.</p>
        </header>

        <Input
          label="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Inspiration, Bugs, Onboarding"
          maxLength={80}
          autoFocus
          required
          error={error}
        />

        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-ink-200">Color</span>
          <div className="flex flex-wrap gap-2">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                aria-label={`Pick color ${c}`}
                aria-pressed={color === c}
                className={`h-8 w-8 rounded-full border-2 transition ${
                  color === c ? 'border-ink-100 scale-110' : 'border-transparent hover:scale-105'
                }`}
                style={{ background: c }}
              />
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              reset();
              onClose();
            }}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Create folder
          </Button>
        </div>
      </form>
    </Modal>
  );
}
