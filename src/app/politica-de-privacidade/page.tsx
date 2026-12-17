import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Política de Privacidade e Cookies (LGPD) | Cabeceiras Top Sul',
  description:
    'Como a Cabeceiras Top Sul Ltda. (CNPJ 49.038.517/0001-69) trata dados pessoais, cookies, Google Ads, Meta Pixel e direitos do titular conforme a LGPD.',
};

const DPO_EMAIL = process.env.NEXT_PUBLIC_DPO_EMAIL || 'govinda777@gmail.com';

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-areia-linho text-grafite-noturno">
      <header className="border-b border-areia-borda bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-areia-borda px-3 py-1.5 text-xs font-medium text-grafite-suave hover:bg-areia-linho"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar ao site
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-esmeralda">
            <ShieldCheck className="h-4 w-4" />
            Conformidade LGPD · Lei nº 13.709/2018
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <article className="space-y-6 rounded-3xl border border-areia-borda bg-white p-6 shadow-sm sm:p-10">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-grafite-noturno">
              Política de Privacidade e Cookies
            </h1>
            <p className="mt-2 text-xs text-grafite-suave">
              Última atualização: 17/12/2026 · Controladora: <strong>Cabeceiras Top Sul Ltda.</strong>{' '}
              (CNPJ 49.038.517/0001-69)
            </p>
          </div>

          <section className="space-y-2 text-sm leading-relaxed text-grafite-suave">
            <h2 className="font-serif text-lg font-semibold text-grafite-noturno">
              1. Dados Pessoais Coletados
            </h2>
            <p>
              Coletamos apenas os dados estritamente necessários para elaborar seu pré-orçamento sob
              medida, produzir sua cabeceira/cortina e realizar a entrega e instalação em São Paulo e
              região:
            </p>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>Identificação e contato:</strong> nome, e-mail autenticado via thirdweb e
                telefone/WhatsApp.
              </li>
              <li>
                <strong>Endereço completo:</strong> CEP, cidade, UF, logradouro, número, complemento e
                bairro.
              </li>
              <li>
                <strong>Especificações técnicas:</strong> tamanho da cama, largura da parede, tomadas,
                tecido, cor e observações enviadas no pré-atendimento.
              </li>
            </ul>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-grafite-suave">
            <h2 className="font-serif text-lg font-semibold text-grafite-noturno">
              2. Finalidade e Bases Legais (Art. 7º da LGPD)
            </h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>Execução de contrato e procedimentos preliminares (Art. 7º, V):</strong>{' '}
                elaboração de orçamento, fabricação, agendamento de entrega/instalação e acompanhamento
                em <code>/meus-pedidos</code>.
              </li>
              <li>
                <strong>Cumprimento de obrigação legal ou regulatória (Art. 7º, II):</strong> guarda de
                registros fiscais de pedidos quitados.
              </li>
              <li>
                <strong>Consentimento (Art. 7º, I):</strong> ativação de cookies e tags de medição e
                anúncios (Google Analytics / Google Ads e Meta Pixel), carregados somente após sua
                aprovação explícita no banner de cookies.
              </li>
            </ul>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-grafite-suave">
            <h2 className="font-serif text-lg font-semibold text-grafite-noturno">
              3. Cookies, Google Ads e Meta (Facebook) Pixel
            </h2>
            <p>
              Utilizamos armazenamento técnico essencial (<code>localStorage</code>) para manter sua
              sessão autenticada com segurança. Tags de mensuração e mídia (<strong>Google Ads</strong>{' '}
              com <strong>Consent Mode v2</strong>, <strong>Google Analytics 4</strong>,{' '}
              <strong>Meta Pixel</strong> e <strong>OpenAI Ads</strong>) permanecem bloqueadas por
              padrão até que você clique em <em>Aceitar todos</em> ou personalize suas preferências no
              banner de cookies. Você pode revogar o consentimento a qualquer momento pelo link{' '}
              <strong>Preferências de Cookies</strong> no rodapé do site.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-grafite-suave">
            <h2 className="font-serif text-lg font-semibold text-grafite-noturno">
              4. Segurança, Isolamento e Compartilhamento
            </h2>
            <p>
              Seus pedidos ficam armazenados no <strong>Neon Postgres</strong> (região{' '}
              <code>aws-sa-east-1</code> — São Paulo) com proteção de isolamento por linha (
              <strong>Row-Level Security — RLS</strong>) e controle de acesso por perfil (
              <strong>RBAC</strong>), garantindo que você visualize exclusivamente seus próprios
              registros. Não vendemos nem compartilhamos seus dados com terceiros alheios à execução
              do serviço, exceto provedores de infraestrutura estritamente necessários (Vercel, Neon,
              thirdweb e, mediante consentimento de marketing, Google/Meta).
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-grafite-suave">
            <h2 className="font-serif text-lg font-semibold text-grafite-noturno">
              5. Seus Direitos e Canal do Encarregado (DPO)
            </h2>
            <p>
              Nos termos do Art. 18 da LGPD, você pode solicitar confirmação, acesso, correção,
              portabilidade ou eliminação/anonimização de seus dados pessoais (resguardadas as
              obrigações fiscais de pedidos já quitados) enviando um e-mail para nosso Encarregado
              (DPO):{' '}
              <a
                href={`mailto:${DPO_EMAIL}`}
                className="font-semibold text-esmeralda underline hover:text-esmeralda-hover"
              >
                {DPO_EMAIL}
              </a>
              .
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
