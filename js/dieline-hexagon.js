/**
 * Hexagon Box Dieline Generator
 * Regular hexagonal carton — premium gifts, candles, specialty packaging
 * 100% client-side
 */
(function () {
  'use strict';

  const IN_TO_MM = 25.4;
  let unit = 'mm';
  let presetName = '';

  const els = {
    pageTitle: document.getElementById('pageTitle'),
    btnMm: document.getElementById('btnMm'),
    btnIn: document.getElementById('btnIn'),
    length: document.getElementById('length'),
    width: document.getElementById('width'),
    height: document.getElementById('height'),
    bleed: document.getElementById('bleed'),
    glueFlap: document.getElementById('glueFlap'),
    tuckFlap: document.getElementById('tuckFlap'),
    showBleed: document.getElementById('showBleed'),
    statW: document.getElementById('statW'),
    statH: document.getElementById('statH'),
    specLWH: document.getElementById('specLWH'),
    specFlat: document.getElementById('specFlat'),
    specFlaps: document.getElementById('specFlaps'),
    svg: document.getElementById('previewSvg'),
    downloadSvg: document.getElementById('downloadSvg'),
    downloadPdf: document.getElementById('downloadPdf'),
    copyLink: document.getElementById('copyLink'),
    presetBar: document.getElementById('presetBar'),
  };

  if (!els.svg || !els.length) return;

  // L = side length of hexagon, H = box height, W unused for regular hex (or used as top/bottom flap depth)
  function getParamsMm() {
    const factor = unit === 'in' ? IN_TO_MM : 1;
    return {
      L: Math.max(15, parseFloat(els.length.value || 40) * factor), // side length
      W: Math.max(10, parseFloat(els.width.value || 25) * factor),  // top/bottom flap depth
      H: Math.max(20, parseFloat(els.height.value || 80) * factor), // body height
      bleed: Math.max(0, parseFloat(els.bleed.value || 0) * factor),
      glue: Math.max(5, parseFloat(els.glueFlap.value || 12) * factor),
      tuck: Math.max(5, parseFloat(els.tuckFlap.value || 15) * factor),
      showBleed: els.showBleed ? els.showBleed.checked : true,
    };
  }

  function fmt(mm) {
    return unit === 'in' ? `${(mm / IN_TO_MM).toFixed(2)} in` : `${mm.toFixed(1)} mm`;
  }

  function updateUrlAndTitle() {
    const params = new URLSearchParams();
    params.set('L', els.length.value);
    params.set('W', els.width.value);
    params.set('H', els.height.value);
    params.set('unit', unit);
    if (presetName) {
      params.set('name', presetName.replace(/\s+/g, '-'));
      if (els.pageTitle) els.pageTitle.textContent = `${presetName} Hexagon Box Dieline`;
      document.title = `Free ${presetName} Hexagon Box Dieline (SVG PDF DXF) | PackDieline`;
    } else {
      if (els.pageTitle) els.pageTitle.textContent = 'Hexagon Box Dieline Generator';
      document.title = `Free Hexagon Box Dieline ${els.length.value}${unit} side | PackDieline`;
    }
    window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}`);
  }

  function loadFromUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const urlUnit = params.get('unit');
    if (urlUnit === 'in' || urlUnit === 'mm') {
      unit = urlUnit;
      if (els.btnMm) els.btnMm.classList.toggle('active', unit === 'mm');
      if (els.btnIn) els.btnIn.classList.toggle('active', unit === 'in');
      const step = unit === 'in' ? '0.05' : '0.5';
      ['length', 'width', 'height', 'bleed', 'glueFlap', 'tuckFlap'].forEach(function (k) {
        if (els[k]) els[k].step = step;
      });
      if (unit === 'in' && !params.get('bleed')) {
        if (els.bleed) els.bleed.value = '0.12';
        if (els.glueFlap) els.glueFlap.value = '0.47';
        if (els.tuckFlap) els.tuckFlap.value = '0.6';
      }
    }
    if (params.get('L') && els.length) els.length.value = params.get('L');
    if (params.get('W') && els.width) els.width.value = params.get('W');
    if (params.get('H') && els.height) els.height.value = params.get('H');
    if (params.get('bleed') && els.bleed) els.bleed.value = params.get('bleed');
    if (params.get('glue') && els.glueFlap) els.glueFlap.value = params.get('glue');
    if (params.get('tuck') && els.tuckFlap) els.tuckFlap.value = params.get('tuck');
    if (params.get('name')) presetName = params.get('name').replace(/-/g, ' ');
  }

  /**
   * Hexagon box: 6 side panels in a row + glue, with alternating top/bottom flaps.
   * Side length = L, body height = H, flap depth = W.
   * Flat width ≈ glue + 6*L, height ≈ W + H + W
   */
  function buildDielineData(p) {
    const side = p.L, flap = p.W, H = p.H, glue = p.glue;
    const bleed = p.bleed, showBleed = p.showBleed;
    const taper = Math.min(4, glue * 0.3);
    const flapTaper = Math.min(flap * 0.35, side * 0.25);

    const x0 = 0;
    const xs = [glue];
    for (let i = 1; i <= 6; i++) xs.push(glue + side * i);
    const xEnd = xs[6];

    const y0 = 0;
    const y1 = flap;
    const y2 = y1 + H;
    const y3 = y2 + flap;

    const totalW = xEnd;
    const totalH = y3;

    // Outer cut: rectangle with tapered flaps on alternating panels
    // Top flaps on panels 1,3,5 (indices 0,2,4); bottom on 2,4,6 or all with taper
    // Simpler: all 6 top and bottom flaps with side tapers

    const parts = [];
    // Start glue
    parts.push('M ' + x0 + ' ' + (y1 + taper));
    parts.push('L ' + xs[0] + ' ' + y1);

    // Top flaps for each panel
    for (let i = 0; i < 6; i++) {
      const xa = xs[i], xb = xs[i + 1];
      const mid = (xa + xb) / 2;
      // tapered top flap
      parts.push('L ' + (xa + flapTaper) + ' ' + y0);
      parts.push('L ' + (xb - flapTaper) + ' ' + y0);
      parts.push('L ' + xb + ' ' + y1);
    }

    // Right edge down body
    parts.push('L ' + xEnd + ' ' + y2);

    // Bottom flaps right to left
    for (let i = 5; i >= 0; i--) {
      const xa = xs[i], xb = xs[i + 1];
      parts.push('L ' + (xb - flapTaper) + ' ' + y3);
      parts.push('L ' + (xa + flapTaper) + ' ' + y3);
      parts.push('L ' + xa + ' ' + y2);
    }

    parts.push('L ' + x0 + ' ' + (y2 - taper));
    parts.push('Z');

    const cutPath = parts.join(' ');

    const creases = [];
    // Vertical folds between panels + glue
    for (let i = 0; i < 6; i++) {
      creases.push([xs[i], y1, xs[i], y2]);
    }
    // Horizontal body edges
    creases.push([xs[0], y1, xEnd, y1]);
    creases.push([xs[0], y2, xEnd, y2]);
    // Flap hinges already at y1/y2

    return {
      totalW: totalW,
      totalH: totalH,
      cutPath: cutPath,
      creases: creases,
      bleed: bleed,
      showBleed: showBleed,
      // for 3D
      side: side,
      bodyH: H,
    };
  }

  function render() {
    const p = getParamsMm();
    const d = buildDielineData(p);
    const pad = Math.max(8, p.bleed + 6);
    const vbW = d.totalW + pad * 2;
    const vbH = d.totalH + pad * 2;

    els.svg.setAttribute('viewBox', (-pad) + ' ' + (-pad) + ' ' + vbW + ' ' + vbH);
    els.svg.setAttribute('width', vbW + 'mm');
    els.svg.setAttribute('height', vbH + 'mm');

    const bleedRect = (d.showBleed && d.bleed > 0)
      ? '<rect x="' + (-d.bleed) + '" y="' + (-d.bleed) + '" width="' + (d.totalW + d.bleed * 2) + '" height="' + (d.totalH + d.bleed * 2) + '" fill="none" stroke="#16a34a" stroke-width="0.4" />'
      : '';
    const creaseMarkup = d.creases
      .map(function (c) {
        return '<line x1="' + c[0] + '" y1="' + c[1] + '" x2="' + c[2] + '" y2="' + c[3] + '" stroke="#2563eb" stroke-width="0.45" stroke-dasharray="2.5 1.8" />';
      })
      .join('');

    els.svg.innerHTML =
      '<g id="bleed-layer">' + bleedRect + '</g>' +
      '<g id="crease-layer">' + creaseMarkup + '</g>' +
      '<g id="cut-layer"><path d="' + d.cutPath + '" fill="none" stroke="#dc2626" stroke-width="0.55" stroke-linejoin="round" /></g>';

    const flatW = fmt(d.totalW + (d.showBleed ? d.bleed * 2 : 0));
    const flatH = fmt(d.totalH + (d.showBleed ? d.bleed * 2 : 0));
    if (els.statW) els.statW.textContent = flatW;
    if (els.statH) els.statH.textContent = flatH;
    // Flat-to-flat distance of regular hex = √3 * side
    const flatToFlat = p.L * Math.sqrt(3);
    if (els.specLWH) els.specLWH.textContent = 'Side ' + fmt(p.L) + ' · Ø≈' + fmt(flatToFlat) + ' · H ' + fmt(p.H);
    if (els.specFlat) els.specFlat.textContent = flatW + ' × ' + flatH;
    if (els.specFlaps) els.specFlaps.textContent = fmt(p.glue) + ' / flap ' + fmt(p.W);

    if (window.PackDielineUX) {
      window.PackDielineUX.showValidation(window.PackDielineUX.validateDims(p, 'hexagon'));
    }
    updateUrlAndTitle();

    if (window.PackDieline3D && window.PackDieline3D.update) {
      window.PackDieline3D.update({
        style: 'hexagon',
        L: p.L,
        W: flatToFlat,
        H: p.H,
        side: p.L,
      });
    }
  }

  function switchUnit(nextUnit, convertValues) {
    if (convertValues === undefined) convertValues = true;
    if (unit === nextUnit) return;
    if (convertValues) {
      const factor = nextUnit === 'in' ? 1 / IN_TO_MM : IN_TO_MM;
      ['length', 'width', 'height', 'bleed', 'glueFlap', 'tuckFlap'].forEach(function (k) {
        if (!els[k]) return;
        const val = parseFloat(els[k].value) * factor;
        els[k].value = nextUnit === 'in' ? val.toFixed(2) : val.toFixed(1);
      });
    }
    unit = nextUnit;
    const step = unit === 'in' ? '0.05' : '0.5';
    ['length', 'width', 'height', 'bleed', 'glueFlap', 'tuckFlap'].forEach(function (k) {
      if (els[k]) els[k].step = step;
    });
    if (els.btnMm) els.btnMm.classList.toggle('active', unit === 'mm');
    if (els.btnIn) els.btnIn.classList.toggle('active', unit === 'in');
    render();
  }

  function getFileBaseName() {
    const p = getParamsMm();
    const slug = presetName
      ? presetName.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-'
      : 'hexagon-box-';
    return slug + Math.round(p.L) + 'side-H' + Math.round(p.H) + 'mm';
  }

  function rememberPreset() {
    if (!window.PackDielineUX) return;
    window.PackDielineUX.saveRecent({
      L: els.length.value, W: els.width.value, H: els.height.value,
      unit: unit, name: presetName || '', style: 'Hexagon',
    });
  }

  function downloadSvgFile() {
    const source = new XMLSerializer().serializeToString(els.svg);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = getFileBaseName() + '.svg';
    a.click();
    URL.revokeObjectURL(url);
    rememberPreset();
  }

  function downloadPdfFile() {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      alert('PDF library not loaded.');
      return;
    }
    const btn = els.downloadPdf;
    if (window.PackDielineUX) window.PackDielineUX.setPdfLoading(btn, true);
    setTimeout(function () {
      try {
        const p = getParamsMm();
        const d = buildDielineData(p);
        const margin = Math.max(10, p.bleed + 6);
        const pdfW = d.totalW + margin * 2;
        const pdfH = d.totalH + margin * 2;
        const jsPDF = window.jspdf.jsPDF;
        const pdf = new jsPDF({
          orientation: pdfW >= pdfH ? 'landscape' : 'portrait',
          unit: 'mm',
          format: [pdfW, pdfH],
        });
        const ox = margin, oy = margin;
        if (d.showBleed && d.bleed > 0) {
          pdf.setDrawColor(22, 163, 74);
          pdf.setLineWidth(0.25);
          pdf.rect(ox - d.bleed, oy - d.bleed, d.totalW + d.bleed * 2, d.totalH + d.bleed * 2);
        }
        pdf.setDrawColor(37, 99, 235);
        pdf.setLineWidth(0.25);
        pdf.setLineDashPattern([2.5, 1.8], 0);
        d.creases.forEach(function (c) {
          pdf.line(c[0] + ox, c[1] + oy, c[2] + ox, c[3] + oy);
        });
        pdf.setLineDashPattern([], 0);
        pdf.setDrawColor(220, 38, 38);
        pdf.setLineWidth(0.35);
        const commands = d.cutPath.match(/[A-Z][^A-Z]*/g) || [];
        let cx = 0, cy = 0;
        commands.forEach(function (cmd) {
          const type = cmd[0];
          const nums = cmd.slice(1).trim().split(/[\s,]+/).filter(Boolean).map(Number);
          if (type === 'M') { cx = nums[0]; cy = nums[1]; }
          else if (type === 'L') {
            pdf.line(cx + ox, cy + oy, nums[0] + ox, nums[1] + oy);
            cx = nums[0]; cy = nums[1];
          }
        });
        pdf.save(getFileBaseName() + '.pdf');
        rememberPreset();
      } finally {
        if (window.PackDielineUX) window.PackDielineUX.setPdfLoading(btn, false);
      }
    }, 30);
  }

  function downloadDxfFile() {
    if (!window.PackDielineDXF) {
      alert('DXF exporter not loaded.');
      return;
    }
    const p = getParamsMm();
    const d = buildDielineData(p);
    window.PackDielineDXF.downloadDXF({
      cutPath: d.cutPath,
      creases: d.creases,
      bleed: d.bleed,
      totalW: d.totalW,
      totalH: d.totalH,
      showBleed: d.showBleed,
      filename: getFileBaseName(),
      layers: (function(){
        var sel = document.getElementById('dxfPreset');
        if (window.PackDielineThickness && sel) {
          var pr = window.PackDielineThickness.getDxfPreset(sel.value);
          return { cut: pr.cut, crease: pr.crease, bleed: pr.bleed };
        }
        return null;
      })(),
    });
    rememberPreset();
  }

  if (els.btnMm) els.btnMm.addEventListener('click', function () { switchUnit('mm'); });
  if (els.btnIn) els.btnIn.addEventListener('click', function () { switchUnit('in'); });
  ['length', 'width', 'height', 'bleed', 'glueFlap', 'tuckFlap', 'showBleed'].forEach(function (id) {
    if (!els[id]) return;
    els[id].addEventListener('input', function () { presetName = ''; render(); });
    els[id].addEventListener('change', render);
  });

  if (els.presetBar) {
    els.presetBar.addEventListener('click', function (e) {
      const btn = e.target.closest('.preset-chip');
      if (!btn) return;
      presetName = btn.dataset.name || '';
      const targetUnit = btn.dataset.unit || 'mm';
      switchUnit(targetUnit, false);
      els.length.value = btn.dataset.l;
      els.width.value = btn.dataset.w;
      els.height.value = btn.dataset.h;
      els.bleed.value = targetUnit === 'in' ? '0.12' : '3';
      els.glueFlap.value = targetUnit === 'in' ? '0.47' : '12';
      els.tuckFlap.value = targetUnit === 'in' ? '0.6' : '15';
      render();
    });
  }

  if (els.copyLink) {
    els.copyLink.addEventListener('click', async function () {
      try {
        await navigator.clipboard.writeText(window.location.href);
        const orig = els.copyLink.textContent;
        els.copyLink.textContent = 'Link Copied!';
        setTimeout(function () { els.copyLink.textContent = orig; }, 1500);
      } catch (err) {
        prompt('Copy this preset link:', window.location.href);
      }
    });
  }

  if (els.downloadSvg) els.downloadSvg.addEventListener('click', downloadSvgFile);
  if (els.downloadPdf) els.downloadPdf.addEventListener('click', downloadPdfFile);
  const dxfBtn = document.getElementById('downloadDxf');
  if (dxfBtn) dxfBtn.addEventListener('click', downloadDxfFile);

  if (window.PackDielineUX) {
    window.PackDielineUX.bindKeyboard(downloadSvgFile);
    window.PackDielineUX.renderRecentBar();
    window.PackDielineUX.bindRecentClicks(function (r) {
      presetName = r.name || '';
      switchUnit(r.unit || 'mm', false);
      els.length.value = r.L;
      els.width.value = r.W;
      els.height.value = r.H;
      render();
    });
  }

  loadFromUrlParams();
  render();
})();
