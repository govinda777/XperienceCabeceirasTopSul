# ADR-0002: Mitigação de Limite de RPS e Migração de RPC para QuickNode

- **Status:** Proposta (planejamento documentado; sem alteração de código por enquanto)
- **Data:** 2026-12-16
- **Projeto:** Xperience Cabeceiras Top Sul
- **Referência:** [ADR-0001](./0001-modelo-er-normalizado-rls-e-rbac.md) · [SETUP.md](../SETUP.md)

---

## 1. Contexto

O painel de uso da **thirdweb** (`~/usage/rpc`) no plano **Free** impõe um limite de **10 RPS** (requisições por segundo). Durante testes de navegação e carregamento simultâneo de componentes com `ThirdwebProvider` e `ConnectButton`, foram registrados picos instantâneos de **12–14 RPS** (40% acima do limite de rajada), embora sem bloqueios efetivos (`Rate Limited: 0`).

Com o crescimento de acessos simultâneos em produção, depender exclusivamente do RPC compartilhado da thirdweb no plano gratuito cria risco de *rate limiting* temporário.

---

## 2. Decisão Arquitetural

Adotar duas frentes complementares:

1. **Redução de chamadas RPC no front-end:**
   - Manter o `ThirdwebProvider` montado no layout raiz evitando desmontagens/re-renderizações repetidas durante a navegação.
   - Utilizar a thirdweb estritamente para autenticação (`inAppWallet` por e-mail/Google/Passkey) e consultar dados transacionais no **Neon Postgres** / catálogo no **Sanity CMS**, sem polling on-chain desnecessário.
2. **Migração do transporte RPC para endpoint dedicado (QuickNode):**
   - Direcionar as chamadas RPC do SDK da thirdweb para uma **URL de RPC dedicada da QuickNode**, preservando 100% da compatibilidade com `inAppWallet`, `ConnectButton` e eventuais smart contracts da thirdweb.

---

## 3. Informações Necessárias para Ir para a QuickNode

Antes de alterar o código, será necessário reunir no painel da [QuickNode](https://www.quicknode.com/):

1. **Conta e Endpoint criado:** acessar *Create Endpoint* e escolher a rede desejada (ex.: **Base Mainnet** ou **Base Sepolia** para homologação).
2. **HTTPS Provider URL (Endpoint):** copiar a URL gerada (formato `https://<nome>.<rede>.quiknode.pro/<token>/`).
3. **Proteção por Domínio (Referrer Allowlist):** nas configurações de segurança do endpoint na QuickNode, restringir o uso aos domínios autorizados:
   - `http://localhost:3000`
   - `https://govinda777.github.io`
   - `https://www.cabeceirastopsul.com.br`
4. **Variável de ambiente:** definir `NEXT_PUBLIC_RPC_URL` no `.env.local` e nas **Environment Variables** da Vercel (e `.env.example` quando implementado).

---

## 4. Plano de Implementação (Roadmap)

1. **Etapa 1 — Provisionamento na QuickNode:** criar o endpoint, configurar *Domain Referrers* e guardar a URL HTTPS em `NEXT_PUBLIC_RPC_URL`.
2. **Etapa 2 — Integração em `src/lib/thirdweb.ts`:** configurar `defineChain({ id: <chainId>, rpc: process.env.NEXT_PUBLIC_RPC_URL })` (mantendo fallback automático para o RPC padrão caso a variável esteja vazia).
3. **Etapa 3 — Validação e Monitoramento:** verificar no dashboard da QuickNode que as requisições passam pelo novo endpoint e confirmar que os picos de RPS no painel da thirdweb deixam de ocorrer.

---

## 5. Consequências e Trade-offs

- **Positivas:** elimina o gargalo de `10 RPS` do plano Free da thirdweb, melhora a previsibilidade de latência e mantém compatibilidade total com `inAppWallet` e contratos thirdweb.
- **Trade-offs:** passa a exigir gestão de um provedor adicional (QuickNode) e configuração de *Referrer Allowlist* para evitar uso não autorizado da URL pública no navegador.
