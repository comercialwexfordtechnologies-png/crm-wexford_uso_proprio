-- CRM de uso próprio Wexford
-- 005: Briefings de website (modelos versionados, instâncias, links com hash, sessões, revisões,
--      notas privadas, eventos e notificações). Migração ADITIVA: não altera tabelas existentes.
-- Reversão: 005_briefings_reverter.sql
--
-- Separação pública x interna:
--   * crm_briefings.respostas  -> respostas do cliente (públicas para o próprio link)
--   * crm_briefing_notas       -> notas privadas (nunca saem pelas funções públicas)
--   * projeto, responsável, prazo, eventos, links -> só o dono (RLS)
-- O navegador do cliente só fala com as funções crm_briefing_abrir / carregar / salvar / enviar.

-- ---------- Modelos versionados ----------
create table if not exists public.crm_briefing_modelos (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  chave       text not null,                 -- ex.: site-comercial, site-tecnico
  versao      int  not null default 1,
  nome        text not null,
  fase        text not null check (fase in ('comercial','tecnico')),
  produto     text not null default 'site',  -- extensível: landing, crm, chatbot, loja, sistema, automacao
  estrutura   jsonb not null,
  publicado   boolean not null default false,
  ativo       boolean not null default true,
  criado_em   timestamptz not null default now(),
  unique (user_id, chave, versao)
);

-- Versão publicada é imutável
create or replace function public.crm_bf_modelo_imutavel()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.publicado and (new.estrutura is distinct from old.estrutura or new.versao <> old.versao
     or new.chave <> old.chave or new.fase <> old.fase or new.publicado is distinct from old.publicado) then
    raise exception 'modelo_publicado_imutavel';
  end if;
  return new;
end $$;
drop trigger if exists crm_bf_modelo_imutavel on public.crm_briefing_modelos;
create trigger crm_bf_modelo_imutavel before update on public.crm_briefing_modelos
  for each row execute function public.crm_bf_modelo_imutavel();

-- ---------- Instâncias ----------
create table if not exists public.crm_briefings (
  id                 text primary key,
  user_id            uuid not null default auth.uid() references auth.users(id) on delete cascade,
  cliente_id         text,
  lead_id            text,
  projeto            text not null default 'Site',
  responsavel        text,
  modelo_id          uuid not null references public.crm_briefing_modelos(id) on delete restrict,
  fase               text not null check (fase in ('comercial','tecnico')),
  status             text not null default 'rascunho' check (status in
                     ('rascunho','link_gerado','enviado','em_preenchimento','recebido','complementacao','aprovado','arquivado')),
  prazo              date,
  origem_id          text references public.crm_briefings(id) on delete set null,
  respostas          jsonb not null default '{}'::jsonb,
  versao             int  not null default 1,
  etapa              text,
  progresso          int  not null default 0,
  reabertos          text[],
  comentario_publico text,
  rodada             int  not null default 0,
  envio_idem         text,
  enviado_em         timestamptz,
  envio_manual_em    timestamptz,
  aprovado_em        timestamptz,
  checklist          jsonb,
  ultima_atividade   timestamptz not null default now(),
  criado_em          timestamptz not null default now(),
  atualizado_em      timestamptz not null default now()
);
create index if not exists crm_briefings_user_idx on public.crm_briefings(user_id);
create index if not exists crm_briefings_cli_idx on public.crm_briefings(cliente_id);
create index if not exists crm_briefings_lead_idx on public.crm_briefings(lead_id);
drop trigger if exists wx_crm_briefings_atualizado on public.crm_briefings;
create trigger wx_crm_briefings_atualizado before update on public.crm_briefings
  for each row execute function public.wx_tocar_atualizado();

