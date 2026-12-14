/*!
 * Chatbot Wexford (menu com botões, sem IA) · uso:
 *   <script>window.WX_CHAT = { ... }</script>
 *   <script src="https://crm-wexfordusoproprio.vercel.app/chatbot.js" defer></script>
 * Configuração (todas opcionais, exceto empresa/whats):
 *   empresa, whats, cor, logo, saudacao, servicos[{id,titulo,texto}], faq[{p,r}],
 *   supabaseUrl, supabaseKey, form  -> se informados, os pedidos viram leads no CRM;
 *                                      senão, o pedido segue para o WhatsApp.
 */
(function () {
  if (window.__wxChatLoaded) return; window.__wxChatLoaded = true;
  var D = {
    empresa: "Wexford Technologies",
    whats: "19991324542",
    cor: "#1e7bff",
    logo: "",
    saudacao: "Olá! Sou o assistente virtual da Wexford Technologies. Posso te ajudar a escolher a melhor solução para a sua empresa.",
    servicos: [
      { id: "Site", titulo: "Site profissional", texto: "Criamos sites modernos, rápidos e pensados para o celular, com botão de WhatsApp, Google e visual exclusivo. Também fazemos sites premium com efeitos 3D." },
      { id: "Chatbot", titulo: "Chatbot para WhatsApp", texto: "Um assistente que responde seus clientes na hora, 24h, tira dúvidas, agenda e passa os contatos para você." },
      { id: "CRM", titulo: "CRM e sistemas", texto: "Organize clientes, vendas, contratos e cobranças em um só lugar, com assinatura digital e lembretes." },
      { id: "Automação", titulo: "Automações", texto: "Automatizamos tarefas repetitivas: mensagens, cobranças, cadastros e integrações entre sistemas." },
      { id: "Redes sociais", titulo: "Redes sociais e branding", texto: "Gestão de Instagram, posts, identidade visual e marca para a sua empresa ser lembrada." }
    ],
    faq: [
      { p: "Quanto custa?", r: "Depende do que a sua empresa precisa. Fazemos um orçamento sem compromisso e você pode parcelar no Pix." },
      { p: "Qual o prazo?", r: "Um site simples costuma ficar pronto em poucos dias; projetos maiores são combinados no orçamento, por etapas e com a sua aprovação." },
      { p: "Vocês dão suporte?", r: "Sim. Oferecemos planos mensais com hospedagem, suporte, backup e pequenas alterações." },
      { p: "Atendem minha cidade?", r: "Atendemos empresas de todo o Brasil, com reuniões online e atendimento pelo WhatsApp." }
    ],
    supabaseUrl: "", supabaseKey: "", form: ""
  };
  var C = Object.assign({}, D, window.WX_CHAT || {});
  var host = document.createElement("div"); host.id = "wx-chat";
  var root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var waBase = function () { var d = String(C.whats || "").replace(/\D/g, ""); if (!d) return ""; if (d.length <= 11) d = "55" + d; return "https://wa.me/" + d; };
  root.innerHTML = '<style>' +
    ':host{all:initial}*{box-sizing:border-box;font-family:Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}' +
    '.fab{position:fixed;right:18px;bottom:18px;z-index:2147483000;width:60px;height:60px;border-radius:50%;border:0;cursor:pointer;background:' + C.cor + ';color:#fff;box-shadow:0 8px 26px rgba(0,0,0,.35),0 0 0 4px rgba(255,255,255,.08);display:grid;place-items:center}' +
    '.fab svg{width:28px;height:28px}.dot{position:absolute;top:6px;right:6px;width:12px;height:12px;border-radius:50%;background:#2fe39c;border:2px solid #fff}' +
    '.win{position:fixed;right:18px;bottom:90px;z-index:2147483000;width:min(380px,calc(100vw - 24px));height:min(580px,calc(100vh - 120px));background:#0b1426;color:#e8f0ff;border:1px solid rgba(64,120,220,.3);border-radius:18px;box-shadow:0 18px 60px rgba(0,0,0,.5);display:flex;flex-direction:column;overflow:hidden}' +
    '.win[hidden],.in[hidden]{display:none}.top{display:flex;align-items:center;gap:10px;padding:12px 14px;background:linear-gradient(180deg,' + C.cor + ',#0f2a5c)}' +
    '.top img,.av{width:36px;height:36px;border-radius:10px;background:#fff2;object-fit:cover;flex:none}.top b{font-size:15px;display:block}.top small{font-size:12px;opacity:.85}' +
    '.x{margin-left:auto;background:none;border:0;color:#fff;font-size:22px;cursor:pointer;width:36px;height:36px}' +
    '.msgs{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:8px;scroll-behavior:smooth}' +
    '.m{max-width:85%;padding:9px 12px;border-radius:14px;font-size:14.5px;line-height:1.45;white-space:pre-wrap;word-wrap:break-word}' +
    '.b{background:#13213f;border-top-left-radius:4px;align-self:flex-start}.u{background:' + C.cor + ';color:#fff;border-top-right-radius:4px;align-self:flex-end}' +
    '.ops{display:flex;flex-wrap:wrap;gap:6px;align-self:flex-start;max-width:100%}' +
    '.op{border:1px solid ' + C.cor + ';background:transparent;color:#cfe0ff;border-radius:99px;padding:8px 12px;font-size:14px;cursor:pointer;min-height:38px}.op:hover{background:' + C.cor + ';color:#fff}' +
    '.wa{display:inline-block;background:#1d9e57;color:#fff;text-decoration:none;border-radius:99px;padding:9px 14px;font-size:14px;font-weight:600}' +
    '.in{display:flex;gap:8px;padding:10px;border-top:1px solid rgba(64,120,220,.25)}.in input{flex:1;font-size:16px;padding:10px 12px;border-radius:12px;border:1px solid rgba(64,120,220,.35);background:#081020;color:#e8f0ff;min-height:44px}' +
    '.in button{border:0;border-radius:12px;background:' + C.cor + ';color:#fff;font-weight:700;padding:0 14px;cursor:pointer;min-height:44px}' +
    '.typing{align-self:flex-start;color:#8da2c4;font-size:13px}.foot{text-align:center;font-size:11px;color:#6f84a8;padding:0 0 8px}' +
    '@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto}}' +
    '</style>' +
    '<button class="fab" id="fab" aria-label="Abrir chat"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg><span class="dot"></span></button>' +
    '<div class="win" id="win" hidden role="dialog" aria-label="Chat ' + esc(C.empresa) + '">' +
    '<div class="top">' + (C.logo ? '<img src="' + esc(C.logo) + '" alt="">' : '<div class="av"></div>') + '<div><b>' + esc(C.empresa) + '</b><small>Online · responde na hora</small></div><button class="x" id="x" aria-label="Fechar">×</button></div>' +
    '<div class="msgs" id="msgs" aria-live="polite"></div>' +
    '<form class="in" id="in" hidden><input id="txt" autocomplete="off" aria-label="Sua resposta"><button>Enviar</button></form>' +
    '<div class="foot">Atendimento automático · ' + esc(C.empresa) + '</div></div>';
  (document.body || document.documentElement).appendChild(host);
  var $ = function (id) { return root.getElementById ? root.getElementById(id) : root.querySelector("#" + id); };
  var msgs = $("msgs"), win = $("win"), inp = $("in"), txt = $("txt");
  var lead = { interesse: [], log: [] }, esperando = null, iniciado = false;

  function rolar() { msgs.scrollTop = msgs.scrollHeight; }
  function bot(t, cb) {
    var ty = document.createElement("div"); ty.className = "typing"; ty.textContent = "digitando…"; msgs.appendChild(ty); rolar();
    setTimeout(function () { ty.remove(); var d = document.createElement("div"); d.className = "m b"; d.textContent = t; msgs.appendChild(d); lead.log.push("Bot: " + t); rolar(); if (cb) cb(); }, Math.min(900, 250 + t.length * 6));
  }
  function eu(t) { var d = document.createElement("div"); d.className = "m u"; d.textContent = t; msgs.appendChild(d); lead.log.push("Cliente: " + t); rolar(); }
  function opcoes(lista) {
    var w = document.createElement("div"); w.className = "ops";
    lista.forEach(function (o) { var b = document.createElement("button"); b.className = "op"; b.type = "button"; b.textContent = o[0]; b.onclick = function () { w.remove(); eu(o[0]); o[1](); }; w.appendChild(b); });
    msgs.appendChild(w); rolar();
  }
  function perguntar(t, campo, validar, prox) {
    bot(t, function () { esperando = { campo: campo, validar: validar, prox: prox }; inp.hidden = false; txt.value = ""; txt.focus(); });
  }
  inp.addEventListener("submit", function (e) {
    e.preventDefault(); if (!esperando) return; var v = txt.value.trim(); if (!v) return;
    var erro = esperando.validar ? esperando.validar(v) : ""; eu(v);
    if (erro) { bot(erro); return; }
    lead[esperando.campo] = v; var p = esperando.prox; esperando = null; txt.value = ""; inp.hidden = true; p();
  });

  function menu() {
    bot("Como posso te ajudar?", function () {
      var l = C.servicos.map(function (s) { return [s.titulo, function () { servico(s); }]; });
      l.push(["Dúvidas frequentes", faq]); l.push(["Pedir orçamento", function () { orcamento(); }]); l.push(["Falar com uma pessoa", humano]);
      opcoes(l);
    });
  }
  function servico(s) {
    if (lead.interesse.indexOf(s.id) < 0) lead.interesse.push(s.id);
    bot(s.texto, function () { bot("Quer receber um orçamento sem compromisso?", function () { opcoes([["Sim, quero", function () { orcamento(); }], ["Ver outras opções", menu]]); }); });
  }
  function faq() {
    bot("Escolha uma pergunta:", function () {
      var l = C.faq.map(function (f) { return [f.p, function () { bot(f.r, function () { opcoes([["Pedir orçamento", function () { orcamento(); }], ["Outra dúvida", faq], ["Voltar ao menu", menu]]); }); }]; });
      opcoes(l);
    });
  }
  function humano() {
    var u = waBase();
    bot(u ? "Claro! Clique abaixo para falar com a nossa equipe no WhatsApp." : "Deixe seu contato que nossa equipe fala com você.", function () {
      if (u) { var a = document.createElement("a"); a.className = "wa"; a.target = "_blank"; a.rel = "noopener"; a.href = u + "?text=" + encodeURIComponent("Olá! Vim pelo chat do site e quero falar com a equipe da " + C.empresa + "."); a.textContent = "Abrir WhatsApp"; var w = document.createElement("div"); w.className = "ops"; w.appendChild(a); msgs.appendChild(w); rolar(); }
      opcoes([["Voltar ao menu", menu]]);
    });
  }
  function orcamento() {
    perguntar("Ótimo! Qual é o seu nome?", "nome", function (v) { return v.length < 2 ? "Pode me dizer seu nome?" : ""; }, function () {
      perguntar("Prazer, " + lead.nome.split(" ")[0] + "! Qual o seu WhatsApp com DDD?", "whats", function (v) { return v.replace(/\D/g, "").length < 10 ? "Confere o número com DDD? Ex.: 19 99999-9999" : ""; }, function () {
        perguntar("Qual o nome da sua empresa ou o seu ramo de atuação?", "empresa", null, function () {
          perguntar("Em qual cidade você está?", "cidade", null, function () {
            if (!lead.interesse.length) {
              bot("Qual serviço te interessa mais?", function () {
                var l = C.servicos.map(function (s) { return [s.titulo, function () { lead.interesse.push(s.id); consentir(); }]; });
                l.push(["Ainda não sei", consentir]); opcoes(l);
              });
            } else consentir();
          });
        });
      });
    });
  }
  function consentir() {
    bot("Posso usar estes dados apenas para entrar em contato sobre o seu orçamento? (LGPD, Lei 13.709/2018 — você pode pedir a exclusão a qualquer momento.)", function () {
      opcoes([["Sim, autorizo", enviar], ["Não", function () { bot("Tudo bem! Se preferir, fale direto com a gente.", function () { humano(); }); }]]);
    });
  }
  function enviar() {
    var resumo = lead.log.filter(function (l) { return l.indexOf("Cliente:") === 0; }).map(function (l) { return l.replace("Cliente: ", "· "); }).join("\n");
    var msg = "Conversa pelo chatbot do site:\n" + resumo;
    var final = function (ok) {
      bot(ok ? "Pronto, " + lead.nome.split(" ")[0] + "! Recebemos o seu pedido e vamos te chamar no WhatsApp em breve." : "Vou te levar para o WhatsApp para concluir o seu pedido.", function () {
        var u = waBase(); if (u) { var a = document.createElement("a"); a.className = "wa"; a.target = "_blank"; a.rel = "noopener"; a.href = u + "?text=" + encodeURIComponent("Olá! Sou " + lead.nome + (lead.empresa ? " (" + lead.empresa + ")" : "") + ", de " + (lead.cidade || "") + ". Tenho interesse em " + (lead.interesse.join(", ") || "um orçamento") + "."); a.textContent = ok ? "Quero falar agora" : "Continuar no WhatsApp"; var w = document.createElement("div"); w.className = "ops"; w.appendChild(a); msgs.appendChild(w); rolar(); }
        opcoes([["Voltar ao menu", menu]]);
      });
    };
    if (!(C.supabaseUrl && C.supabaseKey && C.form) || !window.fetch) return final(false);
    fetch(C.supabaseUrl.replace(/\/$/, "") + "/rest/v1/rpc/crm_capturar_lead", {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: C.supabaseKey, Authorization: "Bearer " + C.supabaseKey },
      body: JSON.stringify({ p_form: C.form, p_nome: lead.nome, p_whats: lead.whats, p_email: "", p_empresa: lead.empresa || "", p_cidade: lead.cidade || "", p_interesse: lead.interesse, p_mensagem: msg.slice(0, 1400), p_consent: true })
    }).then(function (r) { return r.json(); }).then(function (d) { final(!!(d && d.ok)); }).catch(function () { final(false); });
  }
  function abrir() { win.hidden = false; var dt = $("fab").querySelector(".dot"); if (dt) dt.remove(); if (!iniciado) { iniciado = true; bot(C.saudacao, menu); } }
  $("fab").onclick = function () { if (win.hidden) abrir(); else win.hidden = true; };
  $("x").onclick = function () { win.hidden = true; };
  window.WXChat = { abrir: abrir };
})();
