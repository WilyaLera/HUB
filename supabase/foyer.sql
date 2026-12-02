-- =====================================================
-- Astarée · le foyer partagé (étape 2)
-- À coller dans Supabase > SQL Editor > New query, puis « Run ».
-- (L'avertissement « destructive operations » vient des lignes « drop … if exists » :
--  elles permettent de relancer le script sans erreur. Aucune donnée n'est supprimée.)
--
-- Un foyer : un nom, un code d'invitation, la liste de ce qui est partagé.
-- Seuls les membres d'un foyer voient ses tiroirs partagés.
-- Les tiroirs personnels (journal, santé, livres…) restent dans « tiroirs ».
-- =====================================================

create table if not exists public.foyers (
  id uuid primary key default gen_random_uuid(),
  nom text not null default 'Notre foyer',
  code text not null unique,
  partages text[] not null default array['courses', 'repas', 'placard', 'maison', 'budget'],
  cree_par uuid references auth.users (id) on delete set null,
  cree_le timestamptz not null default now()
);

create table if not exists public.membres_foyer (
  foyer_id uuid not null references public.foyers (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  prenom text,
  arrive_le timestamptz not null default now(),
  primary key (foyer_id, user_id)
);

create table if not exists public.tiroirs_foyer (
  foyer_id uuid not null references public.foyers (id) on delete cascade,
  cle text not null,
  donnees jsonb not null,
  maj timestamptz not null default now(),
  par uuid references auth.users (id) on delete set null,
  appareil text,
  primary key (foyer_id, cle)
);

alter table public.foyers enable row level security;
alter table public.membres_foyer enable row level security;
alter table public.tiroirs_foyer enable row level security;

grant select, update on public.foyers to authenticated;
grant select on public.membres_foyer to authenticated;
grant select, insert, update, delete on public.tiroirs_foyer to authenticated;
revoke all on public.foyers, public.membres_foyer, public.tiroirs_foyer from anon;

-- Suis-je membre de ce foyer ? (sans tourner en rond dans les règles)
create or replace function public.est_membre(f uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.membres_foyer where foyer_id = f and user_id = auth.uid());
$$;

drop policy if exists "je vois mon foyer" on public.foyers;
drop policy if exists "je règle mon foyer" on public.foyers;
drop policy if exists "je vois les membres" on public.membres_foyer;
drop policy if exists "je lis les tiroirs du foyer" on public.tiroirs_foyer;
drop policy if exists "j'ajoute aux tiroirs du foyer" on public.tiroirs_foyer;
drop policy if exists "je modifie les tiroirs du foyer" on public.tiroirs_foyer;
drop policy if exists "je retire des tiroirs du foyer" on public.tiroirs_foyer;

create policy "je vois mon foyer" on public.foyers
  for select to authenticated using (public.est_membre(id));
create policy "je règle mon foyer" on public.foyers
  for update to authenticated using (public.est_membre(id)) with check (public.est_membre(id));
create policy "je vois les membres" on public.membres_foyer
  for select to authenticated using (public.est_membre(foyer_id));
create policy "je lis les tiroirs du foyer" on public.tiroirs_foyer
  for select to authenticated using (public.est_membre(foyer_id));
create policy "j'ajoute aux tiroirs du foyer" on public.tiroirs_foyer
  for insert to authenticated with check (public.est_membre(foyer_id));
create policy "je modifie les tiroirs du foyer" on public.tiroirs_foyer
  for update to authenticated using (public.est_membre(foyer_id)) with check (public.est_membre(foyer_id));
create policy "je retire des tiroirs du foyer" on public.tiroirs_foyer
  for delete to authenticated using (public.est_membre(foyer_id));

-- Créer un foyer (je deviens son premier membre) : renvoie son id et son code
create or replace function public.creer_foyer(nom_foyer text, mon_prenom text, modules text[])
returns table (id uuid, code text) language plpgsql security definer set search_path = public as $$
declare
  nouveau uuid;
  le_code text;
begin
  if auth.uid() is null then raise exception 'pas connecté'; end if;
  loop
    le_code := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    exit when not exists (select 1 from public.foyers f where f.code = le_code);
  end loop;
  insert into public.foyers (nom, code, partages, cree_par)
    values (coalesce(nullif(nom_foyer, ''), 'Notre foyer'), le_code, coalesce(modules, array['courses', 'repas', 'placard', 'maison', 'budget']), auth.uid())
    returning foyers.id into nouveau;
  insert into public.membres_foyer (foyer_id, user_id, prenom) values (nouveau, auth.uid(), mon_prenom);
  return query select nouveau, le_code;
end;
$$;

-- Rejoindre un foyer avec son code
create or replace function public.rejoindre_foyer(le_code text, mon_prenom text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  trouve uuid;
begin
  if auth.uid() is null then raise exception 'pas connecté'; end if;
  select f.id into trouve from public.foyers f where f.code = upper(trim(le_code));
  if trouve is null then raise exception 'code inconnu'; end if;
  insert into public.membres_foyer (foyer_id, user_id, prenom) values (trouve, auth.uid(), mon_prenom)
    on conflict (foyer_id, user_id) do update set prenom = excluded.prenom;
  return trouve;
end;
$$;

-- Quitter un foyer (le dernier qui part l'efface)
create or replace function public.quitter_foyer(f uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from public.membres_foyer where foyer_id = f and user_id = auth.uid();
  if not exists (select 1 from public.membres_foyer where foyer_id = f) then
    delete from public.foyers where id = f;
  end if;
end;
$$;

revoke all on function public.creer_foyer(text, text, text[]) from public, anon;
revoke all on function public.rejoindre_foyer(text, text) from public, anon;
revoke all on function public.quitter_foyer(uuid) from public, anon;
grant execute on function public.creer_foyer(text, text, text[]) to authenticated;
grant execute on function public.rejoindre_foyer(text, text) to authenticated;
grant execute on function public.quitter_foyer(uuid) to authenticated;
grant execute on function public.est_membre(uuid) to authenticated;

-- Le temps réel : chaque appareil est prévenu dès qu'un tiroir change
do $$
begin
  begin
    alter publication supabase_realtime add table public.tiroirs_foyer;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.tiroirs;
  exception when duplicate_object then null;
  end;
end $$;