-- ---------- Links (só o hash do token) ----------
create table if not exists public.crm_briefing_links (
  id                 uuid primary key default gen_random_uuid(),
  briefing_id        text not null references public.crm_briefings(id) on delete cascade,
  user_id            uuid not null references auth.users(id) on delete cascade,
  token_hash         text not null unique,
  escopo             text not null default 'completo' check (escopo in ('completo','complemento')),
  campos             text[],
  expira             timestamptz not null,
  revogado_em        timestamptz,
  motivo_revogacao   text,
  primeiro_acesso_em timestamptz,
  criado_em          timestamptz not null default now()
);
create index if not exists crm_briefing_links_bf_idx on public.crm_briefing_links(briefing_id);

create table if not exists public.crm_briefing_sessoes (
  sessao_hash text primary key,
  link_id     uuid not null references public.crm_briefing_links(id) on delete cascade,
  briefing_id text not null references public.crm_briefings(id) on delete cascade,
  expira      timestamptz not null,
  criado_em   timestamptz not null default now()
);

create table if not exists public.crm_briefing_tentativas (
  id        bigserial primary key,
  ip        text not null,
  ok        boolean not null,
  criado_em timestamptz not null default now()
);
create index if not exists crm_briefing_tent_idx on public.crm_briefing_tentativas(ip, criado_em);

