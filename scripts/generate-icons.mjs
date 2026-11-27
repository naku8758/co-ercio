/**
 * Genera los iconos PNG de Co-Ercio sin dependencias externas.
 * Uso: node scripts/generate-icons.mjs
 * Escribe public/icon-192.png, public/icon-512.png y una copia en public/icons/
 * para compatibilidad con el <link> existente en index.html.
 */
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const PUBLIC_DIR = join(ROOT, 'public')
const ICONS_DIR = join(PUBLIC_DIR, 'icons')

const NAVY = [6, 21, 43]
const BLUE = [29, 78, 216]
const YELLOW = [255, 209, 102]
const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

const CRC_TABLE = new Uint32Array(256)
for (let n = 0; n < 256; n += 1) {
  let c = n
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  CRC_TABLE[n] = c >>> 0
}

function crc32(buffer) {
  let c = 0xffffffff
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const typeBytes = Buffer.from(type, 'ascii')
  const output = Buffer.alloc(data.length + 12)
  output.writeUInt32BE(data.length, 0)
  typeBytes.copy(output, 4)
  data.copy(output, 8)
  output.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])), data.length + 8)
  return output
}

function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value))
}

function blend(base, top, coverage) {
  return base.map((channel, index) => Math.round(channel * (1 - coverage) + top[index] * coverage))
}

/** Cobertura con antialias para un cuadrado redondeado en un espacio de 64 unidades. */
function roundedSquareCoverage(x, y, half = 28, radius = 14) {
  const qx = Math.abs(x - 32) - (half - radius)
  const qy = Math.abs(y - 32) - (half - radius)
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0))
  const inside = Math.min(Math.max(qx, qy), 0)
  const distance = outside + inside - radius
  return clamp(0.5 - distance)
}

/** Cobertura de una "C" gruesa: anillo abierto hacia la derecha. */
function letterCCoverage(x, y) {
  const dx = x - 32
  const dy = y - 32
  const distance = Math.hypot(dx, dy)
  const radial = clamp((17.5 - distance) / 1.2) * clamp((distance - 10.5) / 1.2)
  if (radial <= 0) return 0

  const angle = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360
  const halfGap = 36
  let signedDegrees
  if (angle < halfGap) signedDegrees = angle - halfGap
  else if (angle > 360 - halfGap) signedDegrees = 360 - halfGap - angle
  else signedDegrees = Math.min(angle - halfGap, 360 - halfGap - angle)

  const arcPixels = (signedDegrees * Math.PI * 14) / 180
  return radial * clamp(0.5 + arcPixels)
}

function buildPng(size) {
  const rowBytes = size * 3
  const raw = Buffer.alloc(size * (rowBytes + 1))

  for (let y = 0; y < size; y += 1) {
    const rowOffset = y * (rowBytes + 1)
    raw[rowOffset] = 0 // filtro PNG "none"
    const py = ((y + 0.5) / size) * 64

    for (let x = 0; x < size; x += 1) {
      const px = ((x + 0.5) / size) * 64
      const blue = roundedSquareCoverage(px, py)
      let color = blend(NAVY, BLUE, blue)
      const letter = letterCCoverage(px, py)
      if (letter > 0) color = blend(color, YELLOW, letter * blue)

      const offset = rowOffset + 1 + x * 3
      raw[offset] = color[0]
      raw[offset + 1] = color[1]
      raw[offset + 2] = color[2]
    }
  }

  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // profundidad
  ihdr[9] = 2 // RGB
  ihdr[10] = 0 // compresión
  ihdr[11] = 0 // filtro
  ihdr[12] = 0 // interlazado

  return Buffer.concat([
    PNG_SIGNATURE,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function verify(png, size) {
  if (!png.subarray(0, 8).equals(PNG_SIGNATURE)) throw new Error('Firma PNG inválida')
  if (png.toString('ascii', 12, 16) !== 'IHDR') throw new Error('Falta el bloque IHDR')
  const width = png.readUInt32BE(16)
  const height = png.readUInt32BE(20)
  if (width !== size || height !== size) throw new Error(`Dimensiones incorrectas: ${width}x${height}`)
  return { width, height }
}

mkdirSync(ICONS_DIR, { recursive: true })

for (const size of [192, 512]) {
  const name = `icon-${size}.png`
  const png = buildPng(size)
  verify(png, size)
  writeFileSync(join(PUBLIC_DIR, name), png)
  writeFileSync(join(ICONS_DIR, name), png)
  console.log(`${name}: PNG válido ${size}x${size} (${png.length} bytes)`)
}
