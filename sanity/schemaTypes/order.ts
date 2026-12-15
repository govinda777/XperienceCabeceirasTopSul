import { defineField, defineType } from 'sanity';

export const orderType = defineType({
  name: 'order',
  title: 'Pedidos e Orçamentos (Kanban)',
  type: 'document',
  fields: [
    defineField({
      name: 'customerName',
      title: 'Nome do Cliente',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'phone',
      title: 'WhatsApp / Telefone',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'profile',
      title: 'Perfil / Objetivo',
      type: 'string',
      options: {
        list: [
          { title: 'Mudança ou Reforma Completa', value: 'reforma_completa' },
          { title: 'Renovação Rápida da Cama', value: 'renovacao_rapida' },
          { title: 'Arquiteto ou Designer', value: 'arquiteto_designer' },
        ],
      },
    }),
    defineField({
      name: 'stage',
      title: 'Etapa no Kanban',
      type: 'string',
      initialValue: 'prospeccao',
      options: {
        list: [
          { title: 'Pedido Entrando / Prospecção', value: 'prospeccao' },
          { title: 'Orçamento Aprovado', value: 'orcamento_aprovado' },
          { title: 'Em Fabricação', value: 'fabricacao' },
          { title: 'Logística & Instalação', value: 'logistica_instalacao' },
          { title: 'Concluído', value: 'concluido' },
        ],
      },
    }),
    defineField({
      name: 'fabricationSubstage',
      title: 'Subetapa de Fabricação',
      type: 'string',
      options: {
        list: [
          { title: 'Corte e Marcenaria', value: 'corte_marcenaria' },
          { title: 'Espuma e Estofamento', value: 'estofamento' },
          { title: 'Recorte de Tomadas / Acabamento', value: 'acabamento' },
          { title: 'Checklist Anti-Erro / Qualidade', value: 'checklist_qualidade' },
        ],
      },
    }),
    defineField({
      name: 'productSummary',
      title: 'Resumo do Produto / Combo',
      type: 'string',
    }),
    defineField({
      name: 'bedSize',
      title: 'Tamanho da Cama / Parede',
      type: 'string',
    }),
    defineField({
      name: 'fabricChoice',
      title: 'Tecido e Cor',
      type: 'string',
    }),
    defineField({
      name: 'hasOutlets',
      title: 'Possui Tomadas / Interruptores na Parede?',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'neighborhood',
      title: 'Bairro',
      type: 'string',
    }),
    defineField({
      name: 'regionZone',
      title: 'Zona de São Paulo',
      type: 'string',
      options: {
        list: [
          { title: 'Zona Sul', value: 'Zona Sul' },
          { title: 'Zona Oeste', value: 'Zona Oeste' },
          { title: 'Centro', value: 'Centro' },
          { title: 'Zona Leste', value: 'Zona Leste' },
          { title: 'Zona Norte', value: 'Zona Norte' },
          { title: 'ABC / Grande SP', value: 'Grande SP' },
        ],
      },
    }),
    defineField({
      name: 'scheduledDate',
      title: 'Data Agendada da Instalação',
      type: 'date',
    }),
    defineField({
      name: 'scheduledPeriod',
      title: 'Período Agendado',
      type: 'string',
      options: {
        list: [
          { title: 'Manhã (08h–12h)', value: 'manha' },
          { title: 'Tarde (13h–17h)', value: 'tarde' },
          { title: 'Noite (18h–21h)', value: 'noite' },
        ],
      },
    }),
    defineField({
      name: 'notes',
      title: 'Observações Técnicas',
      type: 'text',
    }),
  ],
});
