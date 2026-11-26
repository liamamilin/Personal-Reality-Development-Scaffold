/* ==========================================================================
   ScaffoldToys — Zero-Dependency Interactive Lab Engine for 个人现实发展脚手架
   ========================================================================== */
(function (global) {
  'use strict';

  const registry = new Map();
  const mounted = new Set();

  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    if (attrs && typeof attrs === 'object') {
      Object.keys(attrs).forEach((k) => {
        const v = attrs[k];
        if (v === undefined || v === null || v === false) return;
        if (k === 'class' || k === 'className') el.className = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
        else if (k === 'dataset' && typeof v === 'object') Object.keys(v).forEach((dk) => { el.dataset[dk] = v[dk]; });
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'checked' || k === 'disabled' || k === 'selected') el[k] = Boolean(v);
        else if (k === 'value') el.value = v;
        else el.setAttribute(k, String(v));
      });
    }
    const append = (item) => {
      if (item === undefined || item === null || item === false) return;
      if (Array.isArray(item)) item.forEach(append);
      else if (item instanceof Node) el.appendChild(item);
      else el.appendChild(document.createTextNode(String(item)));
    };
    children.forEach(append);
    return el;
  }

  function slider({ label, min = 0, max = 100, step = 1, value = 50, unit = '', onChange }) {
    const valEl = h('span', { class: 'pr-slider-val' }, `${value}${unit}`);
    const input = h('input', {
      type: 'range', class: 'pr-range', min, max, step, value,
      onInput: (e) => { const n = Number(e.target.value); valEl.textContent = `${n}${unit}`; if (onChange) onChange(n); },
    });
    return h('div', { class: 'pr-control' }, h('div', { class: 'pr-control-head' }, h('label', { class: 'pr-label' }, label), valEl), input);
  }

  function meter({ label, value = 50, max = 100, tone = 'accent', suffix = '%' }) {
    const pct = Math.max(0, Math.min(100, Math.round((value / max) * 100)));
    const valSpan = h('span', { class: 'pr-meter-val' }, `${Math.round(value)}${suffix}`);
    const fill = h('div', { class: `pr-meter-fill tone-${tone}`, style: { width: `${pct}%` } });
    const el = h('div', { class: 'pr-meter' }, h('div', { class: 'pr-meter-head' }, h('span', {}, label), valSpan), h('div', { class: 'pr-meter-track' }, fill));
    el.update = (nextVal, nextTone, customText) => {
      const p = Math.max(0, Math.min(100, Math.round((nextVal / max) * 100)));
      valSpan.textContent = customText !== undefined ? customText : `${Math.round(nextVal)}${suffix}`;
      fill.style.width = `${p}%`;
      if (nextTone) fill.className = `pr-meter-fill tone-${nextTone}`;
    };
    return el;
  }

  function registerCompare(id, meta, items) {
    register(id, meta, (root) => {
      let idx = 0;
      const pills = h('div', { class: 'pr-row' });
      const grid = h('div', { class: 'pr-grid-2' });
      const foot = h('div', { class: 'pr-callout tone-success' });
      function render() {
        pills.innerHTML = '';
        items.forEach((it, i) => pills.appendChild(h('button', { type: 'button', class: `pr-btn pr-btn-sm ${i === idx ? 'is-active' : ''}`, onClick: () => { idx = i; render(); } }, it.tab)));
        const cur = items[idx];
        grid.innerHTML = '';
        grid.append(
          h('div', { class: 'pr-panel' }, h('h5', {}, cur.leftTitle || '常见误区 / 局部视角'), h('div', {}, cur.left)),
          h('div', { class: 'pr-panel' }, h('h5', { style: { color: 'var(--toy-sky)' } }, cur.rightTitle || '脚手架视角 / 结构解法'), h('div', { style: { fontWeight: 600 } }, cur.right))
        );
        foot.innerHTML = `<strong>诊断要点：</strong>${cur.takeaway}`;
      }
      render();
      root.append(pills, grid, foot);
    });
  }

  function registerStepper(id, meta, steps) {
    register(id, meta, (root) => {
      let step = 0;
      const dots = h('div', { class: 'pr-step-dots' });
      const panel = h('div', { class: 'pr-panel' });
      const nav = h('div', { class: 'pr-row' });
      function render() {
        dots.innerHTML = '';
        steps.forEach((s, i) => dots.appendChild(h('button', { type: 'button', class: `pr-step-dot ${i === step ? 'is-current' : i < step ? 'is-done' : ''}`, onClick: () => { step = i; render(); } }, s.label)));
        const s = steps[step];
        panel.innerHTML = '';
        panel.append(
          h('h5', {}, s.title),
          h('p', { style: { margin: '0.25rem 0' } }, s.body),
          h('div', { class: 'pr-callout tone-success', style: { marginTop: '0.45rem' } }, s.note)
        );
        nav.innerHTML = '';
        nav.append(
          h('button', { type: 'button', class: 'pr-btn pr-btn-sm', disabled: step === 0, onClick: () => { step -= 1; render(); } }, '← 上一步'),
          h('button', { type: 'button', class: 'pr-btn pr-btn-primary pr-btn-sm', disabled: step === steps.length - 1, onClick: () => { step += 1; render(); } }, '下一步 →')
        );
      }
      render();
      root.append(dots, panel, nav);
    });
  }

  function registerSim(id, meta, cfg) {
    register(id, meta, (root) => {
      const vals = cfg.controls.map((c) => c.value);
      const m = meter({ label: cfg.meterLabel, value: 60, tone: 'accent' });
      const out = h('div', { class: 'pr-callout' });
      function update() {
        const res = cfg.compute(vals);
        m.update(res.score, res.tone, res.display);
        out.className = `pr-callout tone-${res.tone}`;
        out.innerHTML = res.text;
      }
      const sliders = cfg.controls.map((c, i) =>
        slider({ label: c.label, min: c.min || 0, max: c.max || 100, step: c.step || 5, unit: c.unit || '%', value: c.value, onChange: (v) => { vals[i] = v; update(); } })
      );
      update();
      root.append(h('div', { class: sliders.length === 2 ? 'pr-grid-2' : 'pr-grid-3' }, ...sliders), m, out);
    });
  }

  function register(id, meta, mountFn) {
    if (!id || typeof mountFn !== 'function') throw new Error(`ScaffoldToys.register invalid: ${id}`);
    if (registry.has(id)) return;
    registry.set(id, { id, meta: meta || {}, mountFn });
  }

  function mountOne(container) {
    const id = container.getAttribute('data-pr-toy');
    if (!id) return false;
    const entry = registry.get(id);
    if (!entry) {
      container.innerHTML = `<div class="pr-toy pr-toy-error"><strong>未注册的脚手架实验：</strong> <code>${id}</code></div>`;
      return false;
    }
    const render = () => {
      container.innerHTML = '';
      const body = h('div', { class: 'pr-toy-body' });
      const resetBtn = h('button', { type: 'button', class: 'pr-btn pr-btn-ghost pr-btn-sm', onClick: render }, '重置');
      const card = h('section', { class: 'pr-toy', dataset: { toyId: id } },
        h('header', { class: 'pr-toy-header' },
          h('div', { class: 'pr-toy-title-group' },
            h('span', { class: 'pr-toy-badge' }, entry.meta.badge || '脚手架实验'),
            h('h4', { class: 'pr-toy-title' }, entry.meta.title || id),
            entry.meta.subtitle ? h('p', { class: 'pr-toy-subtitle' }, entry.meta.subtitle) : null
          ),
          resetBtn
        ),
        body
      );
      container.appendChild(card);
      try { entry.mountFn(body, { h, slider, meter, reset: render }); mounted.add(id); }
      catch (err) { body.innerHTML = ''; body.appendChild(h('div', { class: 'pr-callout tone-danger' }, `实验异常 (${id}): ${err.message}`)); }
    };
    render();
    return true;
  }

  function mountAll(root) {
    let count = 0;
    (root || document).querySelectorAll('[data-pr-toy]').forEach((n) => { if (mountOne(n)) count += 1; });
    return count;
  }

  global.ScaffoldToys = {
    version: '1.0.0', register, registerCompare, registerStepper, registerSim,
    mountAll, h, slider, meter, list: () => Array.from(registry.keys()), mountedCount: () => mounted.size,
  };
})(window);
