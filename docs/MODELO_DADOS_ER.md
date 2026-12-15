# Modelo de Dados, Entidade-Relacionamento (ER) e Isolamento (Neon + Sanity)

Este documento apresenta a arquitetura de dados do projeto **Xperience Cabeceiras Top Sul**, separando claramente:
- **Sanity CMS (Público / Editorial):** conteúdo do site, SEO, catálogo de produtos e fotos (`cdn.sanity.io`).
- **Neon Postgres (Privado / Transacional):** usuários, roles, pedidos do Kanban e agendamentos de entrega/instalação.
- **thirdweb SDK v5 (Autenticação):** login de clientes (`/meus-pedidos`) e equipe (`/interno`).

---

## 1. Diagrama Entidade-Relacionamento (Mermaid)

```mermaid
erDiagram
    %% ===== SANITY CMS (CONTEÚDO & SEO - DATASET PÚBLICO) =====
    SITE_SETTINGS ||--o{ GALLERY_PROJECT : "contém"
    SITE_SETTINGS ||--o{ COMBO_OFFER : "contém"
    SITE_SETTINGS }o--o| SANITY_IMAGE_ASSET : "heroImage / ogImage"
    GALLERY_PROJECT }o--|| SANITY_IMAGE_ASSET : "image"
    COMBO_OFFER }o--|| SANITY_IMAGE_ASSET : "image"

    %% ===== NEON POSTGRES (DADOS PRIVADOS & TRANSACIONAIS) =====
    USERS ||--o{ ORDERS : "acompanha seus pedidos (customer_id)"
    USERS ||--o{ ORDERS : "gerencia no Kanban (team/admin)"
    ORDERS }o--|| ROUTE_GROUP : "agrupado por data + zona"

    SITE_SETTINGS {
        string _id "Sanity: siteSettings (singleton)"
        string seoTitle "Tag <title>"
        string seoDescription "Meta description"
        string[] seoKeywords "Palavras-chave SEO"
        string canonicalUrl "URL canônica"
        string heroBadge "Selo de prova social"
        string heroHeadline "H1 principal"
        string heroSubheadline "Subtítulo"
        string heroCaption "Legenda da foto Hero"
        string whatsappNumber "DDI + DDD + número"
        string companyFooter "Razão social / CNPJ / SP"
    }

    GALLERY_PROJECT {
        string _key "Sanity: item de galeria"
        string title "Título do projeto real"
        string tag "Categoria / destaque"
        image image "Ref para sanity.imageAsset"
    }

    COMBO_OFFER {
        string _key "Sanity: combo/linha"
        string badge "Selo do card"
        string title "Nome do combo/linha"
        string subtitle "Subtítulo"
        string description "Descrição curta"
        string[] highlights "Lista de diferenciais"
        image image "Ref para sanity.imageAsset"
    }

    PRODUCT {
        string _id "Sanity: catálogo público"
        string title "Nome do produto"
        string category "cabeceira | cortina | combo | express_diy | revitalizacao"
        string tier "start | intermediaria | sofisticacao"
        string summary "Descrição"
        number startingPrice "Valor inicial estimado (R$)"
    }

    SANITY_IMAGE_ASSET {
        string _id "Sanity: image-...-jpg"
        string sha1hash "Deduplicação SHA-1 no seed"
        string url "CDN Sanity (cdn.sanity.io)"
    }

    USERS {
        uuid id PK "Neon Postgres: ID interno"
        text thirdweb_address UK "Endereço/ID autenticado na thirdweb"
        text role "customer | team | admin"
        text name "Nome completo"
        text email "E-mail"
        text phone "WhatsApp"
        timestamptz created_at "Data de criação"
    }

    ORDERS {
        uuid id PK "Neon Postgres: ID do lead/pedido"
        uuid customer_id FK "Ref -> users.id (preenchido ao virar pedido)"
        text sanity_product_id "Ref lógica opcional -> Sanity product._id"
        text record_type "lead | order (lead vira pedido ao aprovar)"
        text payment_status "pending | partial | paid | refunded"
        text customer_name "Nome do cliente"
        text phone "WhatsApp / Telefone"
        text profile "reforma_completa | renovacao_rapida | arquiteto_designer"
        text stage "prospeccao | orcamento_aprovado | fabricacao | logistica_instalacao | concluido"
        text fabrication_substage "corte_marcenaria | estofamento | acabamento | checklist_qualidade"
        text product_summary "Resumo do produto/combo"
        text bed_size "Tamanho da cama / parede"
        text fabric_choice "Tecido e cor"
        boolean has_outlets "Possui tomadas/interruptores"
        text neighborhood "Bairro"
        text region_zone "Zona Sul | Zona Oeste | Centro | Zona Leste | Zona Norte | Grande SP"
        date scheduled_date "Data agendada"
        text scheduled_period "manha | tarde | noite"
        text notes "Observações técnicas internas"
        timestamptz created_at "Data de criação"
    }

    ROUTE_GROUP {
        date date "Derivado: data da rota"
        text region_zone "Derivado: zona agrupada"
        boolean same_zone_optimized "True se >= 2 paradas na mesma zona"
        number estimated_km_saved "Economia estimada de deslocamento"
    }
```

---

## 2. Como Funciona o Isolamento de Dados (Multi-tenancy & RLS)

Para garantir de forma **simples e segura** que um cliente **nunca veja o pedido de outro cliente**, usamos uma arquitetura em 3 camadas entre **thirdweb**, **Next.js (servidor)** e **Neon Postgres**:

1. **Autenticação (Quem é você? — `thirdweb`):**
   - O usuário entra na área logada (`/meus-pedidos` ou `/interno`) usando **thirdweb SDK v5**.
   - O frontend envia o token/assinatura da sessão para as **API Routes do Next.js** (`/api/orders`), nunca consultando o banco diretamente do navegador.

