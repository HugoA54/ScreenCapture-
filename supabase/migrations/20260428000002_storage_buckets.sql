-- Storage buckets for ScreenCapture Pro
-- screenshots/  → originals (private, JPEG)
-- thumbnails/   → 480px JPEG (private, signed URLs)

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('screenshots', 'screenshots', false, 26214400, array['image/jpeg', 'image/png', 'image/webp']),
  ('thumbnails',  'thumbnails',  false,  5242880, array['image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
