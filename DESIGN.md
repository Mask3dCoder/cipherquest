# CipherQuest Design System

## Direction: Night-Time Cipher Desk
CipherQuest feels like sitting at a quiet codebreaker's desk at night. Deep ink-blue surroundings keep focus low-glare and calm, while each intercepted message sits on a pale, square-ended perforated paper tape. The tape is the one bold visual element on the screen — no neon, matrix rain, fake terminals, glowing grids, or hooded-hacker clichés.

## Color Tokens
| Token | Value | Role |
|---|---|---|
| `canvas` | `#0E1420` | Primary page background |
| `surface` | `#161E2E` | Panels, sidebar, menus, form controls |
| `raised` | `#202A3D` | Hover and active selected states |
| `text` | `#EEF1F6` | Primary text and high-contrast primary button fill |
| `muted` | `#A7B0C0` | Secondary text and supporting labels |
| `tape` | `#E9E4D4` | Ciphertext paper tape specimen only |
| `tape-ink` | `#141A26` | Text and icons rendered on the paper tape |
| `solved` | `#5FD3A0` | Success, solved, and verified states |
| `hint` | `#E8B44C` | Hints, costs, and cautions |
| `error` | `#F2777A` | Validation and authentication errors |
| `border` | `#2C3850` | Subtle non-interactive structural hairlines |
| `input` | `#677896` | Interactive control outlines (`>= 3:1`) |
| `ring` | `#8AB4F8` | Keyboard focus rings (`>= 3:1`) and secondary info accents |

Color is never the sole indicator: every semantic state pairs color with a clear word or icon.

## WCAG 2.1 Contrast Verification
| Foreground | Background | Ratio | Threshold |
|---|---|---|---|
| `#EEF1F6` (`text`) | `#0E1420` (`canvas`) | `16.28:1` | `>= 4.5:1` |
| `#EEF1F6` (`text`) | `#161E2E` (`surface`) | `14.73:1` | `>= 4.5:1` |
| `#EEF1F6` (`text`) | `#202A3D` (`raised`) | `12.70:1` | `>= 4.5:1` |
| `#A7B0C0` (`muted`) | `#0E1420` (`canvas`) | `8.44:1` | `>= 4.5:1` |
| `#A7B0C0` (`muted`) | `#161E2E` (`surface`) | `7.63:1` | `>= 4.5:1` |
| `#A7B0C0` (`muted`) | `#202A3D` (`raised`) | `6.59:1` | `>= 4.5:1` |
| `#141A26` (`tape-ink`) | `#E9E4D4` (`tape`) | `13.70:1` | `>= 4.5:1` |
| `#5FD3A0` (`solved`) | `#0E1420` (`canvas`) | `9.93:1` | `>= 4.5:1` |
| `#5FD3A0` (`solved`) | `#161E2E` (`surface`) | `8.98:1` | `>= 4.5:1` |
| `#5FD3A0` (`solved`) | `#202A3D` (`raised`) | `7.75:1` | `>= 4.5:1` |
| `#E8B44C` (`hint`) | `#0E1420` (`canvas`) | `9.71:1` | `>= 4.5:1` |
| `#E8B44C` (`hint`) | `#161E2E` (`surface`) | `8.79:1` | `>= 4.5:1` |
| `#E8B44C` (`hint`) | `#202A3D` (`raised`) | `7.58:1` | `>= 4.5:1` |
| `#F2777A` (`error`) | `#0E1420` (`canvas`) | `6.75:1` | `>= 4.5:1` |
| `#F2777A` (`error`) | `#161E2E` (`surface`) | `6.11:1` | `>= 4.5:1` |
| `#F2777A` (`error`) | `#202A3D` (`raised`) | `5.27:1` | `>= 4.5:1` |
| `#0E1420` (`canvas`) | `#EEF1F6` (`primary`) | `16.28:1` | `>= 4.5:1` |
| `#0E1420` (`canvas`) | `#F2777A` (`destructive`) | `6.75:1` | `>= 4.5:1` |
| `#677896` (`input`) | `#0E1420` (`canvas`) | `4.13:1` | `>= 3:1` |
| `#677896` (`input`) | `#161E2E` (`surface`) | `3.74:1` | `>= 3:1` |
| `#677896` (`input`) | `#202A3D` (`raised`) | `3.22:1` | `>= 3:1` |
| `#8AB4F8` (`ring`) | `#0E1420` (`canvas`) | `8.74:1` | `>= 3:1` |
| `#8AB4F8` (`ring`) | `#161E2E` (`surface`) | `7.91:1` | `>= 3:1` |
| `#8AB4F8` (`ring`) | `#202A3D` (`raised`) | `6.83:1` | `>= 3:1` |
| `#141A26` (`tape-ink`, tape focus ring) | `#E9E4D4` (`tape`) | `13.70:1` | `>= 3:1` |
| `#4A5264` (tape control outline) | `#E9E4D4` (`tape`) | `6.16:1` | `>= 3:1` |

## Typography
- **Interface & reading (`IBM Plex Sans`)**: loaded from Google Fonts (`400, 500, 600, 700`). Allowed under Netlify CSP (`style-src` + `font-src`).
- **Ciphertext, keys, and formulas only (`IBM Plex Mono`)**: loaded from Google Fonts (`400, 500, 600`). Do not use monospace for dates, plain counters, headings, or navigation chrome. Use `tabular-nums` on `IBM Plex Sans` for numeric alignment.
- **Scale**:
  - `14px` minimum for secondary text, labels, metadata, and controls (no `10px` or `11px` text).
  - `16px` body text, reading lines capped under `70ch` (`max-w-[66ch]`).
  - `20px` section headings.
  - `32px` page titles.
  - Ciphertext on paper tape: `28–38px` on desktop, `>= 22px` on phones.

## Shape & Spacing
- Spacing scale steps: `4, 8, 12, 16, 24, 32, 48px`.
- Interactive controls use a consistent `6px` border radius.
- Paper tape (`.cipher-tape`) is square-ended (`0px` radius) with subtle pure-CSS radial-gradient perforations along its top and bottom edges.
- Visual hierarchy order: separate with **space first**, **hairlines second**, **boxes last**.

## Component States
Every interactive button, input, tab, and list item defines:
- **Default**: `#161E2E` surface with `#677896` control outline (or `#EEF1F6` fill for the single primary button per view).
- **Hover**: step up to `#202A3D` (`raised`) or slightly softened primary fill.
- **Focus**: `2px` `#8AB4F8` outline ring with `2px` `#0E1420` offset.
- **Pressed**: subtle `translate-y-px` / darker tint.
- **Disabled**: lowered opacity (`0.45–0.50`), `cursor: not-allowed`, with a plain explanation nearby whenever context is non-obvious.
- **Loading**: `aria-busy="true"`, wait cursor, working label (`Verifying...`, `Processing...`).
- **Success**: `#5FD3A0` border/text paired with a check icon and explicit word (`Solved`, `Verified`, `Decoded`).
- **Error**: `#F2777A` border/text (`aria-invalid="true"`) paired with an alert icon and actionable error message.
