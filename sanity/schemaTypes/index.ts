import { type SchemaTypeDefinition } from 'sanity';
import { siteSettingsType } from './siteSettings';
import { orderType } from './order';
import { productType } from './product';

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [siteSettingsType, orderType, productType],
};
