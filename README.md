# CipherQuest

Live site: [https://mask3dcoder-cipherquest.netlify.app/](https://mask3dcoder-cipherquest.netlify.app/)

CipherQuest is a client-side cryptography learning app built around a night-time cipher desk layout. You can work through 50 cipher and encoding puzzles, encrypt and decrypt messages in the browser using the Web Crypto API (`AES-256-GCM`), compare classical ciphers with encodings, and track your progress locally without an account or backend.

## Screenshots

| Overview | Challenges |
| --- | --- |
| ![CipherQuest Overview](docs/screenshots/overview.png) | ![CipherQuest Challenges](docs/screenshots/challenges.png) |

| Encryption Lab | Cipher Explorer |
| --- | --- |
| ![CipherQuest Encryption Lab](docs/screenshots/encryption-lab.png) | ![CipherQuest Cipher Explorer](docs/screenshots/cipher-explorer.png) |

## What's inside

- **Overview**: First-time visitors get a playable Caesar paper-tape example and a direct button to Level 1. Once you save progress, the page switches to a continue link, per-tier completion bars, recent solves, and an optional local name prompt.
- **Challenges**: 50 puzzles across four tiers: Beginner (5), Intermediate (10), Advanced (15), and Expert (20). One-to-one letter ciphers (Caesar, Atbash, ROT13, Vigenère) merge answer cells straight into the perforated paper tape, with an optional Caesar shift strip. Morse, binary, hex, transposition, and chained puzzles use a single text field. Hints reveal in two steps (method, then a worked first letter) for a single 20% penalty, stay visible after reload, and carry over when you hand a puzzle to the Decryption Lab.
- **Encryption Lab**: Four-step flow (choose method, key, message, encrypt) supporting `AES-256-GCM` with generated 256-bit keys and fresh 96-bit random IVs per message, alongside classical ciphers and reversible encodings. Field errors appear next to the input that caused them, and stale output is marked whenever inputs change.
- **Decryption Lab**: Decrypts `CQ1.<iv>.<ciphertext>` payloads fail-closed (wrong keys and tampered bytes produce no plaintext) and includes a 25-shift Caesar brute-force table. Opening a challenge in the lab keeps a persistent session note and charges the one-time 20% hint penalty if you run Decrypt or Brute-force on that challenge's ciphertext.
- **Cipher Explorer**: Reference view that leads each method with a live example, then explains how it works, its security limits, and the formula. Includes text labels for security posture and a mobile selector.
- **Progress**: Local summary (also reachable via `#/leaderboard`) showing solved counts per tier, accuracy, and achievement progress with distinct locked and unlocked states. No fabricated users or global sync.
- **Learning Centre**: Guides covering cryptography basics, interactive Caesar and Vigenère demos, an International Morse Code chart, `AES-256-GCM`, and a glossary. Lessons include "Try it" links into matching challenges and previous/next lesson navigation.
- **Settings**: Grouped into Profile (optional local name), Display (reduced motion, grouped hex/binary output, byte/character metadata), and Your data (JSON backup export/import capped at 512 KB, plus a separate confirmed reset with one-click backup export first).
- **Keyboard and accessibility**: Press `Ctrl+K` (`Cmd+K` on macOS) for quick jump. Includes skip-to-content navigation, roving arrow-key tabs, screen-reader announcements, and reduced-motion support tied to both the OS setting and the in-app toggle. Changing levels moves focus to the new answer input on desktop and to the level heading on touch devices.

## Supported algorithms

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

## Technology stack

- React 19
- TypeScript
- Vite 6
- Tailwind CSS v4
- shadcn/ui (Radix UI primitives)
- Lucide React
- Web Crypto API (`crypto.subtle`, `crypto.getRandomValues`)
- Vitest 5

## Local development

Requires Node.js 22.12+ (or 24+ / 26+).

```bash
git clone https://github.com/Mask3dCoder/cipherquest.git
cd cipherquest
npm install
npm run dev
```

Scripts:

```bash
npm run dev       # Start local Vite dev server
npm test          # Run Vitest suite (152 tests across 8 files)
npm run lint      # Run ESLint
npm run build     # Type-check and build production bundle to dist/
npm run preview   # Preview dist/ locally
```

## Deployment

### Netlify

`netlify.toml` sets the build command (`npm run build`), publish directory (`dist`), SPA fallback redirect, immutable caching for `/assets/*`, `must-revalidate` caching for `/` and `/index.html`, and security headers (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).

### GitHub Pages

`.github/workflows/static.yml` runs on pushes to `main` using Node 22. It runs `npm ci`, `npm test`, `npx tsc --noEmit`, and `npm run build`, then deploys `./dist`. The app uses `base: './'` and `HashRouter` so routes work at both `/` (Netlify) and `/cipherquest/` (GitHub Pages). Custom HTTP headers in `netlify.toml` apply on Netlify only.

## Security and privacy

- Encryption, decryption, and key generation run locally in your browser through the Web Crypto API.
- Symmetric keys are not logged to the console or saved to `localStorage`. Keep any key you want to reuse outside the browser.
- Progress, revealed hints, and settings stay in `localStorage` under schema `v3`. Existing `v1`/`v2` backups and legacy `currentLevel-*` keys migrate automatically.
- CipherQuest is an educational tool. It does not offer accounts, end-to-end encrypted messaging, or shared leaderboards.
- The original single-file HTML version remains in `cipher/` for reference and is excluded from the production bundle.

## License

Copyright (c) 2025-2026 CipherQuest. Provided for educational purposes.
