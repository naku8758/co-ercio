/**
 * Respaldo gratuito de Co-Ercio usando la clave anónima de Supabase (REST).
 * Uso: npm run backup
 * Lee VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY del entorno o de .env.
 * AVISO: la clave anónima está limitada por RLS; un respaldo completo requiere
 * la exportación SQL del panel de Supabase o un script local con service_role.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const BACKUP_DIR = join(ROOT, 'backups')
const TABLES = [
  'products',
  'site_settings',
  'inquiries',
  'favorites',
  'profiles',
  'product_views',
  'admin_log',
]

const MANUAL_GUIDANCE = `
Para un respaldo COMPLETO (la clave anónima solo ve lo que permite RLS):
1. Entra a https://supabase.com/dashboard y abre tu proyecto.
2. Ve a Database → Backups si tu plan lo permite; o a SQL Editor.
3. En SQL Editor ejecuta, por ejemplo:
   SELECT * FROM public.products ORDER BY created_at;
   SELECT * FROM public.site_settings;
   SELECT * FROM public.inquiries ORDER BY created_at;
   SELECT * FROM public.favorites;
   SELECT * FROM public.profiles;
   SELECT * FROM public.product_views;
   SELECT * FROM public.admin_log ORDER BY created_at;
4. Descarga cada resultado como CSV y guárdalo junto a este JSON.
5. Para pg_dump usa un service_role SOLO en tu máquina (nunca en el repo ni en el navegador).
`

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

async function fetchTable(baseUrl, key, table) {
  const endpoint = `${baseUrl}/rest/v1/${table}?select=*`
  try {
    const response = await fetch(endpoint, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(15_000),
    })
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 200)
      return { error: `HTTP ${response.status}: ${detail}` }
    }
    const rows = await response.json()
    return Array.isArray(rows) ? rows : { error: 'La respuesta no es una lista.' }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Error desconocido' }
  }
}

const url = envValue('VITE_SUPABASE_URL').replace(/\/+$/, '')
const key = envValue('VITE_SUPABASE_ANON_KEY')

if (!url || !key) {
  console.log('Modo demostración: no hay variables de Supabase, no se generó ningún archivo.')
  console.log(MANUAL_GUIDANCE)
} else {
  console.log('Respaldo con clave anónima: los datos están sujetos a las políticas RLS.')
  const tablas = {}
  for (const table of TABLES) {
    const rows = await fetchTable(url, key, table)
    tablas[table] = rows
    const count = Array.isArray(rows) ? rows.length : `error (${rows.error})`
    console.log(`  ${table}: ${count}`)
  }

  mkdirSync(BACKUP_DIR, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const filename = `co-ercio-backup-${stamp}.json`
  const payload = {
    generado_en: new Date().toISOString(),
    origen: url,
    modo: 'anon-key (limitado por RLS)',
    nota: 'Este archivo puede estar incompleto. Para un respaldo completo usa el panel de Supabase.',
    tablas,
  }
  writeFileSync(join(BACKUP_DIR, filename), JSON.stringify(payload, null, 2), 'utf8')
  console.log(`Respaldo guardado en backups/${filename}`)
  console.log('Recuerda añadir "backups/" a .gitignore antes de subir cambios.')
  console.log(MANUAL_GUIDANCE)
}
