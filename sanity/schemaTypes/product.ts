import { defineField, defineType } from 'sanity';

export const productType = defineType({
  name: 'product',
  title: 'Catálogo de Produtos e Combos',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Nome do Produto / Combo',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'category',
      title: 'Categoria',
      type: 'string',
      options: {
        list: [
          { title: 'Cabeceira Sob Medida', value: 'cabeceira' },
          { title: 'Cortina Sob Medida', value: 'cortina' },
          { title: 'Combo Quarto Pronto', value: 'combo' },
          { title: 'Linha Express / Instale Você Mesmo', value: 'express_diy' },
          { title: 'Revitalização & Reforma', value: 'revitalizacao' },
        ],
      },
    }),
    defineField({
      name: 'tier',
      title: 'Linha de Material',
      type: 'string',
      options: {
        list: [
          { title: 'Start / Padrão', value: 'start' },
          { title: 'Intermediária / Maior Durabilidade', value: 'intermediaria' },
          { title: 'Sofisticação / Luxo Silencioso', value: 'sofisticacao' },
        ],
      },
    }),
    defineField({
      name: 'summary',
      title: 'Descrição Curta',
      type: 'text',
    }),
    defineField({
      name: 'startingPrice',
      title: 'Valor Inicial Estimado (R$)',
      type: 'number',
    }),
  ],
});
