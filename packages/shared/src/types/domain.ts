export type Plan = 'free' | 'pro';

export interface Profile {
  id: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  plan: Plan;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  currentPeriodEnd: string | null;
  captureCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Folder {
  id: string;
  userId: string;
  name: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface Tag {
  id: string;
  userId: string;
  name: string;
  createdAt: string;
}

export interface Screenshot {
  id: string;
  userId: string;
  folderId: string | null;
  title: string;
  note: string | null;
  storagePath: string;
  thumbnailPath: string | null;
  sourceUrl: string | null;
  sourceTitle: string | null;
  width: number | null;
  height: number | null;
  sizeBytes: number | null;
  mimeType: string;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ScreenshotWithRelations extends Screenshot {
  folder: Pick<Folder, 'id' | 'name' | 'color'> | null;
  tags: Pick<Tag, 'id' | 'name'>[];
  thumbnailUrl?: string | null;
  imageUrl?: string | null;
}

export interface ShareLink {
  id: string;
  screenshotId: string;
  userId: string;
  token: string;
  expiresAt: string | null;
  createdAt: string;
}
