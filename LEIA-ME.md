# CRM de uso próprio Wexford — Supabase + Vercel

## Arquivos desta pasta

| Arquivo | Para que serve |
| --- | --- |
| `index.html` | O CRM inteiro (mesmo visual e funções da versão no Claude), agora salvando no Supabase e com login |
| `config.js` | Onde você cola a URL e a chave pública do seu projeto Supabase |
| `logo.webp`, `emblema.webp` | Logo da tela de entrada e emblema do menu |
| `supabase/001_tabelas.sql` | Cria as tabelas e a segurança (cada usuário só vê os próprios dados) |
| `assinar.html` | Página pública onde o cliente lê e assina o contrato pelo link |
| `supabase/003_link_assinatura.sql` | Link de assinatura: funções seguras que mostram e assinam só aquele contrato (já aplicado) |
| `orcamento.html` | Página pública “Peça seu orçamento”: quem preenche vira lead quente no CRM |
| `supabase/004_leads.sql` | Tabela de leads e captação segura com consentimento LGPD e limite anti-spam (já aplicado) |
| `chatbot.js` | Chatbot com menu de botões para qualquer site: gera leads quentes no CRM ou manda para o WhatsApp |
| `supabase/002_importar_dados.sql` | Traz os dados que você já tinha: 3 clientes, 2 despesas, 2 contratos e as configurações |

## Passo a passo

### 1. Criar as tabelas
Supabase → projeto **CRM de uso próprio Wexford** → **SQL Editor** → **New query** → cole o conteúdo de `supabase/001_tabelas.sql` → **Run**.

### 2. Criar o seu usuário
**Authentication → Users → Add user → Create new user**: seu e-mail e uma senha forte, com **Auto Confirm User** marcado.

Depois, para ninguém mais criar conta: **Authentication → Sign In / Providers** → desligue **Allow new users to sign up**.

### 3. Importar os seus dados
Abra `supabase/002_importar_dados.sql`, troque `SEU_EMAIL_AQUI` (linha 10) pelo e-mail do passo 2, cole no **SQL Editor** e clique em **Run**.
No final aparece a conferência: 3 clientes, 2 despesas e 2 contratos.

> As tabelas têm o prefixo `crm_` (crm_clientes, crm_despesas, crm_contratos, crm_configuracoes) para nunca se misturar com outros projetos.

### 4. Ligar o CRM ao Supabase
**Project Settings → API**: copie a **Project URL** e a chave **anon public** (ou **publishable**) e cole no `config.js`.

> Nunca use a chave **service_role** (secret) no `config.js`. A chave anon é pública por natureza; quem protege os dados é a segurança (RLS) do passo 1.

### 5. Testar no computador
Dê dois cliques no `index.html`. Deve aparecer a tela de login. Entre com o e-mail e a senha do passo 2.

### 6. Publicar na Vercel
1. Crie um repositório no GitHub (conta `comercialwexfordtechnologies-png`), por exemplo `crm-wexford`, e envie os arquivos desta pasta.
2. Na Vercel: **Add New → Project** → importe o repositório → **Framework Preset: Other**, sem comando de build → **Deploy**.
3. Opcional: em **Settings → Domains**, ligue um domínio seu, como `crm.wexfordtechnologies.com.br`.

## Link de assinatura para o cliente
1. Em **Contratos**, abra um contrato em rascunho e clique em **Gerar link de assinatura** (vale 7 dias).
2. Clique em **Enviar no WhatsApp** (abre a conversa com o número do cliente e a mensagem pronta) ou **Copiar link**.
3. O cliente abre no celular, confere o contrato, preenche nome e CPF/CNPJ, assina com o dedo e marca "li e concordo".
4. No CRM, clique em **Verificar assinatura**: o contrato passa a **Assinado**, com data, hora, IP, aparelho e código de autenticação.
- O link só abre aquele contrato, não dá acesso ao resto do CRM e deixa de funcionar depois da assinatura.
- Funciona com o CRM publicado na Vercel (pelo arquivo do computador o link não abre para o cliente).

