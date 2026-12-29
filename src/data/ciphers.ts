import type { AlgorithmId } from '@/lib/crypto'

export type ExplorerCategory =
  | 'Modern Encryption'
  | 'Substitution'
  | 'Transposition'
  | 'Encoding'

export interface CipherProfile {
  id: string
  algorithmId: AlgorithmId
  name: string
  category: ExplorerCategory
  era: string
  securityStatus: 'secure' | 'broken' | 'encoding'
  securityLabel: string
  summary: string
  howItWorks: string[]
  keyRequirements: string
  limitations: string[]
  formula?: string
  examplePlain: string
  exampleKeyLabel?: string
  exampleKey?: string
}

export const CIPHER_PROFILES: CipherProfile[] = [
  {
    id: 'aes-256-gcm',
    algorithmId: 'aes-256-gcm',
    name: 'AES-256-GCM',
    category: 'Modern Encryption',
    era: '2001 / NIST SP 800-38D',
    securityStatus: 'secure',
    securityLabel: 'Modern AEAD Standard',
    summary:
      'Advanced Encryption Standard with 256-bit keys in Galois/Counter Mode. Delivers both confidentiality and tamper detection in one authenticated operation via the browser Web Crypto API.',
    howItWorks: [
      'A cryptographically random 256-bit (32-byte) secret key is generated or supplied.',
      'For every encryption, a fresh 96-bit (12-byte) nonce/IV is produced with crypto.getRandomValues().',
      'AES encrypts the plaintext in counter mode while GHASH computes a 128-bit authentication tag.',
      'During decryption, any single-bit modification to key, IV, or ciphertext causes Web Crypto to reject the entire message.',
    ],
    keyRequirements: '256-bit (32-byte) random key, Base64-encoded. Never reuse an IV with the same key.',
    limitations: [
      'Loss of the key permanently prevents decryption — there is no recovery backdoor.',
      'Requires secure out-of-band key sharing between sender and receiver.',
      'AES-GCM is fragile under IV reuse with the same key (always use fresh random IVs).',
    ],
    formula: '(C, T) = AES-256-GCM(K₂₅₆, IV₉₆, P)',
    examplePlain: 'Meet at 04:00 UTC',
  },
  {
    id: 'caesar',
    algorithmId: 'caesar',
    name: 'Caesar Cipher',
    category: 'Substitution',
    era: '~1st Century BCE',
    securityStatus: 'broken',
    securityLabel: 'Broken · Educational Only',
    summary:
      'One of the earliest documented monoalphabetic substitution ciphers. Every Latin letter is shifted forward by a constant integer modulo 26.',
    howItWorks: [
      'Choose an integer shift between 1 and 25.',
      'Map each letter to 0–25 (A=0, B=1, …, Z=25).',
      'Add the shift modulo 26 and convert back to a letter.',
      'Non-alphabetic characters (spaces, punctuation, digits) remain untouched.',
    ],
    keyRequirements: 'Single integer from 1 to 25.',
    limitations: [
      'Only 25 non-trivial keys exist — broken instantly by trying every shift.',
      'Preserves English letter frequencies (E, T, A, O remain dominant).',
      'Never suitable for protecting real data.',
    ],
    formula: 'E(x) = (x + n) mod 26  |  D(x) = (x − n) mod 26',
    examplePlain: 'HELLO WORLD',
    exampleKeyLabel: 'Shift',
    exampleKey: '3',
  },
  {
    id: 'vigenere',
    algorithmId: 'vigenere',
    name: 'Vigenère Cipher',
    category: 'Substitution',
    era: '16th Century (Bellaso / Vigenère)',
    securityStatus: 'broken',
    securityLabel: 'Broken · Educational Only',
    summary:
      'Polyalphabetic substitution that applies a repeating keyword of shifts across the message, masking simple single-letter frequency peaks.',
    howItWorks: [
      'Select an alphabetic keyword (e.g., KEY).',
      'Repeat the keyword to match the alphabetic characters of the plaintext.',
      'Shift each plaintext letter by the corresponding keyword letter (A=0..Z=25).',
      'Reverse by subtracting the keyword shift modulo 26.',
    ],
    keyRequirements: 'Alphabetic keyword (A–Z). Longer, non-repeating keys resist simple frequency analysis.',
    limitations: [
      'Repeating keywords leak key length via Kasiski examination and index of coincidence.',
      'Once key length k is known, the cipher splits into k trivial Caesar ciphers.',
      'Only a truly random, single-use key as long as the message (one-time pad) offers secrecy.',
    ],
    formula: 'E(xᵢ) = (xᵢ + kᵢ mod m) mod 26',
    examplePlain: 'HELLOWORLD',
    exampleKeyLabel: 'Keyword',
    exampleKey: 'KEY',
  },
  {
    id: 'atbash',
    algorithmId: 'atbash',
    name: 'Atbash Cipher',
    category: 'Substitution',
    era: '~6th Century BCE',
    securityStatus: 'broken',
    securityLabel: 'No Secret Key · Educational',
    summary:
      'A fixed, self-inverse reflection cipher originally applied to the Hebrew alphabet, mapping the first letter to the last and vice versa.',
    howItWorks: [
      'Write the alphabet forward (A–Z) and directly beneath it reversed (Z–A).',
      'Swap each letter for its vertical partner (A ↔ Z, B ↔ Y, C ↔ X).',
      'Applying Atbash a second time returns the exact original text.',
    ],
    keyRequirements: 'None — the mapping is fixed and publicly known.',
    limitations: [
      'Has zero key space (only 1 fixed transformation).',
      'Instantaneous to reverse by anyone who recognizes it.',
    ],
    formula: 'E(x) = D(x) = 25 − x',
    examplePlain: 'CIPHERQUEST',
  },
  {
    id: 'rot13',
    algorithmId: 'rot13',
    name: 'ROT13',
    category: 'Substitution',
    era: '1980s (Usenet)',
    securityStatus: 'broken',
    securityLabel: 'Obfuscation Only',
    summary:
      'A Caesar cipher locked to a shift of 13. Because the English alphabet has 26 letters, ROT13 is its own inverse.',
    howItWorks: [
      'Divide A–Z into two 13-letter halves: A–M and N–Z.',
      'Swap each letter with its counterpart 13 positions away.',
      'Useful historically to hide spoilers or quiz answers from casual glances.',
    ],
    keyRequirements: 'None — shift is fixed at 13.',
    limitations: [
      'Offers zero cryptographic secrecy — purely visual obfuscation.',
      'Trivially reversed by eye or any one-line script.',
    ],
    formula: 'E(x) = D(x) = (x + 13) mod 26',
    examplePlain: 'Every code has a key',
  },
  {
    id: 'transposition',
    algorithmId: 'transposition',
    name: 'Columnar Transposition',
    category: 'Transposition',
    era: 'Classical Military Era',
    securityStatus: 'broken',
    securityLabel: 'Broken · Educational Only',
    summary:
      'Rearranges letter positions without altering the letters themselves by writing rows of fixed width and reading down each column.',
    howItWorks: [
      'Choose a column count k (between 2 and 20).',
      'Write the plaintext left-to-right into rows of width k.',
      'Read off characters column by column from top to bottom.',
      'Decrypt by reconstructing column heights and filling the grid column-first.',
    ],
    keyRequirements: 'Integer column width k (2–20).',
    limitations: [
      'Leaves raw letter frequencies completely unchanged — unmistakably different from substitution.',
      'Easily attacked by trying small column widths and checking digram frequencies.',
    ],
    examplePlain: 'THE HILL WORK THERE',
    exampleKeyLabel: 'Columns',
    exampleKey: '3',
  },
  {
    id: 'base64',
    algorithmId: 'base64',
    name: 'Base64',
    category: 'Encoding',
    era: '1987 (MIME / RFC 4648)',
    securityStatus: 'encoding',
    securityLabel: 'Encoding · NOT Encryption',
    summary:
      'Translates arbitrary binary data into 64 safe printable ASCII characters (A–Z, a–z, 0–9, +, /) with optional "=" padding.',
    howItWorks: [
      'Encode text into UTF-8 bytes.',
      'Group bytes into 24-bit blocks (three 8-bit bytes).',
      'Split each 24-bit block into four 6-bit integers (0–63) and map to the Base64 alphabet.',
      'Append "=" padding when input byte length is not divisible by 3.',
    ],
    keyRequirements: 'None — public transport representation.',
    limitations: [
      'NOT encryption. Zero confidentiality — anyone can decode it instantly.',
      'Expands payload size by approximately 33%.',
    ],
    examplePlain: 'Welcome to CipherQuest',
  },
  {
    id: 'hex',
    algorithmId: 'hex',
    name: 'Hexadecimal (Base16)',
    category: 'Encoding',
    era: 'Computing Standard',
    securityStatus: 'encoding',
    securityLabel: 'Encoding · NOT Encryption',
    summary:
      'Compact base-16 byte notation widely used in packet captures, hashes, memory dumps, and cryptographic key display.',
    howItWorks: [
      'Convert each character to its UTF-8 byte value (0–255).',
      'Express each byte as two hex digits (0–9, A–F).',
      'For example, ASCII "H" (72) becomes 0x48.',
    ],
    keyRequirements: 'None — public numeric base representation.',
    limitations: [
      'NOT encryption. Doubles data size (2 ASCII chars per byte).',
      'Intended for human readability of binary values, never secrecy.',
    ],
    examplePlain: 'CipherQuest',
  },
  {
    id: 'binary',
    algorithmId: 'binary',
    name: 'Binary (8-bit UTF-8)',
    category: 'Encoding',
    era: 'Foundational Computing',
    securityStatus: 'encoding',
    securityLabel: 'Encoding · NOT Encryption',
    summary:
      'Represents every UTF-8 byte explicitly as eight 0/1 bits — the native representation stored and processed by digital hardware.',
    howItWorks: [
      'Encode text as UTF-8 bytes.',
      'Convert each byte to base-2 padded with leading zeros to 8 bits.',
      'Decrypt by splitting into 8-bit octets (with or without spaces) and decoding UTF-8.',
    ],
    keyRequirements: 'None — public base-2 representation.',
    limitations: [
      'NOT encryption. Expands size by 8× (or 9× with spacing).',
    ],
    examplePlain: 'SIGNAL',
  },
  {
    id: 'morse',
    algorithmId: 'morse',
    name: 'International Morse Code',
    category: 'Encoding',
    era: '1830s (Morse & Vail)',
    securityStatus: 'encoding',
    securityLabel: 'Signal Code · NOT Encryption',
    summary:
      'Standardized telegraph and radio encoding representing letters and numerals as sequences of short dots (.) and long dashes (-).',
    howItWorks: [
      'Each dot is 1 time unit; each dash is 3 time units.',
      'Spaces separate individual letters; forward slash (/) separates words.',
      'Classic distress call: SOS = ... --- ...',
    ],
    keyRequirements: 'None — public ITU signaling standard.',
    limitations: [
      'NOT encryption. Any trained operator or decoder reads it directly.',
      'Original Morse does not distinguish uppercase from lowercase.',
    ],
    examplePlain: 'SOS HELP',
  },
]
