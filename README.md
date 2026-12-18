# Xperience Cabeceiras Top Sul

![Status](https://img.shields.io/badge/status-em%20desenvolvimento-2e7d32?style=flat-square)
![Design](https://img.shields.io/badge/prot%C3%B3tipo-Google%20Stitch-5c6bc0?style=flat-square)
![Base](https://img.shields.io/badge/documenta%C3%A7%C3%A3o-NotebookLM-f9a825?style=flat-square)
![Localização](https://img.shields.io/badge/S%C3%A3o%20Paulo-SP-546e7a?style=flat-square)

> **Novo site + sistema de orçamento inteligente** para a **Cabeceiras Top Sul** — unindo design editorial acolhedor, pré-qualificação sem atrito e atendimento ponta a ponta em São Paulo.

---

## Protótipo e Referências do Projeto

| Recurso | Descrição | Link / Arquivo |
| :--- | :--- | :--- |
| **Produção (Cloudflare Workers)** | Aplicação completa (vitrine, pré-orçamento, `/meus-pedidos`, `/interno`, `/admin`, `/studio` e APIs) | [https://xperience-cabeceiras-top-sul-prod.govinda777.workers.dev/](https://xperience-cabeceiras-top-sul-prod.govinda777.workers.dev/) |
| **Protótipo do Site** | Landing page inicial gerada para o novo site | `top_sul_cabeceiras_landing_page.html` |
| **Guia de Setup (Open Source)** | Passo a passo de Neon, Sanity (IaC + Seed), thirdweb e Go-Live na Vercel | [docs/SETUP.md](docs/SETUP.md) |
| **Variáveis de Ambiente & Segurança** | Detalhamento do `.env.local` e conexão Neon | [docs/VARIAVEIS_AMBIENTE.md](docs/VARIAVEIS_AMBIENTE.md) |
| **Domínios & DNS (Vercel)** | Como apontar novos domínios/subdomínios, thirdweb Allowed Domains e Sanity CORS | [docs/DOMINIOS_E_DNS.md](docs/DOMINIOS_E_DNS.md) |
| **Controle de Acesso & Roles** | Como funciona `TEAM_ADDRESSES`, `admin`/`team`/`customer` e `npm run user:role` | [docs/CONTROLE_ACESSO_E_ROLES.md](docs/CONTROLE_ACESSO_E_ROLES.md) |
| **Modelo de Dados (ER)** | Diagrama Entidade-Relacionamento, snapshot e RLS | [docs/MODELO_DADOS_ER.md](docs/MODELO_DADOS_ER.md) |
| **ADR-0001** | Decisão arquitetural: Sanity + Neon, snapshot, RBAC/RLS e BDD | [docs/adr/0001-modelo-er-normalizado-rls-e-rbac.md](docs/adr/0001-modelo-er-normalizado-rls-e-rbac.md) |
| **ADR-0004** | Políticas da Empresa, SEO, Google Ads, Meta Pixel e Conformidade LGPD | [docs/adr/0004-politicas-empresa-seo-e-lgpd.md](docs/adr/0004-politicas-empresa-seo-e-lgpd.md) |
| **ADR-0005** | Estudo de Custo (Vercel vs. Cloudflare) e Migração para Terraform (IaC) | [docs/adr/0005-estudo-custo-cloudflare-e-terraform-iac.md](docs/adr/0005-estudo-custo-cloudflare-e-terraform-iac.md) |
| **ADR-0006** | Pipeline de CI/CD Unificada (App, Neon IaC, UptimeRobot e Terraform) | [docs/adr/0006-pipeline-cicd-unificada-terraform-cloudflare-e-vercel.md](docs/adr/0006-pipeline-cicd-unificada-terraform-cloudflare-e-vercel.md) |
| **ADR-0007** | Deploy Nativo via Cloudflare Workers Builds e Delimitação do Escopo Terraform | [docs/adr/0007-cloudflare-workers-builds-nativo-e-escopo-terraform.md](docs/adr/0007-cloudflare-workers-builds-nativo-e-escopo-terraform.md) |
| **Tráfego Pago (Chaves & Pixel)** | Passo a passo para gerar IDs do Google Ads, GA4 e Meta Pixel e configurar na Vercel | [docs/TRAFEGO_PAGO_CHAVES.md](docs/TRAFEGO_PAGO_CHAVES.md) |
| **Guia de Arquitetura & BDD** | Consolidação das jornadas BDD, RBAC/RLS e comandos | [docs/GUIA_ARQUITETURA_E_TESTES.md](docs/GUIA_ARQUITETURA_E_TESTES.md) |
| **Google Stitch** | Layout do site + sistema de orçamento (ref. `03/12/2026`) | [Abrir no Google Stitch (PT-BR)](https://stitch.google.com/projects/6758592027885407841?hl=pt-BR) · [Link direto](https://stitch.google.com/projects/6758592027885407841) |
| **NotebookLM** | Base estratégica, dados da empresa e diretrizes do projeto | [Abrir Notebook da Top Sul Cabeceiras](https://notebook.google.com/notebook/7fbdff41-16e4-4b4c-9640-b6973bde4ce7) |

## URLs e Rotas da Aplicação

| Rota | Público-Alvo | Descrição | URL Local |
| :--- | :--- | :--- | :--- |
| **`/`** | Visitantes e Clientes | Vitrine principal, portfólio real, combos e guia de medição | `http://localhost:3000/` |
| **`/#pre-orcamento`** | Clientes (login obrigatório) | Fluxo guiado de pré-orçamento com gravação de `lead` + WhatsApp | `http://localhost:3000/#pre-orcamento` |
| **`/meus-pedidos`** | Clientes (`customer`) | Acompanhamento isolado do pedido (sem colunas internas) | `http://localhost:3000/meus-pedidos` |
| **`/interno`** | Colaboradores (`team` / `admin`) | Mini CRM de leads, Kanban de fábrica e cálculo de rotas | `http://localhost:3000/interno` |
| **`/studio`** | Administradores (`admin`) | Painel editorial Sanity CMS (SEO, fotos, textos e catálogo) | `http://localhost:3000/studio` |

---

## Sobre a Empresa

- **Razão Social:** Cabeceiras Top Sul Ltda.
- **CNPJ:** `49.038.517/0001-69`
- **Sede e Atuação:** São Paulo, SP (entregas e instalações próprias organizadas por regiões e bairros)
- **Estrutura:** Operação familiar e enxuta (Vitor Augusto Teles de Carvalho, seu pai, sua irmã e uma funcionária)
- **Propósito:** *"Trazer conforto e bem-estar aos lares"*, transformando o quarto em um espaço acolhedor que reflita a personalidade do cliente.

### Posicionamento e Diferenciais

Baseada na **Estratégia do Oceano Azul**, a Top Sul posiciona-se entre o e-commerce genérico (barato, porém sem serviço nem instalação) e o sob medida tradicional de alto custo com showroom físico de luxo — entregando **sob medida inteligente, atendimento próximo e preço justo**:

- **Atendimento ponta a ponta:** Acompanhamento desde a consulta inicial até a instalação no quarto do cliente.
- **90% de indicação e elogios:** Alto índice de aprovação pela qualidade dos produtos e pelo atendimento humano.
- **Design exclusivo e personalizado:** Fabricação adaptada ao espaço, estilo e rotina de cada cliente.
- **Solução integrada (Cabeceira + Cortina):** Harmonia visual completa em um único atendimento e uma única visita de instalação.

---

## Produtos, Materiais e Serviços

### Linha de Produtos

| Categoria | Opções e Formatos |
| :--- | :--- |
| **Cabeceiras Sob Medida** | Formatos **modular, painel, estofada e parede inteira** nos tamanhos **Solteiro**, **Casal (138 cm)**, **Queen (158 cm)** e **King (193 cm)** |
| **Cortinas Sob Medida** | Modelos como **Wave Blackout**, **Linho com Blackout** e opções em trilho suíço discreto ou varão |
| **Outros Itens** | **Base de cama personalizada** (camas box) e **Canto Alemão** |

### Materiais e Acabamentos

- **Tecidos em destaque:** Linho (Linho Rústico), Bouclé, Suede e Veludo, com foco em tons neutros e texturas confortáveis.
- **Detalhamento técnico:** Recortes embutidos sob medida para **tomadas e interruptores**.

### Ofertas Estratégicas e Serviços

- **Combo "Quarto Pronto / Conforto Total":** Pacote integrado de cabeceira + cortina com instalação em visita única.
- **Linha Express:** Modelos e tecidos campeões de saída com produção enxuta e prazo reduzido.
- **Check-up & Revitalização:** Reforma de estofados/cabeceiras existentes (troca de tecido e higienização) e troca de cortinas/trilhos para suavizar a sazonalidade.
- **Serviços:** Fabricação sob medida, entrega e instalação própria, assistência técnica e pós-atendimento.

---

## Sistema de Orçamento e Atendimento Inteligente

O novo fluxo foi desenhado para eliminar ruídos de comunicação, evitar retrabalho operacional (~10% dos custos atuais) e acelerar o fechamento sem depender de visitas presenciais improdutivas:

1. **Checklist Pré-Orçamento:**
   - Foto da parede inteira com a cama no lugar.
   - Localização exata de tomadas e interruptores.
   - Tamanho do colchão e dimensões da parede.
   - Preferência de tecido e cor.
2. **Guia de Medição com Realidade Aumentada (AR):**
   - **iOS (iPhone):** App nativo **Medida (Apple Measure)**.
   - **Android:** Apps **AR Ruler** ou **CamToPlan** (ou trena tradicional).
3. **Assistente de Orçamento (Generative UI):**
   - Arquitetura inspirada em [`github.com/govinda777/gemini-chatbot`](https://github.com/govinda777/gemini-chatbot) (Gemini + Vercel AI SDK + *Tool Calling*).
   - Exibe componentes visuais interativos no chat (cards de perfil, guia de medidas, upload de foto da parede, seletor de estilos/tecidos e checklist anti-erro).
   - Gera um **resumo estruturado com link direto para o WhatsApp**, permitindo que a equipe humana finalize valores, prazos e agendamento com agilidade.

> **Composição base de orçamento:** Matéria-prima (`40%`) · Tempo de produção (`40%`) · Logística (`10%`) · Complexidade (`10%`).

---

## Público-Alvo e Segmentação

1. **Mudança ou Reforma Completa:** Clientes que buscam o combo cabeceira + cortina com harmonia visual e entrega em visita única.
2. **Renovação Rápida da Cama:** Clientes em busca de cabeceira modular/avulsa em tamanho padrão ou revitalização com prazo ágil.
3. **Arquitetos e Designers de Interiores:** Especificadores que precisam de atendimento técnico direto, envio de amostras e execução fiel ao projeto.

---

## Identidade Visual e Tom de Voz

- **Estilo:** Editorial de decoração residencial — *Light, Modern, Elegant*, minimalista, limpo e acolhedor (*cozy*).
- **Paleta de Cores:** Superfícies em **off-white, bege e areia suave**; textos em **cinza-carvão quente (*warm charcoal*)**; acentos sutis em **madeira natural, terracota e verde-oliva**, com amplo uso de espaço em branco (*whitespace*).
- **Tom de Voz:** Acolhedor, próximo, humano, transparente e objetivo — combinando apelo emocional (aconchego, descanso, paz no lar) com segurança funcional (prazo cumprido, medida certa e instalação sem dor de cabeça).

---

## Objetivos do Projeto

- **Converter com agilidade e sem atrito:** Transformar o site em um funil direto para orçamento rápido no WhatsApp, já com fotos e medidas organizadas.
- **Eliminar erros e retrabalho:** Padronizar a coleta de medidas e o mapeamento de tomadas/interruptores antes da produção.
- **Reduzir a sobrecarga física da equipe:** Evitar deslocamentos desnecessários para orçamentos simples e organizar entregas/instalações por rotas geográficas.
- **Combater a sazonalidade e elevar a margem:** Destacar combos integrados, linha Express e serviços de revitalização ao longo de todo o ano.

---

## Canais de Contato

- **Site Oficial:** [www.cabeceirastopsul.com.br](https://www.cabeceirastopsul.com.br/)
- **Telefone / WhatsApp Comercial:** `(11) 98203-8927`
- **WhatsApp (Gestão — Vitor Augusto):** `(11) 94024-7188`
- **E-mail:** `vitorteles58@gmail.com`
