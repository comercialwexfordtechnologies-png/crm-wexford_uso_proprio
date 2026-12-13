-- CRM de uso próprio Wexford
-- 001: tabelas e segurança (RLS)
-- JÁ APLICADO no projeto tguufkguudpojmzrptxp em 13/12/2026 (migração crm_wexford_tabelas).
-- Rode no Supabase: SQL Editor > New query > cole tudo > Run.
-- Pode rodar de novo sem problema: só cria o que ainda não existe.

-- Clientes, despesas e contratos guardam os dados do CRM em "dados" (jsonb),
-- no mesmo formato que o CRM já usa. Cada linha pertence a um usuário (user_id).

create table if not exists public.crm_clientes (
  id          text primary key,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  dados       jsonb not null,
  atualizado_em timestamptz not null default now()
);

create table if not exists public.crm_despesas (
  id          text primary key,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  dados       jsonb not null,
  atualizado_em timestamptz not null default now()
);

create table if not exists public.crm_contratos (
  id          text primary key,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  dados       jsonb not null,
  atualizado_em timestamptz not null default now()
);

-- Configurações: meta mensal e dados da Wexford (uma linha por usuário)
create table if not exists public.crm_configuracoes (
  user_id     uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  dados       jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now()
);

create index if not exists crm_clientes_user_idx  on public.crm_clientes(user_id);
create index if not exists crm_despesas_user_idx  on public.crm_despesas(user_id);
create index if not exists crm_contratos_user_idx on public.crm_contratos(user_id);

-- Atualiza a data de alteração automaticamente
create or replace function public.wx_tocar_atualizado()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

drop trigger if exists wx_crm_clientes_atualizado on public.crm_clientes;
create trigger wx_crm_clientes_atualizado before update on public.crm_clientes for each row execute function public.wx_tocar_atualizado();
drop trigger if exists wx_crm_despesas_atualizado on public.crm_despesas;
create trigger wx_crm_despesas_atualizado before update on public.crm_despesas for each row execute function public.wx_tocar_atualizado();
drop trigger if exists wx_crm_contratos_atualizado on public.crm_contratos;
create trigger wx_crm_contratos_atualizado before update on public.crm_contratos for each row execute function public.wx_tocar_atualizado();
drop trigger if exists wx_crm_config_atualizado on public.crm_configuracoes;
create trigger wx_crm_config_atualizado before update on public.crm_configuracoes for each row execute function public.wx_tocar_atualizado();

-- Segurança: cada usuário só vê e altera as próprias linhas
alter table public.crm_clientes      enable row level security;
alter table public.crm_despesas      enable row level security;
alter table public.crm_contratos     enable row level security;
alter table public.crm_configuracoes enable row level security;

drop policy if exists "dono acessa crm_clientes" on public.crm_clientes;
drop policy if exists "dono acessa crm_despesas" on public.crm_despesas;
drop policy if exists "dono acessa crm_contratos" on public.crm_contratos;
drop policy if exists "dono acessa crm_configuracoes" on public.crm_configuracoes;
create policy "dono acessa crm_clientes" on public.crm_clientes for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "dono acessa crm_despesas" on public.crm_despesas for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "dono acessa crm_contratos" on public.crm_contratos for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "dono acessa crm_configuracoes" on public.crm_configuracoes for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Visitantes sem login não acessam nada
revoke all on public.crm_clientes, public.crm_despesas, public.crm_contratos, public.crm_configuracoes from anon;
grant select, insert, update, delete on public.crm_clientes, public.crm_despesas, public.crm_contratos, public.crm_configuracoes to authenticated;
