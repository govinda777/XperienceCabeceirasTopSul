import { defineField, defineType } from 'sanity';

export const siteSettingsType = defineType({
  name: 'siteSettings',
  title: 'Configurações do Site & SEO',
  type: 'document',
  groups: [
    { name: 'seo', title: 'SEO & Metadados' },
    { name: 'hero', title: 'Hero (Topo)' },
    { name: 'gallery', title: 'Projetos Reais' },
    { name: 'combos', title: 'Combos & Linhas' },
    { name: 'contact', title: 'Contato & Empresa' },
  ],
  fields: [
    defineField({
      name: 'seoTitle',
      title: 'Título SEO (Tag <title>)',
      type: 'string',
      group: 'seo',
      validation: (Rule) => Rule.required().max(70),
    }),
    defineField({
      name: 'seoDescription',
      title: 'Meta Description (Google)',
      type: 'text',
      rows: 3,
      group: 'seo',
      validation: (Rule) => Rule.required().max(165),
    }),
    defineField({
      name: 'seoKeywords',
      title: 'Palavras-chave SEO',
      type: 'array',
      of: [{ type: 'string' }],
      group: 'seo',
    }),
    defineField({
      name: 'canonicalUrl',
      title: 'URL Canônica',
      type: 'url',
      group: 'seo',
    }),
    defineField({
      name: 'ogImage',
      title: 'Imagem de Compartilhamento (Open Graph)',
      type: 'image',
      options: { hotspot: true },
      group: 'seo',
    }),
    defineField({
      name: 'heroBadge',
      title: 'Selo do Topo (Prova Social)',
      type: 'string',
      group: 'hero',
    }),
    defineField({
      name: 'heroHeadline',
      title: 'Título Principal (H1)',
      type: 'string',
      group: 'hero',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'heroSubheadline',
      title: 'Subtítulo do Hero',
      type: 'text',
      rows: 3,
      group: 'hero',
    }),
    defineField({
      name: 'heroImage',
      title: 'Foto Principal do Hero',
      type: 'image',
      options: { hotspot: true },
      group: 'hero',
    }),
    defineField({
      name: 'heroCaption',
      title: 'Legenda da Foto do Hero',
      type: 'string',
      group: 'hero',
    }),
    defineField({
      name: 'galleryProjects',
      title: 'Galeria de Projetos Reais',
      type: 'array',
      group: 'gallery',
      of: [
        {
          type: 'object',
          fields: [
            defineField({ name: 'title', title: 'Título do Projeto', type: 'string' }),
            defineField({ name: 'tag', title: 'Etiqueta', type: 'string' }),
            defineField({
              name: 'image',
              title: 'Foto',
              type: 'image',
              options: { hotspot: true },
            }),
          ],
        },
      ],
    }),
    defineField({
      name: 'combos',
      title: 'Combos e Linhas Estratégicas',
      type: 'array',
      group: 'combos',
      of: [
        {
          type: 'object',
          fields: [
            defineField({ name: 'badge', title: 'Selo', type: 'string' }),
            defineField({ name: 'title', title: 'Título', type: 'string' }),
            defineField({ name: 'subtitle', title: 'Subtítulo', type: 'string' }),
            defineField({ name: 'description', title: 'Descrição', type: 'text', rows: 2 }),
            defineField({
              name: 'highlights',
              title: 'Destaques',
              type: 'array',
              of: [{ type: 'string' }],
            }),
            defineField({
              name: 'image',
              title: 'Foto do Combo',
              type: 'image',
              options: { hotspot: true },
            }),
          ],
        },
      ],
    }),
    defineField({
      name: 'whatsappNumber',
      title: 'WhatsApp Comercial (apenas dígitos com DDI 55)',
      type: 'string',
      group: 'contact',
    }),
    defineField({
      name: 'companyFooter',
      title: 'Texto do Rodapé (Razão Social / CNPJ / Cidade)',
      type: 'string',
      group: 'contact',
    }),
  ],
});
