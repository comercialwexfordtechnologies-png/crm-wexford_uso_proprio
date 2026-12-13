-- CRM de uso próprio Wexford
-- 003: link de assinatura para o cliente assinar à distância
-- Cria o link secreto por contrato e duas funções públicas e limitadas:
--   crm_contrato_publico(token)  -> mostra SÓ aquele contrato (se o link for válido)
--   crm_assinar_contrato(...)    -> grava a assinatura com data, hora, IP e aparelho
-- O cliente nunca acessa as tabelas diretamente.

alter table public.crm_contratos add column if not exists link_token text unique;
alter table public.crm_contratos add column if not exists link_expira timestamptz;

create or replace function public.crm_contrato_publico(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare r record;
begin
  if p_token is null or length(p_token) < 32 then
    return jsonb_build_object('erro', 'link_invalido');
  end if;
  select c.dados, c.link_expira, cfg.dados -> 'wex' as wex
    into r
    from public.crm_contratos c
    left join public.crm_configuracoes cfg on cfg.user_id = c.user_id
   where c.link_token = p_token;
  if not found then return jsonb_build_object('erro', 'link_invalido'); end if;
  if r.dados ->> 'status' = 'assinado' then return jsonb_build_object('erro', 'ja_assinado'); end if;
  if r.link_expira is null or r.link_expira < now() then return jsonb_build_object('erro', 'link_expirado'); end if;
  return jsonb_build_object('contrato', r.dados - 'link', 'wex', coalesce(r.wex, '{}'::jsonb));
end $$;

create or replace function public.crm_assinar_contrato(
  p_token text, p_nome text, p_doc text, p_assinatura text, p_aceite boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  hdr jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  ip text;
  ua text;
  quando text;
  h text;
  novo jsonb;
begin
  if p_token is null or length(p_token) < 32 then return jsonb_build_object('erro', 'link_invalido'); end if;
  if coalesce(p_aceite, false) is false then return jsonb_build_object('erro', 'sem_aceite'); end if;
  if length(trim(coalesce(p_nome, ''))) < 3 then return jsonb_build_object('erro', 'sem_nome'); end if;
  if p_assinatura is null or left(p_assinatura, 22) <> 'data:image/png;base64,' or length(p_assinatura) > 400000 then
    return jsonb_build_object('erro', 'assinatura_invalida');
  end if;

  select c.id, c.dados, c.link_expira, cfg.dados -> 'wex' as wex
    into r
    from public.crm_contratos c
    left join public.crm_configuracoes cfg on cfg.user_id = c.user_id
   where c.link_token = p_token
   for update of c;
  if not found then return jsonb_build_object('erro', 'link_invalido'); end if;
  if r.dados ->> 'status' = 'assinado' then return jsonb_build_object('erro', 'ja_assinado'); end if;
  if r.link_expira is null or r.link_expira < now() then return jsonb_build_object('erro', 'link_expirado'); end if;

  ip := trim(split_part(coalesce(hdr ->> 'cf-connecting-ip', hdr ->> 'x-real-ip', hdr ->> 'x-forwarded-for', ''), ',', 1));
  ua := left(coalesce(hdr ->> 'user-agent', ''), 300);
  quando := to_char(now() at time zone 'America/Sao_Paulo', 'DD/MM/YYYY "às" HH24:MI');

  novo := (r.dados - 'link') || jsonb_build_object(
    'status', 'assinado',
    'signNome', left(trim(p_nome), 120),
    'signDoc', left(trim(coalesce(p_doc, '')), 30),
    'assinatura', p_assinatura,
    'assinadoEm', quando,
    'assinadoEmUtc', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'assinaturaIp', nullif(ip, ''),
    'assinaturaAparelho', nullif(ua, ''),
    'assinadoRemoto', true,
    'wex', coalesce(r.dados -> 'wex', r.wex, '{}'::jsonb)
  );
  h := upper(encode(extensions.digest(novo::text, 'sha256'), 'hex'));
  h := 'WXF-' || substr(h, 1, 4) || '-' || substr(h, 5, 4) || '-' || substr(h, 9, 4) || '-' || substr(h, 13, 4);
  novo := novo || jsonb_build_object('hash', h);

  update public.crm_contratos
     set dados = novo, link_token = null, link_expira = null
   where id = r.id;

  return jsonb_build_object('ok', true, 'hash', h, 'assinadoEm', quando, 'numero', novo ->> 'numero');
end $$;

revoke all on function public.crm_contrato_publico(text) from public;
revoke all on function public.crm_assinar_contrato(text, text, text, text, boolean) from public;
grant execute on function public.crm_contrato_publico(text) to anon, authenticated;
grant execute on function public.crm_assinar_contrato(text, text, text, text, boolean) to anon, authenticated;
