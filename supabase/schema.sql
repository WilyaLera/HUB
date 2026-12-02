-- =====================================================
-- Astarée · la table des tiroirs (une ligne par tiroir et par personne)
-- À coller dans Supabase > SQL Editor > New query, puis « Run ».
-- Chaque personne ne peut lire et écrire QUE ses propres tiroirs.
-- =====================================================

create table if not exists public.tiroirs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cle text not null,
  donnees jsonb not null,
  maj timestamptz not null default now(),
  appareil text,
  primary key (user_id, cle)
);

alter table public.tiroirs enable row level security;

-- Seules les personnes connectées peuvent toucher à la table (et seulement à leurs lignes, voir plus bas)
grant select, insert, update, delete on public.tiroirs to authenticated;
revoke all on public.tiroirs from anon;

drop policy if exists "je lis mes tiroirs" on public.tiroirs;
drop policy if exists "j'ajoute mes tiroirs" on public.tiroirs;
drop policy if exists "je modifie mes tiroirs" on public.tiroirs;
drop policy if exists "je retire mes tiroirs" on public.tiroirs;

create policy "je lis mes tiroirs" on public.tiroirs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "j'ajoute mes tiroirs" on public.tiroirs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "je modifie mes tiroirs" on public.tiroirs
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "je retire mes tiroirs" on public.tiroirs
  for delete to authenticated using ((select auth.uid()) = user_id);
