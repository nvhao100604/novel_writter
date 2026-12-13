---
name: aged-paper-ui
description: >-
  Main UI design system for Novel Platform (apps/web): warm vintage library
  and archival paper aesthetic using the cohesive 4-color palette (#B6E0B6
  Celadon canvas, #F2E8D2 Vanilla Cream borderless paper cards & light header
  text, #2A0800 Rich Mahogany navbar & primary ink, and #775144 Mauve Bark
  active nav pills, Read/CTA buttons, avatar & muted paper metadata), paired
  with Lora (serif), Plus Jakarta Sans, and literary lucide-react icons
  (BookOpen, BookMarked, Feather). Activate whenever building or redesigning
  any page or component in apps/web (Discover, Reader, Studio, Editor,
  Library, Auth).
---

# Novel Platform — Vintage Library & Archival Paper UI System

Use this 4-color design system consistently across all pages and components in `apps/web`.

## 1. Strict 4-Color Palette

Always use the semantic CSS variables / Tailwind v4 tokens in `apps/web/src/app/globals.css`:

| Role | Token | Hex | Usage |
| --- | --- | --- | --- |
| **Celadon Canvas** | `--bg-canvas` (`bg-celadon`) | `#B6E0B6` | Main page background so `#F2E8D2` paper cards lift cleanly with clear visual separation. |
| **Vanilla Cream Paper** | `--bg-surface` (`bg-cream`) | `#F2E8D2` | Borderless novel cards, miniature book page previews (`#EADEC4` recessed), auth/studio cards, and crisp light text/icons on dark `#2A0800` / `#775144` surfaces. |
| **Rich Mahogany Anchor & Ink** | `--bg-brand` / `--text-ink` (`bg-mahogany`, `text-mahogany`) | `#2A0800` | Solid top navigation bar background (`bg-[#2A0800]`), primary ink for headings, novel titles, and book preview / reader body text. Subtitles on `#B6E0B6` use `text-[#2A0800]/75`. |
| **Mauve Bark Warm Accent & Muted Ink** | `--accent-warm` / `--text-muted` (`bg-mauve`, `text-mauve`) | `#775144` | Solid `Read →` card buttons (`bg-[#775144] hover:bg-[#5e3f35] text-[#F2E8D2]`), active nav link pill (`bg-[#775144] text-[#F2E8D2]`), user initial avatar, and muted metadata inside `#F2E8D2` paper cards. |

## 2. Literary Icons (`lucide-react`)

Use literary book and writing icons — **never** use generic `Pencil` or `Edit` icons:
- **Brand Logo ("Novel Platform"):** Custom transparent parchment scroll graphic `/images/novel-platform-logo.png` rendered via `next/image` (`priority`, `h-11 w-auto object-contain`, `hover:opacity-90`). Use `BookOpen` elsewhere for reading/catalog motifs.
- **Studio Nav / Writing Actions:** `Feather` quill icon (`w-4 h-4`).
- **Library Nav / Bookshelf:** `BookMarked` (or `Library`).

## 3. Minimal Borders & Zero Blinking/Status Dots

- **No pulsing/blinking dots and no colored status indicator dots** inside status pills (`ONGOING`, `COMPLETED`, `DRAFT`) or route pills — keep all pills clean text-only.
- **Minimize borders everywhere:** Rely on soft surface contrast and elevation instead of boxed borders:
  - **Novel / Panel Cards (`.aged-paper-card`):** `border-0`, `#F2E8D2`, `shadow-[inset_0_0_32px_rgba(42,8,0,0.08),0_10px_24px_rgba(42,8,0,0.12)]`, inline SVG `fractalNoise` grain (`opacity-[0.04]`).
  - **Status Badges:** Borderless warm tint (`bg-[#2A0800]/8 text-[#775144] text-[11px] font-semibold tracking-wider uppercase px-3 py-1 rounded-full`).
  - **Header Logout Button:** Soft surface fill (`bg-[#F2E8D2]/10 hover:bg-[#775144] text-[#F2E8D2] border-0 px-3.5 py-1.5 rounded-md text-xs`).
  - **Dividers:** Keep at most a single ultra-faint hairline (`border-t border-[#2A0800]/10`) above card footers.

## 4. Typography (`Lora` + `Plus Jakarta Sans`)

Loaded via `next/font/google` in `apps/web/src/app/layout.tsx` (`latin` + `vietnamese`):
- **Literary Serif (`font-serif` — `Lora`)**: Headings, novel titles, chapter titles, miniature book page previews, and long-form prose.
- **Clean Sans-serif (`font-sans` — `Plus Jakarta Sans`)**: Navbar items, buttons, subtitles, form controls, and uppercase status badges (`tracking-wider`).
