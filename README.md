# PackDieline – Free Packaging Dieline Generator

100% client-side box dieline generators with SVG, PDF, and DXF export. No backend, no sign-up.

## Box styles

| Style | Path | Best for |
|-------|------|----------|
| **Reverse Tuck End (RTE)** | `/` | Cosmetics, serums, pharma |
| **Straight Tuck End (STE)** | `/boxes/straight-tuck-end.html` | Tea, food, general retail |
| **Mailer** | `/boxes/mailer-box.html` | E-commerce shipping |
| **Pillow** | `/boxes/pillow-box.html` | Wedding favors, jewelry, gifts |
| **Auto-Lock Bottom** | `/boxes/auto-lock-bottom.html` | Bottles, jars, heavier products |
| **Gable** | `/boxes/gable-box.html` | Takeout, bakery, carry-handle |
| **Sleeve / Belly Band** | `/boxes/sleeve-belly-band.html` | Wrap-around bands |
| **Hexagon** | `/boxes/hexagon-box.html` | Premium gifts & candles |

## Features

- Live vector preview (cut / crease / bleed)
- mm / inch toggle, shareable preset URLs
- SVG, 1:1 PDF, DXF (layer presets: Standard / Illustrator / Cricut)
- Board thickness → suggested glue/tuck flaps
- 3D proportion preview (not crease-accurate)
- Recent presets (localStorage), Ctrl+Enter → SVG
- Templates library + guides + blog
- Print stylesheet for the 2D dieline

## Deploy

1. Replace `yourdomain.com` and `hello@yourdomain.com` in HTML, `sitemap.xml`, `robots.txt`.
2. Deploy the folder root to GitHub Pages, Cloudflare Pages, Netlify, or Vercel (static, no build).

```bash
npx serve .
```

## Structure

```
dieline-site/
├── index.html                 # RTE generator
├── about.html, contact.html, privacy.html, terms.html
├── robots.txt, sitemap.xml, README.md
├── css/styles.css
├── js/
│   ├── dieline.js             # RTE
│   ├── dieline-ste.js         # STE
│   ├── dieline-mailer.js      # Mailer
│   ├── dieline-pillow.js      # Pillow
│   ├── dieline-alb.js         # Auto-lock bottom
│   ├── dieline-gable.js       # Gable
│   ├── dieline-sleeve.js      # Sleeve / belly band
│   ├── dieline-hexagon.js     # Hexagon
│   ├── dxf-export.js          # DXF R12 exporter
│   ├── thickness.js           # Board thickness + DXF presets
│   ├── ux-helpers.js          # Recent presets, validation, PDF loading
│   └── preview-3d.js          # Three.js 3D preview
├── boxes/
│   ├── index.html
│   ├── straight-tuck-end.html
│   ├── mailer-box.html
│   ├── pillow-box.html
│   ├── auto-lock-bottom.html
│   ├── gable-box.html
│   ├── sleeve-belly-band.html
│   └── hexagon-box.html
├── templates/                 # Product + size SEO landings
├── guides/                    # Reference articles
│   ├── index.html
│   ├── dieline-line-types.html
│   ├── choosing-cardstock-gsm.html
│   ├── ste-vs-rte-vs-alb.html
│   ├── how-to-send-dieline-to-printer.html
│   └── … (10+ guides)
├── blog/                      # Long-form posts
│   ├── index.html
│   └── …
└── assets/                    # Icons, favicon
```

## License

Free for personal and commercial packaging projects. Do not resell the tool as a competing SaaS without permission. See `terms.html`.
