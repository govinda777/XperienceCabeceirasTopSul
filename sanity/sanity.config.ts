import { defineConfig } from 'sanity';
import { structureTool, type StructureBuilder } from 'sanity/structure';
import { dataset, projectId, studioUrl } from './env';
import { schema } from './schemaTypes';

const SINGLETON_TYPES = new Set(['siteSettings']);

const structure = (S: StructureBuilder) =>
  S.list()
    .title('Cabeceiras Top Sul · Painel Editorial')
    .items([
      S.listItem()
        .title('Configurações do Site & SEO')
        .id('siteSettings')
        .child(
          S.document()
            .schemaType('siteSettings')
            .documentId('siteSettings')
            .title('Configurações do Site & SEO')
        ),
      S.divider(),
      ...S.documentTypeListItems().filter((item) => !SINGLETON_TYPES.has(item.getId() || '')),
    ]);

export default defineConfig({
  basePath: studioUrl,
  projectId: projectId || 'demo-project',
  dataset,
  title: `Cabeceiras Top Sul (${dataset})`,
  schema,
  plugins: [structureTool({ structure })],
});
