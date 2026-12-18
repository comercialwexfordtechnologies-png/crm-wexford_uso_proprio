create role anon nologin; create role authenticated nologin;
create schema auth; create schema extensions;
create extension pgcrypto schema extensions;
create table auth.users(id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
grant usage on schema auth, extensions, public to anon, authenticated;
grant execute on all functions in schema auth to anon, authenticated;
grant execute on all functions in schema extensions to anon, authenticated;
insert into auth.users values ('0b143e49-8fe3-475e-9dda-fa360ac67385','dono@teste'),('11111111-1111-1111-1111-111111111111','outro@teste');
