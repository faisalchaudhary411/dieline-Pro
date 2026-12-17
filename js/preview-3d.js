/**
 * PackDieline 3D Preview (honest MVP)
 * Proportion check + lid open/close — NOT crease-accurate fold simulation.
 */
window.PackDieline3D = (function () {
  'use strict';

  let renderer, scene, camera, meshGroup;
  let container = null;
  let foldT = 1, targetFold = 1;
  let current = { style: 'box', L: 60, W: 35, H: 120, side: 40 };
  let initialized = false;

  function ensureContainer() {
    container = document.getElementById('preview3d');
    return container || null;
  }

  function init() {
    if (initialized) return true;
    if (typeof THREE === 'undefined') return false;
    const el = ensureContainer();
    if (!el) return false;

    const w = el.clientWidth || 320;
    const h = el.clientHeight || 280;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf1f5f9);

    camera = new THREE.PerspectiveCamera(40, w / h, 1, 5000);
    camera.position.set(180, 140, 220);
    camera.lookAt(0, 40, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.65));
    const dir = new THREE.DirectionalLight(0xffffff, 0.55);
    dir.position.set(90, 130, 70);
    scene.add(dir);
    scene.add(new THREE.DirectionalLight(0x94a3b8, 0.3).translateX(-70).translateY(50).translateZ(-50));

    const grid = new THREE.GridHelper(200, 10, 0xcbd5e1, 0xe2e8f0);
    scene.add(grid);

    meshGroup = new THREE.Group();
    scene.add(meshGroup);

    let dragging = false, lx = 0, ly = 0;
    const canvas = renderer.domElement;
    canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', function (e) {
      dragging = true; lx = e.clientX; ly = e.clientY;
      canvas.style.cursor = 'grabbing';
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointerup', function () {
      dragging = false; canvas.style.cursor = 'grab';
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      meshGroup.rotation.y += (e.clientX - lx) * 0.01;
      meshGroup.rotation.x += (e.clientY - ly) * 0.008;
      meshGroup.rotation.x = Math.max(-0.85, Math.min(0.85, meshGroup.rotation.x));
      lx = e.clientX; ly = e.clientY;
    });

    window.addEventListener('resize', onResize);
    initialized = true;
    buildMesh();
    animate();
    return true;
  }

  function onResize() {
    if (!renderer || !container) return;
    const w = container.clientWidth || 320;
    const h = container.clientHeight || 280;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  function faceMat(hex, opacity) {
    return new THREE.MeshLambertMaterial({
      color: hex, transparent: true, opacity: opacity == null ? 0.93 : opacity, side: THREE.DoubleSide
    });
  }

  function edgeOf(geometry) {
    return new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({ color: 0x1e293b }));
  }

  function clearGroup() {
    if (!meshGroup) return;
    while (meshGroup.children.length) {
      const c = meshGroup.children.pop();
      c.traverse(function (obj) {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach(function (m) { m.dispose(); });
          else obj.material.dispose();
        }
      });
    }
  }

  function makeLabelSprite(text, color) {
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(15,23,42,0.8)';
    ctx.fillRect(8, 8, 240, 48);
    ctx.fillStyle = color || '#fff';
    ctx.font = 'bold 26px system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 34);
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthTest: false }));
    spr.scale.set(36, 9, 1);
    return spr;
  }

  function buildBox() {
    const L = current.L, W = current.W, H = current.H;
    const g = new THREE.Group();
    const s = 100 / Math.max(L, W, H, 1);
    const l = L * s, w = W * s, h = H * s, t = 1.2;

    const front = new THREE.Mesh(new THREE.BoxGeometry(l, h, t), faceMat(0x3b82f6));
    front.position.set(0, h / 2, w / 2); g.add(front); g.add(edgeOf(front.geometry));
    const back = new THREE.Mesh(new THREE.BoxGeometry(l, h, t), faceMat(0x6366f1));
    back.position.set(0, h / 2, -w / 2); g.add(back);
    const left = new THREE.Mesh(new THREE.BoxGeometry(t, h, w), faceMat(0x38bdf8));
    left.position.set(-l / 2, h / 2, 0); g.add(left);
    const right = new THREE.Mesh(new THREE.BoxGeometry(t, h, w), faceMat(0x38bdf8));
    right.position.set(l / 2, h / 2, 0); g.add(right);
    const bot = new THREE.Mesh(new THREE.BoxGeometry(l, t, w), faceMat(0x1d4ed8, 0.88));
    bot.position.set(0, t / 2, 0); g.add(bot);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, h, -w / 2);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(l * 0.98, t, w * 0.98), faceMat(0xbfdbfe));
    lid.position.set(0, t / 2, w / 2);
    lidPivot.add(lid); lidPivot.add(edgeOf(lid.geometry));
    lidPivot.userData.isLid = true; g.add(lidPivot);

    const lf = makeLabelSprite('FRONT', '#93c5fd'); lf.position.set(0, h * 0.55, w / 2 + 8); g.add(lf);
    meshGroup.add(g); meshGroup.userData.lidPivot = lidPivot;
  }

  function buildHexagon() {
    const side = current.side || current.L, H = current.H;
    const g = new THREE.Group();
    const s = 100 / Math.max(side * 2.2, H, 1);
    const r = side * s, h = H * s;
    const shape = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const x = r * Math.cos(a), y = r * Math.sin(a);
      if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
    shape.closePath();
    const extrude = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
    extrude.rotateX(-Math.PI / 2);
    g.add(new THREE.Mesh(extrude, faceMat(0x8b5cf6)));
    g.add(edgeOf(extrude));
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, h, 0);
    const lidGeo = new THREE.ShapeGeometry(shape); lidGeo.rotateX(-Math.PI / 2);
    const lid = new THREE.Mesh(lidGeo, faceMat(0xc4b5fd)); lid.position.y = 0.8;
    lidPivot.add(lid); lidPivot.userData.isLid = true; g.add(lidPivot);
    meshGroup.add(g); meshGroup.userData.lidPivot = lidPivot;
  }

  /** Gable: box body + triangular roof peaks */
  function buildGable() {
    const L = current.L, W = current.W, H = current.H;
    const gableH = Math.max(H * 0.35, current.side || 25);
    const g = new THREE.Group();
    const s = 100 / Math.max(L, W, H + gableH, 1);
    const l = L * s, w = W * s, h = H * s, gh = gableH * s, t = 1.2;

    // Body walls
    const front = new THREE.Mesh(new THREE.BoxGeometry(l, h, t), faceMat(0xf59e0b));
    front.position.set(0, h / 2, w / 2); g.add(front);
    const back = new THREE.Mesh(new THREE.BoxGeometry(l, h, t), faceMat(0xd97706));
    back.position.set(0, h / 2, -w / 2); g.add(back);
    const left = new THREE.Mesh(new THREE.BoxGeometry(t, h, w), faceMat(0xfbbf24));
    left.position.set(-l / 2, h / 2, 0); g.add(left);
    const right = new THREE.Mesh(new THREE.BoxGeometry(t, h, w), faceMat(0xfbbf24));
    right.position.set(l / 2, h / 2, 0); g.add(right);
    const bot = new THREE.Mesh(new THREE.BoxGeometry(l, t, w), faceMat(0xb45309, 0.9));
    bot.position.set(0, t / 2, 0); g.add(bot);

    // Front gable triangle (XY plane facing +Z)
    const tri = new THREE.Shape();
    tri.moveTo(-l / 2, 0); tri.lineTo(l / 2, 0); tri.lineTo(0, gh); tri.closePath();
    const triGeo = new THREE.ShapeGeometry(tri);
    const frontPeak = new THREE.Mesh(triGeo, faceMat(0xfcd34d));
    frontPeak.position.set(0, h, w / 2);
    g.add(frontPeak);
    const backPeak = new THREE.Mesh(triGeo.clone(), faceMat(0xfde68a));
    backPeak.position.set(0, h, -w / 2);
    g.add(backPeak);

    // Handle-ish lid pivot (roof opens slightly)
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, h + gh * 0.2, 0);
    lidPivot.userData.isLid = true;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(l * 0.35, 2, 2), faceMat(0x92400e));
    bar.position.y = gh * 0.5;
    lidPivot.add(bar);
    g.add(lidPivot);

    const lab = makeLabelSprite('GABLE', '#fef3c7');
    lab.position.set(0, h * 0.5, w / 2 + 10); g.add(lab);

    meshGroup.add(g); meshGroup.userData.lidPivot = lidPivot;
  }

  /** Sleeve: thin band around a ghost product box */
  function buildSleeve() {
    const L = current.L, band = current.W, D = current.H;
    const g = new THREE.Group();
    const s = 100 / Math.max(L, D, band * 2, 1);
    const l = L * s, d = D * s, bh = Math.max(band * s, 12), t = 1.5;

    // Ghost product
    const prod = new THREE.Mesh(new THREE.BoxGeometry(l * 0.92, bh * 1.8, d * 0.92), faceMat(0xe2e8f0, 0.35));
    prod.position.y = bh * 0.9; g.add(prod);

    // Sleeve band (open box without top/bottom)
    const front = new THREE.Mesh(new THREE.BoxGeometry(l, bh, t), faceMat(0x14b8a6));
    front.position.set(0, bh / 2, d / 2); g.add(front);
    const back = new THREE.Mesh(new THREE.BoxGeometry(l, bh, t), faceMat(0x0d9488));
    back.position.set(0, bh / 2, -d / 2); g.add(back);
    const left = new THREE.Mesh(new THREE.BoxGeometry(t, bh, d), faceMat(0x2dd4bf));
    left.position.set(-l / 2, bh / 2, 0); g.add(left);
    const right = new THREE.Mesh(new THREE.BoxGeometry(t, bh, d), faceMat(0x2dd4bf));
    right.position.set(l / 2, bh / 2, 0); g.add(right);

    const lab = makeLabelSprite('SLEEVE', '#ccfbf1');
    lab.position.set(0, bh / 2, d / 2 + 8); g.add(lab);

    // No lid — fold toggles band opacity-ish via slight scale
    const lidPivot = new THREE.Group();
    lidPivot.userData.isLid = true;
    lidPivot.userData.isSleeve = true;
    g.add(lidPivot);

    meshGroup.add(g); meshGroup.userData.lidPivot = lidPivot; meshGroup.userData.sleeveRoot = g;
  }

  /** Pillow: elongated capsule-like solid */
  function buildPillow() {
    const L = current.L, W = current.W, bulge = Math.max(current.H, 10);
    const g = new THREE.Group();
    const s = 100 / Math.max(L, W * 2, bulge * 3, 1);
    const l = L * s, w = W * s, b = bulge * s;

    // Approximate pillow with scaled sphere + box core
    const core = new THREE.Mesh(new THREE.BoxGeometry(l * 0.7, b * 1.2, w * 0.85), faceMat(0xec4899, 0.85));
    core.position.y = b * 0.7; g.add(core);
    const sph = new THREE.Mesh(new THREE.SphereGeometry(Math.min(l, w) * 0.35, 24, 16), faceMat(0xf472b6, 0.9));
    sph.scale.set(l / (Math.min(l, w) * 0.7), 1.1, w / (Math.min(l, w) * 0.7));
    sph.position.y = b * 0.7; g.add(sph);
    g.add(edgeOf(new THREE.BoxGeometry(l * 0.7, b * 1.2, w * 0.85)));

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, b * 1.3, 0);
    lidPivot.userData.isLid = true;
    const end = new THREE.Mesh(new THREE.SphereGeometry(w * 0.2, 12, 12), faceMat(0xdb2777));
    end.position.set(l * 0.4, 0, 0);
    lidPivot.add(end);
    g.add(lidPivot);

    const lab = makeLabelSprite('PILLOW', '#fce7f3');
    lab.position.set(0, b * 1.5, w * 0.5 + 6); g.add(lab);

    meshGroup.add(g); meshGroup.userData.lidPivot = lidPivot;
  }

  function buildMesh() {
    if (!meshGroup) return;
    clearGroup();
    meshGroup.rotation.set(0.3, 0.7, 0);
    meshGroup.userData.sleeveRoot = null;
    const st = (current.style || 'box').toLowerCase();
    if (st === 'hexagon') buildHexagon();
    else if (st === 'gable') buildGable();
    else if (st === 'sleeve') buildSleeve();
    else if (st === 'pillow') buildPillow();
    else buildBox();
    applyFold(foldT);
  }

  function applyFold(t) {
    const lid = meshGroup && meshGroup.userData.lidPivot;
    if (!lid) return;
    if (lid.userData.isSleeve) {
      // subtle “open” = lift band
      if (meshGroup.userData.sleeveRoot) {
        meshGroup.userData.sleeveRoot.position.y = (1 - t) * 12;
      }
      return;
    }
    lid.rotation.x = (1 - t) * (-Math.PI * 0.7);
  }

  function animate() {
    requestAnimationFrame(animate);
    if (Math.abs(foldT - targetFold) > 0.001) {
      foldT += (targetFold - foldT) * 0.1;
      applyFold(foldT);
    }
    if (renderer && scene && camera) renderer.render(scene, camera);
  }

  function update(dims) {
    if (!dims) return;
    current = Object.assign({}, current, dims);
    if (!initialized && !init()) return;
    if (initialized) buildMesh();
  }

  function setFoldOpen(open) { targetFold = open ? 0 : 1; }
  function toggleFold() { targetFold = targetFold > 0.5 ? 0 : 1; }
  function mount() { return init(); }

  return { mount: mount, update: update, setFoldOpen: setFoldOpen, toggleFold: toggleFold };
})();
