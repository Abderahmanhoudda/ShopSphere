# Design System Master File

> **LOGIC:** When building a specific page, first check `design-system/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** ShopSphere
**Generated:** 2026-11-27 16:42:16
**Category:** E-commerce Luxury

> **Alignment note (2026-11-27):** This master file now documents the identity
> that is actually shipped: a warm-stone editorial storefront with a single gold
> accent, Cormorant Garamond headings, Montserrat body text, and flat, quietly
> elevated surfaces. The initial research suggested Playfair Display + Inter and
> "Liquid Glass"; those were never implemented. This is a documentation
> correction only — no brand or visual redesign was performed.

---

## Global Rules

### Color Palette

| Role | Hex | CSS Variable (shipped) |
|------|-----|------------------------|
| Background | `#fafaf9` | `--bg` |
| Surface | `#ffffff` | `--surface` |
| Surface alt | `#f5f5f4` | `--surface-2` |
| Ink | `#1c1917` | `--ink` |
| Ink soft | `#44403c` | `--ink-soft` |
| Muted text | `#78716c` | `--muted` |
| Border | `#e7e5e4` | `--border` |
| Border strong | `#d6d3d1` | `--border-strong` |
| Accent / CTA | `#a16207` | `--accent` |
| Accent hover | `#854e09` | `--accent-hover` |
| Accent soft | `#fef3c7` | `--accent-soft` |
| On accent | `#ffffff` | `--accent-ink` |
| Success | `#15803d` | `--success` |
| Danger | `#b91c1c` | `--danger` |
| Focus ring | — | `--focus-ring` |

**Color Notes:** Warm-stone canvas, near-black ink, one gold accent
(white on `#A16207` ≈ 4.9:1). Source of truth: `client/src/styles/tokens.css`.

### Typography

- **Heading Font:** Cormorant Garamond (shipped)
- **Body Font:** Montserrat (shipped)
- **Mood:** elegant, luxury, sophisticated, timeless, premium, editorial
- **Google Fonts:** [Cormorant Garamond + Montserrat](https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Montserrat:wght@300;400;500;600;700&display=swap)

**CSS Import:**
```css
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Montserrat:wght@300;400;500;600;700&display=swap');
```

### Spacing Variables

| Token | Value | Usage |
|-------|-------|-------|
| `--sp-1` | `4px` | Tight gaps |
| `--sp-2` | `8px` | Icon gaps, inline spacing |
| `--sp-3` | `12px` | Small padding |
| `--sp-4` | `16px` | Standard padding |
| `--sp-5` | `24px` | Section padding |
| `--sp-6` | `32px` | Large gaps |
| `--sp-7` | `48px` | Section margins |
| `--sp-8` | `64px` | Hero padding |

### Shadow Depths

| Level | Value | Usage |
|-------|-------|-------|
| `--shadow-xs` | `0 1px 2px rgba(28,25,23,0.05)` | Buttons, subtle lift |
| `--shadow-sm` | `0 2px 8px rgba(28,25,23,0.07)` | Card hover |
| `--shadow` | `0 10px 28px rgba(28,25,23,0.1)` | Elevated surfaces |
| `--shadow-lg` | `0 24px 56px rgba(28,25,23,0.16)` | Dialogs, hero imagery |

Radii: `--radius-sm: 6px`, `--radius: 10px`, `--radius-lg: 14px`,
`--radius-xl: 22px`. Motion: `--speed: 160ms`, `--ease: cubic-bezier(0.2, 0.7, 0.3, 1)`.

---

## Component Specs

### Buttons (shipped class names)

```css
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 20px;
  border-radius: var(--radius);
  border: 1px solid transparent;
  font-size: 0.9rem;
  transition: all var(--speed) var(--ease);
  cursor: pointer;
}
.btn--primary { background: var(--accent); color: var(--accent-ink); }
.btn--primary:hover:not(:disabled) { background: var(--accent-hover); }
.btn--secondary { background: var(--surface); color: var(--ink); border-color: var(--border-strong); }
.btn--ghost { background: transparent; color: var(--ink-soft); }
```

### Cards

```css
.panel, .product-card, .summary-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
  transition: box-shadow var(--speed) var(--ease), transform var(--speed) var(--ease);
}
.product-card:hover { box-shadow: var(--shadow-sm); transform: translateY(-2px); }
```

### Inputs

```css
.input {
  padding: 12px 16px;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius);
  font-size: 16px;
  transition: border-color var(--speed) var(--ease);
}
.input:focus { border-color: var(--accent); outline: none; box-shadow: var(--focus-ring); }
```

### Dialogs

```css
.dialog-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(28, 25, 23, 0.5);
  backdrop-filter: blur(2px);
}
.dialog {
  background: var(--surface);
  border-radius: var(--radius-lg);
  padding: var(--sp-5);
  box-shadow: var(--shadow-lg);
  width: min(440px, 100%);
}
```

---

## Style Guidelines

**Style:** Warm-stone editorial minimalism (shipped)

**Keywords:** quiet luxury, cream canvas, near-black ink, single gold accent, generous whitespace, restrained elevation

**Best For:** premium lifestyle commerce, editorial storefronts, product-first catalogs

**Key Effects:** Flattened card surfaces, 1px warm borders, subtle shadow lift on hover, 160ms transitions, reduced-motion fallback

### Page Pattern

**Pattern Name:** Feature-Rich Showcase

- **Conversion Strategy:** Clear feature hierarchy. One key message per card. Strong CTA repetition.
- **CTA Placement:** Hero (sticky) + After features + Bottom
- **Section Order:** Hero (value prop) > Feature grid/cards (4-6) > Use cases or benefits > Social proof or logos > CTA

---

## Anti-Patterns (Do NOT Use)

- ❌ Vibrant & Block-based
- ❌ Playful colors

### Additional Forbidden Patterns

- ❌ **Emojis as icons** — Use SVG icons (Heroicons, Lucide, Simple Icons)
- ❌ **Missing cursor:pointer** — All clickable elements must have cursor:pointer
- ❌ **Layout-shifting hovers** — Avoid scale transforms that shift layout
- ❌ **Low contrast text** — Maintain 4.5:1 minimum contrast ratio
- ❌ **Instant state changes** — Always use transitions (150-300ms)
- ❌ **Invisible focus states** — Focus states must be visible for a11y

---

## Pre-Delivery Checklist

Before delivering any UI code, verify:

- [ ] No emojis used as icons (use SVG instead)
- [ ] All icons from consistent icon set (Heroicons/Lucide)
- [ ] `cursor-pointer` on all clickable elements
- [ ] Hover states with smooth transitions (150-300ms)
- [ ] Light mode: text contrast 4.5:1 minimum
- [ ] Focus states visible for keyboard navigation
- [ ] `prefers-reduced-motion` respected
- [ ] Responsive: 375px, 768px, 1024px, 1440px
- [ ] No content hidden behind fixed navbars
- [ ] No horizontal scroll on mobile
