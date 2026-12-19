# PackDieline

Static dieline-generator site: 8 box styles, real 3D fold preview, SVG / PDF / DXF / PNG export.
Plain HTML/CSS/JS, no build step needed to host, no CDN (Three.js and jsPDF are vendored).

## Deploy (GitHub Pages / any static host)
1. Upload the contents of this folder to the repo root.
2. Set your real domain (replaces the `yourdomain.com` placeholder in canonicals, OG tags, sitemap, contact email):

       python3 tools/build_site.py https://your-real-domain.com

   (Python 3 only. Works in Termux. If `node` is installed it also re-renders the template SVGs.)
3. Add a `CNAME` file if you use a custom domain, then submit `sitemap.xml` in Search Console.

## Layout
- `js/dieline-core.js` – geometry engine (one panel/hinge model drives 2D export AND the 3D fold)
- `js/preview-3d.js` – Three.js fold renderer, `js/app.js` – page controller
- `tools/site_data.py` – all copy: styles, templates, guides, blog. Edit, then rebuild.
- `tools/build_site.py` – regenerates every page, sitemap, robots, manifest
- `assets/og/*.png` – social images per style (1200x630)

## Honest limits
- Dielines are geometrically consistent and fold in 3D, but are not factory-verified. Always cut a sample.
- Auto-lock is a snap-lock bottom, not a crash-lock. Pillow 3D is an approximation.
