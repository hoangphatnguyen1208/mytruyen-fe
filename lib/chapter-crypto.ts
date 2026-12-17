export type ChapterEncryption = 'metruyencv-api-v1' | 'metruyencv-page-v1' | 'none'

const API_KEY_OFFSET = 17
const API_KEY_LENGTH = 16

const PAGE_KEY_ASCII = [
  84, 103, 66, 57, 120, 87, 109, 75, 113, 89, 55, 49, 82, 100, 78, 99,
]

const PAGE_KEY_STRING = PAGE_KEY_ASCII.map((code) => String.fromCharCode(code))
  .join('')
  .split('')
  .reverse()
  .join('')

interface LaravelEnvelope {
  iv: string
  value: string
  mac: string
  tag?: string
}

function getSubtleCrypto(): SubtleCrypto {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) {
    throw new Error(
      'Trình duyệt không hỗ trợ Web Crypto API (cần chạy qua HTTPS hoặc localhost).',
    )
  }
  return subtle
}

function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const normalized = base64.replace(/\s+/g, '')
  const binary = atob(normalized)
  const buffer = new ArrayBuffer(binary.length)
  const bytes = new Uint8Array(buffer)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  if (hex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(hex)) {
    throw new Error('Invalid HMAC digest format')
  }
  const buffer = new ArrayBuffer(hex.length / 2)
  const bytes = new Uint8Array(buffer)
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  }
  return bytes
}

function utf8ToBytes(value: string): Uint8Array<ArrayBuffer> {
  const encoded = new TextEncoder().encode(value)
  const buffer = new ArrayBuffer(encoded.byteLength)
  const bytes = new Uint8Array(buffer)
  bytes.set(encoded)
  return bytes
}

async function decryptApiEnvelope(encryptedContent: string): Promise<string> {
  const trimmed = encryptedContent.trim()
  if (trimmed.length < API_KEY_OFFSET + API_KEY_LENGTH) {
    throw new Error('Encrypted chapter payload is too short')
  }

  const keyStr = trimmed.slice(API_KEY_OFFSET, API_KEY_OFFSET + API_KEY_LENGTH)
  const cleanBase64 =
    trimmed.slice(0, API_KEY_OFFSET) +
    trimmed.slice(API_KEY_OFFSET + API_KEY_LENGTH)

  const envelopeRaw = new TextDecoder().decode(base64ToBytes(cleanBase64))
  const envelope = JSON.parse(envelopeRaw) as Partial<LaravelEnvelope>
  if (
    typeof envelope.iv !== 'string' ||
    typeof envelope.value !== 'string' ||
    typeof envelope.mac !== 'string'
  ) {
    throw new Error('Invalid encrypted chapter envelope')
  }

  const subtle = getSubtleCrypto()
  const keyBytes = utf8ToBytes(keyStr)

  const hmacKey = await subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify'],
  )
  const macValid = await subtle.verify(
    'HMAC',
    hmacKey,
    hexToBytes(envelope.mac),
    utf8ToBytes(envelope.iv + envelope.value),
  )
  if (!macValid) {
    throw new Error('Chapter payload integrity check failed')
  }

  const aesKey = await subtle.importKey(
    'raw',
    keyBytes,
    { name: 'AES-CBC' },
    false,
    ['decrypt'],
  )
  const ivBytes = base64ToBytes(envelope.iv)
  const cipherBytes = base64ToBytes(envelope.value)
  const plainBuffer = await subtle.decrypt(
    { name: 'AES-CBC', iv: ivBytes },
    aesKey,
    cipherBytes,
  )

  return new TextDecoder().decode(plainBuffer)
}

async function decryptPageEmbeddedContent(
  encryptedContent: string,
): Promise<string> {
  const subtle = getSubtleCrypto()
  const keyIvBytes = utf8ToBytes(PAGE_KEY_STRING)
  const aesKey = await subtle.importKey(
    'raw',
    keyIvBytes,
    { name: 'AES-CBC' },
    false,
    ['decrypt'],
  )
  const cipherBytes = base64ToBytes(encryptedContent.trim())
  const plainBuffer = await subtle.decrypt(
    { name: 'AES-CBC', iv: keyIvBytes },
    aesKey,
    cipherBytes,
  )
  return new TextDecoder().decode(plainBuffer)
}

export async function decryptChapterContent(
  encryptedContent: string,
  encryption: ChapterEncryption | string = 'metruyencv-api-v1',
): Promise<string> {
  if (encryption === 'none') {
    return encryptedContent
  }
  if (encryption === 'metruyencv-page-v1') {
    return decryptPageEmbeddedContent(encryptedContent)
  }
  return decryptApiEnvelope(encryptedContent)
}

function normalizeForComparison(value: string): string {
  return value.replace(/\s+/g, ' ').trim().toLowerCase()
}

export function splitChapterParagraphs(
  plaintext: string,
  chapterTitle?: string,
): string[] {
  const normalized = plaintext.replace(/\r\n/g, '\n').trim()
  if (!normalized) {
    return []
  }

  let paragraphs = normalized
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)

  if (paragraphs.length === 1 && paragraphs[0].includes('\n')) {
    paragraphs = paragraphs[0]
      .split('\n')
      .map((p) => p.trim())
      .filter(Boolean)
  }

  if (
    chapterTitle &&
    paragraphs.length > 1 &&
    normalizeForComparison(paragraphs[0]) ===
      normalizeForComparison(chapterTitle)
  ) {
    return paragraphs.slice(1)
  }

  return paragraphs
}
