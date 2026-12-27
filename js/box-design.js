/*
 * Foldmock box design studio: paints colour, gradients, patterns, frames, badges, logo and
 * multi-line typography onto the flat sheet texture used by the 3D preview. Pure canvas, no deps.
 */
(function (root) {
  'use strict';

  var FONTS = {
    sans: '"Inter","Segoe UI",system-ui,-apple-system,Arial,sans-serif',
    serif: 'Georgia,"Times New Roman",serif',
    display: 'Impact,"Arial Black",Haettenschweiler,sans-serif',
    script: '"Brush Script MT","Segoe Script","Snell Roundhand","Apple Chancery",cursive',
    mono: '"Courier New",ui-monospace,Menlo,monospace',
    rounded: '"Trebuchet MS",Verdana,"Segoe UI",sans-serif'
  };
  var WEIGHT = { sans: 800, serif: 700, display: 400, script: 400, mono: 700, rounded: 800 };

  var DEFAULTS = {
    color: '#c9a27a', color2: '', gradDir: 'v',
    pattern: 'none', patColor: '', patAlpha: 0.14, patScale: 1,
    headline: '', tagline: '', details: '', backText: '',
    font: 'sans', textColor: '', size: 100, caps: false, spacing: 0, effect: 'plain', rotate: false,
    where: 'front', badge: 'none', badgeColor: '', frame: 'none', barcode: false
  };

  var PRESETS = {
    minimal: { color: '#f4efe6', color2: '', pattern: 'none', font: 'sans', textColor: '#14171f', caps: true, spacing: 0.16, effect: 'plain', frame: 'none', badge: 'none', where: 'front-back',
      sample: { headline: 'PURE', tagline: 'Everyday essentials', details: 'Made with care', backText: 'Ingredients and directions go here. Keep in a cool, dry place.' } },
    kraft: { color: '#c8a074', color2: '', pattern: 'kraft', patAlpha: 0.22, font: 'serif', textColor: '#3a2716', caps: true, spacing: 0.08, effect: 'plain', frame: 'double', badge: 'none', where: 'all-sides',
      sample: { headline: 'Wild Honey', tagline: 'Small batch, handmade', details: 'NET WT 250 g', backText: 'Raw honey from local hives. Never heated, never blended.' } },
    luxury: { color: '#0e0e12', color2: '#2b2b36', gradDir: 'd', pattern: 'none', font: 'serif', textColor: '#d4af37', caps: true, spacing: 0.24, effect: 'plain', frame: 'double', badge: 'none', where: 'all-sides',
      sample: { headline: 'Maison Noir', tagline: 'Parfum de nuit', details: 'EAU DE PARFUM · 50 ML', backText: 'Fragrance notes: bergamot, amber, vanilla. Keep away from heat.' } },
    playful: { color: '#ff5d8f', color2: '#ffb347', gradDir: 'd', pattern: 'dots', patAlpha: 0.22, font: 'rounded', textColor: '#ffffff', caps: false, spacing: 0, effect: 'shadow', frame: 'none', badge: 'circle', badgeColor: '#3a2bd9', where: 'front-back',
      sample: { headline: 'Yum Yum!', tagline: 'Sweet treats', details: 'Handmade with love', backText: 'Contains sugar, butter and happiness.' } },
    spa: { color: '#d6e6da', color2: '', pattern: 'waves', patAlpha: 0.2, font: 'script', textColor: '#23543a', caps: false, spacing: 0.02, effect: 'plain', frame: 'single', badge: 'pill', badgeColor: '#f8fbf6', where: 'front-back',
      sample: { headline: 'Calm Botanics', tagline: 'Soap · Bath · Body', details: 'Natural ingredients', backText: 'Cold-process soap with shea butter and lavender oil.' } },
    midnight: { color: '#0b1b3a', color2: '#4338ca', gradDir: 'd', pattern: 'grid', patAlpha: 0.16, font: 'mono', textColor: '#bfe0ff', caps: true, spacing: 0.1, effect: 'outline', frame: 'single', badge: 'ribbon', badgeColor: '#0b1b3a', where: 'all-sides',
      sample: { headline: 'Nova Labs', tagline: 'Gadgets for makers', details: 'MODEL NX-01', backText: 'In the box: device, USB-C cable, quick start guide.' } },
    bold: { color: '#fff200', color2: '', pattern: 'stripes', patColor: '#000000', patAlpha: 0.1, font: 'display', textColor: '#101010', caps: true, spacing: 0.04, effect: 'plain', frame: 'single', badge: 'ribbon', badgeColor: '#ffffff', where: 'all-sides',
      sample: { headline: 'Big Flavor', tagline: 'Hot sauce co.', details: '5 FL OZ', backText: 'Ingredients: chili, vinegar, garlic, salt.' } }
  };

  /* ---------- colour helpers ---------- */
  function hex2rgb(h) {
    h = (h || '#000000').replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgb2hex(c) { return '#' + c.map(function (v) { var s = Math.max(0, Math.min(255, Math.round(v))).toString(16); return s.length < 2 ? '0' + s : s; }).join(''); }
  function lum(h) {
    var c = hex2rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(h) { return lum(h) > 0.42 ? '#16181d' : '#ffffff'; }
  function mix(a, b, t) { var x = hex2rgb(a), y = hex2rgb(b); return rgb2hex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]); }
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  /* ---------- background: gradient + pattern + sheen ---------- */
  function base(g, cw, ch, k, d, hasArt, noSheen) {
    var ref = d.color2 ? mix(d.color, d.color2, 0.5) : d.color;
    if (hasArt) return ref;
    var fill = d.color;
    if (d.color2) {
      var gr = d.gradDir === 'h' ? g.createLinearGradient(0, 0, cw, 0) : d.gradDir === 'd' ? g.createLinearGradient(0, 0, cw, ch) : g.createLinearGradient(0, 0, 0, ch);
      gr.addColorStop(0, d.color); gr.addColorStop(1, d.color2);
      fill = gr;
    }
    g.fillStyle = fill; g.fillRect(0, 0, cw, ch);
    pattern(g, cw, ch, k, d, ref);
    if (noSheen) return ref;
    var sh = g.createLinearGradient(0, 0, cw, ch);
    sh.addColorStop(0, 'rgba(255,255,255,0.12)'); sh.addColorStop(1, 'rgba(0,0,0,0.09)');
    g.fillStyle = sh; g.fillRect(0, 0, cw, ch);
    return ref;
  }

  function pattern(g, cw, ch, k, d, ref) {
    var p = d.pattern;
    if (!p || p === 'none') return;
    var col = d.patColor || contrast(ref);
    var s = k * (d.patScale || 1), x, y, pitch;
    g.save();
    g.globalAlpha = Math.max(0.02, Math.min(0.6, d.patAlpha));
    g.strokeStyle = col; g.fillStyle = col; g.lineWidth = Math.max(1, s * 0.35);
    if (p === 'stripes') {
      pitch = s * 6; for (x = 0; x < cw; x += pitch) g.fillRect(x, 0, pitch / 2, ch);
    } else if (p === 'diagonal') {
      pitch = s * 7; g.beginPath(); for (x = -ch; x < cw + ch; x += pitch) { g.moveTo(x, 0); g.lineTo(x + ch, ch); } g.stroke();
    } else if (p === 'dots') {
      pitch = s * 7;
      for (y = pitch / 2; y < ch; y += pitch) for (x = pitch / 2 + (Math.round(y / pitch) % 2) * pitch / 2; x < cw; x += pitch) { g.beginPath(); g.arc(x, y, s * 1.4, 0, 6.2832); g.fill(); }
    } else if (p === 'grid') {
      pitch = s * 8; g.beginPath();
      for (x = 0; x < cw; x += pitch) { g.moveTo(x, 0); g.lineTo(x, ch); }
      for (y = 0; y < ch; y += pitch) { g.moveTo(0, y); g.lineTo(cw, y); }
      g.stroke();
    } else if (p === 'chevron') {
      pitch = s * 10; g.beginPath();
      for (y = 0; y < ch + pitch; y += pitch) { g.moveTo(0, y); for (x = 0; x < cw; x += pitch) { g.lineTo(x + pitch / 2, y - pitch / 2); g.lineTo(x + pitch, y); } }
      g.stroke();
    } else if (p === 'waves') {
      pitch = s * 6; g.beginPath();
      for (y = 0; y < ch + pitch; y += pitch) { g.moveTo(0, y); for (x = 0; x <= cw; x += 4) g.lineTo(x, y + Math.sin(x / (s * 3)) * s * 1.4); }
      g.stroke();
    } else if (p === 'kraft') {
      var r = rng(11), n = Math.round(cw * ch / 700), i;
      g.fillStyle = lum(ref) > 0.42 ? '#4a3420' : '#ffffff';
      for (i = 0; i < n; i++) { g.globalAlpha = (0.2 + r() * 0.8) * Math.max(0.05, d.patAlpha); g.fillRect(r() * cw, r() * ch, 1 + r() * 2.2, 1 + r() * 1.4); }
    }
    g.restore();
  }

  /* ---------- panel targeting per box style ---------- */
  function targets(net, where) {
    var by = net.byId || {};
    function has(i) { return !!by[i]; }
    if (has('SHEET')) return [{ id: 'SHEET', role: 'full' }];
    var mailer = has('FW') && has('LID');
    var hex = has('P5');
    var front = mailer ? 'LID' : (net.frontId && has(net.frontId) ? net.frontId : (has('P1') ? 'P1' : null));
    if (!front) return [];
    var back = mailer ? 'BW' : (hex ? 'P4' : (has('P3') ? 'P3' : null));
    var lid = mailer ? 'LID' : (has('Tlid') ? 'Tlid' : (has('R1') ? 'R1' : (has('LID') ? 'LID' : null)));
    var sides = mailer ? ['FW', 'SL', 'SR'] : (hex ? ['P2', 'P3', 'P5', 'P6'] : ['P2', 'P4']);
    sides = sides.filter(has);
    var out = [{ id: front, role: 'full' }];
    if (where === 'lid') return [{ id: lid || front, role: 'full' }];
    if (where === 'front-back' && back) out.push({ id: back, role: 'back' });
    if (where === 'all-sides' || where === 'all') {
      if (back) out.push({ id: back, role: 'back' });
      sides.forEach(function (s) { out.push({ id: s, role: 'side' }); });
    }
    if (where === 'all' && lid && lid !== front) out.push({ id: lid, role: 'side' });
    return out;
  }

  function rectOf(poly) {
    var mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9, ys = [];
    poly.forEach(function (q) { mnx = Math.min(mnx, q[0]); mxx = Math.max(mxx, q[0]); mny = Math.min(mny, q[1]); mxy = Math.max(mxy, q[1]); ys.push(q[1]); });
    if (poly.length === 5) { // gable end: ignore the roof apex
      ys.sort(function (a, b) { return a - b; });
      if (ys[1] - ys[0] > 0.5) mny = ys[1];
    }
    return { x: mnx, y: mny, w: mxx - mnx, h: mxy - mny };
  }

  /* ---------- text engine ---------- */
  function mw(g, s, sp, size) { return g.measureText(s).width + (sp > 0 ? sp * size * Math.max(0, s.length - 1) : 0); }
  function wrap(g, text, maxW, sp, size) {
    var out = [];
    text.split('\n').forEach(function (par) {
      var words = par.split(/\s+/).filter(Boolean);
      if (!words.length) { out.push(''); return; }
      var line = '';
      words.forEach(function (w) {
        var t = line ? line + ' ' + w : w;
        if (!line || mw(g, t, sp, size) <= maxW) line = t; else { out.push(line); line = w; }
      });
      out.push(line);
    });
    return out;
  }
  function fit(g, text, fam, wt, start, maxW, maxH, sp, minSize) {
    var size = start, lines = [], i, widest, lh = 1.12;
    for (i = 0; i < 40; i++) {
      g.font = wt + ' ' + size + 'px ' + fam;
      lines = wrap(g, text, maxW, sp, size);
      widest = 0; lines.forEach(function (l) { widest = Math.max(widest, mw(g, l, sp, size)); });
      if (widest <= maxW && lines.length * size * lh <= maxH) break;
      size *= 0.92;
      if (size < minSize) { size = minSize; g.font = wt + ' ' + size + 'px ' + fam; lines = wrap(g, text, maxW, sp, size); break; }
    }
    return { size: size, lines: lines, h: lines.length * size * lh, lh: lh, font: wt + ' ' + size + 'px ' + fam };
  }
  function putLine(g, s, cx, cy, size, sp, mode) {
    if (sp > 0) {
      var total = mw(g, s, sp, size), x = cx - total / 2, i;
      g.textAlign = 'left';
      for (i = 0; i < s.length; i++) {
        if (mode === 'stroke') g.strokeText(s[i], x, cy); else g.fillText(s[i], x, cy);
        x += g.measureText(s[i]).width + sp * size;
      }
      g.textAlign = 'center';
    } else if (mode === 'stroke') g.strokeText(s, cx, cy); else g.fillText(s, cx, cy);
  }
  function drawBlock(g, f, cx, top, color, d, sp) {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = f.font;
    f.lines.forEach(function (ln, i) {
      var cy = top + (i + 0.5) * f.size * f.lh;
      g.save();
      if (d.effect === 'outline') {
        g.lineJoin = 'round'; g.lineWidth = Math.max(1.5, f.size * 0.07); g.strokeStyle = contrast(color);
        putLine(g, ln, cx, cy, f.size, sp, 'stroke'); g.fillStyle = color; putLine(g, ln, cx, cy, f.size, sp, 'fill');
      } else if (d.effect === 'shadow') {
        g.shadowColor = 'rgba(0,0,0,0.42)'; g.shadowBlur = f.size * 0.12; g.shadowOffsetY = f.size * 0.05;
        g.fillStyle = color; putLine(g, ln, cx, cy, f.size, sp, 'fill');
      } else if (d.effect === 'emboss') {
        var o = Math.max(1, f.size * 0.03);
        g.fillStyle = 'rgba(255,255,255,0.55)'; putLine(g, ln, cx - o, cy - o, f.size, sp, 'fill');
        g.fillStyle = 'rgba(0,0,0,0.45)'; putLine(g, ln, cx + o, cy + o, f.size, sp, 'fill');
        g.fillStyle = color; g.globalAlpha = 0.9; putLine(g, ln, cx, cy, f.size, sp, 'fill');
      } else {
        g.fillStyle = color; putLine(g, ln, cx, cy, f.size, sp, 'fill');
      }
      g.restore();
    });
  }
  function rrect(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  function drawBarcode(g, x, y, w, h) {
    g.save(); g.fillStyle = '#ffffff'; rrect(g, x, y, w, h, Math.min(w, h) * 0.06); g.fill();
    var r = rng(5), bx = x + w * 0.08, end = x + w * 0.92; g.fillStyle = '#111';
    while (bx < end) { var bw = (0.5 + r() * 1.6) * (w / 110); if (bx + bw > end) break; g.fillRect(bx, y + h * 0.1, bw, h * 0.66); bx += bw * (1.5 + r()); }
    g.font = '600 ' + Math.max(7, h * 0.12) + 'px ' + FONTS.mono; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('0 12345 67890 5', x + w / 2, y + h * 0.89); g.restore();
  }

  /* ---------- panel content ---------- */
  function content(g, w, h, k, role, d, ref, logo) {
    var pad = Math.min(w, h) * 0.1, iw = w - pad * 2, ih = h - pad * 2;
    var scale = (d.size || 100) / 100, sp = Math.max(0, d.spacing || 0);
    var fam = FONTS[d.font] || FONTS.sans, wt = WEIGHT[d.font] || 800;
    var caps = function (t) { return d.caps ? String(t).toUpperCase() : String(t); };
    var badge = d.badge !== 'none' && role !== 'back';
    var badgeFill = badge ? (d.badgeColor || (lum(ref) > 0.42 ? '#1b2a4a' : '#fffaf0')) : null;
    var mainCol = d.textColor || contrast(badge ? badgeFill : ref);
    var restCol = d.textColor || contrast(ref);
    var cx = w / 2;

    if (role === 'back') {
      var y = pad;
      var bodyTxt = d.backText || d.details || d.tagline || '';
      var hl = d.headline ? fit(g, caps(d.headline), fam, wt, Math.min(ih * 0.12, iw * 0.16) * scale, iw, ih * 0.22, sp, 8) : null;
      if (hl) { drawBlock(g, hl, cx, y, restCol, d, sp); y += hl.h + ih * 0.03; }
      var bodyH = ih * (d.barcode ? 0.4 : 0.6);
      if (bodyTxt) {
        var bf = fit(g, bodyTxt, FONTS.sans, 600, Math.min(ih * 0.05, iw * 0.085) * scale, iw, bodyH, 0, 7);
        drawBlock(g, bf, cx, y, restCol, { effect: 'plain' }, 0); y += bf.h;
      }
      if (d.barcode) { var bw = Math.min(iw, ih * 0.5), bh = bw * 0.5; drawBarcode(g, cx - bw / 2, h - pad - bh, bw, bh); }
      return;
    }

    var items = [], tot = 0, gap = ih * 0.035;
    var hSize = role === 'side' ? Math.min(ih * 0.16, iw * 0.2) : Math.min(ih * 0.26, iw * 0.24);
    var areaW = iw, areaH = ih;
    var detail = (role === 'full' && d.details) ? fit(g, caps(d.details), FONTS.sans, 700, Math.max(8, Math.min(ih * 0.045, iw * 0.07)) * scale, iw, ih * 0.16, 0.08, 7) : null;
    if (detail) areaH = ih - detail.h - gap;
    var stackW = areaW, stackH = areaH, offX = 0, offY = 0, circle = false;
    if (badge && d.badge === 'circle') {
      circle = true;
      var dia = Math.min(areaW, areaH) * 0.98;
      stackW = stackH = dia * 0.7; offX = (areaW - dia * 0.7) / 2; offY = (areaH - dia * 0.7) / 2;
    } else if (badge) { stackW = areaW * 0.86; offX = (areaW - stackW) / 2; stackH = areaH * 0.7; }

    if (role === 'full' && logo) {
      var lh = stackH * 0.28 * scale, ir = logo.width / logo.height, lw = lh * ir;
      if (lw > stackW) { lw = stackW; lh = lw / ir; }
      items.push({ type: 'logo', h: lh, w: lw }); tot += lh + gap;
    }
    var head = d.headline ? fit(g, caps(d.headline), fam, wt, hSize * scale, stackW, stackH * (logo ? 0.55 : 0.7), sp, 8) : null;
    if (head) { items.push({ type: 'text', f: head, h: head.h, sp: sp }); tot += head.h + gap; }
    var tag = d.tagline ? fit(g, caps(d.tagline), role === 'side' ? fam : FONTS.sans, role === 'side' ? wt : 600, Math.max(9, (head ? head.size : hSize) * 0.36), stackW, stackH * 0.2, Math.min(0.12, sp + 0.04), 7) : null;
    if (tag) { items.push({ type: 'text', f: tag, h: tag.h, sp: Math.min(0.12, sp + 0.04) }); tot += tag.h + gap; }
    tot -= gap;
    if (!items.length && !detail && !d.frame) return;

    var top = pad + offY + Math.max(0, (stackH - tot) / 2);
    if (!badge) { top = pad + Math.max(0, (areaH - tot) / 2); offX = 0; }
    var sx = pad + offX + stackW / 2;
    if (items.length) {
      if (badge) {
        g.save(); g.fillStyle = badgeFill;
        if (circle) { g.beginPath(); g.arc(pad + areaW / 2, pad + areaH / 2, Math.min(areaW, areaH) * 0.49, 0, 6.2832); g.fill(); g.strokeStyle = mainCol; g.globalAlpha = 0.5; g.lineWidth = Math.max(1, k * 0.35); g.beginPath(); g.arc(pad + areaW / 2, pad + areaH / 2, Math.min(areaW, areaH) * 0.45, 0, 6.2832); g.stroke(); }
        else if (d.badge === 'pill') { rrect(g, pad + offX - pad * 0.3, top - pad * 0.45, stackW + pad * 0.6, tot + pad * 0.9, (tot + pad) / 2); g.fill(); }
        else { g.fillRect(0, top - pad * 0.5, w, tot + pad); g.globalAlpha = 0.45; g.fillStyle = mainCol; g.fillRect(0, top - pad * 0.5 + 3, w, 1.5); g.fillRect(0, top + tot + pad * 0.5 - 4.5, w, 1.5); }
        g.restore();
      }
      var yy = top;
      items.forEach(function (it) {
        if (it.type === 'logo') g.drawImage(logo, sx - it.w / 2, yy, it.w, it.h);
        else drawBlock(g, it.f, sx, yy, mainCol, d, it.sp);
        yy += it.h + gap;
      });
    }
    if (detail) drawBlock(g, detail, cx, h - pad - detail.h, restCol, { effect: 'plain' }, 0.08);
  }

  function frame(g, w, h, k, d, ref) {
    if (!d.frame || d.frame === 'none') return;
    var col = d.textColor || contrast(ref), ins = Math.max(3, Math.min(w, h) * 0.045);
    g.save(); g.strokeStyle = col; g.globalAlpha = 0.85;
    g.lineWidth = Math.max(1.5, k * 0.5); g.strokeRect(ins, ins, w - ins * 2, h - ins * 2);
    if (d.frame === 'double') { var i2 = ins + Math.max(3, k * 1.6); g.lineWidth = Math.max(1, k * 0.25); g.strokeRect(i2, i2, w - i2 * 2, h - i2 * 2); }
    g.restore();
  }

  function overlay(g, net, k, cw, ch, d, logo, ref) {
    var list = targets(net, d.where);
    list.forEach(function (t) {
      var p = net.byId[t.id]; if (!p) return;
      var r = rectOf(p.poly);
      if (t.id === 'SHEET' && net.cyl) { r = { x: r.x + r.w * 0.33, y: r.y + r.h * 0.08, w: r.w * 0.34, h: r.h * 0.84 }; }
      if (t.id === 'SHEET' && net.cone) { r = { x: r.x + r.w * 0.3, y: r.y + r.h * 0.2, w: r.w * 0.4, h: r.h * 0.6 }; }
      if (t.id === 'SHEET' && net.pillow) { r = { x: r.x + r.w * 0.3, y: r.y + r.h * 0.12, w: r.w * 0.4, h: r.h * 0.76 }; }
      var X = r.x * k, Y = r.y * k, Wp = r.w * k, Hp = r.h * k;
      g.save();
      g.beginPath(); g.rect(X, Y, Wp, Hp); g.clip();
      g.translate(X, Y);
      frame(g, Wp, Hp, k, d, ref);
      if (d.rotate && t.role !== 'back' && Hp > Wp * 1.15) {
        g.translate(Wp / 2, Hp / 2); g.rotate(-Math.PI / 2); g.translate(-Hp / 2, -Wp / 2);
        content(g, Hp, Wp, k, t.role, d, ref, logo);
      } else content(g, Wp, Hp, k, t.role, d, ref, logo);
      g.restore();
    });
  }

  function preset(name, cur) {
    var p = PRESETS[name]; if (!p) return cur;
    var out = {}, key;
    for (key in DEFAULTS) out[key] = DEFAULTS[key];
    ['headline', 'tagline', 'details', 'backText'].forEach(function (f) { out[f] = cur[f] || ''; });
    out.barcode = cur.barcode;
    for (key in p) if (key !== 'sample') out[key] = p[key];
    if (p.sample) ['headline', 'tagline', 'details', 'backText'].forEach(function (f) { if (!out[f]) out[f] = p.sample[f]; });
    return out;
  }

  root.PackDielineDesign = { DEFAULTS: DEFAULTS, FONTS: FONTS, WEIGHT: WEIGHT, PRESETS: PRESETS, base: base, overlay: overlay, preset: preset, targets: targets, contrast: contrast };
})(window);
