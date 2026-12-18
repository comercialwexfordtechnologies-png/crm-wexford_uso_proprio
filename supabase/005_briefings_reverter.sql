-- Reversão da 005 (Briefings). ATENÇÃO: apaga todos os briefings, respostas, notas e histórico.
-- Não toca em clientes, leads, contratos, despesas ou configurações.
drop function if exists public.crm_briefing_limpeza();
drop function if exists public.crm_briefing_revogar(text);
drop function if exists public.crm_briefing_gerar_link(text, int, text[], text);
drop function if exists public.crm_briefing_enviar(text, jsonb, int, text);
drop function if exists public.crm_briefing_salvar(text, jsonb, int, text, int);
drop function if exists public.crm_briefing_carregar(text);
drop function if exists public.crm_briefing_abrir(text);
drop table if exists public.crm_briefing_notificacoes, public.crm_briefing_eventos, public.crm_briefing_notas,
  public.crm_briefing_revisoes, public.crm_briefing_tentativas, public.crm_briefing_sessoes,
  public.crm_briefing_links, public.crm_briefings, public.crm_briefing_modelos cascade;
drop function if exists public.crm_bf_mesclar(public.crm_briefing_links, jsonb, jsonb);
drop function if exists public.crm_bf_pacote(public.crm_briefing_links, public.crm_briefings);
drop function if exists public.crm_bf_sessao(text);
drop function if exists public.crm_bf_ip();
drop function if exists public.crm_bf_vazio(jsonb);
drop function if exists public.crm_bf_hash(text);
drop function if exists public.crm_bf_modelo_imutavel();
