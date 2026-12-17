import type { MetadataRoute } from 'next';

const BASE_URL =
  process.env.PUBLIC_APP_URL || 'https://www.cabeceirastopsul.xperiencehubs.com';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/politica-de-privacidade', '/termos'],
        disallow: ['/api/', '/interno', '/admin', '/meus-pedidos', '/studio'],
      },
    ],
    sitemap: `${BASE_URL.replace(/\/$/, '')}/sitemap.xml`,
  };
}
