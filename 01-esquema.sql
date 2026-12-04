-- AngoExpo: esquema da base de dados, regras de segurança (RLS) e armazenamento de fotos.
-- Cole tudo no Supabase > SQL Editor > New query e carregue em Run.
-- Pode ser executado mais de uma vez sem estragar nada.

-- 1. TABELAS ---------------------------------------------------------------

create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text,
  role       text not null default 'business' check (role in ('admin', 'business')),
  created_at timestamptz not null default now()
);

create table if not exists public.businesses (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null references public.profiles(id) on delete cascade,
  name           text not null check (char_length(name) between 2 and 120),
  category       text not null check (category in ('hoteis','pousadas','hospedarias','guesthouses','restaurantes')),
  province       text not null,
  address        text,
  description_pt text,
  description_en text,
  price_kz       integer check (price_kz is null or price_kz >= 0),
  phone          text,
  whatsapp       text,
  email          text,
  lat            double precision check (lat is null or lat between -90 and 90),
  lng            double precision check (lng is null or lng between -180 and 180),
  status         text not null default 'pending' check (status in ('pending','approved','rejected')),
  active         boolean not null default false,  -- o administrador activa depois de receber o pagamento
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists businesses_public_idx on public.businesses (status, active, province);
create index if not exists businesses_owner_idx  on public.businesses (owner_id);

create table if not exists public.business_photos (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  path        text not null,
  position    integer not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists business_photos_idx on public.business_photos (business_id, position);

create table if not exists public.reservations (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  kind        text not null default 'stay' check (kind in ('stay','table')),
  guest_name  text not null,
  guest_phone text not null,
  guest_email text,
  date_from   date not null,
  date_to     date,
  time_at     text,
  people      integer check (people is null or people between 1 and 50),
  notes       text,
  status      text not null default 'new' check (status in ('new','confirmed','declined')),
  created_at  timestamptz not null default now()
);
create index if not exists reservations_business_idx on public.reservations (business_id, created_at desc);

create table if not exists public.stories (
  id         uuid primary key default gen_random_uuid(),
  author     text not null,
  province   text,
  title      text not null,
  body       text not null,
  status     text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.places (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  province       text not null,
  description_pt text,
  description_en text,
  lat            double precision check (lat is null or lat between -90 and 90),
  lng            double precision check (lng is null or lng between -180 and 180),
  photo_path     text,
  published      boolean not null default true,
  created_at     timestamptz not null default now()
);

-- 2. FUNÇÕES E GATILHOS -----------------------------------------------------

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Cria o perfil quando alguém se regista. Todos entram como 'business'.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email) on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Uma empresa não pode mudar o estado, a activação nem o dono do seu anúncio.
create or replace function public.protect_business_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    new.owner_id := old.owner_id;
    new.status   := old.status;
    new.active   := old.active;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists businesses_protect on public.businesses;
create trigger businesses_protect before update on public.businesses
  for each row execute function public.protect_business_fields();

-- No máximo 5 fotos por empresa.
create or replace function public.limit_photos()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.business_photos where business_id = new.business_id) >= 5 then
    raise exception 'Limite de 5 fotos por empresa';
  end if;
  return new;
end $$;
drop trigger if exists photos_limit on public.business_photos;
create trigger photos_limit before insert on public.business_photos
  for each row execute function public.limit_photos();

-- 3. REGRAS DE SEGURANÇA (RLS) ----------------------------------------------

alter table public.profiles        enable row level security;
alter table public.businesses      enable row level security;
alter table public.business_photos enable row level security;
alter table public.reservations    enable row level security;
alter table public.stories         enable row level security;
alter table public.places          enable row level security;

-- profiles: cada um vê o seu; o administrador vê todos. Ninguém altera o papel pelo site.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());

-- businesses
drop policy if exists biz_select_public on public.businesses;
create policy biz_select_public on public.businesses for select to anon, authenticated
  using (status = 'approved' and active);
drop policy if exists biz_select_own on public.businesses;
create policy biz_select_own on public.businesses for select to authenticated
  using (owner_id = auth.uid() or public.is_admin());
drop policy if exists biz_insert on public.businesses;
create policy biz_insert on public.businesses for insert to authenticated
  with check (public.is_admin() or (owner_id = auth.uid() and status = 'pending' and active = false));
