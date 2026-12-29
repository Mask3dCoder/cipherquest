export interface GlossaryEntry {
  term: string
  category: 'Core' | 'Modern' | 'Classical' | 'Encoding'
  definition: string
}

export const MORSE_REFERENCE_LETTERS: Array<[string, string]> = [
  ['A', '.-'], ['B', '-...'], ['C', '-.-.'], ['D', '-..'], ['E', '.'],
  ['F', '..-.'], ['G', '--.'], ['H', '....'], ['I', '..'], ['J', '.---'],
  ['K', '-.-'], ['L', '.-..'], ['M', '--'], ['N', '-.'], ['O', '---'],
  ['P', '.--.'], ['Q', '--.-'], ['R', '.-.'], ['S', '...'], ['T', '-'],
  ['U', '..-'], ['V', '...-'], ['W', '.--'], ['X', '-..-'], ['Y', '-.--'],
  ['Z', '--..'],
]

export const MORSE_REFERENCE_NUMBERS: Array<[string, string]> = [
  ['0', '-----'], ['1', '.----'], ['2', '..---'], ['3', '...--'], ['4', '....-'],
  ['5', '.....'], ['6', '-....'], ['7', '--...'], ['8', '---..'], ['9', '----.'],
]

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'AEAD (Authenticated Encryption with Associated Data)',
    category: 'Modern',
    definition: 'An encryption mode like AES-256-GCM that guarantees both confidentiality (no one can read the message) and integrity/authenticity (no one can alter it undetected).',
  },
  {
    term: 'Ciphertext',
    category: 'Core',
    definition: 'The scrambled, unreadable output produced after applying an encryption algorithm and key to plaintext.',
  },
  {
    term: 'CSPRNG',
    category: 'Modern',
    definition: 'Cryptographically Secure Pseudo-Random Number Generator. In browsers, window.crypto.getRandomValues() supplies unpredictable randomness safe for keys and nonces.',
  },
  {
    term: 'Encoding',
    category: 'Encoding',
    definition: 'A reversible format conversion using a public alphabet or schema (Base64, Hex, Binary, Morse) with NO secret key. Provides zero confidentiality.',
  },
  {
    term: 'Frequency Analysis',
    category: 'Classical',
    definition: 'Cryptanalysis technique that exploits uneven letter distributions (e.g., E, T, A, O in English) to break monoalphabetic substitution ciphers.',
  },
  {
    term: 'IV / Nonce',
    category: 'Modern',
    definition: 'Initialization Vector or Number used once. In AES-GCM, a unique 96-bit random IV per message ensures identical plaintexts produce completely different ciphertexts.',
  },
  {
    term: 'Kasiski Examination',
    category: 'Classical',
    definition: 'A 19th-century attack against the Vigenère cipher that analyzes distances between repeated ciphertext fragments to deduce the repeating keyword length.',
  },
  {
    term: 'Key Space',
    category: 'Core',
    definition: 'The total number of distinct possible keys an algorithm supports. Caesar has 25 keys; AES-256 has 2²⁵⁶ keys (astronomically infeasible to brute-force).',
  },
  {
    term: 'Monoalphabetic Substitution',
    category: 'Classical',
    definition: 'A cipher where each plaintext letter always maps to the same ciphertext letter across the entire message (e.g., Caesar, Atbash).',
  },
  {
    term: 'Plaintext',
    category: 'Core',
    definition: 'The original, readable data prior to encryption or recovered after successful decryption.',
  },
  {
    term: 'Polyalphabetic Substitution',
    category: 'Classical',
    definition: 'A cipher using multiple substitution alphabets selected by a key (e.g., Vigenère), flattening simple single-letter frequency distributions.',
  },
  {
    term: 'Transposition Cipher',
    category: 'Classical',
    definition: 'A cipher that keeps the original letters unchanged but scrambles their positions according to a grid or permutation rule.',
  },
]
