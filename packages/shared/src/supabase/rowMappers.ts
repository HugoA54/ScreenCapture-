import type { Folder, Profile, Screenshot, ScreenshotWithRelations, Tag } from '../types/domain';

interface ProfileRow {
  id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  plan: 'free' | 'pro';
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  current_period_end: string | null;
  capture_count: number;
  created_at: string;
  updated_at: string;
}

interface FolderRow {
  id: string;
  user_id: string;
  name: string;
  color: string;
  created_at: string;
  updated_at: string;
}

interface TagRow {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
}

interface ScreenshotRow {
  id: string;
  user_id: string;
  folder_id: string | null;
  title: string;
  note: string | null;
  storage_path: string;
  thumbnail_path: string | null;
  source_url: string | null;
  source_title: string | null;
  width: number | null;
  height: number | null;
  size_bytes: number | null;
  mime_type: string;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

interface ScreenshotJoinedRow extends ScreenshotRow {
  folder: { id: string; name: string; color: string } | null;
  screenshot_tags: { tag: { id: string; name: string } | null }[] | null;
}

export const mapProfile = (r: ProfileRow): Profile => ({
  id: r.id,
  email: r.email,
  displayName: r.display_name,
  avatarUrl: r.avatar_url,
  plan: r.plan,
  stripeCustomerId: r.stripe_customer_id,
  stripeSubscriptionId: r.stripe_subscription_id,
  currentPeriodEnd: r.current_period_end,
  captureCount: r.capture_count,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export const mapFolder = (r: FolderRow): Folder => ({
  id: r.id,
  userId: r.user_id,
  name: r.name,
  color: r.color,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export const mapTag = (r: TagRow): Tag => ({
  id: r.id,
  userId: r.user_id,
  name: r.name,
  createdAt: r.created_at,
});

export const mapScreenshot = (r: ScreenshotRow): Screenshot => ({
  id: r.id,
  userId: r.user_id,
  folderId: r.folder_id,
  title: r.title,
  note: r.note,
  storagePath: r.storage_path,
  thumbnailPath: r.thumbnail_path,
  sourceUrl: r.source_url,
  sourceTitle: r.source_title,
  width: r.width,
  height: r.height,
  sizeBytes: r.size_bytes,
  mimeType: r.mime_type,
  isPublic: r.is_public,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export const mapScreenshotWithRelations = (r: ScreenshotJoinedRow): ScreenshotWithRelations => ({
  ...mapScreenshot(r),
  folder: r.folder,
  tags: (r.screenshot_tags ?? [])
    .map((st) => st.tag)
    .filter((t): t is { id: string; name: string } => t !== null),
});

export const SCREENSHOT_SELECT_WITH_RELATIONS = `
  *,
  folder:folders(id, name, color),
  screenshot_tags:screenshot_tags(tag:tags(id, name))
`;
