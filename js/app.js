/**
 * PackDieline page controller — shared by every generator page.
 * Reads window.PD_PAGE = { style, meta } (written by the site builder), renders the live SVG dieline,
 * drives the 3D fold preview and handles SVG / PDF / DXF / PNG export.
 */
(function () {
  'use strict';
  var PAGE = window.PD_PAGE;
  if (!PAGE || !window.PackDielineCore) return;

  var IN = 25.4;
  var meta = PAGE.meta;
  var unit = 'mm';
  var presetName = '';
  var net = null;

  function $(id) { return document.getElementById(id); }
  var els = {
    L: $('length'), W: $('width'), H: $('height'), bleed: $('bleed'), glue: $('glueFlap'), tuck: $('tuckFlap'),
    showBleed: $('showBleed'), svg: $('previewSvg'), btnMm: $('btnMm'), btnIn: $('btnIn'),
    thick: $('boardThick'), gsm: $('gsmHint'), title: $('pageTitle')
  };
  if (!els.svg || !els.L) return;
  var FIELDS = ['L', 'W', 'H', 'bleed', 'glue', 'tuck'];

  /* ---------------- parameters ---------------- */
  function num(el, fallback) {
    var v = parseFloat(el && el.value);
    return isFinite(v) ? v : fallback;
  }
  function getParams() {
    var f = unit === 'in' ? IN : 1;
    var d = meta.defaults;
    var mins = meta.mins || { L: 10, W: 10, H: 10 };
    return {
      L: Math.max(mins.L, num(els.L, d.L / f) * f),
      W: Math.max(mins.W, num(els.W, d.W / f) * f),
      H: Math.max(mins.H, num(els.H, d.H / f) * f),
      bleed: Math.max(0, num(els.bleed, d.bleed / f) * f),
      glue: Math.max(5, num(els.glue, d.glue / f) * f),
      tuck: Math.max(5, num(els.tuck, d.tuck / f) * f),
      thickness: Math.max(0.2, num(els.thick, 0.4)),
      showBleed: els.showBleed ? els.showBleed.checked : true
    };
  }
  function fmt(mm) { return unit === 'in' ? (mm / IN).toFixed(2) + ' in' : mm.toFixed(1) + ' mm'; }
  function setStep() {
    var st = unit === 'in' ? '0.05' : '0.5';
    FIELDS.forEach(function (k) { if (els[k]) els[k].step = st; });
    if (els.btnMm) { els.btnMm.classList.toggle('active', unit === 'mm'); els.btnMm.setAttribute('aria-pressed', unit === 'mm'); }
    if (els.btnIn) { els.btnIn.classList.toggle('active', unit === 'in'); els.btnIn.setAttribute('aria-pressed', unit === 'in'); }
  }
  function setInputsMm(p) {
    var f = unit === 'in' ? 1 / IN : 1, dp = unit === 'in' ? 2 : 1;
    FIELDS.forEach(function (k) { if (els[k] && p[k] !== undefined) els[k].value = +(p[k] * f).toFixed(dp); });
  }

  /* ---------------- URL ---------------- */
  function writeUrl() {
    var q = new URLSearchParams();
    q.set('L', els.L.value); q.set('W', els.W.value); q.set('H', els.H.value);
    q.set('unit', unit);
    q.set('bleed', els.bleed.value); q.set('glue', els.glue.value); q.set('tuck', els.tuck.value);
    if (presetName) q.set('name', presetName.replace(/\s+/g, '-'));
    try { history.replaceState({}, '', location.pathname + '?' + q.toString()); } catch (e) { /* file:// etc. */ }
  }
  function readUrl() {
    var q = new URLSearchParams(location.search);
    var u = q.get('unit');
    if (u === 'in' || u === 'mm') {
      unit = u; setStep();
      if (u === 'in') setInputsMm(Object.assign({}, meta.defaults, { bleed: 3 }));
    }
    var map = { L: 'L', W: 'W', H: 'H', bleed: 'bleed', glue: 'glue', tuck: 'tuck' };
    Object.keys(map).forEach(function (k) {
      var v = q.get(k);
      if (v !== null && v !== '' && isFinite(parseFloat(v)) && els[map[k]]) els[map[k]].value = v;
    });
    if (q.get('name')) presetName = q.get('name').replace(/-/g, ' ');
  }

  /* ---------------- render 2D ---------------- */
  function render() {
    var p = getParams();
    net = PackDielineCore.build(PAGE.style, p);
    var pad = Math.max(8, p.bleed + 6);
    var vbW = net.totalW + pad * 2, vbH = net.totalH + pad * 2;
    els.svg.setAttribute('viewBox', (-pad) + ' ' + (-pad) + ' ' + vbW + ' ' + vbH);
    els.svg.setAttribute('width', vbW + 'mm');
    els.svg.setAttribute('height', vbH + 'mm');
    els.svg.setAttribute('role', 'img');
    els.svg.setAttribute('aria-label', meta.name + ' dieline, ' + fmt(net.totalW) + ' by ' + fmt(net.totalH));

    var dCut = PackDielineCore.pathsToD(net.cutPaths);
    var bleed = (p.showBleed && p.bleed > 0)
      ? '<rect x="' + (-p.bleed) + '" y="' + (-p.bleed) + '" width="' + (net.totalW + p.bleed * 2) + '" height="' + (net.totalH + p.bleed * 2) + '" fill="none" stroke="#16a34a" stroke-width="0.4" />' : '';
    var crease = net.creases.map(function (c) {
      return '<line x1="' + r3(c[0]) + '" y1="' + r3(c[1]) + '" x2="' + r3(c[2]) + '" y2="' + r3(c[3]) + '" stroke="#2563eb" stroke-width="0.45" stroke-dasharray="2.5 1.8" />';
    }).join('');
    var fill = '';
    if (net.panels && !net.pillow) {
      fill = '<g id="paper-layer" data-export="skip">' + net.panels.map(function (pn) {
        return '<polygon points="' + pn.poly.map(function (q) { return r3(q[0]) + ',' + r3(q[1]); }).join(' ') + '" fill="#ffffff" stroke="none"/>';
      }).join('') + '</g>';
    } else {
      fill = '<g id="paper-layer" data-export="skip"><path d="' + dCut + '" fill="#ffffff" stroke="none"/></g>';
    }
    els.svg.innerHTML = fill + '<g id="bleed-layer">' + bleed + '</g><g id="crease-layer">' + crease + '</g>' +
      '<g id="cut-layer"><path d="' + dCut + '" fill="none" stroke="#dc2626" stroke-width="0.55" stroke-linejoin="round" /></g>';

    var fw = fmt(net.totalW + (p.showBleed ? p.bleed * 2 : 0)), fh = fmt(net.totalH + (p.showBleed ? p.bleed * 2 : 0));
    set('statW', fw); set('statH', fh);
    set('specLWH', fmt(p.L) + ' × ' + fmt(p.W) + ' × ' + fmt(p.H));
    set('specFlat', fw + ' × ' + fh);
    set('specFlaps', fmt(p.glue) + ' / ' + fmt(p.tuck));
    set('specArea', ((net.totalW + 2 * p.bleed) * (net.totalH + 2 * p.bleed) / 100).toFixed(0) + ' cm²');
    sheetFit(net.totalW + 2 * p.bleed, net.totalH + 2 * p.bleed);

    validate(p);
    updateTitle();
    writeUrl();
    if (window.PackDieline3D && PackDieline3D.supported()) PackDieline3D.update(net);
  }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function set(id, txt) { var e = $(id); if (e) e.textContent = txt; }

  function sheetFit(w, h) {
    var e = $('sheetFit');
    if (!e) return;
    var sheets = [['A4', 297, 210], ['A3', 420, 297], ['Letter', 279.4, 215.9], ['Tabloid', 431.8, 279.4], ['A2', 594, 420]];
    var fit = null;
    for (var i = 0; i < sheets.length; i++) {
      var s = sheets[i];
      if ((w <= s[1] && h <= s[2]) || (h <= s[1] && w <= s[2])) { fit = s[0]; break; }
    }
    e.textContent = fit ? 'Fits on ' + fit : 'Larger than A2 — plan a wide-format print';
  }

  function updateTitle() {
    var nm = presetName ? presetName + ' ' : '';
    if (els.title) els.title.textContent = nm + meta.h1;
    document.title = nm ? ('Free ' + presetName + ' ' + meta.name + ' Dieline (SVG, PDF, DXF) | PackDieline')
      : (meta.title);
  }

  function validate(p) {
    var msgs = (net.warnings || []).slice();
    if (p.L > 1500 || p.W > 1500 || p.H > 1500) msgs.push('Very large dimensions — check the unit toggle (mm vs inches).');
    if (unit === 'mm' && p.bleed > 10) msgs.push('Bleed above 10 mm is unusual; 3 mm is the packaging standard.');
    var box = $('validationMsg');
    if (!box) return;
    if (!msgs.length) { box.style.display = 'none'; box.innerHTML = ''; return; }
    box.style.display = 'block';
    box.innerHTML = msgs.map(function (m) { return '<div>⚠ ' + m + '</div>'; }).join('');
  }

  /* ---------------- units ---------------- */
  function switchUnit(next, convert) {
    if (convert === undefined) convert = true;
    if (next === unit) return;
    if (convert) {
      var p = getParams();
      unit = next; setStep(); setInputsMm(p);
    } else { unit = next; setStep(); }
    render();
  }

  /* ---------------- exports ---------------- */
  function baseName() {
    var p = getParams();
    var slug = presetName ? presetName.toLowerCase().replace(/[^a-z0-9]+/g, '-') : meta.slug;
    return slug + '-' + Math.round(p.L) + 'x' + Math.round(p.W) + 'x' + Math.round(p.H) + 'mm-dieline';
  }
  function save(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }
  function exportSvgString(opts) {
    var clone = els.svg.cloneNode(true);
    clone.querySelectorAll('[data-export="skip"]').forEach(function (n) { n.remove(); });
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.removeAttribute('id'); clone.removeAttribute('role'); clone.removeAttribute('aria-label'); clone.removeAttribute('style');
    var t = document.createElementNS('http://www.w3.org/2000/svg', 'title');
    t.textContent = meta.name + ' dieline — ' + fmt(getParams().L) + ' × ' + fmt(getParams().W) + ' × ' + fmt(getParams().H) + ' — made with PackDieline';
    clone.insertBefore(t, clone.firstChild);
    if (opts && opts.white) {
      var vb = clone.getAttribute('viewBox').split(' ').map(Number);
      var bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      bg.setAttribute('x', vb[0]); bg.setAttribute('y', vb[1]); bg.setAttribute('width', vb[2]); bg.setAttribute('height', vb[3]); bg.setAttribute('fill', '#fff');
      clone.insertBefore(bg, clone.children[1]);
    }
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(clone);
  }
  function downloadSvg() {
    save(new Blob([exportSvgString()], { type: 'image/svg+xml;charset=utf-8' }), baseName() + '.svg');
    remember();
  }
  function downloadPng() {
    var vb = els.svg.getAttribute('viewBox').split(' ').map(Number);
    var pxPerMm = Math.min(11.81, 4096 / Math.max(vb[2], vb[3]));          // up to 300 dpi
    var svgStr = exportSvgString({ white: true });
    var img = new Image();
    img.onload = function () {
      var c = document.createElement('canvas');
      c.width = Math.round(vb[2] * pxPerMm); c.height = Math.round(vb[3] * pxPerMm);
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(function (b) { save(b, baseName() + '.png'); }, 'image/png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
    remember();
  }
  function downloadPdf() {
    var btn = $('downloadPdf');
    if (!window.jspdf || !window.jspdf.jsPDF) { alert('PDF library is still loading — try again in a moment.'); return; }
    if (window.PackDielineUX) PackDielineUX.setPdfLoading(btn, true);
    setTimeout(function () {
      try {
        var p = getParams();
        var m = Math.max(10, p.bleed + 6);
        var pw = net.totalW + m * 2, ph = net.totalH + m * 2;
        var pdf = new window.jspdf.jsPDF({ orientation: pw >= ph ? 'landscape' : 'portrait', unit: 'mm', format: [pw, ph] });
        pdf.setProperties({ title: meta.name + ' dieline', subject: 'Packaging dieline', creator: 'PackDieline' });
        if (p.showBleed && p.bleed > 0) {
          pdf.setDrawColor(22, 163, 74); pdf.setLineWidth(0.25);
          pdf.rect(m - p.bleed, m - p.bleed, net.totalW + p.bleed * 2, net.totalH + p.bleed * 2);
        }
        pdf.setDrawColor(37, 99, 235); pdf.setLineWidth(0.25); pdf.setLineDashPattern([2.5, 1.8], 0);
        net.creases.forEach(function (c) { pdf.line(c[0] + m, c[1] + m, c[2] + m, c[3] + m); });
        pdf.setLineDashPattern([], 0); pdf.setDrawColor(220, 38, 38); pdf.setLineWidth(0.35);
        net.cutPaths.forEach(function (path) {
          var pts = path.pts, n = pts.length;
          for (var i = 0; i < n - 1; i++) pdf.line(pts[i][0] + m, pts[i][1] + m, pts[i + 1][0] + m, pts[i + 1][1] + m);
          if (path.closed) pdf.line(pts[n - 1][0] + m, pts[n - 1][1] + m, pts[0][0] + m, pts[0][1] + m);
        });
        pdf.save(baseName() + '.pdf');
        remember();
      } finally { if (window.PackDielineUX) PackDielineUX.setPdfLoading(btn, false); }
    }, 30);
  }

  /* ---------------- print artwork export (design studio) ---------------- */
  function artCanvas(maxPx, dpi) {
    var p = getParams(), m = Math.max(0, p.bleed || 0);
    var wMm = net.totalW + m * 2, hMm = net.totalH + m * 2;
    var pxMm = Math.min(dpi / 25.4, maxPx / Math.max(wMm, hMm));
    return { cv: PackDieline3D.renderArtwork(net, pxMm, m), margin: m, wMm: wMm, hMm: hMm, dpi: Math.round(pxMm * 25.4) };
  }
  function downloadArtPng() {
    var a = artCanvas(4096, 300);
    a.cv.toBlob(function (b) { save(b, baseName().replace('-dieline', '') + '-artwork-' + a.dpi + 'dpi.png'); }, 'image/png');
    remember();
  }
  function downloadArtSvg() {
    var a = artCanvas(2400, 150);
    var uri = a.cv.toDataURL('image/jpeg', 0.88);
    var s = exportSvgString();
    var layer = '<g id="art-layer"><image x="' + r3(-a.margin) + '" y="' + r3(-a.margin) + '" width="' + r3(a.wMm) + '" height="' + r3(a.hMm) + '" preserveAspectRatio="none" href="' + uri + '" xlink:href="' + uri + '"/></g>';
    s = s.replace(/<svg /, '<svg xmlns:xlink="http://www.w3.org/1999/xlink" ');
    var i = s.indexOf('<g id="bleed-layer">');
    s = i > -1 ? s.slice(0, i) + layer + s.slice(i) : s.replace('</svg>', layer + '</svg>');
    save(new Blob([s], { type: 'image/svg+xml;charset=utf-8' }), baseName().replace('-dieline', '') + '-artwork-dieline.svg');
    remember();
  }
  function downloadArtPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) { alert('PDF library is still loading. Try again in a moment.'); return; }
    var btn = $('dlArtPdf'); if (btn) { btn.disabled = true; btn.dataset.t = btn.textContent; btn.textContent = 'Building…'; }
    setTimeout(function () {
      try {
        var p = getParams(), m = Math.max(10, p.bleed + 6);
        var a = artCanvas(3600, 300), uri = a.cv.toDataURL('image/jpeg', 0.92);
        var pw = net.totalW + m * 2, ph = net.totalH + m * 2;
        var pdf = new window.jspdf.jsPDF({ orientation: pw >= ph ? 'landscape' : 'portrait', unit: 'mm', format: [pw, ph] });
        pdf.setProperties({ title: meta.name + ' artwork', subject: 'Packaging artwork and dieline', creator: 'PackDieline' });
        var lines = function (bleedBox) {
          if (bleedBox && p.bleed > 0) { pdf.setDrawColor(22, 163, 74); pdf.setLineWidth(0.25); pdf.rect(m - p.bleed, m - p.bleed, net.totalW + p.bleed * 2, net.totalH + p.bleed * 2); }
          pdf.setDrawColor(37, 99, 235); pdf.setLineWidth(0.25); pdf.setLineDashPattern([2.5, 1.8], 0);
          net.creases.forEach(function (c) { pdf.line(c[0] + m, c[1] + m, c[2] + m, c[3] + m); });
          pdf.setLineDashPattern([], 0); pdf.setDrawColor(220, 38, 38); pdf.setLineWidth(0.35);
          net.cutPaths.forEach(function (path) {
            var pts = path.pts, n = pts.length;
            for (var i = 0; i < n - 1; i++) pdf.line(pts[i][0] + m, pts[i][1] + m, pts[i + 1][0] + m, pts[i + 1][1] + m);
            if (path.closed) pdf.line(pts[n - 1][0] + m, pts[n - 1][1] + m, pts[0][0] + m, pts[0][1] + m);
          });
        };
        var place = function () { pdf.addImage(uri, 'JPEG', m - a.margin, m - a.margin, a.wMm, a.hMm, undefined, 'FAST'); };
        place();                                   // page 1: print artwork only
        pdf.setFontSize(7); pdf.setTextColor(120); pdf.text('Page 1: artwork with ' + r3(a.margin) + ' mm bleed (print file). Page 2: proof with cut and crease lines. Page 3: dieline only.', 4, ph - 3);
        pdf.addPage([pw, ph], pw >= ph ? 'landscape' : 'portrait'); place(); lines(true);   // page 2: proof
        pdf.addPage([pw, ph], pw >= ph ? 'landscape' : 'portrait'); lines(true);            // page 3: dieline only
        pdf.save(baseName().replace('-dieline', '') + '-artwork-and-dieline.pdf');
        remember();
      } finally { if (btn) { btn.disabled = false; btn.textContent = btn.dataset.t || 'Print PDF'; } }
    }, 40);
  }
  function dxfLayers() {
    var sel = $('dxfPreset');
    var id = sel ? sel.value : 'standard';
    var pr = PackDielineThickness.getDxfPreset(id);
    return { cut: pr.cut, crease: pr.crease, bleed: pr.bleed };
  }
  function downloadDxf() {
    var p = getParams();
    PackDielineDXF.downloadDXF({ cutPaths: net.cutPaths, creases: net.creases, bleed: p.bleed, totalW: net.totalW, totalH: net.totalH, showBleed: p.showBleed, filename: baseName(), layers: dxfLayers() });
    remember();
  }
  function remember() {
    if (!window.PackDielineUX) return;
    PackDielineUX.saveRecent({ L: els.L.value, W: els.W.value, H: els.H.value, unit: unit, name: presetName || '', style: PAGE.style });
  }

  /* ---------------- events ---------------- */
  FIELDS.concat(['showBleed']).forEach(function (k) {
    var e = els[k]; if (!e) return;
    e.addEventListener('input', function () { if (k === 'L' || k === 'W' || k === 'H') presetName = ''; render(); });
  });
  if (els.btnMm) els.btnMm.addEventListener('click', function () { switchUnit('mm'); });
  if (els.btnIn) els.btnIn.addEventListener('click', function () { switchUnit('in'); });

  var bar = $('presetBar');
  if (bar) bar.addEventListener('click', function (e) {
    var b = e.target.closest('.preset-chip'); if (!b) return;
    presetName = b.dataset.name || '';
    var u = b.dataset.unit || 'mm';
    unit = u; setStep();
    var f = u === 'in' ? 1 : 1;
    els.L.value = b.dataset.l; els.W.value = b.dataset.w; els.H.value = b.dataset.h;
    var d = meta.defaults, k = u === 'in' ? 1 / IN : 1;
    els.bleed.value = +(d.bleed * k).toFixed(2); els.glue.value = +(d.glue * k).toFixed(2); els.tuck.value = +(d.tuck * k).toFixed(2);
    render();
  });
  if (window.PackDielineUX) {
    PackDielineUX.bindKeyboard(downloadSvg);
    PackDielineUX.renderRecentBar();
    PackDielineUX.bindRecentClicks(function (r) {
      presetName = r.name || ''; unit = r.unit || 'mm'; setStep();
      els.L.value = r.L; els.W.value = r.W; els.H.value = r.H; render();
    });
  }
  function on(id, fn) { var e = $(id); if (e) e.addEventListener('click', fn); }
  on('downloadSvg', downloadSvg); on('downloadPdf', downloadPdf); on('downloadDxf', downloadDxf); on('downloadPng', downloadPng);
  on('copyLink', function () {
    var b = $('copyLink'), orig = b.textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(location.href) : Promise.reject()).then(function () {
      b.textContent = 'Link copied ✓'; setTimeout(function () { b.textContent = orig; }, 1600);
    }, function () { window.prompt('Copy this preset link:', location.href); });
  });

  /* board thickness helper */
  if (els.gsm && els.thick) els.gsm.addEventListener('input', function () { els.thick.value = PackDielineThickness.gsmToMm(els.gsm.value); render(); });
  if (els.thick) els.thick.addEventListener('input', render);
  on('btnApplyThickness', function () {
    var p = getParams(), s = PackDielineThickness.suggestFlaps(parseFloat(els.thick.value) || 0.4, p.W, p.L);
    var f = unit === 'in' ? 1 / IN : 1, dp = unit === 'in' ? 2 : 1;
    els.glue.value = +(s.glue * f).toFixed(dp); els.tuck.value = +(s.tuck * f).toFixed(dp);
    set('thicknessNote', s.note + ' Glue ≈ ' + s.glue + ' mm, tuck ≈ ' + s.tuck + ' mm.');
    render();
  });

  /* ---------------- 3D wiring ---------------- */
  function wire3D() {
    var host = $('preview3d');
    var wrap = $('preview3dWrap');
    if (!host) return;
    if (!window.PackDieline3D || !PackDieline3D.supported()) {
      if (wrap) wrap.classList.add('no-webgl');
      host.innerHTML = '<p class="no3d">3D preview needs WebGL, which this browser has disabled. The 2D dieline and all downloads still work.</p>';
      return;
    }
    PackDieline3D.mount(host);
    var range = $('foldRange'), play = $('btnPlay');
    PackDieline3D.onProgress(function (t) { if (range && document.activeElement !== range) range.value = Math.round(t * 100); if (play) play.textContent = (PackDieline3D.state().playing ? '❚❚ Pause' : (t >= 0.995 ? '↺ Unfold' : '▶ Fold')); updFoldLabel(t); });
    PackDieline3D.onDone(function () { if (play) play.textContent = '↺ Unfold'; });
    function updFoldLabel(t) { var l = $('foldLabel'); if (l) l.textContent = t < 0.02 ? 'Flat dieline' : (t > 0.98 ? 'Folded box' : Math.round(t * 100) + '% folded'); }
    if (range) range.addEventListener('input', function () { PackDieline3D.setFold(range.value / 100, false); });
    if (play) play.addEventListener('click', function () {
      var s = PackDieline3D.state();
      if (s.playing) { PackDieline3D.pause(); play.textContent = '▶ Fold'; }
      else if (s.t >= 0.995) { PackDieline3D.setFold(0, false); play.textContent = '▶ Fold'; }
      else { PackDieline3D.play(); play.textContent = '❚❚ Pause'; }
    });
    var col = $('boxColor');
    if (col) col.addEventListener('input', function () { PackDieline3D.setColor(col.value); });
    document.querySelectorAll('[data-swatch]').forEach(function (b) {
      b.addEventListener('click', function () { PackDieline3D.setColor(b.dataset.swatch); if (col) col.value = b.dataset.swatch; });
    });
    var lab = $('toggleLabels'); if (lab) lab.addEventListener('change', function () { PackDieline3D.setLabels(lab.checked); });
    var spin = $('toggleSpin'); if (spin) spin.addEventListener('change', function () { PackDieline3D.setSpin(spin.checked); });
    /* ---- design studio ---- */
    var STORE = 'pd-design-v1', saveT = null;
    function persist() {
      clearTimeout(saveT);
      saveT = setTimeout(function () { try { localStorage.setItem(STORE, JSON.stringify(PackDieline3D.getDesign())); } catch (e) {} }, 400);
    }
    function sync(d) {
      document.querySelectorAll('[data-d]').forEach(function (el) {
        var v = d[el.dataset.d]; if (v === undefined) return;
        if (el.type === 'checkbox') el.checked = !!v;
        else if (el.type === 'color') { if (v) el.value = v; }
        else el.value = v;
      });
      if (col && d.color) col.value = d.color;
      var o = $('oSize'); if (o) o.textContent = (d.size || 100) + '%';
    }
    document.querySelectorAll('[data-d]').forEach(function (el) {
      var ev = (el.tagName === 'SELECT' || el.type === 'checkbox') ? 'change' : 'input';
      el.addEventListener(ev, function () {
        var v = el.type === 'checkbox' ? el.checked : (el.type === 'range' ? Number(el.value) : el.value);
        var o = {}; o[el.dataset.d] = v; PackDieline3D.setDesign(o);
        if (el.dataset.d === 'size') { var os = $('oSize'); if (os) os.textContent = v + '%'; }
        persist();
      });
    });
    document.querySelectorAll('[data-clear]').forEach(function (b) {
      b.addEventListener('click', function () { var o = {}; o[b.dataset.clear] = ''; PackDieline3D.setDesign(o); persist(); });
    });
    document.querySelectorAll('[data-dpreset]').forEach(function (b) {
      b.addEventListener('click', function () { sync(PackDieline3D.applyPreset(b.dataset.dpreset)); persist(); });
    });
    on('dlArtPng', downloadArtPng); on('dlArtSvg', downloadArtSvg); on('dlArtPdf', downloadArtPdf);
    on('dReset', function () {
      var D = window.PackDielineDesign; if (!D) return;
      PackDieline3D.setDesign(JSON.parse(JSON.stringify(D.DEFAULTS))); sync(D.DEFAULTS); PackDieline3D.setArtwork(null); PackDieline3D.setLogo(null);
      var c1 = $('clearArt'), c2 = $('clearLogo'); if (c1) c1.style.display = 'none'; if (c2) c2.style.display = 'none'; persist();
    });
    var logoF = $('logoFile');
    if (logoF) logoF.addEventListener('change', function () {
      var f = logoF.files && logoF.files[0]; if (!f) return;
      if (!/^image\//.test(f.type)) { alert('Please choose a PNG or JPG image.'); return; }
      var url = URL.createObjectURL(f), img = new Image();
      img.onload = function () { PackDieline3D.setLogo(img); URL.revokeObjectURL(url); var c = $('clearLogo'); if (c) c.style.display = ''; };
      img.src = url;
    });
    on('clearLogo', function () { PackDieline3D.setLogo(null); if (logoF) logoF.value = ''; $('clearLogo').style.display = 'none'; });
    try { var saved = JSON.parse(localStorage.getItem(STORE) || 'null'); if (saved) { PackDieline3D.setDesign(saved); } } catch (e) {}
    sync(PackDieline3D.getDesign());
    var file = $('artFile');
    if (file) file.addEventListener('change', function () {
      var f = file.files && file.files[0]; if (!f) return;
      if (!/^image\//.test(f.type)) { alert('Please choose a PNG or JPG image.'); return; }
      var url = URL.createObjectURL(f), img = new Image();
      img.onload = function () { PackDieline3D.setArtwork(img); URL.revokeObjectURL(url); var c = $('clearArt'); if (c) c.style.display = ''; };
      img.src = url;
    });
    on('clearArt', function () { PackDieline3D.setArtwork(null); if (file) file.value = ''; $('clearArt').style.display = 'none'; });
    document.querySelectorAll('[data-view]').forEach(function (b) { b.addEventListener('click', function () { PackDieline3D.view(b.dataset.view); }); });
    on('snap3d', function () {
      var a = document.createElement('a'); a.href = PackDieline3D.snapshot(); a.download = baseName().replace('-dieline', '') + '-3d-preview.png'; a.click();
    });
    PackDieline3D.update(net);
    PackDieline3D.setFold(1, true);
    updFoldLabel(1);
  }

  /* ---------------- boot ---------------- */
  readUrl();
  setStep();
  render();
  var boot = function () { wire3D(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
