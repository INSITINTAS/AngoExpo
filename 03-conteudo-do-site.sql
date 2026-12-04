-- AngoExpo: conteúdo editável do site (textos e imagens), gerido no painel de administração.
-- Corra depois do 01. Pode ser executado mais de uma vez.
create table if not exists public.site_content (
  key        text primary key,
  value      jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.site_content enable row level security;

drop policy if exists site_select on public.site_content;
create policy site_select on public.site_content for select to anon, authenticated using (true);
drop policy if exists site_insert on public.site_content;
create policy site_insert on public.site_content for insert to authenticated with check (public.is_admin());
drop policy if exists site_update on public.site_content;
create policy site_update on public.site_content for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists site_delete on public.site_content;
create policy site_delete on public.site_content for delete to authenticated using (public.is_admin());

insert into public.site_content (key, value) values ('site', '{}'::jsonb) on conflict (key) do nothing;
-- As imagens do site ficam no bucket 'photos', na pasta site/ (só o administrador escreve lá).