-- ---------- Revisões, notas, eventos, notificações ----------
create table if not exists public.crm_briefing_revisoes (
  id          bigserial primary key,
  briefing_id text not null references public.crm_briefings(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  rodada      int  not null,
  versao      int  not null,
  modelo_id   uuid not null references public.crm_briefing_modelos(id) on delete restrict,
  respostas   jsonb not null,
  motivo      text not null,
  criado_em   timestamptz not null default now()
);

create table if not exists public.crm_briefing_notas (
  id          bigserial primary key,
  briefing_id text not null references public.crm_briefings(id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  texto       text not null check (length(texto) <= 5000),
  criado_em   timestamptz not null default now()
);

create table if not exists public.crm_briefing_eventos (
  id          bigserial primary key,
  briefing_id text not null references public.crm_briefings(id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo        text not null,
  detalhe     jsonb,
  criado_em   timestamptz not null default now()
);
create index if not exists crm_briefing_ev_idx on public.crm_briefing_eventos(briefing_id, criado_em);

create table if not exists public.crm_briefing_notificacoes (
  id          bigserial primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  briefing_id text not null references public.crm_briefings(id) on delete cascade,
  rodada      int  not null,
  texto       text not null,
  lida_em     timestamptz,
  criado_em   timestamptz not null default now(),
  unique (briefing_id, rodada)
);

-- ---------- RLS: só o dono; visitante não lê nada direto ----------
do $$ declare t text; begin
  foreach t in array array['crm_briefing_modelos','crm_briefings','crm_briefing_revisoes','crm_briefing_notas',
                           'crm_briefing_eventos','crm_briefing_notificacoes','crm_briefing_links'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "dono acessa %s" on public.%I', t, t);
    execute format('create policy "dono acessa %s" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t, t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;
grant select, insert, update, delete on public.crm_briefing_modelos, public.crm_briefings, public.crm_briefing_notas,
  public.crm_briefing_eventos, public.crm_briefing_notificacoes to authenticated;
grant select on public.crm_briefing_revisoes, public.crm_briefing_links to authenticated;  -- links/revisões só via funções
grant usage on sequence public.crm_briefing_notas_id_seq, public.crm_briefing_eventos_id_seq,
  public.crm_briefing_notificacoes_id_seq to authenticated;
-- tabelas técnicas: ninguém acessa direto
alter table public.crm_briefing_sessoes enable row level security;
alter table public.crm_briefing_tentativas enable row level security;
revoke all on public.crm_briefing_sessoes, public.crm_briefing_tentativas from anon, authenticated;

-- ---------- Funções auxiliares ----------
create or replace function public.crm_bf_hash(p text)
returns text language sql immutable set search_path = '' as $$
  select encode(extensions.digest(coalesce(p, ''), 'sha256'), 'hex')
$$;

create or replace function public.crm_bf_vazio(v jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select case
    when v is null or v = 'null'::jsonb then true
    when jsonb_typeof(v) = 'string' then length(trim(v #>> '{}')) = 0
    when jsonb_typeof(v) = 'array' then jsonb_array_length(v) = 0
    when jsonb_typeof(v) = 'object' then not exists (
      select 1 from jsonb_each(v) e where not public.crm_bf_vazio(e.value))
    else false end
$$;

create or replace function public.crm_bf_ip()
returns text language sql stable set search_path = '' as $$
  select nullif(trim(split_part(coalesce(
    (coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb) ->> 'cf-connecting-ip',
    (coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb) ->> 'x-real-ip',
    (coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb) ->> 'x-forwarded-for', ''), ',', 1)), '')
$$;

-- Valida a sessão e devolve o link/briefing (null se inválida)
create or replace function public.crm_bf_sessao(p_sessao text, out l public.crm_briefing_links, out b public.crm_briefings)
language plpgsql stable set search_path = '' as $$
begin
  if p_sessao is null or length(p_sessao) < 40 then return; end if;
  select k.* into l from public.crm_briefing_sessoes s join public.crm_briefing_links k on k.id = s.link_id
   where s.sessao_hash = public.crm_bf_hash(p_sessao) and s.expira > now()
     and k.revogado_em is null and k.expira > now();
  if l.id is null then return; end if;
  select x.* into b from public.crm_briefings x where x.id = l.briefing_id;
end $$;

-- Pacote público (sem notas, sem dados internos)
create or replace function public.crm_bf_pacote(l public.crm_briefing_links, b public.crm_briefings)
returns jsonb language plpgsql stable set search_path = '' as $$
declare m public.crm_briefing_modelos; w jsonb;
begin
  select * into m from public.crm_briefing_modelos where id = b.modelo_id;
  select dados -> 'wex' into w from public.crm_configuracoes where user_id = b.user_id;
  return jsonb_build_object(
    'ok', true,
    'briefing', jsonb_build_object('id', b.id, 'projeto', b.projeto, 'fase', b.fase, 'status', b.status,
      'versao', b.versao, 'respostas', b.respostas, 'etapa', b.etapa, 'progresso', b.progresso,
      'escopo', l.escopo, 'campos', to_jsonb(l.campos), 'comentario', b.comentario_publico,
      'expira', l.expira),
    'modelo', jsonb_build_object('nome', m.nome, 'versao', m.versao, 'estrutura', m.estrutura),
    'empresa', jsonb_build_object('nome', coalesce(w ->> 'nome', 'Wexford Technologies'),
      'email', w ->> 'email', 'whats', w ->> 'whats', 'privacidade', w ->> 'privacidade'));
end $$;

-- ---------- Público: trocar o token por uma sessão ----------
create or replace function public.crm_briefing_abrir(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_ip text := public.crm_bf_ip(); n int; l public.crm_briefing_links; b public.crm_briefings; s text;
begin
  if v_ip is not null then
    select count(*) into n from public.crm_briefing_tentativas
     where ip = v_ip and not ok and criado_em > now() - interval '15 minutes';
    if n >= 10 then return jsonb_build_object('erro', 'muitas_tentativas'); end if;
  end if;
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    if v_ip is not null then insert into public.crm_briefing_tentativas(ip, ok) values (v_ip, false); end if;
    return jsonb_build_object('erro', 'link_invalido');
  end if;
  select * into l from public.crm_briefing_links where token_hash = public.crm_bf_hash(p_token);
  if l.id is null then
    if v_ip is not null then insert into public.crm_briefing_tentativas(ip, ok) values (v_ip, false); end if;
    return jsonb_build_object('erro', 'link_invalido');
  end if;
  select * into b from public.crm_briefings where id = l.briefing_id;
  if b.status in ('recebido','aprovado') and l.revogado_em is not null and l.motivo_revogacao = 'enviado' then
    return jsonb_build_object('erro', 'ja_enviado');
  end if;
  if l.revogado_em is not null or b.status = 'arquivado' then return jsonb_build_object('erro', 'link_revogado'); end if;
  if l.expira <= now() then return jsonb_build_object('erro', 'link_vencido'); end if;
  if v_ip is not null then insert into public.crm_briefing_tentativas(ip, ok) values (v_ip, true); end if;

  s := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.crm_briefing_sessoes(sessao_hash, link_id, briefing_id, expira)
    values (public.crm_bf_hash(s), l.id, b.id, least(l.expira, now() + interval '12 hours'));
  delete from public.crm_briefing_sessoes where expira < now() - interval '1 day';
  if l.primeiro_acesso_em is null then
    update public.crm_briefing_links set primeiro_acesso_em = now() where id = l.id;
  end if;
  return public.crm_bf_pacote(l, b) || jsonb_build_object('sessao', s);
end $$;

create or replace function public.crm_briefing_carregar(p_sessao text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  select * into r from public.crm_bf_sessao(p_sessao);
  if (r.l).id is null then return jsonb_build_object('erro', 'sessao_invalida'); end if;
  return public.crm_bf_pacote(r.l, r.b);
end $$;

-- Mescla respeitando o escopo (complemento só grava campos reabertos)
create or replace function public.crm_bf_mesclar(l public.crm_briefing_links, atual jsonb, novo jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select case when l.escopo = 'complemento'
    then atual || coalesce((select jsonb_object_agg(e.key, e.value) from jsonb_each(novo) e
                            where e.key = any(coalesce(l.campos, '{}'))), '{}'::jsonb)
    else novo end
$$;

-- ---------- Público: salvar com controle de versão ----------
create or replace function public.crm_briefing_salvar(p_sessao text, p_respostas jsonb, p_versao int, p_etapa text, p_progresso int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r record; b public.crm_briefings;
begin
  select * into r from public.crm_bf_sessao(p_sessao);
  if (r.l).id is null then return jsonb_build_object('erro', 'sessao_invalida'); end if;
  if jsonb_typeof(p_respostas) <> 'object' or length(p_respostas::text) > 200000 then
    return jsonb_build_object('erro', 'respostas_invalidas');
  end if;
  select * into b from public.crm_briefings where id = (r.b).id for update;
  if b.status in ('recebido','aprovado','arquivado') then return jsonb_build_object('erro', 'bloqueado'); end if;
  if b.versao <> p_versao then
    return jsonb_build_object('conflito', true, 'versao', b.versao, 'respostas', b.respostas);
  end if;
  update public.crm_briefings set
    respostas = public.crm_bf_mesclar(r.l, b.respostas, p_respostas),
    versao = b.versao + 1,
    etapa = left(p_etapa, 40),
    progresso = greatest(0, least(100, coalesce(p_progresso, 0))),
    status = case when b.status = 'complementacao' then b.status else 'em_preenchimento' end,
    ultima_atividade = now()
  where id = b.id;
  if b.status not in ('em_preenchimento','complementacao') then
    insert into public.crm_briefing_eventos(briefing_id, user_id, tipo, detalhe)
      values (b.id, b.user_id, 'preenchimento_iniciado', null);
  end if;
  return jsonb_build_object('ok', true, 'versao', b.versao + 1);
end $$;

-- ---------- Público: envio transacional e idempotente ----------
create or replace function public.crm_briefing_enviar(p_sessao text, p_respostas jsonb, p_versao int, p_idem text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r record; b public.crm_briefings; m public.crm_briefing_modelos; final jsonb; faltam text[]; nova int;
begin
  -- repetição do mesmo envio (rede caiu depois de gravar): responde ok sem duplicar
  if p_idem is not null and length(p_idem) >= 16 then
    select x.* into b from public.crm_briefings x join public.crm_briefing_sessoes s on s.briefing_id = x.id
     where s.sessao_hash = public.crm_bf_hash(p_sessao) and x.envio_idem = p_idem;
    if b.id is not null and b.status in ('recebido','aprovado') then
      return jsonb_build_object('ok', true, 'repetido', true);
    end if;
  else
    return jsonb_build_object('erro', 'idem_invalido');
  end if;

  select * into r from public.crm_bf_sessao(p_sessao);
  if (r.l).id is null then return jsonb_build_object('erro', 'sessao_invalida'); end if;
  select * into b from public.crm_briefings where id = (r.b).id for update;
  if b.status in ('recebido','aprovado','arquivado') then return jsonb_build_object('erro', 'ja_enviado'); end if;
  if b.versao <> p_versao then
    return jsonb_build_object('conflito', true, 'versao', b.versao, 'respostas', b.respostas);
  end if;
  if jsonb_typeof(p_respostas) <> 'object' or length(p_respostas::text) > 200000 then
    return jsonb_build_object('erro', 'respostas_invalidas');
  end if;
  final := public.crm_bf_mesclar(r.l, b.respostas, p_respostas);

  select * into m from public.crm_briefing_modelos where id = b.modelo_id;
  select array_agg(q ->> 'id') into faltam
    from jsonb_array_elements(m.estrutura -> 'secoes') s, jsonb_array_elements(s -> 'perguntas') q
   where coalesce((q ->> 'obrigatorio')::boolean, false)
     and coalesce((q ->> 'ativo')::boolean, true)
     and q -> 'se' is null
     and public.crm_bf_vazio(final -> (q ->> 'id'));
  if faltam is not null then return jsonb_build_object('erro', 'faltam_campos', 'campos', to_jsonb(faltam)); end if;

  nova := b.rodada + 1;
  update public.crm_briefings set respostas = final, versao = b.versao + 1, status = 'recebido',
    rodada = nova, envio_idem = p_idem, enviado_em = now(), progresso = 100, reabertos = null,
    ultima_atividade = now()
   where id = b.id;
  insert into public.crm_briefing_revisoes(briefing_id, user_id, rodada, versao, modelo_id, respostas, motivo)
    values (b.id, b.user_id, nova, b.versao + 1, b.modelo_id, final, case when nova = 1 then 'envio' else 'complemento' end);
  insert into public.crm_briefing_eventos(briefing_id, user_id, tipo, detalhe)
    values (b.id, b.user_id, 'recebido', jsonb_build_object('rodada', nova));
  insert into public.crm_briefing_notificacoes(user_id, briefing_id, rodada, texto)
    values (b.user_id, b.id, nova, 'Briefing recebido: ' || coalesce(final ->> 'empresa_nome', b.projeto))
    on conflict (briefing_id, rodada) do nothing;
  -- bloqueia consulta pública das respostas enviadas
  update public.crm_briefing_links set revogado_em = now(), motivo_revogacao = 'enviado'
   where briefing_id = b.id and revogado_em is null;
  -- mantém a sessão atual só para reconhecer uma repetição do envio
  delete from public.crm_briefing_sessoes where briefing_id = b.id and sessao_hash <> public.crm_bf_hash(p_sessao);
  return jsonb_build_object('ok', true);
end $$;

-- ---------- Interno: gerar / renovar link (o token aparece uma única vez) ----------
create or replace function public.crm_briefing_gerar_link(p_briefing text, p_dias int, p_campos text[] default null, p_comentario text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare b public.crm_briefings; t text; exp timestamptz;
begin
  select * into b from public.crm_briefings where id = p_briefing and user_id = (select auth.uid()) for update;
  if b.id is null then return jsonb_build_object('erro', 'sem_permissao'); end if;
  if b.status in ('arquivado','aprovado') then return jsonb_build_object('erro', 'status_' || b.status); end if;
  if p_campos is not null and b.status <> 'recebido' then return jsonb_build_object('erro', 'complemento_so_apos_envio'); end if;
  if p_campos is null and b.status = 'recebido' then return jsonb_build_object('erro', 'ja_recebido'); end if;
  if p_campos is not null and coalesce(array_length(p_campos, 1), 0) = 0 then return jsonb_build_object('erro', 'sem_campos'); end if;

  update public.crm_briefing_links set revogado_em = now(), motivo_revogacao = 'substituido'
   where briefing_id = b.id and revogado_em is null;
  delete from public.crm_briefing_sessoes where briefing_id = b.id;

  t := encode(extensions.gen_random_bytes(32), 'hex');
  exp := now() + make_interval(days => greatest(1, least(coalesce(p_dias, 14), 90)));
  insert into public.crm_briefing_links(briefing_id, user_id, token_hash, escopo, campos, expira)
    values (b.id, b.user_id, public.crm_bf_hash(t), case when p_campos is null then 'completo' else 'complemento' end, p_campos, exp);

  if p_campos is not null then
    update public.crm_briefings set status = 'complementacao', reabertos = p_campos,
      comentario_publico = left(p_comentario, 2000), ultima_atividade = now() where id = b.id;
    insert into public.crm_briefing_eventos(briefing_id, user_id, tipo, detalhe)
      values (b.id, b.user_id, 'complementacao_solicitada', jsonb_build_object('campos', to_jsonb(p_campos)));
  else
    update public.crm_briefings set status = case when status = 'rascunho' then 'link_gerado' else status end,
      ultima_atividade = now() where id = b.id;
    insert into public.crm_briefing_eventos(briefing_id, user_id, tipo, detalhe)
      values (b.id, b.user_id, 'link_gerado', jsonb_build_object('expira', exp));
  end if;
  return jsonb_build_object('ok', true, 'token', t, 'expira', exp);
end $$;

create or replace function public.crm_briefing_revogar(p_briefing text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare b public.crm_briefings;
begin
  select * into b from public.crm_briefings where id = p_briefing and user_id = (select auth.uid());
  if b.id is null then return jsonb_build_object('erro', 'sem_permissao'); end if;
  update public.crm_briefing_links set revogado_em = now(), motivo_revogacao = 'revogado'
   where briefing_id = b.id and revogado_em is null;
  delete from public.crm_briefing_sessoes where briefing_id = b.id;
  insert into public.crm_briefing_eventos(briefing_id, user_id, tipo) values (b.id, b.user_id, 'link_revogado');
  return jsonb_build_object('ok', true);
end $$;

-- Permissões das funções
revoke all on function public.crm_briefing_abrir(text), public.crm_briefing_carregar(text),
  public.crm_briefing_salvar(text, jsonb, int, text, int), public.crm_briefing_enviar(text, jsonb, int, text),
  public.crm_briefing_gerar_link(text, int, text[], text), public.crm_briefing_revogar(text) from public;
grant execute on function public.crm_briefing_abrir(text), public.crm_briefing_carregar(text),
  public.crm_briefing_salvar(text, jsonb, int, text, int), public.crm_briefing_enviar(text, jsonb, int, text)
  to anon, authenticated;
grant execute on function public.crm_briefing_gerar_link(text, int, text[], text), public.crm_briefing_revogar(text)
  to authenticated;
do $$ declare f text; begin
  foreach f in array array['crm_bf_hash(text)','crm_bf_vazio(jsonb)','crm_bf_ip()','crm_bf_sessao(text)',
    'crm_bf_pacote(public.crm_briefing_links, public.crm_briefings)',
    'crm_bf_mesclar(public.crm_briefing_links, jsonb, jsonb)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
  end loop;
end $$;

-- Retenção (rodar manualmente ou agendar): apaga tentativas e sessões antigas
create or replace function public.crm_briefing_limpeza()
returns void language sql security definer set search_path = '' as $$
  delete from public.crm_briefing_tentativas where criado_em < now() - interval '30 days';
  delete from public.crm_briefing_sessoes where expira < now();
$$;
revoke all on function public.crm_briefing_limpeza() from public, anon, authenticated;
