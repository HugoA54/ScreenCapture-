'use client';

import { useState } from 'react';
import type { Folder, Tag } from '@screencapture/shared';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { TagPill } from '@/components/ui/Tag';
import { cn } from '@/lib/utils';

export interface Filters {
  search: string;
  folderId: string | null;
  tagIds: string[];
}

interface FilterBarProps {
  folders: Folder[];
  tags: Tag[];
  value: Filters;
  onChange: (next: Filters) => void;
  onCreateFolder: () => void;
}

export function FilterBar({ folders, tags, value, onChange, onCreateFolder }: FilterBarProps) {
  const [search, setSearch] = useState(value.search);

  const onSearchChange = (next: string) => {
    setSearch(next);
    onChange({ ...value, search: next });
  };

  const toggleTag = (id: string) => {
    const exists = value.tagIds.includes(id);
    onChange({
      ...value,
      tagIds: exists ? value.tagIds.filter((t) => t !== id) : [...value.tagIds, id],
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-stretch gap-3 sm:flex-row">
        <div className="flex-1">
          <Input
            placeholder="Search by title…"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            iconLeft={<SearchIcon className="h-4 w-4" />}
            aria-label="Search screenshots"
          />
        </div>
        <div className="flex items-stretch gap-2">
          <select
            value={value.folderId ?? ''}
            onChange={(e) => onChange({ ...value, folderId: e.target.value || null })}
            className="h-11 min-w-[160px] rounded-lg border border-ink-700 bg-ink-900/80 px-3 text-sm text-ink-100 hover:border-ink-600 focus:border-accent"
            aria-label="Filter by folder"
          >
            <option value="">All folders</option>
            {folders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
          <Button
            variant="outline"
            size="md"
            onClick={onCreateFolder}
            iconLeft={
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 5v14M5 12h14" strokeLinecap="round" />
              </svg>
            }
            aria-label="Create new folder"
          >
            New folder
          </Button>
        </div>
      </div>

      {tags.length > 0 ? (
        <div className={cn('flex flex-wrap gap-1.5')}>
          {tags.map((t) => (
            <TagPill
              key={t.id}
              label={t.name}
              active={value.tagIds.includes(t.id)}
              onClick={() => toggleTag(t.id)}
            />
          ))}
        </div>
      ) : (
        <p className="text-xs text-ink-400">
          No tags yet — add them when saving captures from the extension popup.
        </p>
      )}
    </div>
  );
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" strokeLinecap="round" />
    </svg>
  );
}
