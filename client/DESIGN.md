---
version: alpha
name: ShopSphere
description: X-sourced Light Flagship (@disarto_max style) using Geist typography, #F5F5F7 architectural grid canvas, #FFFFFF cards, and #0E0E0F obsidian accents.
colors:
  primary: "#0e0e0f"
  primary-hover: "#2c2c2c"
  accent-soft: "#eae9e6"
  accent-emerald: "#047857"
  background: "#f5f5f7"
  background-soft: "#eae9e6"
  surface: "#ffffff"
  surface-alt: "#eae9e6"
  surface-muted: "#e4e4e7"
  surface-dark: "#0e0e0f"
  border: "#e5e5e7"
  border-strong: "#c3c3c4"
  ink: "#0e0e0f"
  ink-soft: "#2c2c2c"
  text-muted: "#52525b"
  ink-dark-surface: "#292524"
  stone-muted: "#a8a29e"
  stone-dim: "#b8b4b0"
  white: "#ffffff"
  success: "#15803d"
  success-strong: "#166534"
  success-bright: "#4ade80"
  success-bg: "#dcfce7"
  success-tint: "#bbf7d0"
  success-soft: "#86efac"
  danger: "#b91c1c"
  danger-hover: "#991b1b"
  danger-bright: "#f87171"
  danger-bg: "#fee2e2"
  danger-tint: "#fecaca"
  info: "#1d4ed8"
  info-bright: "#60a5fa"
  info-strong: "#1e40af"
  info-deep: "#1e3a8a"
  info-bg: "#dbeafe"
  info-tint: "#bfdbfe"
  warning: "#92400e"
  warning-tint: "#fde68a"
  violet-ink: "#5b21b6"
  violet-bg: "#ede9fe"
  violet-tint: "#ddd6fe"
typography:
  h1:
    fontFamily: Geist
    fontSize: 3.75rem
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: -0.025em
  h2:
    fontFamily: Geist
    fontSize: 2.25rem
    fontWeight: 600
    lineHeight: 1.11
    letterSpacing: -0.02em
  h3:
    fontFamily: Manrope
    fontSize: 1.25rem
    fontWeight: 600
    lineHeight: 1.4
  body-md:
    fontFamily: Manrope
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: Manrope
    fontSize: 0.875rem
    fontWeight: 500
    lineHeight: 1.43
rounded:
  xs: 4px
  sm: 6px
  md: 10px
  lg: 14px
  xl: 22px
  full: 999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 48px
---

## Overview

**Surface Mode:** Persuade + Experience. Warm gallery storefront with crisp hierarchy, balanced 4-column product grids, URL-synchronized catalog filtering, and explicit demo checkout framing.

## Colors

Warm-stone canvas (`#fafaf9`) and pure gallery cards (`#ffffff`) paired with charcoal ink (`#1c1917`), restrained amber-ochre accent (`#a16207`, >= 4.9:1 contrast with white ink), and semantic status colors.

## Typography

Single typeface **Manrope** across Tailwind type scale steps (`14px`, `16px`, `20px`, `36px`, `60px`) with `tabular-nums`, `text-wrap: balance` on headings, and `text-wrap: pretty` on body copy. Light-theme `#000000 -> #666666` text gradient on hero `<h1>`.

## Components & States

- Single primary CTA (`Shop the collection`) in the hero paired with a clean text link (`New arrivals`).
- Explicit GPU/color transitions (zero `transition: all`), dot-prefixed toasts (no thick `border-left` side-tabs), and full WCAG AA contrast.
