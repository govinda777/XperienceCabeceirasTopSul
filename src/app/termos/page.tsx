import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, FileText } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Termos de Serviço e Políticas Comerciais | Cabeceiras Top Sul',
  description:
    'Políticas comerciais, condições de pagamento, fabricação sob medida, agendamento de entrega e garantia da Cabeceiras Top Sul Ltda.',
};

export default function TermsPage() {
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
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-madeira">
            <FileText className="h-4 w-4" />
            Políticas Comerciais · Cabeceiras Top Sul
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <article className="space-y-6 rounded-3xl border border-areia-borda bg-white p-6 shadow-sm sm:p-10">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-grafite-noturno">
              Termos de Serviço e Políticas Comerciais
            </h1>
            <p className="mt-2 text-xs text-grafite-suave">
              Cabeceiras Top Sul Ltda. · CNPJ 49.038.517/0001-69 · São Paulo, SP
            </p>
          </div>

          <section className="space-y-2 text-sm leading-relaxed text-grafite-suave">
            <h2 className="font-serif text-lg font-semibold text-grafite-noturno">
              1. Pré-Orçamento e Aprovação
            </h2>
            <p>
              O pré-orçamento realizado pelo site é gratuito e gera um atendimento personalizado via
              WhatsApp. O pedido é formalizado após validação de medidas, recortes de tomadas, escolha
              de tecido e aprovação final do orçamento.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-grafite-suave">
            <h2 className="font-serif text-lg font-semibold text-grafite-noturno">
              2. Condições de Pagamento e Início de Fabricação
            </h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>Início da fabricação:</strong> ocorre exclusivamente após confirmação de{' '}
                <strong>Sinal pago</strong> ou <strong>Quitado</strong> com registro do comprovante da
                transação.
              </li>
              <li>
                <strong>Conclusão e entrega final:</strong> a finalização do pedido exige quitação
                integral (<strong>Quitado</strong>).
              </li>
            </ul>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-grafite-suave">
            <h2 className="font-serif text-lg font-semibold text-grafite-noturno">
              3. Produtos Sob Medida e Alterações
            </h2>
            <p>
              Por serem fabricados sob medida para as dimensões e especificações do cliente, eventuais
              ajustes de medida ou tecido devem ser comunicados antes do início da etapa de corte e
              marcenaria.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-grafite-suave">
            <h2 className="font-serif text-lg font-semibold text-grafite-noturno">
              4. Logística, Instalação e Garantia
            </h2>
            <p>
              As entregas e instalações em São Paulo e Grande SP são agendadas por região e período
              (Manhã 08h–12h, Tarde 13h–17h ou Noite 18h–21h), acompanháveis em tempo real na área{' '}
              <Link href="/meus-pedidos" className="font-semibold text-esmeralda underline">
                Meus Pedidos
              </Link>
              . Todos os produtos contam com suporte de pós-venda e guia de conservação.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