2. **Autorização por Role (O que você pode fazer? — Next.js Server):**
   - O servidor busca o usuário na tabela `users` do **Neon Postgres** pelo `thirdweb_address`.
   - Se `role === 'customer'`: a consulta SQL filtra obrigatoriamente por **`WHERE customer_id = currentUser.id`**. Mesmo que alguém tente alterar o ID na URL, o servidor só retorna pedidos cujo `customer_id` pertence ao usuário logado.
   - Se `role === 'team'` ou `'admin'`: o acesso ao Kanban completo (`/interno`) e à atualização de etapas/rotas é liberado.

3. **Trava no Banco de Dados (Row-Level Security — `RLS` no Neon Postgres):**
   - Além do filtro na API, o **Neon Postgres** permite ativar **Row-Level Security (RLS)** diretamente na tabela `orders`, bloqueando qualquer leitura cruzada no nível do próprio banco:
     ```sql
     ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

     CREATE POLICY customer_own_orders ON orders
       FOR SELECT
       USING (customer_id = current_setting('app.current_user_id')::uuid);
     ```

---

## 3. Mini CRM & Visibilidade do Kanban (Equipe vs. Cliente)

1. **Captura automática do Lead (Clique no WhatsApp):**
   - Toda vez que o visitante clica em **"Enviar Pré-Orçamento no WhatsApp"** no fluxo guiado, os dados preenchidos são gravados automaticamente como um novo registro na tabela `orders` (`record_type = 'lead'`, `stage = 'prospeccao'`) no **Neon Postgres**, antes de abrir o WhatsApp.
2. **Conversão de Lead em Pedido + Pagamento:**
   - Na área logada da equipe (`/interno`), a fábrica visualiza os leads no Mini CRM, registra o avanço do pagamento (`payment_status`) e, ao aprovar o orçamento, converte o registro para `record_type = 'order'`, vinculando o `customer_id`.
3. **Mesmo Kanban, Visibilidade Filtrada por Papel:**

| Coluna / Informação | Equipe / Fábrica (`/interno`) | Cliente (`/meus-pedidos`) |
| :--- | :--- | :--- |
| **Pedido Entrando / Prospecção (Leads)** | Visível (todos os leads do CRM) | Oculta (coluna interna) |
| **Notas Técnicas & Financeiro Interno** | Visível (`payment_status`, `notes`) | Oculta (apenas status resumido do próprio pedido) |
| **Orçamento Aprovado** | Visível (todos os pedidos) | Visível (**somente seus pedidos**) |
| **Em Fabricação (e subetapas)** | Visível (todos + controle de subetapas) | Visível (**somente seus pedidos**, leitura) |
| **Logística & Instalação Agendada** | Visível (todos + roteirizador de rotas) | Visível (**somente sua data/período agendado**) |
| **Concluído** | Visível (todos) | Visível (**somente seus pedidos** + guia de conservação) |

---

## 4. Autenticação & Permissões por Perfil (RBAC)

| Role | Onde Acessa | Banco Sanity (Público) | Banco Neon Postgres (Privado) |
| :--- | :--- | :--- | :--- |
| **`visitor`** | Site público (`/`) | Lê `siteSettings`, `product` e fotos | Sem acesso |
| **`customer`** | Área do Cliente (`/meus-pedidos`) | Lê `siteSettings` e `product` | Lê **apenas** `orders` com seu `customer_id` |
| **`team`** | Painel da Equipe (`/interno`) | Lê `siteSettings` e `product` | Lê e atualiza **todos** os `orders` no Kanban e rotas |
| **`admin`** | `/interno` + `/studio` | Edita `siteSettings` (SEO/conteúdo) e `product` | Acesso total a `users` e `orders` |

---

## 5. Origem e Fluxo dos Dados (Data Lineage)

| Dado / Entidade | Banco / Origem Primária | Fallback Local (Sem Env) | Onde é Consumido |
| :--- | :--- | :--- | :--- |
| **`siteSettings` (SEO + Conteúdo)** | **Sanity CMS (Free)** via `seed-sanity.mjs` e `/studio` | `DEFAULT_SITE_SETTINGS` em [`src/lib/sanity.ts`](../src/lib/sanity.ts) | `generateMetadata()` em [`layout.tsx`](../src/app/layout.tsx) e [`page.tsx`](../src/app/page.tsx) |
| **`sanity.imageAsset` (Fotos)** | **Sanity Asset Pipeline** (upload SHA-1 de `public/images/galeria/`) | Arquivos estáticos em `public/images/galeria/` | Hero, Galeria de Projetos, Combos e Open Graph |
| **`product` (Catálogo)** | **Sanity CMS (Free)** em `/studio` | Lista padrão em `DEFAULT_SITE_SETTINGS` | Site público e referência de pedidos |
| **Pré-Orçamento (Lead)** | **Fluxo Guiado** ([`PreServiceFlow.tsx`](../src/components/PreServiceFlow.tsx)) → WhatsApp (`wa.me`) | — (100% client-side) | WhatsApp comercial da Top Sul |
| **`users` e `orders` (Kanban)** | **Neon Postgres (Free Tier — Privado)** via API Next.js | `INITIAL_DEMO_ORDERS` em [`src/lib/sanity.ts`](../src/lib/sanity.ts) | `/interno` (Equipe) e `/meus-pedidos` (Cliente) |
| **Roteirizador (`ROUTE_GROUP`)** | **Derivado em memória** (`useMemo`) a partir dos `orders` agendados | — | Bloco *Cálculo da Melhor Rota* em `/interno` |
