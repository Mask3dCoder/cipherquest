import { describe, expect, it } from 'vitest'
import {
  aesGcmDecrypt,
  aesGcmEncrypt,
  atbash,
  base64Decode,
  base64Encode,
  binaryDecode,
  binaryEncode,
  caesarBruteForce,
  caesarDecrypt,
  caesarEncrypt,
  columnarTranspositionDecrypt,
  columnarTranspositionEncrypt,
  decimalAsciiDecode,
  decimalAsciiEncode,
  generateAes256Key,
  hexDecode,
  hexEncode,
  morseDecode,
  morseEncode,
  rot13,
  vigenereDecrypt,
  vigenereEncrypt,
} from '../index'

describe('classical ciphers', () => {
  it('handles Caesar encrypt/decrypt with wrapping, negative shifts, and punctuation', () => {
    expect(caesarEncrypt('Hello, World!', 3)).toBe('Khoor, Zruog!')
    expect(caesarDecrypt('Khoor, Zruog!', 3)).toBe('Hello, World!')
    expect(caesarDecrypt(caesarEncrypt('XYZ abc', 29), 29)).toBe('XYZ abc')
    expect(caesarBruteForce('Khoor').find((c) => c.shift === 3)?.text).toBe('Hello')
  })

  it('handles ROT13 and Atbash as involutions', () => {
    expect(rot13(rot13('CipherQuest 2026!'))).toBe('CipherQuest 2026!')
    expect(atbash('HELLO')).toBe('SVOOL')
    expect(atbash(atbash('The quick brown fox!'))).toBe('The quick brown fox!')
  })

  it('handles Vigenère round-trip and rejects empty/non-alpha keys', () => {
    expect(vigenereEncrypt('HELLOWORLD', 'KEY')).toBe('RIJVSUYVJN')
    expect(vigenereDecrypt('RIJVSUYVJN', 'KEY')).toBe('HELLOWORLD')
    expect(vigenereDecrypt(vigenereEncrypt('Hello World!', 'SECRET'), 'secret')).toBe('Hello World!')
    expect(() => vigenereEncrypt('Hello', '1234!')).toThrow()
  })

  it('handles columnar transposition round-trip across lengths', () => {
    const sample = 'THE HILL WORK THERE'
    const ct = columnarTranspositionEncrypt(sample, 3)
    expect(columnarTranspositionDecrypt(ct, 3)).toBe(sample)
    expect(columnarTranspositionDecrypt(columnarTranspositionEncrypt('ABCDEF', 2), 2)).toBe('ABCDEF')
    expect(() => columnarTranspositionEncrypt('ABC', 1)).toThrow()
  })
})

describe('encodings', () => {
  it('handles UTF-8 Base64 round-trip and rejects malformed input', () => {
    const sample = 'CipherQuest — naïve café 🔐'
    expect(base64Decode(base64Encode(sample))).toBe(sample)
    expect(() => base64Decode('not!valid@base64')).toThrow()
  })

  it('handles spaced and continuous hex', () => {
    expect(hexEncode('Hello World', true)).toBe('48 65 6C 6C 6F 20 57 6F 72 6C 64')
    expect(hexDecode('48656c6c6f20576f726c64')).toBe('Hello World')
    expect(() => hexDecode('ABC')).toThrow()
  })

  it('handles spaced and continuous 8-bit binary', () => {
    const continuous = binaryEncode('Hello World', false)
    expect(continuous.includes(' ')).toBe(false)
    expect(binaryDecode(continuous)).toBe('Hello World')
    expect(binaryDecode(binaryEncode('Hi!', true))).toBe('Hi!')
    expect(() => binaryDecode('0101')).toThrow()
  })

  it('handles decimal ASCII bytes and rejects out-of-range values', () => {
    const encoded = decimalAsciiEncode('Hello')
    expect(encoded).toBe('72 101 108 108 111')
    expect(decimalAsciiDecode(encoded)).toBe('Hello')
    expect(() => decimalAsciiDecode('72 300')).toThrow()
  })

  it('handles Morse encode/decode with ASCII and Unicode dots/dashes', () => {
    const morse = morseEncode('SOS HELP')
    expect(morse).toBe('... --- ... / .... . .-.. .--.')
    expect(morseDecode(morse)).toBe('SOS HELP')
    expect(morseDecode('··· −−− ···')).toBe('SOS')
    expect(() => morseDecode('........')).toThrow()
  })
})

describe('AES-256-GCM Web Crypto', () => {
  it('encrypts/decrypts round-trip with unique IVs per encryption', async () => {
    const key = await generateAes256Key()
    const msg = 'Every code has a key, can you find it?'
    const enc1 = await aesGcmEncrypt(msg, key)
    const enc2 = await aesGcmEncrypt(msg, key)

    expect(enc1.payload.startsWith('CQ1.')).toBe(true)
    expect(enc1.ivBase64).not.toBe(enc2.ivBase64)
    expect(enc1.payload).not.toBe(enc2.payload)
    expect(await aesGcmDecrypt(enc1.payload, key)).toBe(msg)
    expect(await aesGcmDecrypt(enc2.payload, key)).toBe(msg)
  })

  it('strictly rejects wrong keys', async () => {
    const keyA = await generateAes256Key()
    const keyB = await generateAes256Key()
    const enc = await aesGcmEncrypt('classified payload', keyA)
    await expect(aesGcmDecrypt(enc.payload, keyB)).rejects.toThrow(/Authentication failed/)
  })

  it('strictly rejects tampered ciphertext', async () => {
    const key = await generateAes256Key()
    const enc = await aesGcmEncrypt('integrity matters', key)
    const parts = enc.payload.split('.')
    const ctChars = parts[2].split('')
    ctChars[0] = ctChars[0] === 'A' ? 'B' : 'A'
    const tampered = `${parts[0]}.${parts[1]}.${ctChars.join('')}`
    await expect(aesGcmDecrypt(tampered, key)).rejects.toThrow(/Authentication failed/)
  })

  it('rejects wrong key lengths and malformed payloads', async () => {
    await expect(aesGcmEncrypt('test', btoa('short'))).rejects.toThrow(/Invalid key length/)
    const key = await generateAes256Key()
    await expect(aesGcmDecrypt('BAD.PAYLOAD', key)).rejects.toThrow(/Malformed payload/)
  })

  it('handles empty plaintext and newline-wrapped CQ1 payloads', async () => {
    const key = await generateAes256Key()
    const emptyEnc = await aesGcmEncrypt('', key)
    expect(await aesGcmDecrypt(emptyEnc.payload, key)).toBe('')

    const enc = await aesGcmEncrypt('Wrapped line payload verification', key)
    const wrapped = enc.payload.match(/.{1,16}/g)?.join('\n  ') ?? enc.payload
    expect(await aesGcmDecrypt(wrapped, key)).toBe('Wrapped line payload verification')
  })

  it('handles large multi-chunk Base64 encoding and empty Morse cleanly', () => {
    const large = 'A'.repeat(25_000) + '—utf8'
    expect(base64Decode(base64Encode(large))).toBe(large)
    expect(morseEncode('   ')).toBe('')
    expect(morseDecode('   ')).toBe('')
  })
})
