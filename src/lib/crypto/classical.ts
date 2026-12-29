/**
 * Classical cryptographic ciphers for educational use and CipherQuest challenges.
 * WARNING: None of these algorithms provide real confidentiality against modern adversaries.
 */

export function normalizeShift(shift: number): number {
  if (!Number.isFinite(shift)) return 0
  return ((Math.trunc(shift) % 26) + 26) % 26
}

export function caesarEncrypt(text: string, shift: number): string {
  const s = normalizeShift(shift)
  return text.replace(/[a-zA-Z]/g, (char) => {
    const code = char.charCodeAt(0)
    const base = code < 97 ? 65 : 97
    return String.fromCharCode(((code - base + s) % 26) + base)
  })
}

export function caesarDecrypt(text: string, shift: number): string {
  return caesarEncrypt(text, -normalizeShift(shift))
}

export interface CaesarCandidate {
  shift: number
  text: string
}

export function caesarBruteForce(ciphertext: string): CaesarCandidate[] {
  const results: CaesarCandidate[] = []
  for (let shift = 1; shift <= 25; shift++) {
    results.push({ shift, text: caesarDecrypt(ciphertext, shift) })
  }
  return results
}

export function rot13(text: string): string {
  return caesarEncrypt(text, 13)
}

export function atbash(text: string): string {
  return text.replace(/[a-zA-Z]/g, (char) => {
    const code = char.charCodeAt(0)
    const base = code < 97 ? 65 : 97
    return String.fromCharCode(base + (25 - (code - base)))
  })
}

export function sanitizeVigenereKey(rawKey: string): string {
  return rawKey.replace(/[^a-zA-Z]/g, '').toUpperCase()
}

function vigenereTransform(text: string, rawKey: string, direction: 1 | -1): string {
  const key = sanitizeVigenereKey(rawKey)
  if (!key) {
    throw new Error('Vigenère key must contain at least one alphabetic letter (A–Z).')
  }

  let keyIndex = 0
  let result = ''
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    const code = char.charCodeAt(0)
    const isUpper = code >= 65 && code <= 90
    const isLower = code >= 97 && code <= 122

    if (isUpper || isLower) {
      const base = isUpper ? 65 : 97
      const shift = key.charCodeAt(keyIndex % key.length) - 65
      const transformed = ((code - base + direction * shift) % 26 + 26) % 26
      result += String.fromCharCode(base + transformed)
      keyIndex++
    } else {
      result += char
    }
  }
  return result
}

export function vigenereEncrypt(text: string, key: string): string {
  return vigenereTransform(text, key, 1)
}

export function vigenereDecrypt(text: string, key: string): string {
  return vigenereTransform(text, key, -1)
}

/**
 * Simple columnar transposition (left-to-right column readout without keyword permutation).
 * Uses explicit padding character when needed for exact rectangular grids, or handles ragged rows cleanly.
 */
export function columnarTranspositionEncrypt(text: string, columns: number): string {
  const cols = Math.trunc(columns)
  if (!Number.isFinite(cols) || cols < 2 || cols > 20) {
    throw new Error('Column count must be an integer between 2 and 20.')
  }
  if (!text) return ''

  let result = ''
  for (let c = 0; c < cols; c++) {
    for (let i = c; i < text.length; i += cols) {
      result += text[i]
    }
  }
  return result
}

export function columnarTranspositionDecrypt(ciphertext: string, columns: number): string {
  const cols = Math.trunc(columns)
  if (!Number.isFinite(cols) || cols < 2 || cols > 20) {
    throw new Error('Column count must be an integer between 2 and 20.')
  }
  const len = ciphertext.length
  if (len === 0) return ''

  const rows = Math.ceil(len / cols)
  const fullCols = len % cols === 0 ? cols : len % cols
  const grid: string[] = Array.from({ length: len }, () => '')

  let cursor = 0
  for (let c = 0; c < cols; c++) {
    const colHeight = c < fullCols ? rows : rows - 1
    for (let r = 0; r < colHeight; r++) {
      grid[r * cols + c] = ciphertext[cursor++]
    }
  }
  return grid.join('')
}
