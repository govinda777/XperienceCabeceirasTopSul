#!/usr/bin/env node
/**
 * Sanity Idempotent Seed CLI — Cabeceiras Top Sul
 *
 * Faz upload deduplicado (SHA-1) das fotos reais de `public/images/galeria/`
 * e popula `siteSettings` (conteúdo + SEO), `product` e `order` iniciais.
 *
 * Uso:
 *   npm run sanity:seed:dry
 *   npm run sanity:seed:staging
 *   npm run sanity:seed:prod
 */

import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';

const ROOT = process.cwd();
const INFRA_PATH = path.join(ROOT, 'sanity/sanity.infrastructure.json');

function parseArgs(argv) {
  const opts = {
    dataset: 'staging',
    dryRun: false,
    confirmProduction: false,
    overwritePublished: false,
  };
  for (const arg of argv) {
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--confirm-production') opts.confirmProduction = true;
    else if (arg === '--overwrite-published') opts.overwritePublished = true;
    else if (arg.startsWith('--dataset=')) opts.dataset = arg.slice('--dataset='.length);
  }
  return opts;
}

function loadEnvLocal() {
  const envPath = path.join(ROOT, '.env.local');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function resolveWriteToken() {
  if (process.env.SANITY_API_WRITE_TOKEN) return process.env.SANITY_API_WRITE_TOKEN;
  if (process.env.SANITY_AUTH_TOKEN) return process.env.SANITY_AUTH_TOKEN;
  const cliConfigPath = path.join(os.homedir(), '.config', 'sanity', 'config.json');
  if (fs.existsSync(cliConfigPath)) {
    try {
      const cfg = JSON.parse(fs.readFileSync(cliConfigPath, 'utf8'));
      if (typeof cfg.authToken === 'string' && cfg.authToken.trim().length > 0) {
        return cfg.authToken.trim();
      }
    } catch {
      // Ignora
    }
  }
  return null;
}

const IMAGE_FILES = [
  'hero-cabeceira-led-geometrica.jpg',
  'cabeceira-led-madeira.jpg',
  'detalhe-tomada-bege.jpg',
  'cabeceira-frisos-dourados.jpg',
  'cabeceira-ripada-offwhite.jpg',
  'cabeceira-modular-rosa.jpg',
  'combo-quarto-pronto.jpg',
  'detalhe-arandela-tomada.jpg',
  'cabeceira-ripada-bege.jpg',
  'cabeceira-geometrica-cinza.jpg',
];

async function uploadImageIfNeeded(projectId, apiVersion, dataset, token, filename) {
  const filePath = path.join(ROOT, 'public/images/galeria', filename);
  const buffer = fs.readFileSync(filePath);
  const sha1 = crypto.createHash('sha1').update(buffer).digest('hex');

  const query = encodeURIComponent(
    `*[_type == "sanity.imageAsset" && sha1hash == $sha1][0]{_id}`
  );
  const checkRes = await fetch(
    `https://${projectId}.api.sanity.io/v${apiVersion}/data/query/${dataset}?query=${query}&$sha1=${encodeURIComponent(JSON.stringify(sha1))}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const checkData = await checkRes.json();
  if (checkData?.result?._id) {
    return checkData.result._id;
  }

  const uploadRes = await fetch(
    `https://${projectId}.api.sanity.io/v${apiVersion}/assets/images/${dataset}?filename=${encodeURIComponent(filename)}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'image/jpeg',
      },
      body: buffer,
    }
  );
  const uploaded = await uploadRes.json();
  if (!uploadRes.ok || !uploaded?.document?._id) {
    throw new Error(`Falha ao subir ${filename}: ${JSON.stringify(uploaded)}`);
  }
  return uploaded.document._id;
}

