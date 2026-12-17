/**
 * Auto-Lock Bottom (ALB) / Crash-Lock Bottom Box Dieline
 * Interlocking bottom flaps + tuck top. Ideal for heavier products.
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

  function getParamsMm() {
    const factor = unit === 'in' ? IN_TO_MM : 1;
    return {
      L: Math.max(15, parseFloat(els.length.value || 70) * factor),
      W: Math.max(15, parseFloat(els.width.value || 40) * factor),
      H: Math.max(20, parseFloat(els.height.value || 100) * factor),
      bleed: Math.max(0, parseFloat(els.bleed.value || 0) * factor),
      glue: Math.max(5, parseFloat(els.glueFlap.value || 15) * factor),
      tuck: Math.max(8, parseFloat(els.tuckFlap.value || 18) * factor),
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
      if (els.pageTitle) els.pageTitle.textContent = `${presetName} Auto-Lock Bottom Dieline`;
      document.title = `Free ${presetName} Auto-Lock Bottom Box Dieline (SVG PDF DXF) | PackDieline`;
    } else {
      if (els.pageTitle) els.pageTitle.textContent = 'Auto-Lock Bottom (ALB) Dieline Generator';
      document.title = `Free ${els.length.value}×${els.width.value}×${els.height.value}${unit} Auto-Lock Bottom Box | PackDieline`;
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
        if (els.glueFlap) els.glueFlap.value = '0.59';
        if (els.tuckFlap) els.tuckFlap.value = '0.7';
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
   * Auto-lock bottom layout (standard crash-lock style):
   *
   * Horizontal panels: Glue | Front(L) | Side(W) | Back(L) | Side(W)
   * Vertical:
   *   Top tuck + lid (W)
   *   Body height (H)
   *   Bottom auto-lock flaps (complex interlocking shapes)
   *
   * Bottom flaps:
   * - Major flaps on Front and Back (length panels) with diagonal locks
   * - Minor side flaps (width panels) that slot into the majors
   */
  function buildDielineData(p) {
    const L = p.L, W = p.W, H = p.H, glue = p.glue, tuck = p.tuck;
    const bleed = p.bleed, showBleed = p.showBleed;

    // Bottom flap depths
    const botMajor = Math.min(W * 0.95, L * 0.55, 55); // front/back bottom flaps
    const botMinor = Math.min(L * 0.45, W * 0.7, 40);  // side bottom flaps
    const lockNotch = Math.min(8, botMajor * 0.2);
    const r = Math.min(5, tuck * 0.4);
    const taper = Math.min(5, glue * 0.35);
    const dust = Math.min(W * 0.5, H * 0.25, 20);

    // X positions
    const x0 = 0;
    const x1 = glue;
    const x2 = x1 + L;       // end of front
    const x3 = x2 + W;       // end of left side
    const x4 = x3 + L;       // end of back
    const x5 = x4 + W;       // end of right side

    // Y positions (top → bottom)
    const yTopTuck = 0;
    const yTopLid = tuck;
    const yBodyTop = tuck + W;
    const yBodyBot = yBodyTop + H;
    const yBotEnd = yBodyBot + Math.max(botMajor, botMinor);

    const totalW = x5;
    const totalH = yBotEnd;

    // --- Cut path ---
    // Top: tuck on BACK panel (x3–x4) like STE for simplicity with auto bottom
    // Bottom: interlocking flaps

    const cutPath = [
      // Glue top taper into body
      'M ' + x0 + ' ' + (yBodyTop + taper),
      'L ' + x1 + ' ' + yBodyTop,

      // Front panel top (no tuck) + dust toward side
      'L ' + x2 + ' ' + yBodyTop,
      'L ' + x2 + ' ' + (yBodyTop - dust * 0.6),
      'L ' + (x2 + dust * 0.3) + ' ' + (yBodyTop - dust),
      'L ' + (x3 - dust * 0.3) + ' ' + (yBodyTop - dust),
      'L ' + x3 + ' ' + (yBodyTop - dust * 0.6),
      'L ' + x3 + ' ' + yBodyTop,

      // Back panel top lid + tuck
      'L ' + x3 + ' ' + yTopLid,
      'L ' + (x3 + 1.5) + ' ' + yTopLid,
      'L ' + (x3 + 1.5) + ' ' + (yTopTuck + r),
      'Q ' + (x3 + 1.5) + ' ' + yTopTuck + ' ' + (x3 + 1.5 + r) + ' ' + yTopTuck,
      'L ' + (x4 - 1.5 - r) + ' ' + yTopTuck,
      'Q ' + (x4 - 1.5) + ' ' + yTopTuck + ' ' + (x4 - 1.5) + ' ' + (yTopTuck + r),
      'L ' + (x4 - 1.5) + ' ' + yTopLid,
      'L ' + x4 + ' ' + yTopLid,
      'L ' + x4 + ' ' + yBodyTop,

      // Right side top dust
      'L ' + x4 + ' ' + (yBodyTop - dust * 0.6),
      'L ' + (x4 + dust * 0.3) + ' ' + (yBodyTop - dust),
      'L ' + (x5 - dust * 0.3) + ' ' + (yBodyTop - dust),
      'L ' + x5 + ' ' + (yBodyTop - dust * 0.6),
      'L ' + x5 + ' ' + yBodyTop,

      // Right edge down body
      'L ' + x5 + ' ' + yBodyBot,

      // === RIGHT SIDE bottom minor flap ===
      'L ' + x5 + ' ' + (yBodyBot + botMinor * 0.15),
      'L ' + (x5 - W * 0.15) + ' ' + (yBodyBot + botMinor),
      'L ' + (x4 + W * 0.15) + ' ' + (yBodyBot + botMinor),
      'L ' + x4 + ' ' + (yBodyBot + botMinor * 0.15),
      'L ' + x4 + ' ' + yBodyBot,

      // === BACK (major) auto-lock bottom flap ===
      // Diagonal lock shape
      'L ' + x4 + ' ' + (yBodyBot + botMajor * 0.2),
      'L ' + (x4 - lockNotch) + ' ' + (yBodyBot + botMajor * 0.55),
      'L ' + (x4 - L * 0.12) + ' ' + (yBodyBot + botMajor),
      'L ' + (x3 + L * 0.12) + ' ' + (yBodyBot + botMajor),
      'L ' + (x3 + lockNotch) + ' ' + (yBodyBot + botMajor * 0.55),
      'L ' + x3 + ' ' + (yBodyBot + botMajor * 0.2),
      'L ' + x3 + ' ' + yBodyBot,

      // === LEFT SIDE bottom minor flap ===
      'L ' + x3 + ' ' + (yBodyBot + botMinor * 0.15),
      'L ' + (x3 - W * 0.15) + ' ' + (yBodyBot + botMinor),
      'L ' + (x2 + W * 0.15) + ' ' + (yBodyBot + botMinor),
      'L ' + x2 + ' ' + (yBodyBot + botMinor * 0.15),
      'L ' + x2 + ' ' + yBodyBot,

      // === FRONT (major) auto-lock bottom flap ===
      'L ' + x2 + ' ' + (yBodyBot + botMajor * 0.2),
      'L ' + (x2 - lockNotch) + ' ' + (yBodyBot + botMajor * 0.55),
      'L ' + (x2 - L * 0.12) + ' ' + (yBodyBot + botMajor),
      'L ' + (x1 + L * 0.12) + ' ' + (yBodyBot + botMajor),
      'L ' + (x1 + lockNotch) + ' ' + (yBodyBot + botMajor * 0.55),
      'L ' + x1 + ' ' + (yBodyBot + botMajor * 0.2),
      'L ' + x1 + ' ' + yBodyBot,

      // Glue bottom taper
      'L ' + x0 + ' ' + (yBodyBot - taper),
      'Z'
    ].join(' ');

    // Creases
    const creases = [
      // Vertical panel folds
      [x1, yBodyTop, x1, yBodyBot],
      [x2, yBodyTop, x2, yBodyBot],
      [x3, yBodyTop, x3, yBodyBot],
      [x4, yBodyTop, x4, yBodyBot],
      // Body top / bottom horizontals
      [x1, yBodyTop, x5, yBodyTop],
      [x1, yBodyBot, x5, yBodyBot],
      // Top lid hinge on back
      [x3 + 1.5, yTopLid, x4 - 1.5, yTopLid],
      // Bottom flap hinges (all four)
      [x1, yBodyBot, x2, yBodyBot],
      [x2, yBodyBot, x3, yBodyBot],
      [x3, yBodyBot, x4, yBodyBot],
      [x4, yBodyBot, x5, yBodyBot],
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
    if (els.specLWH) els.specLWH.textContent = fmt(p.L) + ' × ' + fmt(p.W) + ' × ' + fmt(p.H);
    if (els.specFlat) els.specFlat.textContent = flatW + ' × ' + flatH;
    if (els.specFlaps) els.specFlaps.textContent = fmt(p.glue) + ' / ' + fmt(p.tuck);

    if (window.PackDielineUX) {
      window.PackDielineUX.showValidation(window.PackDielineUX.validateDims(p, 'ALB'));
    }
    updateUrlAndTitle();
    if (window.PackDieline3D && window.PackDieline3D.update) {
      window.PackDieline3D.update({ style: 'box', L: p.L, W: p.W, H: p.H });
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
      : 'ALB-box-';
    return slug + Math.round(p.L) + 'x' + Math.round(p.W) + 'x' + Math.round(p.H) + 'mm';
  }

  function rememberPreset() {
    if (!window.PackDielineUX) return;
    window.PackDielineUX.saveRecent({
      L: els.length.value, W: els.width.value, H: els.height.value,
      unit: unit, name: presetName || '', style: 'ALB',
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
          } else if (type === 'Q') {
            const x1 = nums[0], y1 = nums[1], x2 = nums[2], y2 = nums[3];
            let px = cx, py = cy;
            for (let i = 1; i <= 8; i++) {
              const t = i / 8;
              const nx = (1 - t) * (1 - t) * cx + 2 * (1 - t) * t * x1 + t * t * x2;
              const ny = (1 - t) * (1 - t) * cy + 2 * (1 - t) * t * y1 + t * t * y2;
              pdf.line(px + ox, py + oy, nx + ox, ny + oy);
              px = nx; py = ny;
            }
            cx = x2; cy = y2;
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
      els.glueFlap.value = targetUnit === 'in' ? '0.59' : '15';
      els.tuckFlap.value = targetUnit === 'in' ? '0.7' : '18';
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
