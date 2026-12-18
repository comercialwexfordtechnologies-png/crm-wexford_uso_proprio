/* CRM Wexford | Módulo Briefings (operação interna).
   Usa a ponte window.WXCRM, que o index.html expõe depois de carregar.
   Dados: tabelas crm_briefing_* com RLS do dono; links pelas funções crm_briefing_gerar_link / revogar.
   Não altera contratos, propostas nem financeiro. */
(function () {
  "use strict";
  const B = window.WX_BRIEFING;
  const C = () => window.WXCRM;
  const $ = s => document.querySelector(s);
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const sp = (ts, so) => ts ? new Date(ts).toLocaleString("pt-BR", so ? { timeZone: "America/Sao_Paulo", dateStyle: "short" } : { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" }) : "—";
  const dBR = s => s ? String(s).slice(0, 10).split("-").reverse().join("/") : "—";
  const ST = [["rascunho", "Rascunho", "#8a95a3"], ["link_gerado", "Link gerado", "#5aa9ff"], ["enviado", "Enviado", "#a98bff"], ["em_preenchimento", "Em preenchimento", "#ffc35a"], ["recebido", "Recebido", "#2fe39c"], ["complementacao", "Complementação solicitada", "#ff8a3a"], ["aprovado", "Aprovado", "#33d6ff"], ["arquivado", "Arquivado", "#6b7690"]];
  const stN = k => (ST.find(s => s[0] === k) || [, k])[1], stC = k => (ST.find(s => s[0] === k) || [, , "#888"])[2];
  const PROJETOS = ["Site", "Landing page", "Loja virtual", "Site imobiliário", "CRM", "Chatbot", "Sistema", "Automação"];
  const MSG_PADRAO = "Olá, {nome}! Para planejarmos o site da {empresa}, preparamos algumas perguntas. Você pode salvar e continuar depois. Seu link é individual. {link}";

  const D = { bf: {}, modelos: [], notif: [], ok: false, erro: null };
  let tela = "lista", sel = null, filtro = { st: "ativos", q: "", fase: "", proj: "", resp: "", per: "tudo", cli: "" }, det = null, edModelo = null;

  // ---------- Carregamento ----------
  async function carregar() {
    const sb = C().sb();
    if (!sb) return;
    try {
      const [b, m, n] = await Promise.all([
        sb.from("crm_briefings").select("*"),
        sb.from("crm_briefing_modelos").select("*").order("chave").order("versao"),
        sb.from("crm_briefing_notificacoes").select("id,briefing_id,texto,criado_em").is("lida_em", null)
      ]);
      const er = [b, m, n].find(x => x.error);
      if (er) throw er.error;
      D.bf = {}; (b.data || []).forEach(x => D.bf[x.id] = x);
      D.modelos = m.data || []; D.notif = n.data || []; D.ok = true; D.erro = null;
      if (!D.modelos.length) await semear();
    } catch (e) {
      D.ok = false;
      D.erro = /relation|does not exist|schema cache|404/i.test(String(e.message || e.code || e)) ? "migracao" : String(e.message || e);
      console.error("briefings", e);
    }
    badge();
    if ((location.hash || "").slice(1) === "briefings") render();
  }
  async function semear() {
    const sb = C().sb();
    for (const m of B.modelos) {
      const { data, error } = await sb.from("crm_briefing_modelos").insert({ chave: m.chave, versao: 1, nome: m.nome, fase: m.fase, produto: m.produto, estrutura: m, publicado: true }).select("*").single();
      if (error) throw error;
      D.modelos.push(data);
    }
  }
  function badge() { const b = $("#navBf"); if (b) { b.hidden = !D.notif.length; b.textContent = D.notif.length; } }
  const modelo = id => D.modelos.find(m => m.id === id);
  const publicados = () => { const o = {}; D.modelos.filter(m => m.publicado && m.ativo).forEach(m => { if (!o[m.chave] || o[m.chave].versao < m.versao) o[m.chave] = m; }); return Object.values(o); };
  const ultimoPublicado = chave => publicados().find(m => m.chave === chave);
  const quem = x => { const S = C().S; const c = x.cliente_id && S.clientes[x.cliente_id], l = x.lead_id && S.leads[x.lead_id]; return c ? (c.empresa || c.contato) : l ? (l.empresa || l.nome) + " (lead)" : (x.respostas && x.respostas.empresa_nome) || "Sem cliente"; };
  async function evento(id, tipo, detalhe) { await C().sb().from("crm_briefing_eventos").insert({ briefing_id: id, tipo, detalhe: detalhe || null }); }
  async function atualizar(id, campos, ev) {
    const { data, error } = await C().sb().from("crm_briefings").update(campos).eq("id", id).select("*").single();
    if (error) { aviso("Não foi possível salvar: " + error.message, true); return null; }
    D.bf[id] = data; if (ev) await evento(id, ev[0], ev[1]); return data;
  }
  function aviso(t, ruim) { const n = $("#bfMsg"); if (n) { n.textContent = t; n.style.color = ruim ? "var(--bad)" : "var(--ok)"; n.hidden = false; clearTimeout(n._t); n._t = setTimeout(() => n.hidden = true, 6000); } }

  // ---------- Render principal ----------
  function render() {
    const box = $("#bfBox"); if (!box) return;
    if (!C().live()) { box.innerHTML = '<div class="card"><p>Os briefings precisam do banco ligado. Entre com seu login do CRM.</p></div>'; return; }
    if (D.erro === "migracao") { box.innerHTML = '<div class="card"><h3>Falta instalar o banco dos briefings</h3><p style="color:var(--mute)">Rode o arquivo <b>supabase/005_briefings.sql</b> no SQL Editor do Supabase (projeto do CRM). Depois recarregue esta página.</p></div>'; return; }
    if (D.erro) { box.innerHTML = '<div class="card"><p style="color:var(--bad)">Erro ao carregar briefings: ' + esc(D.erro) + '</p><button class="btn" id="bfRe">Tentar novamente</button></div>'; $("#bfRe").onclick = carregar; return; }
    if (!D.ok) { box.innerHTML = '<div class="card"><p>Carregando briefings…</p></div>'; return; }
    if (tela === "detalhe" && D.bf[sel]) return detalhe();
    if (tela === "modelos") return modelos();
    if (tela === "editor" && edModelo) return editor();
    lista();
  }

  // ---------- Lista ----------
  function lista() {
    const all = Object.values(D.bf), q = filtro.q.toLowerCase();
    const cont = k => all.filter(x => k === "ativos" ? x.status !== "arquivado" : x.status === k).length;
    const per = { "7": 7, "30": 30, "90": 90 }[filtro.per];
    let L = all.filter(x => filtro.st === "ativos" ? x.status !== "arquivado" : filtro.st === "todos" ? true : x.status === filtro.st)
      .filter(x => !q || (quem(x) + " " + x.projeto + " " + (x.respostas.empresa_nome || "")).toLowerCase().includes(q))
      .filter(x => !filtro.fase || x.fase === filtro.fase).filter(x => !filtro.proj || x.projeto === filtro.proj)
      .filter(x => !filtro.resp || (x.responsavel || "") === filtro.resp).filter(x => !filtro.cli || x.cliente_id === filtro.cli || x.lead_id === filtro.cli)
      .filter(x => !per || (Date.now() - new Date(x.criado_em)) / 864e5 <= per);
    L.sort((a, b) => String(b.ultima_atividade).localeCompare(String(a.ultima_atividade)));
    const resps = [...new Set(all.map(x => x.responsavel).filter(Boolean))], projs = [...new Set(all.map(x => x.projeto))];
    const nomeCli = filtro.cli && (C().S.clientes[filtro.cli] || C().S.leads[filtro.cli]);
    const kp = [["ativos", "Ativos"], ["em_preenchimento", "Em preenchimento"], ["recebido", "Recebidos"], ["complementacao", "Complementação"], ["aprovado", "Aprovados"]];
    $("#bfBox").innerHTML =
      (D.notif.length ? '<div class="card" style="border-color:rgba(47,227,156,.5);margin-bottom:12px"><b>Novidades</b><ul style="margin:6px 0 0;padding-left:18px">' + D.notif.map(n => '<li><button class="btn sm" data-abrir="' + esc(n.briefing_id) + '">' + esc(n.texto) + "</button> <span style=\"color:var(--mute);font-size:13px\">" + sp(n.criado_em) + "</span></li>").join("") + "</ul></div>" : "") +
      '<div class="grid" style="margin-bottom:12px">' + kp.map(([k, n]) => '<button class="card kpi" data-st="' + k + '" style="text-align:left;cursor:pointer' + (filtro.st === k ? ";box-shadow:var(--glow)" : "") + '" aria-pressed="' + (filtro.st === k) + '"><div class="t">' + n + '</div><div class="v">' + cont(k) + "</div></button>").join("") + "</div>" +
      (nomeCli ? '<div class="chips"><span class="chip on">Cliente: ' + esc(nomeCli.empresa || nomeCli.contato || nomeCli.nome) + '</span><button class="chip" data-limpacli>Mostrar todos</button></div>' : "") +
      '<div class="card" style="margin-bottom:12px"><div class="f2" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">' +
      '<label class="f">Buscar<input id="bfQ" value="' + esc(filtro.q) + '" placeholder="Cliente ou projeto"></label>' +
      '<label class="f">Status<select id="bfSt"><option value="ativos">Ativos</option><option value="todos">Todos</option>' + ST.map(s => '<option value="' + s[0] + '"' + (filtro.st === s[0] ? " selected" : "") + ">" + s[1] + "</option>").join("") + "</select></label>" +
      '<label class="f">Fase<select id="bfFase"><option value="">Todas</option><option value="comercial"' + (filtro.fase === "comercial" ? " selected" : "") + '>Comercial</option><option value="tecnico"' + (filtro.fase === "tecnico" ? " selected" : "") + ">Técnica</option></select></label>" +
      '<label class="f">Produto<select id="bfProj"><option value="">Todos</option>' + projs.map(p => '<option' + (filtro.proj === p ? " selected" : "") + ">" + esc(p) + "</option>").join("") + "</select></label>" +
      '<label class="f">Responsável<select id="bfResp"><option value="">Todos</option>' + resps.map(p => '<option' + (filtro.resp === p ? " selected" : "") + ">" + esc(p) + "</option>").join("") + "</select></label>" +
      '<label class="f">Criados<select id="bfPer">' + [["tudo", "Qualquer data"], ["7", "Últimos 7 dias"], ["30", "Últimos 30 dias"], ["90", "Últimos 90 dias"]].map(p => '<option value="' + p[0] + '"' + (filtro.per === p[0] ? " selected" : "") + ">" + p[1] + "</option>").join("") + "</select></label></div></div>" +
      (L.length ? '<div class="scroll"><table class="stack"><thead><tr><th>Cliente</th><th>Projeto</th><th>Fase</th><th>Status</th><th>Progresso</th><th>Última atividade</th><th>Prazo</th><th>Ações</th></tr></thead><tbody>' + L.map(x => "<tr><td><b>" + esc(quem(x)) + "</b></td><td>" + esc(x.projeto) + "</td><td>" + (x.fase === "tecnico" ? "Técnica" : "Comercial") + '</td><td><span class="tag" style="background:' + stC(x.status) + '22;color:' + stC(x.status) + '">' + esc(stN(x.status)) + '</span></td><td><div class="bfbar" role="progressbar" aria-valuenow="' + x.progresso + '" aria-valuemin="0" aria-valuemax="100" aria-label="Progresso"><i style="width:' + x.progresso + '%"></i></div><small>' + x.progresso + "%</small></td><td>" + sp(x.ultima_atividade) + "</td><td>" + dBR(x.prazo) + '</td><td><button class="btn sm pri" data-abrir="' + esc(x.id) + '">Abrir</button></td></tr>').join("") + "</tbody></table></div>" : '<div class="card"><p style="color:var(--mute)">Nenhum briefing por aqui.' + (all.length ? " Ajuste os filtros." : " Crie o primeiro em “+ Novo briefing”.") + "</p></div>");
    const bx = $("#bfBox");
    bx.querySelectorAll("[data-st]").forEach(b => b.onclick = () => { filtro.st = b.dataset.st; lista(); });
    bx.querySelectorAll("[data-abrir]").forEach(b => b.onclick = () => abrir(b.dataset.abrir));
    const lc = bx.querySelector("[data-limpacli]"); if (lc) lc.onclick = () => { filtro.cli = ""; lista(); };
    $("#bfQ").oninput = e => { filtro.q = e.target.value; const p = e.target.selectionStart; lista(); const i = $("#bfQ"); i.focus(); i.setSelectionRange(p, p); };
    [["bfSt", "st"], ["bfFase", "fase"], ["bfProj", "proj"], ["bfResp", "resp"], ["bfPer", "per"]].forEach(([id, k]) => $("#" + id).onchange = e => { filtro[k] = e.target.value; lista(); });
    if (filtro.st === "ativos" || filtro.st === "todos") $("#bfSt").value = filtro.st;
  }

  // ---------- Novo briefing ----------
  function novo(pre) {
    pre = pre || {};
    const S = C().S, pubs = publicados();
    if (!pubs.length) return aviso("Nenhum modelo publicado.", true);
    const clis = Object.values(S.clientes).sort((a, b) => (a.empresa || a.contato || "").localeCompare(b.empresa || b.contato || ""));
    const leads = Object.values(S.leads).filter(l => l.status !== "convertido" && l.status !== "descartado");
    C().small("Novo briefing",
      '<label class="f" style="grid-column:1/-1">Cliente ou lead<select name="quem" required><option value="">Escolha…</option><optgroup label="Clientes">' + clis.map(c => '<option value="c:' + esc(c.id) + '"' + (pre.cli === c.id ? " selected" : "") + ">" + esc(c.empresa || c.contato) + "</option>").join("") + '</optgroup><optgroup label="Leads">' + leads.map(l => '<option value="l:' + esc(l.id) + '"' + (pre.lead === l.id ? " selected" : "") + ">" + esc(l.empresa || l.nome) + "</option>").join("") + "</optgroup></select></label>" +
      '<label class="f">Projeto<select name="projeto">' + PROJETOS.map(p => "<option>" + p + "</option>").join("") + "</select></label>" +
      '<label class="f">Responsável na Wexford<input name="responsavel" maxlength="60" value="' + esc(localStorage.getItem("wx-bf-resp") || "") + '"></label>' +
      '<label class="f" style="grid-column:1/-1">Modelo<select name="modelo">' + pubs.map(m => '<option value="' + m.id + '">' + esc(m.nome) + " · v" + m.versao + (m.fase === "tecnico" ? " (já fechou: começa na fase técnica)" : "") + "</option>").join("") + "</select></label>" +
      '<label class="f">Prazo para responder (opcional)<input name="prazo" type="date"></label>' +
      '<fieldset class="f" style="grid-column:1/-1"><legend>Já preencher para o cliente (ele pode corrigir)</legend><div class="checks"><label><input type="checkbox" name="pre" value="empresa_nome" checked>Nome da empresa</label><label><input type="checkbox" name="pre" value="responsavel_nome" checked>Nome do contato</label><label><input type="checkbox" name="pre" value="contato" checked>WhatsApp e e-mail</label><label><input type="checkbox" name="pre" value="site_atual">Site atual</label></div><small style="color:var(--mute)">Notas, valores e dados internos nunca vão para o formulário.</small></fieldset>',
      async f => {
        const [t, id] = f.quem.value.split(":"), m = modelo(f.modelo.value), o = t === "c" ? S.clientes[id] : S.leads[id];
        if (!o || !m) return;
        try { localStorage.setItem("wx-bf-resp", f.responsavel.value.trim()); } catch (e) { }
        const pf = [...f.querySelectorAll("[name=pre]:checked")].map(x => x.value), R = {};
        if (pf.includes("empresa_nome") && (o.empresa || o.nome)) R.empresa_nome = o.empresa || o.nome;
        if (pf.includes("responsavel_nome") && (o.contato || o.nome)) R.responsavel_nome = o.contato || o.nome;
        if (pf.includes("contato") && (o.whats || o.email)) R.contato = { whats: o.whats || "", email: o.email || "" };
        if (pf.includes("site_atual") && o.site && m.estrutura.secoes.some(s => s.perguntas.some(q => q.id === "site_atual"))) R.site_atual = o.site;
        const novoId = "bf" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        const { data, error } = await C().sb().from("crm_briefings").insert({ id: novoId, cliente_id: t === "c" ? id : null, lead_id: t === "l" ? id : null, projeto: f.projeto.value, responsavel: f.responsavel.value.trim() || null, modelo_id: m.id, fase: m.fase, prazo: f.prazo.value || null, respostas: R }).select("*").single();
        if (error) return aviso("Não foi possível criar: " + error.message, true);
        D.bf[data.id] = data; await evento(data.id, "criado", { modelo: m.chave + " v" + m.versao }); abrir(data.id);
      });
    if (pre.cli || pre.lead) { const s = $("#dSmB [name=quem]"); if (s) s.value = (pre.cli ? "c:" + pre.cli : "l:" + pre.lead); }
  }

  // ---------- Detalhe ----------
  async function abrir(id) {
    sel = id; tela = "detalhe"; det = null;
    if (location.hash !== "#briefings") location.hash = "briefings"; else render();
    const sb = C().sb();
    const [n, e, r, l, b] = await Promise.all([
      sb.from("crm_briefing_notas").select("*").eq("briefing_id", id).order("criado_em"),
      sb.from("crm_briefing_eventos").select("*").eq("briefing_id", id).order("criado_em"),
      sb.from("crm_briefing_revisoes").select("id,rodada,versao,modelo_id,respostas,motivo,criado_em").eq("briefing_id", id).order("rodada"),
      sb.from("crm_briefing_links").select("id,escopo,campos,expira,revogado_em,motivo_revogacao,primeiro_acesso_em,criado_em").eq("briefing_id", id).order("criado_em", { ascending: false }).limit(1),
      sb.from("crm_briefings").select("*").eq("id", id).maybeSingle()
    ]);
    if (sel !== id) return;
    if (b.data) D.bf[id] = b.data;
    det = { notas: n.data || [], eventos: e.data || [], revisoes: r.data || [], link: (l.data || [])[0] || null, ver: null };
    const lidas = D.notif.filter(x => x.briefing_id === id);
    if (lidas.length) { await sb.from("crm_briefing_notificacoes").update({ lida_em: new Date().toISOString() }).eq("briefing_id", id).is("lida_em", null); D.notif = D.notif.filter(x => x.briefing_id !== id); badge(); }
    render();
  }
  function linkInfo(x) {
    const k = det && det.link;
    if (!k) return '<span style="color:var(--mute)">Nenhum link gerado.</span>';
    const venc = new Date(k.expira) <= new Date();
    const st = k.revogado_em ? (k.motivo_revogacao === "enviado" ? "encerrado após o envio" : k.motivo_revogacao === "substituido" ? "substituído" : "revogado") : venc ? "vencido" : "ativo até " + sp(k.expira);
    return "Link " + (k.escopo === "complemento" ? "de complementação " : "") + "<b>" + st + "</b> · gerado em " + sp(k.criado_em) + (k.primeiro_acesso_em ? " · primeiro acesso " + sp(k.primeiro_acesso_em) : " · ainda não foi aberto") + (x.envio_manual_em ? " · marcado como enviado em " + sp(x.envio_manual_em) : "");
  }
  const linkAtivo = () => det && det.link && !det.link.revogado_em && new Date(det.link.expira) > new Date();
  function pendencias(x, m) {
    const R = x.respostas || {}, p = [];
    B.visiveis(m.estrutura, R).forEach(s => s.perguntas.forEach(q => {
      const v = R[q.id];
      if (q.obrigatorio && B.vazio(v)) p.push("Sem resposta: " + q.rotulo);
      if (v === "orientacao" || (Array.isArray(v) && v.includes("orientacao")) || (v && typeof v === "object" && v.orientacao)) p.push("Pediu orientação: " + q.rotulo);
      if (q.tipo === "materiais" && v) Object.entries(v).forEach(([k, y]) => { if (y.modo === "depois") p.push("Material a receber: " + B.rot(q, k) + (y.prazo ? " até " + dBR(y.prazo) : "")); if (y.modo === "producao") p.push("Material a produzir: " + B.rot(q, k)); });
      if (q.tipo === "recursos" && v && v.sel) v.sel.forEach(k => { if (!v.prio || !v.prio[k]) p.push("Prioridade não definida: " + B.rot(q, k)); });
      if (q.tipo === "galeria" && v && v.recomendacao) p.push("Estilo visual: quer recomendação da Wexford");
    }));
    return p;
  }
  function respostasHTML(m, R, op) {
    return B.visiveis(m.estrutura, R).map(s => { const it = s.perguntas.map(q => [q, B.texto(q, R[q.id], op)]).filter(i => i[1]); return '<div class="bfsec"><h4>' + esc(s.titulo) + "</h4>" + (it.length ? "<dl>" + it.map(([q, t]) => "<dt>" + esc(q.rotulo) + "</dt><dd>" + esc(t) + "</dd>").join("") + "</dl>" : '<p style="color:var(--mute);margin:0">Sem respostas.</p>') + "</div>"; }).join("");
  }
  function resumo(x, m) {
    const R = x.respostas || {}, all = m.estrutura.secoes.flatMap(s => s.perguntas), qq = id => all.find(q => q.id === id), t = id => qq(id) ? B.texto(qq(id), R[id]) : "";
    return [["Empresa", t("empresa_nome")], ["Segmento", t("segmento")], ["Oferta", t("oferta")], ["Público", t("publico")], ["Diferencial", t("diferencial")], ["Objetivo", t("objetivo")], ["Ação principal", t("acao_principal")], ["Tipo de site", t("tipo_site")], ["Páginas", t("paginas")], ["Recursos", t("recursos")], ["Estilo", t("estilo")], ["Cores", t("cores")], ["Data desejada", t("data_desejada")]].filter(i => i[1]);
  }
  function gerarChecklist(x, m) {
    const R = x.respostas || {}, all = m.estrutura.secoes.flatMap(s => s.perguntas), qq = id => all.find(q => q.id === id), it = [];
    const pg = R.paginas, rc = R.recursos, mt = R.materiais;
    if (pg && pg.sel) pg.sel.forEach(k => it.push({ g: "Páginas", t: B.pgNome(qq("paginas"), k) + (pg.principal === k ? " (principal)" : "") }));
    if (R.acao_principal) it.push({ g: "Conversão", t: "Ação principal: " + B.rot(qq("acao_principal"), R.acao_principal) + (R.destino_botao ? " → " + R.destino_botao : "") });
    if (mt) Object.entries(mt).forEach(([k, y]) => { if (y.modo && y.modo !== "na") it.push({ g: "Materiais", t: B.rot(qq("materiais"), k) + ": " + ({ link: "recebido por link", depois: "aguardando envio", producao: "produzir" }[y.modo]) + (y.resp ? " · resp.: " + y.resp : "") + (y.prazo ? " · até " + dBR(y.prazo) : "") }); });
    if (rc && rc.sel) rc.sel.forEach(k => { const p = rc.prio && rc.prio[k], d = rc.det && rc.det[k]; it.push({ g: p === "essencial" || !p ? "Integrações e recursos" : "Fora do escopo a confirmar", t: B.rot(qq("recursos"), k) + (p ? " (" + B.PRIO[p] + ")" : "") + (d && (d.ferramenta || d.resultado) ? " — " + [d.ferramenta, d.resultado].filter(Boolean).join(": ") : "") }); });
    if (x.responsavel) it.push({ g: "Responsáveis", t: "Wexford: " + x.responsavel });
    if (R.aprovador_final) it.push({ g: "Responsáveis", t: "Aprovação do cliente: " + R.aprovador_final });
    return it.map((i, n) => ({ ...i, id: n, feito: false }));
  }
  function promptSite(x, m) {
    const r = resumo(x, m), R = x.respostas || {}, all = m.estrutura.secoes.flatMap(s => s.perguntas);
    const extras = ["dados_publicos", "regioes", "cidade", "prova", "buscas_google", "inspiracoes", "evitar", "fundo", "movimento", "textos", "banco_imagens", "imagens_ia"].map(id => { const q = all.find(z => z.id === id); return q && B.texto(q, R[id]) ? "- " + q.rotulo + ": " + B.texto(q, R[id]).replace(/\n/g, "; ") : ""; }).filter(Boolean);
    const duv = pendencias(x, m);
    return "Crie o site descrito abaixo. Use somente as informações fornecidas: não invente depoimentos, resultados, números ou certificações.\n\n## Fatos do briefing\n" + r.map(([k, v]) => "- " + k + ": " + v.replace(/\n/g, "; ")).join("\n") + (extras.length ? "\n" + extras.join("\n") : "") + "\n\n## Dúvidas em aberto (não decidir sozinho)\n" + (duv.length ? duv.map(d => "- " + d).join("\n") : "- Nenhuma") + "\n\n## Requisitos\n- Mobile first, acessível (contraste, foco visível, alvos de 44 px), rápido.\n- Referências servem de inspiração: o desenho deve ser original.\n- Texto em português do Brasil.";
  }
  function detalhe() {
    const x = D.bf[sel], m = modelo(x.modelo_id), R = x.respostas || {};
    if (!m) return;
    const pend = pendencias(x, m), res = resumo(x, m), orig = x.origem_id && D.bf[x.origem_id];
    const filhos = Object.values(D.bf).filter(y => y.origem_id === x.id);
    const podeLink = !["recebido", "aprovado", "arquivado"].includes(x.status);
    const rv = det && det.ver != null ? det.revisoes.find(r => r.rodada === det.ver) : null;
    $("#bfBox").innerHTML =
      '<div class="dact" style="justify-content:flex-start;margin:0 0 12px"><button class="btn sm" id="bfVoltar">← Briefings</button></div>' +
      '<div class="card"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start"><div><div style="color:var(--mute);font-size:13px">' + (x.fase === "tecnico" ? "Fase técnica" : "Fase comercial") + " · " + esc(m.nome) + " v" + m.versao + (x.rodada ? " · rodada " + x.rodada : "") + '</div><h2 style="margin:4px 0">' + esc(quem(x)) + " · " + esc(x.projeto) + '</h2><span class="tag" style="background:' + stC(x.status) + "22;color:" + stC(x.status) + '">' + esc(stN(x.status)) + "</span>" + (x.responsavel ? ' <span style="color:var(--mute);font-size:13px">Responsável: ' + esc(x.responsavel) + "</span>" : "") + (x.prazo ? ' <span style="color:var(--mute);font-size:13px">· Prazo: ' + dBR(x.prazo) + "</span>" : "") + (x.enviado_em ? ' <span style="color:var(--mute);font-size:13px">· Recebido em ' + sp(x.enviado_em) + "</span>" : "") + '</div><div style="text-align:right"><div class="bfbar" style="width:160px"><i style="width:' + x.progresso + '%"></i></div><small style="color:var(--mute)">' + x.progresso + "% · " + (x.etapa ? "última etapa: " + esc(x.etapa) : "não iniciado") + "</small></div></div>" +
      (orig ? '<p style="margin:10px 0 0;font-size:14px">Veio do briefing comercial <button class="btn sm" data-abrir="' + esc(orig.id) + '">abrir original</button></p>' : "") + (filhos.length ? '<p style="margin:10px 0 0;font-size:14px">Fase técnica criada: ' + filhos.map(f => '<button class="btn sm" data-abrir="' + esc(f.id) + '">' + esc(stN(f.status)) + "</button>").join(" ") + "</p>" : "") +
      '<p id="bfMsg" role="status" hidden style="margin:10px 0 0;font-weight:600"></p>' +
      '<div class="dact" style="justify-content:flex-start;flex-wrap:wrap;margin-top:12px">' +
      '<button class="btn sm" id="bfPrev">Prévia do formulário</button>' +
      (podeLink ? '<button class="btn sm pri" id="bfLink">' + (det && det.link ? "Renovar link" : "Gerar link") + "</button>" : "") +
      (linkAtivo() && x.status === "link_gerado" ? '<button class="btn sm" id="bfManual">Marcar como enviado ao cliente</button>' : "") +
      (linkAtivo() ? '<button class="btn sm dan" id="bfRevogar">Revogar link</button>' : "") +
      (x.status === "recebido" ? '<button class="btn sm" id="bfCompl">Solicitar complementação</button><button class="btn sm pri" id="bfAprovar">Aprovar para produção</button>' : "") +
      (x.fase === "comercial" && ["recebido", "aprovado"].includes(x.status) && !filhos.length ? '<button class="btn sm pri" id="bfTec">Cliente fechou: criar fase técnica</button>' : "") +
      '<button class="btn sm" id="bfPdf">PDF</button><button class="btn sm" id="bfDup">Duplicar estrutura</button>' +
      (x.status === "arquivado" ? '<button class="btn sm" id="bfDesarq">Desarquivar</button>' : '<button class="btn sm dan" id="bfArq">Arquivar</button>') +
      "</div><p style=\"font-size:13px;color:var(--mute);margin:10px 0 0\">" + (det ? linkInfo(x) : "Carregando link…") + "</p></div>" +
      '<div class="bfgrid"><div>' +
      (res.length ? '<div class="card"><h3>Resumo</h3><dl class="bfdl">' + res.map(([k, v]) => "<dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd>").join("") + "</dl></div>" : "") +
      '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h3>' + (rv ? "Respostas da rodada " + rv.rodada + " (" + sp(rv.criado_em) + ")" : "Respostas por seção") + "</h3>" + (det && det.revisoes.length ? '<select id="bfVer" aria-label="Versão"><option value="">Versão atual</option>' + det.revisoes.map(r => '<option value="' + r.rodada + '"' + (rv && rv.rodada === r.rodada ? " selected" : "") + ">Rodada " + r.rodada + " · " + (r.motivo === "complemento" ? "complemento" : "envio") + " · " + sp(r.criado_em, 1) + "</option>").join("") + "</select>" : "") + "</div>" + respostasHTML(rv ? (modelo(rv.modelo_id) || m) : m, rv ? rv.respostas : R) + "</div>" +
      (x.checklist ? '<div class="card"><h3>Checklist de produção</h3>' + [...new Set(x.checklist.map(i => i.g))].map(g => "<h4 style=\"margin:12px 0 6px\">" + esc(g) + "</h4>" + x.checklist.filter(i => i.g === g).map(i => '<label class="bfck"><input type="checkbox" data-ck="' + i.id + '"' + (i.feito ? " checked" : "") + "> " + esc(i.t) + "</label>").join("")).join("") + "</div>" : "") +
      '</div><div>' +
      '<div class="card"><h3>Pendências para análise</h3>' + (pend.length ? "<ul class=\"bful\">" + pend.map(p => "<li>" + esc(p) + "</li>").join("") + "</ul>" : '<p style="color:var(--mute);margin:0">Nenhuma.</p>') + "</div>" +
      '<div class="card"><h3>Análise</h3><button class="btn sm" disabled title="Desativada">Analisar briefing com IA</button><p style="font-size:13px;color:var(--mute)">Desativada: precisa de um provedor de IA configurado e da sua autorização. O resumo, as pendências e o prompt abaixo são montados sem IA, só com as respostas.</p><button class="btn sm" id="bfPrompt">Copiar prompt do site</button></div>' +
      '<div class="card"><h3>Notas privadas</h3><p style="font-size:13px;color:var(--mute);margin:0 0 8px">Só você vê. Nunca vão para o cliente nem para o PDF.</p>' + (det ? det.notas.map(n => '<div class="bfnota"><small>' + sp(n.criado_em) + "</small><div>" + esc(n.texto) + "</div></div>").join("") : "") + '<textarea id="bfNota" rows="3" maxlength="5000" placeholder="Escreva uma nota" style="width:100%;margin-top:8px"></textarea><button class="btn sm" id="bfNotaB" style="margin-top:6px">Salvar nota</button></div>' +
      '<div class="card"><h3>Histórico</h3>' + (det ? '<ul class="bful">' + det.eventos.slice().reverse().map(e => "<li><b>" + esc(EVN[e.tipo] || e.tipo) + "</b> · " + sp(e.criado_em) + "</li>").join("") + "</ul>" : "Carregando…") + "</div>" +
      "</div></div>";
    ligarDetalhe(x, m);
  }
  const EVN = { criado: "Criado", link_gerado: "Link gerado", link_revogado: "Link revogado", envio_manual: "Marcado como enviado", preenchimento_iniciado: "Cliente começou a preencher", recebido: "Briefing recebido", complementacao_solicitada: "Complementação solicitada", aprovado: "Aprovado para produção", arquivado: "Arquivado", desarquivado: "Desarquivado", fase_tecnica: "Fase técnica criada", duplicado: "Estrutura duplicada", nota: "Nota adicionada" };

  function ligarDetalhe(x, m) {
    const bx = $("#bfBox"), on = (id, f) => { const e = $("#" + id); if (e) e.onclick = f; };
    on("bfVoltar", () => { tela = "lista"; sel = null; render(); });
    bx.querySelectorAll("[data-abrir]").forEach(b => b.onclick = () => abrir(b.dataset.abrir));
    const vs = $("#bfVer"); if (vs) vs.onchange = () => { det.ver = vs.value ? +vs.value : null; detalhe(); };
    on("bfPrev", () => previa(x, m));
    on("bfLink", () => gerarLink(x));
    on("bfManual", async () => { if (await atualizar(x.id, { status: x.status === "link_gerado" ? "enviado" : x.status, envio_manual_em: new Date().toISOString() }, ["envio_manual"])) { await abrir(x.id); aviso("Marcado como enviado."); } });
    on("bfRevogar", () => confirmar("Revogar o link?", "O cliente não conseguirá mais abrir este link. As respostas salvas continuam guardadas.", async () => { const { data, error } = await C().sb().rpc("crm_briefing_revogar", { p_briefing: x.id }); if (error || data.erro) return aviso("Não foi possível revogar.", true); await abrir(x.id); aviso("Link revogado."); }));
    on("bfCompl", () => complementar(x, m));
    on("bfAprovar", () => confirmar("Aprovar para produção?", "O briefing fica liberado para produção e geramos o checklist com páginas, ação principal, materiais, responsáveis, integrações e itens fora do escopo a confirmar. Contrato, preço e prazo não mudam.", async () => { if (await atualizar(x.id, { status: "aprovado", aprovado_em: new Date().toISOString(), checklist: gerarChecklist(x, m) }, ["aprovado"])) { await abrir(x.id); aviso("Aprovado. Checklist gerado."); } }));
    on("bfTec", () => faseTecnica(x, m));
    on("bfPdf", () => pdf(x, m));
    on("bfDup", async () => { const novoId = "bf" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); const { data, error } = await C().sb().from("crm_briefings").insert({ id: novoId, cliente_id: x.cliente_id, lead_id: x.lead_id, projeto: x.projeto, responsavel: x.responsavel, modelo_id: (ultimoPublicado(m.chave) || m).id, fase: x.fase, respostas: {} }).select("*").single(); if (error) return aviso("Não foi possível duplicar: " + error.message, true); D.bf[data.id] = data; await evento(data.id, "duplicado", { de: x.id }); abrir(data.id); });
    on("bfArq", () => confirmar("Arquivar este briefing?", "O link ativo será revogado. Você pode desarquivar depois.", async () => { await C().sb().rpc("crm_briefing_revogar", { p_briefing: x.id }); if (await atualizar(x.id, { status: "arquivado" }, ["arquivado"])) abrir(x.id); }));
    on("bfDesarq", async () => { if (await atualizar(x.id, { status: x.aprovado_em ? "aprovado" : x.enviado_em ? "recebido" : "rascunho" }, ["desarquivado"])) abrir(x.id); });
    on("bfPrompt", async () => { const t = promptSite(x, m); try { await navigator.clipboard.writeText(t); aviso("Prompt copiado. Revise antes de usar."); } catch (e) { janelaTexto("Prompt do site", t); } });
    on("bfNotaB", async () => { const t = $("#bfNota").value.trim(); if (!t) return; const { error } = await C().sb().from("crm_briefing_notas").insert({ briefing_id: x.id, texto: t }); if (error) return aviso("Não foi possível salvar a nota.", true); await evento(x.id, "nota"); abrir(x.id); });
    bx.querySelectorAll("[data-ck]").forEach(c => c.onchange = async () => { const ck = x.checklist.map(i => i.id === +c.dataset.ck ? { ...i, feito: c.checked } : i); await atualizar(x.id, { checklist: ck }); });
  }

  // ---------- Diálogo próprio ----------
  function dlg(titulo, html) {
    let d = $("#dBf");
    if (!d) { d = document.createElement("dialog"); d.id = "dBf"; d.setAttribute("aria-labelledby", "dBfT"); document.body.appendChild(d); }
    d.innerHTML = '<div style="padding:20px"><h2 id="dBfT">' + esc(titulo) + "</h2>" + html + '<div class="dact"><button type="button" class="btn" id="dBfX">Fechar</button></div></div>';
    $("#dBfX").onclick = () => d.close(); d.showModal(); return d;
  }
  function confirmar(t, txt, sim) { const d = dlg(t, '<p style="color:var(--mute)">' + esc(txt) + '</p><button class="btn pri" id="dBfOk" type="button">Confirmar</button>'); $("#dBfOk").onclick = () => { d.close(); sim(); }; }
  function janelaTexto(t, txt) { dlg(t, '<textarea readonly rows="14" style="width:100%">' + esc(txt) + "</textarea>"); }

  async function gerarLink(x) {
    const renovar = !!(det && det.link && !det.link.revogado_em);
    const d = dlg(renovar ? "Renovar link" : "Gerar link", (renovar ? '<p style="color:var(--warn)">O link atual deixará de funcionar. As respostas já salvas continuam valendo.</p>' : "") + '<label class="f">Validade<select id="lkDias"><option value="7">7 dias</option><option value="14" selected>14 dias</option><option value="30">30 dias</option><option value="60">60 dias</option></select></label><button class="btn pri" id="lkOk" type="button" style="margin-top:10px">' + (renovar ? "Invalidar o atual e gerar novo" : "Gerar link") + "</button>");
    $("#lkOk").onclick = async () => {
      $("#lkOk").disabled = true;
      const { data, error } = await C().sb().rpc("crm_briefing_gerar_link", { p_briefing: x.id, p_dias: +$("#lkDias").value, p_campos: null, p_comentario: null });
      if (error || !data || data.erro) { $("#lkOk").disabled = false; return aviso("Não foi possível gerar: " + (error ? error.message : data && data.erro), true); }
      d.close(); await abrir(x.id); compartilhar(D.bf[x.id], data.token, data.expira);
    };
  }
  const urlBriefing = tk => location.origin + location.pathname.replace(/[^/]*$/, "") + "briefing/" + tk;
  function compartilhar(x, token, expira) {
    const S = C().S, c = (x.cliente_id && S.clientes[x.cliente_id]) || (x.lead_id && S.leads[x.lead_id]) || {}, R = x.respostas || {};
    const url = urlBriefing(token), nome = (R.responsavel_nome || c.contato || c.nome || "").split(" ")[0], emp = R.empresa_nome || c.empresa || c.nome || "";
    const msg = MSG_PADRAO.replace("{nome}", nome || "tudo bem").replace("{empresa}", emp || "sua empresa").replace("{link}", url);
    dlg("Link gerado", '<p style="color:var(--mute);font-size:14px">Este é o único momento em que o link completo aparece. Válido até ' + sp(expira) + '. Copiar o link não marca como enviado.</p><label class="f">Link<input id="shUrl" readonly value="' + esc(url) + '"></label><label class="f" style="margin-top:8px">Mensagem (edite se quiser)<textarea id="shMsg" rows="5">' + esc(msg) + '</textarea></label><div class="dact" style="justify-content:flex-start;flex-wrap:wrap"><button class="btn sm" id="shCopy" type="button">Copiar link</button><button class="btn sm wa" id="shWa" type="button">Abrir no WhatsApp</button><button class="btn sm" id="shMail" type="button">Abrir no e-mail</button><button class="btn sm pri" id="shMan" type="button">Marcar como enviado</button></div><p id="shSt" style="font-size:13px;color:var(--mute)"></p>');
    const w = C().waLink(c.whats || (R.contato && R.contato.whats));
    $("#shCopy").onclick = async () => { try { await navigator.clipboard.writeText($("#shUrl").value); $("#shSt").textContent = "Link copiado."; } catch (e) { $("#shUrl").select(); $("#shSt").textContent = "Selecionado: use Ctrl+C."; } };
    $("#shWa").onclick = () => window.open((w || "https://wa.me/") + "?text=" + encodeURIComponent($("#shMsg").value), "_blank", "noopener,noreferrer");
    $("#shMail").onclick = () => { const em = c.email || (R.contato && R.contato.email) || ""; location.href = "mailto:" + encodeURIComponent(em) + "?subject=" + encodeURIComponent("Briefing do seu projeto · Wexford") + "&body=" + encodeURIComponent($("#shMsg").value); };
    $("#shMan").onclick = async () => { const y = D.bf[x.id]; if (await atualizar(x.id, { status: y.status === "link_gerado" ? "enviado" : y.status, envio_manual_em: new Date().toISOString() }, ["envio_manual"])) { $("#dBf").close(); abrir(x.id); } };
  }
  function complementar(x, m) {
    const qs = B.visiveis(m.estrutura, x.respostas || {}).flatMap(s => s.perguntas.map(q => [s, q]));
    const d = dlg("Solicitar complementação", '<p style="color:var(--mute);font-size:14px">Marque o que o cliente deve completar. Ele verá só esses campos, com um novo link. A versão enviada fica guardada.</p><div style="max-height:40vh;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:8px">' + qs.map(([s, q]) => '<label class="bfck"><input type="checkbox" data-cq="' + esc(q.id) + '"> <small style="color:var(--mute)">' + esc(s.titulo) + ":</small> " + esc(q.rotulo) + "</label>").join("") + '</div><label class="f" style="margin-top:10px">Comentário para o cliente (ele verá)<textarea id="cpCom" rows="3" maxlength="2000" placeholder="Ex.: pode detalhar quais serviços quer destacar?"></textarea></label><label class="f">Validade<select id="cpDias"><option value="7" selected>7 dias</option><option value="14">14 dias</option></select></label><button class="btn pri" id="cpOk" type="button" style="margin-top:10px">Gerar link de complementação</button><p id="cpSt" style="color:var(--bad);font-size:14px"></p>');
    $("#cpOk").onclick = async () => {
      const campos = [...d.querySelectorAll("[data-cq]:checked")].map(c => c.dataset.cq);
      if (!campos.length) return $("#cpSt").textContent = "Marque pelo menos uma pergunta.";
      const { data, error } = await C().sb().rpc("crm_briefing_gerar_link", { p_briefing: x.id, p_dias: +$("#cpDias").value, p_campos: campos, p_comentario: $("#cpCom").value.trim() || null });
      if (error || data.erro) return $("#cpSt").textContent = "Não foi possível: " + (error ? error.message : data.erro);
      d.close(); await abrir(x.id); compartilhar(D.bf[x.id], data.token, data.expira);
    };
  }
  async function faseTecnica(x, mc) {
    const mt = ultimoPublicado("site-tecnico") || publicados().find(m => m.fase === "tecnico");
    if (!mt) return aviso("Publique um modelo técnico primeiro.", true);
    const ids = new Set(mt.estrutura.secoes.flatMap(s => s.perguntas.map(q => q.id + ":" + q.tipo)));
    const tipo = new Map(mc.estrutura.secoes.flatMap(s => s.perguntas.map(q => [q.id, q.tipo])));
    const R = {};
    Object.entries(x.respostas || {}).forEach(([k, v]) => { if (ids.has(k + ":" + tipo.get(k)) && !B.vazio(v)) R[k] = JSON.parse(JSON.stringify(v)); });
    const novoId = "bf" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const { data, error } = await C().sb().from("crm_briefings").insert({ id: novoId, cliente_id: x.cliente_id, lead_id: x.lead_id, projeto: x.projeto, responsavel: x.responsavel, modelo_id: mt.id, fase: "tecnico", origem_id: x.id, respostas: R }).select("*").single();
    if (error) return aviso("Não foi possível criar: " + error.message, true);
    D.bf[data.id] = data;
    await evento(data.id, "criado", { origem: x.id, copiadas: Object.keys(R) }); await evento(x.id, "fase_tecnica", { novo: data.id });
    abrir(data.id);
  }
  function previa(x, m) {
    const w = C().S.config.wex || {};
    try { localStorage.setItem("wxbf-previa", JSON.stringify({ ok: true, briefing: { id: "previa-" + x.id, projeto: x.projeto, fase: x.fase, status: "rascunho", versao: 1, respostas: x.status === "complementacao" ? x.respostas : x.respostas, etapa: null, progresso: 0, escopo: "completo", campos: null, comentario: null, expira: new Date(Date.now() + 864e5).toISOString() }, modelo: { nome: m.nome, versao: m.versao, estrutura: m.estrutura }, empresa: { nome: w.nome || "Wexford Technologies", email: w.email || "", whats: w.whats || "", privacidade: w.privacidade || null } })); } catch (e) { return aviso("Não foi possível abrir a prévia.", true); }
    window.open(location.pathname.replace(/[^/]*$/, "") + "briefing.html?previa=1", "_blank", "noopener");
  }
  function pdf(x, m) {
    const w = C().S.config.wex || {}, R = x.respostas || {};
    const html = '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Briefing · ' + esc(quem(x)) + '</title><style>body{font:13px/1.5 Arial,sans-serif;color:#111;max-width:800px;margin:24px auto;padding:0 18px}header{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #1660e6;padding-bottom:10px;margin-bottom:14px}header b{font:800 20px Arial;letter-spacing:.06em}h1{font-size:20px;margin:0 0 4px}h4{font-size:15px;margin:18px 0 6px;color:#1660e6;border-bottom:1px solid #ccd;padding-bottom:3px}dt{font-weight:bold;margin-top:6px}dd{margin:0 0 4px;white-space:pre-wrap}.m{color:#555;font-size:12px}@media print{button{display:none}}</style></head><body><header><div><b>WEXFORD</b><div class="m">' + esc(w.nome || "Wexford Technologies") + '</div></div><div class="m" style="text-align:right">Gerado em ' + sp(new Date().toISOString()) + "<br>Modelo " + esc(m.nome) + " v" + m.versao + (x.rodada ? " · rodada " + x.rodada : "") + "</div></header><h1>Briefing · " + esc(quem(x)) + '</h1><p class="m">Projeto: ' + esc(x.projeto) + " · Fase " + (x.fase === "tecnico" ? "técnica" : "comercial") + " · " + esc(stN(x.status)) + (x.enviado_em ? " · recebido em " + sp(x.enviado_em) : "") + "</p>" + respostasHTML(m, R, { semLinks: true }).replace(/class="bfsec"/g, "") + '<p class="m" style="margin-top:24px">Documento gerado a partir das respostas do cliente. Não inclui notas internas.</p><button onclick="print()">Imprimir / salvar PDF</button><script>setTimeout(()=>print(),300)<\/script></body></html>';
    const win = window.open("", "_blank");
    if (!win) return aviso("Permita pop-ups para gerar o PDF.", true);
    win.document.write(html); win.document.close();
  }

  // ---------- Modelos e editor ----------
  function modelos() {
    const grupos = {}; D.modelos.forEach(m => (grupos[m.chave] = grupos[m.chave] || []).push(m));
    $("#bfBox").innerHTML = '<div class="dact" style="justify-content:flex-start;margin:0 0 12px"><button class="btn sm" id="bfVoltar">← Briefings</button></div><div class="card"><h3>Modelos</h3><p style="color:var(--mute);font-size:14px">Cada publicação vira uma versão que não muda mais. Briefings já enviados continuam com a versão em que foram respondidos.</p>' + Object.entries(grupos).map(([k, vs]) => { const pub = vs.filter(v => v.publicado).sort((a, b) => b.versao - a.versao)[0], rasc = vs.find(v => !v.publicado); return '<div class="bfsec"><h4>' + esc((pub || vs[0]).nome) + ' <small style="color:var(--mute)">' + esc(k) + "</small></h4><p style=\"margin:0 0 8px;font-size:14px\">" + (pub ? "Publicada: v" + pub.versao + " · " + sp(pub.criado_em, 1) : "Sem versão publicada") + (rasc ? " · rascunho v" + rasc.versao : "") + (pub && !pub.ativo ? " · <b>desativado</b>" : "") + '</p><div class="dact" style="justify-content:flex-start;flex-wrap:wrap">' + (rasc ? '<button class="btn sm pri" data-ed="' + rasc.id + '">Editar rascunho</button>' : '<button class="btn sm" data-nv="' + esc(k) + '">Nova versão</button>') + '<button class="btn sm" data-dupm="' + esc(k) + '">Duplicar modelo</button>' + (pub ? '<button class="btn sm" data-atv="' + pub.id + '">' + (pub.ativo ? "Desativar" : "Ativar") + "</button>" : "") + "</div></div>"; }).join("") + "</div>";
    const bx = $("#bfBox");
    $("#bfVoltar").onclick = () => { tela = "lista"; render(); };
    bx.querySelectorAll("[data-ed]").forEach(b => b.onclick = () => { edModelo = JSON.parse(JSON.stringify(D.modelos.find(m => m.id === b.dataset.ed))); tela = "editor"; render(); });
    bx.querySelectorAll("[data-nv]").forEach(b => b.onclick = () => novaVersao(b.dataset.nv));
    bx.querySelectorAll("[data-dupm]").forEach(b => b.onclick = () => novaVersao(b.dataset.dupm, true));
    bx.querySelectorAll("[data-atv]").forEach(b => b.onclick = async () => { const m = D.modelos.find(x => x.id === b.dataset.atv); const { error } = await C().sb().from("crm_briefing_modelos").update({ ativo: !m.ativo }).eq("id", m.id); if (!error) m.ativo = !m.ativo; modelos(); });
  }
  async function novaVersao(chave, duplicar) {
    const vs = D.modelos.filter(m => m.chave === chave), base = vs.filter(m => m.publicado).sort((a, b) => b.versao - a.versao)[0] || vs[0];
    let ch = chave, nome = base.nome, ver = Math.max(...vs.map(v => v.versao)) + 1;
    if (duplicar) { ch = chave + "-copia-" + Date.now().toString(36).slice(-4); nome = base.nome + " (cópia)"; ver = 1; }
    const est = JSON.parse(JSON.stringify(base.estrutura)); est.chave = ch; est.nome = nome;
    const { data, error } = await C().sb().from("crm_briefing_modelos").insert({ chave: ch, versao: ver, nome, fase: base.fase, produto: base.produto, estrutura: est, publicado: false }).select("*").single();
    if (error) return alert("Não foi possível criar: " + error.message);
    D.modelos.push(data); edModelo = JSON.parse(JSON.stringify(data)); tela = "editor"; render();
  }
  function editor() {
    const m = edModelo, est = m.estrutura, ant = [];
    const erros = B.validar(est);
    $("#bfBox").innerHTML = '<div class="dact" style="justify-content:flex-start;margin:0 0 12px"><button class="btn sm" id="edVoltar">← Modelos</button></div><div class="card"><h3>Editar rascunho · ' + esc(m.nome) + " v" + m.versao + '</h3><label class="f">Nome do modelo<input id="edNome" value="' + esc(m.nome) + '" maxlength="80"></label><label class="f">Texto de boas-vindas<textarea id="edBoas" rows="2" maxlength="400">' + esc(est.boasvindas || "") + "</textarea></label>" + (erros.length ? '<div class="ct-cond" style="color:var(--bad)"><b>Corrija antes de publicar:</b><ul>' + erros.map(e => "<li>" + esc(e) + "</li>").join("") + "</ul></div>" : "") + "</div>" +
      est.secoes.map((s, si) => '<div class="card"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input data-sec="' + si + '" value="' + esc(s.titulo) + '" aria-label="Título da seção" style="flex:1;font-weight:700"><button class="btn sm" data-su="' + si + '"' + (si ? "" : " disabled") + ' aria-label="Subir seção">↑</button><button class="btn sm" data-sd="' + si + '"' + (si < est.secoes.length - 1 ? "" : " disabled") + ' aria-label="Descer seção">↓</button></div>' + s.perguntas.map((q, qi) => { const opts = ant.slice(); ant.push(q); return '<div class="bfq' + (q.ativo === false ? " off" : "") + '"><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><small style="color:var(--mute)">' + esc(q.tipo) + " · " + esc(q.id) + '</small><span style="flex:1"></span><button class="btn sm" data-qu="' + si + "," + qi + '"' + (qi ? "" : " disabled") + ' aria-label="Subir pergunta">↑</button><button class="btn sm" data-qd="' + si + "," + qi + '"' + (qi < s.perguntas.length - 1 ? "" : " disabled") + ' aria-label="Descer pergunta">↓</button></div><input data-qr="' + si + "," + qi + '" value="' + esc(q.rotulo) + '" aria-label="Pergunta" style="width:100%;margin:4px 0"><div class="checks"><label><input type="checkbox" data-qa="' + si + "," + qi + '"' + (q.ativo !== false ? " checked" : "") + '>Ativa</label><label><input type="checkbox" data-qob="' + si + "," + qi + '"' + (q.obrigatorio ? " checked" : "") + ">Obrigatória</label>" + (["opcoes", "multi", "recursos", "paginas"].includes(q.tipo) ? '<label><input type="checkbox" data-qori="' + si + "," + qi + '"' + (q.orientacao ? " checked" : "") + ">“Preciso de orientação”</label>" : "") + "</div>" + (q.opcoes && ["opcoes", "multi"].includes(q.tipo) ? '<label class="f" style="margin-top:4px">Opções (uma por linha; valor|rótulo)<textarea data-qop="' + si + "," + qi + '" rows="3">' + esc(q.opcoes.map(o => o[0] + "|" + o[1]).join("\n")) + "</textarea></label>" : "") + '<label class="f" style="margin-top:4px">Mostrar só se<div style="display:flex;gap:6px;flex-wrap:wrap"><select data-qsq="' + si + "," + qi + '"><option value="">Sempre</option>' + opts.filter(o => ["opcoes", "multi", "recursos"].includes(o.tipo)).map(o => '<option value="' + esc(o.id) + '"' + (q.se && !q.se.ou && q.se.q === o.id ? " selected" : "") + ">" + esc(o.rotulo.slice(0, 50)) + "</option>").join("") + '</select><input data-qsv="' + si + "," + qi + '" placeholder="valores, separados por vírgula" value="' + esc(q.se && !q.se.ou ? q.se.em.join(",") : "") + '" style="flex:1">' + (q.se && q.se.ou ? '<small style="color:var(--mute)">Condição composta (mantida)</small>' : "") + "</div></label></div>"; }).join("") + '<div class="dact" style="justify-content:flex-start;flex-wrap:wrap"><select id="edT' + si + '" aria-label="Tipo da nova pergunta"><option value="texto">Texto curto</option><option value="textarea">Texto longo</option><option value="opcoes">Uma opção</option><option value="multi">Várias opções</option><option value="data">Data</option><option value="link">Link</option></select><button class="btn sm" data-qadd="' + si + '">+ Pergunta</button></div></div>').join("") +
      '<div class="card"><div class="dact" style="justify-content:flex-start;flex-wrap:wrap"><button class="btn sm" id="edSalvar">Salvar rascunho</button><button class="btn sm pri" id="edPub"' + (erros.length ? " disabled" : "") + '>Publicar versão ' + m.versao + '</button><button class="btn sm dan" id="edDel">Excluir rascunho</button></div><p id="edMsg" style="font-size:14px;color:var(--mute)"></p></div>';
    const bx = $("#bfBox"), ij = s => s.split(",").map(Number), Q = s => { const [a, b] = ij(s); return est.secoes[a].perguntas[b]; };
    const re = () => { const y = scrollY; editor(); scrollTo(0, y); };
    $("#edVoltar").onclick = () => { tela = "modelos"; render(); };
    $("#edNome").oninput = e => { m.nome = e.target.value; est.nome = m.nome; };
    $("#edBoas").oninput = e => est.boasvindas = e.target.value;
    bx.querySelectorAll("[data-sec]").forEach(i => i.oninput = () => est.secoes[+i.dataset.sec].titulo = i.value);
    bx.querySelectorAll("[data-su],[data-sd]").forEach(b => b.onclick = () => { const i = +(b.dataset.su ?? b.dataset.sd), j = b.dataset.su != null ? i - 1 : i + 1; [est.secoes[i], est.secoes[j]] = [est.secoes[j], est.secoes[i]]; re(); });
    bx.querySelectorAll("[data-qu],[data-qd]").forEach(b => b.onclick = () => { const [a, i] = ij(b.dataset.qu ?? b.dataset.qd), j = b.dataset.qu != null ? i - 1 : i + 1, p = est.secoes[a].perguntas; [p[i], p[j]] = [p[j], p[i]]; re(); });
    bx.querySelectorAll("[data-qr]").forEach(i => i.oninput = () => Q(i.dataset.qr).rotulo = i.value);
    bx.querySelectorAll("[data-qa]").forEach(i => i.onchange = () => { Q(i.dataset.qa).ativo = i.checked; re(); });
    bx.querySelectorAll("[data-qob]").forEach(i => i.onchange = () => { Q(i.dataset.qob).obrigatorio = i.checked; });
    bx.querySelectorAll("[data-qori]").forEach(i => i.onchange = () => { Q(i.dataset.qori).orientacao = i.checked; });
    bx.querySelectorAll("[data-qop]").forEach(t => t.onchange = () => { Q(t.dataset.qop).opcoes = t.value.split("\n").map(l => l.trim()).filter(Boolean).map(l => { const [v, r] = l.split("|"); const val = (r ? v : v).trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""); return [val, (r || v).trim()]; }); });
    const setSe = k => { const q = Q(k), s = bx.querySelector('[data-qsq="' + k + '"]').value, v = bx.querySelector('[data-qsv="' + k + '"]').value.split(",").map(x => x.trim()).filter(Boolean); if (q.se && q.se.ou && !s) return; if (!s) delete q.se; else q.se = { q: s, em: v }; };
    bx.querySelectorAll("[data-qsq]").forEach(i => i.onchange = () => { setSe(i.dataset.qsq); re(); });
    bx.querySelectorAll("[data-qsv]").forEach(i => i.onchange = () => { setSe(i.dataset.qsv); re(); });
    bx.querySelectorAll("[data-qadd]").forEach(b => b.onclick = () => { const s = est.secoes[+b.dataset.qadd], t = $("#edT" + b.dataset.qadd).value; s.perguntas.push({ id: "p_" + Date.now().toString(36), tipo: t, rotulo: "Nova pergunta", ...(t === "opcoes" || t === "multi" ? { opcoes: [["sim", "Sim"], ["nao", "Não"]] } : {}) }); re(); });
    const gravar = async extra => { const { data, error } = await C().sb().from("crm_briefing_modelos").update({ nome: m.nome, estrutura: est, ...(extra || {}) }).eq("id", m.id).select("*").single(); if (error) { $("#edMsg").textContent = "Erro: " + error.message; return null; } const i = D.modelos.findIndex(x => x.id === m.id); D.modelos[i] = data; return data; };
    $("#edSalvar").onclick = async () => { if (await gravar()) $("#edMsg").textContent = "Rascunho salvo."; };
    $("#edPub").onclick = () => { const e = B.validar(est); if (e.length) return re(); confirmar("Publicar versão " + m.versao + "?", "Depois de publicada, esta versão não pode mais ser alterada. Novos briefings passam a usá-la; os já existentes continuam na versão deles.", async () => { if (await gravar({ publicado: true })) { tela = "modelos"; edModelo = null; render(); } }); };
    $("#edDel").onclick = () => confirmar("Excluir o rascunho?", "As alterações deste rascunho serão perdidas.", async () => { const { error } = await C().sb().from("crm_briefing_modelos").delete().eq("id", m.id); if (!error) { D.modelos = D.modelos.filter(x => x.id !== m.id); tela = "modelos"; edModelo = null; render(); } });
  }

  // ---------- Integração com clientes e leads ----------
  async function leadConvertido(leadId, clienteId) {
    const afetados = Object.values(D.bf).filter(x => x.lead_id === leadId && !x.cliente_id);
    if (!afetados.length || !C().live()) return;
    const { error } = await C().sb().from("crm_briefings").update({ cliente_id: clienteId }).eq("lead_id", leadId).is("cliente_id", null);
    if (!error) afetados.forEach(x => x.cliente_id = clienteId);
  }
  function doCliente(id) { tela = "lista"; filtro = { ...filtro, cli: id, st: "todos" }; location.hash = "briefings"; render(); }

  window.WXBF = {
    carregar, render: () => render(), leadConvertido, doCliente, novo,
    contarCliente: id => Object.values(D.bf).filter(x => x.cliente_id === id || x.lead_id === id).length,
    ligarTela() {
      const n = $("#bfNovo"); if (n && !n.dataset.ok) { n.dataset.ok = 1; n.onclick = () => novo(filtro.cli ? (C().S.clientes[filtro.cli] ? { cli: filtro.cli } : { lead: filtro.cli }) : {}); }
      const mm = $("#bfModelos"); if (mm && !mm.dataset.ok) { mm.dataset.ok = 1; mm.onclick = () => { tela = "modelos"; render(); }; }
    }
  };
})();
