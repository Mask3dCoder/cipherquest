import type { Challenge } from '@/data/challenges'

export interface ChallengeHintSteps {
  method: string
  workedFirstLetter: string
}

function firstAlphaPair(challenge: Challenge): { cipher: string; plain: string } {
  for (let i = 0; i < challenge.encryptedMessage.length; i++) {
    const ch = challenge.encryptedMessage[i]
    if (/[a-zA-Z]/.test(ch)) {
      const plain = challenge.solution[i] ?? challenge.solution[0] ?? ''
      return { cipher: ch.toUpperCase(), plain: plain.toUpperCase() }
    }
  }
  return {
    cipher: challenge.encryptedMessage.slice(0, 1).toUpperCase(),
    plain: challenge.solution.slice(0, 1).toUpperCase(),
  }
}

export function getChallengeHintSteps(challenge: Challenge): ChallengeHintSteps {
  const v = challenge.verification
  const firstPlain = challenge.solution.trim().slice(0, 1).toUpperCase()

  switch (v.kind) {
    case 'caesar': {
      const { cipher, plain } = firstAlphaPair(challenge)
      return {
        method: `Caesar cipher shifted forward by +${v.shift}. Move each letter back ${v.shift} step${v.shift === 1 ? '' : 's'} around A–Z.`,
        workedFirstLetter: `First letter: ${cipher} shifted back ${v.shift} → ${plain}.`,
      }
    }
    case 'rot13': {
      const { cipher, plain } = firstAlphaPair(challenge)
      return {
        method: 'ROT13 shifts every letter by 13 positions, so applying it a second time recovers the original letter.',
        workedFirstLetter: `First letter: ${cipher} shifted by 13 → ${plain}.`,
      }
    }
    case 'atbash': {
      const { cipher, plain } = firstAlphaPair(challenge)
      return {
        method: 'Atbash mirrors the alphabet: A swaps with Z, B with Y, C with X, and so on.',
        workedFirstLetter: `First letter: ${cipher} mirrors directly to ${plain}.`,
      }
    }
    case 'vigenere': {
      const { cipher, plain } = firstAlphaPair(challenge)
      const firstKey = v.key[0].toUpperCase()
      const shift = firstKey.charCodeAt(0) - 65
      return {
        method: `Vigenère cipher with keyword "${v.key}". Repeat the keyword across letters only (skip spaces) and subtract each key letter's position.`,
        workedFirstLetter: `First letter: ${cipher} with key ${firstKey} (${shift}) → ${plain}.`,
      }
    }
    case 'morse': {
      const firstGroup = challenge.encryptedMessage.split(' ')[0] ?? ''
      return {
        method: 'International Morse Code. Spaces separate letters and "/" separates words.',
        workedFirstLetter: `First group: ${firstGroup} → ${firstPlain}.`,
      }
    }
    case 'binary': {
      const firstByte = challenge.encryptedMessage.split(' ')[0] ?? ''
      return {
        method: '8-bit ASCII binary. Convert each 8-bit group to decimal, then look up the ASCII character.',
        workedFirstLetter: `First byte: ${firstByte} (${parseInt(firstByte, 2)}) → ${firstPlain}.`,
      }
    }
    case 'hex': {
      const firstPair = challenge.encryptedMessage.split(' ')[0] ?? ''
      return {
        method: 'Hexadecimal ASCII encoding. Convert each two-digit base-16 byte to decimal, then to its ASCII character.',
        workedFirstLetter: `First byte: 0x${firstPair} (${parseInt(firstPair, 16)}) → ${firstPlain}.`,
      }
    }
    case 'decimal': {
      const firstNum = challenge.encryptedMessage.split(' ')[0] ?? ''
      return {
        method: 'Decimal ASCII byte codes. Map each number straight to its ASCII character.',
        workedFirstLetter: `First byte: ${firstNum} → ${firstPlain}.`,
      }
    }
    case 'base64': {
      return {
        method: 'Base64 transport encoding (not encryption). Decode the full string using the standard Base64 alphabet.',
        workedFirstLetter: `First decoded character: ${firstPlain} (from "${challenge.encryptedMessage.slice(0, 4)}").`,
      }
    }
    case 'atbash-then-caesar': {
      const firstCipher = challenge.encryptedMessage[0]?.toUpperCase() ?? ''
      const afterCaesar = String.fromCharCode(
        65 + ((((firstCipher.charCodeAt(0) - 65) - v.shift) % 26) + 26) % 26,
      )
      return {
        method: `Two layers: undo the outer Caesar shift (−${v.shift}) first, then mirror each letter with Atbash.`,
        workedFirstLetter: `First letter: ${firstCipher} − ${v.shift} → ${afterCaesar}, mirrored with Atbash → ${firstPlain}.`,
      }
    }
    case 'caesar-then-atbash': {
      const firstCipher = challenge.encryptedMessage[0]?.toUpperCase() ?? ''
      const afterAtbash = String.fromCharCode(65 + (25 - (firstCipher.charCodeAt(0) - 65)))
      return {
        method: `Two layers: mirror each letter with Atbash first, then undo the inner Caesar shift (−${v.shift}).`,
        workedFirstLetter: `First letter: ${firstCipher} mirrored → ${afterAtbash}, then − ${v.shift} → ${firstPlain}.`,
      }
    }
    case 'caesar-then-transposition': {
      return {
        method: `Two layers: rebuild the ${v.columns}-column transposition grid to restore letter order, then subtract a Caesar shift of ${v.shift}.`,
        workedFirstLetter: `First recovered character after reversing both layers: ${firstPlain}.`,
      }
    }
    case 'hex-shift': {
      const firstPair = challenge.encryptedMessage.split(' ')[0] ?? ''
      const dec = parseInt(firstPair, 16)
      return {
        method: `Each hex pair encodes (alphabet index + ${v.offset}). Convert hex to decimal, subtract ${v.offset}, then map 0–25 to A–Z.`,
        workedFirstLetter: `First pair: 0x${firstPair} = ${dec}, minus ${v.offset} = ${dec - v.offset} → ${firstPlain}.`,
      }
    }
    case 'hex-caesar': {
      const firstPair = challenge.encryptedMessage.split(' ')[0] ?? ''
      const letter = String.fromCharCode(parseInt(firstPair, 16))
      return {
        method: `Each hex pair is an ASCII uppercase letter shifted forward by ${v.shift}. Convert to letter, then shift back ${v.shift}.`,
        workedFirstLetter: `First pair: 0x${firstPair} → ${letter}, shifted back ${v.shift} → ${firstPlain}.`,
      }
    }
    case 'hex-reverse': {
      const firstPair = challenge.encryptedMessage.split(' ')[0] ?? ''
      const letter = String.fromCharCode(parseInt(firstPair, 16))
      return {
        method: 'Each hex pair is an ASCII uppercase letter mirrored with Atbash (A ↔ Z).',
        workedFirstLetter: `First pair: 0x${firstPair} → ${letter}, mirrored → ${firstPlain}.`,
      }
    }
    case 'hex-pattern': {
      const firstPair = challenge.encryptedMessage.split(' ')[0] ?? ''
      const letter = String.fromCharCode(parseInt(firstPair, 16))
      return {
        method: 'Each hex pair is an ASCII letter with an increasing shift (+1 on letter 1, +2 on letter 2, +3 on letter 3, etc.).',
        workedFirstLetter: `First pair: 0x${firstPair} → ${letter}, minus 1 → ${firstPlain}.`,
      }
    }
    case 'hex-atbash': {
      const firstPair = challenge.encryptedMessage.split(' ')[0] ?? ''
      const dec = parseInt(firstPair, 16)
      return {
        method: 'Convert each hex pair to decimal, subtract 130 to get the reversed alphabet index, then mirror across A–Z.',
        workedFirstLetter: `First pair: 0x${firstPair} = ${dec}, minus 130 = ${dec - 130}, mirrored → ${firstPlain}.`,
      }
    }
    case 'strip-delimiter': {
      return {
        method: `Noise characters were inserted between real letters. Strip every "${v.delimiter}" symbol to read the message.`,
        workedFirstLetter: `First kept character: ${firstPlain}.`,
      }
    }
    case 'leetspeak': {
      const entries = Object.entries(v.map).map(([k, val]) => `${k} → ${val}`).join(', ')
      return {
        method: `Leetspeak digit substitution (${entries}). Replace each substituted digit with its letter.`,
        workedFirstLetter: `First plaintext letter: ${firstPlain}.`,
      }
    }
  }
}

