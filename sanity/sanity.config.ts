import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { apiVersion, dataset, projectId, studioUrl } from './env';
import { schema } from './schemaTypes';

export default defineConfig({
  basePath: studioUrl,
  projectId: projectId || 'demo-project',
  dataset,
  title: `Cabeceiras Top Sul (${dataset})`,
  schema,
  plugins: [structureTool()],
});
