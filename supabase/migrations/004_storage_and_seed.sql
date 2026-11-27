-- Community Pulse | 004: storage buckets and category seed data

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('need-images', 'need-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('initiative-images', 'initiative-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- need-images: anyone can read; users upload only inside their own folder  <user-id>/<file>
create policy "need images are public" on storage.objects for select
  using (bucket_id = 'need-images');
create policy "users upload own need images" on storage.objects for insert to authenticated
  with check (bucket_id = 'need-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "users delete own need images" on storage.objects for delete to authenticated
  using (bucket_id = 'need-images' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- initiative-images: admins only for writes
create policy "initiative images are public" on storage.objects for select
  using (bucket_id = 'initiative-images');
create policy "admins manage initiative images" on storage.objects for all to authenticated
  using (bucket_id = 'initiative-images' and public.is_admin())
  with check (bucket_id = 'initiative-images' and public.is_admin());

-- categories (no demo needs/users are seeded: those require real auth users)
insert into public.categories (slug, name_ar, name_en, icon, sort_order) values
  ('education',       'التعليم',        'Education',       'GraduationCap', 1),
  ('healthcare',      'الرعاية الصحية', 'Healthcare',      'HeartPulse',    2),
  ('environment',     'البيئة',         'Environment',     'Leaf',          3),
  ('transportation',  'المواصلات',      'Transportation',  'Bus',           4),
  ('public-services', 'الخدمات العامة', 'Public Services', 'Building2',     5),
  ('infrastructure',  'البنية التحتية', 'Infrastructure',  'Construction',  6),
  ('technology',      'التكنولوجيا',    'Technology',      'Cpu',           7),
  ('other',           'أخرى',           'Other',           'Shapes',        8)
on conflict (slug) do nothing;
