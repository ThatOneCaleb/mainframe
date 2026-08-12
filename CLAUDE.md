# CLAUDE.md — Frontend Website Rules (React)

## Step 0: Pick Your Archetype (Do This First)
Before writing a single line of code, identify which archetype this site is and invoke the matching skill:

| Archetype | When to use | Skill |
|---|---|---|
| **Marketing / Landing** | Sections, CTAs, testimonials, pricing | `/frontend-design` |
| **Portfolio / Creative** | Showreel, case studies, bold visual identity | `/frontend-design` |
| **App / Dashboard** | Data tables, charts, functional UI | `/frontend-design` |
| **Scroll-storytelling / 3D** | Canvas sequences, parallax, animation-driven narrative | `/video-to-website` |
| **E-commerce** | Product grids, cart, checkout | `/frontend-design` |
| **Interactive / Motion-heavy** | Micro-interactions, spring physics, gesture UI | `/framer-motion` then `/frontend-design` |

**Always invoke `/frontend-design` first** unless the archetype is scroll-storytelling/3D — in that case invoke `/video-to-website` first instead.

## Always Do First
- **Invoke `/frontend-design`** before writing any frontend code, every session, no exceptions.
- If scroll-storytelling / 3D: invoke `/video-to-website` first, then `/frontend-design` for any static sections.
- Read `brand_assets/` before designing (see Brand Assets below).

## Stack
- **Vite + React + TypeScript** — `npm create vite@latest . -- --template react-ts`
- **Tailwind CSS v4** — `npm install tailwindcss @tailwindcss/vite`, add plugin to `vite.config.ts`
- **Framer Motion** for UI animations — `npm install framer-motion`
- **React Router** for multi-page sites — `npm install react-router-dom`
- **Three.js / R3F** only when archetype is scroll-storytelling or 3D — `npm install three @react-three/fiber @react-three/drei`
- **GSAP** only for scroll-storytelling / canvas sequences — `npm install gsap`

## Project Structure
```
src/
  components/     # Reusable UI pieces (Button, Card, Nav…)
  sections/       # Page-level sections (Hero, Features, Footer…)
  pages/          # Route-level components (Home, About…)
  assets/         # Images, SVGs, fonts
  styles/         # global.css, design tokens
  App.tsx
  main.tsx
```

## Dev Server
- Start: `npm run dev` — Vite serves at **http://localhost:5173**
- Never screenshot a `file:///` URL.
- If already running, do not start a second instance.

## Screenshot Workflow
`screenshot.mjs` lives in every project root and uses **Playwright** (Chromium). Browsers are pre-installed globally — no setup needed.

```bash
# Desktop full-page (1440×900) — default:
node screenshot.mjs http://localhost:5173

# With a label:
node screenshot.mjs http://localhost:5173 hero

# Mobile (390×844):
node screenshot.mjs http://localhost:5173 hero mobile

# Viewport-only (not full-page):
SHOT_VIEWPORT=1 node screenshot.mjs http://localhost:5173

# Scroll to a specific element before capture:
SHOT_TO="#pricing" node screenshot.mjs http://localhost:5173 pricing
```

Screenshots save to `./temporary screenshots/screenshot-N[-label][-mobile].png` (auto-incremented, never overwritten).

### After every screenshot
- Read the PNG with the Read tool — Claude can see and analyze the image directly.
- Take a screenshot after every significant change (layout shifts, color updates, new sections, spacing fixes).
- When comparing against a reference, be specific: "heading is 32px but reference shows ~24px"
- Check: spacing/padding, font size/weight/line-height, colors (exact hex), alignment, border-radius, shadows, image sizing
- Do at least 2 comparison rounds. Stop only when no visible differences remain or user says so.

## Reference Images
- If a reference image is provided: match layout, spacing, typography, and color exactly. Use placeholder content (images via `https://placehold.co/`, generic copy). Do not improve or add to the design.
- If no reference image: design from scratch with high craft (see Anti-Generic Guardrails below).
- Do at least 2 comparison rounds. Stop only when no visible differences remain or user says so.

## Output Defaults
- React components in `src/` — not a single `index.html` with inline styles.
- Tailwind CSS v4 via Vite plugin (not CDN).
- Placeholder images: `https://placehold.co/WIDTHxHEIGHT`
- Mobile-first responsive with Tailwind breakpoints (`sm:`, `md:`, `lg:`).
- Export from `src/App.tsx` as the root; route pages from `src/pages/`.

