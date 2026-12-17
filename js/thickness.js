/**
 * Board thickness compensation + DXF export layer presets
 */
window.PackDielineThickness = (function () {
  'use strict';

  /**
   * Given finished L/W/H and board thickness (mm), suggest glue & tuck.
   * Rule of thumb used by many carton makers:
   * - glue flap ≈ 12–20mm, grows slightly with thickness
   * - tuck ≈ max(12, 0.5*W or similar) + ~2–3× thickness for insertion ease
   */
  function suggestFlaps(thicknessMm, W, L) {
    const t = Math.max(0, thicknessMm || 0.5);
    const glue = Math.max(10, Math.min(25, 12 + t * 4));
    const baseTuck = Math.max(12, Math.min(W * 0.45, L * 0.25, 30));
    const tuck = baseTuck + t * 2.5;
    return {
      thickness: t,
      glue: Math.round(glue * 10) / 10,
      tuck: Math.round(tuck * 10) / 10,
      note: t <= 0.4
        ? 'Light board (~300 GSM). Default flaps usually fine.'
        : t <= 0.6
          ? 'Medium board (~350 GSM). Slightly longer tuck recommended.'
          : 'Heavy board / light flute. Confirm tuck with a hand sample.',
    };
  }

  /** Rough GSM → mm caliper for folding carton (approximate). */
  function gsmToMm(gsm) {
    const g = parseFloat(gsm) || 300;
    // very rough: ~0.0012–0.0015 mm per GSM for SBS-ish
    return Math.round(g * 0.00135 * 100) / 100;
  }

  const DXF_PRESETS = {
    standard: {
      id: 'standard',
      label: 'Standard (CUT / CREASE / BLEED)',
      cut: 'CUT',
      crease: 'CREASE',
      bleed: 'BLEED',
      cutColor: 1,
      creaseColor: 5,
      bleedColor: 3,
    },
    illustrator: {
      id: 'illustrator',
      label: 'Illustrator-style (Thru-cut / Fold)',
      cut: 'Thru-cut',
      crease: 'Fold',
      bleed: 'Bleed',
      cutColor: 1,
      creaseColor: 5,
      bleedColor: 3,
    },
    cricut: {
      id: 'cricut',
      label: 'Cricut / Maker (Cut / Score)',
      cut: 'Cut',
      crease: 'Score',
      bleed: 'Bleed',
      cutColor: 1,
      creaseColor: 5,
      bleedColor: 3,
    },
  };

  function getDxfPreset(id) {
    return DXF_PRESETS[id] || DXF_PRESETS.standard;
  }

  function listDxfPresets() {
    return Object.keys(DXF_PRESETS).map(function (k) { return DXF_PRESETS[k]; });
  }

  return {
    suggestFlaps: suggestFlaps,
    gsmToMm: gsmToMm,
    getDxfPreset: getDxfPreset,
    listDxfPresets: listDxfPresets,
  };
})();
