/* Foldmock: CMYK print PDF writer.
   - artwork is embedded as a DeviceCMYK image (simple RGB->CMYK with grey-component replacement; no ICC profile)
   - cut / crease / bleed lines are named spot colours (CutContour, Crease, Bleed) set to overprint
   - TrimBox and BleedBox are written so print shops can read the true trim size
   No external libraries. */
(function (root) {
  'use strict';
  var PT = 72 / 25.4;
  function enc(s) { var a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 255; return a; }
  function f(n) { return (Math.round(n * 1000) / 1000).toString(); }

  /* RGBA canvas -> raw CMYK bytes (0 = no ink, 255 = full ink). Processed in row bands to keep memory flat. */
  function canvasToCmyk(cv) {
    var w = cv.width, h = cv.height, g = cv.getContext('2d'), out = new Uint8Array(w * h * 4), band = 64;
    for (var y0 = 0; y0 < h; y0 += band) {
      var bh = Math.min(band, h - y0), d = g.getImageData(0, y0, w, bh).data, o = y0 * w * 4;
      for (var i = 0, n = w * bh; i < n; i++) {
        var a = d[i * 4 + 3] / 255, r = d[i * 4] * a + 255 * (1 - a), gg = d[i * 4 + 1] * a + 255 * (1 - a), b = d[i * 4 + 2] * a + 255 * (1 - a);
        var mx = Math.max(r, gg, b), k = 255 - mx;
        if (mx === 0) { out[o++] = 0; out[o++] = 0; out[o++] = 0; out[o++] = 255; continue; }
        out[o++] = Math.round((mx - r) / mx * 255);
        out[o++] = Math.round((mx - gg) / mx * 255);
        out[o++] = Math.round((mx - b) / mx * 255);
        out[o++] = Math.round(k);
      }
    }
    return out;
  }
  function deflate(bytes) {
    if (typeof CompressionStream === 'undefined') return Promise.resolve(null);
    var cs = new CompressionStream('deflate');
    return new Response(new Blob([bytes]).stream().pipeThrough(cs)).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }

  function makePdf(o) {
    var net = o.net, m = o.margin, bleed = o.bleed || 0, W = net.totalW + m * 2, H = net.totalH + m * 2;
    var pw = W * PT, ph = H * PT;
    function X(x) { return f((x + m) * PT); }
    function Y(y) { return f((H - (y + m)) * PT); }

    var chunks = [], len = 0, offsets = [];
    function push(u8) { chunks.push(u8); len += u8.length; }
    function str(s) { push(enc(s)); }
    var nobj = 0;
    function begin() { nobj++; offsets[nobj] = len; str(nobj + ' 0 obj\n'); return nobj; }
    function end() { str('endobj\n'); }

    /* spot colour definitions (alternate CMYK shown by viewers) */
    function sep(name, c) { return '[/Separation /' + name + ' /DeviceCMYK << /FunctionType 2 /Domain [0 1] /C0 [0 0 0 0] /C1 [' + c + '] /N 1 >>]'; }
    var csRes = '/ColorSpace << /CutC ' + sep('CutContour', '0 1 0 0') + ' /CreaseC ' + sep('Crease', '1 0 0 0') + ' /BleedC ' + sep('Bleed', '1 0 1 0') + ' >>';
    var gsRes = '/ExtGState << /GS1 << /OP true /op true /OPM 1 >> >>';

    function lines(withBleed) {
      var s = '/GS1 gs\n';
      if (withBleed && bleed > 0) s += '/BleedC CS 1 SCN ' + f(0.25 * PT) + ' w ' + X(-bleed) + ' ' + Y(net.totalH + bleed) + ' ' + f((net.totalW + bleed * 2) * PT) + ' ' + f((net.totalH + bleed * 2) * PT) + ' re S\n';
      s += '/CreaseC CS 1 SCN ' + f(0.25 * PT) + ' w [' + f(2.5 * PT) + ' ' + f(1.8 * PT) + '] 0 d\n';
      net.creases.forEach(function (c) { s += X(c[0]) + ' ' + Y(c[1]) + ' m ' + X(c[2]) + ' ' + Y(c[3]) + ' l S\n'; });
      s += '[] 0 d /CutC CS 1 SCN ' + f(0.35 * PT) + ' w\n';
      net.cutPaths.forEach(function (p) {
        var pts = p.pts; if (!pts.length) return;
        s += X(pts[0][0]) + ' ' + Y(pts[0][1]) + ' m ';
        for (var i = 1; i < pts.length; i++) s += X(pts[i][0]) + ' ' + Y(pts[i][1]) + ' l ';
        s += (p.closed ? 'h ' : '') + 'S\n';
      });
      return s;
    }
    function marks() {
      /* crop marks around the trim size, in 100% K, kept outside the bleed */
      var s = '0 0 0 1 K ' + f(0.25 * PT) + ' w\n', gap = bleed + 1.5, ln = 3.5, x0 = 0, x1 = net.totalW, y0 = 0, y1 = net.totalH;
      [[x0, y0, -1, -1], [x1, y0, 1, -1], [x0, y1, -1, 1], [x1, y1, 1, 1]].forEach(function (c) {
        s += X(c[0] + c[2] * gap) + ' ' + Y(c[1]) + ' m ' + X(c[0] + c[2] * (gap + ln)) + ' ' + Y(c[1]) + ' l S\n';
        s += X(c[0]) + ' ' + Y(c[1] + c[3] * gap) + ' m ' + X(c[0]) + ' ' + Y(c[1] + c[3] * (gap + ln)) + ' l S\n';
      });
      return s;
    }
    function place(name, a) { return 'q ' + f(a.wMm * PT) + ' 0 0 ' + f(a.hMm * PT) + ' ' + X(-a.margin) + ' ' + f((H - (m - a.margin) - a.hMm) * PT) + ' cm /' + name + ' Do Q\n'; }

    var jobs = [];  /* {name, a, data, comp} */
    var images = [{ name: 'Im1', a: o.art }];
    if (o.inside) images.push({ name: 'Im2', a: o.inside });

    return Promise.all(images.map(function (im) {
      var raw = canvasToCmyk(im.a.cv);
      return deflate(raw).then(function (z) { im.w = im.a.cv.width; im.h = im.a.cv.height; im.data = z || raw; im.flate = !!z; });
    })).then(function () {
      push(enc('%PDF-1.5\n%\xE2\xE3\xCF\xD3\n'));
      /* 1 catalog, 2 pages, 3 info are fixed; the rest follow */
      var pages = [
        { content: place('Im1', o.art) + marks(), xo: ['Im1'] },
        { content: place('Im1', o.art) + lines(true) + marks(), xo: ['Im1'] },
        { content: lines(true) + marks(), xo: [] }
      ];
      if (o.inside) pages.push({ content: place('Im2', o.inside) + marks(), xo: ['Im2'] });
      var nPages = pages.length;
      /* object numbering: 1 catalog, 2 pages, 3 info, 4..(3+images) images, then per page: page + content */
      var imgNum = {}; images.forEach(function (im, i) { imgNum[im.name] = 4 + i; });
      var firstPage = 4 + images.length;
      var kids = pages.map(function (p, i) { return (firstPage + i * 2) + ' 0 R'; }).join(' ');

      begin(); str('<< /Type /Catalog /Pages 2 0 R >>\n'); end();
      begin(); str('<< /Type /Pages /Kids [' + kids + '] /Count ' + nPages + ' >>\n'); end();
      begin(); str('<< /Title (' + (o.title || 'Foldmock dieline').replace(/[()\\]/g, '') + ') /Creator (Foldmock) /Subject (CMYK print artwork and dieline) >>\n'); end();
      images.forEach(function (im) {
        begin();
        str('<< /Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h + ' /ColorSpace /DeviceCMYK /BitsPerComponent 8' + (im.flate ? ' /Filter /FlateDecode' : '') + ' /Length ' + im.data.length + ' >>\nstream\n');
        push(im.data); str('\nendstream\n'); end();
      });
      pages.forEach(function (p) {
        var pn = nobj + 1, cn = nobj + 2;
        var xo = p.xo.length ? '/XObject << ' + p.xo.map(function (n) { return '/' + n + ' ' + imgNum[n] + ' 0 R'; }).join(' ') + ' >> ' : '';
        begin();
        str('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + f(pw) + ' ' + f(ph) + '] /TrimBox [' + f(m * PT) + ' ' + f(m * PT) + ' ' + f((m + net.totalW) * PT) + ' ' + f((m + net.totalH) * PT) + '] /BleedBox [' + f(Math.max(0, m - bleed) * PT) + ' ' + f(Math.max(0, m - bleed) * PT) + ' ' + f((m + net.totalW + bleed) * PT) + ' ' + f((m + net.totalH + bleed) * PT) + '] /Resources << ' + xo + csRes + ' ' + gsRes + ' >> /Contents ' + cn + ' 0 R >>\n'); end();
        var body = enc(p.content);
        begin(); str('<< /Length ' + body.length + ' >>\nstream\n'); push(body); str('endstream\n'); end();
      });
      var xref = len;
      str('xref\n0 ' + (nobj + 1) + '\n0000000000 65535 f \n');
      for (var i = 1; i <= nobj; i++) str(('0000000000' + offsets[i]).slice(-10) + ' 00000 n \n');
      str('trailer\n<< /Size ' + (nobj + 1) + ' /Root 1 0 R /Info 3 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
      return new Blob(chunks, { type: 'application/pdf' });
    });
  }
  root.PackDielineCMYK = { makePdf: makePdf, canvasToCmyk: canvasToCmyk };
})(typeof window !== 'undefined' ? window : this);
