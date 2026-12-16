# ADR-0001: Arquitetura Desacoplada (Sanity CMS + Neon Postgres), Snapshot em Pedidos, RLS/RBAC e Testes BDD

- **Status:** Proposta (revisada com catálogo 100% no Sanity + snapshot no Neon + plano BDD)
- **Data:** 2026-12-16
- **Projeto:** Xperience Cabeceiras Top Sul
- **Escopo:** Apenas documentação/planejamento (sem alterações de código até aprovação)

---

## 1. Contexto e Problemas Identificados

Durante a revisão do modelo de dados atual (`db/schema.sql` e `docs/MODELO_DADOS_ER.md`), foram identificados os seguintes problemas:

1. **Separação de bancos (Sanity CMS vs. Neon Postgres) sem cópia de produto no pedido:**
   - O catálogo de produtos e combos pertence ao **Sanity CMS**, enquanto leads e ordens de serviço ficam no banco privado **Neon Postgres**.
   - Como são bancos distintos, não existe `FOREIGN KEY` física entre `orders` (Neon) e `product` (Sanity). Guardar apenas `sanity_product_id` em `orders` não suporta múltiplos itens por pedido e deixa o pedido vulnerável caso o produto seja editado ou removido no CMS no futuro.
   - **Solução:** criar `order_items` no Neon com referência lógica ao Sanity **+** uma **cópia fiel (snapshot imutável)** dos dados do produto no momento da criação do lead/pedido.
2. **Campos de entrega/endereço incompletos na documentação da tabela `orders`:**
   - A tabela `orders` precisa deixar explícitos todos os dados operacionais e logísticos da ordem: **endereço completo de instalação** (logradouro, número, complemento, bairro, cidade, UF, CEP, zona), **data e período agendado de entrega/instalação**, além do status financeiro e de produção.
3. **Relacionamento incompleto entre `users` e `orders`:**
   - `orders` precisa distinguir claramente o cliente dono do pedido (`customer_id`) e o colaborador responsável no Kanban (`assigned_to`), além de `converted_at` para auditar a conversão `lead -> order`.
4. **Isolamento de dados (RBAC + RLS) e Administração do Site:**
   - `/api/orders` precisa validar `users.role` no servidor (nunca confiar em `?role=team` na URL) e injetar contexto de sessão para que o **Row-Level Security (RLS)** do Neon Postgres isole `users`, `orders` e `order_items`.
   - A administração editorial/SEO/catálogo (`/studio` no Sanity) deve permanecer separada da operação de leads e ordens (`/interno` no Neon).

---

## 2. Decisão Arquitetural

### 2.1. Catálogo no Sanity CMS + Snapshot Imutável no Neon Postgres (`orders` e `order_items`)

- **No Sanity CMS (Público / Editorial):** ficam `siteSettings`, `galleryProject`, `product` (produtos individuais + especificações) e `comboOffer` (combos/agrupamentos que referenciam produtos do Sanity).
- **No Neon Postgres (Privado / Transacional):** ficam apenas `users`, `orders` e `order_items` (sem tabelas duplicadas `products` ou `product_bundles` no Neon).
- **Cópia do produto (`order_items`):** ao criar um `lead` ou `order`, a aplicação lê os dados atuais do produto/combo no Sanity e grava uma **cópia completa** em `order_items` (`sanity_product_id`, `sanity_bundle_id`, `product_sku`, `product_name`, `product_category`, `product_tier`, `unit_price`, `quantity`, `specifications` em `JSONB`). Se o preço ou nome mudar no Sanity depois, os pedidos históricos permanecem intactos.

