/**
 * Foldmock studio controller — shared by every generator page.
 * Reads window.PD_PAGE = { style, meta, styles } (written by the site builder).
 * Drives: parameters, live SVG dieline (with artwork), 3D fold preview, layers, scene options,
 * structure picker and all exports (SVG / PDF / DXF / PNG / artwork / video).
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
  var view = '3d';
  var zoom = 1;
  var lastSheet = null;
  var P3 = function () { return window.PackDieline3D; };

  function $(id) { return document.getElementById(id); }
  function on(id, fn, ev) { var e = $(id); if (e) e.addEventListener(ev || 'click', fn); return e; }
  function set(id, txt) { var e = $(id); if (e) e.textContent = txt; }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }

  var els = {
    L: $('length'), W: $('width'), H: $('height'), bleed: $('bleed'), glue: $('glueFlap'), tuck: $('tuckFlap'),
    showBleed: $('showBleed'), svg: $('previewSvg'), btnMm: $('btnMm'), btnIn: $('btnIn'),
    thick: $('boardThick'), gsm: $('gsmHint'), title: $('pageTitle'),
    winOn: $('winOn'), winW: $('winW'), winH: $('winH'), sizeMode: $('sizeMode'),
    dims: $('showDims'), names: $('showNames')
  };
  if (!els.svg || !els.L) return;
  var FIELDS = ['L', 'W', 'H', 'bleed', 'glue', 'tuck'];

  /* ---------------- parameters ---------------- */
  function num(el, fallback) { var v = parseFloat(el && el.value); return isFinite(v) ? v : fallback; }
  function getParams() {
    var f = unit === 'in' ? IN : 1, d = meta.defaults, mins = meta.mins || { L: 10, W: 10, H: 10 };
    var t = Math.max(0.2, num(els.thick, 0.4));
    var p = {
      L: Math.max(mins.L, num(els.L, d.L / f) * f),
      W: Math.max(mins.W || 0, num(els.W, d.W / f) * f),
      H: Math.max(mins.H, num(els.H, d.H / f) * f),
      bleed: Math.max(0, num(els.bleed, d.bleed / f) * f),
      glue: Math.max(3, num(els.glue, d.glue / f) * f),
      tuck: Math.max(5, num(els.tuck, d.tuck / f) * f),
      thickness: t,
      showBleed: els.showBleed ? els.showBleed.checked : true
    };
    if (meta.window && els.winOn && els.winOn.checked) { p.winW = num(els.winW, 50); p.winH = num(els.winH, 40); }
    p.outer = !!(meta.sizeMode && els.sizeMode && els.sizeMode.value === 'outer');
    return p;
  }
  /* parameters handed to the geometry engine (outside size → inside size) */
  function coreParams(p) {
    var c = Object.assign({}, p);
    if (p.outer) { c.L = Math.max(5, p.L - 2 * p.thickness); c.W = Math.max(5, p.W - 2 * p.thickness); c.H = Math.max(5, p.H - 2 * p.thickness); }
    return c;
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

  /* ---------------- URL / share ---------------- */
  function query() {
    var q = new URLSearchParams();
    q.set('L', els.L.value); q.set('W', els.W.value); q.set('H', els.H.value);
    q.set('unit', unit);
    q.set('bleed', els.bleed.value); q.set('glue', els.glue.value); q.set('tuck', els.tuck.value);
    if (presetName) q.set('name', presetName.replace(/\s+/g, '-'));
    if (meta.window && els.winOn && els.winOn.checked) { q.set('win', '1'); q.set('winW', els.winW.value); q.set('winH', els.winH.value); }
    return q;
  }
  function writeUrl() {
    try { history.replaceState({}, '', location.pathname + '?' + query().toString() + location.hash); } catch (e) { /* file:// */ }
  }
  function readUrl() {
    var q = new URLSearchParams(location.search);
    var u = q.get('unit');
    if (u === 'in' || u === 'mm') {
      unit = u; setStep();
      if (u === 'in') setInputsMm(Object.assign({}, meta.defaults, { bleed: 3 }));
    }
    ['L', 'W', 'H', 'bleed', 'glue', 'tuck'].forEach(function (k) {
      var v = q.get(k);
      if (v !== null && v !== '' && isFinite(parseFloat(v)) && els[k]) els[k].value = v;
    });
    if (q.get('win') === '1' && els.winOn) { els.winOn.checked = true; if (q.get('winW')) els.winW.value = q.get('winW'); if (q.get('winH')) els.winH.value = q.get('winH'); }
    if (q.get('name')) presetName = q.get('name').replace(/-/g, ' ');
  }
  function shareUrl() {
    var d = {};
    try { d = { d: P3() ? P3().getDesign() : {}, l: P3() ? P3().getLayers().filter(function (L) { return L.type === 'text'; }) : [] }; } catch (e) { /* no 3D */ }
    var hash = '';
    try { hash = '#d=' + btoa(unescape(encodeURIComponent(JSON.stringify(d)))); } catch (e) { hash = ''; }
    return location.origin + location.pathname + '?' + query().toString() + hash;
  }
  function readHash() {
    var m = /[#&]d=([^&]+)/.exec(location.hash || '');
    if (!m) return null;
    try { return JSON.parse(decodeURIComponent(escape(atob(m[1])))); } catch (e) { return null; }
  }

  /* ---------------- render 2D ---------------- */
  function render() {
    var p = getParams();
    net = PackDielineCore.build(PAGE.style, coreParams(p));
    var showDims = els.dims && els.dims.checked;
    var pad = Math.max(8, p.bleed + 6) + (showDims ? 11 : 0);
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
    var polys = net.panels.map(function (pn) {
      return 'M ' + pn.poly.map(function (q) { return r3(q[0]) + ' ' + r3(q[1]); }).join(' L ') + ' Z';
    }).join(' ');
    var holes = net.panels.map(function (pn) {
      return (pn.holes || []).map(function (h) { return 'M ' + h.map(function (q) { return r3(q[0]) + ' ' + r3(q[1]); }).join(' L ') + ' Z'; }).join(' ');
    }).join(' ');
    var fill = '<g id="paper-layer" data-export="skip"><defs><clipPath id="sheetClip"><path clip-rule="evenodd" d="' + polys + ' ' + holes + '"/></clipPath></defs>' +
      '<path fill-rule="evenodd" d="' + polys + ' ' + holes + '" fill="#ffffff" stroke="none"/>' +
      '<image id="artImage" x="0" y="0" width="' + r3(net.totalW) + '" height="' + r3(net.totalH) + '" preserveAspectRatio="none" clip-path="url(#sheetClip)" style="display:none"/></g>';
    var dim = '', nm = '';
    if (showDims) {
      var fs = Math.max(2.6, Math.min(5, net.totalW / 40)), ty = -pad + 6, lx = -pad + 6, c = '#64748b';
      dim = '<g id="dim-layer" data-export="skip" stroke="' + c + '" stroke-width="0.35" fill="' + c + '" font-family="Inter,system-ui,sans-serif" font-size="' + fs + '">' +
        '<line x1="0" y1="' + ty + '" x2="' + r3(net.totalW) + '" y2="' + ty + '"/><line x1="0" y1="' + (ty - 2) + '" x2="0" y2="' + (ty + 2) + '"/><line x1="' + r3(net.totalW) + '" y1="' + (ty - 2) + '" x2="' + r3(net.totalW) + '" y2="' + (ty + 2) + '"/>' +
        '<text x="' + r3(net.totalW / 2) + '" y="' + (ty - 1.6) + '" text-anchor="middle" stroke="none">' + fmt(net.totalW) + '</text>' +
        '<line x1="' + lx + '" y1="0" x2="' + lx + '" y2="' + r3(net.totalH) + '"/><line x1="' + (lx - 2) + '" y1="0" x2="' + (lx + 2) + '" y2="0"/><line x1="' + (lx - 2) + '" y1="' + r3(net.totalH) + '" x2="' + (lx + 2) + '" y2="' + r3(net.totalH) + '"/>' +
        '<text transform="translate(' + (lx - 1.6) + ' ' + r3(net.totalH / 2) + ') rotate(-90)" text-anchor="middle" stroke="none">' + fmt(net.totalH) + '</text></g>';
    }
    if (els.names && els.names.checked) {
      var s2 = Math.max(2.2, Math.min(4.2, net.totalW / 55));
      nm = '<g id="name-layer" data-export="skip" fill="#475569" font-family="Inter,system-ui,sans-serif" font-size="' + s2 + '" text-anchor="middle" opacity=".8">' + net.panels.filter(function (pn) { return pn.label && pn.poly.length > 2; }).map(function (pn) {
        var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        pn.poly.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
        if ((x1 - x0) * (y1 - y0) < 220) return '';
        return '<text x="' + r3((x0 + x1) / 2) + '" y="' + r3((y0 + y1) / 2 + s2 / 3) + '" paint-order="stroke" stroke="#fff" stroke-width="0.8">' + esc(pn.label) + '</text>';
      }).join('') + '</g>';
    }
    els.svg.innerHTML = fill + '<g id="bleed-layer">' + bleed + '</g><g id="crease-layer">' + crease + '</g>' +
      '<g id="cut-layer"><path d="' + dCut + '" fill="none" stroke="#dc2626" stroke-width="0.55" stroke-linejoin="round" /></g>' + dim + nm;

    var fw = fmt(net.totalW + (p.showBleed ? p.bleed * 2 : 0)), fh = fmt(net.totalH + (p.showBleed ? p.bleed * 2 : 0));
    set('statW', fw); set('statH', fh);
    set('specLWH', fmt(p.L) + ' × ' + fmt(p.W) + ' × ' + fmt(p.H));
    set('specFlat', fw + ' × ' + fh);
    set('specFlaps', fmt(p.glue) + ' / ' + fmt(p.tuck));
    set('specArea', ((net.totalW + 2 * p.bleed) * (net.totalH + 2 * p.bleed) / 100).toFixed(0) + ' cm²');
    sheetFit(net.totalW + 2 * p.bleed, net.totalH + 2 * p.bleed);
    applyZoom();
    var fb = $('foldBar'); if (fb) fb.hidden = !(net.panels.length > 1 || net.warped);

    validate(p);
    updateTitle();
    writeUrl();
    if (P3() && P3().supported()) { P3().update(net); fillPanels(); }
    apply2dArt();
  }

  function apply2dArt() {
    var im = $('artImage');
    if (!im || !lastSheet) return;
    var sa = $('showArt'); if (sa && !sa.checked) { im.style.display = 'none'; return; }
    try { im.setAttribute('href', lastSheet.toDataURL('image/jpeg', 0.84)); im.style.display = ''; } catch (e) { /* tainted */ }
  }

  function sheetFit(w, h) {
    var e = $('sheetFit'); if (!e) return;
    var sheets = [['A4', 297, 210], ['A3', 420, 297], ['Letter', 279.4, 215.9], ['Tabloid', 431.8, 279.4], ['A2', 594, 420]];
    var fit = null;
    for (var i = 0; i < sheets.length; i++) { var s = sheets[i]; if ((w <= s[1] && h <= s[2]) || (h <= s[1] && w <= s[2])) { fit = s[0]; break; } }
    e.textContent = fit ? 'Fits on ' + fit : 'Larger than A2: plan a wide-format print';
  }
  function updateTitle() {
    var nm = presetName ? presetName + ' ' : '';
    if (els.title) els.title.textContent = nm + meta.h1;
    document.title = nm ? ('Free ' + presetName + ' ' + meta.name + ' Template (SVG, PDF, DXF) | Foldmock') : meta.title;
  }
  function validate(p) {
    var msgs = (net.warnings || []).slice();
    if (p.L > 1500 || p.W > 1500 || p.H > 1500) msgs.push('Very large dimensions. Check the unit toggle (mm vs inches).');
    if (unit === 'mm' && p.bleed > 10) msgs.push('Bleed above 10 mm is unusual; 3 mm is the packaging standard.');
    var box = $('validationMsg'); if (!box) return;
    if (!msgs.length) { box.style.display = 'none'; box.innerHTML = ''; return; }
    box.style.display = 'block';
    box.innerHTML = msgs.map(function (m) { return '<div>⚠ ' + esc(m) + '</div>'; }).join('');
  }
  function switchUnit(next) {
    if (next === unit) return;
    var p = getParams(); unit = next; setStep(); setInputsMm(p); render();
  }

  /* ---------------- 2D zoom + direct layer editing ---------------- */
  function applyZoom() {
    els.svg.style.width = (zoom * 100) + '%'; els.svg.style.height = 'auto';
    els.svg.style.maxWidth = zoom > 1 ? 'none' : '100%';
    set('zoomLabel', Math.round(zoom * 100) + '%');
  }
  function svgPt(e) {
    var pt = els.svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    var m = els.svg.getScreenCTM(); if (!m) return null;
    return pt.matrixTransform(m.inverse());
  }
  (function bind2d() {
    var down = false;
    els.svg.addEventListener('pointerdown', function (e) {
      if (!P3() || !P3().supported()) return;
      var q = svgPt(e); if (!q) return;
      if (P3().sheetDown(q.x, q.y)) { down = true; els.svg.setPointerCapture(e.pointerId); e.preventDefault(); }
    });
    els.svg.addEventListener('pointermove', function (e) { if (!down) return; var q = svgPt(e); if (q) P3().sheetMove(q.x, q.y); });
    function up() { if (down) { down = false; P3().sheetUp(); } }
    els.svg.addEventListener('pointerup', up); els.svg.addEventListener('pointercancel', up);
  })();

  /* ---------------- exports ---------------- */
  function baseName() {
    var p = getParams();
    var slug = presetName ? presetName.toLowerCase().replace(/[^a-z0-9]+/g, '-') : meta.slug;
    return slug + '-' + [p.L, p.W, p.H].map(Math.round).filter(function (v) { return v > 0; }).join('x') + 'mm-dieline';
  }
  function plain() { return baseName().replace('-dieline', ''); }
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
    ['id', 'role', 'aria-label', 'style'].forEach(function (a) { clone.removeAttribute(a); });
    var vb = clone.getAttribute('viewBox').split(' ').map(Number), p = getParams(), m = Math.max(8, p.bleed + 6);
    clone.setAttribute('viewBox', [-m, -m, net.totalW + m * 2, net.totalH + m * 2].map(r3).join(' '));
    clone.setAttribute('width', r3(net.totalW + m * 2) + 'mm'); clone.setAttribute('height', r3(net.totalH + m * 2) + 'mm');
    var t = document.createElementNS('http://www.w3.org/2000/svg', 'title');
    t.textContent = meta.name + ' dieline: ' + fmt(p.L) + ' × ' + fmt(p.W) + ' × ' + fmt(p.H) + ', made with Foldmock';
    clone.insertBefore(t, clone.firstChild);
    if (opts && opts.white) {
      var vv = clone.getAttribute('viewBox').split(' ').map(Number);
      var bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      bg.setAttribute('x', vv[0]); bg.setAttribute('y', vv[1]); bg.setAttribute('width', vv[2]); bg.setAttribute('height', vv[3]); bg.setAttribute('fill', '#fff');
      clone.insertBefore(bg, clone.children[1]);
    }
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(clone);
  }
  function downloadSvg() { save(new Blob([exportSvgString()], { type: 'image/svg+xml;charset=utf-8' }), baseName() + '.svg'); remember(); }
  function downloadPng() {
    var p = getParams(), m = Math.max(8, p.bleed + 6), w = net.totalW + m * 2, h = net.totalH + m * 2;
    var pxPerMm = Math.min(11.81, 4096 / Math.max(w, h));
    var img = new Image();
    img.onload = function () {
      var c = document.createElement('canvas');
      c.width = Math.round(w * pxPerMm); c.height = Math.round(h * pxPerMm);
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(function (b) { save(b, baseName() + '.png'); }, 'image/png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(exportSvgString({ white: true }));
    remember();
  }
  function pdfLines(pdf, m, p, bleedBox) {
    if (bleedBox && p.bleed > 0) { pdf.setDrawColor(22, 163, 74); pdf.setLineWidth(0.25); pdf.rect(m - p.bleed, m - p.bleed, net.totalW + p.bleed * 2, net.totalH + p.bleed * 2); }
    pdf.setDrawColor(37, 99, 235); pdf.setLineWidth(0.25); pdf.setLineDashPattern([2.5, 1.8], 0);
    net.creases.forEach(function (c) { pdf.line(c[0] + m, c[1] + m, c[2] + m, c[3] + m); });
    pdf.setLineDashPattern([], 0); pdf.setDrawColor(220, 38, 38); pdf.setLineWidth(0.35);
    net.cutPaths.forEach(function (path) {
      var pts = path.pts, n = pts.length;
      for (var i = 0; i < n - 1; i++) pdf.line(pts[i][0] + m, pts[i][1] + m, pts[i + 1][0] + m, pts[i + 1][1] + m);
      if (path.closed) pdf.line(pts[n - 1][0] + m, pts[n - 1][1] + m, pts[0][0] + m, pts[0][1] + m);
    });
  }
  function downloadPdf() {
    var btn = $('downloadPdf');
    if (!window.jspdf || !window.jspdf.jsPDF) { alert('PDF library is still loading. Try again in a moment.'); return; }
    if (window.PackDielineUX) PackDielineUX.setPdfLoading(btn, true);
    setTimeout(function () {
      try {
        var p = getParams(), m = Math.max(10, p.bleed + 6), pw = net.totalW + m * 2, ph = net.totalH + m * 2;
        var pdf = new window.jspdf.jsPDF({ orientation: pw >= ph ? 'landscape' : 'portrait', unit: 'mm', format: [pw, ph] });
        pdf.setProperties({ title: meta.name + ' dieline', subject: 'Packaging dieline', creator: 'Foldmock' });
        pdfLines(pdf, m, p, true);
        pdf.save(baseName() + '.pdf'); remember();
      } finally { if (window.PackDielineUX) PackDielineUX.setPdfLoading(btn, false); }
    }, 30);
  }
  function artCanvas(maxPx, dpi, inside) {
    var p = getParams(), m = Math.max(0, p.bleed || 0);
    var wMm = net.totalW + m * 2, hMm = net.totalH + m * 2;
    var pxMm = Math.min(dpi / 25.4, maxPx / Math.max(wMm, hMm));
    return { cv: inside ? P3().renderInside(net, pxMm, m) : P3().renderArtwork(net, pxMm, m), margin: m, wMm: wMm, hMm: hMm, dpi: Math.round(pxMm * 25.4) };
  }
  function downloadArtPng() {
    var a = artCanvas(4096, 300);
    a.cv.toBlob(function (b) { save(b, plain() + '-artwork-' + a.dpi + 'dpi.png'); }, 'image/png'); remember();
    if (P3().hasInside()) { var b2 = artCanvas(4096, 300, true); b2.cv.toBlob(function (b) { save(b, plain() + '-inside-mirrored-' + b2.dpi + 'dpi.png'); }, 'image/png'); }
  }
  function downloadArtSvg() {
    var a = artCanvas(2400, 150), uri = a.cv.toDataURL('image/jpeg', 0.88), s = exportSvgString();
    var layer = '<g id="art-layer"><image x="' + r3(-a.margin) + '" y="' + r3(-a.margin) + '" width="' + r3(a.wMm) + '" height="' + r3(a.hMm) + '" preserveAspectRatio="none" href="' + uri + '" xlink:href="' + uri + '"/></g>';
    s = s.replace(/<svg /, '<svg xmlns:xlink="http://www.w3.org/1999/xlink" ');
    var i = s.indexOf('<g id="bleed-layer">');
    s = i > -1 ? s.slice(0, i) + layer + s.slice(i) : s.replace('</svg>', layer + '</svg>');
    save(new Blob([s], { type: 'image/svg+xml;charset=utf-8' }), plain() + '-artwork-dieline.svg'); remember();
  }

  function downloadArtCmyk() {
    if (!window.PackDielineCMYK) { alert('CMYK module is still loading. Try again in a moment.'); return; }
    var btn = $('dlArtCmyk'); if (btn) { btn.disabled = true; btn.dataset.t = btn.textContent; btn.textContent = 'Building…'; }
    setTimeout(function () {
      var p = getParams(), m = Math.max(10, p.bleed + 6);
      var art = artCanvas(3600, 300), ins = P3().hasInside() ? artCanvas(3600, 300, true) : null;
      window.PackDielineCMYK.makePdf({ net: net, margin: m, bleed: art.margin, art: art, inside: ins, title: plain() + ' CMYK' })
        .then(function (blob) { save(blob, plain() + '-print-cmyk.pdf'); remember(); })
        .catch(function (e) { alert('CMYK export failed: ' + e.message); })
        .then(function () { if (btn) { btn.disabled = false; btn.textContent = btn.dataset.t || 'Print PDF (CMYK)'; } });
    }, 40);
  }
  function downloadArtPdf() {
    if (!window.jspdf || !window.jspdf.jsPDF) { alert('PDF library is still loading. Try again in a moment.'); return; }
    var btn = $('dlArtPdf'); if (btn) { btn.disabled = true; btn.dataset.t = btn.textContent; btn.textContent = 'Building…'; }
    setTimeout(function () {
      try {
        var p = getParams(), m = Math.max(10, p.bleed + 6);
        var a = artCanvas(3600, 300), uri = a.cv.toDataURL('image/jpeg', 0.92);
        var pw = net.totalW + m * 2, ph = net.totalH + m * 2, orient = pw >= ph ? 'landscape' : 'portrait';
        var pdf = new window.jspdf.jsPDF({ orientation: orient, unit: 'mm', format: [pw, ph] });
        pdf.setProperties({ title: meta.name + ' artwork', subject: 'Packaging artwork and dieline', creator: 'Foldmock' });
        var place = function (u) { pdf.addImage(u, 'JPEG', m - a.margin, m - a.margin, a.wMm, a.hMm, undefined, 'FAST'); };
        place(uri);
        pdf.setFontSize(7); pdf.setTextColor(120);
        pdf.text('Page 1: artwork with ' + r3(a.margin) + ' mm bleed (print file). Page 2: proof with cut and crease lines. Page 3: dieline only.' + (P3().hasInside() ? ' Page 4: inside print, mirrored for flipping the sheet.' : ''), 4, ph - 3);
        pdf.addPage([pw, ph], orient); place(uri); pdfLines(pdf, m, p, true);
        pdf.addPage([pw, ph], orient); pdfLines(pdf, m, p, true);
        if (P3().hasInside()) { var b = artCanvas(3600, 300, true); pdf.addPage([pw, ph], orient); pdf.addImage(b.cv.toDataURL('image/jpeg', 0.92), 'JPEG', m - b.margin, m - b.margin, b.wMm, b.hMm, undefined, 'FAST'); }
        pdf.save(plain() + '-artwork-and-dieline.pdf'); remember();
      } finally { if (btn) { btn.disabled = false; btn.textContent = btn.dataset.t || 'Print PDF'; } }
    }, 40);
  }
  function dxfLayers() {
    var sel = $('dxfPreset'), pr = PackDielineThickness.getDxfPreset(sel ? sel.value : 'standard');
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
  /* 3D image at a chosen size */
  function download3dImage() {
    var sel = $('imgSize'), v = sel ? sel.value : 'cur', tr = $('imgTransparent');
    var dim = { cur: null, '1080': [1080, 1080], '2048': [2048, 2048], '1920': [1920, 1080], '1080x1350': [1080, 1350], '4k': [3840, 2160] }[v];
    var bg = tr && tr.checked ? 'transparent' : (sceneBg === 'transparent' ? '#ffffff' : sceneBg);
    var url = dim ? P3().snapshot(dim[0], dim[1], { bg: bg }) : P3().snapshot();
    var a = document.createElement('a'); a.href = url; a.download = plain() + '-3d-' + (v === 'cur' ? 'preview' : v) + '.png'; a.click();
  }
  function recordVideo() {
    var b = $('btnVideo'), st = $('videoNote'); if (!b) return;
    setView('3d');
    b.disabled = true; var t0 = b.textContent; b.textContent = 'Recording…';
    var mode = $('videoMode') ? $('videoMode').value : 'spin';
    P3().recordVideo({ mode: mode, seconds: 6 }).then(function (r) {
      save(r.blob, plain() + '-3d-' + mode + '.' + r.ext);
      if (st) st.textContent = 'Saved as .' + r.ext + (r.ext === 'webm' ? ' (this browser records WebM; most editors and sites accept it).' : '.');
    }, function (e) { if (st) st.textContent = e.message; }).then(function () { b.disabled = false; b.textContent = t0; });
  }

  /* ---------------- events: model tab ---------------- */
  FIELDS.concat(['showBleed']).forEach(function (k) {
    var e = els[k]; if (!e) return;
    e.addEventListener('input', function () { if (k === 'L' || k === 'W' || k === 'H') presetName = ''; render(); });
  });
  ['winOn', 'winW', 'winH', 'sizeMode', 'dims', 'names'].forEach(function (k) { if (els[k]) els[k].addEventListener(k === 'sizeMode' ? 'change' : 'input', function () { var wp = $('winPanel'); if (wp) wp.classList.toggle('off', !(els.winOn && els.winOn.checked)); render(); }); });
  if (els.btnMm) els.btnMm.addEventListener('click', function () { switchUnit('mm'); });
  if (els.btnIn) els.btnIn.addEventListener('click', function () { switchUnit('in'); });

  var bar = $('presetBar');
  if (bar) bar.addEventListener('click', function (e) {
    var b = e.target.closest('.preset-chip'); if (!b) return;
    presetName = b.dataset.name || '';
    unit = b.dataset.unit || 'mm'; setStep();
    els.L.value = b.dataset.l; els.W.value = b.dataset.w; els.H.value = b.dataset.h;
    var d = meta.defaults, k = unit === 'in' ? 1 / IN : 1;
    els.bleed.value = +(d.bleed * k).toFixed(2); els.glue.value = +(d.glue * k).toFixed(2); els.tuck.value = +(d.tuck * k).toFixed(2);
    render();
  });
  if (window.PackDielineUX) {
    PackDielineUX.bindKeyboard(downloadSvg);
    PackDielineUX.renderRecentBar();
    PackDielineUX.bindRecentClicks(function (r) { presetName = r.name || ''; unit = r.unit || 'mm'; setStep(); els.L.value = r.L; els.W.value = r.W; els.H.value = r.H; render(); });
  }
  on('downloadSvg', downloadSvg); on('downloadPdf', downloadPdf); on('downloadDxf', downloadDxf); on('downloadPng', downloadPng);
  on('dlArtPng', downloadArtPng); on('dlArtSvg', downloadArtSvg); on('dlArtPdf', downloadArtPdf);
  on('dlArtCmyk', downloadArtCmyk);
  on('dl3d', download3dImage); on('btnVideo', recordVideo);
  ['copyLink', 'copyLink2'].forEach(function (id) {
    on(id, function () {
      var b = $(id), orig = b.textContent, u = shareUrl();
      (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () {
        b.textContent = 'Link copied ✓'; setTimeout(function () { b.textContent = orig; }, 1600);
      }, function () { window.prompt('Copy this link:', u); });
    });
  });
  var BOARDS = { paper: [0.4, 300], card350: [0.45, 350], e: [1.5, 0], b: [3, 0], kraft: [0.5, 300], rigid: [2, 0] };
  on('boardStock', function () {
    var v = BOARDS[$('boardStock').value]; if (!v) return;
    els.thick.value = v[0]; if (els.gsm && v[1]) els.gsm.value = v[1];
    render();
  }, 'change');
  if (els.gsm && els.thick) els.gsm.addEventListener('input', function () { els.thick.value = PackDielineThickness.gsmToMm(els.gsm.value); render(); });
  if (els.thick) els.thick.addEventListener('input', render);
  on('btnApplyThickness', function () {
    var p = getParams(), s = PackDielineThickness.suggestFlaps(parseFloat(els.thick.value) || 0.4, p.W, p.L);
    var f = unit === 'in' ? 1 / IN : 1, dp = unit === 'in' ? 2 : 1;
    els.glue.value = +(s.glue * f).toFixed(dp); els.tuck.value = +(s.tuck * f).toFixed(dp);
    set('thicknessNote', s.note + ' Glue ≈ ' + s.glue + ' mm, tuck ≈ ' + s.tuck + ' mm.');
    render();
  });
  meta.hide.forEach(function (k) { var w = $('fw_' + k); if (w) w.hidden = true; });

  /* ---------------- tabs + view switch ---------------- */
  function setTab(name) {
    document.querySelectorAll('.sa-tabs button').forEach(function (b) { var on = b.dataset.tab === name; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    document.querySelectorAll('.sa-pane').forEach(function (p) { p.hidden = p.dataset.pane !== name; });
    lsSet('pd-tab', name);
  }
  document.querySelectorAll('.sa-tabs button').forEach(function (b) { b.addEventListener('click', function () { setTab(b.dataset.tab); }); });
  function setView(v) {
    view = v;
    var st = $('stage'); if (st) st.dataset.view = v;
    document.querySelectorAll('.seg button').forEach(function (b) { b.classList.toggle('on', b.dataset.view === v); b.setAttribute('aria-pressed', b.dataset.view === v); });
    document.querySelectorAll('[data-only]').forEach(function (e) { e.hidden = e.dataset.only !== v; });
    if (v === '2d') apply2dArt();
    window.dispatchEvent(new Event('resize'));
  }
  document.querySelectorAll('.seg button').forEach(function (b) { b.addEventListener('click', function () { setView(b.dataset.view); }); });
  on('zoomIn', function () { zoom = Math.min(5, zoom * 1.25); applyZoom(); });
  on('zoomOut', function () { zoom = Math.max(0.5, zoom / 1.25); applyZoom(); });
  on('zoomFit', function () { zoom = 1; applyZoom(); });

  /* ---------------- structure picker ---------------- */
  (function picker() {
    var box = $('picker'), list = $('pickList'), q = $('pickSearch'), cats = $('pickCats'), cur = 'all';
    if (!box || !PAGE.styles) return;
    function draw() {
      var term = (q.value || '').toLowerCase().trim(), n = 0;
      list.innerHTML = PAGE.styles.filter(function (s) {
        return (cur === 'all' || s.c === cur) && (!term || (s.n + ' ' + s.kw + ' ' + s.k).toLowerCase().indexOf(term) > -1);
      }).map(function (s) {
        n++;
        return '<a class="pick-card' + (s.k === PAGE.style ? ' on' : '') + '" href="' + s.p + location.search + '"><img src="' + s.i + '" alt="" width="64" height="64" loading="lazy"><b>' + esc(s.n) + '</b><small>' + esc(s.b) + '</small></a>';
      }).join('') || '<p class="muted">No structure matches. Try “box”, “label”, “cup” or “card”.</p>';
      set('pickCount', n + ' structure' + (n === 1 ? '' : 's'));
    }
    function open() { box.hidden = false; document.body.classList.add('modal-open'); draw(); setTimeout(function () { q.focus(); }, 30); }
    function close() { box.hidden = true; document.body.classList.remove('modal-open'); }
    on('openPicker', open); on('closePicker', close);
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !box.hidden) close(); });
    q.addEventListener('input', draw);
    cats.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; cur = b.dataset.c;
      cats.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); draw();
    });
  })();

  /* ---------------- 3D wiring ---------------- */
  var sceneBg = 'transparent';
  function fillPanels() {
    var sel = $('layerPanel'); if (!sel || !P3()) return;
    var cur = sel.value;
    sel.innerHTML = P3().panels().map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.label) + (/^P\d|^[A-Z]{1,3}\d?$/.test(p.id) ? ' (' + esc(p.id) + ')' : '') + '</option>'; }).join('');
    if (cur) sel.value = cur;
  }
  function wire3D() {
    var host = $('preview3d'), wrap = $('preview3dWrap');
    if (!host) return;
    if (!P3() || !P3().supported()) {
      if (wrap) wrap.classList.add('no-webgl');
      host.innerHTML = '<p class="no3d">3D preview needs WebGL, which this browser has disabled. The 2D dieline and all downloads still work.</p>';
      setView('2d'); return;
    }
    var D3 = P3();
    D3.mount(host);
    var range = $('foldRange'), play = $('btnPlay');
    function updFoldLabel(t) { var l = $('foldLabel'); if (l) l.textContent = (t < 0.02 || t > 0.98) ? '' : Math.round(t * 100) + '%'; }
    D3.onProgress(function (t) { if (range && document.activeElement !== range) range.value = Math.round(t * 100); if (play) play.textContent = (D3.state().playing ? '❚❚' : (t >= 0.995 ? '↺' : '▶')); updFoldLabel(t); });
    D3.onDone(function () { if (play) play.textContent = '↺'; });
    D3.onSheet(function (cv) { lastSheet = cv; if (view === '2d') apply2dArt(); });
    if (range) range.addEventListener('input', function () { D3.setFold(range.value / 100, false); });
    if (play) play.addEventListener('click', function () {
      var s = D3.state();
      if (s.playing) { D3.pause(); play.textContent = '▶'; }
      else if (s.t >= 0.995) { D3.setFold(0, false); play.textContent = '▶'; }
      else { D3.play(); play.textContent = '❚❚'; }
    });

    /* ---- design (base) ---- */
    var STORE = 'pd-design-v1', saveT = null, col = $('boxColor');
    function persist() { clearTimeout(saveT); saveT = setTimeout(function () { lsSet(STORE, JSON.stringify(D3.getDesign())); lsSet('pd-layers-v1', JSON.stringify(D3.getLayers())); }, 400); }
    function sync(d) {
      document.querySelectorAll('[data-d]').forEach(function (el) {
        var v = d[el.dataset.d]; if (v === undefined) return;
        if (el.type === 'checkbox') el.checked = !!v; else if (el.type === 'color') { if (v) el.value = v; } else el.value = v;
      });
      if (col && d.color) col.value = d.color;
      var o = $('oSize'); if (o) o.textContent = (d.size || 100) + '%';
    }
    document.querySelectorAll('[data-d]').forEach(function (el) {
      var ev = (el.tagName === 'SELECT' || el.type === 'checkbox') ? 'change' : 'input';
      el.addEventListener(ev, function () {
        var v = el.type === 'checkbox' ? el.checked : (el.type === 'range' ? Number(el.value) : el.value);
        var o = {}; o[el.dataset.d] = v; D3.setDesign(o);
        if (el.dataset.d === 'size') { var os = $('oSize'); if (os) os.textContent = v + '%'; }
        persist();
      });
    });
    if (col) col.addEventListener('input', function () { D3.setColor(col.value); persist(); });
    document.querySelectorAll('[data-swatch]').forEach(function (b) { b.addEventListener('click', function () { D3.setColor(b.dataset.swatch); if (col) col.value = b.dataset.swatch; persist(); }); });
    document.querySelectorAll('[data-clear]').forEach(function (b) { b.addEventListener('click', function () { var o = {}; o[b.dataset.clear] = ''; D3.setDesign(o); persist(); }); });
    document.querySelectorAll('[data-dpreset]').forEach(function (b) { b.addEventListener('click', function () { sync(D3.applyPreset(b.dataset.dpreset)); persist(); }); });
    on('inColor', function () { D3.setInside($('inColor').value); lsSet('pd-inside', $('inColor').value); }, 'input');
    on('finish', function () { D3.setFinish($('finish').value); lsSet('pd-finish', $('finish').value); }, 'change');
    on('dReset', function () {
      var D = window.PackDielineDesign; if (!D) return;
      D3.setDesign(JSON.parse(JSON.stringify(D.DEFAULTS))); sync(D.DEFAULTS); D3.setArtwork(null); D3.setLogo(null); D3.setLayers([]);
      ['clearArt', 'clearLogo'].forEach(function (i) { var c = $(i); if (c) c.style.display = 'none'; }); persist();
    });
    function clearArtwork() {
      var D = window.PackDielineDesign; if (!D) return;
      if (!window.confirm('Remove all artwork (text, images, layers, patterns) from this box?')) return;
      var keep = D3.getDesign().color, blank = JSON.parse(JSON.stringify(D.DEFAULTS)); blank.color = keep;
      D3.setDesign(blank); sync(blank); D3.setArtwork(null); D3.setLogo(null); D3.setLayers([]);
      ['clearArt', 'clearLogo'].forEach(function (i) { var c = $(i); if (c) c.style.display = 'none'; });
      ['artFile', 'logoFile'].forEach(function (i) { var c = $(i); if (c) c.value = ''; });
      persist();
    }
    on('clearAll', clearArtwork); on('clearArt3d', clearArtwork);
    function loadImage(file, cb) {
      if (!file) return;
      if (!/^image\//.test(file.type)) { alert('Please choose a PNG, JPG, SVG or WebP image.'); return; }
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () { cb(img); URL.revokeObjectURL(url); };
      img.src = url;
    }
    var logoF = $('logoFile'), file = $('artFile');
    if (logoF) logoF.addEventListener('change', function () { loadImage(logoF.files && logoF.files[0], function (img) { D3.setLogo(img); var c = $('clearLogo'); if (c) c.style.display = ''; }); });
    on('clearLogo', function () { D3.setLogo(null); if (logoF) logoF.value = ''; $('clearLogo').style.display = 'none'; });
    if (file) file.addEventListener('change', function () { loadImage(file.files && file.files[0], function (img) { D3.setArtwork(img); var c = $('clearArt'); if (c) c.style.display = ''; }); });
    on('clearArt', function () { D3.setArtwork(null); if (file) file.value = ''; $('clearArt').style.display = 'none'; });

    /* ---- layers ---- */
    var layerFile = $('layerFile'), editing = null;
    function thumb(L) { return L.type === 'image' ? '🖼' : 'T'; }
    function drawLayers(list, sel) {
      var ul = $('layerList'); if (!ul) return;
      ul.innerHTML = list.slice().reverse().map(function (L) {
        var nm = L.type === 'image' ? 'Image' : (String(L.text || '').split('\n')[0].slice(0, 22) || 'Text');
        return '<li class="' + (L.id === sel ? 'on' : '') + '" data-id="' + L.id + '"><span class="lt">' + thumb(L) + '</span><span class="ln">' + esc(nm) + '</span><span class="lm">' + (L.side === 'in' ? 'inside' : 'outside') + '</span>' +
          '<button type="button" data-act="eye" aria-label="Show or hide">' + (L.hidden ? '○' : '●') + '</button><button type="button" data-act="up" aria-label="Move up">↑</button><button type="button" data-act="down" aria-label="Move down">↓</button><button type="button" data-act="del" aria-label="Delete layer">✕</button></li>';
      }).join('') || '<li class="empty">No layers yet. Add text, an image or an icon, then drag it on the model.</li>';
      var L = list.filter(function (x) { return x.id === sel; })[0], ed = $('layerEditor');
      if (ed) ed.hidden = !L;
      if (L && editing !== L.id) { editing = L.id; }
      if (L) syncEditor(L);
      persist();
    }
    function syncEditor(L) {
      var map = { lType: L.type, lSide: L.side || 'out', layerPanel: L.panel, lText: L.text || '', lFont: L.font || 'sans', lColor: L.color || '#ffffff', lSize: L.size, lRot: L.rot || 0, lOp: L.opacity === undefined ? 1 : L.opacity, lEffect: L.effect || 'plain' };
      Object.keys(map).forEach(function (id) { var e = $(id); if (e && document.activeElement !== e) e.value = map[id]; });
      ['lBold', 'lCaps'].forEach(function (id) { var e = $(id); if (e) e.checked = !!L[id === 'lBold' ? 'bold' : 'caps']; });
      document.querySelectorAll('[data-ltext]').forEach(function (e) { e.hidden = L.type !== 'text'; });
      set('oLSize', L.size + ' mm'); set('oLRot', (L.rot || 0) + '°'); set('oLOp', Math.round((L.opacity === undefined ? 1 : L.opacity) * 100) + '%');
    }
    D3.onLayers(drawLayers);
    function sel() { return D3.state().sel; }
    var ul = $('layerList');
    if (ul) ul.addEventListener('click', function (e) {
      var li = e.target.closest('li[data-id]'); if (!li) return;
      var id = li.dataset.id, act = e.target.dataset.act;
      if (act === 'del') D3.removeLayer(id);
      else if (act === 'up') D3.moveLayer(id, 1);
      else if (act === 'down') D3.moveLayer(id, -1);
      else if (act === 'eye') { var L = D3.getLayers().filter(function (x) { return x.id === id; })[0]; D3.updateLayer(id, { hidden: !L.hidden }); }
      else D3.selectLayer(id);
    });
    function def() { var s = ($('lSideNew') && $('lSideNew').value) || 'out'; return { side: s, panel: ($('layerPanel') && $('layerPanel').value) || undefined }; }
    on('addText', function () { D3.addLayer(Object.assign({ type: 'text', text: 'Your text', size: Math.max(5, Math.round(Math.min(net.totalW, net.totalH) / 8)), color: '#ffffff' }, { side: def().side })); });
    document.querySelectorAll('[data-icon]').forEach(function (b) {
      b.addEventListener('click', function () { D3.addLayer({ type: 'text', text: b.dataset.icon, size: Math.max(8, Math.round(Math.min(net.totalW, net.totalH) / 5)), color: '#ffffff', font: 'sans', side: def().side }); });
    });
    on('addImage', function () { if (layerFile) layerFile.click(); });
    if (layerFile) layerFile.addEventListener('change', function () {
      loadImage(layerFile.files && layerFile.files[0], function (img) {
        var mx = 640, k = Math.min(1, mx / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        var src = c.toDataURL(/png|svg|webp/.test(layerFile.files[0].type) ? 'image/png' : 'image/jpeg', 0.88);
        var small = new Image();
        small.onload = function () {
          var id = D3.addLayer({ type: 'image', size: Math.max(10, Math.round(Math.min(net.totalW, net.totalH) / 3)), side: def().side });
          D3.setLayerImage(id, small, src);
        };
        small.src = src; layerFile.value = '';
      });
    });
    function patch(id, key, conv) {
      on(id, function () { var s = sel(); if (!s) return; var e = $(id), o = {}; o[key] = conv ? conv(e) : e.value; D3.updateLayer(s, o); }, 'input');
    }
    patch('lText', 'text'); patch('lFont', 'font'); patch('lColor', 'color'); patch('lEffect', 'effect');
    patch('lSize', 'size', function (e) { return Number(e.value); }); patch('lRot', 'rot', function (e) { return Number(e.value); }); patch('lOp', 'opacity', function (e) { return Number(e.value); });
    patch('layerPanel', 'panel'); patch('lSide', 'side');
    patch('lBold', 'bold', function (e) { return e.checked; }); patch('lCaps', 'caps', function (e) { return e.checked; });
    on('lBold', function () { var s = sel(); if (s) D3.updateLayer(s, { bold: $('lBold').checked }); }, 'change');
    on('lCaps', function () { var s = sel(); if (s) D3.updateLayer(s, { caps: $('lCaps').checked }); }, 'change');
    on('lCenter', function () { var s = sel(); if (s) D3.updateLayer(s, { x: 0.5, y: 0.5 }); });
    on('lDup', function () {
      var s = sel(); if (!s) return; var L = D3.getLayers().filter(function (x) { return x.id === s; })[0];
      var n = Object.assign({}, L); delete n.id; n.x = Math.min(1, n.x + 0.06); n.y = Math.min(1, n.y + 0.06);
      var nid = D3.addLayer(n); if (L.type === 'image') { var im = new Image(); im.onload = function () { D3.setLayerImage(nid, im, L.src); }; im.src = L.src; }
    });
    on('lockLayers', function () { D3.setLock($('lockLayers').checked); }, 'change');

    /* ---- scene ---- */
    var swb = $('bgSwatches');
    if (swb) swb.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      sceneBg = b.dataset.bg; D3.setBackground(sceneBg);
      swb.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
      var stage = $('stage'); if (stage) stage.dataset.bg = sceneBg === 'transparent' ? 'none' : 'solid';
      lsSet('pd-bg', sceneBg);
    });
    on('bgCustom', function () { sceneBg = $('bgCustom').value; D3.setBackground(sceneBg); swb.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); }); lsSet('pd-bg', sceneBg); }, 'input');
    on('toggleShadow', function () { D3.setShadow($('toggleShadow').checked); }, 'change');
    function applyBadge(on, save) {
      D3.setWatermark(on); $('toggleBadge').checked = on;
      var b = $('saBadge'); if (b) b.hidden = !on;
      if (save) lsSet('pd-badge', on ? '1' : '0');
    }
    on('showArt', function () { apply2dArt(); }, 'change');
    on('toggleBadge', function () { applyBadge($('toggleBadge').checked, true); }, 'change');
    on('badgeOff', function () { applyBadge(false, true); });
    applyBadge(lsGet('pd-badge') !== '0', false);
    on('toggleSpin', function () { D3.setSpin($('toggleSpin').checked); }, 'change');
    on('toggleLabels', function () { D3.setLabels($('toggleLabels').checked); }, 'change');
    document.querySelectorAll('[data-light]').forEach(function (b) { b.addEventListener('click', function () { D3.setLight(b.dataset.light); document.querySelectorAll('[data-light]').forEach(function (x) { x.classList.toggle('on', x === b); }); }); });
    document.querySelectorAll('[data-cam]').forEach(function (b) { b.addEventListener('click', function () { setView('3d'); D3.view(b.dataset.cam); }); });
    on('camOpen', function () { setView('3d'); D3.setFold(0.55, false); });

    /* ---- restore saved state ---- */
    var hashState = readHash();
    try {
      var saved = hashState && hashState.d ? hashState.d : JSON.parse(lsGet(STORE) || 'null'); if (saved) D3.setDesign(saved);
      var ls = hashState && hashState.l ? hashState.l : JSON.parse(lsGet('pd-layers-v1') || 'null'); if (ls && ls.length) D3.setLayers(ls);
    } catch (e) { /* corrupt storage */ }
    var fin = lsGet('pd-finish'); if (fin && $('finish')) { $('finish').value = fin; D3.setFinish(fin); }
    var ins = lsGet('pd-inside'); if (ins && $('inColor')) { $('inColor').value = ins; D3.setInside(ins); }
    var bgs = lsGet('pd-bg'); if (bgs) { sceneBg = bgs; D3.setBackground(bgs); }
    sync(D3.getDesign());
    D3.update(net);
    fillPanels();
    D3.setFold(1, true);
    updFoldLabel(1);
    if (!net.panels || net.panels.length < 2) D3.setFold(1, true);
  }

  /* ---------------- boot ---------------- */
  readUrl();
  setStep();
  (function () { var w = $('winPanel'); if (w) w.classList.toggle('off', !(els.winOn && els.winOn.checked)); })();
  render();
  setTab(lsGet('pd-tab') || 'model');
  setView('3d');
  var boot = function () { wire3D(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
