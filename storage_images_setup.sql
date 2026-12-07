-- شغّل هذا النص مرة واحدة في Supabase > SQL Editor
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif'];

drop policy if exists "Public can view product images" on storage.objects;
create policy "Public can view product images" on storage.objects for select to public using (bucket_id = 'product-images');

drop policy if exists "Admin can upload product images" on storage.objects;
create policy "Admin can upload product images" on storage.objects for insert to authenticated
with check (bucket_id = 'product-images' and (select auth.jwt()->>'email') = 'esambataineh2002@gmail.com');

drop policy if exists "Admin can update product images" on storage.objects;
create policy "Admin can update product images" on storage.objects for update to authenticated
using (bucket_id = 'product-images' and (select auth.jwt()->>'email') = 'esambataineh2002@gmail.com')
with check (bucket_id = 'product-images' and (select auth.jwt()->>'email') = 'esambataineh2002@gmail.com');

drop policy if exists "Admin can delete product images" on storage.objects;
create policy "Admin can delete product images" on storage.objects for delete to authenticated
using (bucket_id = 'product-images' and (select auth.jwt()->>'email') = 'esambataineh2002@gmail.com');
