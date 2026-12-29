/**
 * Reversible data encodings and historical signal codes.
 * WARNING: Encodings provide ZERO confidentiality. They are not encryption.
 */

const textEncoder = new TextEncoder()
const textDecoder = new TextDecoder('utf-8', { fatal: true })

export function bytesToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x2000
  const chunks: string[] = []
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize)
    chunks.push(String.fromCharCode(...slice))
  }
  return btoa(chunks.join(''))
}

export function base64ToBytes(encoded: string): Uint8Array {
  const cleaned = encoded.replace(/\s+/g, '')
  if (!cleaned) return new Uint8Array(0)
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned) || cleaned.length % 4 !== 0) {
    throw new Error('Invalid Base64 string. Check characters and padding (=).')
  }
  let binary: string
  try {
    binary = atob(cleaned)
  } catch {
    throw new Error('Invalid Base64 string. Unable to decode.')
  }
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

export function base64Encode(text: string): string {
  return bytesToBase64(textEncoder.encode(text))
}

export function base64Decode(encoded: string): string {
  const trimmed = encoded.trim()
  if (!trimmed) return ''
  const bytes = base64ToBytes(trimmed)
  try {
    return textDecoder.decode(bytes)
  } catch {
    throw new Error('Decoded Base64 bytes are not valid UTF-8 text.')
  }
}

export function hexEncode(text: string, spaced = true): string {
  const bytes = textEncoder.encode(text)
  const parts = Array.from(bytes, (b) => b.toString(16).padStart(2, '0').toUpperCase())
  return spaced ? parts.join(' ') : parts.join('')
}

export function hexDecode(hex: string): string {
  const cleaned = hex.replace(/0x/gi, '').replace(/[\s:,-]+/g, '')
  if (!cleaned) return ''
  if (!/^[0-9a-fA-F]+$/.test(cleaned)) {
    throw new Error('Invalid hexadecimal input. Only characters 0–9 and A–F are allowed.')
  }
  if (cleaned.length % 2 !== 0) {
    throw new Error('Hexadecimal input must contain an even number of digits (2 per byte).')
  }
  const bytes = new Uint8Array(cleaned.length / 2)
  for (let i = 0; i < cleaned.length; i += 2) {
    bytes[i / 2] = parseInt(cleaned.slice(i, i + 2), 16)
  }
  try {
    return textDecoder.decode(bytes)
  } catch {
    throw new Error('Decoded hexadecimal bytes are not valid UTF-8 text.')
  }
}

export function binaryEncode(text: string, spaced = true): string {
  const bytes = textEncoder.encode(text)
  const parts = Array.from(bytes, (b) => b.toString(2).padStart(8, '0'))
  return spaced ? parts.join(' ') : parts.join('')
}

export function binaryDecode(binary: string): string {
  const cleaned = binary.replace(/\s+/g, '')
  if (!cleaned) return ''
  if (!/^[01]+$/.test(cleaned)) {
    throw new Error('Invalid binary input. Only 0 and 1 digits (and spaces) are allowed.')
  }
  if (cleaned.length % 8 !== 0) {
    throw new Error('Binary input must be a multiple of 8 bits per byte.')
  }
  const bytes = new Uint8Array(cleaned.length / 8)
  for (let i = 0; i < cleaned.length; i += 8) {
    bytes[i / 8] = parseInt(cleaned.slice(i, i + 8), 2)
  }
  try {
    return textDecoder.decode(bytes)
  } catch {
    throw new Error('Decoded binary bytes are not valid UTF-8 text.')
  }
}

export function decimalAsciiEncode(text: string): string {
  const bytes = textEncoder.encode(text)
  return Array.from(bytes, (b) => b.toString(10)).join(' ')
}

export function decimalAsciiDecode(input: string): string {
  const trimmed = input.trim()
  if (!trimmed) return ''
  const tokens = trimmed.split(/[\s,]+/)
  const bytes = new Uint8Array(tokens.length)
  for (let i = 0; i < tokens.length; i++) {
    if (!/^\d+$/.test(tokens[i])) {
      throw new Error(`Invalid decimal byte "${tokens[i]}". Expected integers 0–255.`)
    }
    const val = Number(tokens[i])
    if (val < 0 || val > 255) {
      throw new Error(`Byte value ${val} is out of range (0–255).`)
    }
    bytes[i] = val
  }
  try {
    return textDecoder.decode(bytes)
  } catch {
    throw new Error('Decoded decimal bytes are not valid UTF-8 text.')
  }
}

export const MORSE_ENCODE_MAP: Record<string, string> = {
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
  '0': '-----',
  '1': '.----',
  '2': '..---',
  '3': '...--',
  '4': '....-',
  '5': '.....',
  '6': '-....',
  '7': '--...',
  '8': '---..',
  '9': '----.',
  '.': '.-.-.-',
  ',': '--..--',
  '?': '..--..',
  "'": '.----.',
  '!': '-.-.--',
  '/': '-..-.',
  '(': '-.--.',
  ')': '-.--.-',
  ':': '---...',
  ';': '-.-.-.',
  '=': '-...-',
  '+': '.-.-.',
  '-': '-....-',
  '@': '.--.-.',
  ' ': '/',
}

const MORSE_DECODE_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(MORSE_ENCODE_MAP)
    .filter(([k]) => k !== ' ')
    .map(([k, v]) => [v, k]),
)

export function morseEncode(text: string): string {
  const trimmed = text.toUpperCase().trim()
  if (!trimmed) return ''
  return trimmed
    .split('')
    .map((char) => MORSE_ENCODE_MAP[char] ?? char)
    .join(' ')
    .replace(/\s+\/\s+/g, ' / ')
}

export function morseDecode(morse: string): string {
  const normalized = morse
    .trim()
    .replace(/[·•]/g, '.')
    .replace(/[−–—]/g, '-')
    .replace(/\s*\/\s*/g, ' / ')
  if (!normalized) return ''

  const tokens = normalized.split(/\s+/)
  const output: string[] = []
  for (const token of tokens) {
    if (token === '/') {
      output.push(' ')
    } else if (MORSE_DECODE_MAP[token]) {
      output.push(MORSE_DECODE_MAP[token])
    } else {
      throw new Error(`Unrecognized Morse sequence "${token}". Use dots (.), dashes (-), spaces, and / for word breaks.`)
    }
  }
  return output.join('')
}
