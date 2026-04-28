-- Make share_links.token URL-safe (base64url-style, no '/' '+' '=').
-- Some browsers / CDNs normalize %2F back to '/' which breaks the dynamic route
-- /share/[token]. Hex is alphanumeric only and round-trips through any URL.

alter table public.share_links
  alter column token set default encode(extensions.gen_random_bytes(18), 'hex');

-- Regenerate any existing tokens that contain unsafe characters.
update public.share_links
   set token = encode(extensions.gen_random_bytes(18), 'hex')
 where token ~ '[+/=]';
