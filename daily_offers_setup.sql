-- عروض يومية مؤقتة لمنتجات المتجر
-- شغّل هذا الملف مرة واحدة من Supabase SQL Editor

alter table public.products
  add column if not exists offer_discount_percent numeric(5,2) not null default 0,
  add column if not exists offer_start_at timestamptz,
  add column if not exists offer_end_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'products_offer_discount_percent_range') then
    alter table public.products add constraint products_offer_discount_percent_range
    check (offer_discount_percent >= 0 and offer_discount_percent <= 100);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'products_offer_dates_valid') then
    alter table public.products add constraint products_offer_dates_valid
    check (
      (offer_start_at is null and offer_end_at is null)
      or
      (offer_start_at is not null and offer_end_at is not null and offer_end_at > offer_start_at)
    );
  end if;
end $$;
