/**
 * Sleeve / Belly Band Dieline Generator
 * Simple wrap-around sleeve for cartons, bottles, jars, or products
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

  // L = circumference span (or front width of product), W = sleeve height (band height),
  // H = depth of product (for 4-panel sleeve around a rectangular box)
  // Mode: 4-panel sleeve around L×H footprint, band height = W

  function getParamsMm() {
    const factor = unit === 'in' ? IN_TO_MM : 1;
    return {
      L: Math.max(20, parseFloat(els.length.value || 80) * factor),  // front width
      W: Math.max(15, parseFloat(els.width.value || 40) * factor), // band height
      H: Math.max(10, parseFloat(els.height.value || 40) * factor), // product depth
      bleed: Math.max(0, parseFloat(els.bleed.value || 0) * factor),
      glue: Math.max(5, parseFloat(els.glueFlap.value || 12) * factor),
      tuck: Math.max(0, parseFloat(els.tuckFlap.value || 0) * factor), // optional overlap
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
      if (els.pageTitle) els.pageTitle.textContent = `${presetName} Sleeve / Belly Band Dieline`;
      document.title = `Free ${presetName} Sleeve Belly Band Dieline (SVG PDF DXF) | PackDieline`;
    } else {
      if (els.pageTitle) els.pageTitle.textContent = 'Sleeve / Belly Band Dieline Generator';
      document.title = `Free ${els.length.value}×${els.width.value} Sleeve Dieline | PackDieline`;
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
        if (els.tuckFlap) els.tuckFlap.value = '0';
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
   * 4-panel sleeve around a rectangular product L × H (footprint), band height W.
   * Unfolded: Glue | Front(L) | Side(H) | Back(L) | Side(H)
   * Vertical extent = band height W only (no top/bottom flaps).
   */
  function buildDielineData(p) {
    const L = p.L, bandH = p.W, D = p.H, glue = p.glue;
    const bleed = p.bleed, showBleed = p.showBleed;
    const taper = Math.min(4, glue * 0.25);

    const x0 = 0;
    const x1 = glue;
    const x2 = x1 + L;
    const x3 = x2 + D;
    const x4 = x3 + L;
    const x5 = x4 + D;

    const y0 = 0;
    const y1 = bandH;

    const totalW = x5;
    const totalH = y1;

    // Slight corner radius on outer ends optional — keep sharp for die simplicity
    const cutPath = [
      'M ' + x0 + ' ' + (y0 + taper),
      'L ' + x1 + ' ' + y0,
      'L ' + x5 + ' ' + y0,
      'L ' + x5 + ' ' + y1,
      'L ' + x1 + ' ' + y1,
      'L ' + x0 + ' ' + (y1 - taper),
      'Z'
    ].join(' ');

    const creases = [
      [x1, y0, x1, y1],
      [x2, y0, x2, y1],
      [x3, y0, x3, y1],
      [x4, y0, x4, y1],
    ];

    return {
      totalW: totalW,
      totalH: totalH,
      cutPath: cutPath,
      creases: creases,
      bleed: bleed,
      showBleed: showBleed,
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
    if (els.specLWH) els.specLWH.textContent = 'Wrap ' + fmt(p.L) + ' × ' + fmt(p.H) + ' · band ' + fmt(p.W);
    if (els.specFlat) els.specFlat.textContent = flatW + ' × ' + flatH;
    if (els.specFlaps) els.specFlaps.textContent = 'Glue ' + fmt(p.glue);

    if (window.PackDielineUX) {
      window.PackDielineUX.showValidation(window.PackDielineUX.validateDims({
        L: p.L, W: p.W, H: p.H, glue: p.glue, tuck: 5
      }, 'sleeve'));
    }
    updateUrlAndTitle();
    if (window.PackDieline3D && window.PackDieline3D.update) {
      window.PackDieline3D.update({ style: 'sleeve', L: p.L, W: p.W, H: p.H });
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
      : 'sleeve-';
    return slug + Math.round(p.L) + 'x' + Math.round(p.W) + 'x' + Math.round(p.H) + 'mm';
  }

  function rememberPreset() {
    if (!window.PackDielineUX) return;
    window.PackDielineUX.saveRecent({
      L: els.length.value, W: els.width.value, H: els.height.value,
      unit: unit, name: presetName || '', style: 'Sleeve',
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
      if (els.tuckFlap) els.tuckFlap.value = '0';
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
