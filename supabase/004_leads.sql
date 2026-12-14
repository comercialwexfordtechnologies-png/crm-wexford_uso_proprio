-- CRM de uso próprio Wexford
-- 004: Leads quentes + página pública de orçamento
-- crm_leads: leads do dono (RLS igual às outras tabelas)
-- crm_form_publico(form): dados públicos mínimos para montar a página de orçamento
-- crm_capturar_lead(...): grava um pedido de orçamento, com consentimento LGPD e limite anti-spam

create table if not exists public.crm_leads (
  id            text primary key,
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  dados         jsonb not null,
  ip            text,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists crm_leads_user_idx on public.crm_leads(user_id);
create index if not exists crm_leads_ip_idx on public.crm_leads(ip, criado_em);

drop trigger if exists wx_crm_leads_atualizado on public.crm_leads;
create trigger wx_crm_leads_atualizado before update on public.crm_leads
  for each row execute function public.wx_tocar_atualizado();

alter table public.crm_leads enable row level security;
drop policy if exists "dono acessa crm_leads" on public.crm_leads;
create policy "dono acessa crm_leads" on public.crm_leads for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.crm_leads from anon;
grant select, insert, update, delete on public.crm_leads to authenticated;

-- Dados públicos mínimos do formulário (nome e WhatsApp da empresa)
create or replace function public.crm_form_publico(p_form text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare w jsonb;
begin
  if p_form is null or length(p_form) < 24 then return jsonb_build_object('erro', 'form_invalido'); end if;
  select dados -> 'wex' into w from public.crm_configuracoes where dados ->> 'formToken' = p_form;
  if not found then return jsonb_build_object('erro', 'form_invalido'); end if;
  return jsonb_build_object('ok', true, 'nome', coalesce(w ->> 'nome', 'Wexford Technologies'), 'whats', w ->> 'whats');
end $$;

-- Recebe o pedido de orçamento
create or replace function public.crm_capturar_lead(
  p_form text, p_nome text, p_whats text, p_email text, p_empresa text,
  p_cidade text, p_interesse text[], p_mensagem text, p_consent boolean
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  dono uuid;
  hdr jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  v_ip text;
  n int;
  novo_id text;
  agora text := to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD');
begin
  if p_form is null or length(p_form) < 24 then return jsonb_build_object('erro', 'form_invalido'); end if;
  select user_id into dono from public.crm_configuracoes where dados ->> 'formToken' = p_form;
  if dono is null then return jsonb_build_object('erro', 'form_invalido'); end if;
  if coalesce(p_consent, false) is false then return jsonb_build_object('erro', 'sem_consentimento'); end if;
  if length(trim(coalesce(p_nome, ''))) < 2 then return jsonb_build_object('erro', 'sem_nome'); end if;
  if length(regexp_replace(coalesce(p_whats, ''), '\D', '', 'g')) < 10 and position('@' in coalesce(p_email, '')) = 0 then
    return jsonb_build_object('erro', 'sem_contato');
  end if;

  v_ip := trim(split_part(coalesce(hdr ->> 'cf-connecting-ip', hdr ->> 'x-real-ip', hdr ->> 'x-forwarded-for', ''), ',', 1));
  if nullif(v_ip, '') is not null then
    select count(*) into n from public.crm_leads l where l.ip = v_ip and l.criado_em > now() - interval '1 hour';
    if n >= 5 then return jsonb_build_object('erro', 'muitos_envios'); end if;
  end if;

  novo_id := 'ld' || substr(md5(random()::text || clock_timestamp()::text), 1, 12);
  insert into public.crm_leads (id, user_id, dados, ip) values (
    novo_id, dono,
    jsonb_build_object(
      'id', novo_id,
      'nome', left(trim(p_nome), 120),
      'whats', left(trim(coalesce(p_whats, '')), 30),
      'email', left(lower(trim(coalesce(p_email, ''))), 120),
      'empresa', left(trim(coalesce(p_empresa, '')), 120),
      'cidade', left(trim(coalesce(p_cidade, '')), 80),
      'interesse', coalesce(to_jsonb(p_interesse[1:8]), '[]'::jsonb),
      'mensagem', left(trim(coalesce(p_mensagem, '')), 1500),
      'origem', 'Formulário de orçamento',
      'temp', 'quente',
      'status', 'novo',
      'consentimento', true,
      'consentimentoEm', to_char(now() at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI'),
      'criado', agora,
      'atualizado', agora
    ),
    nullif(v_ip, '')
  );
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.crm_form_publico(text) from public;
revoke all on function public.crm_capturar_lead(text, text, text, text, text, text, text[], text, boolean) from public;
grant execute on function public.crm_form_publico(text) to anon, authenticated;
grant execute on function public.crm_capturar_lead(text, text, text, text, text, text, text[], text, boolean) to anon, authenticated;
