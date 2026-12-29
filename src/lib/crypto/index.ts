export * from './classical'
export * from './encodings'
export * from './modern'

export type AlgorithmId =
  | 'aes-256-gcm'
  | 'caesar'
  | 'vigenere'
  | 'rot13'
  | 'atbash'
  | 'transposition'
  | 'base64'
  | 'hex'
  | 'binary'
  | 'decimal-ascii'
  | 'morse'

export type AlgorithmGroup = 'modern' | 'classical' | 'encoding'

export interface AlgorithmMeta {
  id: AlgorithmId
  name: string
  shortName: string
  group: AlgorithmGroup
  securityBadge: string
  keyLabel: string
  keyType: 'aes-key' | 'shift' | 'keyword' | 'columns' | 'none'
  summary: string
  warning?: string
  formula?: string
}

export const ALGORITHMS: AlgorithmMeta[] = [
  {
    id: 'aes-256-gcm',
    name: 'AES-256-GCM',
    shortName: 'AES-256-GCM',
    group: 'modern',
    securityBadge: 'Authenticated Modern Encryption',
    keyLabel: '256-bit Key (Base64)',
    keyType: 'aes-key',
    summary:
      'Industry-standard authenticated encryption via the native Web Crypto API. Uses a 256-bit key, a unique 96-bit CSPRNG nonce per encryption, and a 128-bit GCM integrity tag.',
    formula: 'C, T = AES-GCM(K₂₅₆, IV₉₆, P)',
  },
  {
    id: 'caesar',
    name: 'Caesar Cipher',
    shortName: 'Caesar',
    group: 'classical',
    securityBadge: 'Educational Only · Broken',
    keyLabel: 'Shift Value (1–25)',
    keyType: 'shift',
    summary: 'Shifts every Latin letter by a fixed integer modulo 26 while preserving case and punctuation.',
    warning: 'Trivially broken by brute force (only 25 keys) and frequency analysis. Do not use for real secrets.',
    formula: 'E(x) = (x + n) mod 26',
  },
  {
    id: 'vigenere',
    name: 'Vigenère Cipher',
    shortName: 'Vigenère',
    group: 'classical',
    securityBadge: 'Educational Only · Broken',
    keyLabel: 'Alphabetic Keyword',
    keyType: 'keyword',
    summary: 'Polyalphabetic substitution repeating a keyword across alphabetic characters.',
    warning: 'Vulnerable to Kasiski examination and index-of-coincidence attacks. Educational use only.',
    formula: 'E(xᵢ) = (xᵢ + kᵢ) mod 26',
  },
  {
    id: 'rot13',
    name: 'ROT13',
    shortName: 'ROT13',
    group: 'classical',
    securityBadge: 'Obfuscation Only · No Key',
    keyLabel: 'Fixed Shift (13)',
    keyType: 'none',
    summary: 'Self-inverse Caesar variant shifting letters by 13 places. Applying it twice recovers the original text.',
    warning: 'Provides zero security — everyone knows the fixed shift of 13.',
    formula: 'E(x) = D(x) = (x + 13) mod 26',
  },
  {
    id: 'atbash',
    name: 'Atbash Cipher',
    shortName: 'Atbash',
    group: 'classical',
    securityBadge: 'Educational Only · No Key',
    keyLabel: 'Fixed Reversal (A ↔ Z)',
    keyType: 'none',
    summary: 'Self-inverse monoalphabetic substitution mapping A↔Z, B↔Y, and so on.',
    warning: 'Fixed mapping with no secret key. Trivially reversible.',
    formula: 'E(x) = D(x) = 25 − x',
  },
  {
    id: 'transposition',
    name: 'Columnar Transposition',
    shortName: 'Transposition',
    group: 'classical',
    securityBadge: 'Educational Only · Broken',
    keyLabel: 'Column Count (2–20)',
    keyType: 'columns',
    summary: 'Writes text across fixed-width rows and reads down each column to permute character positions.',
    warning: 'Preserves letter frequencies and falls quickly to anagramming and column-length guessing.',
  },
  {
    id: 'base64',
    name: 'Base64 Encoding',
    shortName: 'Base64',
    group: 'encoding',
    securityBadge: 'Encoding · NOT Encryption',
    keyLabel: 'No Key (Public Alphabet)',
    keyType: 'none',
    summary: 'Represents UTF-8 bytes using 64 printable ASCII characters for safe text transport.',
    warning: 'Base64 is NOT encryption. Anyone can decode it instantly without a key.',
  },
  {
    id: 'hex',
    name: 'Hexadecimal (Base16)',
    shortName: 'Hex',
    group: 'encoding',
    securityBadge: 'Encoding · NOT Encryption',
    keyLabel: 'No Key (0–9, A–F)',
    keyType: 'none',
    summary: 'Encodes each UTF-8 byte as a pair of base-16 digits.',
    warning: 'Hexadecimal is data representation, NOT encryption.',
  },
  {
    id: 'binary',
    name: 'Binary (8-bit Bytes)',
    shortName: 'Binary',
    group: 'encoding',
    securityBadge: 'Encoding · NOT Encryption',
    keyLabel: 'No Key (0 / 1)',
    keyType: 'none',
    summary: 'Encodes each UTF-8 byte as an 8-bit binary string. Decoder accepts spaced or continuous input.',
    warning: 'Binary is data representation, NOT encryption.',
  },
  {
    id: 'decimal-ascii',
    name: 'Decimal Byte Codes',
    shortName: 'Decimal',
    group: 'encoding',
    securityBadge: 'Encoding · NOT Encryption',
    keyLabel: 'No Key (0–255)',
    keyType: 'none',
    summary: 'Space-separated decimal values (0–255) representing each UTF-8 byte.',
    warning: 'Decimal byte representation is NOT encryption.',
  },
  {
    id: 'morse',
    name: 'International Morse Code',
    shortName: 'Morse',
    group: 'encoding',
    securityBadge: 'Signal Code · NOT Encryption',
    keyLabel: 'No Key (. / -)',
    keyType: 'none',
    summary: 'Encodes letters, digits, and punctuation into standardized dot/dash sequences with / word breaks.',
    warning: 'Morse is a public signaling code, NOT encryption.',
  },
]

export const ALGORITHM_MAP: Record<AlgorithmId, AlgorithmMeta> = Object.fromEntries(
  ALGORITHMS.map((a) => [a.id, a]),
) as Record<AlgorithmId, AlgorithmMeta>

export function getUtf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).byteLength
}
