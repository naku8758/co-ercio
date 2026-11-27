/**
 * Genera public/sitemap.xml sin dependencias externas.
 * Uso: SITE_URL=https://mi-dominio.com npm run sitemap
 * Las variables VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY se leen del entorno o de .env.
 * Si Supabase no está configurado, se generan solo las páginas estáticas.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const SITE_URL = (process.env.SITE_URL || 'https://co-ercio.pages.dev').replace(/\/+$/, '')
const TODAY = new Date().toISOString().slice(0, 10)

const STATIC_PAGES = [
  { path: '/', lastmod: TODAY, changefreq: 'weekly', priority: '1.0' },
  { path: '/catalogo', lastmod: TODAY, changefreq: 'daily', priority: '0.9' },
  { path: '/login', lastmod: TODAY, changefreq: 'monthly', priority: '0.4' },
  { path: '/favoritos', lastmod: TODAY, changefreq: 'monthly', priority: '0.5' },
]

function readDotEnv() {
  const path = join(ROOT, '.env')
  if (!existsSync(path)) return {}

  const values = {}
  for (const rawLine of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const match = line.replace(/^export\s+/, '').match(/^([A-Za-z0-9_]+)\s*=\s*(.*)$/)
    if (!match) continue
    let value = match[2].trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    values[match[1]] = value
  }
  return values
}

const DOTENV = readDotEnv()

function envValue(name) {
  return (process.env[name] || DOTENV[name] || '').trim()
}

function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }
    return entities[char]
  })
}

function safeDate(value) {
  if (typeof value !== 'string' || !value.trim()) return TODAY
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? TODAY : date.toISOString().slice(0, 10)
}

async function productEntries() {
  const url = envValue('VITE_SUPABASE_URL')
  const key = envValue('VITE_SUPABASE_ANON_KEY')
  if (!url || !key) return []

  const endpoint = `${url.replace(/\/+$/, '')}/rest/v1/products?select=slug,updated_at&active=eq.true`
  try {
    const response = await fetch(endpoint, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) {
      console.warn(`No se pudo consultar Supabase (HTTP ${response.status}); se genera el sitemap estático.`)
      return []
    }
    const rows = await response.json()
    if (!Array.isArray(rows)) return []

    return rows
      .map((row) => {
        const slug = typeof row?.slug === 'string' ? row.slug.trim().replace(/^\/+/, '') : ''
        if (!slug) return null
        return {
          path: `/producto/${encodeURIComponent(slug)}`,
          lastmod: safeDate(row.updated_at),
          changefreq: 'weekly',
          priority: '0.7',
        }
      })
      .filter(Boolean)
  } catch (error) {
    console.warn(
      `Supabase no disponible (${error instanceof Error ? error.message : 'error desconocido'}); se genera el sitemap estático.`,
    )
    return []
  }
}

const byPath = new Map()
for (const entry of [...STATIC_PAGES, ...(await productEntries())]) {
  if (!byPath.has(entry.path)) byPath.set(entry.path, entry)
}
const entries = [...byPath.values()].sort((a, b) => a.path.localeCompare(b.path, 'es'))

const lines = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
]
for (const entry of entries) {
  const loc = `${SITE_URL}${entry.path}`
  lines.push(
    '  <url>',
    `    <loc>${escapeXml(loc)}</loc>`,
    `    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`,
    `    <changefreq>${escapeXml(entry.changefreq)}</changefreq>`,
    `    <priority>${escapeXml(entry.priority)}</priority>`,
    `    <xhtml:link rel="alternate" hreflang="es-CO" href="${escapeXml(loc)}" />`,
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(loc)}" />`,
    '  </url>',
  )
}
lines.push('</urlset>', '')

writeFileSync(join(ROOT, 'public', 'sitemap.xml'), lines.join('\n'), 'utf8')
console.log(`Sitemap generado: ${entries.length} URLs (${SITE_URL}).`)
