/* Trame — briques d'interface : boutons rotatifs, menus, dialogues, messages, couleurs du thème. */
'use strict';
{
  const { el, $, icon } = T;

  /* ---------- couleurs du thème pour les canvas ---------- */
  let pal = null;
  const NAMES = ['indigo', 'indigo2', 'indigo3', 'iline', 'iline2', 'iink', 'imut', 'cot', 'cot2', 'cot3', 'line', 'line2', 'ink', 'mut', 'card', 'red', 'yel'];
  T.pal = () => {
    if (pal) return pal; const s = el('span', { style: 'position:absolute;visibility:hidden' }); document.body.append(s); pal = {};
    for (const n of NAMES) { s.style.color = 'var(--' + n + ')'; pal[n] = getComputedStyle(s).color; } s.remove(); return pal;
  };
  const retheme = () => { pal = null; T.emit('theme'); };
  T.themeWatch = new MutationObserver(retheme); T.themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', retheme);

  /* ---------- messages ---------- */
  T.toast = (msg, err) => { const d = el('div', { class: err ? 'err' : '' }, msg); $('#toast').append(d); setTimeout(() => d.remove(), err ? 6000 : 3200); };
  /* Aide contextuelle : la barre du bas explique ce que l'on survole. */
  T.tip = s => { $('#tip').textContent = s; };
  addEventListener('pointerover', e => { const t = e.target.closest && e.target.closest('[data-tip]'); if (t) T.tip(t.dataset.tip); });
  addEventListener('focusin', e => { const t = e.target.closest && e.target.closest('[data-tip]'); if (t) T.tip(t.dataset.tip); });

  /* ---------- menu contextuel ---------- */
  let open = null;
  const close = back => { if (!open) return; const m = open; open = null; m.box.remove(); if (back && m.from && m.from.isConnected) m.from.focus(); };
  T.closeMenu = close;
  T.menu = (at, items) => { // at : élément ou {x, y}
    close(); const from = at.getBoundingClientRect ? at : document.activeElement, box = el('div', { class: 'menu', role: 'menu' });
    for (const it of items) {
      if (!it) continue; if (it === '-') { box.append(el('hr')); continue; } if (it.head) { box.append(el('h4', null, it.head)); continue; }
      if (it.dyes) { box.append(el('div', { class: 'dy' }, T.DYES.map((c, i) => el('button', { style: '--c:' + c, 'aria-label': 'Couleur ' + (i + 1), role: 'menuitem', onclick: () => { close(true); it.dyes(c); } })))); continue; }
      box.append(el('button', { role: 'menuitem', disabled: !!it.off, class: it.dang ? 'dang' : '', onclick: () => { close(true); it.do(); } }, it.icon && icon(it.icon), it.color && el('i', { class: 'sw', style: '--c:' + it.color }), it.t, it.k && el('small', null, it.k)));
    }
    document.body.append(box); let x = at.x, y = at.y; if (at.getBoundingClientRect) { const r = at.getBoundingClientRect(); x = r.left; y = r.bottom + 4; if (y + box.offsetHeight > innerHeight - 8 && r.top > box.offsetHeight) y = r.top - box.offsetHeight - 4; }
    box.style.left = Math.max(8, Math.min(x, innerWidth - box.offsetWidth - 8)) + 'px'; box.style.top = Math.max(8, Math.min(y, innerHeight - box.offsetHeight - 8)) + 'px';
    open = { box, from }; const b = box.querySelector('button:not(:disabled)'); if (b) b.focus({ preventScroll: true });
    box.addEventListener('keydown', e => { const all = [...box.querySelectorAll('button:not(:disabled)')], i = all.indexOf(document.activeElement); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); all[(i + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length].focus(); } if (e.key === 'Escape') { e.stopPropagation(); close(true); } });
  };
  addEventListener('pointerdown', e => { if (open && !open.box.contains(e.target)) close(); }, true);
  addEventListener('blur', () => close()); addEventListener('resize', () => close());

  /* ---------- dialogues ---------- */
  T.dialog = (title, body, actions = []) => {
    const d = el('dialog', { class: 'pop', 'aria-label': title }, el('header', null, el('h2', null, title), el('button', { class: 'b', 'aria-label': 'Fermer', onclick: () => d.close() }, icon('x'))), el('div', { class: 'in' }, body, actions.length ? el('div', { class: 'act' }, actions.map(a => el('button', { class: 'b ' + (a.key ? 'key' : 'out'), onclick: async () => { if (await a.do() !== false) d.close(); } }, a.t))) : null));
    d.addEventListener('close', () => d.remove()); d.addEventListener('pointerdown', e => { if (e.target === d) d.close(); }); d.addEventListener('keydown', e => e.stopPropagation());
    document.body.append(d); d.showModal(); return d;
  };
  T.ask = (title, value, ok) => { const i = el('input', { type: 'text', value, 'aria-label': title, maxlength: 60 }); const go = () => { const v = i.value.trim(); if (v) ok(v); }; const d = T.dialog(title, i, [{ t: 'Annuler', do: () => { } }, { t: 'Valider', key: 1, do: go }]); i.addEventListener('keydown', e => { if (e.key === 'Enter') { go(); d.close(); } }); i.select(); };
  T.confirm = (title, text, yes, ok) => T.dialog(title, el('p', null, text), [{ t: 'Annuler', do: () => { } }, { t: yes, key: 1, do: ok }]);

  /* ---------- glisser vertical commun aux boutons rotatifs et curseurs ---------- */
  const drag = (e, node, get, set, done, len) => {
    if (e.button) return; e.preventDefault(); node.setPointerCapture(e.pointerId); let y = e.clientY, n = get(); const n0 = n;
    const mv = ev => { n = T.clamp(n + (y - ev.clientY) / (ev.shiftKey ? len * 6 : len), 0, 1); y = ev.clientY; set(n); };
    const up = () => { node.removeEventListener('pointermove', mv); node.removeEventListener('pointerup', up); node.removeEventListener('pointercancel', up); if (n !== n0) done(); };
    node.addEventListener('pointermove', mv); node.addEventListener('pointerup', up); node.addEventListener('pointercancel', up);
  };
  /* Bouton rotatif. o : {def, get, set, key (cible d'automation), color, mini, label} */
  const polar = (a, r) => [20 + r * Math.sin(a), 20 - r * Math.cos(a)], arc = (a, b, r) => { const p = polar(a, r), q = polar(b, r); return 'M' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + 'A' + r + ' ' + r + ' 0 ' + (Math.abs(b - a) > Math.PI ? 1 : 0) + ' ' + (b > a ? 1 : 0) + ' ' + q[0].toFixed(1) + ' ' + q[1].toFixed(1); };
  const A0 = -2.35, A1 = 2.35;
  T.knob = o => {
    const d = o.def, label = o.label || d.label, bi = d.min < 0 && d.max > 0 && !d.log, box = el('div', { class: 'kn' + (o.mini ? ' mini' : ''), role: 'slider', tabindex: 0, 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 100, 'data-tip': (o.tip || label) + (d.tip ? ' : ' + d.tip : '. Glissez de haut en bas, double-clic pour réinitialiser.') });
    box.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><path class="tr" stroke-width="3" d="' + arc(A0, A1, 17) + '"/><path class="ar" stroke-width="3.500"/><circle class="cap" cx="20" cy="20" r="12.500"/><path class="nd" stroke-width="2.500" stroke-linecap="round"/></svg>';
    if (o.color) box.style.setProperty('--kc', o.color); const ar = box.querySelector('.ar'), nd = box.querySelector('.nd'); let val;
    if (!o.mini) { val = el('i'); box.append(el('i', null, label), val); }
    const fmt = v => d.vol ? T.volLabel(v) : d.pan ? (Math.abs(v) < .01 ? 'Centre' : Math.round(Math.abs(v) * 100) + (v < 0 ? ' G' : ' D')) : T.fmtVal(d, v);
    const draw = () => { const v = o.get(), n = T.clamp(T.toNorm(d, v), 0, 1), a = A0 + (A1 - A0) * n, z = bi ? A0 + (A1 - A0) * T.toNorm(d, 0) : A0; ar.setAttribute('d', Math.abs(a - z) < .02 ? '' : arc(z, a, 17)); const p = polar(a, 4), q = polar(a, 10.5); nd.setAttribute('d', 'M' + p.map(x => x.toFixed(1)).join(' ') + 'L' + q.map(x => x.toFixed(1)).join(' ')); const t = fmt(v); if (val) val.textContent = t; box.setAttribute('aria-valuenow', Math.round(n * 100)); box.setAttribute('aria-valuetext', t); if (o.key) box.classList.toggle('auto', T.p.autos.some(x => x.target === o.key)); };
    const put = n => { o.set(T.fromNorm(d, n)); draw(); T.emit('param', o.key); T.tip(label + ' : ' + fmt(o.get())); }, done = () => T.commit('param');
    box.addEventListener('pointerdown', e => drag(e, box, () => T.toNorm(d, o.get()), put, done, 170));
    box.addEventListener('dblclick', () => { put(T.toNorm(d, d.def)); done(); });
    let wt; box.addEventListener('wheel', e => { if (o.mini && !e.ctrlKey && !box.matches(':focus')) return; e.preventDefault(); put(T.toNorm(d, o.get()) - Math.sign(e.deltaY) * (d.step ? d.step / (d.max - d.min) : .02)); clearTimeout(wt); wt = setTimeout(done, 400); }, { passive: false });
    box.addEventListener('keydown', e => { const s = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key]; if (s) { e.preventDefault(); e.stopPropagation(); const u = d.step && !d.log ? d.step / (d.max - d.min) : .01; put(T.toNorm(d, o.get()) + s * u); done(); } });
    box.addEventListener('contextmenu', e => {
      e.preventDefault(); T.menu({ x: e.clientX, y: e.clientY }, [{ head: label + ' : ' + fmt(o.get()) }, { t: 'Valeur par défaut', do: () => { put(T.toNorm(d, d.def)); done(); } }, !d.opts && { t: 'Saisir une valeur', do: () => T.ask(label, String(+o.get().toFixed(3)).replace('.', ','), s => { const v = parseFloat(s.replace(',', '.')); if (isFinite(v)) { o.set(T.clamp(v, d.min, d.max)); draw(); T.emit('param'); done(); } }) }, o.key && T.canAuto(o.key) && '-', o.key && T.canAuto(o.key) && { t: 'Automatiser dans l’arrangement', icon: 'slide', do: () => T.automate(o.key) }]);
    });
    /* appui long au doigt = menu */ let lp; box.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { const y = e.clientY; lp = setTimeout(() => box.dispatchEvent(new MouseEvent('contextmenu', { clientX: e.clientX, clientY: y })), 600); } }); for (const x of ['pointerup', 'pointercancel']) box.addEventListener(x, () => clearTimeout(lp)); box.addEventListener('pointermove', e => { if (Math.abs(e.movementY) > 1) clearTimeout(lp); });
    box.draw = draw; draw(); return box;
  };
  /* Liste de choix ou bouton rotatif selon la définition du paramètre. */
  T.control = o => {
    const d = o.def; if (d.chan) { const s = el('select', { 'aria-label': d.label, onchange: () => { o.set(s.value); T.emit('param'); T.commit('param'); } }, el('option', { value: '' }, 'Aucun'), T.p.channels.map(c => el('option', { value: c.id, selected: c.id === o.get() }, c.name))); return el('label', { class: 'pk', 'data-tip': d.label }, d.label, s); }
    if (d.opts) { const s = el('select', { 'aria-label': d.label, onchange: () => { o.set(+s.value); T.emit('param'); T.commit('param'); } }, d.opts.map((t, i) => el('option', { value: String(i), selected: i === Math.round(o.get()) }, t))); return el('label', { class: 'pk', 'data-tip': d.label + (d.tip ? ' : ' + d.tip : '') }, d.label, s); }
    return T.knob(o);
  };
  T.fader = o => {
    const b = el('b'), f = el('div', { class: 'fdr', role: 'slider', tabindex: 0, 'aria-label': 'Volume ' + o.label, 'aria-orientation': 'vertical', 'aria-valuemin': 0, 'aria-valuemax': 100, 'data-tip': 'Volume de ' + o.label + '. Double-clic : 0 dB. Clic droit : automatiser.' }, b);
    f.draw = () => { const v = o.get(); b.style.top = 'calc(' + ((1 - v) * 100).toFixed(1) + '% - ' + (18 * (1 - v)).toFixed(1) + 'px)'; f.setAttribute('aria-valuenow', Math.round(v * 100)); f.setAttribute('aria-valuetext', T.volLabel(v)); o.show(T.volLabel(v)); };
    const put = v => { o.set(T.clamp(v, 0, 1)); f.draw(); T.emit('param'); }, done = () => T.commit('param');
    f.addEventListener('pointerdown', e => drag(e, f, o.get, put, done, Math.max(60, f.clientHeight - 18))); f.addEventListener('dblclick', () => { put(.8); done(); });
    f.addEventListener('keydown', e => { const s = { ArrowUp: .01, ArrowDown: -.01, PageUp: .1, PageDown: -.1 }[e.key]; if (s) { e.preventDefault(); e.stopPropagation(); put(o.get() + s); done(); } });
    f.addEventListener('contextmenu', e => { e.preventDefault(); T.menu({ x: e.clientX, y: e.clientY }, [{ t: 'Remettre à 0 dB', do: () => { put(.8); done(); } }, { t: 'Automatiser dans l’arrangement', icon: 'slide', do: () => T.automate(o.key) }]); }); f.draw(); return f;
  };
  /* Taille d'un canvas à la densité de l'écran. */
  /* coupe un texte trop long pour un canevas */
  T.short = (g, s, w) => { if (g.measureText(s).width <= w) return s; let a = 0, b = s.length; while (a < b) { const m = (a + b + 1) >> 1; if (g.measureText(s.slice(0, m).trimEnd() + '…').width <= w) a = m; else b = m - 1; } return s.slice(0, a).trimEnd() + '…'; };
  T.fit = (cv, w, h) => { const r = Math.min(2, devicePixelRatio || 1), W = Math.round(w * r), Hh = Math.round(h * r); if (cv.width !== W || cv.height !== Hh) { cv.width = W; cv.height = Hh; cv.style.width = w + 'px'; cv.style.height = h + 'px'; } const g = cv.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); return g; };
  T.rr = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); else g.rect(x, y, w, h); };
}
