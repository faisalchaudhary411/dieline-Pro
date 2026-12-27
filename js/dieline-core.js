/**
 * Foldmock core — one geometry model for every box style.
 *
 * Each style is described as a tree of flat PANELS joined by HINGES (creases).
 * From that single description we derive:
 *   - the 2D dieline  (cut lines = panel edges that are not hinges, creases = hinges)
 *   - the 3D fold     (every hinge rotates its child panel about the crease line)
 * so the 3D preview can never disagree with the exported SVG / PDF / DXF.
 *
 * Coordinates: millimetres, x right, y DOWN (SVG convention), printed face towards the viewer.
 * Positive hinge angle = fold AWAY from the printed face (the normal way a carton is folded).
 */
(function (root) {
  'use strict';

  var EPS = 1e-6;
  var D2R = Math.PI / 180;

  /* ---- tiny 4x4 matrix helpers (column-major, same layout as THREE.Matrix4) ---- */
  function mIdentity() { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  function mMul(a, b) {
    var o = new Array(16);
    for (var c = 0; c < 4; c++) {
      for (var r = 0; r < 4; r++) {
        var s = 0;
        for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
        o[c * 4 + r] = s;
      }
    }
    return o;
  }
  function mTranslate(x, y, z) { var m = mIdentity(); m[12] = x; m[13] = y; m[14] = z; return m; }
  function mRotAxis(ux, uy, uz, ang) {
    var c = Math.cos(ang), s = Math.sin(ang), t = 1 - c;
    return [
      t * ux * ux + c, t * ux * uy + s * uz, t * ux * uz - s * uy, 0,
      t * ux * uy - s * uz, t * uy * uy + c, t * uy * uz + s * ux, 0,
      t * ux * uz + s * uy, t * uy * uz - s * ux, t * uz * uz + c, 0,
      0, 0, 0, 1
    ];
  }
  function mApply(m, x, y, z) {
    return [
      m[0] * x + m[4] * y + m[8] * z + m[12],
      m[1] * x + m[5] * y + m[9] * z + m[13],
      m[2] * x + m[6] * y + m[10] * z + m[14]
    ];
  }
  function mRotAboutLine(px, py, pz, ux, uy, uz, ang) {
    return mMul(mTranslate(px, py, pz), mMul(mRotAxis(ux, uy, uz, ang), mTranslate(-px, -py, -pz)));
  }

  /* ---- geometry helpers ---- */
  function rect(x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }

  function arc(cx, cy, r, a0, a1, n) {
    var pts = [];
    for (var i = 0; i <= n; i++) {
      var a = (a0 + (a1 - a0) * (i / n)) * D2R;
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    return pts;
  }

  /** flap with a straight hinge edge and rounded outer corners. dir 'up'|'down'. */
  function roundedFlap(xa, xb, y, depth, r, dir) {
    r = Math.max(0, Math.min(r, depth * 0.9, (xb - xa) / 2 - 0.1));
    var s = dir === 'up' ? -1 : 1;
    var pts = [[xa, y]];
    if (r > 0.05) {
      pts.push([xa, y + s * (depth - r)]);
      if (dir === 'up') {
        pts = pts.concat(arc(xa + r, y + s * (depth - r), r, 180, 270, 6));
        pts = pts.concat(arc(xb - r, y + s * (depth - r), r, 270, 360, 6));
      } else {
        pts = pts.concat(arc(xa + r, y + s * (depth - r), r, 180, 90, 6));
        pts = pts.concat(arc(xb - r, y + s * (depth - r), r, 90, 0, 6));
      }
    } else {
      pts.push([xa, y + s * depth], [xb, y + s * depth]);
    }
    pts.push([xb, y]);
    return pts;
  }

  /** trapezoid dust flap on a hinge (xa..xb at y), extending d up/down with chamfered corners */
  function dustFlap(xa, xb, y, d, ch, dir) {
    var s = dir === 'up' ? -1 : 1;
    return [[xa, y], [xa, y + s * (d - ch)], [xa + ch, y + s * d], [xb - ch, y + s * d], [xb, y + s * (d - ch)], [xb, y]];
  }

  function centroid(poly) {
    var x = 0, y = 0;
    poly.forEach(function (p) { x += p[0]; y += p[1]; });
    return [x / poly.length, y / poly.length];
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  /* ------------------------------------------------------------------ */
  /* Net: a tree of panels                                               */
  /* ------------------------------------------------------------------ */
  function Net(opts) {
    this.panels = [];
    this.byId = {};
    this.extraCuts = [];
    this.extraPaths = [];
    this.extraCreases = [];
    this.warnings = [];
    this.opts = opts || {};
  }
  /**
   * @param id     unique name
   * @param poly   [[x,y],...] flat outline
   * @param parent parent panel id or null (root)
   * @param hinge  {a:[x,y], b:[x,y], angle:deg, stage:int}
   * @param depth  stacking depth (0 = outermost layer, larger = deeper inside the box)
   */
  Net.prototype.add = function (id, poly, parent, hinge, depth, label) {
    var p = { id: id, poly: poly.map(function (q) { return [q[0], q[1]]; }), parent: parent || null, hinge: hinge || null, depth: depth || 0, label: label || '' };
    this.panels.push(p);
    this.byId[id] = p;
    return p;
  };
  /** punch a closed hole through a panel (cut in 2D, real hole in 3D) */
  Net.prototype.hole = function (id, pts) {
    var p = this.byId[id];
    (p.holes = p.holes || []).push(pts.map(function (q) { return [q[0], q[1]]; }));
    this.extraPaths.push({ pts: pts.map(function (q) { return [q[0], q[1]]; }), closed: true });
  };
  Net.prototype.cut = function (x1, y1, x2, y2) { this.extraCuts.push([x1, y1, x2, y2]); };

  /** shift so the bounding box starts at (0,0) */
  Net.prototype.normalise = function () {
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    this.panels.forEach(function (p) {
      p.poly.forEach(function (q) {
        if (q[0] < minX) minX = q[0]; if (q[1] < minY) minY = q[1];
        if (q[0] > maxX) maxX = q[0]; if (q[1] > maxY) maxY = q[1];
      });
    });
    var dx = -minX, dy = -minY;
    var mv = function (q) { q[0] += dx; q[1] += dy; };
    this.panels.forEach(function (p) {
      p.poly.forEach(mv);
      if (p.hinge) { mv(p.hinge.a); mv(p.hinge.b); }
      if (p.holes) p.holes.forEach(function (h) { h.forEach(mv); });
    });
    if (this.cone) mv(this.cone.apex);
    this.extraCuts.forEach(function (c) { c[0] += dx; c[1] += dy; c[2] += dx; c[3] += dy; });
    this.extraPaths.forEach(function (pa) { pa.pts.forEach(mv); });
    this.extraCreases.forEach(function (c) { c[0] += dx; c[1] += dy; c[2] += dx; c[3] += dy; });
    this.totalW = maxX - minX;
    this.totalH = maxY - minY;
  };

  /** derive cut polylines (panel edges minus hinges) and crease segments */
  Net.prototype.derive2D = function () {
    var segs = [];
    this.panels.forEach(function (p) {
      var n = p.poly.length;
      for (var i = 0; i < n; i++) {
        var a = p.poly[i], b = p.poly[(i + 1) % n];
        if (Math.abs(a[0] - b[0]) < EPS && Math.abs(a[1] - b[1]) < EPS) continue;
        segs.push([a[0], a[1], b[0], b[1]]);
      }
    });
    this.extraCuts.forEach(function (c) { segs.push(c.slice()); });

    var lines = {};
    function lineKey(s) {
      var dx = s[2] - s[0], dy = s[3] - s[1];
      var len = Math.sqrt(dx * dx + dy * dy);
      var ux = dx / len, uy = dy / len;
      if (ux < -EPS || (Math.abs(ux) < EPS && uy < 0)) { ux = -ux; uy = -uy; }
      var off = -uy * s[0] + ux * s[1];
      var ang = Math.round(Math.atan2(uy, ux) * 1e5) / 1e5;
      var key = ang + '|' + (Math.round(off * 1e3) / 1e3);
      if (!lines[key]) lines[key] = { ux: ux, uy: uy, off: off, iv: [] };
      var s0 = ux * s[0] + uy * s[1], s1 = ux * s[2] + uy * s[3];
      return { l: lines[key], lo: Math.min(s0, s1), hi: Math.max(s0, s1) };
    }
    segs.forEach(function (s) { var k = lineKey(s); k.l.iv.push([k.lo, k.hi]); });

    var hinges = [];
    this.panels.forEach(function (p) { if (p.hinge) hinges.push(p.hinge); });
    hinges.forEach(function (h) {
      var k = lineKey([h.a[0], h.a[1], h.b[0], h.b[1]]);
      var l = k.l, out = [];
      l.iv.forEach(function (iv) {
        if (k.hi <= iv[0] + EPS || k.lo >= iv[1] - EPS) { out.push(iv); return; }
        if (iv[0] < k.lo - EPS) out.push([iv[0], k.lo]);
        if (iv[1] > k.hi + EPS) out.push([k.hi, iv[1]]);
      });
      l.iv = out;
    });

    var cutSegs = [];
    Object.keys(lines).forEach(function (key) {
      var l = lines[key];
      var iv = l.iv.filter(function (v) { return v[1] - v[0] > 1e-4; }).sort(function (a, b) { return a[0] - b[0]; });
      var merged = [];
      iv.forEach(function (v) {
        var last = merged[merged.length - 1];
        if (last && v[0] <= last[1] + 1e-4) last[1] = Math.max(last[1], v[1]);
        else merged.push([v[0], v[1]]);
      });
      merged.forEach(function (v) {
        var nx = -l.uy, ny = l.ux;
        cutSegs.push([v[0] * l.ux + l.off * nx, v[0] * l.uy + l.off * ny, v[1] * l.ux + l.off * nx, v[1] * l.uy + l.off * ny]);
      });
    });

    // chain into polylines
    var key = function (x, y) { return Math.round(x * 1e3) + ',' + Math.round(y * 1e3); };
    var adj = {};
    cutSegs.forEach(function (s, i) {
      var k1 = key(s[0], s[1]), k2 = key(s[2], s[3]);
      (adj[k1] = adj[k1] || []).push({ i: i, end: 0 });
      (adj[k2] = adj[k2] || []).push({ i: i, end: 1 });
    });
    var used = {}, paths = [];
    function walk(startIdx, startEnd) {
      var pts = [], s = cutSegs[startIdx];
      used[startIdx] = true;
      pts.push(startEnd === 0 ? [s[0], s[1]] : [s[2], s[3]]);
      var cur = startEnd === 0 ? [s[2], s[3]] : [s[0], s[1]];
      pts.push(cur);
      for (;;) {
        var list = adj[key(cur[0], cur[1])] || [], nxt = null;
        for (var j = 0; j < list.length; j++) if (!used[list[j].i]) { nxt = list[j]; break; }
        if (!nxt) break;
        used[nxt.i] = true;
        var t = cutSegs[nxt.i];
        cur = nxt.end === 0 ? [t[2], t[3]] : [t[0], t[1]];
        pts.push(cur);
      }
      return pts;
    }
    Object.keys(adj).forEach(function (k) {
      if (adj[k].length === 1 && !used[adj[k][0].i]) paths.push({ pts: walk(adj[k][0].i, adj[k][0].end), closed: false });
    });
    cutSegs.forEach(function (s, i) { if (!used[i]) paths.push({ pts: walk(i, 0), closed: true }); });
    paths.forEach(function (p) {
      var f = p.pts[0], l = p.pts[p.pts.length - 1];
      if (Math.abs(f[0] - l[0]) < 1e-3 && Math.abs(f[1] - l[1]) < 1e-3) { p.closed = true; p.pts.pop(); } else p.closed = false;
    });
    paths.forEach(function (p) {
      var pts = p.pts, out = [], n = pts.length;
      for (var i = 0; i < n; i++) {
        var a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n];
        if (!p.closed && (i === 0 || i === n - 1)) { out.push(b); continue; }
        var cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
        if (Math.abs(cr) > 1e-6) out.push(b);
      }
      p.pts = out;
    });
    this.cutPaths = paths.concat(this.extraPaths);
    this.creases = hinges.map(function (h) { return [h.a[0], h.a[1], h.b[0], h.b[1]]; }).concat(this.extraCreases);
  };

  /** 3D data: hinge axes, rotation sign, interior offset directions */
  Net.prototype.prepare3D = function () {
    var maxStage = 0;
    this.panels.forEach(function (p) {
      p.cen = centroid(p.poly);
      if (p.hinge) {
        var h = p.hinge;
        var dx = h.b[0] - h.a[0], dy = -(h.b[1] - h.a[1]);
        var len = Math.sqrt(dx * dx + dy * dy);
        dx /= len; dy /= len;
        var vx = p.cen[0] - h.a[0], vy = -(p.cen[1] - h.a[1]);
        var z = dx * vy - dy * vx;            // >0: +theta would lift the child towards the viewer
        h.sign = z > 0 ? -1 : 1;
        h.ax = h.a[0]; h.ay = -h.a[1]; h.dx = dx; h.dy = dy;
        if (h.stage > maxStage) maxStage = h.stage;
      }
    });
    this.stages = maxStage + 1;

    var tt = this.opts.thickness || 0.35;
    var worlds = this.worldMatrices(1, true);
    var mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    this.panels.forEach(function (p) {
      p.poly.forEach(function (q) {
        var w = mApply(worlds[p.id], q[0], -q[1], 0);
        for (var i = 0; i < 3; i++) { if (w[i] < mn[i]) mn[i] = w[i]; if (w[i] > mx[i]) mx[i] = w[i]; }
      });
    });
    var c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
    this.finalBox = { min: mn, max: mx, centre: c };
    this.panels.forEach(function (p) {
      var wm = worlds[p.id];
      var o = mApply(wm, p.cen[0], -p.cen[1], 0);
      var n = [wm[8], wm[9], wm[10]];
      var d = (c[0] - o[0]) * n[0] + (c[1] - o[1]) * n[1] + (c[2] - o[2]) * n[2];
      p.dz = (d >= 0 ? 1 : -1) * p.depth * tt;
      /* flat folded stack (brochures, cards): the centre test is ambiguous, so stack every layer behind the cover */
      if (mx[2] - mn[2] < 4 * tt + 1 && p.depth > 0) p.dz = -(n[2] >= 0 ? 1 : -1) * p.depth * tt;
    });
  };

  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

  /** world matrix per panel at fold progress t (0 flat … 1 folded) */
  Net.prototype.worldMatrices = function (t, noOffset) {
    var out = {}, S = this.stages || 1;
    function prog(stage) {
      var span = 1 / S, lo = stage * span * 0.82, hi = lo + span * 1.18;
      return ease((t - lo) / (hi - lo));
    }
    this.panels.forEach(function (p) {
      var m;
      if (!p.parent) m = mIdentity();
      else {
        var h = p.hinge;
        var ang = h.sign * h.angle * D2R * (t >= 1 ? 1 : prog(h.stage));
        m = mMul(out[p.parent], mRotAboutLine(h.ax, h.ay, 0, h.dx, h.dy, 0, ang));
      }
      out[p.id] = m;
    });
    if (!noOffset) {
      this.panels.forEach(function (p) { if (p.dz) out[p.id] = mMul(out[p.id], mTranslate(0, 0, p.dz)); });
    }
    return out;
  };

  Net.prototype.foldedPolys = function (t) {
    var w = this.worldMatrices(t === undefined ? 1 : t), res = {};
    this.panels.forEach(function (p) { res[p.id] = p.poly.map(function (q) { return mApply(w[p.id], q[0], -q[1], 0); }); });
    return res;
  };

  /* ------------------------------------------------------------------ */
  /* Styles                                                              */
  /* ------------------------------------------------------------------ */
  var styles = {};

  /** four-wall tube (L | W | L | W) with glue flap */
  function tubeNet(p, topH) {
    var L = p.L, W = p.W, H = p.H, g = p.glue;
    var net = new Net({ thickness: p.thickness });
    var x0 = 0, x1 = g, x2 = x1 + L, x3 = x2 + W, x4 = x3 + L, x5 = x4 + W;
    var yBT = topH, yBB = topH + H;
    var taper = Math.min(5, g * 0.35);
    if (g > W * 0.95) net.warnings.push('Glue flap is wider than the box depth, so it would hit the opposite wall. Keep it under ' + (W * 0.9).toFixed(0) + ' mm.');
    net.add('P1', rect(x1, yBT, x2, yBB), null, null, 0, 'Front');
    net.add('P2', rect(x2, yBT, x3, yBB), 'P1', { a: [x2, yBT], b: [x2, yBB], angle: 90, stage: 0 }, 0, 'Side');
    net.add('P3', rect(x3, yBT, x4, yBB), 'P2', { a: [x3, yBT], b: [x3, yBB], angle: 90, stage: 0 }, 0, 'Back');
    net.add('P4', rect(x4, yBT, x5, yBB), 'P3', { a: [x4, yBT], b: [x4, yBB], angle: 90, stage: 0 }, 0, 'Side');
    net.add('G', [[x1, yBT], [x0, yBT + taper], [x0, yBB - taper], [x1, yBB]], 'P1', { a: [x1, yBT], b: [x1, yBB], angle: 90, stage: 0 }, 1, 'Glue');
    return { net: net, x: [x0, x1, x2, x3, x4, x5], yBT: yBT, yBB: yBB };
  }

  function dustDepth(p) { return clamp(Math.min(p.W * 0.65, p.H * 0.35, p.L / 2 - 1), 3, 60); }

  function addDust(t, p, y, dir, stage, prefix) {
    var d = dustDepth(p), ch = Math.min(6, d * 0.35);
    t.net.add(prefix + 'd2', dustFlap(t.x[2], t.x[3], y, d, ch, dir), 'P2', { a: [t.x[2], y], b: [t.x[3], y], angle: 90, stage: stage }, 2, 'Dust flap');
    t.net.add(prefix + 'd4', dustFlap(t.x[4], t.x[5], y, d, ch, dir), 'P4', { a: [t.x[4], y], b: [t.x[5], y], angle: 90, stage: stage }, 2, 'Dust flap');
  }

  function addLidTuck(t, p, parentId, xs, xe, y, dir, stageLid, stageTuck, prefix) {
    var W = p.W, k = p.tuck, s = dir === 'up' ? -1 : 1, ti = 1.5, r = Math.min(6, k * 0.45);
    t.net.add(prefix + 'lid', rect(xs, Math.min(y, y + s * W), xe, Math.max(y, y + s * W)), parentId, { a: [xs, y], b: [xe, y], angle: 90, stage: stageLid }, 0, 'Lid');
    var yl = y + s * W;
    t.net.add(prefix + 'tuck', roundedFlap(xs + ti, xe - ti, yl, k, r, dir), prefix + 'lid', { a: [xs + ti, yl], b: [xe - ti, yl], angle: 90, stage: stageTuck }, 1, 'Tuck');
  }

  function buildTuckEnd(p, same) {
    var t = tubeNet(p, p.W + p.tuck);
    var x = t.x;
    addDust(t, p, t.yBT, 'up', 1, 'T');
    addDust(t, p, t.yBB, 'down', 1, 'B');
    var top = same ? ['P3', x[3], x[4]] : ['P1', x[1], x[2]];
    addLidTuck(t, p, top[0], top[1], top[2], t.yBT, 'up', 2, 3, 'T');
    addLidTuck(t, p, 'P3', x[3], x[4], t.yBB, 'down', 2, 3, 'B');
    if (p.tuck > p.W) t.net.warnings.push('Tuck flap is deeper than the box depth. Shorten it so it does not buckle.');
    return t.net;
  }
  styles.rte = function (p) { return buildTuckEnd(p, false); };
  styles.ste = function (p) { return buildTuckEnd(p, true); };

  /** snap-lock bottom with locking tongue (auto-lock, gable) */
  function addLockBottom(t, p) {
    var L = p.L, W = p.W, x = t.x, yBB = t.yBB;
    var s = clamp(Math.min(L / 2 - 1, W * 0.5), 3, 60), ch = Math.min(5, s * 0.35);
    t.net.add('Bd2', dustFlap(x[2], x[3], yBB, s, ch, 'down'), 'P2', { a: [x[2], yBB], b: [x[3], yBB], angle: 90, stage: 1 }, 3, 'Inner flap');
    t.net.add('Bd4', dustFlap(x[4], x[5], yBB, s, ch, 'down'), 'P4', { a: [x[4], yBB], b: [x[5], yBB], angle: 90, stage: 1 }, 3, 'Inner flap');
    var d3 = W / 2 + 1, d1 = W / 2 + 3, c = 2;
    t.net.add('Bf3', [[x[3], yBB], [x[3], yBB + d3 - c], [x[3] + c, yBB + d3], [x[4] - c, yBB + d3], [x[4], yBB + d3 - c], [x[4], yBB]], 'P3', { a: [x[3], yBB], b: [x[4], yBB], angle: 90, stage: 2 }, 2, 'Bottom flap');
    t.net.add('Bf1', [[x[1], yBB], [x[1], yBB + d1 - c], [x[1] + c, yBB + d1], [x[2] - c, yBB + d1], [x[2], yBB + d1 - c], [x[2], yBB]], 'P1', { a: [x[1], yBB], b: [x[2], yBB], angle: 90, stage: 3 }, 0, 'Bottom flap');
    var tw = clamp(L * 0.4, 8, 40), tl = clamp(W * 0.3, 5, 10), cx = (x[1] + x[2]) / 2, yT = yBB + d1;
    t.net.add('Btg', [[cx - tw / 2, yT], [cx - tw / 2 + 1.5, yT + tl], [cx + tw / 2 - 1.5, yT + tl], [cx + tw / 2, yT]], 'Bf1', { a: [cx - tw / 2, yT], b: [cx + tw / 2, yT], angle: 90, stage: 4 }, 0, 'Lock tongue');
    var cx3 = (x[3] + x[4]) / 2, ySlit = yBB + (W - d1);
    if (W - d1 < 2 || W - d1 > d3 - 2) t.net.warnings.push('Box depth is too small for the snap-lock bottom. Increase W.');
    t.net.cut(cx3 - tw / 2, ySlit, cx3 + tw / 2, ySlit);
  }

  styles.alb = function (p) {
    var t = tubeNet(p, p.W + p.tuck);
    addDust(t, p, t.yBT, 'up', 1, 'T');
    addLidTuck(t, p, 'P3', t.x[3], t.x[4], t.yBT, 'up', 2, 3, 'T');
    addLockBottom(t, p);
    return t.net;
  };

  styles.gable = function (p) {
    var L = p.L, W = p.W, G = Math.max(10, p.tuck);
    var S = Math.sqrt((W / 2) * (W / 2) + G * G);
    var theta = Math.atan2(W / 2, G) / D2R;
    var hT = clamp(G * 0.6, 14, 30);
    var t = tubeNet(p, S + hT);
    var n = t.net, x = t.x, yBT = t.yBT, yBB = t.yBB;
    // triangular gable ends are part of the side panels (no crease)
    n.byId.P2.poly = [[x[2], yBT], [x[2], yBB], [x[3], yBB], [x[3], yBT], [(x[2] + x[3]) / 2, yBT - G]];
    n.byId.P4.poly = [[x[4], yBT], [x[4], yBB], [x[5], yBB], [x[5], yBT], [(x[4] + x[5]) / 2, yBT - G]];
    [['P1', 1, 2, 'R1'], ['P3', 3, 4, 'R3']].forEach(function (s) {
      var xs = x[s[1]], xe = x[s[2]], yR = yBT - S;
      n.add(s[3], rect(xs, yR, xe, yBT), s[0], { a: [xs, yBT], b: [xe, yBT], angle: theta, stage: 2 }, 0, 'Roof');
      n.add(s[3] + 'h', roundedFlap(xs, xe, yR, hT, 5, 'up'), s[3], { a: [xs, yR], b: [xe, yR], angle: -theta, stage: 3 }, s[0] === 'P1' ? 0 : 1, 'Handle');
      var sw = clamp(L * 0.4, 14, 44), sh = 7, cy = yR - hT * 0.5, cx = (xs + xe) / 2;
      var pts = arc(cx + sw / 2 - sh / 2, cy, sh / 2, -90, 90, 8).concat(arc(cx - sw / 2 + sh / 2, cy, sh / 2, 90, 270, 8));
      n.extraPaths.push({ pts: pts, closed: true });
    });
    addLockBottom(t, p);
    return n;
  };

  /** Mailer: bottom in the centre, walls fold up, lid + tuck, front lip, corner tabs */
  styles.mailer = function (p) {
    var L = p.L, W = p.W, H = p.H, k = p.tuck;
    var net = new Net({ thickness: p.thickness });
    var c = clamp(p.glue, 5, Math.max(5, (W - 1) / 2));
    var lipD = Math.max(k + 3, H * 0.45);
    var f = clamp(H * 0.8, 8, 25);
    var xB = Math.max(H, c, f), xE = xB + L;
    var yLid = k, yBW = k + W, yB = yBW + H, yFW = yB + W, yLip = yFW + H;
    net.add('B', rect(xB, yB, xE, yFW), null, null, 0, 'Bottom');
    net.add('BW', rect(xB, yBW, xE, yB), 'B', { a: [xB, yB], b: [xE, yB], angle: 90, stage: 0 }, 0, 'Back wall');
    net.add('FW', rect(xB, yFW, xE, yLip), 'B', { a: [xB, yFW], b: [xE, yFW], angle: 90, stage: 0 }, 0, 'Front wall');
    net.add('SL', rect(xB - H, yB, xB, yFW), 'B', { a: [xB, yB], b: [xB, yFW], angle: 90, stage: 0 }, 0, 'Side');
    net.add('SR', rect(xE, yB, xE + H, yFW), 'B', { a: [xE, yB], b: [xE, yFW], angle: 90, stage: 0 }, 0, 'Side');
    var ch = Math.min(4, c * 0.4, H * 0.2);
    function tab(id, par, xa, dirx, ya, yb) {
      var xo = xa + dirx * c;
      net.add(id, [[xa, ya], [xo, ya + ch], [xo, yb - ch], [xa, yb]], par, { a: [xa, ya], b: [xa, yb], angle: 90, stage: 1 }, 1, 'Corner tab');
    }
    tab('BWl', 'BW', xB, -1, yBW, yB); tab('BWr', 'BW', xE, 1, yBW, yB);
    tab('FWl', 'FW', xB, -1, yFW, yLip); tab('FWr', 'FW', xE, 1, yFW, yLip);
    net.add('LID', rect(xB, yLid, xE, yBW), 'BW', { a: [xB, yBW], b: [xE, yBW], angle: 90, stage: 2 }, 0, 'Lid');
    net.add('LDl', [[xB, yLid], [xB - f + 3, yLid + 3], [xB - f + 3, yBW - 3], [xB, yBW]], 'LID', { a: [xB, yLid], b: [xB, yBW], angle: 90, stage: 3 }, 2, 'Lid flap');
    net.add('LDr', [[xE, yLid], [xE + f - 3, yLid + 3], [xE + f - 3, yBW - 3], [xE, yBW]], 'LID', { a: [xE, yLid], b: [xE, yBW], angle: 90, stage: 3 }, 2, 'Lid flap');
    var ti = 2, r = Math.min(5, k * 0.45);
    net.add('TK', roundedFlap(xB + ti, xE - ti, yLid, k, r, 'up'), 'LID', { a: [xB + ti, yLid], b: [xE - ti, yLid], angle: 90, stage: 3 }, 1, 'Tuck');
    var lc = Math.min(4, lipD * 0.4);
    net.add('FL', [[xB, yLip], [xB + lc, yLip + lipD], [xE - lc, yLip + lipD], [xE, yLip]], 'FW', { a: [xB, yLip], b: [xE, yLip], angle: 180, stage: 1 }, 2, 'Front lip');
    if (k > lipD) net.warnings.push('Lid tuck is deeper than the front lip pocket.');
    net.opts.orient = 'tray';
    return net;
  };

  styles.hexagon = function (p) {
    var s = p.L, tH = clamp(p.W, 6, s * 0.55), H = p.H, g = p.glue, k = p.tuck;
    var a = s * Math.sqrt(3) / 2;
    var net = new Net({ thickness: p.thickness });
    var yBT = 2 * a + k, yBB = yBT + H;
    var X = [], i;
    for (i = 0; i <= 6; i++) X.push(g + i * s);
    net.add('P1', rect(X[0], yBT, X[1], yBB), null, null, 0, 'Panel 1');
    for (i = 2; i <= 6; i++) {
      net.add('P' + i, rect(X[i - 1], yBT, X[i], yBB), 'P' + (i - 1), { a: [X[i - 1], yBT], b: [X[i - 1], yBB], angle: 60, stage: 0 }, 0, 'Panel ' + i);
    }
    var tp = Math.min(5, g * 0.35);
    net.add('G', [[X[0], yBT], [0, yBT + tp], [0, yBB - tp], [X[0], yBB]], 'P1', { a: [X[0], yBT], b: [X[0], yBB], angle: 60, stage: 0 }, 1, 'Glue');
    function hexAt(xa, xb, yEdge, dir) {
      var sg = dir === 'down' ? 1 : -1;
      return [[xa, yEdge], [xb, yEdge], [xb + s / 2, yEdge + sg * a], [xb, yEdge + sg * 2 * a], [xa, yEdge + sg * 2 * a], [xa - s / 2, yEdge + sg * a]];
    }
    var base = hexAt(X[0], X[1], yBB, 'down');
    net.add('BASE', base, 'P1', { a: [X[0], yBB], b: [X[1], yBB], angle: 90, stage: 1 }, 1, 'Base');
    var ctr = [(X[0] + X[1]) / 2, yBB + a], ins = tH / Math.tan(55 * D2R);
    for (i = 1; i < 6; i++) {
      var v1 = base[i], v2 = base[(i + 1) % 6];
      var ex = v2[0] - v1[0], ey = v2[1] - v1[1], el = Math.sqrt(ex * ex + ey * ey);
      ex /= el; ey /= el;
      var mx = (v1[0] + v2[0]) / 2 - ctr[0], my = (v1[1] + v2[1]) / 2 - ctr[1], ml = Math.sqrt(mx * mx + my * my);
      var nx = mx / ml, ny = my / ml;
      net.add('BT' + i, [v1, [v1[0] + nx * tH + ex * ins, v1[1] + ny * tH + ey * ins], [v2[0] + nx * tH - ex * ins, v2[1] + ny * tH - ey * ins], v2],
        'BASE', { a: v1.slice(), b: v2.slice(), angle: 90, stage: 2 }, 2, 'Base tab');
    }
    net.add('LID', hexAt(X[3], X[4], yBT, 'up'), 'P4', { a: [X[3], yBT], b: [X[4], yBT], angle: 90, stage: 3 }, 0, 'Lid');
    var yL = yBT - 2 * a, ti = 1.5, r = Math.min(5, k * 0.45);
    net.add('TK', roundedFlap(X[3] + ti, X[4] - ti, yL, k, r, 'up'), 'LID', { a: [X[3] + ti, yL], b: [X[4] - ti, yL], angle: 90, stage: 4 }, 1, 'Tuck');
    if (tH > H * 0.9) net.warnings.push('Base tabs are taller than the body.');
    return net;
  };

  styles.sleeve = function (p) {
    var L = p.L, bandH = p.W, D = p.H, g = p.glue;
    var net = new Net({ thickness: p.thickness });
    var x0 = 0, x1 = g, x2 = x1 + L, x3 = x2 + D, x4 = x3 + L, x5 = x4 + D, tp = Math.min(5, g * 0.35);
    net.add('P1', rect(x1, 0, x2, bandH), null, null, 0, 'Front');
    net.add('P2', rect(x2, 0, x3, bandH), 'P1', { a: [x2, 0], b: [x2, bandH], angle: 90, stage: 0 }, 0, 'Side');
    net.add('P3', rect(x3, 0, x4, bandH), 'P2', { a: [x3, 0], b: [x3, bandH], angle: 90, stage: 0 }, 0, 'Back');
    net.add('P4', rect(x4, 0, x5, bandH), 'P3', { a: [x4, 0], b: [x4, bandH], angle: 90, stage: 0 }, 0, 'Side');
    net.add('G', [[x1, 0], [x0, tp], [x0, bandH - tp], [x1, bandH]], 'P1', { a: [x1, 0], b: [x1, bandH], angle: 90, stage: 0 }, 1, 'Glue');
    net.opts.ghost = { w: L, d: D, h: bandH * 3 };
    if (g > D * 0.95) net.warnings.push('Glue flap is wider than the product depth.');
    return net;
  };

  /* Pillow box: curved-edge sheet rolled into a flattened tube (non-rigid, mesh warp in 3D) */
  function ellipsePerimeter(a, b) {
    var h = Math.pow(a - b, 2) / Math.pow(a + b, 2);
    return Math.PI * (a + b) * (1 + 3 * h / (10 + Math.sqrt(4 - 3 * h)));
  }
  styles.pillow = function (p) {
    var L = p.L, W = p.W, B = Math.max(p.H, 4), g = p.glue, ec = clamp(p.tuck, 2, L * 0.25);
    var net = new Net({ thickness: p.thickness });
    var a = W / 2, b = B / 2, C = ellipsePerimeter(a, b), x1 = g;
    function endY(u, top) {
      var f = (((u % (C / 2)) + C / 2) % (C / 2)) / (C / 2);
      var d = ec * (1 - Math.sin(Math.PI * f));
      return top ? d : ec + L - d;
    }
    var N = 48, top = [], bot = [], i;
    for (i = 0; i <= N; i++) { var u = C * i / N; top.push([x1 + u, endY(u, true)]); bot.push([x1 + u, endY(u, false)]); }
    var gt = Math.min(6, g * 0.4);
    var outline = [[0, endY(0, true) + gt]].concat(top, bot.slice().reverse(), [[0, endY(0, false) - gt]]);
    var panel = net.add('SHEET', outline, null, null, 0, 'Sheet');
    panel.warp = true;
    [C / 4, 3 * C / 4, 0].forEach(function (u) { net.extraCreases.push([x1 + u, endY(u, true), x1 + u, endY(u, false)]); });
    net.pillow = { a: a, b: b, C: C, L: L, g: g, x1: x1, ec: ec };
    net.opts.orient = 'warp';
    return net;
  };


  /* ================================================================== */
  /* v3 structures: trays, cards, folds, flat die-cuts, cylinders, cones   */
  /* ================================================================== */
  function rrect(x0, y0, x1, y1, r) {
    r = clamp(r || 0, 0, Math.min(x1 - x0, y1 - y0) / 2 - 0.01);
    if (r < 0.1) return rect(x0, y0, x1, y1);
    return [].concat(arc(x0 + r, y0 + r, r, 180, 270, 6), arc(x1 - r, y0 + r, r, 270, 360, 6), arc(x1 - r, y1 - r, r, 0, 90, 6), arc(x0 + r, y1 - r, r, 90, 180, 6));
  }
  function circlePts(cx, cy, r, n) {
    var pts = [], i; n = n || 72;
    for (i = 0; i < n; i++) { var a = 2 * Math.PI * i / n; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    return pts;
  }

  /** open tray: floor, four walls, corner tabs */
  styles.tray = function (p) {
    var L = p.L, W = p.W, H = p.H, c = clamp(p.glue, 4, Math.max(4, W / 2 - 1));
    var net = new Net({ thickness: p.thickness });
    var xB = Math.max(H, c), xE = xB + L, yBW = 0, yB = H, yFW = H + W, yLip = yFW + H;
    net.add('B', rect(xB, yB, xE, yFW), null, null, 0, 'Floor');
    net.add('BW', rect(xB, yBW, xE, yB), 'B', { a: [xB, yB], b: [xE, yB], angle: 90, stage: 0 }, 0, 'Wall');
    net.add('FW', rect(xB, yFW, xE, yLip), 'B', { a: [xB, yFW], b: [xE, yFW], angle: 90, stage: 0 }, 0, 'Wall');
    net.add('SL', rect(xB - H, yB, xB, yFW), 'B', { a: [xB, yB], b: [xB, yFW], angle: 90, stage: 0 }, 0, 'Wall');
    net.add('SR', rect(xE, yB, xE + H, yFW), 'B', { a: [xE, yB], b: [xE, yFW], angle: 90, stage: 0 }, 0, 'Wall');
    var ch = Math.min(4, c * 0.4, H * 0.2);
    function tab(id, par, xa, dirx, ya, yb) {
      var xo = xa + dirx * c;
      net.add(id, [[xa, ya], [xo, ya + ch], [xo, yb - ch], [xa, yb]], par, { a: [xa, ya], b: [xa, yb], angle: 90, stage: 1 }, 1, 'Corner tab');
    }
    tab('BWl', 'BW', xB, -1, yBW, yB); tab('BWr', 'BW', xE, 1, yBW, yB);
    tab('FWl', 'FW', xB, -1, yFW, yLip); tab('FWr', 'FW', xE, 1, yFW, yLip);
    net.opts.orient = 'tray';
    return net;
  };

  /** folded greeting card (book fold): W = unused */
  styles.foldcard = function (p) {
    var L = p.L, H = p.H, net = new Net({ thickness: p.thickness });
    net.add('P1', rect(L, 0, 2 * L, H), null, null, 0, 'Front cover');
    net.add('P2', rect(0, 0, L, H), 'P1', { a: [L, 0], b: [L, H], angle: 165, stage: 0 }, 0, 'Back cover');
    return net;
  };

  /** table tent card: W = opening angle between the faces */
  styles.tent = function (p) {
    var L = p.L, H = p.H, open = clamp(p.W, 20, 120), net = new Net({ thickness: p.thickness });
    net.add('P1', rect(0, H, L, 2 * H), null, null, 0, 'Front');
    net.add('P2', rect(0, 0, L, H), 'P1', { a: [0, H], b: [L, H], angle: 180 - open, stage: 0 }, 0, 'Back');
    net.opts.orient = 'tent'; net.opts.tilt = open / 2;
    return net;
  };

  /** brochures: panel width L, height H, W = how much shorter the tuck-in panel is */
  function brochure(p, mode) {
    var L = p.L, H = p.H, f = clamp(p.W, 0, L * 0.2), net = new Net({ thickness: p.thickness });
    if (mode === 'z') {
      net.add('P1', rect(0, 0, L, H), null, null, 0, 'Panel 1');
      net.add('P2', rect(L, 0, 2 * L, H), 'P1', { a: [L, 0], b: [L, H], angle: -179, stage: 0 }, 1, 'Panel 2');
      net.add('P3', rect(2 * L, 0, 3 * L, H), 'P2', { a: [2 * L, 0], b: [2 * L, H], angle: 179, stage: 1 }, 2, 'Panel 3');
    } else if (mode === 'gate') {
      var w = L * 0.5 - f / 2;
      net.add('P2', rect(w, 0, w + L, H), null, null, 0, 'Centre');
      net.add('P1', rect(0, 0, w, H), 'P2', { a: [w, 0], b: [w, H], angle: -179, stage: 0 }, 1, 'Left gate');
      net.add('P3', rect(w + L, 0, w + L + w, H), 'P2', { a: [w + L, 0], b: [w + L, H], angle: -179, stage: 0 }, 1, 'Right gate');
    } else {
      net.add('P2', rect(L - f, 0, 2 * L - f, H), null, null, 0, 'Cover');
      net.add('P1', rect(0, 0, L - f, H), 'P2', { a: [L - f, 0], b: [L - f, H], angle: 179, stage: 0 }, 2, 'Flap');
      net.add('P3', rect(2 * L - f, 0, 3 * L - f, H), 'P2', { a: [2 * L - f, 0], b: [2 * L - f, H], angle: 179, stage: 0 }, 1, 'Back');
    }
    net.frontId = mode === 'z' ? 'P1' : 'P2';
    return net;
  }
  styles.trifold = function (p) { return brochure(p, 'tri'); };
  styles.zfold = function (p) { return brochure(p, 'z'); };
  styles.gatefold = function (p) { return brochure(p, 'gate'); };

  /* flat die-cuts */
  styles.label = function (p) {
    var net = new Net({ thickness: p.thickness });
    net.add('P1', rrect(0, 0, p.L, p.H, p.W), null, null, 0, 'Label');
    return net;
  };
  styles.card = function (p) {
    var net = new Net({ thickness: p.thickness });
    net.add('P1', rrect(0, 0, p.L, p.H, p.W), null, null, 0, 'Card');
    return net;
  };
  styles.coaster = function (p) {
    var net = new Net({ thickness: p.thickness }), r = p.L / 2;
    net.add('P1', circlePts(r, r, r, 90), null, null, 0, 'Coaster');
    return net;
  };
  styles.hangtag = function (p) {
    var L = p.L, H = p.H, ch = clamp(p.glue, 0, L * 0.3), d = clamp(p.W, 2, L * 0.4), net = new Net({ thickness: p.thickness });
    net.add('P1', [[ch, 0], [L - ch, 0], [L, ch], [L, H], [0, H], [0, ch]], null, null, 0, 'Tag');
    net.hole('P1', circlePts(L / 2, Math.max(d, 3 + d / 2 + ch * 0.2), d / 2, 36));
    return net;
  };
  styles.doorhanger = function (p) {
    var L = p.L, H = p.H, d = clamp(p.W, 20, L * 0.7), net = new Net({ thickness: p.thickness });
    net.add('P1', rrect(0, 0, L, H, 6), null, null, 0, 'Door hanger');
    var cy = d / 2 + 12;
    net.hole('P1', circlePts(L / 2, cy, d / 2, 60));
    net.cut(L / 2 + d / 2, cy, L, cy);
    return net;
  };

  /* cylinder wrap: L = diameter, W = body height, H = label height, glue = overlap */
  function cylNet(p, kind) {
    var D = p.L, g = clamp(p.glue, 3, 25), C = Math.PI * D + g;
    var Hl = kind === 'can' ? p.H : p.H, Hb = kind === 'can' ? p.H : Math.max(p.W, p.H);
    var net = new Net({ thickness: p.thickness });
    var pn = net.add('SHEET', rect(0, 0, C, Hl), null, null, 0, kind === 'can' ? 'Can wrap' : 'Label');
    pn.warp = true;
    net.cyl = { kind: kind, R: D / 2, C: C, g: g, Hl: Hl, Hb: Hb };
    net.extraCreases.push([Math.PI * D, 0, Math.PI * D, Hl]);
    net.opts.orient = 'warp';
    if (kind === 'wrap' && p.W < p.H) net.warnings.push('The product body (W) is shorter than the label (H). Increase W.');
    if (g > 20) net.warnings.push('A long overlap wastes material. 3 to 10 mm is typical.');
    return net;
  }
  styles.wrap = function (p) { return cylNet(p, 'wrap'); };
  styles.can = function (p) { return cylNet(p, 'can'); };

  /* cone wrap (cups and cup sleeves): L = top diameter, W = bottom diameter, H = height */
  function coneNet(p, kind) {
    var Rt = p.L / 2, Rb = Math.min(p.W / 2, Rt - 1.5), Hh = p.H, g = clamp(p.glue, 3, 20);
    var net = new Net({ thickness: p.thickness });
    var sl = Math.hypot(Hh, Rt - Rb), sinB = Math.max(0.03, (Rt - Rb) / sl);
    var rho2 = Rt / sinB, rho1 = Rb / sinB;
    var alpha = 2 * Math.PI * sinB + g / rho2;
    var ax = rho2 * Math.sin(alpha / 2) + 1, ay = rho2 + 1, pts = [], i, n = 60;
    for (i = 0; i <= n; i++) { var a = -alpha / 2 + alpha * i / n; pts.push([ax + rho2 * Math.sin(a), ay - rho2 * Math.cos(a)]); }
    for (i = n; i >= 0; i--) { var b = -alpha / 2 + alpha * i / n; pts.push([ax + rho1 * Math.sin(b), ay - rho1 * Math.cos(b)]); }
    var pn = net.add('SHEET', pts, null, null, 0, kind === 'cup' ? 'Cup wrap' : 'Sleeve');
    pn.warp = true;
    net.cone = { kind: kind, apex: [ax, ay], rho1: rho1, rho2: rho2, alpha: alpha, sinF: sinB, Rt: Rt, Rb: Rb, H: Hh };
    net.opts.orient = 'warp';
    if (p.W >= p.L - 3) net.warnings.push('Bottom diameter must be smaller than the top diameter for a cup shape.');
    return net;
  }
  styles.cup = function (p) { return coneNet(p, 'cup'); };
  styles.cupsleeve = function (p) { return coneNet(p, 'cupsleeve'); };

  /* window cut-out (true hole in 2D, 3D and every export) */
  var MAIN = { rte: 'P1', ste: 'P1', alb: 'P1', gable: 'P1', hexagon: 'P1', sleeve: 'P1', mailer: 'LID' };
  function applyWindow(net, p, styleId) {
    var id = MAIN[styleId];
    net.mainId = id || (net.byId.P1 ? 'P1' : 'SHEET');
    if (!id || !(p.winW > 0) || !(p.winH > 0)) return;
    var pn = net.byId[id], mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
    pn.poly.forEach(function (q) { mnx = Math.min(mnx, q[0]); mxx = Math.max(mxx, q[0]); mny = Math.min(mny, q[1]); mxy = Math.max(mxy, q[1]); });
    var w = (mxx - mnx) * clamp(p.winW, 10, 85) / 100, h = (mxy - mny) * clamp(p.winH, 10, 85) / 100;
    var cx = (mnx + mxx) / 2, cy = (mny + mxy) / 2;
    net.hole(id, rrect(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2, Math.min(w, h) * 0.12));
  }

  /* ------------------------------------------------------------------ */
  function build(styleId, params) {
    var fn = styles[styleId];
    if (!fn) throw new Error('Unknown style ' + styleId);
    var p = Object.assign({ L: 60, W: 35, H: 120, glue: 15, tuck: 15, bleed: 3, thickness: 0.4 }, params);
    var net = fn(p);
    net.params = p;
    net.styleId = styleId;
    applyWindow(net, p, styleId);
    net.normalise();
    net.derive2D();
    net.warped = !!(net.pillow || net.cyl || net.cone);
    if (!net.warped) net.prepare3D(); else { net.stages = 1; net.finalBox = null; }
    return net;
  }

  function pathsToD(paths) {
    var f = function (v) { return Math.round(v * 1000) / 1000; };
    return paths.map(function (p) {
      return 'M ' + p.pts.map(function (q) { return f(q[0]) + ' ' + f(q[1]); }).join(' L ') + (p.closed ? ' Z' : '');
    }).join(' ');
  }

  root.PackDielineCore = {
    build: build, styles: styles, pathsToD: pathsToD,
    math: { mMul: mMul, mApply: mApply, mIdentity: mIdentity },
    ellipsePerimeter: ellipsePerimeter
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.PackDielineCore;
})(typeof window !== 'undefined' ? window : globalThis);
