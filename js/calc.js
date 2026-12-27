/* Foldmock calculators: box size, dimensional weight, barcode, QR code. Everything runs in the browser. */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function num(id, d) { var v = parseFloat($(id) && $(id).value); return isFinite(v) ? v : d; }
  function save(blob, name) { var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 1500); }
  function svgToPng(svg, w, h, name) {
    var img = new Image();
    img.onload = function () { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h); c.toBlob(function (b) { save(b, name); }, 'image/png'); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------------- box size ---------------- */
  if ($('bsOut')) (function () {
    var IN = 25.4, SHEETS = [['A4', 297, 210], ['A3', 420, 297], ['SRA3', 450, 320], ['Letter', 279.4, 215.9], ['Tabloid', 431.8, 279.4], ['A2', 594, 420], ['B2', 707, 500]];
    function calc() {
      var f = $('bsUnit').value === 'in' ? IN : 1, cl = num('bsClear', 2), t = num('bsThick', 0.4), st = $('bsStyle').value;
      var pl = num('bsL', 60) * f, pw = num('bsW', 35) * f, ph = num('bsH', 120) * f;
      var il = pl + 2 * cl, iw = pw + 2 * cl, ih = ph + 2 * cl, ol = il + 2 * t, ow = iw + 2 * t, oh = ih + 2 * t;
      var disp = function (v) { return $('bsUnit').value === 'in' ? (v / IN).toFixed(2) + ' in' : v.toFixed(1) + ' mm'; };
      var flat = '–', fit = '', href = '#';
      try {
        var n = PackDielineCore.build(st, { L: il, W: iw, H: ih, glue: 15, tuck: 15, bleed: 3, thickness: t });
        flat = disp(n.totalW) + ' × ' + disp(n.totalH);
        var w = n.totalW + 6, h = n.totalH + 6, fits = SHEETS.filter(function (s) { return (w <= s[1] && h <= s[2]) || (h <= s[1] && w <= s[2]); });
        fit = fits.length ? 'Fits on ' + fits[0][0] : 'Larger than B2: plan a wide-format print';
        var u = $('bsStyle').selectedOptions[0].dataset.path;
        href = u + '?L=' + il.toFixed(1) + '&W=' + iw.toFixed(1) + '&H=' + ih.toFixed(1) + '&unit=mm';
      } catch (e) { /* ignore */ }
      $('bsOut').innerHTML = '<div class="spec"><span>Inside (manufacture) size</span><strong>' + disp(il) + ' × ' + disp(iw) + ' × ' + disp(ih) + '</strong></div>' +
        '<div class="spec"><span>Outside size of the finished box</span><strong>' + disp(ol) + ' × ' + disp(ow) + ' × ' + disp(oh) + '</strong></div>' +
        '<div class="spec"><span>Flat dieline size</span><strong>' + flat + '</strong></div><div class="spec"><span>Press sheet</span><strong>' + fit + '</strong></div>';
      $('bsGo').href = href;
    }
    ['bsL', 'bsW', 'bsH', 'bsUnit', 'bsClear', 'bsThick', 'bsStyle'].forEach(function (i) { $(i).addEventListener('input', calc); });
    calc();
  })();

  /* ---------------- dimensional weight ---------------- */
  if ($('dwOut')) (function () {
    function calc() {
      var u = $('dwUnit').value, L = num('dwL', 30), W = num('dwW', 20), H = num('dwH', 15), q = Math.max(1, Math.round(num('dwQty', 1))), act = num('dwAct', 2), div = $('dwCarrier').value;
      var cm3 = (u === 'in' ? 16.387064 : 1) * L * W * H * q, d, dim, unit;
      if (div === 'custom') { d = num('dwCustom', 5000); dim = cm3 / d; unit = 'kg'; }
      else if (div === '5000' || div === '6000' || div === '4000') { dim = cm3 / parseFloat(div); unit = 'kg'; }
      else { var in3 = cm3 / 16.387064; dim = in3 / parseFloat(div); unit = 'lb'; }
      var actW = u === 'in' && unit === 'kg' ? act : act; // actual weight is entered in the carrier's unit
      var bill = Math.max(dim, actW * q);
      $('dwOut').innerHTML = '<div class="spec"><span>Volume</span><strong>' + (cm3 / 1000).toFixed(2) + ' litres</strong></div>' +
        '<div class="spec"><span>Dimensional weight</span><strong>' + dim.toFixed(2) + ' ' + unit + '</strong></div>' +
        '<div class="spec"><span>Actual weight</span><strong>' + (actW * q).toFixed(2) + ' ' + unit + '</strong></div>' +
        '<div class="spec"><span>Billable weight</span><strong>' + bill.toFixed(2) + ' ' + unit + '</strong></div>';
      $('dwNote').textContent = dim > actW * q ? 'This parcel is billed on volume. A smaller box would lower the price.' : 'This parcel is billed on actual weight.';
      $('dwUnitHint').textContent = 'Enter weight in ' + unit;
      $('dwCustomWrap').hidden = div !== 'custom';
    }
    ['dwL', 'dwW', 'dwH', 'dwUnit', 'dwQty', 'dwAct', 'dwCarrier', 'dwCustom'].forEach(function (i) { $(i).addEventListener('input', calc); });
    calc();
  })();

  /* ---------------- barcode (EAN-13, UPC-A, EAN-8) ---------------- */
  if ($('bcOut')) (function () {
    var Lc = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
    var Rc = Lc.map(function (s) { return s.replace(/[01]/g, function (c) { return c === '0' ? '1' : '0'; }); });
    var Gc = Rc.map(function (s) { return s.split('').reverse().join(''); });
    var PAR = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
    function check(d) { var s = 0; for (var i = 0; i < d.length; i++) s += (+d[d.length - 1 - i]) * (i % 2 === 0 ? 3 : 1); return (10 - s % 10) % 10; }
    function encode(type, raw) {
      var len = type === 'ean13' ? 12 : (type === 'upca' ? 11 : 7), d = raw.replace(/\D/g, '');
      if (d.length === len) d += check(d); else if (d.length !== len + 1) return { err: 'Enter ' + len + ' digits (the check digit is added) or ' + (len + 1) + ' digits.' };
      if (+d[d.length - 1] !== check(d.slice(0, -1))) return { err: 'Check digit is wrong. It should be ' + check(d.slice(0, -1)) + '.' };
      var bits = '101', full = d;
      if (type === 'upca') { full = '0' + d; }
      if (type === 'ean8') { for (var i = 0; i < 4; i++) bits += Lc[+d[i]]; bits += '01010'; for (i = 4; i < 8; i++) bits += Rc[+d[i]]; }
      else { var par = PAR[+full[0]]; for (i = 1; i < 7; i++) bits += (par[i - 1] === 'L' ? Lc : Gc)[+full[i]]; bits += '01010'; for (i = 7; i < 13; i++) bits += Rc[+full[i]]; }
      bits += '101';
      return { digits: d, bits: bits, type: type };
    }
    function svg(e, mod, h, fg, showText) {
      var q = 9, W = (e.bits.length + q * 2) * mod, H = h + (showText ? 5 : 0) + 2, x = q * mod, bars = '', guard = (e.type === 'ean8') ? [0, 1, 2, 31, 32, 33, 34, 35, 64, 65, 66] : [0, 1, 2, 45, 46, 47, 48, 49, 92, 93, 94];
      var gs = {}; guard.forEach(function (g) { gs[g] = 1; });
      if (e.type === 'ean8') gs = {}, [0, 1, 2, 31, 32, 33, 34, 35, 64, 65, 66].forEach(function (g) { gs[g] = 1; });
      var i = 0;
      while (i < e.bits.length) {
        if (e.bits[i] === '1') { var j = i; while (j < e.bits.length && e.bits[j] === '1') j++; var g = gs[i] ? 2.4 : 0; bars += '<rect x="' + (x + i * mod).toFixed(3) + '" y="1" width="' + ((j - i) * mod).toFixed(3) + '" height="' + (h + g * (showText ? 1 : 0)).toFixed(2) + '" fill="' + fg + '"/>'; i = j; } else i++;
      }
      var t = '';
      if (showText) {
        var d = e.digits, fs = 4.2, y = h + 5.2, f = 'font-family="OCR-B,Menlo,Consolas,monospace" font-size="' + fs + '" fill="' + fg + '"';
        if (e.type === 'ean8') t = '<text x="' + (x + 17 * mod).toFixed(2) + '" y="' + y + '" text-anchor="middle" ' + f + '>' + d.slice(0, 4) + '</text><text x="' + (x + 50 * mod).toFixed(2) + '" y="' + y + '" text-anchor="middle" ' + f + '>' + d.slice(4) + '</text>';
        else {
          var full = e.type === 'upca' ? '0' + d : d;
          t = '<text x="' + (x - 3.5 * mod).toFixed(2) + '" y="' + y + '" text-anchor="middle" ' + f + '>' + full[0] + '</text><text x="' + (x + 3 * mod + 21 * mod).toFixed(2) + '" y="' + y + '" text-anchor="middle" ' + f + '>' + full.slice(1, 7) + '</text><text x="' + (x + 50 * mod + 21 * mod).toFixed(2) + '" y="' + y + '" text-anchor="middle" ' + f + '>' + full.slice(7) + '</text>';
        }
      }
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W.toFixed(2) + ' ' + H.toFixed(2) + '" width="' + W.toFixed(2) + 'mm" height="' + H.toFixed(2) + 'mm"><rect width="100%" height="100%" fill="#fff"/>' + bars + t + '</svg>';
    }
    var cur = '';
    function calc() {
      var e = encode($('bcType').value, $('bcData').value), scale = num('bcScale', 100) / 100;
      if (e.err) { $('bcOut').innerHTML = '<p class="validation" style="display:block">' + esc(e.err) + '</p>'; $('bcDl').hidden = true; cur = ''; return; }
      cur = svg(e, 0.33 * scale, 22.85 * scale, '#000', true);
      $('bcOut').innerHTML = cur; $('bcDl').hidden = false; $('bcFull').textContent = 'Full number: ' + e.digits;
    }
    ['bcType', 'bcData', 'bcScale'].forEach(function (i) { $(i).addEventListener('input', calc); });
    $('bcSvg').addEventListener('click', function () { if (cur) save(new Blob([cur], { type: 'image/svg+xml' }), 'barcode-' + $('bcType').value + '.svg'); });
    $('bcPng').addEventListener('click', function () { if (!cur) return; var m = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(cur), k = 1200 / (+m[1]); svgToPng(cur, Math.round(+m[1] * k), Math.round(+m[2] * k), 'barcode-' + $('bcType').value + '.png'); });
    calc();
  })();

  /* ---------------- QR code ---------------- */
  if ($('qrOut') && window.qrcode) (function () {
    var cur = '';
    function payload() {
      var t = $('qrKind').value;
      if (t === 'wifi') return 'WIFI:T:' + $('qrEnc').value + ';S:' + $('qrSsid').value.replace(/([\\;,:"])/g, '\\$1') + ';P:' + $('qrPass').value.replace(/([\\;,:"])/g, '\\$1') + ';;';
      if (t === 'email') return 'mailto:' + $('qrText').value;
      if (t === 'tel') return 'tel:' + $('qrText').value;
      return $('qrText').value;
    }
    function calc() {
      var t = $('qrKind').value;
      $('qrWifi').hidden = t !== 'wifi'; $('qrTextWrap').hidden = t === 'wifi';
      var data = payload(); if (!data) { $('qrOut').innerHTML = '<p class="muted">Type something to generate a code.</p>'; $('qrDl').hidden = true; return; }
      var qr; try { qr = qrcode(0, $('qrEcc').value); qr.addData(data); qr.make(); } catch (e) { $('qrOut').innerHTML = '<p class="validation" style="display:block">Too much data for a QR code at this error-correction level. Shorten it or lower the level.</p>'; $('qrDl').hidden = true; return; }
      var n = qr.getModuleCount(), m = 4, fg = $('qrFg').value, bg = $('qrBg').value, d = '';
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (qr.isDark(r, c)) d += 'M' + (c + m) + ' ' + (r + m) + 'h1v1h-1z';
      cur = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (n + m * 2) + ' ' + (n + m * 2) + '" width="480" height="480" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="' + bg + '"/><path d="' + d + '" fill="' + fg + '"/></svg>';
      $('qrOut').innerHTML = cur; $('qrDl').hidden = false;
      $('qrNote').textContent = n + ' × ' + n + ' modules. Test it with two different phones before you print.';
    }
    ['qrKind', 'qrText', 'qrEcc', 'qrFg', 'qrBg', 'qrSsid', 'qrPass', 'qrEnc'].forEach(function (i) { $(i).addEventListener('input', calc); });
    $('qrSvg').addEventListener('click', function () { if (cur) save(new Blob([cur], { type: 'image/svg+xml' }), 'qr-code.svg'); });
    $('qrPng').addEventListener('click', function () { if (cur) svgToPng(cur, 1200, 1200, 'qr-code.png'); });
    calc();
  })();
})();