## Brand Assets
- Always check the `brand_assets/` folder before designing.
- If assets exist, use them — logos, color guides, style guides, images.
- If a logo is present, use it. If a color palette is defined, use those exact values — do not invent brand colors.

## Anti-Generic Guardrails
- **Colors:** Never use default Tailwind palette (indigo-500, blue-600, etc.). Derive everything from the brand palette.
- **Shadows:** Never flat `shadow-md`. Use layered, color-tinted shadows with low opacity.
- **Typography:** Never the same font for headings and body. Pair a display/serif with a clean sans. Apply tight tracking (`-0.03em`) on large headings, generous line-height (`1.7`) on body.
- **Gradients:** Layer multiple radial gradients. Add grain/texture via SVG noise filter for depth.
- **Animations:** Only animate `transform` and `opacity`. Never `transition-all`. Use spring-style easing (Framer Motion `type: "spring"`).
- **Interactive states:** Every clickable element needs hover, `focus-visible`, and active states. No exceptions.
- **Images:** Add a gradient overlay (`bg-gradient-to-t from-black/60`) and a color treatment layer with `mix-blend-multiply`.
- **Spacing:** Intentional, consistent spacing tokens — not random Tailwind steps.
- **Depth:** Surfaces must have a layering system (base → elevated → floating). Nothing sits at the same z-plane.

## Archetype-Specific Notes

### Scroll-storytelling / 3D (`/video-to-website`)
- Use GSAP ScrollTrigger for scroll-pinned sequences.
- Canvas frame rendering for video-style animations.
- R3F for interactive 3D scenes; keep Three.js in a `<Canvas>` component.
- Lazy-load heavy 3D assets; show a progress indicator.

### Marketing / Landing (`/frontend-design`)
- Above-the-fold hero must load in < 2s. No blocking scripts.
- Each section = one `src/sections/` component. Keep sections composable and independently scrollable.
- CTA buttons: primary (filled), secondary (outlined) — never more than two variants per page.

### App / Dashboard (`/frontend-design`)
- Use a sidebar layout pattern. Keep nav and content in separate layout components.
- Data tables: use `react-table` or plain `<table>` — avoid heavy chart libs unless charting is the primary UI.
- Loading states: skeleton loaders, not spinners.

## Changes Management
- Test all changes on localhost before committing.
- Only push to GitHub / deploy to Vercel when explicitly asked.
- Do not commit unless the user says to commit or push.

## Available Skills
- `/brand-discovery` — Conversational brand identity builder. Walks through 6 stages: business background, portfolio review, name/mission/positioning, visual identity, logo design (3 SVG concepts), and brand guidelines. All outputs saved to `brand_assets/`.
- `/animation-capture <url>` — Captures a reference site's scroll animations: scrolls through, screenshots, extracts the motion framework, writes `ANIMATION-REVIEW.md`, and applies it to the project. Trigger: "capture the animations on…" or "scroll through … and copy the animations".
- `/frontend-design` — Anti-generic UI design. Always invoke before writing any frontend code.
- `/video-to-website` — Scroll-storytelling and 3D. Invoke for canvas-driven or parallax-heavy sites.
- `/framer-motion` — Spring physics and gesture animation for React. Invoke for motion-heavy UIs.

## Copywriting & Content Voice (avoid AI-slop tells)
All copy written for a site must read like a human wrote it, not a language model. Enforce:
- **No em dashes.** Use periods, commas, colons, or parentheses instead. This is the single biggest AI tell.
- **No abundant emojis.** Default to zero emojis in body copy, headings, and buttons. One small functional icon is fine only if the brand calls for it.
- **No random buzzwords.** Ban filler like "seamless", "elevate", "unlock", "leverage", "supercharge", "cutting-edge", "revolutionary", "empower", "game-changer", "next-level", "robust", "synergy". Say the concrete thing instead.
- Write short, specific sentences. Name the actual benefit, not a vague promise.
- Match the brand's real voice. When unsure, plainer is better.

## Hard Rules
- Do not add sections, features, or content not requested
- Do not "improve" a reference design, match it
- Do not stop after one screenshot pass
- Do not use `transition-all`
- Do not use default Tailwind blue/indigo as primary color
- Do not write a single `index.html` with inline styles, use React components
- Do not use em dashes, abundant emojis, or buzzwords in any copy
