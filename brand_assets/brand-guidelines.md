  # Mainframe — Brand Guidelines

  ## Brand Name
  **Mainframe**

  ## Tagline
  Websites engineered with intent.

  ---

  ## Mission
  Mainframe designs and develops high-performance websites for small businesses ready to compete at a higher level.

  ## Vision
  To set the standard for what small business web design looks and feels like.

  ## Target Audience
  Small business owners who understand that their website is their first impression — and want it to reflect the quality of what they actually deliver.

  ## Positioning Statement
  Mainframe is a web design studio that builds modern, conversion-focused websites for small businesses. Every layout, interaction, and detail is deliberate — designed to establish credibility, drive results, and outperform the competition.

  ## Differentiators
  1. **Intentional design** — nothing is default, nothing is templated. Every element serves a purpose.
  2. **Modern, technical execution** — clean code, purposeful animation, responsive down to the pixel.
  3. **Results-oriented** — sites built to convert visitors into customers, not just look good in a portfolio.

---

## Color Palette

| Role | Name | Hex | Usage |
|------|------|-----|-------|
| Primary | Electric Blue | `#0A84FF` | CTAs, links, accent text, primary buttons, brand highlight |
| Secondary | Chrome | `#8D9BB5` | Muted buttons, secondary text, subtle UI elements |
| Accent | Neon Mint | `#00F076` | Success states, standout CTAs, attention-grabbing elements |
| Dark | Void | `#0C0C0F` | Dark section backgrounds, text on light backgrounds |
| Light | Frost | `#F4F5F7` | Light section backgrounds, card surfaces |
| Mid | Graphite | `#2A2D35` | Borders, dividers, subtle surfaces, dark mode cards |

### CSS Variables
```css
:root {
  --color-primary: #0A84FF;
  --color-secondary: #8D9BB5;
  --color-accent: #00F076;
  --color-dark: #0C0C0F;
  --color-light: #F4F5F7;
  --color-mid: #2A2D35;
}
```

### Glossy Treatment
Colors should be applied with gradient highlights to achieve a metallic/glossy feel (like a football helmet in sunlight). Use subtle light-to-dark gradients on buttons and surfaces:
```css
background: linear-gradient(180deg, #3D9EFF 0%, #0A84FF 40%, #0070E0 100%);
box-shadow: 0 1px 0 rgba(255,255,255,0.15) inset, 0 4px 12px rgba(10,132,255,0.3);
```

---

## Typography

### Display Font: Sora
- **Weights:** 400 (Regular), 600 (SemiBold), 700 (Bold), 800 (ExtraBold)
- **Usage:** Headings, hero text, brand name, section titles
- **Style:** Tight letter-spacing (-0.03em) on large headings, line-height 1.05
- **Google Fonts:** `https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap`

### Body Font: DM Sans
- **Weights:** 400 (Regular), 500 (Medium), 600 (SemiBold)
- **Usage:** Body text, paragraphs, UI elements, buttons, navigation
- **Style:** Line-height 1.7 for body text, regular letter-spacing
- **Google Fonts:** `https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&display=swap`

### CSS Variables
```css
:root {
  --font-display: 'Sora', sans-serif;
  --font-body: 'DM Sans', sans-serif;
}
```

### Size Scale
| Element | Size | Weight | Font |
|---------|------|--------|------|
| Hero heading | 3.5rem+ | 800 | Sora |
| Section heading | 2rem | 700 | Sora |
| Subheading | 1.25rem | 600 | Sora |
| Body text | 1rem | 400 | DM Sans |
| Small/label | 0.75rem | 500 | DM Sans |
| Button | 0.95rem | 600 | DM Sans |

---

## Logo

**Status:** Concept direction defined, final design to be completed in a dedicated design tool (Figma, Illustrator, or via a designer).

### Direction Notes
- The mark should reference web design / digital / grid structure
- Explored concepts: cursor on grid intersection, browser viewport frame, bold hash/grid with glowing node
- Must work at small sizes (favicon, 32px)
- Uses brand colors: Electric Blue primary, Neon Mint accent
- Wordmark uses Sora ExtraBold with "STUDIO" in lighter weight below
- Should have: full lockup (icon + wordmark), icon-only mark, monochrome version

### When Complete, Save As:
- `brand_assets/logo.svg` — full-color version
- `brand_assets/logo-mono.svg` — monochrome version

---

## Brand Personality

**Sharp. Modern. Precise.**

Mainframe communicates with quiet confidence. Not loud, not flashy — just undeniably competent. The brand feels like a precision tool: every element is there for a reason.

## Tone of Voice
- **Professional but not corporate** — we speak directly, clearly, without jargon or fluff
- **Confident but not arrogant** — we know what we do well and let the work speak
- **Technical but accessible** — we explain the value of good design in terms anyone understands

### Example Sentences
1. "Your website is your first impression. We make sure it's the right one."
2. "Every layout decision, every animation, every pixel — intentional."
3. "We build websites that make small businesses look like they've been in the game for decades."

---

## Theme
- **Mixed:** Dark hero/feature sections, light content sections
- Dark sections use Void (#0C0C0F) background with Frost-tinted text (#EAEDF2)
- Light sections use Frost (#F4F5F7) background with Void text (#0C0C0F)
- Primary blue (#0A84FF) used consistently for interactive elements across both themes
