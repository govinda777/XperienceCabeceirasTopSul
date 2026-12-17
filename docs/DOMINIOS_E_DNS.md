# Guia de Domínios e DNS — Xperience Cabeceiras Top Sul

Este guia explica como fazer a plataforma (vitrine pública, pré-orçamento, `/meus-pedidos`, `/interno`, `/admin`, `/studio` e rotas `/api/*`) responder em novos domínios ou subdomínios usando a **Vercel como domínio único**.

---

## Por que Domínio Único na Vercel?

Toda a aplicação Next.js roda na mesma origem na Vercel (`xperience-cabeceiras-top-sul`):
- **Sessão thirdweb única:** a autenticação fica salva em `localStorage` por origem; com tudo no mesmo domínio, o cliente faz login uma vez na vitrine e continua autenticado em `/meus-pedidos`, `/interno` e `/admin`.
- **Zero CORS entre FE e API:** as chamadas a `/api/leads`, `/api/orders`, `/api/auth/role`, `/api/admin/users` e `/api/health` acontecem no mesmo host.
- **SSL automático e Edge CDN (`gru1`):** a Vercel emite e renova o certificado HTTPS automaticamente assim que o DNS propaga.

---

## Passo a Passo para Adicionar um Novo Domínio

### 1. Cadastrar o domínio na Vercel

Via CLI (na raiz do projeto) ou no painel da Vercel (*Project → Settings → Domains → Add*):

```bash
# Exemplo com subdomínio:
npx vercel domains add www.cabeceirastopsul.xperiencehubs.com xperience-cabeceiras-top-sul

# Consultar o registro DNS exato exigido pela Vercel:
npx vercel domains verify www.cabeceirastopsul.xperiencehubs.com
```

O comando `vercel domains verify` exibirá o destino exato de `CNAME` (ou `A` para domínio raiz).

---

### 2. Configurar o DNS no Provedor (Squarespace / Google Domains, Registro.br, Cloudflare)

Acesse o painel DNS do domínio pai (ex.: `xperiencehubs.com` no Squarespace Domains) e crie o registro conforme o tipo de endereço:

| Cenário | Host / Nome | Tipo | Destino / Valor |
| :--- | :--- | :--- | :--- |
| **Subdomínio** (ex.: `www.cabeceirastopsul.xperiencehubs.com`) | `www.cabeceirastopsul` | `CNAME` | Valor exibido pela Vercel (ex.: `2ea4c871415a522e.vercel-dns-017.com.`) |
| **Subdomínio `www`** (ex.: `www.cabeceirastopsul.com.br`) | `www` | `CNAME` | Valor exibido pela Vercel (ex.: `cname.vercel-dns.com.`) |
| **Domínio raiz / Apex** (ex.: `cabeceirastopsul.com.br`) | `@` | `A` | IP informado pela Vercel em *Settings → Domains* (ex.: `76.76.21.21`) |

> **Dica:** mantenha o TTL padrão (ex.: `3600` ou automático) e aguarde a propagação DNS antes de validar o certificado SSL.

---

### 3. Liberar o Domínio na thirdweb (Obrigatório para Login)

Sem liberar o novo domínio na thirdweb, o pop-up de login exibirá **`ORIGIN_UNAUTHORIZED`**.

1. Acesse [thirdweb.com/team/govinda-systems](https://thirdweb.com/team/govinda-systems) → projeto **Cabeceiras Top Sul** (`NEXT_PUBLIC_THIRDWEB_CLIENT_ID`).
2. Vá em **Settings → Domain Restrictions (Allowed Domains)**.
3. Adicione o novo domínio (sem `https://` e sem barra final), mantendo os já existentes:
   - `localhost:3000`
   - `xperience-cabeceiras-top-sul.vercel.app`
   - `*.vercel.app`
   - `www.cabeceirastopsul.xperiencehubs.com` *(exemplo)*
4. Salve e aguarde até 5 minutos para propagação da restrição na thirdweb.

---

### 4. Liberar CORS no Sanity (para `/studio` e Client API)

Se for acessar `/studio` ou fazer leituras client-side diretas no Sanity a partir do novo domínio:

1. Acesse [sanity.io/manage](https://sanity.io/manage) → projeto (`NEXT_PUBLIC_SANITY_PROJECT_ID`).
2. Vá em **API → CORS Origins → Add CORS origin**.
3. Adicione `https://<novo-dominio>` (marque **Allow credentials** caso utilize o Sanity Studio no navegador).

---

### 5. Atualizar Monitoramento (UptimeRobot) e Documentação

1. Atualize `PUBLIC_APP_URL` no `.env.local` (e nas variáveis da Vercel, se usada) com o novo endereço `https://<novo-dominio>`.
2. Sincronize os monitores do UptimeRobot:
   ```bash
   npm run monitor:dry
   npm run monitor:apply
   ```
3. Atualize o link principal em [README.md](../README.md) e no campo **About → Website** do repositório no GitHub.

---

## Checklist de Validação Pós-Configuração

1. **DNS e SSL na Vercel:**
   ```bash
   npx vercel domains verify <novo-dominio>
   ```
   Confirme `DNS Configuration ✔ Valid`.
2. **Site no ar:**
   ```bash
   curl -I https://<novo-dominio>/
   ```
   Deve retornar `HTTP 200`.
3. **Login thirdweb:** acesse `https://<novo-dominio>/meus-pedidos`, clique em **Entrar com E-mail** e valide que o login conclui sem `ORIGIN_UNAUTHORIZED`.
4. **Saúde da infraestrutura:** acesse `https://<novo-dominio>/admin` como `admin` e execute **Health Check Produção**.