export function getSolvedExplanation(challenge: Challenge): string {
  const v = challenge.verification
  switch (v.kind) {
    case 'caesar':
      return `Each letter was shifted forward by +${v.shift}, so shifting back ${v.shift} recovered the message.`
    case 'rot13':
      return 'ROT13 rotates every letter halfway around the alphabet (13 steps), so running it again restores the plaintext.'
    case 'atbash':
      return 'Atbash mirrors the alphabet end to end (A with Z, B with Y), restoring the original letters.'
    case 'vigenere':
      return `The repeating keyword "${v.key}" shifted each letter by a varying amount; subtracting it revealed the message.`
    case 'morse':
      return 'Each dot-dash group mapped directly to a character via the International Morse Code table.'
    case 'binary':
      return 'Each 8-bit group represented a standard ASCII byte value in base 2.'
    case 'hex':
      return 'Each two-digit hexadecimal pair encoded one ASCII byte in base 16.'
    case 'decimal':
      return 'Each decimal number mapped directly to its standard ASCII character code.'
    case 'base64':
      return 'Base64 converted raw bytes into printable text without a secret key.'
    case 'atbash-then-caesar':
      return `Undoing the outer Caesar shift (−${v.shift}) and then Atbash reflection unwrapped both layers.`
    case 'caesar-then-atbash':
      return `Reversing Atbash reflection and then the Caesar shift (−${v.shift}) unwrapped both layers.`
    case 'caesar-then-transposition':
      return `Reconstructing the ${v.columns}-column grid and shifting back ${v.shift} restored order and letters.`
    case 'hex-shift':
      return `Subtracting ${v.offset} from each decoded hex byte yielded the A–Z alphabet positions.`
    case 'hex-caesar':
      return `Decoding each hex pair to ASCII and shifting back ${v.shift} revealed the letters.`
    case 'hex-reverse':
      return 'Decoding each hex pair to ASCII and mirroring across A–Z restored the plaintext.'
    case 'hex-pattern':
      return 'Each hex-encoded letter stepped forward by its 1-based position, so subtracting 1, 2, 3… recovered it.'
    case 'hex-atbash':
      return 'Subtracting the base offset of 130 from each hex byte and mirroring across A–Z revealed the text.'
    case 'strip-delimiter':
      return `Removing the repeating "${v.delimiter}" noise delimiter left the clean message.`
    case 'leetspeak':
      return 'Substituting the numeric stand-ins back to their corresponding letters restored the text.'
  }
}
