# ADR-0004: Políticas da Empresa, SEO, Google Ads, Meta Pixel e Conformidade LGPD

- **Status:** Aceita
- **Data:** 2026-12-17
- **Autores:** Time de Engenharia & Produto — Cabeceiras Top Sul

---

## 1. Contexto

Com a unificação da plataforma no domínio oficial `https://www.cabeceirastopsul.xperiencehubs.com` (Vercel Fullstack + Neon Postgres + Sanity CMS + thirdweb), o projeto coleta dados pessoais sensíveis à operação (nome, e-mail, WhatsApp, endereço completo de entrega/instalação) e precisa estar preparado para **tráfego orgânico (SEO)**, **tráfego pago (Google Ads e Meta/Facebook Pixel)** e **conformidade legal (LGPD — Lei nº 13.709/2018 e Código de Defesa do Consumidor)**.

---

## 2. Políticas da Empresa (Comerciais e Operacionais)

1. **Identificação do Controlador / Fornecedor:**
   - **Razão Social:** Cabeceiras Top Sul Ltda.
   - **CNPJ:** `49.038.517/0001-69`
   - **Sede e Área de Atuação:** São Paulo, SP e Grande São Paulo (entrega e instalação própria).
   - **Canal Oficial de Atendimento & Privacidade (DPO):** `govinda777@gmail.com` / WhatsApp `(11) 98203-8927` (configurável via `NEXT_PUBLIC_DPO_EMAIL`).
2. **Regras Comerciais de Pré-Orçamento, Pagamento e Produção (alinhadas à ADR-0003):**
   - O pré-orçamento guiado no site é gratuito e gera um `lead` vinculado ao cliente autenticado.
   - A fabricação sob medida (`Em Fabricação`) só inicia após confirmação de **`Sinal pago`** (`partial`) ou **`Quitado`** (`paid`) com registro do código da transação (`payment_code`).
   - A conclusão do pedido (`Concluído`) exige quitação integral (**`Quitado`**).
   - **Personalização sob medida:** produtos estofados são produzidos conforme medidas de parede, recortes de tomadas e tecido escolhidos pelo cliente; eventuais alterações após o início do corte na marcenaria devem ser negociadas diretamente com a equipe antes da etapa de estofamento.
   - **Agendamento de Entrega e Instalação:** realizado por região e período (`Manhã 08h–12h`, `Tarde 13h–17h`, `Noite 18h–21h`), visível em tempo real em `/meus-pedidos`.
3. **Transparência Pública:**
   - Publicação das rotas institucionais **`/termos`** (Termos de Serviço e Políticas Comerciais) e **`/politica-de-privacidade`** (Política de Privacidade e Cookies — LGPD), acessíveis permanentemente no rodapé da vitrine.

---

## 3. Estratégia e Arquitetura de SEO

1. **Domínio Canônico Único:**
   - Toda a aplicação responde sob `https://www.cabeceirastopsul.xperiencehubs.com`, evitando conteúdo duplicado entre múltiplos hosts.
   - `DEFAULT_SITE_SETTINGS.canonicalUrl` em `src/lib/sanity.ts` e `generateMetadata()` em `src/app/layout.tsx` apontam para o domínio oficial (sobreponível via Sanity `siteSettings`).
2. **Controle de Indexação (`src/app/robots.ts`):**
   - **Permitido (`Allow: /`):** vitrine `/`, `/politica-de-privacidade` e `/termos`.
   - **Bloqueado (`Disallow`):** `/api/`, `/interno`, `/admin`, `/meus-pedidos` e `/studio` — protegendo áreas logadas e administrativas de aparecerem em buscadores.
3. **Mapa do Site (`src/app/sitemap.ts`):**
   - Geração dinâmica de `/sitemap.xml` listando `/`, `/politica-de-privacidade` e `/termos` com `changeFrequency` e `priority` adequados.
4. **Dados Estruturados JSON-LD (`LocalBusiness` / `HomeAndConstructionBusiness`):**
   - Injetados em `src/app/page.tsx` com razão social, CNPJ, cidade/estado (`São Paulo, SP`), telefone/WhatsApp, URL oficial e `aggregateRating` quando disponível no Google Reviews.
5. **Core Web Vitals & Semântica:**
   - Imagens otimizadas (`AVIF`/`WebP` via `next/image`), fontes otimizadas via `next/font/google` e SSR/ISR na região `gru1` (São Paulo).

---

## 4. Google Ads, GA4 e Meta (Facebook) Pixel

### 4.1. Variáveis de Ambiente

