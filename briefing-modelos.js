/* Wexford | Modelos iniciais de briefing (versão 1).
   O CRM grava estes modelos no banco como versão 1 publicada. Depois disso, edite pelo editor
   de modelos do CRM: cada publicação vira uma nova versão imutável.
   IDs de pergunta são estáveis: a conversão comercial -> técnico copia respostas com o mesmo id.
   Tipos: texto, textarea, opcoes, multi, contato, data, link, links, cores, galeria, paginas,
          recursos, materiais, aviso, aceite.
   Condição: se: {q:"id", em:["valor"]}  ou  se: {ou:[{q,em},{q,em}]}  (só perguntas anteriores). */
(function () {
  const O = (...a) => a.map(x => Array.isArray(x) ? x : [x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""), x]);
  const TIPOS_SITE = O(["institucional", "Institucional"], ["landing", "Landing page (uma página)"], ["portfolio", "Portfólio"], ["catalogo", "Catálogo"], ["imobiliario", "Imobiliário"], ["loja", "Loja virtual"], ["blog", "Blog"], ["agendamento", "Agendamento"], ["outro", "Outro"]);
  const ACOES = O(["whatsapp", "Chamar no WhatsApp"], ["orcamento", "Pedir orçamento"], ["compra", "Comprar"], ["reserva", "Reservar"], ["ligacao", "Ligar"], ["cadastro", "Fazer cadastro"], ["visita", "Agendar visita"], ["outra", "Outra"]);
  const RECURSOS = O(["whatsapp", "Botão de WhatsApp"], ["contato", "Formulário de contato"], ["orcamento", "Pedido de orçamento"], ["mapa", "Mapa"], ["agendamento", "Agendamento online"], ["chatbot", "Chatbot"], ["crm", "Envio dos contatos para um CRM"], ["instagram", "Feed do Instagram"], ["avaliacoes", "Avaliações do Google"], ["analytics", "Medição de visitas (Analytics)"], ["tagmanager", "Tag Manager"], ["pixel", "Meta Pixel (anúncios)"], ["painel", "Painel para editar conteúdo"], ["login", "Área com login"], ["pagamentos", "Pagamentos online"], ["filtros", "Filtros e busca"], ["idiomas", "Mais de um idioma"], ["externos", "Integração com outro sistema"]);
  const ORI = true; // aceita "Preciso de orientação"

  const comercial = {
    chave: "site-comercial", nome: "Website · conversa comercial", fase: "comercial", produto: "site",
    boasvindas: "São poucas perguntas, cerca de 3 a 5 minutos. Elas nos ajudam a preparar uma proposta certa para você.",
    secoes: [
      { id: "voce", titulo: "Sobre você", perguntas: [
        { id: "responsavel_nome", tipo: "texto", rotulo: "Como podemos chamar você e sua empresa?", campo: "Seu nome", obrigatorio: true, max: 80 },
        { id: "empresa_nome", tipo: "texto", rotulo: "Nome da empresa ou nome profissional", exemplo: "Ex.: Clínica Bem-Estar, Dra. Ana Souza", obrigatorio: true, max: 120 },
        { id: "contato", tipo: "contato", rotulo: "Qual o melhor jeito de falar com você?", obrigatorio: true },
        { id: "oferta", tipo: "textarea", rotulo: "O que vocês oferecem e para quem?", exemplo: "Ex.: fisioterapia para atletas amadores na zona sul", obrigatorio: true, max: 800 },
        { id: "site_atual", tipo: "link", rotulo: "Já tem um site? Cole o endereço (opcional)" }
      ] },
      { id: "site", titulo: "O site que você quer", perguntas: [
        { id: "tipo_site", tipo: "opcoes", rotulo: "Que tipo de site você imagina?", opcoes: TIPOS_SITE, orientacao: ORI },
        { id: "acao_principal", tipo: "opcoes", rotulo: "Qual a principal ação que o visitante deve fazer?", opcoes: ACOES, orientacao: ORI, obrigatorio: true },
        { id: "recursos", tipo: "recursos", rotulo: "Quais funcionalidades são essenciais?", ajuda: "Marque e diga se é essencial, desejável ou para o futuro.", opcoes: RECURSOS, prioridade: true, escopo: true },
        { id: "inspiracoes", tipo: "links", rotulo: "Algum site de referência? (opcional)", max: 1 }
      ] },
      { id: "prazo", titulo: "Prazo e investimento", perguntas: [
        { id: "data_desejada", tipo: "data", rotulo: "Para quando você gostaria do site no ar?" },
        { id: "motivo", tipo: "textarea", rotulo: "Por que essa data? (opcional)", exemplo: "Ex.: inauguração da nova unidade em março", max: 400 },
        { id: "investimento", tipo: "opcoes", rotulo: "Faixa de investimento (opcional)", opcoes: O(["ate1500", "Até R$ 1.500"], ["1500a3000", "R$ 1.500 a R$ 3.000"], ["3000a6000", "R$ 3.000 a R$ 6.000"], ["acima6000", "Acima de R$ 6.000"], ["nao_defini", "Ainda não defini"]) }
      ] }
    ]
  };

  const SEG = O(["imobiliaria", "Imobiliária"], ["loja", "Loja / comércio"], ["clinica", "Clínica / saúde"], ["restaurante", "Restaurante / alimentação"], ["advocacia", "Advocacia"], ["servicos", "Serviços"], ["industria", "Indústria"], ["outro", "Outro"]);
  const tecnico = {
    chave: "site-tecnico", nome: "Website · briefing técnico", fase: "tecnico", produto: "site",
    boasvindas: "Com essas respostas planejamos cada página do seu site. Você pode salvar e continuar depois, e pular o que for opcional.",
    secoes: [
      { id: "empresa", titulo: "Empresa", perguntas: [
        { id: "empresa_nome", tipo: "texto", rotulo: "Nome público da empresa", obrigatorio: true, max: 120 },
        { id: "segmento", tipo: "opcoes", rotulo: "Qual o segmento?", opcoes: SEG },
        { id: "responsavel_nome", tipo: "texto", rotulo: "Seu nome", obrigatorio: true, max: 80 },
        { id: "cargo", tipo: "texto", rotulo: "Seu cargo (opcional)", max: 60 },
        { id: "contato", tipo: "contato", rotulo: "Seu contato para aprovações", ajuda: "Este contato é só para falarmos com você. Não vai para o site.", obrigatorio: true },
        { id: "cidade", tipo: "texto", rotulo: "Cidade", max: 80 },
        { id: "regioes", tipo: "texto", rotulo: "Regiões atendidas", exemplo: "Ex.: Campinas, Valinhos e Vinhedo", max: 200 },
        { id: "divulgar", tipo: "multi", rotulo: "O que podemos divulgar no site?", opcoes: O(["telefone", "Telefone"], ["whatsapp", "WhatsApp"], ["endereco", "Endereço"], ["horarios", "Horários"], ["email", "E-mail"], ["redes", "Redes sociais"]) },
        { id: "dados_publicos", tipo: "textarea", rotulo: "Escreva esses dados como devem aparecer no site", exemplo: "Ex.: (19) 3333-0000 · Rua das Flores, 100 · seg a sex 8h às 18h · @suaempresa", max: 800 },
        { id: "razao_social", tipo: "texto", rotulo: "Razão social (só se precisar aparecer no rodapé)", max: 160 }
      ] },
      { id: "posicionamento", titulo: "Posicionamento", perguntas: [
        { id: "oferta", tipo: "textarea", rotulo: "O que você vende e qual oferta merece destaque?", obrigatorio: true, max: 800 },
        { id: "publico", tipo: "textarea", rotulo: "Quem costuma comprar e qual problema quer resolver?", obrigatorio: true, max: 800 },
        { id: "diferencial", tipo: "textarea", rotulo: "Por que alguém escolheria sua empresa?", max: 600 },
        { id: "prova", tipo: "textarea", rotulo: "Uma prova concreta (opcional)", exemplo: "Ex.: nota 4,9 no Google, 300 obras entregues, certificação ISO", max: 400 },
        { id: "extras", tipo: "textarea", rotulo: "História, tempo de atuação, concorrentes, slogan, missão e valores (opcional)", max: 1500 }
      ] },
      { id: "resultado", titulo: "Resultado esperado", perguntas: [
        { id: "tipo_site", tipo: "opcoes", rotulo: "Tipo de site", opcoes: TIPOS_SITE, orientacao: ORI },
        { id: "objetivo", tipo: "opcoes", rotulo: "Qual o principal objetivo do site?", opcoes: O("Gerar contatos", "Vender online", "Passar credibilidade", "Receber agendamentos", "Mostrar trabalhos", "Outro"), orientacao: ORI, obrigatorio: true },
        { id: "acao_principal", tipo: "opcoes", rotulo: "Qual a principal ação do visitante?", opcoes: ACOES, orientacao: ORI, obrigatorio: true },
        { id: "objetivos_sec", tipo: "multi", rotulo: "Outros objetivos (opcional)", opcoes: O("Aparecer no Google", "Divulgar em anúncios", "Recrutar pessoas", "Atender clientes atuais", "Mostrar trabalhos") },
        { id: "destino_botao", tipo: "texto", rotulo: "Para onde vai o botão principal?", exemplo: "Ex.: WhatsApp (19) 99999-0000", max: 160 },
        { id: "buscas_google", tipo: "textarea", rotulo: "Regiões e buscas prioritárias no Google", exemplo: "Ex.: dentista em Campinas, implante dentário Taquaral", max: 400 },
        { id: "sucesso", tipo: "textarea", rotulo: "Como você vai saber se o site deu certo?", exemplo: "Ex.: 20 pedidos de orçamento por mês", max: 400 }
      ] },
      { id: "identidade", titulo: "Identidade", perguntas: [
        { id: "logo", tipo: "opcoes", rotulo: "Sobre o logotipo", opcoes: O(["tenho_logo", "Tenho logotipo"], ["tenho_manual", "Tenho logotipo e manual da marca"], ["nao_tenho", "Ainda não tenho"]) },
        { id: "marca", tipo: "opcoes", rotulo: "Quer manter ou renovar a marca?", opcoes: O("Manter", "Renovar"), orientacao: ORI },
        { id: "cores", tipo: "cores", rotulo: "Cores favoritas e cores proibidas" },
        { id: "tom", tipo: "multi", rotulo: "Tom de voz", opcoes: O("Próximo", "Técnico", "Sofisticado", "Divertido", "Direto"), orientacao: ORI },
        { id: "estilo", tipo: "galeria", rotulo: "Qual destes caminhos combina mais com a sua marca?" },
        { id: "fontes", tipo: "texto", rotulo: "Usa alguma fonte específica? (opcional)", max: 120 }
      ] },
      { id: "inspiracoes", titulo: "Inspirações", descricao: "Referências orientam uma criação original. Seu site terá um desenho próprio.", perguntas: [
        { id: "inspiracoes", tipo: "links", rotulo: "Até cinco sites de que você gosta", max: 5, comentario: "O que você aproveitaria deste site?" },
        { id: "evitar", tipo: "textarea", rotulo: "Referências ou estilos a evitar", max: 600 },
        { id: "equilibrio", tipo: "opcoes", rotulo: "Equilíbrio entre texto e foto", opcoes: O("Mais texto", "Equilibrado", "Mais fotos"), orientacao: ORI },
        { id: "fundo", tipo: "opcoes", rotulo: "Fundo claro ou escuro?", opcoes: O("Claro", "Escuro"), orientacao: ORI },
        { id: "movimento", tipo: "opcoes", rotulo: "Vídeo e movimento", opcoes: O("Sem vídeo, pouco movimento", "Movimento suave", "Vídeo e animações marcantes"), orientacao: ORI }
      ] },
      { id: "paginas", titulo: "Páginas", perguntas: [
        { id: "paginas", tipo: "paginas", rotulo: "Quais páginas o site deve ter?", ajuda: "Marque, ordene com as setas e indique a principal.", opcoes: O("Início", "Sobre", "Equipe", "Serviços", "Produtos", "Portfólio", "Galeria", "Depoimentos", "Parceiros", "Blog", "Dúvidas", "Orçamento", "Carreiras", "Contato", "Localização", "Área do cliente"), orientacao: ORI }
      ] },
      { id: "recursos", titulo: "Recursos", perguntas: [
        { id: "recursos", tipo: "recursos", rotulo: "Quais recursos o site precisa ter?", ajuda: "Para integrações, diga qual ferramenta usa e o que espera. Não precisa saber termos técnicos.", opcoes: RECURSOS, prioridade: true, detalhe: true, escopo: true, orientacao: ORI }
      ] },
      { id: "detalhes", titulo: "Detalhes do seu negócio", perguntas: [
        { id: "imo_volume", tipo: "opcoes", rotulo: "Quantos imóveis vocês anunciam?", opcoes: O("Até 50", "50 a 200", "200 a 1.000", "Mais de 1.000"), se: { ou: [{ q: "segmento", em: ["imobiliaria"] }, { q: "tipo_site", em: ["imobiliario"] }] } },
        { id: "imo_origem", tipo: "opcoes", rotulo: "De onde vêm os imóveis?", opcoes: O("Cadastro manual", "Feed XML de outro sistema", "Outro sistema"), orientacao: ORI, se: { ou: [{ q: "segmento", em: ["imobiliaria"] }, { q: "tipo_site", em: ["imobiliario"] }] } },
        { id: "imo_portais", tipo: "multi", rotulo: "Em quais portais anunciam?", opcoes: O("OLX", "ZAP Imóveis", "Viva Real", "ImovelWeb", "Chaves na Mão", "Nenhum"), se: { ou: [{ q: "segmento", em: ["imobiliaria"] }, { q: "tipo_site", em: ["imobiliario"] }] } },
        { id: "imo_filtros", tipo: "multi", rotulo: "Filtros de busca desejados", opcoes: O("Cidade e bairro", "Tipo de imóvel", "Venda ou locação", "Preço", "Quartos", "Vagas", "Área"), se: { ou: [{ q: "segmento", em: ["imobiliaria"] }, { q: "tipo_site", em: ["imobiliario"] }] } },
        { id: "imo_freq", tipo: "opcoes", rotulo: "Com que frequência os imóveis mudam?", opcoes: O("Todo dia", "Toda semana", "Todo mês"), se: { ou: [{ q: "segmento", em: ["imobiliaria"] }, { q: "tipo_site", em: ["imobiliario"] }] } },
        { id: "loja_qtd", tipo: "opcoes", rotulo: "Quantos produtos?", opcoes: O("Até 30", "30 a 300", "Mais de 300"), se: { ou: [{ q: "segmento", em: ["loja"] }, { q: "tipo_site", em: ["loja"] }] } },
        { id: "loja_var", tipo: "texto", rotulo: "Os produtos têm variações? Quais?", exemplo: "Ex.: tamanho e cor", max: 200, se: { ou: [{ q: "segmento", em: ["loja"] }, { q: "tipo_site", em: ["loja"] }] } },
        { id: "loja_estoque", tipo: "opcoes", rotulo: "Precisa controlar estoque no site?", opcoes: O("Sim", "Não"), orientacao: ORI, se: { ou: [{ q: "segmento", em: ["loja"] }, { q: "tipo_site", em: ["loja"] }] } },
        { id: "loja_frete", tipo: "texto", rotulo: "Como é o frete hoje?", exemplo: "Ex.: Correios e motoboy na cidade", max: 200, se: { ou: [{ q: "segmento", em: ["loja"] }, { q: "tipo_site", em: ["loja"] }] } },
        { id: "loja_pag", tipo: "multi", rotulo: "Formas de pagamento", opcoes: O("Pix", "Cartão", "Boleto", "Na entrega"), se: { ou: [{ q: "segmento", em: ["loja"] }, { q: "tipo_site", em: ["loja"] }, { q: "recursos", em: ["pagamentos"] }] } },
        { id: "cli_especialidades", tipo: "textarea", rotulo: "Especialidades atendidas", max: 400, se: { q: "segmento", em: ["clinica"] } },
        { id: "cli_profissionais", tipo: "textarea", rotulo: "Profissionais que devem aparecer (nome e registro)", ajuda: "Não envie dados de pacientes.", max: 600, se: { q: "segmento", em: ["clinica"] } },
        { id: "cli_agenda", tipo: "opcoes", rotulo: "Como é feito o agendamento?", opcoes: O("WhatsApp", "Telefone", "Sistema de agenda online"), orientacao: ORI, se: { q: "segmento", em: ["clinica"] } },
        { id: "res_cardapio", tipo: "opcoes", rotulo: "Cardápio no site", opcoes: O("Cardápio completo", "Só destaques", "Link para cardápio externo"), se: { q: "segmento", em: ["restaurante"] } },
        { id: "res_reservas", tipo: "opcoes", rotulo: "Recebe reservas?", opcoes: O("Sim", "Não"), se: { q: "segmento", em: ["restaurante"] } },
        { id: "res_delivery", tipo: "texto", rotulo: "Delivery: por onde?", exemplo: "Ex.: iFood e WhatsApp", max: 160, se: { q: "segmento", em: ["restaurante"] } },
        { id: "adv_areas", tipo: "textarea", rotulo: "Áreas de atuação", max: 400, se: { q: "segmento", em: ["advocacia"] } },
        { id: "adv_profissionais", tipo: "textarea", rotulo: "Advogados que devem aparecer (nome e OAB)", max: 600, se: { q: "segmento", em: ["advocacia"] } },
        { id: "adv_canais", tipo: "multi", rotulo: "Canais de atendimento", opcoes: O("WhatsApp", "Telefone", "E-mail", "Presencial"), se: { q: "segmento", em: ["advocacia"] } },
        { id: "bot_canais", tipo: "multi", rotulo: "Chatbot: em quais canais?", opcoes: O("Site", "WhatsApp", "Instagram"), se: { q: "recursos", em: ["chatbot"] } },
        { id: "bot_faq", tipo: "textarea", rotulo: "Chatbot: perguntas mais frequentes dos clientes", max: 1000, se: { q: "recursos", em: ["chatbot"] } },
        { id: "bot_humano", tipo: "texto", rotulo: "Chatbot: quem assume o atendimento humano e em que horário?", max: 200, se: { q: "recursos", em: ["chatbot"] } },
        { id: "crm_atual", tipo: "texto", rotulo: "CRM: qual ferramenta usa hoje?", exemplo: "Ex.: planilha, RD Station, nenhuma", max: 120, se: { q: "recursos", em: ["crm"] } },
        { id: "crm_etapas", tipo: "textarea", rotulo: "CRM: etapas do seu atendimento", exemplo: "Ex.: novo contato, orçamento enviado, fechado", max: 400, se: { q: "recursos", em: ["crm"] } },
        { id: "crm_destino", tipo: "texto", rotulo: "CRM: para onde devem ir os contatos do site?", max: 160, se: { q: "recursos", em: ["crm"] } }
      ] },
      { id: "conteudo", titulo: "Conteúdo", perguntas: [
        { id: "textos", tipo: "opcoes", rotulo: "Quem escreve os textos?", opcoes: O(["prontos", "Tenho os textos prontos"], ["wexford", "Quero que a Wexford escreva"], ["misto", "Parte eu, parte a Wexford"]), orientacao: ORI },
        { id: "banco_imagens", tipo: "opcoes", rotulo: "Aceita fotos de banco de imagens?", opcoes: O("Sim", "Não"), orientacao: ORI },
        { id: "imagens_ia", tipo: "opcoes", rotulo: "Aceita imagens geradas por inteligência artificial?", opcoes: O("Sim", "Não"), orientacao: ORI },
        { id: "materiais", tipo: "materiais", rotulo: "Materiais", ajuda: "Para cada item: informe um link compartilhado (Google Drive, Dropbox), marque “Envio depois” ou peça produção. Nada aqui impede o envio do briefing.", opcoes: O("Logotipo", "Manual da marca", "Fotos", "Vídeos", "Depoimentos autorizados", "Catálogo", "Apresentação", "Textos") }
      ] },
      { id: "infra", titulo: "Infraestrutura", descricao: "Nunca vamos pedir senhas, chaves ou códigos de acesso por aqui.", perguntas: [
        { id: "dominio", tipo: "texto", rotulo: "Domínio (se já tiver)", exemplo: "Ex.: suaempresa.com.br", max: 120 },
        { id: "registrador", tipo: "texto", rotulo: "Onde o domínio foi registrado?", exemplo: "Ex.: Registro.br, GoDaddy, não sei", max: 80 },
        { id: "hospedagem", tipo: "texto", rotulo: "Hospedagem atual", exemplo: "Ex.: Hostinger, Locaweb, não sei", max: 80 },
        { id: "emails_prof", tipo: "opcoes", rotulo: "Usa e-mails profissionais (@suaempresa)?", opcoes: O("Sim", "Não", "Não sei") },
        { id: "google_perfil", tipo: "opcoes", rotulo: "Tem Google Perfil da Empresa?", opcoes: O("Sim", "Não", "Não sei") },
        { id: "acesso_admin", tipo: "opcoes", rotulo: "Tem acesso administrativo ao domínio e à hospedagem?", opcoes: O("Sim", "Não", "Não sei") },
        { id: "tem_site", tipo: "opcoes", rotulo: "Já existe um site no ar que será substituído?", opcoes: O("Sim", "Não") },
        { id: "migracao", tipo: "textarea", rotulo: "O que devemos preservar? URLs importantes, conteúdo, e-mails e integrações em uso", max: 1000, se: { q: "tem_site", em: ["sim"] } }
      ] },
      { id: "entrega", titulo: "Entrega", perguntas: [
        { id: "data_desejada", tipo: "data", rotulo: "Data desejada para o site no ar" },
        { id: "evento", tipo: "texto", rotulo: "Algum evento ligado a essa data?", max: 160 },
        { id: "aprovador_final", tipo: "texto", rotulo: "Quem aprova o site no final?", max: 120 },
        { id: "envolvidos", tipo: "texto", rotulo: "Outras pessoas envolvidas", max: 200 },
        { id: "observacoes", tipo: "textarea", rotulo: "Restrições, expectativas e observações", max: 1500 }
      ] }
    ]
  };

  const GALERIA = [
    ["moderno", "Moderno", "Cores intensas, letras grandes e cortes diagonais."],
    ["minimalista", "Minimalista", "Espaço em branco e poucos elementos em destaque."],
    ["luxuoso", "Luxuoso e sofisticado", "Luz dramática, tons escuros e detalhes dourados."],
    ["corporativo", "Corporativo", "Azul profundo e blocos bem definidos."],
    ["tecnologico", "Tecnológico e futurista", "Linhas digitais e contraste em neon."],
    ["elegante", "Elegante", "Tons suaves, curvas e letras delicadas."],
    ["criativo", "Criativo e descontraído", "Colagens, cores vivas e formas livres."],
    ["classico", "Clássico", "Molduras finas, tons naturais e letras tradicionais."],
    ["clean", "Clean", "Fundo claro, cantos arredondados e cores frescas."]
  ];

  // Avaliação de condições e visibilidade (usada pela página pública e pelo CRM)
  const vals = v => v == null ? [] : Array.isArray(v) ? v : typeof v === "object" ? (v.sel || []) : [String(v)];
  const cond = (c, R) => !c ? true : c.ou ? c.ou.some(x => cond(x, R)) : vals(R[c.q]).some(x => c.em.includes(x));
  const visiveis = (modelo, R) => modelo.secoes.map(s => ({ ...s, perguntas: s.perguntas.filter(q => q.ativo !== false && cond(q.se, R)) })).filter(s => s.perguntas.length);
  // Ciclos e dependências: só pode depender de perguntas que aparecem antes
  const validar = modelo => {
    const vistos = new Set(), erros = [], ids = new Set();
    modelo.secoes.forEach(s => s.perguntas.forEach(q => {
      if (ids.has(q.id)) erros.push("ID repetido: " + q.id); ids.add(q.id);
      const deps = q.se ? (q.se.ou || [q.se]).map(x => x.q) : [];
      deps.forEach(d => { if (!vistos.has(d)) erros.push("“" + q.rotulo + "” depende de “" + d + "”, que não aparece antes dela"); });
      vistos.add(q.id);
    }));
    return erros;
  };

  // Texto legível de uma resposta (página pública, CRM e PDF)
  const ORI_TXT = "Preciso de orientação";
  const vazio = v => { if (v == null) return true; if (typeof v === "string") return !v.trim(); if (Array.isArray(v)) return !v.length; if (typeof v === "object") return Object.values(v).every(vazio); return false; };
  const rot = (q, v) => { const o = (q.opcoes || []).find(x => x[0] === v); return o ? o[1] : v === "orientacao" ? ORI_TXT : v; };
  const pgNome = (q, k) => String(k).startsWith("livre:") ? String(k).slice(6) : rot(q, k);
  const dataBR = s => String(s).split("-").reverse().join("/");
  const PRIO = { essencial: "essencial", desejavel: "desejável", futuro: "futuro" };
  function texto(q, v, op) {
    op = op || {};
    if (vazio(v)) return "";
    switch (q.tipo) {
      case "opcoes": return rot(q, v);
      case "multi": return (v || []).map(x => rot(q, x)).join(", ");
      case "contato": return [v.preferido && "Prefere: " + ({ whatsapp: "WhatsApp", email: "E-mail", ligacao: "Ligação" }[v.preferido] || v.preferido), v.whats && "WhatsApp: " + v.whats, v.email && "E-mail: " + v.email].filter(Boolean).join("\n");
      case "data": return dataBR(v);
      case "links": return (v || []).filter(x => x.url).map(x => x.url + (x.obs ? " — " + x.obs : "")).join("\n");
      case "cores": return [(v.fav || []).length && "Favoritas: " + v.fav.join(", "), (v.proib || []).length && "Evitar: " + v.proib.join(", "), v.obs].filter(Boolean).join("\n");
      case "galeria": { if (v.recomendacao) return "Quer uma recomendação da Wexford" + (v.comentario ? "\n" + v.comentario : ""); const n = id => (GALERIA.find(g => g[0] === id) || [, id])[1]; return [v.principal && "Principal: " + n(v.principal), v.secundaria && "Segunda opção: " + n(v.secundaria), (v.atencao || []).length && "Chamou atenção: " + v.atencao.join(", "), v.comentario].filter(Boolean).join("\n"); }
      case "paginas": return v.orientacao && !(v.sel || []).length ? ORI_TXT : (v.sel || []).map((k, i) => (i + 1) + ". " + pgNome(q, k) + (v.principal === k ? " (principal)" : "") + (v.det && v.det[k] ? " — " + v.det[k] : "")).join("\n") + (v.orientacao && (v.sel || []).length ? "\n" + ORI_TXT : "");
      case "recursos": return [(v.sel || []).map(k => rot(q, k) + (v.prio && v.prio[k] ? " (" + PRIO[v.prio[k]] + ")" : "") + (v.det && v.det[k] && (v.det[k].ferramenta || v.det[k].resultado) ? " — " + [v.det[k].ferramenta, v.det[k].resultado].filter(Boolean).join(": ") : "")).join("\n"), v.orientacao && ORI_TXT].filter(Boolean).join("\n");
      case "materiais": return Object.entries(v).filter(([, x]) => x && x.modo).map(([k, x]) => rot(q, k) + ": " + ({ link: op.semLinks ? "link informado (ver no CRM)" : "link " + (x.link || ""), depois: "envio depois", producao: "pede produção", na: "não se aplica" }[x.modo] || x.modo) + (x.resp ? " · resp.: " + x.resp : "") + (x.prazo ? " · até " + dataBR(x.prazo) : "")).join("\n");
      default: return String(v);
    }
  }
  window.WX_BRIEFING = { modelos: [comercial, tecnico], GALERIA, vals, cond, visiveis, validar, vazio, rot, pgNome, texto, ORI_TXT, PRIO,
    AVISO_ESCOPO: "Vamos avaliar os itens escolhidos junto com o escopo contratado. Qualquer alteração de prazo ou valor será combinada com você." };
})();
