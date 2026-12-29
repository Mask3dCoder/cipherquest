/**
 * Modern authenticated encryption using the browser/runtime Web Crypto API.
 * Never persists keys, never logs sensitive material, and never implements custom primitives.
 */

import { base64ToBytes, bytesToBase64 } from './encodings'

export const AES_PAYLOAD_PREFIX = 'CQ1'
const AES_KEY_BYTES = 32 // 256-bit
const AES_IV_BYTES = 12 // 96-bit recommended for GCM

const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: true })

function getCrypto(): Crypto {
  const cryptoObj = globalThis.crypto
  if (!cryptoObj?.subtle || typeof cryptoObj.getRandomValues !== 'function') {
    throw new Error('Web Crypto API is unavailable in this environment (requires HTTPS or localhost).')
  }
  return cryptoObj
}

function getSubtleCrypto(): SubtleCrypto {
  return getCrypto().subtle
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  return copy.buffer
}

export async function generateAes256Key(): Promise<string> {
  const subtle = getSubtleCrypto()
  const key = await subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt'],
  )
  const raw = await subtle.exportKey('raw', key)
  return bytesToBase64(new Uint8Array(raw))
}

async function importAesKey(base64Key: string, usage: KeyUsage[]): Promise<CryptoKey> {
  const trimmed = base64Key.trim()
  if (!trimmed) {
    throw new Error('A 256-bit Base64 key is required. Click "Generate Key" to create one securely.')
  }
  let rawBytes: Uint8Array
  try {
    rawBytes = base64ToBytes(trimmed)
  } catch {
    throw new Error('Invalid key format. Expected a Base64-encoded 256-bit (32-byte) key.')
  }
  if (rawBytes.byteLength !== AES_KEY_BYTES) {
    throw new Error(
      `Invalid key length: got ${rawBytes.byteLength} bytes (${rawBytes.byteLength * 8} bits), expected 32 bytes (256 bits).`,
    )
  }
  const subtle = getSubtleCrypto()
  return subtle.importKey('raw', toArrayBuffer(rawBytes), { name: 'AES-GCM' }, false, usage)
}

export interface AesEncryptResult {
  /** Versioned portable format: CQ1.<iv_base64>.<ciphertext_and_tag_base64> */
  payload: string
  ivBase64: string
  ciphertextBase64: string
  plaintextBytes: number
  ciphertextBytes: number
  tagBits: 128
  ivBits: 96
}

export async function aesGcmEncrypt(plaintext: string, base64Key: string): Promise<AesEncryptResult> {
  const key = await importAesKey(base64Key, ['encrypt'])
  const cryptoObj = getCrypto()
  const iv = new Uint8Array(AES_IV_BYTES)
  cryptoObj.getRandomValues(iv)

  const ptBytes = encoder.encode(plaintext)
  const encryptedBuffer = await cryptoObj.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv), tagLength: 128 },
    key,
    toArrayBuffer(ptBytes),
  )

  const ctBytes = new Uint8Array(encryptedBuffer)
  const ivBase64 = bytesToBase64(iv)
  const ciphertextBase64 = bytesToBase64(ctBytes)

  return {
    payload: `${AES_PAYLOAD_PREFIX}.${ivBase64}.${ciphertextBase64}`,
    ivBase64,
    ciphertextBase64,
    plaintextBytes: ptBytes.byteLength,
    ciphertextBytes: ctBytes.byteLength,
    tagBits: 128,
    ivBits: 96,
  }
}

export async function aesGcmDecrypt(payload: string, base64Key: string): Promise<string> {
  const trimmed = payload.replace(/\s+/g, '')
  if (!trimmed) {
    throw new Error('Enter an encrypted CQ1.<iv>.<ciphertext> payload to decrypt.')
  }
  const parts = trimmed.split('.')
  if (parts.length !== 3 || parts[0] !== AES_PAYLOAD_PREFIX) {
    throw new Error('Malformed payload. Expected format: CQ1.<iv_base64>.<ciphertext_base64>.')
  }

  let ivBytes: Uint8Array
  let ctBytes: Uint8Array
  try {
    ivBytes = base64ToBytes(parts[1])
    ctBytes = base64ToBytes(parts[2])
  } catch {
    throw new Error('Malformed payload. IV or ciphertext is not valid Base64.')
  }

  if (ivBytes.byteLength !== AES_IV_BYTES) {
    throw new Error(`Invalid IV length: got ${ivBytes.byteLength} bytes, expected ${AES_IV_BYTES} bytes (96 bits).`)
  }
  if (ctBytes.byteLength < 16) {
    throw new Error('Malformed ciphertext: payload is shorter than the 128-bit GCM authentication tag.')
  }

  const key = await importAesKey(base64Key, ['decrypt'])
  const subtle = getSubtleCrypto()

  let decryptedBuffer: ArrayBuffer
  try {
    decryptedBuffer = await subtle.decrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(ivBytes), tagLength: 128 },
      key,
      toArrayBuffer(ctBytes),
    )
  } catch {
    throw new Error('Authentication failed: incorrect key or ciphertext has been tampered with.')
  }

  try {
    return decoder.decode(new Uint8Array(decryptedBuffer))
  } catch {
    throw new Error('Decrypted bytes are not valid UTF-8 text.')
  }
}
