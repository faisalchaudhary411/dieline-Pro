/**
 * Client-side DXF R12 exporter for packaging dielines.
 * Layers: CUT (cut path), CREASE (fold lines), BLEED (optional outer rect)
 */
window.PackDielineDXF = (function () {
  'use strict';

  function esc(s) {
    return String(s).replace(/[^\x20-\x7E]/g, '_');
  }

  function pair(code, value) {
    return code + '\n' + value + '\n';
  }

  function lineEntity(layer, x1, y1, x2, y2) {
    return (
      pair(0, 'LINE') +
      pair(8, layer) +
      pair(10, x1.toFixed(4)) +
      pair(20, y1.toFixed(4)) +
      pair(30, '0.0') +
      pair(11, x2.toFixed(4)) +
      pair(21, y2.toFixed(4)) +
      pair(31, '0.0')
    );
  }

  /**
   * Approximate SVG path (M/L/Q/Z only) into LINE segments for DXF.
   * Y is flipped so DXF Y-up matches physical sheet orientation better.
   */
  function pathToLines(pathD, layer, yFlipTotalH) {
    const commands = pathD.match(/[A-Z][^A-Z]*/g) || [];
    let cx = 0, cy = 0;
    let startX = 0, startY = 0;
    let out = '';
    const fy = function (y) {
      return yFlipTotalH != null ? yFlipTotalH - y : y;
    };

    commands.forEach(function (cmd) {
      const type = cmd[0];
      const nums = cmd.slice(1).trim().split(/[\s,]+/).filter(Boolean).map(Number);
      if (type === 'M') {
        cx = nums[0];
        cy = nums[1];
        startX = cx;
        startY = cy;
      } else if (type === 'L') {
        const nx = nums[0], ny = nums[1];
        out += lineEntity(layer, cx, fy(cy), nx, fy(ny));
        cx = nx;
        cy = ny;
      } else if (type === 'Q') {
        const x1 = nums[0], y1 = nums[1], x2 = nums[2], y2 = nums[3];
        let px = cx, py = cy;
        for (let i = 1; i <= 12; i++) {
          const t = i / 12;
          const nx = (1 - t) * (1 - t) * cx + 2 * (1 - t) * t * x1 + t * t * x2;
          const ny = (1 - t) * (1 - t) * cy + 2 * (1 - t) * t * y1 + t * t * y2;
          out += lineEntity(layer, px, fy(py), nx, fy(ny));
          px = nx;
          py = ny;
        }
        cx = x2;
        cy = y2;
      } else if (type === 'Z') {
        out += lineEntity(layer, cx, fy(cy), startX, fy(startY));
        cx = startX;
        cy = startY;
      }
    });
    return out;
  }

  /**
   * @param {object} opts
   * @param {string} opts.cutPath - SVG path d for cut
   * @param {Array<[number,number,number,number]>} opts.creases - [x1,y1,x2,y2]
   * @param {number} [opts.bleed]
   * @param {number} opts.totalW
   * @param {number} opts.totalH
   * @param {boolean} [opts.showBleed]
   * @param {string} [opts.filename]
   */
  function downloadDXF(opts) {
    const totalW = opts.totalW;
    const totalH = opts.totalH;
    const yFlip = totalH;
    const layerCut = (opts.layers && opts.layers.cut) || 'CUT';
    const layerCrease = (opts.layers && opts.layers.crease) || 'CREASE';
    const layerBleed = (opts.layers && opts.layers.bleed) || 'BLEED';

    let entities = '';
    (opts.cutPaths || []).forEach(function (path) {
      var pts = path.pts, n = pts.length;
      for (var i = 0; i < n - 1; i++) entities += lineEntity(layerCut, pts[i][0], yFlip - pts[i][1], pts[i + 1][0], yFlip - pts[i + 1][1]);
      if (path.closed) entities += lineEntity(layerCut, pts[n - 1][0], yFlip - pts[n - 1][1], pts[0][0], yFlip - pts[0][1]);
    });
    if (opts.cutPath) entities += pathToLines(opts.cutPath, layerCut, yFlip);

    (opts.creases || []).forEach(function (c) {
      entities += lineEntity(layerCrease, c[0], yFlip - c[1], c[2], yFlip - c[3]);
    });

    if (opts.showBleed && opts.bleed > 0) {
      const b = opts.bleed;
      const x0 = -b, y0 = -b, x1 = totalW + b, y1 = totalH + b;
      entities += lineEntity(layerBleed, x0, yFlip - y0, x1, yFlip - y0);
      entities += lineEntity(layerBleed, x1, yFlip - y0, x1, yFlip - y1);
      entities += lineEntity(layerBleed, x1, yFlip - y1, x0, yFlip - y1);
      entities += lineEntity(layerBleed, x0, yFlip - y1, x0, yFlip - y0);
    }

    const dxf =
      pair(0, 'SECTION') +
      pair(2, 'HEADER') +
      pair(9, '$ACADVER') +
      pair(1, 'AC1009') +
      pair(9, '$INSUNITS') +
      pair(70, '4') + // millimeters
      pair(0, 'ENDSEC') +
      pair(0, 'SECTION') +
      pair(2, 'TABLES') +
      pair(0, 'TABLE') +
      pair(2, 'LAYER') +
      pair(70, '3') +
      pair(0, 'LAYER') +
      pair(2, layerCut) +
      pair(70, '0') +
      pair(62, '1') + // red
      pair(6, 'CONTINUOUS') +
      pair(0, 'LAYER') +
      pair(2, layerCrease) +
      pair(70, '0') +
      pair(62, '5') + // blue
      pair(6, 'DASHED') +
      pair(0, 'LAYER') +
      pair(2, layerBleed) +
      pair(70, '0') +
      pair(62, '3') + // green
      pair(6, 'CONTINUOUS') +
      pair(0, 'ENDTAB') +
      pair(0, 'ENDSEC') +
      pair(0, 'SECTION') +
      pair(2, 'ENTITIES') +
      entities +
      pair(0, 'ENDSEC') +
      pair(0, 'EOF');

    const blob = new Blob([dxf], { type: 'application/dxf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (opts.filename || 'dieline') + '.dxf';
    a.click();
    URL.revokeObjectURL(url);
  }

  return { downloadDXF: downloadDXF };
})();