drop policy if exists biz_update on public.businesses;
create policy biz_update on public.businesses for update to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());
drop policy if exists biz_delete on public.businesses;
create policy biz_delete on public.businesses for delete to authenticated
  using (owner_id = auth.uid() or public.is_admin());

-- business_photos: vê quem vê o anúncio; altera o dono ou o administrador.
drop policy if exists photos_select on public.business_photos;
create policy photos_select on public.business_photos for select to anon, authenticated
  using (exists (select 1 from public.businesses b where b.id = business_id));
drop policy if exists photos_insert on public.business_photos;
create policy photos_insert on public.business_photos for insert to authenticated
  with check (public.is_admin() or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));
drop policy if exists photos_update on public.business_photos;
create policy photos_update on public.business_photos for update to authenticated
  using (public.is_admin() or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));
drop policy if exists photos_delete on public.business_photos;
create policy photos_delete on public.business_photos for delete to authenticated
  using (public.is_admin() or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));

-- reservations: qualquer visitante cria um pedido para um anúncio público; só o dono e o administrador os vêem.
drop policy if exists res_insert on public.reservations;
create policy res_insert on public.reservations for insert to anon, authenticated
  with check (
    status = 'new'
    and char_length(guest_name) between 2 and 100
    and char_length(guest_phone) between 6 and 30
    and (notes is null or char_length(notes) <= 500)
    and exists (select 1 from public.businesses b where b.id = business_id and b.status = 'approved' and b.active)
  );
drop policy if exists res_select on public.reservations;
create policy res_select on public.reservations for select to authenticated
  using (public.is_admin() or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));
drop policy if exists res_update on public.reservations;
create policy res_update on public.reservations for update to authenticated
  using (public.is_admin() or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));
drop policy if exists res_delete on public.reservations;
create policy res_delete on public.reservations for delete to authenticated
  using (public.is_admin());

-- stories: qualquer visitante envia (fica pendente); só as aprovadas são públicas.
drop policy if exists stories_insert on public.stories;
create policy stories_insert on public.stories for insert to anon, authenticated
  with check (
    status = 'pending'
    and char_length(author) between 2 and 80
    and char_length(title) between 3 and 120
    and char_length(body) between 20 and 3000
  );
drop policy if exists stories_select_public on public.stories;
create policy stories_select_public on public.stories for select to anon, authenticated
  using (status = 'approved');
drop policy if exists stories_select_admin on public.stories;
create policy stories_select_admin on public.stories for select to authenticated
  using (public.is_admin());
drop policy if exists stories_update on public.stories;
create policy stories_update on public.stories for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists stories_delete on public.stories;
create policy stories_delete on public.stories for delete to authenticated
  using (public.is_admin());

-- places (locais turísticos): públicos quando publicados; só o administrador altera.
drop policy if exists places_select_public on public.places;
create policy places_select_public on public.places for select to anon, authenticated
  using (published);
drop policy if exists places_select_admin on public.places;
create policy places_select_admin on public.places for select to authenticated
  using (public.is_admin());
drop policy if exists places_insert on public.places;
create policy places_insert on public.places for insert to authenticated
  with check (public.is_admin());
drop policy if exists places_update on public.places;
create policy places_update on public.places for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists places_delete on public.places;
create policy places_delete on public.places for delete to authenticated
  using (public.is_admin());

-- 4. FOTOS (Storage) ----------------------------------------------------------
-- Bucket público para leitura. Limite de 2 MB por ficheiro. O site reduz as fotos antes de enviar.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 2097152,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists photos_obj_select on storage.objects;
create policy photos_obj_select on storage.objects for select to anon, authenticated
  using (bucket_id = 'photos');

-- A primeira pasta do caminho é o id do negócio: <id-do-negocio>/<ficheiro>.jpg
-- O administrador pode escrever em qualquer pasta (inclui places/...).
drop policy if exists photos_obj_insert on storage.objects;
create policy photos_obj_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'photos' and (
      public.is_admin() or exists (
        select 1 from public.businesses b
        where b.id::text = (storage.foldername(objects.name))[1] and b.owner_id = auth.uid())
    )
  );
drop policy if exists photos_obj_delete on storage.objects;
create policy photos_obj_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'photos' and (
      public.is_admin() or exists (
        select 1 from public.businesses b
        where b.id::text = (storage.foldername(objects.name))[1] and b.owner_id = auth.uid())
    )
  );
