# CipherQuest Design System

## Direction
CipherQuest combines quiet, high-contrast software craft (Linear, Raycast, Vercel) with the precision of an underground cryptography workstation inspired by *Mr. Robot* — without neon glow, blueprint grids, decimal numbering spam, or repetitive card walls.

## Surface Ladder & Color Tokens
| Role | Token | Value | Usage |
|---|---|---|---|
| Recessed specimen | `--surface-recessed` | `#060709` | Intercepted ciphertext and output panes |
| Canvas | `--background` | `#090A0C` | Primary page canvas |
| Sidebar / secondary | `--sidebar` / `--secondary` | `#0D0F12` | Quiet navigation rail and subtle strips |
| Surface | `--card` / `--popover` | `#111317` / `#14171C` | Instrument frames, dialogs, menus |
| Hover / muted | `--muted` / `--accent` | `#191C22` | Interactive hover and subtle fills |
| Hairline border | `--border` | `rgba(255,255,255,0.08)` | 1px structural dividers |
| Primary action | `--primary` | `#F3F4F6` (ink `#090A0C`) | High-contrast neutral primary buttons |
| Semantic verified | `--signal-green` | `#34D399` | Solved state, authenticated AES-GCM, active rail line |
| Info / secondary | `--signal-cyan` | `#60A5FA` | Intermediate tier, encoding indicator |
| Caution / hint | `--signal-amber` | `#EAB308` | Hints, classical cipher warnings, advanced tier |
| Alert / error | `--destructive` | `#EF4444` | Validation and authentication failures, expert tier |

## Typography
- **UI & Editorial (`Inter`)**: OpenType `cv02, cv03, cv04, cv11`, tight display tracking (`-0.03em`), sentence-case labels, readable `64–68ch` prose measure in the Learning Centre.
- **Technical (`JetBrains Mono`)**: Reserved strictly for real technical content — ciphertexts, keys, nonces, formulas, Morse/hex/binary/base64 payloads, and `tabular-nums` counters.

## Composition Principles
- **Vary layouts by job**:
  - Overview: understated asymmetric 2-column directory + real telemetry rail.
  - Challenges: split investigation workspace (intercept list + recessed ciphertext specimen).
  - Encryption & Decryption Labs: unified split-pane cryptographic instrument (control bar + key bar + 50/50 transformation panes).
  - Cipher Explorer: frameless master-detail technical reference manual.
  - Leaderboard: crisp hairline table and compact achievement rows.
  - Learning Centre: open `68ch` editorial technical publication.
  - Settings: single-column hairline-divided preferences.
- **Avoid**: blueprint grid backgrounds, neon glow shadows, pulsing fake status dots, uppercase monospace spam, and wrapping every element in a rounded card.
