import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import test from 'node:test'

import {
  decryptChapterContent,
  splitChapterParagraphs,
} from './chapter-crypto.ts'

function encryptApiEnvelope(plaintext, keyStr) {
  const key = Buffer.from(keyStr, 'utf8')
  const iv = crypto.randomBytes(16)
  const cipher = crypto.createCipheriv('aes-128-cbc', key, iv)
  const value = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]).toString('base64')
  const ivB64 = iv.toString('base64')
  const mac = crypto
    .createHmac('sha256', key)
    .update(ivB64 + value)
    .digest('hex')
  const envelopeB64 = Buffer.from(
    JSON.stringify({ iv: ivB64, value, mac, tag: '' }),
    'utf8',
  ).toString('base64')
  return envelopeB64.slice(0, 17) + keyStr + envelopeB64.slice(17)
}

test('decryptChapterContent decrypts metruyencv-api-v1 payload and verifies HMAC', async () => {
  const plaintext =
    'Chương 1: Không Phải Bói Toán\n\nChu Thiên Giới, Khôn Sơn Thành.\n\nĐoạn thứ hai.'
  const encrypted = encryptApiEnvelope(plaintext, 'ixi1nYnKOm4eYite')

  const decrypted = await decryptChapterContent(encrypted, 'metruyencv-api-v1')
  assert.equal(decrypted, plaintext)
})

test('decryptChapterContent rejects tampered HMAC in metruyencv-api-v1 payload', async () => {
  const encrypted = encryptApiEnvelope('Nội dung gốc', '1234567890abcdef')
  const cleanB64 = encrypted.slice(0, 17) + encrypted.slice(33)
  const env = JSON.parse(Buffer.from(cleanB64, 'base64').toString('utf8'))
  env.mac = '0'.repeat(64)
  const tamperedB64 = Buffer.from(JSON.stringify(env), 'utf8').toString('base64')
  const tampered =
    tamperedB64.slice(0, 17) + '1234567890abcdef' + tamperedB64.slice(17)

  await assert.rejects(
    decryptChapterContent(tampered, 'metruyencv-api-v1'),
    /integrity check failed/i,
  )
})

test('decryptChapterContent decrypts metruyencv-page-v1 fixed-key payload', async () => {
  const keyIv = Buffer.from('cNdR17YqKmWx9BgT', 'utf8')
  const plaintext = 'Đoạn một.\n\nĐoạn hai.'
  const cipher = crypto.createCipheriv('aes-128-cbc', keyIv, keyIv)
  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]).toString('base64')

  const decrypted = await decryptChapterContent(encrypted, 'metruyencv-page-v1')
  assert.equal(decrypted, plaintext)
})

test('splitChapterParagraphs splits paragraphs and deduplicates matching heading', () => {
  const paragraphs = splitChapterParagraphs(
    'Chương 1: Không Phải Bói Toán\n\nĐoạn một.\n\nĐoạn hai.',
    'Chương 1: Không Phải Bói Toán',
  )
  assert.deepEqual(paragraphs, ['Đoạn một.', 'Đoạn hai.'])

  const preserved = splitChapterParagraphs(
    'Đoạn mở đầu không trùng tiêu đề.\n\nĐoạn hai.',
    'Chương 2: Tiêu đề khác',
  )
  assert.deepEqual(preserved, [
    'Đoạn mở đầu không trùng tiêu đề.',
    'Đoạn hai.',
  ])
})
