-- Execute só DEPOIS de te registares em admin.html e de confirmares o e-mail.
-- Torna esta conta administradora. Ninguém consegue fazer isto pelo site.
update public.profiles set role = 'admin' where lower(email) = 'ivandromacmahon@gmail.com';

-- Confirmação: deve aparecer 1 linha com role = admin.
select email, role from public.profiles where role = 'admin';