```mermaid
erDiagram
    %% ===== SANITY CMS (CATÁLOGO, CONTEÚDO & SEO - PÚBLICO) =====
    SITE_SETTINGS ||--o{ GALLERY_PROJECT : "contém"
    SITE_SETTINGS ||--o{ COMBO_OFFER : "contém"
    COMBO_OFFER }o--|{ PRODUCT : "agrupa produtos"

    %% ===== NEON POSTGRES (DADOS PRIVADOS & TRANSACIONAIS) =====
    USERS ||--o{ ORDERS : "cliente (customer_id)"
    USERS ||--o{ ORDERS : "colaborador responsavel (assigned_to)"
    ORDERS ||--|{ ORDER_ITEMS : "contém snapshot de itens"
    PRODUCT }o..o{ ORDER_ITEMS : "ref lógica (sanity_product_id)"
    COMBO_OFFER }o..o{ ORDER_ITEMS : "ref lógica opcional (sanity_bundle_id)"
    ORDERS }o--|| ROUTE_GROUP : "agrupado por data + zona"

    USERS {
        uuid id PK
        text thirdweb_address UK
        text role "customer | team | admin"
        text name
        text email
        text phone
        timestamptz created_at
    }

    ORDERS {
        uuid id PK
        uuid customer_id FK "Ref -> users.id (obrigatório desde o lead)"
        uuid assigned_to FK "Ref -> users.id (colaborador responsável)"
        text record_type "lead | order"
        timestamptz converted_at "Data conversão lead -> order"
        text payment_status "pending | partial | paid | refunded"
        text customer_name
        text phone
        text profile "reforma_completa | renovacao_rapida | arquiteto_designer"
        text stage "prospeccao | orcamento_aprovado | fabricacao | logistica_instalacao | concluido"
        text fabrication_substage "corte_marcenaria | estofamento | acabamento | checklist_qualidade"
        text address_street "Logradouro da entrega/instalação"
        text address_number "Número"
        text address_complement "Complemento / Apto"
        text neighborhood "Bairro"
        text city "Cidade"
        text state "UF"
        text zip_code "CEP"
        text region_zone "Zona Sul | Zona Oeste | Centro | Zona Leste | Zona Norte | Grande SP"
        date scheduled_date "Data agendada de entrega/instalação"
        text scheduled_period "manha | tarde | noite"
        text notes "Observações técnicas internas"
        timestamptz created_at
        timestamptz updated_at
    }

    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK "Ref -> orders.id"
        text sanity_product_id "Ref lógica -> Sanity product._id"
        text sanity_bundle_id "Ref lógica opcional -> Sanity combo"
        text product_sku "Cópia SKU no momento do pedido"
        text product_name "Cópia nome do produto"
        text product_category "Cópia categoria"
        text product_tier "Cópia linha (start | intermediaria | sofisticacao)"
        numeric unit_price "Cópia preço unitário congelado (R$)"
        integer quantity "Quantidade"
        jsonb specifications "Cópia especificações (cama, parede, tecido, cor, tomadas)"
        timestamptz created_at
    }
```

### 2.2. Controle de Acesso (RBAC) e Isolamento com RLS em 3 Camadas

| Role (`users.role`) | Área | Acesso no Neon Postgres (Privado) | Acesso no Sanity CMS (Público) |
| :--- | :--- | :--- | :--- |
| **`customer`** | `/`, `/#pre-orcamento`, `/meus-pedidos` | Lê apenas seu próprio registro em `users` e seus próprios `orders` + `order_items` onde `record_type = 'order'`. Sem acesso a `notes` internas nem leads em `prospeccao`. | Apenas leitura pública (CDN). |
| **`team`** | `/interno` (Mini CRM, Kanban, Rotas) | Lê e atualiza todos os `orders` e `order_items`, converte `lead -> order` e agenda entregas/rotas. | Apenas leitura pública (CDN). |
| **`admin`** | `/interno` + `/studio` | Acesso total a `users` (gestão de colaboradores), `orders` e `order_items`. | **Administra o site:** edita produtos, combos, fotos, textos e SEO no `/studio`. |

