-- AngoExpo: guarda o link do Google Maps de cada negócio e local. (Já aplicado no projecto AngoExpo.)
alter table public.businesses add column if not exists maps_url text check (maps_url is null or (maps_url ~* '^https://' and char_length(maps_url) <= 500));
alter table public.places add column if not exists maps_url text check (maps_url is null or (maps_url ~* '^https://' and char_length(maps_url) <= 500));
