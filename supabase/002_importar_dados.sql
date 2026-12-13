-- CRM de uso próprio Wexford
-- 002: importa os dados que você já tinha no CRM do Claude
-- ANTES: crie o seu usuário em Authentication > Users > Add user (e-mail e senha).
-- Troque SEU_EMAIL_AQUI pelo e-mail desse usuário (linha 10) e rode tudo de uma vez.
-- Pode rodar de novo: atualiza em vez de duplicar.

do $$
declare u uuid;
begin
  select id into u from auth.users where email = lower('SEU_EMAIL_AQUI');
  if u is null then raise exception 'Usuário não encontrado: crie o usuário em Authentication e confira o e-mail.'; end if;

  insert into public.crm_clientes (id, user_id, dados) values ('mxi2r3gxcc48s', u, '{"atualizado": "2026-12-10", "cidade": "Hortolandia", "contato": "carlos", "criado": "2026-12-10", "doc": "348.232.838-21", "domVence": "", "dominio": "", "email": "cmcmauro@gmail.com", "empresa": "wexford", "etapa": "fila", "ganhoEm": "", "hospVence": "", "id": "mxi2r3gxcc48s", "insta": "", "mensal": 0, "nicho": "Marketing", "obs": "", "origem": "Indicação", "projOutro": "", "projetos": [], "site": "", "ultimoContato": "2026-12-10", "valor": 0, "venceDia": "10", "whats": "19991324542"}'::jsonb)
    on conflict (id) do update set dados = excluded.dados, user_id = excluded.user_id;
  insert into public.crm_clientes (id, user_id, dados) values ('mxi8b97j1avyg', u, '{"atualizado": "2026-12-10", "cidade": "Sumaré", "contato": "Alessandra Imobiliária", "criado": "2026-12-10", "doc": "46.259.638/0001-42", "domVence": "", "dominio": "", "email": "ALESSANDRAPENQUIS@GMAIL.COM", "empresa": "Alessandra Imobiliária", "etapa": "ganho", "forma": "Pix parcelado", "ganhoEm": "2026-12-10", "hospVence": "", "id": "mxi8b97j1avyg", "insta": "", "mensal": 0, "nicho": "Imobiliária", "obs": "Ela pagou 250,00 de entrada do site", "origem": "", "pagas": 1, "parc1": "2026-12-07", "parcelas": 3, "projOutro": "", "projetos": ["site"], "site": "", "ultimoContato": "2026-12-10", "vParcela": 232.33, "valor": 697, "venceDia": "", "whats": "19 99497-6479"}'::jsonb)
    on conflict (id) do update set dados = excluded.dados, user_id = excluded.user_id;
  insert into public.crm_clientes (id, user_id, dados) values ('mxi8iyjcptnfo', u, '{"atualizado": "2026-12-10", "cidade": "Mauá", "contato": "Carlos JF", "criado": "2026-12-10", "doc": "42.127.699/0001-03", "domVence": "", "dominio": "", "email": "fiscal@primaxcontabilidade.com.br", "empresa": "JF Oficina", "etapa": "ganho", "forma": "Pix parcelado", "ganhoEm": "2026-12-10", "hospVence": "", "id": "mxi8iyjcptnfo", "insta": "", "mensal": 0, "nicho": "Oficina", "obs": "Me pagou 350,00", "origem": "Indicação", "pagas": 1, "parc1": "2026-12-05", "parcelas": 2, "projOutro": "", "projetos": ["site", "redes", "chatbot"], "site": "", "ultimoContato": "2026-12-10", "vParcela": 348.5, "valor": 697, "venceDia": "10", "whats": "11 95858-6176"}'::jsonb)
    on conflict (id) do update set dados = excluded.dados, user_id = excluded.user_id;
  insert into public.crm_despesas (id, user_id, dados) values ('mxi8di2u5a36a', u, '{"data": "2026-11-30", "desc": "Claude Code", "id": "mxi8di2u5a36a", "valor": 100}'::jsonb)
    on conflict (id) do update set dados = excluded.dados, user_id = excluded.user_id;
  insert into public.crm_despesas (id, user_id, dados) values ('mxicsr3sg8kmo', u, '{"data": "2026-12-10", "desc": "Claude Code", "id": "mxicsr3sg8kmo", "valor": 100}'::jsonb)
    on conflict (id) do update set dados = excluded.dados, user_id = excluded.user_id;
  insert into public.crm_contratos (id, user_id, dados) values ('mxia20k6oembx', u, '{"cli": {"cidade": "Sumaré", "doc": "46.259.638/0001-42", "email": "ALESSANDRAPENQUIS@GMAIL.COM", "empresa": "Alessandra Imobiliária", "nicho": "Imobiliária", "nome": "Alessandra Imobiliária", "whats": "19 99497-6479"}, "clienteId": "mxi8b97j1avyg", "cond": "", "criado": "2026-12-10", "empresa": "Alessandra Imobiliária", "id": "mxia20k6oembx", "inc": {"dom": true, "hosp": true}, "numero": "CTR-2026-0001", "objeto": "Desenvolvimento, implantação e suporte contínuo de Site, CRM WEXIMOB para a CONTRATANTE, conforme o escopo combinado entre as partes.", "projetos": ["Site", "CRM WEXIMOB"], "signDoc": "46.259.638/0001-42", "signNome": "Alessandra Imobiliária", "status": "rascunho", "v2": 1, "val": {"forma": "Pix parcelado", "mensal": 0, "parc1": "2026-12-07", "parcelas": 3, "vParcela": 232.33, "valor": 697, "venceDia": "10"}}'::jsonb)
    on conflict (id) do update set dados = excluded.dados, user_id = excluded.user_id;
  insert into public.crm_contratos (id, user_id, dados) values ('mxia4u7062g8j', u, '{"cli": {"cidade": "Mauá", "doc": "42.127.699/0001-03", "email": "fiscal@primaxcontabilidade.com.br", "empresa": "JF Oficina", "nicho": "Oficina", "nome": "Carlos JF", "whats": "11 95858-6176"}, "clienteId": "mxi8iyjcptnfo", "cond": "", "criado": "2026-12-10", "empresa": "JF Oficina", "id": "mxia4u7062g8j", "inc": {"dom": true, "hosp": true}, "numero": "CTR-2026-0002", "objeto": "Desenvolvimento, implantação e suporte contínuo de Site, Gestão de redes sociais, Chatbot para a CONTRATANTE, conforme o escopo combinado entre as partes.", "projetos": ["Site", "Gestão de redes sociais", "Chatbot"], "signDoc": "42.127.699/0001-03", "signNome": "Carlos JF", "status": "rascunho", "v2": 1, "val": {"forma": "Pix parcelado", "mensal": 0, "parc1": "2026-12-05", "parcelas": 2, "vParcela": 348.5, "valor": 697, "venceDia": "10"}}'::jsonb)
    on conflict (id) do update set dados = excluded.dados, user_id = excluded.user_id;
  insert into public.crm_configuracoes (user_id, dados) values (u, '{"meta": 20000, "wex": {"cidade": "Hortolandia", "cnpj": "xxxxxxxxxxxxxxxxxxxxxxx", "email": "comercial.wexfordtechnologies@gmail.com", "nome": "Wexford Technologies", "whats": "19991324542"}}'::jsonb)
    on conflict (user_id) do update set dados = excluded.dados;
end $$;

-- Conferência: deve mostrar 3 clientes, 2 despesas e 2 contratos
select 'crm_clientes' as tabela, count(*) from public.crm_clientes union all select 'crm_despesas', count(*) from public.crm_despesas union all select 'crm_contratos', count(*) from public.crm_contratos;
