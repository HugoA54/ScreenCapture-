'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import { uniqStrings } from '@screencapture/shared';
import { cn } from '@/lib/utils';

export interface TagsFieldProps {
  value: string[];
  onChange: (tags: string[]) => void;
  suggestions?: string[];
  placeholder?: string;
  max?: number;
  label?: string;
}

export function TagsField({
  value,
  onChange,
  suggestions = [],
  placeholder = 'Add a tag…',
  max = 12,
  label = 'Tags',
}: TagsFieldProps) {
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const commit = (raw: string) => {
    const next = uniqStrings([...value, raw]).slice(0, max);
    onChange(next);
    setDraft('');
  };

  const remove = (tag: string) => {
    onChange(value.filter((t) => t !== tag));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === 'Enter' || e.key === ',') && draft.trim()) {
      e.preventDefault();
      commit(draft.trim());
    } else if (e.key === 'Backspace' && !draft && value.length) {
      e.preventDefault();
      onChange(value.slice(0, -1));
    }
  };

  const filteredSuggestions = suggestions
    .filter((s) => !value.includes(s) && s.toLowerCase().includes(draft.toLowerCase()))
    .slice(0, 6);

  return (
    <div className="flex flex-col gap-1.5">
      {label && <label className="text-xs font-medium text-ink-200">{label}</label>}
      <div
        className={cn(
          'flex min-h-[44px] flex-wrap items-center gap-1.5 rounded-lg border border-ink-700 bg-ink-900/80 p-2',
          'focus-within:border-accent transition',
        )}
        onClick={() => inputRef.current?.focus()}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-md border border-accent/40 bg-accent/10 px-2 py-0.5 text-xs font-medium text-lime-400"
          >
            {tag}
            <button
              type="button"
              aria-label={`Remove ${tag}`}
              onClick={(e) => {
                e.stopPropagation();
                remove(tag);
              }}
              className="text-lime-400/80 hover:text-lime-300"
            >
              ×
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={value.length === 0 ? placeholder : ''}
          aria-label="Add a tag"
          className="min-w-[120px] flex-1 bg-transparent text-sm text-ink-100 placeholder:text-ink-400 focus:outline-none"
        />
      </div>
      {filteredSuggestions.length > 0 && draft && (
        <div className="flex flex-wrap gap-1">
          {filteredSuggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => commit(s)}
              className="rounded-md border border-ink-700 bg-ink-800 px-2 py-0.5 text-xs text-ink-200 hover:border-accent hover:text-lime-400"
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