| Variável | Escopo | Finalidade |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_GOOGLE_ADS_ID` | Público (opcional) | ID da conta Google Ads (`AW-XXXXXXXXXX`) para `gtag.js` e conversões |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Público (opcional) | ID de medição GA4 (`G-XXXXXXXXXX`) |
| `NEXT_PUBLIC_META_PIXEL_ID` | Público (opcional) | ID do Meta/Facebook Pixel |
| `META_CAPI_ACCESS_TOKEN` | Privado (somente servidor Vercel) | Token da Meta Conversions API (CAPI) para deduplicação e eventos server-side |

### 4.2. Google Consent Mode v2 (Obrigatório)

- Antes de qualquer tag de marketing ou analytics disparar, o `ConsentAndTracking` inicializa o `gtag('consent', 'default', ...)` com todos os sinais bloqueados:
  - `ad_storage: 'denied'`
  - `ad_user_data: 'denied'`
  - `ad_personalization: 'denied'`
  - `analytics_storage: 'denied'`
- Os scripts de **Google Ads / GA4** (`googletagmanager.com/gtag/js`) e **Meta Pixel** (`connect.facebook.net/en_US/fbevents.js`) **só são carregados e executados após consentimento explícito** do usuário no banner de cookies.
- Rotas privadas/internas (`/interno`, `/admin`, `/studio`) **nunca** carregam scripts de Google Ads ou Meta Pixel.

### 4.3. Funil de Eventos de Conversão

| Etapa do Funil | Evento Google (GA4 / Ads) | Evento Meta Pixel / CAPI | Observações |
| :--- | :--- | :--- | :--- |
| Visita à vitrine (`/`) | `page_view` | `PageView` | Somente após aceite |
| Seleção de linha/combo | `view_item` | `ViewContent` | Sem envio de PII |
| Início do pré-orçamento | `begin_checkout` | `InitiateCheckout` | No Passo 1 autenticado |
| Envio do pré-orçamento (Passo 4) | `generate_lead` / `conversion` | `Lead` | Deduplicação via `event_id` único |
| Pagamento confirmado (`Sinal pago` / `Quitado`) | Offline Conversion (Ads) | `Purchase` (CAPI server-side) | Somente servidor com SHA-256 de e-mail/telefone |

---

## 5. Conformidade LGPD (Lei nº 13.709/2018)

1. **Inventário de Dados Pessoais Coletados:**
   - **Identificação:** nome completo, e-mail, identificador `thirdweb_address`.
   - **Contato:** telefone/WhatsApp.
   - **Endereço de Entrega/Instalação:** CEP, cidade, UF, logradouro, número, complemento e bairro (salvos em `orders` e nos dados privados do cliente em `users`).
   - **Especificações do Pedido:** tamanho da cama, medidas da parede, existência de tomadas e observações.
2. **Bases Legais (Art. 7º da LGPD):**
   - **Execução de contrato ou procedimentos preliminares a pedido do titular (Art. 7º, V):** pré-orçamento, fabricação, agendamento e instalação.
   - **Cumprimento de obrigação legal ou regulatória (Art. 7º, II):** guarda de registros de pedidos quitados/fiscais.
   - **Consentimento do titular (Art. 7º, I):** disparo de cookies e tags de **Analytics** e **Marketing** (Google Ads / Meta Pixel).
3. **Suboperadores e Residência de Dados:**
   - **Neon Postgres (`aws-sa-east-1`, São Paulo):** armazenamento transacional criptografado em trânsito (TLS) com isolamento por **Row-Level Security (RLS)** e **RBAC**.
   - **Vercel (`gru1`, São Paulo):** hospedagem da aplicação e rotas `/api/*`.
   - **thirdweb:** autenticação por e-mail OTP, Google e Passkey (armazenamento técnico estritamente necessário em `localStorage`).
   - **Sanity CMS:** apenas conteúdo editorial e catálogo público (nenhum dado pessoal de cliente).
   - **Google LLC & Meta Platforms Inc.:** apenas mediante consentimento explícito de cookies de medição/marketing.
4. **Banner de Consentimento e Revogação:**
   - Banner discreto no rodapé com opções granulares (**Aceitar todos**, **Somente essenciais** e **Personalizar Analytics / Marketing**) e botão permanente **Preferências de Cookies** no rodapé para alterar ou revogar a qualquer momento.
   - Ciência explícita no Passo 4 do pré-orçamento com links diretos para `/politica-de-privacidade` e `/termos`.
5. **Direitos do Titular (Art. 18 da LGPD):**
   - **Acesso e confirmação:** disponíveis em tempo real em `/meus-pedidos`.
   - **Correção, portabilidade/exportação, revogação e eliminação/anonimização:** atendidas pelo canal oficial do DPO (`NEXT_PUBLIC_DPO_EMAIL`), resguardados os prazos legais de retenção fiscal para pedidos já quitados.
