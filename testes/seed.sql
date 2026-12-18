delete from public.crm_briefings; delete from public.crm_briefing_modelos; delete from public.crm_briefing_tentativas;
delete from public.crm_clientes; delete from public.crm_leads; delete from public.crm_configuracoes; delete from public.crm_contratos; delete from public.crm_despesas;
insert into public.crm_configuracoes(user_id,dados) values ('0b143e49-8fe3-475e-9dda-fa360ac67385','{"meta":5000,"wex":{"nome":"Wexford Technologies","email":"contato@exemplo.com","whats":"11900000001","pix":"teste"}}');
insert into public.crm_clientes(id,user_id,dados) values
 ('c1','0b143e49-8fe3-475e-9dda-fa360ac67385','{"id":"c1","empresa":"Padaria Fictícia","contato":"Maria Teste","whats":"11900000000","email":"maria@exemplo.com","etapa":"negociacao","projetos":["site"],"valor":1500,"criado":"2026-12-01"}'),
 ('c2','0b143e49-8fe3-475e-9dda-fa360ac67385','{"id":"c2","empresa":"Imobiliária Exemplo","contato":"Carlos Exemplo","whats":"11900000002","etapa":"ganho","projetos":["site"],"valor":3000,"criado":"2026-12-02"}'),
 ('cx','11111111-1111-1111-1111-111111111111','{"id":"cx","empresa":"Cliente de Outro Usuário","etapa":"ganho"}');
insert into public.crm_leads(id,user_id,dados) values ('ld1','0b143e49-8fe3-475e-9dda-fa360ac67385','{"id":"ld1","nome":"João Exemplo","empresa":"Oficina Modelo","whats":"11900000003","status":"novo","temp":"quente","interesse":["Site"],"criado":"2026-12-10"}');
insert into public.crm_briefing_modelos(id,user_id,chave,versao,nome,fase,estrutura,publicado) values ('99999999-9999-9999-9999-999999999999','11111111-1111-1111-1111-111111111111','x',1,'Modelo de outro','comercial','{"secoes":[]}',true);
insert into public.crm_briefings(id,user_id,cliente_id,projeto,modelo_id,fase,respostas) values ('bfx','11111111-1111-1111-1111-111111111111','cx','Site Secreto','99999999-9999-9999-9999-999999999999','comercial','{"empresa_nome":"SEGREDO DO OUTRO"}');
