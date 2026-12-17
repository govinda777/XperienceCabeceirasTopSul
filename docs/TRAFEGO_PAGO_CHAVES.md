# Passo a Passo: Gerar e Configurar Chaves de Tráfego Pago (Google Ads, GA4 & Meta Pixel)

Este guia mostra exatamente onde gerar cada identificador de rastreamento e como ativá-lo na Vercel e no `.env.local` em conformidade com a **LGPD / Consent Mode v2** ([ADR-0004](adr/0004-politicas-empresa-seo-e-lgpd.md)).

---

## 1. Google Analytics 4 (`NEXT_PUBLIC_GA_MEASUREMENT_ID`)

1. Acesse [analytics.google.com](https://analytics.google.com) com a conta Google da empresa.
2. Clique em **Administrador** (ícone de engrenagem no canto inferior esquerdo) → **Criar → Propriedade**.
3. Preencha o nome (`Cabeceiras Top Sul`), fuso horário (`Brasil — São Paulo`) e moeda (`Real brasileiro - BRL`).
4. Em **Coleta e modificação de dados → Fluxos de dados → Adicionar fluxo → Web**:
   - **URL do site:** `https://www.cabeceirastopsul.xperiencehubs.com`
   - **Nome do fluxo:** `Vitrine Cabeceiras Top Sul`
5. Copie o **ID da métrica** no formato **`G-XXXXXXXXXX`**.
   - Essa será a variável **`NEXT_PUBLIC_GA_MEASUREMENT_ID`**.

---

## 2. Google Ads (`NEXT_PUBLIC_GOOGLE_ADS_ID`)

1. Acesse [ads.google.com](https://ads.google.com) na conta de anúncios da Cabeceiras Top Sul.
2. No menu lateral, vá em **Metas → Conversões → Resumo** (ou **Ferramentas → Gerenciador de tags / Tag do Google**).
3. Clique em **+ Nova ação de conversão → Site**:
   - Informe `https://www.cabeceirastopsul.xperiencehubs.com` e clique em **Verificar**.
   - Crie uma conversão de **Categoria:** `Enviar formulário de lead` (ou `Contato`), associada ao evento **`generate_lead`** já disparado pelo sistema no Passo 4 do pré-orçamento.
4. Na tela de **Configuração da Tag do Google** (ou **Admin → Tag do Google**), copie o ID no formato **`AW-XXXXXXXXXX`**.
   - Essa será a variável **`NEXT_PUBLIC_GOOGLE_ADS_ID`**.

> **Dica:** dentro do Google Ads, você também pode vincular a propriedade do **GA4** em **Administrador → Contas vinculadas → Google Analytics (GA4)** para importar o evento `generate_lead` automaticamente como conversão primária.

---

## 3. Meta / Facebook Pixel (`NEXT_PUBLIC_META_PIXEL_ID` e `META_CAPI_ACCESS_TOKEN`)

1. Acesse o [Gerenciador de Eventos da Meta (Events Manager)](https://business.facebook.com/events_manager2).
2. No menu esquerdo, clique em **Conectar fontes de dados (+)** → selecione **Web** → clique em **Conectar**.
3. Dê o nome `Pixel Cabeceiras Top Sul` e informe a URL `https://www.cabeceirastopsul.xperiencehubs.com`.
4. Na aba **Configurações** do conjunto de dados criado:
   - Copie o **ID do conjunto de dados / Pixel** (sequência numérica de 15–16 dígitos).
   - Essa será a variável **`NEXT_PUBLIC_META_PIXEL_ID`**.
5. *(Opcional — para API de Conversões / CAPI server-side)*:
   - Na mesma aba **Configurações**, role até **API de Conversões → Configurar integração direta → Gerar token de acesso**.
   - Copie o token gerado e salve **exclusivamente** no servidor como **`META_CAPI_ACCESS_TOKEN`** (nunca use `NEXT_PUBLIC_` para esse token).
6. Em **Domínios autorizados (Lista de permissões de tráfego)** dentro do Gerenciador de Eventos, garanta que `www.cabeceirastopsul.xperiencehubs.com` esteja permitido.

---

## 3.5. OpenAI / ChatGPT Ads (`NEXT_PUBLIC_OPENAI_PIXEL_ID` e `OPENAI_CONVERSIONS_API_KEY`)

1. Acesse [ads.openai.com](https://ads.openai.com) (**OpenAI Ads Manager**).
2. Vá em **Conversions → Data Sources** e crie uma nova fonte de dados para gerar seu **Pixel ID**.
3. Crie os eventos de conversão desejados (ex.: `lead_created`, já disparado pelo sistema no Passo 4 do pré-orçamento com deduplicação por `event_id` e captura automática do parâmetro `?oppref=...`).
4. Salve o Pixel ID em **`NEXT_PUBLIC_OPENAI_PIXEL_ID`** (e, opcionalmente, a chave gerada em **Tools → Conversions** em **`OPENAI_CONVERSIONS_API_KEY`** apenas no servidor da Vercel).

---

## 4. Onde Configurar as Variáveis

### Produção (Vercel — obrigatório para o site no ar)

1. Acesse [vercel.com](https://vercel.com) → projeto **`xperience-cabeceiras-top-sul`** → **Settings → Environment Variables**.
2. Adicione as variáveis para **Production** (e **Preview**, se desejar):
   ```env
   NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
   NEXT_PUBLIC_GOOGLE_ADS_ID=AW-XXXXXXXXXX
   NEXT_PUBLIC_META_PIXEL_ID=123456789012345
   META_CAPI_ACCESS_TOKEN=seu_token_privado_opcional
   ```
   *(Ou via CLI na raiz do projeto: `npx vercel env add NEXT_PUBLIC_GOOGLE_ADS_ID production`.)*
3. Faça um **Redeploy** na Vercel (ou um novo push) para o Next.js embutir as novas variáveis `NEXT_PUBLIC_*` no build.

### Desenvolvimento local (`.env.local`)

Adicione as mesmas chaves no `.env.local` (não versionado no Git) apenas se quiser depurar os disparos localmente.

---

## 5. Como Validar Após Configurar

1. Acesse `https://www.cabeceirastopsul.xperiencehubs.com/` em uma **aba anônima**.
2. **Antes de aceitar cookies:** confirme no Network / extensões (**Tag Assistant** e **Meta Pixel Helper**) que nenhuma tag de marketing foi disparada (`Consent Mode` em `denied`).
3. **Clique em "Aceitar todos" no banner LGPD:** confirme o disparo de `PageView` no Meta Pixel e `page_view` no GA4/Google Ads.
4. **Teste o funil de pré-orçamento** acessando com parâmetros de campanha, por exemplo:
   `https://www.cabeceirastopsul.xperiencehubs.com/?utm_source=google&utm_medium=cpc&utm_campaign=teste&gclid=test123`
   - Ao logar no Passo 1: dispara `begin_checkout` / `InitiateCheckout`.
   - Ao enviar no Passo 4: dispara `generate_lead` / `Lead` e grava `Origem: utm_source=google, utm_medium=cpc, utm_campaign=teste, gclid=test123` nas observações do lead no Neon (`/interno`).
5. **Rotas internas (`/interno`, `/admin`, `/studio`):** nunca carregam scripts do Google Ads ou Meta Pixel.
