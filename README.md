# CipherQuest

**v1.0.0** — Cryptography. Challenges. Intelligence.

Live site: [https://mask3dcoder-cipherquest.netlify.app/](https://mask3dcoder-cipherquest.netlify.app/)

CipherQuest is a client-side cryptography learning platform and challenge workspace. You can solve 50 verified cipher intercepts, encrypt and decrypt messages using the browser's Web Crypto API (`AES-256-GCM`), compare classical ciphers against encodings, and track your local progress without a backend or account.

## Screenshots

| Overview | Challenges |
| --- | --- |
| ![CipherQuest Overview](docs/screenshots/overview.png) | ![CipherQuest Challenges](docs/screenshots/challenges.png) |

| Encryption Lab | Cipher Explorer |
| --- | --- |
| ![CipherQuest Encryption Lab](docs/screenshots/encryption-lab.png) | ![CipherQuest Cipher Explorer](docs/screenshots/cipher-explorer.png) |

## Features

- **Cipher Challenges**: 50 verified puzzles split across four tiers: Beginner (5), Intermediate (10), Advanced (15), and Expert (20). Includes hints (`-20%` points), validation feedback, per-tier reset, and a handoff to the Decryption Lab.
- **Encryption Lab**: Split-pane workspace for `AES-256-GCM` encryption (256-bit key generation, fresh 96-bit CSPRNG IV per message, 128-bit authentication tag) alongside classical ciphers and reversible encodings.
- **Decryption Lab**: Verifies `CQ1.<iv>.<ciphertext>` payloads fail-closed (wrong keys and tampered bytes return no plaintext) and includes a 25-shift Caesar brute-force table.
- **Cipher Explorer**: Searchable reference sheet with formulas, key requirements, security limitations, and an inline live sandbox for classical ciphers and encodings.
- **Leaderboard**: Local standings computed from solved challenges, accuracy, and dynamically unlocked achievements. No fabricated users or server sync.
- **Learning Centre**: Readable guides covering cryptography fundamentals, Caesar and Vigenère interactive demos, a clean International Morse Code chart, modern `AES-256-GCM`, and a searchable glossary.
- **Settings & Data**: Operator handle, reduced-motion toggle, grouped hex/binary output toggle, byte/character telemetry toggle, and JSON backup import/export (512 KB cap with schema validation).
- **Keyboard & Quick Jump**: Press `Ctrl+K` (`Cmd+K` on macOS) to jump to any page, difficulty tier, or algorithm. Includes skip-to-content navigation and roving arrow-key tab selection.

## Supported Algorithms

| Algorithm | Category | Security posture |
| --- | --- | --- |
| AES-256-GCM | Modern encryption (`crypto.subtle`) | Authenticated AEAD, 256-bit key, 96-bit IV, 128-bit tag |
| Caesar Cipher | Classical substitution | Educational only (25 possible shifts) |
| Vigenère Cipher | Classical polyalphabetic | Educational only |
| ROT13 | Classical substitution | Obfuscation only (fixed shift of 13) |
| Atbash Cipher | Classical substitution | Educational only (fixed alphabet reversal) |
| Columnar Transposition | Classical transposition | Educational only |
| Base64 | Encoding | Not encryption |
| Hexadecimal (Base16) | Encoding | Not encryption |
| Binary (8-bit UTF-8) | Encoding | Not encryption |
| Decimal Byte Codes | Encoding | Not encryption |
| International Morse Code | Signal code | Not encryption |

## Technology Stack

- React 19
- TypeScript
- Vite 6
- Tailwind CSS v4
- shadcn/ui (Radix UI primitives)
- Lucide React
- Web Crypto API (`crypto.subtle`, `crypto.getRandomValues`)
- Vitest 5

## Installation & Local Development

Requires Node.js 22.12+ (or 24+ / 26+).

```bash
git clone https://github.com/Mask3dCoder/cipherquest.git
cd cipherquest
npm install
npm run dev
```

Available scripts:

```bash
npm run dev       # Start local Vite dev server
npm test          # Run Vitest suite (72 tests)
npm run lint      # Run ESLint
npm run build     # Type-check and build production bundle to dist/
npm run preview   # Preview dist/ locally
```

## Deployment

### Netlify

`netlify.toml` configures the build command (`npm run build`), publish directory (`dist`), SPA fallback redirect, immutable caching for `/assets/*`, `must-revalidate` caching for `/` and `/index.html`, and security headers (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).

### GitHub Pages

`.github/workflows/static.yml` runs on pushes to `main` using Node 22. It runs `npm ci`, `npm test`, `npx tsc --noEmit`, and `npm run build`, then deploys `./dist`. The app uses `base: './'` and `HashRouter` so routes work cleanly at both `/` (Netlify) and `/cipherquest/` (GitHub Pages). GitHub Pages does not apply `netlify.toml`, so custom HTTP response headers apply on Netlify only.

## Security and Privacy

- All encryption, decryption, and key generation execute locally in the browser through the Web Crypto API.
- Symmetric keys are never logged to the console or written to `localStorage`. Store keys you want to keep in a dedicated password manager outside the browser.
- Challenge progress, settings, and leaderboard standings persist strictly in `localStorage` (legacy `currentLevel-*` and `leaderboard` keys migrate automatically).
- CipherQuest is an educational platform. It does not offer accounts, end-to-end encrypted messaging, or synchronized global rankings.
- Note: The original single-file HTML version is kept in `cipher/` for historical reference and is excluded from the production bundle.
- Last verified build checks: 72/72 Vitest tests passed, 0 known `npm audit` vulnerabilities, 0 TypeScript errors, 0 ESLint errors, and 0 horizontal overflow across 24 desktop, tablet, and mobile route checks.

## License

Copyright (c) 2025-2026 CipherQuest. Provided for educational purposes.
