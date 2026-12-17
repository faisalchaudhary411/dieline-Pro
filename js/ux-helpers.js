/**
 * Shared UX helpers: recent presets, keyboard shortcuts, PDF button feedback, validation
 */
window.PackDielineUX = (function () {
  'use strict';

  const RECENT_KEY = 'packdieline_recent_presets';
  const MAX_RECENT = 5;

  function getRecent() {
    try {
      return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    } catch (e) {
      return [];
    }
  }

  function saveRecent(entry) {
    try {
      let list = getRecent().filter(function (r) {
        return !(r.L === entry.L && r.W === entry.W && r.H === entry.H && r.unit === entry.unit && r.style === entry.style);
      });
      list.unshift(entry);
      list = list.slice(0, MAX_RECENT);
      localStorage.setItem(RECENT_KEY, JSON.stringify(list));
      renderRecentBar();
    } catch (e) { /* ignore */ }
  }

  function renderRecentBar() {
    const bar = document.getElementById('recentBar');
    if (!bar) return;
    const list = getRecent();
    const style = bar.dataset.style || 'RTE';
    const filtered = list.filter(function (r) { return !r.style || r.style === style; });
    if (!filtered.length) {
      bar.innerHTML = '';
      bar.style.display = 'none';
      return;
    }
    bar.style.display = 'flex';
    bar.innerHTML =
      '<span class="presets-label" style="width:100%;margin-bottom:0.25rem;">Recent</span>' +
      filtered
        .map(function (r) {
          const label = r.name || (r.L + '×' + r.W + '×' + r.H + r.unit);
          return (
            '<button type="button" class="preset-chip recent-chip" data-l="' +
            r.L +
            '" data-w="' +
            r.W +
            '" data-h="' +
            r.H +
            '" data-unit="' +
            r.unit +
            '" data-name="' +
            (r.name || '') +
            '">' +
            label +
            '</button>'
          );
        })
        .join('');
  }

  function bindRecentClicks(onApply) {
    const bar = document.getElementById('recentBar');
    if (!bar || bar._bound) return;
    bar._bound = true;
    bar.addEventListener('click', function (e) {
      const btn = e.target.closest('.recent-chip');
      if (!btn || !onApply) return;
      onApply({
        L: btn.dataset.l,
        W: btn.dataset.w,
        H: btn.dataset.h,
        unit: btn.dataset.unit,
        name: btn.dataset.name || '',
      });
    });
  }

  function setPdfLoading(btn, loading) {
    if (!btn) return;
    if (loading) {
      btn.dataset.origText = btn.textContent;
      btn.textContent = 'Generating PDF…';
      btn.disabled = true;
      btn.classList.add('is-loading');
    } else {
      btn.textContent = btn.dataset.origText || 'Download PDF (1:1 Scale)';
      btn.disabled = false;
      btn.classList.remove('is-loading');
    }
  }

  function validateDims(p, style) {
    const errors = [];
    if (p.L < 5 || p.W < 5 || p.H < 5) errors.push('Each dimension should be at least 5 mm.');
    if (p.L > 2000 || p.W > 2000 || p.H > 2000) errors.push('Dimensions over 2000 mm may not fit typical sheet sizes.');
    if (style === 'mailer' && p.H > p.L * 2) errors.push('Height is unusually large vs length for a mailer — check orientation.');
    if (p.tuck > p.L) errors.push('Tuck flap is longer than length — box may not close cleanly.');
    if (p.glue > p.W * 2) errors.push('Glue flap is very wide relative to depth.');
    return errors;
  }

  function showValidation(errors) {
    let el = document.getElementById('validationMsg');
    if (!el) {
      const stats = document.querySelector('.stats');
      if (!stats) return;
      el = document.createElement('div');
      el.id = 'validationMsg';
      el.className = 'validation-msg';
      stats.parentNode.insertBefore(el, stats.nextSibling);
    }
    if (!errors.length) {
      el.style.display = 'none';
      el.textContent = '';
      return;
    }
    el.style.display = 'block';
    el.innerHTML = errors.map(function (e) { return '<div>⚠ ' + e + '</div>'; }).join('');
  }

  function bindKeyboard(downloadSvgFn) {
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (typeof downloadSvgFn === 'function') downloadSvgFn();
      }
    });
  }

  return {
    getRecent: getRecent,
    saveRecent: saveRecent,
    renderRecentBar: renderRecentBar,
    bindRecentClicks: bindRecentClicks,
    setPdfLoading: setPdfLoading,
    validateDims: validateDims,
    showValidation: showValidation,
    bindKeyboard: bindKeyboard,
  };
})();
