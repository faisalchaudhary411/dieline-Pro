/**
 * PackDieline 3D — a real fold simulation.
 * Every panel of the dieline is a mesh; every crease is a hinge. Dragging the slider (or pressing Play)
 * folds the flat sheet into the finished box using exactly the same geometry that is exported to SVG/PDF/DXF.
 * Optional artwork is mapped onto the flat sheet, so it wraps onto the box like real print.
 */
window.PackDieline3D = (function () {
  'use strict';

  var D2R = Math.PI / 180;
  var S = {
    ready: false, el: null, renderer: null, scene: null, camera: null, root: null, ground: null,
    net: null, meshes: [], warp: null, ghost: null,
    t: 1, target: 1, playing: false,
    theta: 0.62, phi: 1.12, dist: 215, tDist: 215, spin: false,
    color: '#3b82f6', artImg: null, logoImg: null, labels: false, brand: '', design: null,
    tex: null, dirty: true, onT: null, norm: 1
  };

  function hasWebGL() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) { return false; }
  }

  /* ---------------- texture (artwork / colour mapped on the flat sheet) ---------------- */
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
      var ir = S.artImg.width / S.artImg.height, cr = cw / ch;
      var dw, dh;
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
    if (withLabels && S.labels && net.panels && !net.pillow) {
      g.lineWidth = 2;
      net.panels.forEach(function (p) {
        g.beginPath();
        p.poly.forEach(function (q, i) { if (i) g.lineTo(q[0] * k, q[1] * k); else g.moveTo(q[0] * k, q[1] * k); });
        g.closePath();
        g.strokeStyle = 'rgba(255,255,255,0.55)'; g.stroke();
        if (p.label && /^(Front|Back|Side|Panel|Bottom|Back wall|Front wall|Lid|Roof|Base)/.test(p.label)) {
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
  function renderArtwork(net, pxPerMm, margin) { return paintSheet(net, pxPerMm, margin || 0, false); }

  function buildTexture() {
    var net = S.net;
    if (!net) return null;
    var px = Math.min(2048, Math.max(512, Math.round(net.totalW * 6)));
    var cv = paintSheet(net, px / net.totalW, 0, true);
    var tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  /* ---------------- scene ---------------- */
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
    r.domElement.setAttribute('aria-label', '3D fold preview. Drag to rotate, scroll or pinch to zoom.');
    S.renderer = r;

    S.scene = new THREE.Scene();
    S.camera = new THREE.PerspectiveCamera(32, w / h, 5, 2000);

    S.scene.add(new THREE.HemisphereLight(0xffffff, 0xb8c4d6, 0.85));
    var dl = new THREE.DirectionalLight(0xffffff, 0.75);
    dl.position.set(70, 130, 90);
    dl.castShadow = true;
    dl.shadow.mapSize.set(1024, 1024);
    var sc = dl.shadow.camera; sc.left = -90; sc.right = 90; sc.top = 90; sc.bottom = -90; sc.near = 10; sc.far = 400;
    dl.shadow.bias = -0.0008;
    S.scene.add(dl);
    var fill = new THREE.DirectionalLight(0xdbe7ff, 0.35);
    fill.position.set(-80, 40, -60);
    S.scene.add(fill);

    var gm = new THREE.ShadowMaterial({ opacity: 0.22 });
    S.ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), gm);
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
    if (!S.ready) return;
    var w = S.el.clientWidth || 600, h = S.el.clientHeight || 420;
    S.renderer.setSize(w, h);
    S.camera.aspect = w / h;
    S.camera.updateProjectionMatrix();
    S.dirty = true;
  }

  /* ---------------- orbit controls (drag / wheel / pinch) ---------------- */
  function bindControls(cv) {
    var pts = {}, lastD = 0;
    cv.addEventListener('pointerdown', function (e) {
      cv.setPointerCapture(e.pointerId);
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      S.spin = false; cv.style.cursor = 'grabbing';
    });
    function up(e) { delete pts[e.pointerId]; lastD = 0; cv.style.cursor = 'grab'; }
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointermove', function (e) {
      var p = pts[e.pointerId];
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

  /* ---------------- model build ---------------- */
  function clearModel() {
    S.meshes.forEach(function (m) {
      S.root.remove(m.group);
      m.geo.dispose();
    });
    S.meshes = [];
    if (S.warp) { S.root.remove(S.warp.group); S.warp.geo.dispose(); S.warp = null; }
    if (S.ghost) { S.root.remove(S.ghost); S.ghost = null; }
  }

  function makeMaterials() {
    if (S.matOut) { S.matOut.dispose(); S.matIn.dispose(); }
    var tex = buildTexture();
    if (S.tex) S.tex.dispose();
    S.tex = tex;
    S.matOut = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.0, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    S.matIn = new THREE.MeshStandardMaterial({ color: 0xf1ebdd, roughness: 0.9, metalness: 0.0, side: THREE.BackSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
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
    if (net.pillow) buildWarp(net); else buildRigid(net);
    S.t = S.target = Math.min(S.t, 1);
    S.dirty = true;
  }

  function buildRigid(net) {
    net.panels.forEach(function (p) {
      var shape = new THREE.Shape();
      p.poly.forEach(function (q, i) { if (i) shape.lineTo(q[0], -q[1]); else shape.moveTo(q[0], -q[1]); });
      shape.closePath();
      var geo = new THREE.ShapeGeometry(shape);
      uvFor(geo, net);
      var g = new THREE.Group();
      g.matrixAutoUpdate = false;
      var o = new THREE.Mesh(geo, S.matOut); o.castShadow = true; o.receiveShadow = true;
      var i2 = new THREE.Mesh(geo, S.matIn); i2.receiveShadow = true; i2.castShadow = true;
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

  /* pillow: curved sheet warped into a flattened tube */
  function buildWarp(net) {
    var pl = net.pillow, NU = 72, NV = 20;
    var C = pl.C, g = pl.g, a = pl.a, b = pl.b, L = pl.L;
    // arclength table of the cross-section ellipse
    var N = 400, tab = [0];
    for (var i = 1; i <= N; i++) {
      var t0 = (i - 1) / N * 2 * Math.PI, t1 = i / N * 2 * Math.PI;
      var dx0 = a * Math.cos(t0), dy0 = b * Math.sin(t0), dx1 = a * Math.cos(t1), dy1 = b * Math.sin(t1);
      tab.push(tab[i - 1] + Math.hypot(dx1 - dx0, dy1 - dy0));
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
    var flat = [], fold = [], uvs = [], idx = [];
    var gt = Math.min(6, g * 0.4);
    var cx = net.totalW / 2, cy = net.totalH / 2;
    // the normalise() shift: find min y of outline
    var minY = Infinity; net.panels[0].poly.forEach(function (q) { minY = Math.min(minY, q[1]); });
    // outline was shifted by (-minX,-minY): minX = 0 at the glue edge, so x_net = u + g
    var shiftY = 0;
    // endY(0,true) = ec is the lowest top-y; find the offset used by normalise
    var rawMinY = ec * 0; // top arcs reach 0 at face centres
    shiftY = -(0 - minY) * 0; // (outline minY is already 0 after normalise)
    for (var j = 0; j <= NV; j++) {
      for (var k = 0; k <= NU; k++) {
        var u = -g + (C + g) * k / NU;
        var tp, bt;
        if (u < 0) {
          var f0 = -u / g;
          tp = endY(0, true) + gt * f0; bt = endY(0, false) - gt * f0;
        } else { tp = endY(u, true); bt = endY(u, false); }
        var nu = j / NV;
        var yNet = tp + (bt - tp) * nu - minY * 0;
        flat.push((u + g) - cx, -(yNet - cy), 0);
        var th = theta(u < 0 ? u + C : u);
        var gn = Math.pow(Math.sin(Math.PI * Math.min(0.999, Math.max(0.001, nu))), 0.55);
        var sc = u < 0 ? 0.985 : 1;
        fold.push((nu - 0.5) * L, -b * gn * Math.cos(th) * sc, a * Math.sin(th) * sc * (0.6 + 0.4 * gn));
        uvs.push((u + g) / net.totalW, 1 - yNet / net.totalH);
      }
    }
    for (j = 0; j < NV; j++) for (k = 0; k < NU; k++) {
      var i0 = j * (NU + 1) + k, i1 = i0 + 1, i2 = i0 + NU + 1, i3 = i2 + 1;
      idx.push(i0, i2, i1, i1, i2, i3);
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(flat.length), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
    geo.setIndex(idx);
    var grp = new THREE.Group();
    var o = new THREE.Mesh(geo, S.matOut); o.castShadow = true; o.receiveShadow = true;
    var i2m = new THREE.Mesh(geo, S.matIn); i2m.castShadow = true;
    grp.add(o); grp.add(i2m);
    S.root.add(grp);
    S.warp = { group: grp, geo: geo, flat: flat, fold: fold };
  }

  function updateWarp(t) {
    var w = S.warp, p = w.geo.attributes.position.array;
    var e = t * t * (3 - 2 * t);
    for (var i = 0; i < p.length; i++) p[i] = w.flat[i] + (w.fold[i] - w.flat[i]) * e;
    w.geo.attributes.position.needsUpdate = true;
    w.geo.computeVertexNormals();
    w.geo.computeBoundingSphere();
    return p;
  }

  /* ---------------- per-frame pose ---------------- */
  function pose(t) {
    var net = S.net;
    var minX = 1e9, minY = 1e9, minZ = 1e9, maxX = -1e9, maxY = -1e9, maxZ = -1e9;
    function acc(x, y, z) {
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
    if (net.pillow) {
      var arr = updateWarp(t);
      for (var i = 0; i < arr.length; i += 3) acc(arr[i], arr[i + 1], arr[i + 2]);
    } else {
      var M = PackDielineCore.math;
      var w = net.worldMatrices(t);
      var P = M.mIdentity();
      if (net.opts.orient === 'tray') {
        var a = t * 90 * D2R, c = Math.cos(a), s = Math.sin(a);
        P = [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1];
      }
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

  function loop() {
    requestAnimationFrame(loop);
    if (!S.ready || !S.net) return;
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
    var d = S.dist, ty = S.camTargetY || 40;
    var st = Math.sin(S.phi), cam = S.camera;
    cam.position.set(d * st * Math.sin(S.theta), ty + d * Math.cos(S.phi), d * st * Math.cos(S.theta));
    cam.lookAt(0, ty, 0);
    S.renderer.render(S.scene, cam);
  }

  /* ---------------- public API ---------------- */
  function mount(el) { return init(el); }
  function update(net) { if (!S.ready) return; build(net); }
  function setFold(t, instant) { S.playing = false; S.target = Math.max(0, Math.min(1, t)); if (instant) S.t = S.target; S.dirty = true; }
  function play() {
    if (S.t >= 0.999) S.t = 0;
    S.target = 1; S.playing = true; S.dirty = true;
  }
  function pause() { S.playing = false; S.target = S.t; }
  function toggle() { if (S.playing) pause(); else if (S.t > 0.5) { S.playing = false; S.target = 0; } else play(); }
  function restyle() { if (!S.net) return; makeMaterials(); S.meshes.forEach(function (m) { var kids = m.group.children; kids[0].material = S.matOut; kids[1].material = S.matIn; });
    if (S.warp) { S.warp.group.children[0].material = S.matOut; S.warp.group.children[1].material = S.matIn; }
    S.dirty = true; }
  var pend = false;
  function schedule() { if (pend) return; pend = true; (window.requestAnimationFrame || setTimeout)(function () { pend = false; restyle(); }); }
  function initDesign() { if (!S.design) { S.design = {}; var D = window.PackDielineDesign; if (D) for (var k in D.DEFAULTS) S.design[k] = D.DEFAULTS[k]; else S.design.color = '#3b82f6'; } }
  function setDesign(o) { initDesign(); for (var k in o) S.design[k] = o[k]; if ('color' in o) S.color = o.color; schedule(); }
  function getDesign() { initDesign(); var c = {}; for (var k in S.design) c[k] = S.design[k]; return c; }
  function applyPreset(name) { initDesign(); var D = window.PackDielineDesign; if (!D) return getDesign(); S.design = D.preset(name, S.design); S.color = S.design.color; restyle(); return getDesign(); }
  function setColor(hex) { setDesign({ color: hex }); }
  function setArtwork(img) { S.artImg = img; restyle(); }
  function setLogo(img) { S.logoImg = img; restyle(); }
  function setLabels(on) { S.labels = !!on; restyle(); }
  function setBrand(txt) { setDesign({ headline: txt || '' }); }
  function setSpin(on) { S.spin = !!on; S.dirty = true; }
  function view(name) {
    var v = { front: [0, 1.4], iso: [0.62, 1.12], back: [Math.PI, 1.3], top: [0.0, 0.2], side: [Math.PI / 2, 1.4] }[name];
    if (v) { S.theta = v[0]; S.phi = v[1]; S.spin = false; S.dirty = true; }
  }
  function snapshot() {
    pose(S.t);
    S.renderer.render(S.scene, S.camera);
    return S.renderer.domElement.toDataURL('image/png');
  }
  function onProgress(fn) { S.onT = fn; }
  function onDone(fn) { S.onDone = fn; }
  function state() { return { t: S.t, playing: S.playing, spin: S.spin }; }

  return {
    supported: hasWebGL, mount: mount, update: update, setFold: setFold, play: play, pause: pause, toggle: toggle,
    renderArtwork: renderArtwork, setColor: setColor, setArtwork: setArtwork, setLogo: setLogo, setDesign: setDesign, getDesign: getDesign, applyPreset: applyPreset, setLabels: setLabels, setBrand: setBrand, setSpin: setSpin,
    view: view, snapshot: snapshot, onProgress: onProgress, onDone: onDone, state: state
  };
})();
