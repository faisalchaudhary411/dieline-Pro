// Renders a static SVG (and DXF-free metadata) for each template / style default using the same core as the browser.
// usage: node render_svgs.js <jobs.json>  -> prints JSON {key: {svg, w, h}}
const fs = require('fs'), path = require('path');
const C = require(path.join(__dirname, '..', 'js', 'dieline-core.js'));
const jobs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const out = {};
const r = v => Math.round(v * 100) / 100;
for (const j of jobs) {
  const f = j.unit === 'in' ? 25.4 : 1;
  const p = Object.assign({}, j.defaults, { L: j.L * f, W: j.W * f, H: j.H * f, thickness: 0.4 });
  const net = C.build(j.style, p);
  const bleed = 3, pad = 8;
  const vb = [-pad, -pad, net.totalW + pad * 2, net.totalH + pad * 2].map(r).join(' ');
  const crease = net.creases.map(c => `<line x1="${r(c[0])}" y1="${r(c[1])}" x2="${r(c[2])}" y2="${r(c[3])}" stroke="#2563eb" stroke-width="0.45" stroke-dasharray="2.5 1.8"/>`).join('');
  const d = C.pathsToD(net.cutPaths);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${r(net.totalW + pad * 2)}mm" height="${r(net.totalH + pad * 2)}mm"><g id="bleed-layer"><rect x="${-bleed}" y="${-bleed}" width="${r(net.totalW + bleed * 2)}" height="${r(net.totalH + bleed * 2)}" fill="none" stroke="#16a34a" stroke-width="0.4"/></g><g id="crease-layer">${crease}</g><g id="cut-layer"><path d="${d}" fill="none" stroke="#dc2626" stroke-width="0.55" stroke-linejoin="round"/></g></svg>`;
  out[j.key] = { svg, w: r(net.totalW), h: r(net.totalH), warnings: net.warnings };
}
process.stdout.write(JSON.stringify(out));
