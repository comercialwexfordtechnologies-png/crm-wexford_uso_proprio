// Testes reais das funções de briefing num Postgres 16 local (Supabase simulado: roles anon/authenticated, auth.uid()).
const { execFileSync } = require("child_process");
const fs = require("fs");
const DONO = "0b143e49-8fe3-475e-9dda-fa360ac67385", OUTRO = "11111111-1111-1111-1111-111111111111";
const lit = s => "'" + String(s).replace(/'/g, "''") + "'";
function q(sql, who, ip) {
  let pre = "set role postgres;";
  if (who === "anon") pre = "set role anon; set request.jwt.claim.sub = '';";
  if (who === "dono") pre = "set role authenticated; set request.jwt.claim.sub = '" + DONO + "';";
  if (who === "outro") pre = "set role authenticated; set request.jwt.claim.sub = '" + OUTRO + "';";
  pre += "set request.headers = " + lit(JSON.stringify(ip ? { "x-forwarded-for": ip } : {})) + ";";
  try {
    const out = execFileSync("psql", ["-h", "/tmp", "-p", "5433", "-U", "postgres", "-d", "t", "-qtAX", "-v", "ON_ERROR_STOP=1", "-c", pre + sql], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
    try { return JSON.parse(out); } catch { return out; }
  } catch (e) { return { sqlerro: String(e.stderr).trim().split("\n")[0] }; }
}
let ok = 0, falha = 0;
const t = (nome, cond, extra) => { if (cond) { ok++; console.log("  ok   " + nome); } else { falha++; console.log("  FALHA " + nome, extra !== undefined ? JSON.stringify(extra).slice(0, 300) : ""); } };

const modelos = JSON.parse(fs.readFileSync(__dirname + "/modelos.json", "utf8"));
q("delete from public.crm_briefings; delete from public.crm_briefing_modelos; delete from public.crm_briefing_tentativas; delete from public.crm_configuracoes;");
q("insert into public.crm_configuracoes(user_id, dados) values ('" + DONO + "', '{\"wex\":{\"nome\":\"Wexford Technologies\",\"email\":\"contato@exemplo.com\"},\"formToken\":\"x\"}')");
const ids = {};
for (const m of modelos) {
  ids[m.chave] = q("insert into public.crm_briefing_modelos(chave,versao,nome,fase,estrutura,publicado) values (" + [m.chave, 1, m.nome, m.fase].map(lit).join(",") + "," + lit(JSON.stringify(m)) + ",true) returning to_json(id)", "dono");
}
console.log("Modelos:", ids);

console.log("\n1. Criação e link");
const BF = "bf_teste1";
t("dono cria briefing comercial", q("insert into public.crm_briefings(id,projeto,modelo_id,fase,respostas) values ('" + BF + "','Site',  '" + ids["site-comercial"] + "','comercial', '{\"empresa_nome\":\"Padaria Fictícia\"}') returning 1", "dono") === 1);
q("insert into public.crm_briefing_notas(briefing_id,texto) values ('" + BF + "','NOTA SECRETA: cliente pediu desconto, preço interno R$ 900')", "dono");
t("visitante não lê a tabela direto", (q("select count(*) from public.crm_briefings", "anon").sqlerro || "").includes("permission denied"));
t("outro usuário não vê o briefing", q("select count(*) from public.crm_briefings", "outro") === 0);
t("outro usuário não gera link do briefing alheio", q("select public.crm_briefing_gerar_link('" + BF + "', 14)", "outro").erro === "sem_permissao");
t("visitante não gera link", !!q("select public.crm_briefing_gerar_link('" + BF + "', 14)", "anon").sqlerro);
const L1 = q("select public.crm_briefing_gerar_link('" + BF + "', 14)", "dono");
t("link gerado com token de 64 hex", /^[0-9a-f]{64}$/.test(L1.token || ""), L1);
t("banco guarda só o hash", q("select count(*) from public.crm_briefing_links where token_hash = '" + L1.token + "'") === 0 && q("select count(*) from public.crm_briefing_links where token_hash = public.crm_bf_hash('" + L1.token + "')") === 1);
t("status virou link_gerado", q("select status from public.crm_briefings where id='" + BF + "'") === "link_gerado");

console.log("\n2. Abrir e carregar (público)");
t("token inválido recusado", q("select public.crm_briefing_abrir('abc')", "anon").erro === "link_invalido");
t("token desconhecido recusado", q("select public.crm_briefing_abrir('" + "0".repeat(64) + "')", "anon").erro === "link_invalido");
const A = q("select public.crm_briefing_abrir('" + L1.token + "')", "anon");
t("abrir devolve sessão", A.ok && /^[0-9a-f]{64}$/.test(A.sessao), A);
const pacote = JSON.stringify(A);
t("pacote sem nota privada", !pacote.includes("NOTA SECRETA") && !pacote.includes("preço interno"));
t("pacote sem token e sem responsável", !pacote.includes(L1.token) && !pacote.includes("responsavel\":"));
t("pacote traz respostas pré-preenchidas", A.briefing.respostas.empresa_nome === "Padaria Fictícia");
t("abrir não muda status (prévia do WhatsApp não conta)", q("select status from public.crm_briefings where id='" + BF + "'") === "link_gerado");
const S1 = A.sessao;
t("sessão falsa recusada", q("select public.crm_briefing_carregar('" + "f".repeat(64) + "')", "anon").erro === "sessao_invalida");

console.log("\n3. Salvar com controle de versão");
const R1 = { empresa_nome: "Padaria Fictícia", responsavel_nome: "Maria Teste" };
let s = q("select public.crm_briefing_salvar('" + S1 + "', " + lit(JSON.stringify(R1)) + "::jsonb, 1, 'voce', 20)", "anon");
t("salvar ok, versão 2", s.ok && s.versao === 2, s);
t("status em_preenchimento", q("select status from public.crm_briefings where id='" + BF + "'") === "em_preenchimento");
s = q("select public.crm_briefing_salvar('" + S1 + "', '{\"empresa_nome\":\"Outra aba\"}'::jsonb, 1, 'voce', 20)", "anon");
t("outra aba com versão antiga recebe conflito sem sobrescrever", s.conflito === true && s.respostas.responsavel_nome === "Maria Teste", s);
const S2 = q("select public.crm_briefing_abrir('" + L1.token + "')", "anon").sessao;
t("retomar em outro aparelho pelo mesmo link", q("select public.crm_briefing_carregar('" + S2 + "')", "anon").briefing.respostas.responsavel_nome === "Maria Teste");

console.log("\n4. Envio");
let e = q("select public.crm_briefing_enviar('" + S1 + "', " + lit(JSON.stringify(R1)) + "::jsonb, 2, 'idem-aaaaaaaaaaaaaaaa')", "anon");
t("envio sem campos obrigatórios recusado", e.erro === "faltam_campos" && e.campos.includes("oferta") && e.campos.includes("contato"), e);
const R2 = { ...R1, contato: { preferido: "whatsapp", whats: "11 90000-0000", email: "" }, oferta: "Pães artesanais para o bairro", acao_principal: "whatsapp" };
e = q("select public.crm_briefing_enviar('" + S1 + "', " + lit(JSON.stringify(R2)) + "::jsonb, 2, 'idem-aaaaaaaaaaaaaaaa')", "anon");
t("envio completo ok", e.ok === true, e);
e = q("select public.crm_briefing_enviar('" + S1 + "', " + lit(JSON.stringify(R2)) + "::jsonb, 2, 'idem-aaaaaaaaaaaaaaaa')", "anon");
t("duplo envio (mesma chave) responde ok sem duplicar", e.ok === true && e.repetido === true, e);
t("uma única notificação", q("select count(*) from public.crm_briefing_notificacoes where briefing_id='" + BF + "'", "dono") === 1);
t("uma única revisão", q("select count(*) from public.crm_briefing_revisoes where briefing_id='" + BF + "'", "dono") === 1);
t("evento 'recebido' no histórico", q("select count(*) from public.crm_briefing_eventos where briefing_id='" + BF + "' and tipo='recebido'", "dono") === 1);
t("após envio, salvar é bloqueado", q("select public.crm_briefing_salvar('" + S1 + "', '{}'::jsonb, 3, 'x', 0)", "anon").erro === "sessao_invalida");
t("após envio, o link não mostra mais as respostas", q("select public.crm_briefing_abrir('" + L1.token + "')", "anon").erro === "ja_enviado");
t("a outra sessão também perdeu acesso", q("select public.crm_briefing_carregar('" + S2 + "')", "anon").erro === "sessao_invalida");

console.log("\n5. Complementação");
t("complemento exige campos", q("select public.crm_briefing_gerar_link('" + BF + "', 7, '{}'::text[])", "dono").erro === "sem_campos");
const L2 = q("select public.crm_briefing_gerar_link('" + BF + "', 7, array['oferta','motivo'], 'Pode detalhar a oferta?')", "dono");
t("link de complemento gerado", !!L2.token, L2);
const A2 = q("select public.crm_briefing_abrir('" + L2.token + "')", "anon");
t("complemento mostra escopo e comentário público", A2.briefing.escopo === "complemento" && A2.briefing.comentario === "Pode detalhar a oferta?" && A2.briefing.campos.length === 2, A2.briefing);
s = q("select public.crm_briefing_salvar('" + A2.sessao + "', '{\"oferta\":\"Pães e bolos sob encomenda\",\"empresa_nome\":\"HACK\"}'::jsonb, " + A2.briefing.versao + ", 'x', 50)", "anon");
const resp = q("select respostas from public.crm_briefings where id='" + BF + "'", "dono");
t("complemento grava só campos reabertos", s.ok && resp.oferta === "Pães e bolos sob encomenda" && resp.empresa_nome === "Padaria Fictícia", resp);
e = q("select public.crm_briefing_enviar('" + A2.sessao + "', '{}'::jsonb, " + s.versao + ", 'idem-bbbbbbbbbbbbbbbb')", "anon");
t("reenvio do complemento ok", e.ok, e);
t("versões anteriores preservadas (2 revisões)", q("select count(*) from public.crm_briefing_revisoes where briefing_id='" + BF + "'", "dono") === 2);
t("revisão 1 mantém a oferta original", q("select respostas->>'oferta' from public.crm_briefing_revisoes where briefing_id='" + BF + "' and rodada=1", "dono") === "Pães artesanais para o bairro");
t("segunda notificação (nova rodada)", q("select count(*) from public.crm_briefing_notificacoes where briefing_id='" + BF + "'", "dono") === 2);

console.log("\n6. Revogar, vencer, limitar tentativas");
const BF2 = "bf_teste2";
q("insert into public.crm_briefings(id,modelo_id,fase) values ('" + BF2 + "','" + ids["site-tecnico"] + "','tecnico')", "dono");
const L3 = q("select public.crm_briefing_gerar_link('" + BF2 + "', 14)", "dono");
const L4 = q("select public.crm_briefing_gerar_link('" + BF2 + "', 14)", "dono");
t("renovar invalida o link antigo", q("select public.crm_briefing_abrir('" + L3.token + "')", "anon").erro === "link_revogado");
const A4 = q("select public.crm_briefing_abrir('" + L4.token + "')", "anon");
t("link novo funciona", A4.ok);
q("select public.crm_briefing_revogar('" + BF2 + "')", "dono");
t("revogado: link recusado", q("select public.crm_briefing_abrir('" + L4.token + "')", "anon").erro === "link_revogado");
t("revogado: sessão aberta perde acesso", q("select public.crm_briefing_carregar('" + A4.sessao + "')", "anon").erro === "sessao_invalida");
const L5 = q("select public.crm_briefing_gerar_link('" + BF2 + "', 14)", "dono");
q("update public.crm_briefing_links set expira = now() - interval '1 minute' where token_hash = public.crm_bf_hash('" + L5.token + "')");
t("link vencido recusado", q("select public.crm_briefing_abrir('" + L5.token + "')", "anon").erro === "link_vencido");
let ult;
for (let i = 0; i < 11; i++) ult = q("select public.crm_briefing_abrir('" + "1".repeat(64) + "')", "anon", "200.1.1.1");
t("10 tentativas erradas bloqueiam o IP", ult.erro === "muitas_tentativas", ult);
t("outro IP segue funcionando", q("select public.crm_briefing_abrir('" + "1".repeat(64) + "')", "anon", "200.1.1.2").erro === "link_invalido");
t("visitante não lê links nem sessões", !!q("select count(*) from public.crm_briefing_links", "anon").sqlerro && !!q("select count(*) from public.crm_briefing_sessoes", "anon").sqlerro);
t("visitante não chama funções internas", !!q("select public.crm_bf_hash('x')", "anon").sqlerro);

console.log("\n7. Modelo versionado");
t("modelo publicado não pode ser alterado", (q("update public.crm_briefing_modelos set estrutura='{}' where id='" + ids["site-comercial"] + "'", "dono").sqlerro || "").includes("modelo_publicado_imutavel"));
t("modelo em uso não pode ser apagado", !!q("delete from public.crm_briefing_modelos where id='" + ids["site-comercial"] + "'", "dono").sqlerro);
const v2 = q("insert into public.crm_briefing_modelos(chave,versao,nome,fase,estrutura) values ('site-comercial',2,'v2','comercial','{\"secoes\":[]}') returning to_json(id)", "dono");
t("rascunho v2 editável", q("update public.crm_briefing_modelos set estrutura='{\"secoes\":[{\"id\":\"a\",\"perguntas\":[]}]}' where id='" + v2 + "' returning 1", "dono") === 1);
t("v2 publicada", q("update public.crm_briefing_modelos set publicado=true where id='" + v2 + "' returning 1", "dono") === 1);
t("briefing enviado continua apontando para a v1", q("select m.versao from public.crm_briefings b join public.crm_briefing_modelos m on m.id=b.modelo_id where b.id='" + BF + "'", "dono") === 1);

console.log("\n8. Não afeta outros módulos");
t("tabelas de contratos e leads intactas", q("select count(*) from information_schema.columns where table_name in ('crm_contratos','crm_leads','crm_clientes')") > 0);

q("delete from public.crm_briefings; delete from public.crm_briefing_modelos; delete from public.crm_briefing_tentativas;");
console.log("\nResultado: " + ok + " ok, " + falha + " falha(s)");
process.exit(falha ? 1 : 0);