**Travas de isolamento:**
1. **Login obrigatório (`thirdweb`):** exigido antes de enviar pré-orçamento no WhatsApp e para acessar `/meus-pedidos` e `/interno`.
2. **Validação no servidor (Next.js API):** `/api/orders` e `/api/leads` consultam `users` pelo `thirdweb_address` e ignoram qualquer `role` enviado na URL/body (`401` sem login, `403` para mutação por cliente).
3. **RLS no Neon Postgres:** a camada SQL injeta `SET LOCAL app.current_role` e `SET LOCAL app.current_user_id` na transação para aplicar policies em `users`, `orders` e `order_items`.

---

## 3. Planejamento de Testes de Integração BDD (Sanity + Neon)

Para validar o comportamento integrado entre **Sanity CMS** e **Neon Postgres** em todas as jornadas do usuário, adotaremos testes **BDD (Given / When / Then)** cobrindo os seguintes cenários:

### Jornada 1 — Captura de Pré-Orçamento com Snapshot (Visitante → Cliente Logado)
- **Dado** que existem produtos e combos ativos no catálogo do **Sanity CMS**
- **Quando** o usuário preenche o fluxo guiado em `/#pre-orcamento`, realiza login e clica em **"Enviar Pré-Orçamento no WhatsApp"**
- **Então** o sistema cria um `lead` em `orders` no **Neon Postgres** vinculado ao `customer_id`, grava uma cópia completa dos produtos/especificações em `order_items` e libera o envio para o WhatsApp.

### Jornada 2 — Imutabilidade do Snapshot após Edição no Sanity (Admin → Cliente)
- **Dado** que um pedido foi criado no **Neon** com cópia de um produto do **Sanity** (preço e nome originais)
- **Quando** o administrador altera o preço ou nome desse produto no **Sanity Studio (`/studio`)**
- **Então** o catálogo público exibe o novo valor, mas `order_items` do pedido já criado no **Neon** mantém o preço e especificações originais congelados.

### Jornada 3 — Isolamento de Dados do Cliente (RBAC + RLS)
- **Dado** que o **Cliente A** e o **Cliente B** possuem pedidos (`order`) e leads (`lead`) no **Neon**
- **Quando** o **Cliente A** acessa `/meus-pedidos` ou tenta consultar `/api/orders?role=team` ou mutar um pedido via `PATCH /api/orders`
- **Então** ele visualiza apenas os próprios `orders` (sem `notes` e sem `prospeccao`), a tentativa de forjar `role=team` retorna apenas seus dados e a tentativa de `PATCH` retorna **HTTP 403**.

### Jornada 4 — Operação da Equipe, Conversão e Agendamento de Rota (Colaborador)
- **Dado** que um colaborador (`team`) autenticado acessa `/interno`
- **Quando** ele converte um `lead` para `order`, preenche endereço completo, `scheduled_date` e `scheduled_period`
- **Então** o sistema grava `assigned_to`, `converted_at`, persiste o endereço/data no **Neon** e agrupa a entrega no roteirizador por zona e período.

---

## 4. Plano de Implementação

1. **Etapa 1 — Alinhamento Documental (Atual):** revisar esta ADR-0001 e o [MODELO_DADOS_ER.md](../MODELO_DADOS_ER.md).
2. **Etapa 2 — Schema Neon (`db/schema.sql`):** atualizar `orders` (endereço completo, entrega, `assigned_to`, `converted_at`), criar `order_items` com snapshot + referências lógicas ao Sanity e ativar RLS em `users`, `orders` e `order_items`.
3. **Etapa 3 — Integração Sanity ↔ Neon (`src/lib/neon.ts`, `/api/orders`, `/api/leads`):** buscar dados do produto/combo no Sanity ao criar lead/pedido, gravar snapshot em `order_items`, injetar `SET LOCAL` para RLS e blindar roles na API.
4. **Etapa 4 — Testes BDD e UI:** implementar a suíte de testes de integração BDD validando todas as jornadas entre Sanity e Neon, além dos ajustes em `/interno` e `/meus-pedidos`.
