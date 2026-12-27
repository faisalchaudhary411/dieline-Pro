/**
 * Foldmock 3D — a real fold simulation + live design editor.
 * Every panel of the dieline is a mesh; every crease is a hinge. The same geometry is exported to SVG/PDF/DXF.
 * Artwork (base design, text and image layers) is painted onto the flat sheet, so it wraps onto the model like real print.
 * Layers can be grabbed and dragged directly on the 3D model (ray-cast to sheet UV coordinates).
 */
window.PackDieline3D = (function () {
  'use strict';

  var D2R = Math.PI / 180;
  var S = {
    ready: false, el: null, renderer: null, scene: null, camera: null, root: null, ground: null,
    net: null, meshes: [], warp: null, ghost: null,
    t: 1, target: 1, playing: false,
    theta: 0.62, phi: 1.12, dist: 215, tDist: 215, spin: false,
    color: '#c9a27a', artImg: null, logoImg: null, labels: false, design: null,
    tex: null, texIn: null, dirty: true, onT: null,
    layers: [], sel: null, images: {}, lock: false, fast: false,
    finish: 'matte', inside: '#f1ebdd', bg: 'transparent', shadow: true, light: 'studio',
    onLayers: null, onSheet: null, drag: null, seq: 1
  };
  var FINISH = {
    matte: { roughness: 0.82, clearcoat: 0 },
    silk: { roughness: 0.55, clearcoat: 0.25 },
    gloss: { roughness: 0.3, clearcoat: 1 },
    kraft: { roughness: 1, clearcoat: 0 }
  };
  var LIGHTS = {
    studio: { hemi: 0.85, key: 0.75, fill: 0.35, shadow: 0.22 },
    soft: { hemi: 1.1, key: 0.45, fill: 0.3, shadow: 0.12 },
    dramatic: { hemi: 0.4, key: 1.15, fill: 0.15, shadow: 0.4 }
  };

  function hasWebGL() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) { return false; }
  }
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function rectOf(poly) {
    var mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
    poly.forEach(function (q) { mnx = Math.min(mnx, q[0]); mxx = Math.max(mxx, q[0]); mny = Math.min(mny, q[1]); mxy = Math.max(mxy, q[1]); });
    return { x: mnx, y: mny, w: mxx - mnx, h: mxy - mny };
  }

  /* =============================================================== */
  /* layers                                                           */
  /* =============================================================== */
  function layerPanel(L) {
    var net = S.net; if (!net) return null;
    return net.byId[L.panel] || net.byId[net.mainId] || net.panels[0];
  }
  function paintLayers(g, net, k, side, preview) {
    S.layers.forEach(function (L) {
      if ((L.side || 'out') !== side || L.hidden) return;
      var pn = layerPanel(L); if (!pn) return;
      var r = rectOf(pn.poly);
      var cx = (r.x + L.x * r.w) * k, cy = (r.y + L.y * r.h) * k;
      g.save();
      g.beginPath();
      pn.poly.forEach(function (q, i) { if (i) g.lineTo(q[0] * k, q[1] * k); else g.moveTo(q[0] * k, q[1] * k); });
      g.closePath(); g.clip();
      g.translate(cx, cy);
      g.rotate((L.rot || 0) * D2R);
      g.globalAlpha = L.opacity === undefined ? 1 : L.opacity;
      var w = 0, h = 0;
      if (L.type === 'image') {
        var img = S.images[L.id];
        if (img && img.width) {
          w = L.size * k; h = w * img.height / img.width;
          g.drawImage(img, -w / 2, -h / 2, w, h);
        }
      } else {
        var D = window.PackDielineDesign, fams = D ? D.FONTS : {}, wts = D ? D.WEIGHT : {};
        var px = Math.max(4, L.size * k), fk = L.font || 'sans';
        g.font = (L.italic ? 'italic ' : '') + (L.bold ? 800 : (wts[fk] || 600)) + ' ' + px + 'px ' + (fams[fk] || 'sans-serif');
        g.textAlign = 'center'; g.textBaseline = 'middle';
        var lines = String(L.text || '').split('\n'), lh = px * 1.18;
        var tot = lh * lines.length;
        lines.forEach(function (ln, i) {
          var tx = L.caps ? ln.toUpperCase() : ln;
          var y = -tot / 2 + lh * (i + 0.5);
          if (L.spacing && g.letterSpacing !== undefined) g.letterSpacing = (L.spacing * px) + 'px';
          if (L.effect === 'shadow') { g.save(); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillText(tx, px * 0.05, y + px * 0.06); g.restore(); }
          if (L.effect === 'outline') { g.lineWidth = Math.max(1.5, px * 0.07); g.strokeStyle = L.outline || '#000'; g.lineJoin = 'round'; g.strokeText(tx, 0, y); }
          g.fillStyle = L.color || '#ffffff';
          g.fillText(tx, 0, y);
          g.measureText(tx).width > w && (w = g.measureText(tx).width);
        });
        if (g.letterSpacing !== undefined) g.letterSpacing = '0px';
        h = tot;
      }
      g.restore();
      L._box = { cx: cx / k, cy: cy / k, w: Math.max(w / k, 4), h: Math.max(h / k, 4), rot: L.rot || 0 };
      if (preview && S.sel === L.id) {
        g.save(); g.translate(cx, cy); g.rotate((L.rot || 0) * D2R);
        g.lineWidth = Math.max(2, 0.45 * k); g.setLineDash([1.6 * k, 1.1 * k]);
        g.strokeStyle = '#22d3ee'; g.strokeRect(-w / 2 - k, -h / 2 - k, w + 2 * k, h + 2 * k);
        g.strokeStyle = 'rgba(8,47,73,.85)'; g.lineDashOffset = 1.6 * k; g.strokeRect(-w / 2 - k, -h / 2 - k, w + 2 * k, h + 2 * k);
        g.restore();
      }
    });
  }
  function boxHit(L, x, y) {
    var b = L._box; if (!b) return false;
    var dx = x - b.cx, dy = y - b.cy, a = -b.rot * D2R, c = Math.cos(a), s = Math.sin(a);
    var rx = dx * c - dy * s, ry = dx * s + dy * c;
    return Math.abs(rx) <= b.w / 2 + 2 && Math.abs(ry) <= b.h / 2 + 2;
  }
  function layerAt(x, y, side) {
    for (var i = S.layers.length - 1; i >= 0; i--) {
      var L = S.layers[i];
      if ((L.side || 'out') === side && !L.hidden && boxHit(L, x, y)) return L;
    }
    return null;
  }
  function notifyLayers() { if (S.onLayers) S.onLayers(getLayers(), S.sel); }
  function getLayers() {
    return S.layers.map(function (L) { var c = {}; for (var k in L) if (k !== '_box') c[k] = L[k]; return c; });
  }
  function addLayer(o) {
    var id = 'L' + (S.seq++);
    var net = S.net, def = {
      id: id, type: 'text', side: 'out', panel: net ? (net.mainId || (net.panels[0] && net.panels[0].id)) : 'P1',
      x: 0.5, y: 0.5, size: 8, rot: 0, opacity: 1, text: 'Your text', font: 'sans', color: '#ffffff', bold: false, effect: 'plain'
    };
    var L = Object.assign(def, o || {}); L.id = id;
    S.layers.push(L); S.sel = id; schedule(); notifyLayers();
    return id;
  }
  function updateLayer(id, patch) {
    var L = S.layers.filter(function (x) { return x.id === id; })[0]; if (!L) return;
    Object.assign(L, patch); schedule(); notifyLayers();
  }
  function removeLayer(id) {
    S.layers = S.layers.filter(function (x) { return x.id !== id; });
    delete S.images[id]; if (S.sel === id) S.sel = null;
    schedule(); notifyLayers();
  }
  function moveLayer(id, dir) {
    var i = S.layers.findIndex(function (x) { return x.id === id; }), j = i + dir;
    if (i < 0 || j < 0 || j >= S.layers.length) return;
    var t = S.layers[i]; S.layers[i] = S.layers[j]; S.layers[j] = t; schedule(); notifyLayers();
  }
  function selectLayer(id) { S.sel = id; schedule(); notifyLayers(); }
  function setLayers(list) {
    S.layers = []; S.images = {}; S.sel = null;
    (list || []).forEach(function (o) {
      var id = o.id || ('L' + (S.seq++));
      var n = parseInt(String(id).replace(/\D/g, ''), 10); if (n >= S.seq) S.seq = n + 1;
      var L = Object.assign({}, o, { id: id });
      S.layers.push(L);
      if (L.type === 'image' && L.src) { var im = new Image(); im.onload = function () { S.images[id] = im; schedule(); }; im.src = L.src; }
    });
    schedule(); notifyLayers();
  }
  function setLayerImage(id, img, src) { S.images[id] = img; var L = S.layers.filter(function (x) { return x.id === id; })[0]; if (L && src) L.src = src; schedule(); notifyLayers(); }

  /* =============================================================== */
  /* texture                                                          */
  /* =============================================================== */
  function initDesign() { if (!S.design) { S.design = {}; var D = window.PackDielineDesign; if (D) for (var k in D.DEFAULTS) S.design[k] = D.DEFAULTS[k]; else S.design.color = '#3b82f6'; } }


  /* ---- Foldmock stamps on the box itself (preview only: never in print-artwork exports) ---- */
  function lum(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '')); if (!m) return 0.5;
    var n = parseInt(m[1], 16), r = (n >> 16) & 255, gg = (n >> 8) & 255, b = n & 255;
    return (0.299 * r + 0.587 * gg + 0.114 * b) / 255;
  }
  function stampOne(g, cx, cy, h, withName, dark, rot) {
    /* h = height of the F glyph in canvas px; glyph is 64-unit art scaled so the F spans ~44 units */
    var sc = h / 44, fg = dark ? '#1b1636' : '#ffffff';
    g.save(); g.translate(cx, cy); if (rot) g.rotate(rot * D2R);
    g.globalAlpha = 0.92;
    g.font = '800 ' + (h * 0.78) + 'px Inter, "Segoe UI", system-ui, sans-serif';
    var tw = withName ? g.measureText('Foldmock').width : 0, gw = 39 * sc, gap = withName ? h * 0.3 : 0, tot = gw + gap + tw;
    g.save(); g.translate(-tot / 2 - 13 * sc, -32 * sc); g.scale(sc, sc);
    g.fillStyle = fg; g.fill(MARK_F); g.fillStyle = dark ? '#fff6e2' : '#f2b45a'; g.fill(MARK_FLAP); g.restore();
    if (withName) { g.fillStyle = fg; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('Foldmock', -tot / 2 + gw + gap, h * 0.04); }
    g.restore();
  }
  function paintBrand(g, net, k, refColor) {
    if (S.watermark === false || !net.panels) return;
    var dark = lum(refColor) > 0.62, hasText = !!(S.design && (S.design.headline || S.design.tagline)) || S.layers.some(function (L) { return !L.hidden && (L.side || 'out') === 'out'; });
    var mainId = net.mainId || (net.panels[0] && net.panels[0].id);
    net.panels.forEach(function (pn) {
      if (!pn.poly || pn.poly.length < 4) return;
      var r = rectOf(pn.poly), lab = String(pn.label || '');
      var isMain = pn.id === mainId, isBack = /back/i.test(lab), isSide = /side|left|right/i.test(lab);
      if (!isMain && !isBack && !isSide) return;
      if (r.w < 10 || r.h < 10) return;
      var full = (isMain || isBack) && r.w >= 20 && r.h >= 20;
      var gh = Math.min(r.w * (full ? 0.15 : 0.3), r.h * 0.12, 14) * k;
      if (gh < 6) return;
      var cx = (r.x + r.w / 2) * k, cy = (r.y + r.h * ((isMain && hasText) ? 0.085 : 0.5)) * k;
      if (isBack && !isMain) cy = (r.y + r.h * 0.5) * k;
      g.save(); g.beginPath();
      pn.poly.forEach(function (q, i) { if (i) g.lineTo(q[0] * k, q[1] * k); else g.moveTo(q[0] * k, q[1] * k); });
      g.closePath(); g.clip();
      stampOne(g, cx, cy, gh, full, dark, 0);
      g.restore();
    });
  }

  /* Paints the design onto a canvas. margin = extra mm around the sheet (bleed) for print export. */
  function paintSheet(net, pxPerMm, margin, withLabels) {
    initDesign();
    var W = net.totalW + margin * 2, H = net.totalH + margin * 2;
    var cw = Math.max(64, Math.round(W * pxPerMm)), ch = Math.max(64, Math.round(H * pxPerMm));
    var cv = document.createElement('canvas');
    cv.width = cw; cv.height = ch;
    var g = cv.getContext('2d');
    var k = cw / W;
    var D = window.PackDielineDesign, d = S.design, ref = d.color;
    if (S.artImg) {
      g.fillStyle = d.color; g.fillRect(0, 0, cw, ch);
      var ir = S.artImg.width / S.artImg.height, cr = cw / ch, dw, dh;
      if (ir > cr) { dh = ch; dw = ch * ir; } else { dw = cw; dh = cw / ir; }
      g.drawImage(S.artImg, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
      if (D) ref = D.base(g, cw, ch, k, d, true);
    } else if (D) {
      ref = D.base(g, cw, ch, k, d, false, !withLabels);
    } else {
      g.fillStyle = d.color; g.fillRect(0, 0, cw, ch);
    }
    g.save();
    g.translate(margin * k, margin * k);
    if (D && net.byId) D.overlay(g, net, k, cw, ch, d, S.logoImg, S.artImg ? '#222222' : ref);
    paintLayers(g, net, k, 'out', withLabels);
    if (withLabels) paintBrand(g, net, k, S.artImg ? '#222222' : ref);
    if (withLabels && S.labels && net.panels && !net.pillow) {
      g.lineWidth = 2;
      net.panels.forEach(function (p) {
        g.beginPath();
        p.poly.forEach(function (q, i) { if (i) g.lineTo(q[0] * k, q[1] * k); else g.moveTo(q[0] * k, q[1] * k); });
        g.closePath();
        g.strokeStyle = 'rgba(255,255,255,0.55)'; g.stroke();
        if (p.label && p.poly.length > 3) {
          var c = [0, 0]; p.poly.forEach(function (q) { c[0] += q[0]; c[1] += q[1]; });
          c[0] = c[0] / p.poly.length * k; c[1] = c[1] / p.poly.length * k;
          g.fillStyle = 'rgba(255,255,255,0.9)';
          g.font = '600 ' + Math.max(14, Math.round(cw / 38)) + 'px system-ui,sans-serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(p.label.toUpperCase(), c[0], c[1]);
        }
      });
    }
    g.restore();
    return cv;
  }
  /* inside print: mirrored so it reads correctly when seen from inside (and when the sheet is flipped to print the reverse) */
  function paintInside(net, pxPerMm, margin) {
    var W = net.totalW + margin * 2, H = net.totalH + margin * 2;
    var cw = Math.max(64, Math.round(W * pxPerMm)), ch = Math.max(64, Math.round(H * pxPerMm));
    var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    var g = cv.getContext('2d'), k = cw / W;
    g.fillStyle = S.inside; g.fillRect(0, 0, cw, ch);
    g.save(); g.translate(cw, 0); g.scale(-1, 1); g.translate(margin * k, margin * k);
    paintLayers(g, net, k, 'in', false);
    g.restore();
    return cv;
  }
  function renderArtwork(net, pxPerMm, margin) { return paintSheet(net, pxPerMm, margin || 0, false); }
  function renderInside(net, pxPerMm, margin) { return paintInside(net, pxPerMm, margin || 0); }
  function hasInside() { return S.layers.some(function (L) { return L.side === 'in' && !L.hidden; }) || S.inside.toLowerCase() !== '#f1ebdd'; }

  function mkTex(cv) {
    var tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }
  function buildTextures() {
    var net = S.net; if (!net) return;
    var ppm = S.fast ? 3.5 : 6, px = Math.min(S.fast ? 1024 : 2048, Math.max(512, Math.round(net.totalW * ppm)));
    var cv = paintSheet(net, px / net.totalW, 0, true);
    if (S.tex) S.tex.dispose(); S.tex = mkTex(cv);
    var ci = paintInside(net, px / net.totalW, 0);
    if (S.texIn) S.texIn.dispose(); S.texIn = mkTex(ci);
    if (S.onSheet) S.onSheet(cv, net);
  }

  /* =============================================================== */
  /* scene                                                            */
  /* =============================================================== */
  function init(el) {
    if (S.ready) return true;
    if (typeof THREE === 'undefined' || !el || !hasWebGL()) return false;
    S.el = el;
    var w = el.clientWidth || 600, h = el.clientHeight || 420;
    var r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.setSize(w, h);
    if (THREE.sRGBEncoding) r.outputEncoding = THREE.sRGBEncoding;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.setClearColor(0x000000, 0);
    el.innerHTML = '';
    el.appendChild(r.domElement);
    r.domElement.style.touchAction = 'none';
    r.domElement.setAttribute('aria-label', '3D fold preview. Drag to rotate, scroll or pinch to zoom. Drag a layer to move it.');
    S.renderer = r;

    S.scene = new THREE.Scene();
    S.camera = new THREE.PerspectiveCamera(32, w / h, 5, 2000);
    S.raycaster = new THREE.Raycaster();

    S.hemi = new THREE.HemisphereLight(0xffffff, 0xb8c4d6, 0.85); S.scene.add(S.hemi);
    S.key = new THREE.DirectionalLight(0xffffff, 0.75);
    S.key.position.set(70, 130, 90);
    S.key.castShadow = true;
    S.key.shadow.mapSize.set(1024, 1024);
    var sc = S.key.shadow.camera; sc.left = -90; sc.right = 90; sc.top = 90; sc.bottom = -90; sc.near = 10; sc.far = 400;
    S.key.shadow.bias = -0.0008;
    S.scene.add(S.key);
    S.fill = new THREE.DirectionalLight(0xdbe7ff, 0.35);
    S.fill.position.set(-80, 40, -60);
    S.scene.add(S.fill);

    S.ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.ShadowMaterial({ opacity: 0.22 }));
    S.ground.rotation.x = -Math.PI / 2;
    S.ground.receiveShadow = true;
    S.scene.add(S.ground);

    S.root = new THREE.Group();
    S.scene.add(S.root);

    bindControls(r.domElement);
    if (window.ResizeObserver) new ResizeObserver(resize).observe(el); else window.addEventListener('resize', resize);
    S.ready = true;
    loop();
    return true;
  }

  function resize() {
    if (!S.ready || S.busy) return;
    var w = S.el.clientWidth || 600, h = S.el.clientHeight || 420;
    S.renderer.setSize(w, h);
    S.camera.aspect = w / h;
    S.camera.updateProjectionMatrix();
    S.dirty = true;
  }

  /* ---------------- picking ---------------- */
  function pickTargets() {
    var list = [];
    S.meshes.forEach(function (m) { list.push(m.group.children[0], m.group.children[1]); });
    if (S.warp) { list.push(S.warp.group.children[0], S.warp.group.children[1]); }
    return list;
  }
  function pick(e, panel, side) {
    if (!S.net) return null;
    var rc = S.renderer.domElement.getBoundingClientRect();
    S.raycaster.setFromCamera(new THREE.Vector2(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1), S.camera);
    S.root.updateMatrixWorld(true);
    var hits = S.raycaster.intersectObjects(pickTargets(), false);
    for (var i = 0; i < hits.length; i++) {
      var o = hits[i].object, ud = o.userData || {};
      if (!hits[i].uv) continue;
      if (panel && (ud.pid !== panel || ud.side !== side)) continue;
      return { pid: ud.pid, side: ud.side, x: hits[i].uv.x * S.net.totalW, y: (1 - hits[i].uv.y) * S.net.totalH };
    }
    return null;
  }
  function dragTo(L, x, y, off) {
    var pn = layerPanel(L); if (!pn) return;
    var r = rectOf(pn.poly);
    L.x = Math.max(-0.1, Math.min(1.1, (x - off.x - r.x) / r.w));
    L.y = Math.max(-0.1, Math.min(1.1, (y - off.y - r.y) / r.h));
    S.fast = true; schedule(); notifyLayers();
  }
  /* 2D editor uses the same hit test */
  function sheetPointerDown(x, y) {
    var L = layerAt(x, y, 'out'); if (!L) { return false; }
    S.sel = L.id; S.drag = { id: L.id, off: { x: x - L._box.cx, y: y - L._box.cy }, flat: true }; schedule(); notifyLayers(); return true;
  }
  function sheetPointerMove(x, y) {
    if (!S.drag || !S.drag.flat) return;
    var L = S.layers.filter(function (q) { return q.id === S.drag.id; })[0]; if (L) dragTo(L, x, y, S.drag.off);
  }
  function sheetPointerUp() { if (S.drag) { S.drag = null; S.fast = false; schedule(); } }

  /* ---------------- orbit controls (drag / wheel / pinch) ---------------- */
  function bindControls(cv) {
    var pts = {}, lastD = 0;
    cv.addEventListener('pointerdown', function (e) {
      cv.setPointerCapture(e.pointerId);
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      S.spin = false;
      if (Object.keys(pts).length === 1 && !S.lock) {
        var h = pick(e);
        if (h) {
          var L = layerAt(h.x, h.y, h.side === 'in' ? 'in' : 'out');
          if (L) {
            S.sel = L.id; S.drag = { id: L.id, off: { x: h.x - L._box.cx, y: h.y - L._box.cy }, panel: L.panel, side: h.side };
            cv.style.cursor = 'move'; schedule(); notifyLayers();
            return;
          }
        }
      }
      cv.style.cursor = 'grabbing';
    });
    function up(e) {
      delete pts[e.pointerId]; lastD = 0; cv.style.cursor = 'grab';
      if (S.drag) { S.drag = null; S.fast = false; schedule(); }
    }
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointermove', function (e) {
      var p = pts[e.pointerId];
      if (S.drag && !S.drag.flat) {
        var L = S.layers.filter(function (q) { return q.id === S.drag.id; })[0];
        var h = L && pick(e, S.drag.panel, S.drag.side);
        if (h) dragTo(L, h.x, h.y, S.drag.off);
        if (p) { p.x = e.clientX; p.y = e.clientY; }
        return;
      }
      if (!p) return;
      var ids = Object.keys(pts);
      if (ids.length === 1) {
        S.theta -= (e.clientX - p.x) * 0.008;
        S.phi = Math.max(0.12, Math.min(Math.PI - 0.12, S.phi - (e.clientY - p.y) * 0.008));
      } else if (ids.length === 2) {
        var o = pts[ids[0] === String(e.pointerId) ? ids[1] : ids[0]];
        var d = Math.hypot(e.clientX - o.x, e.clientY - o.y);
        if (lastD) S.tDist = Math.max(90, Math.min(420, S.tDist * (lastD / d)));
        lastD = d;
      }
      p.x = e.clientX; p.y = e.clientY;
      S.dirty = true;
    });
    cv.addEventListener('wheel', function (e) {
      e.preventDefault();
      S.tDist = Math.max(90, Math.min(420, S.tDist * (1 + e.deltaY * 0.001)));
      S.dirty = true;
    }, { passive: false });
    cv.style.cursor = 'grab';
  }

  /* =============================================================== */
  /* model build                                                      */
  /* =============================================================== */
  function clearModel() {
    S.meshes.forEach(function (m) { S.root.remove(m.group); m.geo.dispose(); });
    S.meshes = [];
    if (S.warp) { S.root.remove(S.warp.group); S.warp.geo.dispose(); if (S.warp.extra) S.root.remove(S.warp.extra); S.warp = null; }
    if (S.ghost) { S.root.remove(S.ghost); S.ghost = null; }
  }

  function makeMaterials() {
    buildTextures();
    var f = FINISH[S.finish] || FINISH.matte;
    var Mat = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
    var po = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
    if (S.matOut && S.matFinish === S.finish) {
      S.matOut.map = S.tex; S.matIn.map = S.texIn; S.matOut.needsUpdate = true; S.matIn.needsUpdate = true;
      return false;
    }
    if (S.matOut) { S.matOut.dispose(); S.matIn.dispose(); }
    S.matOut = new Mat(Object.assign({ map: S.tex, roughness: f.roughness, metalness: 0, side: THREE.FrontSide }, po));
    if (f.clearcoat && 'clearcoat' in S.matOut) { S.matOut.clearcoat = f.clearcoat; S.matOut.clearcoatRoughness = 0.12; }
    S.matIn = new THREE.MeshStandardMaterial(Object.assign({ map: S.texIn, roughness: 0.9, metalness: 0, side: THREE.BackSide }, po));
    S.matFinish = S.finish;
    return true;
  }

  function uvFor(geo, net) {
    var pos = geo.attributes.position, uv = new Float32Array(pos.count * 2);
    for (var i = 0; i < pos.count; i++) {
      uv[i * 2] = pos.getX(i) / net.totalW;
      uv[i * 2 + 1] = 1 + pos.getY(i) / net.totalH;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }

  function build(net) {
    clearModel();
    S.net = net;
    makeMaterials();
    var ids = net.panels.map(function (p) { return p.id; });
    S.layers.forEach(function (L) { if (ids.indexOf(L.panel) < 0) L.panel = net.mainId || ids[0]; });
    if (net.pillow) buildWarp(net); else if (net.cyl) buildCyl(net); else if (net.cone) buildCone(net); else buildRigid(net);
    S.t = S.target = Math.min(S.t, 1);
    S.dirty = true;
    notifyLayers();
  }

  function tagPair(o, i2, id) { o.userData = { pid: id, side: 'out' }; i2.userData = { pid: id, side: 'in' }; }

  function buildRigid(net) {
    net.panels.forEach(function (p) {
      var shape = new THREE.Shape();
      p.poly.forEach(function (q, i) { if (i) shape.lineTo(q[0], -q[1]); else shape.moveTo(q[0], -q[1]); });
      shape.closePath();
      (p.holes || []).forEach(function (h) {
        var path = new THREE.Path();
        h.forEach(function (q, i) { if (i) path.lineTo(q[0], -q[1]); else path.moveTo(q[0], -q[1]); });
        path.closePath(); shape.holes.push(path);
      });
      var geo = new THREE.ShapeGeometry(shape);
      uvFor(geo, net);
      var g = new THREE.Group();
      g.matrixAutoUpdate = false;
      var o = new THREE.Mesh(geo, S.matOut); o.castShadow = true; o.receiveShadow = true;
      var i2 = new THREE.Mesh(geo, S.matIn); i2.receiveShadow = true; i2.castShadow = true;
      tagPair(o, i2, p.id);
      var ed = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.28 }));
      g.add(o); g.add(i2); g.add(ed);
      S.root.add(g);
      S.meshes.push({ id: p.id, group: g, geo: geo });
    });
    if (net.opts.ghost) {
      var gh = net.opts.ghost;
      var m = new THREE.Mesh(new THREE.BoxGeometry(gh.w * 0.98, gh.h, gh.d * 0.98), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.9, transparent: true, opacity: 0 }));
      m.castShadow = true;
      S.root.add(m); S.ghost = m;
    }
  }

  function finishWarp(net, geo, flat, uvs, idx, upd, extra) {
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(flat.length), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
    geo.setIndex(idx);
    var grp = new THREE.Group();
    var o = new THREE.Mesh(geo, S.matOut); o.castShadow = true; o.receiveShadow = true;
    var i2m = new THREE.Mesh(geo, S.matIn); i2m.castShadow = true;
    tagPair(o, i2m, net.panels[0].id);
    grp.add(o); grp.add(i2m);
    S.root.add(grp);
    if (extra) S.root.add(extra);
    S.warp = { group: grp, geo: geo, flat: flat, update: upd, extra: extra || null };
  }
  function gridIndex(NU, NV) {
    var idx = [];
    for (var j = 0; j < NV; j++) for (var k = 0; k < NU; k++) {
      var i0 = j * (NU + 1) + k, i1 = i0 + 1, i2 = i0 + NU + 1, i3 = i2 + 1;
      idx.push(i0, i2, i1, i1, i2, i3);
    }
    return idx;
  }

  /* pillow: curved sheet warped into a flattened tube */
  function buildWarp(net) {
    var pl = net.pillow, NU = 72, NV = 20;
    var C = pl.C, g = pl.g, a = pl.a, b = pl.b, L = pl.L;
    var N = 400, tab = [0], i;
    for (i = 1; i <= N; i++) {
      var t0 = (i - 1) / N * 2 * Math.PI, t1 = i / N * 2 * Math.PI;
      tab.push(tab[i - 1] + Math.hypot(a * Math.cos(t1) - a * Math.cos(t0), b * Math.sin(t1) - b * Math.sin(t0)));
    }
    var tot = tab[N];
    function theta(u) {
      var s = (((u % C) + C) % C) / C * tot, lo = 0, hi = N;
      while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (tab[mid] <= s) lo = mid; else hi = mid; }
      var f = (s - tab[lo]) / ((tab[hi] - tab[lo]) || 1);
      return (lo + f) / N * 2 * Math.PI;
    }
    var ec = pl.ec;
    function endY(u, top) {
      var f = (((u % (C / 2)) + C / 2) % (C / 2)) / (C / 2);
      var d = ec * (1 - Math.sin(Math.PI * f));
      return top ? d : ec + L - d;
    }
    var flat = [], fold = [], uvs = [], j, k;
    var gt = Math.min(6, g * 0.4), cx = net.totalW / 2, cy = net.totalH / 2;
    for (j = 0; j <= NV; j++) {
      for (k = 0; k <= NU; k++) {
        var u = -g + (C + g) * k / NU, tp, bt;
        if (u < 0) { var f0 = -u / g; tp = endY(0, true) + gt * f0; bt = endY(0, false) - gt * f0; }
        else { tp = endY(u, true); bt = endY(u, false); }
        var nu = j / NV, yNet = tp + (bt - tp) * nu;
        flat.push((u + g) - cx, -(yNet - cy), 0);
        var th = theta(u < 0 ? u + C : u);
        var gn = Math.pow(Math.sin(Math.PI * Math.min(0.999, Math.max(0.001, nu))), 0.55);
        var sc = u < 0 ? 0.985 : 1;
        fold.push((nu - 0.5) * L, -b * gn * Math.cos(th) * sc, a * Math.sin(th) * sc * (0.6 + 0.4 * gn));
        uvs.push((u + g) / net.totalW, 1 - yNet / net.totalH);
      }
    }
    var geo = new THREE.BufferGeometry();
    finishWarp(net, geo, flat, uvs, gridIndex(NU, NV), function (t) {
      var p = geo.attributes.position.array, e = ease(t);
      for (var q = 0; q < p.length; q++) p[q] = flat[q] + (fold[q] - flat[q]) * e;
      return p;
    });
  }

  /* cylinder wrap (jar / bottle label, can) */
  function buildCyl(net) {
    var cy = net.cyl, NU = 120, NV = 2, R = cy.R, C = cy.C, H = net.totalH, cxs = C / 2;
    var flat = [], uvs = [], xs = [], j, k;
    for (j = 0; j <= NV; j++) for (k = 0; k <= NU; k++) {
      var x = C * k / NU, y = H * j / NV;
      xs.push(x);
      flat.push(x - cxs, -(y - H / 2), 0);
      uvs.push(x / net.totalW, 1 - y / net.totalH);
    }
    var extra = new THREE.Group();
    var bodyH = cy.Hb, isCan = cy.kind === 'can';
    var bodyMat = new THREE.MeshStandardMaterial({ color: isCan ? 0xcfd5dc : 0xf3efe6, roughness: isCan ? 0.35 : 0.85, metalness: isCan ? 0.75 : 0, transparent: true, opacity: 0, side: THREE.DoubleSide });
    var body = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.985, R * 0.985, bodyH, 64, 1, !isCan), bodyMat);
    body.castShadow = true; body.receiveShadow = true;
    var capM = new THREE.MeshStandardMaterial({ color: isCan ? 0xb9c0c9 : 0x2b2f38, roughness: isCan ? 0.3 : 0.6, metalness: isCan ? 0.85 : 0.1, transparent: true, opacity: 0 });
    var top = new THREE.Mesh(new THREE.CylinderGeometry(R * (isCan ? 0.9 : 1.02), R * (isCan ? 0.94 : 1.02), isCan ? 2 : bodyH * 0.1, 64), capM);
    var bot = new THREE.Mesh(new THREE.CylinderGeometry(R * (isCan ? 0.9 : 1.0), R * (isCan ? 0.88 : 1.0), isCan ? 2 : 1.5, 64), capM);
    top.castShadow = bot.castShadow = true;
    extra.add(body); extra.add(top); extra.add(bot);
    var geo = new THREE.BufferGeometry(), ovl = Math.PI * 2 * R;
    finishWarp(net, geo, flat, uvs, gridIndex(NU, NV), function (t) {
      var p = geo.attributes.position.array, kap = Math.max(t, 0.002) / R, i = 0, pr = ease(t);
      var kk = t < 0.002 ? 0 : kap;
      for (j = 0; j <= NV; j++) for (k = 0; k <= NU; k++, i += 3) {
        var xc = xs[j * (NU + 1) + k] - cxs;
        if (!kk) { p[i] = xc; p[i + 1] = flat[i + 1]; p[i + 2] = 0; continue; }
        var ph = kk * xc, X = Math.sin(ph) / kk, Z = -(1 - Math.cos(ph)) / kk;
        var over = Math.max(0, xs[j * (NU + 1) + k] - ovl) / Math.max(cy.g, 1);
        var f = 1 + (0.5 * Math.min(1, over)) / R * (net.params.thickness || 0.4);
        var zc = Z + 1 / kk;
        p[i] = X * f; p[i + 1] = flat[i + 1]; p[i + 2] = zc * f - 1 / kk;
      }
      var Rt = 1 / kap, vis = ease((t - 0.82) / 0.18);
      extra.visible = vis > 0.01;
      bodyMat.opacity = vis; capM.opacity = vis;
      var sc = Rt / R;
      body.scale.set(sc, 1, sc); top.scale.set(sc, 1, sc); bot.scale.set(sc, 1, sc);
      var zc2 = -Rt;
      body.position.set(0, 0, zc2); top.position.set(0, bodyH / 2, zc2); bot.position.set(0, -bodyH / 2, zc2);
      return p;
    }, extra);
  }

  /* cone wrap (cup, cup sleeve) */
  function buildCone(net) {
    var cn = net.cone, NU = 120, NV = 8, j, k;
    var cxs = net.totalW / 2, cys = net.totalH / 2, ax = cn.apex[0], ay = cn.apex[1];
    var flat = [], uvs = [], rho = [], psi = [];
    for (j = 0; j <= NV; j++) for (k = 0; k <= NU; k++) {
      var r = cn.rho2 - (cn.rho2 - cn.rho1) * j / NV, ps = -cn.alpha / 2 + cn.alpha * k / NU;
      var x = ax + r * Math.sin(ps), y = ay - r * Math.cos(ps);
      rho.push(r); psi.push(ps);
      flat.push(x - cxs, -(y - cys), 0);
      uvs.push(x / net.totalW, 1 - y / net.totalH);
    }
    var extra = new THREE.Group(), pivot = new THREE.Group();
    extra.add(pivot);
    var disc = null;
    if (cn.kind === 'cup') {
      disc = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.4, 64), new THREE.MeshStandardMaterial({ color: 0xf1ece0, roughness: 0.9, transparent: true, opacity: 0 }));
      disc.rotation.x = Math.PI / 2; disc.castShadow = true;
      pivot.add(disc);
    }
    var ox = ax - cxs, oy = -(ay - cys);
    var geo = new THREE.BufferGeometry();
    finishWarp(net, geo, flat, uvs, gridIndex(NU, NV), function (t) {
      var p = geo.attributes.position.array, e = ease(t);
      var s = 1 + (cn.sinF - 1) * e, c = Math.sqrt(Math.max(0, 1 - s * s)), th = Math.PI / 2 * e;
      var ct = Math.cos(th), st = Math.sin(th), i = 0;
      for (var q = 0; q < rho.length; q++, i += 3) {
        var ph = psi[q] / s, R = rho[q] * s, A = rho[q] * c;
        var pp = R * Math.sin(ph), qq = R * Math.cos(ph), zz = -A;
        p[i] = pp + ox;
        p[i + 1] = qq * ct - zz * st + oy;
        p[i + 2] = qq * st + zz * ct;
      }
      if (disc) {
        var a1 = cn.rho1 * c, Rb = cn.rho1 * s, vis = ease((t - 0.85) / 0.15);
        pivot.position.set(ox, oy, 0); pivot.rotation.x = th;
        disc.position.set(0, 0, -a1); disc.scale.set(Rb, 1, Rb);
        disc.material.opacity = vis; disc.visible = vis > 0.01;
      }
      return p;
    }, extra);
  }

  /* =============================================================== */
  /* per-frame pose                                                   */
  /* =============================================================== */
  function pose(t) {
    var net = S.net;
    var minX = 1e9, minY = 1e9, minZ = 1e9, maxX = -1e9, maxY = -1e9, maxZ = -1e9;
    function acc(x, y, z) {
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
    if (S.warp) {
      var arr = S.warp.update(t);
      S.warp.geo.attributes.position.needsUpdate = true;
      S.warp.geo.computeVertexNormals();
      S.warp.geo.computeBoundingSphere();
      for (var i = 0; i < arr.length; i += 3) acc(arr[i], arr[i + 1], arr[i + 2]);
    } else {
      var M = PackDielineCore.math;
      var w = net.worldMatrices(t);
      var P = M.mIdentity();
      var ori = net.opts.orient, a = 0;
      if (ori === 'tray') a = t * 90 * D2R;
      else if (ori === 'tent') a = -t * (net.opts.tilt || 30) * D2R;
      if (a) { var c = Math.cos(a), s = Math.sin(a); P = [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }
      S.meshes.forEach(function (m, idx) {
        var panel = net.panels[idx];
        var fm = M.mMul(P, w[panel.id]);
        m.group.matrix.fromArray(fm);
        m.group.matrixWorldNeedsUpdate = true;
        panel.poly.forEach(function (q) { var v = M.mApply(fm, q[0], -q[1], 0); acc(v[0], v[1], v[2]); });
      });
    }
    var dx = maxX - minX, dy = maxY - minY, dz = maxZ - minZ;
    var diag = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    var sc2 = 100 / diag;
    S.root.scale.setScalar(sc2);
    S.root.position.set(-(minX + maxX) / 2 * sc2, -minY * sc2, -(minZ + maxZ) / 2 * sc2);
    S.camTargetY = dy * sc2 * 0.42;
    if (S.ghost) {
      var gh = net.opts.ghost, fb = net.finalBox;
      var cxm = (fb.min[0] + fb.max[0]) / 2, czm = (fb.min[2] + fb.max[2]) / 2, cym = (fb.min[1] + fb.max[1]) / 2;
      S.ghost.position.set(cxm, cym, czm);
      S.ghost.material.opacity = Math.max(0, Math.min(1, (t - 0.8) / 0.2)) * 0.42;
      S.ghost.visible = S.ghost.material.opacity > 0.01;
    }
  }

  function placeCamera() {
    var d = S.dist, ty = S.camTargetY || 40;
    var st = Math.sin(S.phi), cam = S.camera;
    cam.position.set(d * st * Math.sin(S.theta), ty + d * Math.cos(S.phi), d * st * Math.cos(S.theta));
    cam.lookAt(0, ty, 0);
  }

  function loop() {
    requestAnimationFrame(loop);
    if (!S.ready || !S.net || S.busy) return;
    var moved = false;
    if (S.playing) {
      S.t += 0.0055;
      if (S.t >= 1) { S.t = 1; S.playing = false; if (S.onDone) S.onDone(); }
      moved = true;
      if (S.onT) S.onT(S.t);
    } else if (Math.abs(S.t - S.target) > 0.0005) {
      S.t += (S.target - S.t) * 0.14; moved = true;
      if (S.onT) S.onT(S.t);
    }
    if (S.spin) { S.theta += 0.006; moved = true; }
    if (Math.abs(S.dist - S.tDist) > 0.1) { S.dist += (S.tDist - S.dist) * 0.2; moved = true; }
    if (!moved && !S.dirty) return;
    S.dirty = false;
    pose(S.t);
    placeCamera();
    S.renderer.render(S.scene, S.camera);
    if (S.vid) {
      var vc2 = S.vid.c, vg = S.vid.g;
      vg.clearRect(0, 0, vc2.width, vc2.height);
      var bgc = S.bg; if (bgc && bgc !== 'transparent') { vg.fillStyle = bgc; vg.fillRect(0, 0, vc2.width, vc2.height); }
      vg.drawImage(S.renderer.domElement, 0, 0);
      drawWatermark(vg, vc2.width, vc2.height);
    }
  }

  /* =============================================================== */
  /* public API                                                       */
  /* =============================================================== */
  function mount(el) { return init(el); }
  function update(net) { if (!S.ready) return; build(net); }
  function setFold(t, instant) { S.playing = false; S.target = Math.max(0, Math.min(1, t)); if (instant) S.t = S.target; S.dirty = true; }
  function play() { if (S.t >= 0.999) S.t = 0; S.target = 1; S.playing = true; S.dirty = true; }
  function pause() { S.playing = false; S.target = S.t; }
  function toggle() { if (S.playing) pause(); else if (S.t > 0.5) { S.playing = false; S.target = 0; } else play(); }

  function applyMats() {
    S.meshes.forEach(function (m) { var kids = m.group.children; kids[0].material = S.matOut; kids[1].material = S.matIn; });
    if (S.warp) { S.warp.group.children[0].material = S.matOut; S.warp.group.children[1].material = S.matIn; }
  }
  function restyle() {
    if (!S.net) return;
    makeMaterials(); applyMats(); S.dirty = true;
  }
  var pend = false;
  function schedule() {
    if (pend) return; pend = true;
    (window.requestAnimationFrame || setTimeout)(function () { pend = false; restyle(); });
  }
  function setDesign(o) { initDesign(); for (var k in o) S.design[k] = o[k]; if ('color' in o) S.color = o.color; schedule(); }
  function getDesign() { initDesign(); var c = {}; for (var k in S.design) c[k] = S.design[k]; return c; }
  function applyPreset(name) { initDesign(); var D = window.PackDielineDesign; if (!D) return getDesign(); S.design = D.preset(name, S.design); S.color = S.design.color; restyle(); return getDesign(); }
  function setColor(hex) { setDesign({ color: hex }); }
  function setArtwork(img) { S.artImg = img; restyle(); }
  function setLogo(img) { S.logoImg = img; restyle(); }
  function setLabels(on) { S.labels = !!on; restyle(); }
  function setBrand(txt) { setDesign({ headline: txt || '' }); }
  function setSpin(on) { S.spin = !!on; S.dirty = true; }
  function setLock(on) { S.lock = !!on; }
  function setInside(hex) { S.inside = hex; schedule(); }
  function setFinish(name) { if (FINISH[name]) { S.finish = name; restyle(); applyMats(); } }
  function setBackground(v) {
    S.bg = v || 'transparent';
    if (S.el) S.el.style.background = S.bg === 'transparent' ? '' : S.bg;
  }
  function setShadow(on) { S.shadow = !!on; if (S.ground) S.ground.visible = !!on; S.dirty = true; }
  function setLight(name) {
    var L = LIGHTS[name]; if (!L || !S.ready) return;
    S.light = name; S.hemi.intensity = L.hemi; S.key.intensity = L.key; S.fill.intensity = L.fill; S.ground.material.opacity = L.shadow; S.dirty = true;
  }
  function view(name) {
    var v = { front: [0, 1.4], iso: [0.62, 1.12], back: [Math.PI, 1.3], top: [0.0, 0.2], side: [Math.PI / 2, 1.4], low: [0.5, 1.5] }[name];
    if (v) { S.theta = v[0]; S.phi = v[1]; S.spin = false; S.dirty = true; }
  }


  /* ---- Foldmock badge: drawn on the live view (as HTML), on PNG exports and on recorded video ---- */
  var MARK_TILE = new Path2D('M15 0H49a15 15 0 0 1 15 15V49a15 15 0 0 1-15 15H15A15 15 0 0 1 0 49V15A15 15 0 0 1 15 0Z');
  var MARK_F = new Path2D('M13 10H52V13L40 25H26V33H44V44H26V54H13Z');
  var MARK_FLAP = new Path2D('M40 25L52 13H40Z');
  function drawWatermark(g, w, h) {
    var u = Math.max(12, Math.min(w, h) * 0.032), padX = u * 0.55, gap = u * 0.45;
    g.save();
    g.font = '800 ' + (u * 1.05) + 'px Inter, "Segoe UI", system-ui, sans-serif';
    var tw = g.measureText('Foldmock').width, bw = padX * 2 + u * 1.5 + gap + tw, bh = u * 2.1, x = u * 0.9, y = h - bh - u * 0.9;
    g.globalAlpha = 0.94;
    g.fillStyle = '#ffffff';
    g.shadowColor = 'rgba(15,23,41,.22)'; g.shadowBlur = u * 0.6; g.shadowOffsetY = u * 0.15;
    g.beginPath();
    var r = bh / 2; g.moveTo(x + r, y); g.arcTo(x + bw, y, x + bw, y + bh, r); g.arcTo(x + bw, y + bh, x, y + bh, r); g.arcTo(x, y + bh, x, y, r); g.arcTo(x, y, x + bw, y, r); g.closePath(); g.fill();
    g.shadowColor = 'transparent';
    g.translate(x + padX, y + (bh - u * 1.5) / 2); g.scale(u * 1.5 / 64, u * 1.5 / 64);
    g.fillStyle = '#f2b45a'; g.fill(MARK_TILE); g.fillStyle = '#1b1636'; g.fill(MARK_F); g.fillStyle = '#fff6e2'; g.fill(MARK_FLAP);
    g.restore();
    g.save();
    g.font = '800 ' + (u * 1.05) + 'px Inter, "Segoe UI", system-ui, sans-serif';
    g.fillStyle = '#0f1729'; g.textBaseline = 'middle';
    g.fillText('Foldmock', x + padX + u * 1.5 + gap, y + bh / 2 + u * 0.04);
    g.restore();
  }
  function setWatermark(v) { S.watermark = !!v; if (S.net) restyle(); S.dirty = true; }
  function getWatermark() { return S.watermark !== false; }

  /* PNG at a chosen size, optional solid background */
  function snapshot(w, h, opts) {
    opts = opts || {};
    pose(S.t);
    if (!w) { S.renderer.render(S.scene, S.camera); return S.renderer.domElement.toDataURL('image/png'); }
    var r = S.renderer, cam = S.camera, cw = S.el.clientWidth, ch = S.el.clientHeight, opr = r.getPixelRatio();
    var odist = S.dist;
    S.busy = true;
    r.setPixelRatio(1); r.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    var asp = w / h; if (asp < 1.25) S.dist = odist * Math.pow(1.25 / asp, 0.75);
    placeCamera();
    r.render(S.scene, cam);
    var out = document.createElement('canvas'); out.width = w; out.height = h;
    var g = out.getContext('2d');
    var bg = opts.bg === undefined ? 'transparent' : opts.bg;
    if (bg && bg !== 'transparent') { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    g.drawImage(r.domElement, 0, 0, w, h);
    if (S.watermark !== false) drawWatermark(g, w, h);
    S.dist = odist; r.setPixelRatio(opr); r.setSize(cw, ch);
    cam.aspect = cw / ch; cam.updateProjectionMatrix(); placeCamera();
    S.busy = false; S.dirty = true;
    return out.toDataURL('image/png');
  }

  /* 6 second MP4/WebM: 'spin' = 360° turntable, 'fold' = fold up then turn */
  function recordVideo(opts) {
    opts = opts || {};
    return new Promise(function (res, rej) {
      var cv = S.renderer && S.renderer.domElement;
      if (!cv || !cv.captureStream || !window.MediaRecorder) { rej(new Error('Video recording is not supported in this browser.')); return; }
      var mimes = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
      var mime = mimes.filter(function (m) { return MediaRecorder.isTypeSupported(m); })[0];
      if (!mime) { rej(new Error('No supported video format.')); return; }
      var chunks = [], src = cv;
      if (S.watermark !== false) {
        var vc = document.createElement('canvas'); vc.width = cv.width; vc.height = cv.height;
        S.vid = { c: vc, g: vc.getContext('2d') };
        src = vc;
      }
      var rec = new MediaRecorder(src.captureStream(30), { mimeType: mime, videoBitsPerSecond: 6e6 });
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      var th0 = S.theta, t0v = S.t, sp0 = S.spin, dur = (opts.seconds || 6) * 1000;
      rec.onstop = function () {
        S.theta = th0; S.spin = sp0; S.t = S.target = t0v; S.dirty = true; S.vid = null;
        res({ blob: new Blob(chunks, { type: mime.split(';')[0] }), ext: /mp4/.test(mime) ? 'mp4' : 'webm' });
      };
      S.spin = false; S.playing = false;
      if (opts.mode === 'fold') { S.t = S.target = 0; }
      rec.start(250);
      var start = performance.now();
      (function step() {
        var f = (performance.now() - start) / dur;
        if (f >= 1) { rec.stop(); return; }
        if (opts.mode === 'fold') {
          var ft = ease(f / 0.5); S.t = S.target = ft; S.theta = th0 + f * Math.PI * 1.3;
        } else S.theta = th0 + f * Math.PI * 2;
        S.dirty = true;
        requestAnimationFrame(step);
      })();
    });
  }

  function onProgress(fn) { S.onT = fn; }
  function onDone(fn) { S.onDone = fn; }
  function onLayers(fn) { S.onLayers = fn; }
  function onSheet(fn) { S.onSheet = fn; }
  function state() { return { t: S.t, playing: S.playing, spin: S.spin, sel: S.sel }; }
  function panels() { return S.net ? S.net.panels.filter(function (p) { return p.poly.length > 2; }).map(function (p) { return { id: p.id, label: p.label || p.id }; }) : []; }

  return {
    supported: hasWebGL, mount: mount, update: update, setFold: setFold, play: play, pause: pause, toggle: toggle,
    renderArtwork: renderArtwork, renderInside: renderInside, hasInside: hasInside,
    setColor: setColor, setArtwork: setArtwork, setLogo: setLogo, setDesign: setDesign, getDesign: getDesign, applyPreset: applyPreset, setLabels: setLabels, setBrand: setBrand, setSpin: setSpin,
    setInside: setInside, setFinish: setFinish, setBackground: setBackground, setShadow: setShadow, setLight: setLight, setLock: setLock,
    getLayers: getLayers, setLayers: setLayers, addLayer: addLayer, updateLayer: updateLayer, removeLayer: removeLayer, moveLayer: moveLayer, selectLayer: selectLayer, setLayerImage: setLayerImage,
    sheetDown: sheetPointerDown, sheetMove: sheetPointerMove, sheetUp: sheetPointerUp,
    setWatermark: setWatermark, getWatermark: getWatermark, view: view, snapshot: snapshot, recordVideo: recordVideo, onProgress: onProgress, onDone: onDone, onLayers: onLayers, onSheet: onSheet, state: state, panels: panels
  };
})();