## Leads quentes
- **Radar de intenção:** escolha a cidade e o serviço e abra buscas prontas no Google, 99Freelas, Workana, GetNinjas, LinkedIn, X, Facebook e Reddit, com frases de quem está procurando o serviço. Encontrou alguém? **+ Adicionar lead**.
- **Link de captação:** a página `orcamento.html?f=…` (veja o link no menu). Coloque na bio do Instagram, no site e no WhatsApp Business. Cada pedido entra como lead **quente**, com o consentimento LGPD registrado.
- **Termômetro:** quente, morno ou frio; status novo, contatado, convertido ou descartado. O botão **WhatsApp** abre a conversa com mensagem pronta e marca o lead como contatado.
- **Virar cliente:** cria o cliente no funil (etapa Qualificados) com os dados e os serviços de interesse.
- A **Prospecção** (empresas sem site) agora também cai em Leads quentes, como **morno**.
- Leads só de pessoas que pediram contato ou que publicaram o pedido publicamente; nada de coleta automática de dados.

## Chatbot do site (gratuito, menu de botões)
- Já está ativo na página de orçamento (balão no canto da tela).
- Apresenta os serviços, responde dúvidas frequentes, coleta nome, WhatsApp, empresa e cidade com consentimento LGPD e envia para **Leads quentes**, com o resumo da conversa.
- Para colocar no site da Wexford: em **Leads quentes → Chatbot do site**, copie o código e cole antes de `</body>`.
- Para sites de clientes: copie o **modelo**, troque empresa, WhatsApp, cor, serviços e perguntas. Sem a parte do Supabase, os pedidos vão direto para o WhatsApp do cliente.
- Textos padrão (serviços e perguntas) ficam no começo do `chatbot.js` e podem ser trocados pelo `window.WX_CHAT`.

## Cobrança de parcelas e mensalidades
- Em **Clientes**, cada cliente com parcela ou mensalidade em aberto tem os botões **Cobrar por e-mail** e **Cobrar no WhatsApp**.
- A mensagem já sai pronta: parcela (ex.: 2 de 3), valor, vencimento, chave Pix e seus contatos. Se estiver vencida, vira "Lembrete".
- O e-mail abre no seu programa de e-mail (Gmail, Outlook…) para você revisar e enviar. O cliente precisa ter e-mail cadastrado.
- A chave Pix fica em **Contratos → Dados da Wexford**.

## Recuperação de senha
- Na tela de login, **Esqueci minha senha** envia um link para o seu e-mail. Ao abrir o link, o CRM mostra a tela **Nova senha**.
- Já logado, o botão **Trocar senha** no menu muda a senha na hora.
- Para o link do e-mail voltar para o lugar certo: no Supabase, **Authentication → URL Configuration**, coloque em **Site URL** o endereço do CRM na Vercel (por exemplo `https://crm-wexford.vercel.app`) e adicione o mesmo endereço em **Redirect URLs**.
- O link de recuperação só funciona com o CRM publicado (Vercel). Abrindo o arquivo direto do computador, o e-mail chega, mas o link não tem para onde voltar.
- O envio de e-mails padrão do Supabase tem limite de poucos e-mails por hora; para uso próprio é suficiente.

## O que mudou em relação à versão no Claude
- Tela de login com e-mail e senha, recuperação de senha e botões **Trocar senha** e **Sair** no menu.
- Os dados ficam no seu Supabase.
- O botão **Baixar contrato** baixa o arquivo direto no navegador.

## Próximas etapas (quando quiser)
- Link de assinatura para o cliente assinar à distância (com IP, data e hora).
- Cobrança automática por e-mail e WhatsApp no vencimento.
- Integração com o Asaas (boletos e Pix com baixa automática).