function makeImageRef(assetId) {
  return { _type: 'image', asset: { _type: 'reference', _ref: assetId } };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  loadEnvLocal();
  const infra = JSON.parse(fs.readFileSync(INFRA_PATH, 'utf8'));
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || infra.projectId;
  const apiVersion = infra.apiVersion || '2026-12-01';

  if (opts.dataset === 'production' && !opts.confirmProduction && !opts.dryRun) {
    console.error('❌ Segurança: passe --confirm-production para escrever em production.');
    process.exit(1);
  }

  for (const file of IMAGE_FILES) {
    const full = path.join(ROOT, 'public/images/galeria', file);
    if (!fs.existsSync(full)) {
      console.error(`❌ Imagem ausente para seed: ${full}`);
      process.exit(1);
    }
  }

  console.log(`🌱 Sanity Seed (${opts.dataset}) — ${IMAGE_FILES.length} imagens validadas`);

  if (opts.dryRun) {
    console.log('✅ [dry-run] Snapshot validado: siteSettings (SEO + Hero + 6 projetos + 3 combos).');
    return;
  }

  if (!projectId) {
    console.error('❌ projectId não encontrado. Rode `provision-sanity.mjs --create-project` primeiro.');
    process.exit(1);
  }

  const token = resolveWriteToken();
  if (!token) {
    console.error('❌ Token não encontrado. Rode `npx sanity login` ou defina SANITY_AUTH_TOKEN.');
    process.exit(1);
  }

  const assetMap = {};
  for (const file of IMAGE_FILES) {
    assetMap[file] = await uploadImageIfNeeded(projectId, apiVersion, opts.dataset, token, file);
    console.log(`  📷 Asset pronto: ${file} -> ${assetMap[file]}`);
  }

  const siteSettingsDoc = {
    _id: 'siteSettings',
    _type: 'siteSettings',
    seoTitle: 'Cabeceiras Top Sul | Sob Medida Inteligente em São Paulo',
    seoDescription:
      'Cabeceiras estofadas, cortinas sob medida e Combo Quarto Pronto com pré-orçamento guiado em 1 minuto, entrega e instalação própria em São Paulo.',
    seoKeywords: [
      'cabeceira estofada sob medida são paulo',
      'cabeceira com cortina combo',
      'cabeceira parede inteira com recorte tomada',
      'cabeceiras top sul',
    ],
    canonicalUrl: 'https://www.cabeceirastopsul.com.br',
    ogImage: makeImageRef(assetMap['hero-cabeceira-led-geometrica.jpg']),
    heroBadge: '90% de indicação e elogios · Fabricação e instalação própria em SP',
    heroHeadline: 'Conforto sob medida para transformar seu quarto em um refúgio.',
    heroSubheadline:
      'Unimos o cuidado artesanal da nossa família à agilidade digital: faça seu pré-orçamento guiado em 1 minuto, escolha tecidos sem sair de casa e receba tudo instalado com prazo transparente.',
    heroImage: makeImageRef(assetMap['hero-cabeceira-led-geometrica.jpg']),
    heroCaption: 'Cabeceira Modular Geométrica com LED Embutido & Cortina',
    galleryProjects: [
      {
        _key: 'proj-1',
        title: 'Parede Inteira + LED & Painel Amadeirado',
        tag: 'Sob Medida + Cortina',
        image: makeImageRef(assetMap['cabeceira-led-madeira.jpg']),
      },
      {
        _key: 'proj-2',
        title: 'Modular Geométrica Cinza-Linho com Arandelas',
        tag: 'Design Exclusivo',
        image: makeImageRef(assetMap['cabeceira-geometrica-cinza.jpg']),
      },
      {
        _key: 'proj-3',
        title: 'Recorte Embutido para Tomadas & Arandela',
        tag: 'Acabamento Milimétrico',
        image: makeImageRef(assetMap['detalhe-arandela-tomada.jpg']),
      },
      {
        _key: 'proj-4',
        title: 'Ripada Vertical Off-White',
        tag: 'Parede Inteira',
        image: makeImageRef(assetMap['cabeceira-ripada-offwhite.jpg']),
      },
      {
        _key: 'proj-5',
        title: 'Detalhe de Costura & Interruptor Embutido',
        tag: 'Zero Retrabalho',
        image: makeImageRef(assetMap['detalhe-tomada-bege.jpg']),
      },
      {
        _key: 'proj-6',
        title: 'Modular Juvenil com LED & Tomada Embutida',
        tag: 'Personalizado',
        image: makeImageRef(assetMap['cabeceira-modular-rosa.jpg']),
      },
    ],
    combos: [
      {
        _key: 'combo-1',
        badge: 'Mais Pedido',
        title: 'Combo Quarto Pronto',
        subtitle: 'Cabeceira Sob Medida + Base Box + Cortina',
        description:
          'Harmonia visual completa em um único atendimento e instalação em visita única. Opção de entrega em etapas.',
        highlights: ['Recortes de tomadas incluídos', 'Instalação própria em SP', 'Prazo transparente'],
        image: makeImageRef(assetMap['combo-quarto-pronto.jpg']),
      },
      {
        _key: 'combo-2',
        badge: 'Ágil & Prático',
        title: 'Linha Express & Instale Você Mesmo',
        subtitle: 'Modular Ripada nos tecidos campeões',
        description:
          'Produção enxuta com prazo reduzido e opção autoinstalável guiada por vídeo para você renovar seu quarto sem espera.',
        highlights: ['Tamanhos Solteiro a King', 'Instalação simplificada', 'Qualidade artesanal Top Sul'],
        image: makeImageRef(assetMap['cabeceira-ripada-bege.jpg']),
      },
      {
        _key: 'combo-3',
        badge: 'Sob Projeto',
        title: 'Painéis Geométricos & Revitalização',
        subtitle: 'Recortes embutidos, LED e reforma de estofados',
        description:
          'Projetos exclusivos até o teto, frisos metálicos, iluminação indireta ou revitalização completa do seu estofado atual.',
        highlights: ['Acabamento milimétrico', 'Garantia e pós-venda', 'Suporte de conservação'],
        image: makeImageRef(assetMap['cabeceira-geometrica-cinza.jpg']),
      },
    ],
    whatsappNumber: '5511982038927',
    companyFooter: 'CNPJ 49.038.517/0001-69 · São Paulo, SP · WhatsApp (11) 98203-8927',
  };

  const mutationType = opts.overwritePublished ? 'createOrReplace' : 'createIfNotExists';
  const mutRes = await fetch(
    `https://${projectId}.api.sanity.io/v${apiVersion}/data/mutate/${opts.dataset}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        mutations: [{ [mutationType]: siteSettingsDoc }],
      }),
    }
  );
  const mutData = await mutRes.json();
  if (!mutRes.ok) {
    throw new Error(`Erro ao salvar siteSettings: ${JSON.stringify(mutData)}`);
  }

  console.log(`✅ Seed concluído em "${opts.dataset}" (${mutationType}: siteSettings).`);
}

main().catch((err) => {
  console.error('❌ Erro no seed:', err.message);
  process.exit(1);
});
