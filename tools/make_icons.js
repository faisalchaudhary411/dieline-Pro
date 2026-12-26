// Writes assets/icon-<style>.svg for new structures from the real dieline geometry.
const fs = require('fs'), path = require('path');
const C = require(path.join(__dirname, '..', 'js', 'dieline-core.js'));
const jobs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
for (const j of jobs) {
  const net = C.build(j.style, Object.assign({}, j.defaults, { thickness: 0.4 }));
  const S = 56, pad = 4, k = Math.min(S / net.totalW, S / net.totalH);
  const ox = pad + (S - net.totalW * k) / 2, oy = pad + (S - net.totalH * k) / 2;
  const f = v => Math.round(v * 100) / 100;
  const d = net.cutPaths.map(p => 'M' + p.pts.map(q => f(ox + q[0] * k) + ' ' + f(oy + q[1] * k)).join('L') + (p.closed ? 'Z' : '')).join('');
  const cr = net.creases.map(c => `<line x1="${f(ox + c[0] * k)}" y1="${f(oy + c[1] * k)}" x2="${f(ox + c[2] * k)}" y2="${f(oy + c[3] * k)}"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="14" fill="${j.color}" fill-opacity=".12"/><path d="${d}" fill="${j.color}" fill-opacity=".18" stroke="${j.color}" stroke-width="1.6" stroke-linejoin="round"/><g stroke="${j.color}" stroke-width="1" stroke-dasharray="2 1.6" opacity=".8">${cr}</g></svg>`;
  fs.writeFileSync(path.join(__dirname, '..', 'assets', 'icon-' + j.style + '.svg'), svg);
}
