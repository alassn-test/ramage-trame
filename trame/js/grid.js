/* Trame — grilles dessinées : base commune, piano roll, arrangement, courbes d'automation. */
'use strict';
{
  const { el, icon, clamp } = T, TK = T.BAR;
  const alpha = (hex, a) => { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; };
  T.alpha = alpha;
  T.SNAPS = [[384, 'Mesure'], [192, '1/2'], [96, '1/4 (temps)'], [48, '1/8'], [24, '1/16'], [12, '1/32'], [32, '1/8 triolet'], [16, '1/16 triolet'], [1, 'Libre']];
  const FONT = (w, s, st = '80%') => w + ' ' + st + ' ' + s + 'px Archivo, Arial, sans-serif';

  /* ---------- base ---------- */
  T.Grid = class {
    constructor(o) {
      this.left = o.left; this.top = o.top; this.bottom = o.bottom || 0; this.zx = o.zx; this.zy = o.zy; this.pal = o.pal; this.tool = 'draw';
      this.cv = el('canvas', { tabindex: 0, role: 'application', 'aria-label': o.label }); this.sp = el('div', { style: 'position:relative' }, this.cv); this.scr = el('div', { class: 'scr' }, this.sp); this.ph = el('div', { class: 'ph' }); this.host = el('div', { class: 'grid' }, this.scr, this.ph);
      this.scr.addEventListener('scroll', () => this.paint(), { passive: true }); this.ro = new ResizeObserver(() => { this.fit(); if (!this.seen && this.w > 60) { this.seen = true; this.shown && this.shown(); } }); this.ro.observe(this.host);
      this.cv.addEventListener('pointerdown', e => this._down(e)); this.cv.addEventListener('pointermove', e => { if (!this.act && !this.pan) this.hover && this.hover(this.at(e), e); }); this.cv.addEventListener('contextmenu', e => e.preventDefault());
      this.cv.addEventListener('dblclick', e => this.dbl && this.dbl(this.at(e), e)); this.touch = new Map();
      this.scr.addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); this.zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, this.at(e).x); } else if (e.altKey) { e.preventDefault(); this.zoomY(e.deltaY < 0 ? 1.12 : 1 / 1.12); } }, { passive: false });
      T.on('theme', () => this.paint()); (T.grids = T.grids || {})[o.id] = this;
    }
    fit() { this.w = this.scr.clientWidth; this.h = this.scr.clientHeight; if (!this.w) return; const s = this.size(); this.sp.style.width = Math.max(this.w, s[0] + this.left) + 'px'; this.sp.style.height = Math.max(this.h, s[1] + this.top + this.bottom) + 'px'; this.paint(); }
    paint() { if (this.raf) return; this.raf = requestAnimationFrame(() => { this.raf = 0; if (!this.host.isConnected || !this.scr.clientWidth) return; this.w = this.scr.clientWidth; this.h = this.scr.clientHeight; this.g = T.fit(this.cv, this.w, this.h); this.draw(this.g, T.pal()); this.head(this.last); }); }
    get sx() { return this.scr.scrollLeft; } get sy() { return this.scr.scrollTop; }
    X(t) { return this.left + t * this.zx - this.sx; }
    at(e) { const r = this.cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return { x, y, t: (x - this.left + this.sx) / this.zx, r: Math.floor((y - this.top + this.sy) / this.zy) }; }
    zoom(f, x = this.w / 2) { const t = (x - this.left + this.sx) / this.zx; this.zx = clamp(this.zx * f, this.minZ || .02, 6); this.fit(); this.scr.scrollLeft = t * this.zx - (x - this.left); this.paint(); }
    zoomY(f) { const m = (this.sy + this.h / 2) / this.zy; this.zy = clamp(this.zy * f, this.minY || 10, this.maxY || 90); this.fit(); this.scr.scrollTop = m * this.zy - this.h / 2; this.paint(); }
    head(t) { this.last = t; const x = t == null ? -9 : this.X(t); this.ph.style.transform = 'translateX(' + Math.round(x) + 'px)'; this.ph.style.visibility = x < this.left - 1 || x > this.w ? 'hidden' : ''; }
    follow(t) { const x = this.X(t); if (!this.act && !this.pan && (x > this.w - 24 || x < this.left)) this.scr.scrollLeft = Math.max(0, t * this.zx - 20); }
    /* Un doigt ou la souris : édition. Deux doigts : déplacement et zoom. */
    _down(e) {
      this.cv.focus({ preventScroll: true }); this.touch.set(e.pointerId, e); this.cv.setPointerCapture(e.pointerId);
      const end = ev => { this.touch.delete(ev.pointerId); if (this.touch.size < 2) this.pan = null; if (this.act && ev.pointerId === e.pointerId) { const a = this.act; this.act = null; if (a.up) a.up(this.at(ev), ev); this.paint(); } this.cv.removeEventListener('pointermove', mv); this.cv.removeEventListener('pointerup', end); this.cv.removeEventListener('pointercancel', end); };
      const mv = ev => {
        if (this.touch.has(ev.pointerId)) this.touch.set(ev.pointerId, ev);
        if (this.pan) { const [a, b] = [...this.touch.values()], cx = (a.clientX + b.clientX) / 2, cy = (a.clientY + b.clientY) / 2, d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); this.scr.scrollLeft -= cx - this.pan.cx; this.scr.scrollTop -= cy - this.pan.cy; if (Math.abs(d / this.pan.d - 1) > .04) { this.zoom(d / this.pan.d, cx - this.cv.getBoundingClientRect().left); this.pan.d = d; } this.pan.cx = cx; this.pan.cy = cy; return; }
        if (this.act && ev.pointerId === e.pointerId && this.act.move) { const p = this.at(ev); if (p.x > this.w - 8) this.scr.scrollLeft += 12; else if (p.x < this.left + 4 && this.sx > 0 && p.x > 0) this.scr.scrollLeft -= 12; this.act.move(this.at(ev), ev); this.paint(); }
      };
      this.cv.addEventListener('pointermove', mv); this.cv.addEventListener('pointerup', end); this.cv.addEventListener('pointercancel', end);
      if (this.touch.size === 2) { if (this.act) { if (this.act.cancel) this.act.cancel(); this.act = null; } const [a, b] = [...this.touch.values()]; this.pan = { cx: (a.clientX + b.clientX) / 2, cy: (a.clientY + b.clientY) / 2, d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1 }; this.paint(); return; }
      this.act = this.down(this.at(e), e) || null; this.paint();
    }
    /* Lignes de temps : mesures toujours, temps et pas si la place le permet. */
    lines(g, c1, c2, c3, y0, y1, max) {
      const step = this.zx * 24 >= 7 ? 24 : this.zx * 96 >= 7 ? 96 : this.zx * TK >= 7 ? TK : TK * 4, a = Math.floor(this.sx / this.zx / step) * step, b = Math.min(max, (this.sx + this.w) / this.zx);
      for (const [test, col] of [[t => t % 96, c1], [t => t % TK && !(t % 96), c2], [t => !(t % TK), c3]]) { g.fillStyle = col; for (let t = a; t <= b; t += step) if (test(t)) { const x = Math.round(this.X(t)); if (x >= this.left) g.fillRect(x, y0, 1, y1 - y0); } }
    }
    ruler(g, P, bg, fg, mu, max) {
      g.fillStyle = bg; g.fillRect(0, 0, this.w, this.top); g.font = FONT(600, 13); g.textBaseline = 'middle'; const every = Math.max(1, Math.ceil(34 / (TK * this.zx))), pow = Math.pow(2, Math.ceil(Math.log2(every)));
      for (let b = Math.floor(this.sx / this.zx / TK / pow) * pow; b * TK <= max && this.X(b * TK) < this.w; b += pow) { const x = this.X(b * TK); if (x < this.left - 30) continue; g.fillStyle = mu; g.fillRect(Math.round(x), this.top - 6, 1, 6); g.fillStyle = fg; g.fillText(b + 1, x + 5, this.top / 2); if (TK * this.zx > 230) for (let q = 1; q < 4; q++) { g.fillStyle = mu; g.fillText((b + 1) + '.' + (q + 1), x + q * 96 * this.zx + 4, this.top / 2); } }
    }
    box(p0) { const s = this; s.sel0 = { x0: p0.x + s.sx, y0: p0.y + s.sy, x1: p0.x + s.sx, y1: p0.y + s.sy }; return { move: p => { s.sel0.x1 = p.x + s.sx; s.sel0.y1 = p.y + s.sy; s.pick(s.norm()); }, up: () => { s.sel0 = null; }, cancel: () => { s.sel0 = null; } }; }
    norm() { const b = this.sel0; return { x0: Math.min(b.x0, b.x1) - this.sx, x1: Math.max(b.x0, b.x1) - this.sx, y0: Math.min(b.y0, b.y1) - this.sy, y1: Math.max(b.y0, b.y1) - this.sy }; }
    drawBox(g, col) { if (!this.sel0) return; const b = this.norm(); g.strokeStyle = col; g.lineWidth = 1.5; g.setLineDash([5, 4]); g.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); g.setLineDash([]); }
  };

  /* ---------- piano roll ---------- */
  const HI = 108, LO = 12; T.sounding = new Map(); // "canal:note" → nombre
  T.Roll = class extends T.Grid {
    constructor() { super({ id: 'roll', left: 58, top: 22, bottom: 68, zx: .95, zy: 16, label: 'Piano roll. Cliquez pour ajouter une note, clic droit pour l’effacer.' }); this.sel = new Set(); this.len = 48; this.minZ = .12; this.minY = 9; this.maxY = 34; T.on('project', w => { if (w === 'undo' || w === 'load') this.sel.clear(); this.fit(); }); T.on('sel', () => { this.sel.clear(); this.fit(); this.center(); }); }
    get notes() { const c = T.ch(); return c ? T.pat().notes[c.id] || [] : []; }
    size() { return [Math.max(T.pat().len * 1.02 * this.zx + 60, 0), (HI - LO + 1) * this.zy]; }
    shown() { this.zx = clamp((this.w - this.left - 20) / T.pat().len, .3, 1.6); this.fit(); this.center(); }
    center() { const n = this.notes, m = n.length ? n.reduce((s, x) => s + x.k, 0) / n.length : 60; this.scr.scrollTop = (HI - m) * this.zy - (this.h - this.top - this.bottom) / 2; this.paint(); }
    Y(k) { return this.top + (HI - k) * this.zy - this.sy; }
    key(p) { return HI - p.r; }
    snap(t, f = Math.round) { const s = T.ui.snap; return f(t / s) * s; }
    zone(p) { return p.y > this.h - this.bottom ? (p.x < this.left ? null : 'vel') : p.y < this.top ? 'ruler' : p.x < this.left ? 'keys' : 'grid'; }
    hit(p) { const k = this.key(p), n = this.notes; for (let i = n.length - 1; i >= 0; i--) if (n[i].k === k && p.t >= n[i].t - 2 / this.zx && p.t <= n[i].t + Math.max(n[i].d, 6 / this.zx)) return n[i]; return null; }
    edge(p, n) { const w = n.d * this.zx, x = this.X(n.t); return p.x > x + w - Math.min(9, w * .4); }
    hover(p) { const z = this.zone(p); let c = 'default'; if (z === 'grid') { const n = this.hit(p); c = n ? (this.edge(p, n) ? 'ew-resize' : 'move') : this.tool === 'sel' ? 'crosshair' : this.tool === 'era' ? 'cell' : 'copy'; } else if (z === 'vel') c = 'ns-resize'; else if (z === 'keys') c = 'pointer'; this.cv.style.cursor = c; if (z === 'grid' && !this.act) T.tip(T.noteName(this.key(p)) + ' · ' + T.fmtPos(p.t) + (T.inScale(this.key(p)) ? '' : ' · hors gamme')); }
    down(p, e) {
      const c = T.ch(), z = this.zone(p); if (!c || !z) return; const pat = T.pat();
      if (z === 'ruler') { T.setMode('pattern'); const go = q => T.transport.seek(clamp(this.snap(q.t), 0, pat.len - 1)); go(p); return {}; }
      if (z === 'keys') { let last = null, h; const go = q => { const k = this.key(q); if (k !== last) { if (h) T.noteOff(last); last = k; h = 1; T.noteOn(k, clamp(.45 + q.x / this.left * .5, .3, 1)); } }; go(p); return { move: go, up: () => T.noteOff(last), cancel: () => T.noteOff(last) }; }
      if (z === 'vel') { const go = q => { const v = clamp((this.h - 5 - q.y) / (this.bottom - 14), .02, 1), pool = this.sel.size ? [...this.sel] : this.notes; let hitN = pool.filter(n => Math.abs(this.X(n.t) - q.x) < 7); if (!hitN.length && e.pointerType === 'touch') hitN = pool.filter(n => Math.abs(this.X(n.t) - q.x) < 14); for (const n of hitN) n.v = v; if (hitN.length) T.tip('Force : ' + Math.round(v * 100) + ' %'); }; go(p); return { move: go, up: () => T.commit('notes') }; }
      const notes = T.notesOf(pat, c.id), n = this.hit(p), erase = e.button === 2 || this.tool === 'era';
      if (erase) { const go = q => { const m = this.hit(q); if (m) { notes.splice(notes.indexOf(m), 1); this.sel.delete(m); } }; go(p); return { move: go, up: () => T.commit('notes') }; }
      if (this.tool === 'cut') { if (n) { const at = this.snap(p.t); if (at > n.t && at < n.t + n.d) { notes.push(Object.assign({}, n, { t: at, d: n.t + n.d - at })); n.d = at - n.t; T.commit('notes'); } } return {}; }
      if ((e.ctrlKey || e.metaKey || (this.tool === 'sel' && !n))) { if (n) { this.sel.has(n) ? this.sel.delete(n) : this.sel.add(n); return {}; } if (!e.shiftKey) this.sel.clear(); return this.box(p); }
      let grab = n; if (n) {
        if (!this.sel.has(n)) { this.sel.clear(); if (this.tool === 'sel') this.sel.add(n); }
        const set = this.sel.has(n) ? [...this.sel] : [n];
        if (this.edge(p, n)) { const d0 = set.map(m => m.d), t0 = p.t; return { move: (q, ev) => { const s = ev.altKey ? 1 : T.ui.snap, dd = Math.round((q.t - t0) / s) * s; set.forEach((m, i) => m.d = Math.max(Math.min(s, 6), d0[i] + dd)); this.len = n.d; T.tip('Durée : ' + (n.d / 24).toFixed(2).replace('.', ',').replace(',00', '') + ' double-croche(s)'); }, up: () => T.commit('notes') }; }
        if (e.shiftKey) { const cp = set.map(m => Object.assign({}, m)); notes.push(...cp); grab = cp[set.indexOf(n)]; this.sel = new Set(cp); return this.move(p, grab, cp); }
        T.preview(c.id, n.k, n.v, .2); this.len = n.d; return this.move(p, n, set);
      }
      /* nouvelle note, ou accord */ this.sel.clear(); const f = T.ui.snap === 1 ? Math.round : Math.floor, t = Math.max(0, this.snap(p.t, f)); if (t >= pat.len) return {};
      let k = this.key(p); if (T.ui.lock && c.type !== 'drum') k = T.snapScale(k); const add = this.tool === 'slide' ? [0] : T.CHORDS[T.ui.chord][1], made = add.map(i => Object.assign({ t, d: Math.max(6, this.len), k: Math.min(HI, T.ui.lock && i ? T.snapScale(k + i) : k + i), v: .8 }, this.tool === 'slide' ? { s: 1 } : null)); notes.push(...made); made.forEach(m => T.preview(c.id, m.k, .8, .25)); return this.move({ ...p, t }, made[0], made, true);
    }
    move(p0, lead, set, fresh) {
      const c = T.ch(), t0 = set.map(m => m.t), k0 = set.map(m => m.k), minT = Math.min(...t0), li = Math.max(0, set.indexOf(lead)); let lk = lead.k; const row0 = HI - lead.k;
      return { move: (q, ev) => { const s = ev.altKey ? 1 : T.ui.snap; let dt = fresh ? Math.floor(q.t / s) * s - t0[li] : Math.round((q.t - p0.t) / s) * s, dk = (HI - q.r) - (HI - row0); dt = Math.max(dt, -minT); if (T.ui.lock && c.type !== 'drum') dk = T.snapScale(k0[li] + dk) - k0[li]; dk = clamp(dk, LO - Math.min(...k0), HI - Math.max(...k0)); set.forEach((m, i) => { m.t = t0[i] + dt; m.k = k0[i] + dk; }); if (lead.k !== lk) { lk = lead.k; T.preview(c.id, lk, lead.v, .18); } T.tip(T.noteName(lead.k) + ' · ' + T.fmtPos(lead.t)); }, up: () => T.commit('notes'), cancel: () => { if (fresh) { const a = T.notesOf(T.pat(), c.id); for (const m of set) { const i = a.indexOf(m); if (i >= 0) a.splice(i, 1); } } else set.forEach((m, i) => { m.t = t0[i]; m.k = k0[i]; }); } };
    }
    pick(b) { this.sel = new Set(this.notes.filter(n => { const x = this.X(n.t), y = this.Y(n.k); return x < b.x1 && x + n.d * this.zx > b.x0 && y < b.y1 && y + this.zy > b.y0; })); }
    draw(g, P) {
      const c = T.ch(), pat = T.pat(), { w, h, left, top, zy } = this, bot = h - this.bottom, k1 = HI - Math.floor(this.sy / zy), k0 = Math.max(LO, HI - Math.ceil((this.sy + bot - top) / zy)), scale = c && c.type !== 'drum' && T.p.scale !== 'chrom';
      g.fillStyle = P.cot; g.fillRect(0, 0, w, h); if (!c) return;
      for (let k = k0; k <= k1; k++) { const y = Math.round(this.Y(k)), blk = T.isBlack(k), inn = !scale || T.inScale(k); g.fillStyle = scale ? (inn ? P.card : P.cot2) : blk ? P.cot2 : P.card; g.fillRect(left, y, w, zy); if (scale && ((k - T.p.key) % 12 + 12) % 12 === 0) { g.fillStyle = alpha(c.color, .16); g.fillRect(left, y, w, zy); } g.fillStyle = P.line; g.fillRect(left, y + zy - 1, w, 1); }
      this.lines(g, P.line, P.line2, P.ink, top, bot, 1e9); const xe = this.X(pat.len); if (xe < w) { g.fillStyle = P.cot3; g.globalAlpha = .82; g.fillRect(Math.max(left, xe), top, w, bot - top); g.globalAlpha = 1; }
      g.save(); g.beginPath(); g.rect(left, top, w - left, bot - top); g.clip();
      if (T.ui.ghost) for (const o of T.p.channels) { if (o === c || !pat.notes[o.id] || o.type === 'drum' && ![1, 13].includes(Math.round(o.p.kind))) continue; g.fillStyle = alpha(o.color, .34); for (const n of pat.notes[o.id]) { const x = this.X(n.t), ww = n.d * this.zx; if (x < w && x + ww > left) g.fillRect(x, this.Y(n.k) + 2, Math.max(2, ww - 1), zy - 5); } }
      const ink = T.ink(c.color); g.textBaseline = 'middle'; g.font = FONT(650, Math.min(13, zy - 2));
      for (const n of this.notes) {
        const x = this.X(n.t), ww = Math.max(4, n.d * this.zx - 1), y = this.Y(n.k); if (x > w || x + ww < left || y > bot || y < top - zy) continue; const s = this.sel.has(n);
        if (n.s) { g.fillStyle = s ? P.ink : c.color; g.beginPath(); g.moveTo(x, y + zy - 2); g.lineTo(x + ww, y + 1); g.lineTo(x + ww, y + zy * .55); g.lineTo(x + 5, y + zy - 2); g.fill(); g.strokeStyle = P.ink; g.lineWidth = 1; g.strokeRect(x + .5, y + 1.5, ww - 1, zy - 4); continue; }
        T.rr(g, x, y + 1, ww, zy - 3, 3); g.fillStyle = s ? P.ink : c.color; g.globalAlpha = s ? 1 : .45 + .55 * n.v; g.fill(); g.globalAlpha = 1; g.strokeStyle = s ? c.color : alpha('#1b1938', .5); g.lineWidth = s ? 2 : 1; g.stroke();
        if (ww > 34 && zy >= 13) { g.fillStyle = s ? c.color : ink; g.fillText(T.noteName(n.k), x + 5, y + zy / 2); }
      }
      this.drawBox(g, P.ink); g.restore();
      /* touches */ for (let k = k0; k <= k1; k++) { const y = Math.round(this.Y(k)), b = T.isBlack(k), on = T.sounding.get(c.id + ':' + k); g.fillStyle = on ? c.color : b ? '#1b1938' : '#fffefa'; g.fillRect(0, y, b ? left - 20 : left, zy); if (b) { g.fillStyle = '#fffefa'; g.fillRect(left - 20, y, 20, zy); if (on) { g.fillStyle = c.color; g.fillRect(left - 20, y, 20, zy); } } g.fillStyle = b ? 'rgba(27,25,56,.25)' : 'rgba(27,25,56,.18)'; g.fillRect(b ? left - 20 : 0, y + zy - 1, left, 1); if (k % 12 === 0 || (zy >= 15 && !b)) { g.fillStyle = '#1b1938'; g.font = FONT(k % 12 ? 500 : 750, Math.min(13, zy - 1)); g.textAlign = 'right'; g.fillText(T.noteName(k), left - 5, y + zy / 2 + .5); g.textAlign = 'left'; } }
      /* forces */ g.fillStyle = P.cot2; g.fillRect(0, bot, w, this.bottom); g.fillStyle = P.line2; g.fillRect(0, bot, w, 1); g.fillStyle = P.mut; g.font = FONT(600, 13); g.fillText('Force', 8, bot + this.bottom / 2);
      g.save(); g.beginPath(); g.rect(left, bot, w - left, this.bottom); g.clip(); for (const n of this.notes) { const x = this.X(n.t), y = h - 5 - n.v * (this.bottom - 14), s = this.sel.has(n); if (x < left - 6 || x > w) continue; g.fillStyle = s ? P.ink : c.color; g.fillRect(x, y, 3, h - 5 - y); g.beginPath(); g.arc(x + 1.5, y, 4.5, 0, 7); g.fill(); g.strokeStyle = P.ink; g.lineWidth = 1; g.stroke(); } g.restore();
      this.ruler(g, P, P.cot2, P.ink, P.line2, 1e9); g.fillStyle = P.cot2; g.fillRect(0, 0, left, top);
    }
    /* --- opérations sur la sélection, ou sur tout le motif s'il n'y en a pas --- */
    work() { return this.sel.size ? [...this.sel] : this.notes.slice(); }
    op(name) {
      const c = T.ch(); if (!c) return; const a = T.notesOf(T.pat(), c.id), w = this.work(), S = T.ui.snap; if (!w.length) return T.toast('Il n’y a pas encore de note à transformer.');
      const groups = () => { const m = new Map(); for (const n of w.sort((x, y) => x.t - y.t || x.k - y.k)) { const k = [...m.keys()].find(t => Math.abs(t - n.t) < 8); if (k == null) m.set(n.t, [n]); else m.get(k).push(n); } return [...m.values()]; };
      if (name === 'quant') w.forEach(n => { n.t = Math.round(n.t / S) * S; }); if (name === 'human') w.forEach(n => { n.t = Math.max(0, Math.round(n.t + (Math.random() - .5) * 8)); n.v = clamp(n.v + (Math.random() - .5) * .22, .15, 1); });
      if (name === 'legato') { const g = groups(); g.forEach((q, i) => { const e = g[i + 1] ? g[i + 1][0].t : T.pat().len; q.forEach(n => n.d = Math.max(6, e - q[0].t)); }); }
      if (name === 'stacc') w.forEach(n => n.d = Math.max(6, Math.round(n.d / 2))); if (name === 'strum') groups().forEach(q => q.forEach((n, i) => { n.t += i * 4; n.d = Math.max(6, n.d - i * 4); }));
      if (name === 'arp') groups().forEach(q => { if (q.length < 2) return; const t0 = q[0].t, d = Math.max(...q.map(n => n.d)), st = Math.min(S, 48) || 24, ks = q.map(n => n.k); q.forEach(n => a.splice(a.indexOf(n), 1)); const seq = ks.length > 2 ? [...ks, ...ks.slice(1, -1).reverse()] : ks; for (let i = 0; i * st < d; i++) a.push({ t: t0 + i * st, d: Math.round(st * .9), k: seq[i % seq.length], v: i % 4 ? .66 : .84 }); this.sel.clear(); });
      const tr = { up: 1, down: -1, octu: 12, octd: -12 }[name]; if (tr) w.forEach(n => n.k = clamp(n.k + tr, LO, HI));
      if (name === 'rev') { const t0 = Math.min(...w.map(n => n.t)), t1 = Math.max(...w.map(n => n.t + n.d)); w.forEach(n => n.t = t0 + t1 - n.t - n.d); } if (name === 'inv') { const lo = Math.min(...w.map(n => n.k)), hi = Math.max(...w.map(n => n.k)); w.forEach(n => n.k = T.p.scale === 'chrom' ? lo + hi - n.k : T.snapScale(lo + hi - n.k)); }
      if (name === 'dup') { const t0 = Math.min(...w.map(n => n.t)), t1 = Math.max(...w.map(n => n.t + n.d)), L = Math.max(S, Math.ceil((t1 - t0) / 96) * 96), cp = w.map(n => Object.assign({}, n, { t: n.t + L })); a.push(...cp); while (T.pat().len < t1 + L - 1 && T.pat().len < 16 * TK) T.pat().len += TK; this.sel = new Set(cp); }
      if (name === 'del') { for (const n of w) a.splice(a.indexOf(n), 1); this.sel.clear(); }
      if (name === 'clean') { const seen = new Set(); T.pat().notes[c.id] = a.filter(n => { const k = n.t + ':' + n.k; if (seen.has(k)) return false; seen.add(k); return true; }); } T.commit('notes'); this.paint();
    }
    keydown(e) {
      const m = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), c = T.ch(); if (!c) return false;
      if (m && k === 'a') { this.sel = new Set(this.notes); this.paint(); return true; }
      if (m && (k === 'c' || k === 'x')) { if (!this.sel.size) return false; T.clipb = { kind: 'notes', d: T.clone([...this.sel]) }; if (k === 'x') this.op('del'); T.toast(T.clipb.d.length + ' note(s) copiée(s)'); return true; }
      if (m && k === 'v') { if (!T.clipb || T.clipb.kind !== 'notes') return false; const a = T.notesOf(T.pat(), c.id), t0 = Math.min(...T.clipb.d.map(n => n.t)), x = T.ui.mode === 'pattern' && !T.transport.playing && T.transport.pos ? this.snap(T.transport.pos) - t0 : 0, cp = T.clone(T.clipb.d).map(n => (n.t += x, n)).filter(n => n.t < T.pat().len); a.push(...cp); this.sel = new Set(cp); T.commit('notes'); return true; }
      if (m && (k === 'd' || k === 'b')) { this.op('dup'); return true; } if (m && k === 'q') { this.op('quant'); return true; }
      if ((k === 'delete' || k === 'backspace') && this.sel.size) { this.op('del'); return true; } if (k === 'escape' && this.sel.size) { this.sel.clear(); this.paint(); return true; }
      if (this.sel.size && k.startsWith('arrow')) { if (k === 'arrowup') this.op(e.shiftKey ? 'octu' : 'up'); else if (k === 'arrowdown') this.op(e.shiftKey ? 'octd' : 'down'); else { const d = (k === 'arrowleft' ? -1 : 1) * T.ui.snap, w = [...this.sel]; if (Math.min(...w.map(n => n.t)) + d >= 0) w.forEach(n => n.t += d); T.commit('notes'); } return true; }
      return false;
    }
  };

  /* ---------- formes d'onde ---------- */
  const peaks = new Map(); T.peaks = (id, buf) => { let p = peaks.get(id); if (!p) { const d = buf.getChannelData(0), n = Math.min(4000, d.length), k = d.length / n; p = new Float32Array(n); for (let i = 0; i < n; i++) { let m = 0; for (let j = Math.floor(i * k); j < Math.floor((i + 1) * k); j += 3) m = Math.max(m, Math.abs(d[j])); p[i] = m; } peaks.set(id, p); } return p; };

  /* ---------- arrangement ---------- */
  T.Arrange = class extends T.Grid {
    constructor() { super({ id: 'arr', left: 118, top: 24, zx: .1, zy: 42, label: 'Arrangement. Cliquez pour poser le motif choisi, clic droit pour enlever.' }); this.sel = new Set(); this.sn = TK; this.minZ = .012; this.minY = 26; this.maxY = 100; T.on('project', w => { if (w === 'undo' || w === 'load') this.sel.clear(); this.fit(); }); T.on('sel', () => this.paint()); }
    size() { return [(Math.max(T.songLen(), 0) + TK * 16) * this.zx, T.NTRACKS * this.zy]; }
    shown() { this.zx = clamp((this.w - this.left - 30) / Math.max(T.songLen(), TK * 16), .03, .3); this.fit(); }
    Y(r) { return this.top + r * this.zy - this.sy; }
    snap(t, f = Math.round, ev) { const s = ev && ev.altKey ? 1 : this.sn; return f(t / s) * s; }
    info(c) { if (c.type === 'pat') { const q = T.p.patterns.find(x => x.id === c.ref); return { name: q.name, color: q.color, q }; } if (c.type === 'audio') { const ch = T.p.channels.find(x => x.id === c.ref); return { name: ch.name, color: ch.color, ch }; } const au = T.p.autos.find(x => x.id === c.ref); return { name: au.name, color: au.color, au }; }
    hit(p) { const a = T.p.clips; for (let i = a.length - 1; i >= 0; i--) if (a[i].track === p.r && p.t >= a[i].start && p.t < a[i].start + a[i].len) return a[i]; return null; }
    edge(p, c) { const w = c.len * this.zx, x = this.X(c.start); return p.x > x + w - Math.min(10, w * .3); }
    zone(p) { return p.y < this.top ? (p.x < this.left ? null : 'ruler') : p.x < this.left ? 'head' : 'grid'; }
    hover(p) { const z = this.zone(p); let s = 'default'; if (z === 'grid') { const c = this.hit(p); s = c ? (this.tool === 'cut' ? 'col-resize' : this.tool === 'era' ? 'cell' : this.edge(p, c) ? 'ew-resize' : 'grab') : this.tool === 'draw' ? 'copy' : 'crosshair'; if (c) { const i = this.info(c); T.tip(i.name + ' · mesure ' + T.fmtPos(c.start) + ' · double-clic pour ouvrir, clic droit pour enlever'); } } else if (z === 'ruler') { s = 'col-resize'; T.tip('Cliquez pour placer la lecture, glissez pour définir une boucle, double-clic pour l’enlever.'); } else if (z === 'head') { s = 'pointer'; T.tip('Point : couper la piste. Double-clic : renommer.'); } this.cv.style.cursor = s; }
    down(p, e) {
      const z = this.zone(p), P = T.p; if (!z || (p.r >= T.NTRACKS && z !== 'ruler')) return;
      if (z === 'ruler') { T.setMode('song'); const a = this.snap(p.t, Math.floor), x0 = p.x; let looped = false; return { move: q => { if (Math.abs(q.x - x0) < 6 && !looped) return; looped = true; const b = this.snap(q.t); P.loop = b === a ? P.loop : { a: Math.max(0, Math.min(a, b)), b: Math.max(a, b) }; }, up: q => { if (looped) { if (P.loop && P.loop.b <= P.loop.a) P.loop = null; T.commit('loop'); } else T.transport.seek(Math.max(0, this.snap(q.t, Math.floor))); } }; }
      if (z === 'head') { const tr = P.tracks[p.r]; if (e.button === 2) { this.headMenu(p.r, e); return; } if (p.x < 26) { tr.mute = !tr.mute; T.commit('tracks'); if (tr.mute && T.transport.playing && T.ui.mode === 'song') T.engine.silence(); } return {}; }
      const c = this.hit(p), rm = m => { P.clips.splice(P.clips.indexOf(m), 1); this.sel.delete(m); };
      if (e.button === 2 || this.tool === 'era') { if (e.button === 2 && c && e.shiftKey) { this.clipMenu(c, p, e); return; } const go = q => { const m = this.hit(q); if (m) rm(m); }; go(p); return { move: go, up: () => T.commit('clips') }; }
      if (this.tool === 'cut') { if (c) { this.slice(c, this.snap(p.t, Math.round, e)); } return {}; }
      if (e.ctrlKey || e.metaKey || (this.tool === 'sel' && !c)) { if (c) { this.sel.has(c) ? this.sel.delete(c) : this.sel.add(c); return {}; } if (!e.shiftKey) this.sel.clear(); return this.box(p); }
      if (c) {
        if (!this.sel.has(c)) { this.sel.clear(); if (this.tool === 'sel') this.sel.add(c); } const inf = this.info(c); if (inf.q) T.setPat(inf.q.id); T.ui.brush = { type: c.type, ref: c.ref }; T.emit('brush'); let set = this.sel.has(c) ? [...this.sel] : [c];
        if (this.edge(p, c)) { const l0 = set.map(m => m.len), t0 = p.t; return { move: (q, ev) => { const s = ev.altKey ? 6 : Math.min(this.sn, 96), d = Math.round((q.t - t0) / s) * s; set.forEach((m, i) => m.len = Math.max(s, l0[i] + d)); }, up: () => T.commit('clips'), cancel: () => set.forEach((m, i) => m.len = l0[i]) }; }
        if (e.shiftKey) { set = set.map(m => Object.assign({}, m, { id: T.uid() })); P.clips.push(...set); if (this.sel.size) this.sel = new Set(set); }
        const s0 = set.map(m => m.start), r0 = set.map(m => m.track), mn = Math.min(...s0), r1 = p.r; let moved = false;
        return { move: (q, ev) => { const s = ev.altKey ? 6 : this.sn, d = Math.max(-mn, Math.round((q.t - p.t) / s) * s), dr = clamp(q.r - r1, -Math.min(...r0), T.NTRACKS - 1 - Math.max(...r0)); if (d || dr) moved = true; set.forEach((m, i) => { m.start = s0[i] + d; m.track = r0[i] + dr; }); }, up: () => { if (moved || e.shiftKey) T.commit('clips'); }, cancel: () => set.forEach((m, i) => { m.start = s0[i]; m.track = r0[i]; }) };
      }
      if (this.tool !== 'draw') return; this.sel.clear(); const b = T.brush(); if (!b) return; const len = b.len(), t = Math.max(0, this.snap(p.t, Math.floor, e)), made = [], put = x => { const m = { id: T.uid(), type: b.type, ref: b.ref, track: p.r, start: x, len, off: 0 }; P.clips.push(m); made.push(m); }; put(t);
      const track = P.tracks[p.r]; if (!track.name && !P.clips.some(m => m.track === p.r && m !== made[0])) track.auto = b.name;
      return { move: q => { const n = Math.max(0, Math.floor((q.t - t) / len)); while (made.length < n + 1) put(t + made.length * len); while (made.length > n + 1) rm(made.pop()); if (made.length === 1 && q.r !== made[0].track && q.r >= 0 && q.r < T.NTRACKS) made[0].track = q.r; }, up: () => T.commit('clips'), cancel: () => made.forEach(rm) };
    }
    slice(c, at) { if (at <= c.start || at >= c.start + c.len) return; T.p.clips.push(Object.assign({}, c, { id: T.uid(), start: at, len: c.start + c.len - at, off: (c.off || 0) + at - c.start })); c.len = at - c.start; T.commit('clips'); }
    dbl(p) { const z = this.zone(p); if (z === 'ruler') { T.p.loop = null; T.commit('loop'); return; } if (z === 'head' && p.x >= 26) return this.rename(p.r); const c = z === 'grid' && this.hit(p); if (c) this.open(c); }
    open(c) { const i = this.info(c); if (i.q) { T.setPat(i.q.id); T.show(T.ui.view === 'roll' ? 'roll' : 'rack'); } else if (i.ch) { T.setCh(i.ch.id); T.show('snd'); } else { T.ui.auto = i.au.id; T.show('auto'); } }
    rename(r) { T.ask('Nom de la piste', T.p.tracks[r].name || T.p.tracks[r].auto || 'Piste ' + (r + 1), v => { T.p.tracks[r].name = v; T.commit('tracks'); }); }
    headMenu(r, e) { const P = T.p, tr = P.tracks[r]; T.menu({ x: e.clientX, y: e.clientY }, [{ t: 'Renommer', do: () => this.rename(r) }, { t: tr.mute ? 'Réactiver' : 'Couper le son', do: () => { tr.mute = !tr.mute; T.commit('tracks'); } }, { t: 'N’écouter que cette piste', do: () => { const solo = P.tracks.every((x, i) => i === r ? !x.mute : x.mute); P.tracks.forEach((x, i) => x.mute = !solo && i !== r); T.commit('tracks'); } }, '-', { t: 'Vider la piste', dang: 1, do: () => { P.clips = P.clips.filter(c => c.track !== r); T.commit('clips'); } }]); }
    clipMenu(c, p, e) {
      const i = this.info(c), P = T.p; T.menu({ x: e.clientX, y: e.clientY }, [{ head: i.name }, { t: 'Ouvrir', do: () => this.open(c) }, i.q && { t: 'Rendre ce clip unique', do: () => { const q = T.clone(i.q); q.id = T.uid(); q.name = T.uniq(i.q.name); P.patterns.push(q); c.ref = q.id; T.commit('clips'); T.setPat(q.id); } }, { t: 'Couper ici', icon: 'cut', do: () => this.slice(c, this.snap(p.t)) }, { t: 'Dupliquer à la suite', do: () => { P.clips.push(Object.assign({}, c, { id: T.uid(), start: c.start + c.len })); T.commit('clips'); } }, { dyes: col => { (i.q || i.ch || i.au).color = col; T.commit('color'); } }, '-', { t: 'Enlever', dang: 1, do: () => { P.clips.splice(P.clips.indexOf(c), 1); T.commit('clips'); } }]);
    }
    pick(b) { this.sel = new Set(T.p.clips.filter(c => { const x = this.X(c.start), y = this.Y(c.track); return x < b.x1 && x + c.len * this.zx > b.x0 && y < b.y1 && y + this.zy > b.y0; })); }
    draw(g, P) {
      const { w, h, left, top, zy } = this, pr = T.p; g.fillStyle = P.indigo; g.fillRect(0, 0, w, h);
      for (let r = 0; r < T.NTRACKS; r++) { const y = this.Y(r); if (y > h || y + zy < top) continue; g.fillStyle = r % 2 ? P.indigo : P.indigo2; g.fillRect(left, y, w, zy); }
      this.lines(g, P.iline, P.iline, P.iline2, top, h, 1e9);
      g.save(); g.beginPath(); g.rect(left, top, w - left, h - top); g.clip(); g.textBaseline = 'middle';
      for (const c of pr.clips) {
        const x = this.X(c.start), ww = Math.max(3, c.len * this.zx - 1), y = this.Y(c.track) + 1, hh = zy - 3; if (x > w || x + ww < left || y > h || y + hh < top) continue; const i = this.info(c), s = this.sel.has(c), ink = T.ink(i.color), th = hh > 30 ? 16 : 0;
        g.save(); T.rr(g, x, y, ww, hh, 4); g.globalAlpha = pr.tracks[c.track].mute ? .3 : 1; g.fillStyle = i.color; g.fill(); g.clip(); g.fillStyle = ink === '#ffffff' ? 'rgba(255,255,255,.85)' : 'rgba(21,19,43,.74)'; const y0 = y + th + 2, h0 = hh - th - 5;
        if (i.q) { // les notes, en miniature
          let lo = 127, hi = 0, dr = []; for (const id in i.q.notes) { const ch = T.ch(id); if (!ch || !i.q.notes[id].length) continue; if (ch.type === 'drum' && ch.p.kind !== 1 && ch.p.kind !== 13) dr.push(id); else for (const n of i.q.notes[id]) { lo = Math.min(lo, n.k); hi = Math.max(hi, n.k); } }
          const L = i.q.len, off = c.off || 0, dh = lo <= hi && dr.length ? h0 * .35 : h0, mh = dr.length && lo <= hi ? h0 * .62 : h0; for (let k = Math.floor(off / L); k * L - off < c.len; k++) { const bx = x + (k * L - off) * this.zx; if (bx > w) break; if (k * L - off > 0) { g.globalAlpha *= .5; g.fillRect(bx, y + 2, 1, hh); g.globalAlpha = pr.tracks[c.track].mute ? .3 : 1; } if (bx + L * this.zx < left) continue; for (const id in i.q.notes) { const di = dr.indexOf(id), ch = di < 0 && T.ch(id); if (di < 0 && !ch) continue; for (const n of i.q.notes[id]) { if (n.t >= L) continue; if (di >= 0) g.fillRect(bx + n.t * this.zx, y0 + h0 - dh + di * dh / dr.length, Math.max(1.5, 12 * this.zx), Math.max(1.5, dh / dr.length - 1.5)); else g.fillRect(bx + n.t * this.zx, y0 + (hi === lo ? .5 : (hi - n.k) / (hi - lo + 1)) * mh, Math.max(1.5, n.d * this.zx - .7), Math.max(2, Math.min(5, mh / (hi - lo + 1)))); } } }
        } else if (i.ch) { const sm = T.samples.get(i.ch.sample); if (sm && sm.buf) { const pk = T.peaks(sm.id, sm.buf), dur = sm.buf.duration * i.ch.p.str / T.tickSec(pr.bpm), a = Math.max(0, left - x), b = Math.min(ww, w - x); for (let q = a; q < b; q += 2) { const f = ((c.off || 0) + q / this.zx) / dur; if (f >= 1) break; const v = pk[Math.floor(f * pk.length)] * h0; g.fillRect(x + q, y0 + h0 / 2 - v / 2, 1.4, Math.max(1, v)); } } else { g.font = FONT(600, 13); g.fillText('Son absent', x + 6, y0 + h0 / 2); } }
        else { g.beginPath(); g.moveTo(x, y0 + h0); for (let q = 0; q <= ww; q += 3) g.lineTo(x + q, y0 + h0 - T.autoVal(i.au, q / this.zx + (c.off || 0)) * h0); g.lineTo(x + ww, y0 + h0); g.globalAlpha *= .5; g.fill(); g.globalAlpha = 1; }
        if (th && ww > 24) { g.fillStyle = ink; g.font = FONT(700, 13); const nx = Math.max(x, left) + 5; g.fillText(T.short(g, i.name, x + ww - nx - 4), nx, y + th / 2 + 2); }
        g.restore(); if (s) { T.rr(g, x + 1, y + 1, ww - 2, hh - 2, 4); g.strokeStyle = P.iink; g.lineWidth = 2.5; g.stroke(); }
      }
      this.drawBox(g, P.iink); g.restore();
      for (let r = 0; r < T.NTRACKS; r++) { const y = this.Y(r); if (y > h || y + zy < top) continue; const tr = pr.tracks[r], f = pr.clips.find(c => c.track === r), col = f ? this.info(f).color : P.iline2; g.fillStyle = P.indigo; g.fillRect(0, y, left, zy); g.fillStyle = P.iline; g.fillRect(0, y + zy - 1, left, 1); g.beginPath(); g.arc(15, y + zy / 2, 6, 0, 7); if (tr.mute) { g.strokeStyle = P.iline2; g.lineWidth = 2; g.stroke(); } else { g.fillStyle = col; g.fill(); } g.fillStyle = tr.mute || !f ? P.imut : P.iink; g.font = FONT(600, 13, '76%'); g.fillText(T.short(g, tr.name || tr.auto || 'Piste ' + (r + 1), left - 36), 28, y + zy / 2); }
      this.ruler(g, P, P.indigo, P.iink, P.iline2, 1e9); const l = pr.loop; if (l) { const a = Math.max(left, this.X(l.a)), b = this.X(l.b); if (b > left) { g.fillStyle = P.yel; g.fillRect(a, top - 5, b - a, 4); g.globalAlpha = .07; g.fillRect(a, top, b - a, h); g.globalAlpha = 1; } } g.fillStyle = P.indigo; g.fillRect(0, 0, left, top); g.fillStyle = P.iline2; g.fillRect(left - 1, 0, 1, h);
    }
    keydown(e) {
      const m = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), P = T.p, S = [...this.sel];
      if (m && k === 'a') { this.sel = new Set(P.clips); this.paint(); return true; } if (!S.length && !(m && k === 'v')) return false;
      if (m && (k === 'c' || k === 'x')) { T.clipb = { kind: 'clips', d: T.clone(S) }; if (k === 'x') { P.clips = P.clips.filter(c => !this.sel.has(c)); this.sel.clear(); T.commit('clips'); } T.toast(S.length + ' clip(s) copié(s)'); return true; }
      if (m && k === 'v') { if (!T.clipb || T.clipb.kind !== 'clips') return false; const t0 = Math.min(...T.clipb.d.map(c => c.start)), at = this.snap(T.transport.pos, Math.floor), ok = { pat: P.patterns, audio: P.channels, auto: P.autos }, cp = T.clone(T.clipb.d).filter(c => ok[c.type].some(x => x.id === c.ref)).map(c => Object.assign(c, { id: T.uid(), start: c.start - t0 + at })); P.clips.push(...cp); this.sel = new Set(cp); T.commit('clips'); return true; }
      if (m && (k === 'd' || k === 'b')) { const a = Math.min(...S.map(c => c.start)), b = Math.max(...S.map(c => c.start + c.len)), L = Math.ceil((b - a) / this.sn) * this.sn, cp = S.map(c => Object.assign({}, c, { id: T.uid(), start: c.start + L })); P.clips.push(...cp); this.sel = new Set(cp); T.commit('clips'); return true; }
      if (k === 'delete' || k === 'backspace') { P.clips = P.clips.filter(c => !this.sel.has(c)); this.sel.clear(); T.commit('clips'); return true; } if (k === 'escape') { this.sel.clear(); this.paint(); return true; }
      if (k.startsWith('arrow')) { const dx = k === 'arrowleft' ? -this.sn : k === 'arrowright' ? this.sn : 0, dy = k === 'arrowup' ? -1 : k === 'arrowdown' ? 1 : 0; if (S.every(c => c.start + dx >= 0 && c.track + dy >= 0 && c.track + dy < T.NTRACKS)) { S.forEach(c => { c.start += dx; c.track += dy; }); T.commit('clips'); } return true; } return false;
    }
  };

  /* ---------- courbe d'automation ---------- */
  T.Curve = class extends T.Grid {
    constructor() { super({ id: 'auto', left: 74, top: 22, zx: .5, zy: 1, label: 'Courbe d’automation. Cliquez pour ajouter un point, double-clic pour l’enlever.' }); this.minZ = .05; T.on('project', () => this.fit()); }
    get au() { return T.p.autos.find(a => a.id === T.ui.auto) || T.p.autos[0]; }
    size() { return [(this.au ? this.au.len : TK) * this.zx + 40, 0]; } shown() { if (this.au) { this.zx = clamp((this.w - this.left - 30) / this.au.len, .05, 3); this.fit(); } }
    V(v) { return this.top + 12 + (1 - v) * (this.h - this.top - 26); } val(y) { return clamp(1 - (y - this.top - 12) / (this.h - this.top - 26), 0, 1); }
    hit(p) { const a = this.au; return a && a.points.find(q => Math.hypot(this.X(q.t) - p.x, this.V(q.v) - p.y) < 12); }
    hover(p) { this.cv.style.cursor = this.hit(p) ? 'move' : 'copy'; }
    down(p, e) {
      const a = this.au; if (!a || p.x < this.left - 8) return; let q = this.hit(p); if (e.button === 2) { if (q && a.points.length > 1) { a.points.splice(a.points.indexOf(q), 1); T.commit('auto'); } return; } let isNew = false; if (!q) { q = { t: clamp(Math.round(p.t / 24) * 24, 0, a.len), v: this.val(p.y) }; a.points.push(q); a.points.sort((x, y) => x.t - y.t); isNew = true; this.born = Date.now(); } this.cur = q;
      const go = (r, ev) => { const i = a.points.indexOf(q), s = ev.altKey ? 1 : 24; q.t = clamp(Math.round(r.t / s) * s, i ? a.points[i - 1].t : 0, i < a.points.length - 1 ? a.points[i + 1].t : a.len); q.v = this.val(r.y); const tg = T.target(a.target); if (tg) T.tip(T.fmtPos(q.t) + ' · ' + this.fmt(tg, q.v)); }; if (isNew) go(p, e); return { move: go, up: () => { this.cur = null; T.commit('auto'); } };
    }
    dbl(p) { const a = this.au, q = this.hit(p); if (q && a.points.length > 1 && Date.now() - (this.born || 0) > 300) { a.points.splice(a.points.indexOf(q), 1); T.commit('auto'); } }
    fmt(tg, v) { const x = T.fromNorm(tg.def, v); return tg.def.vol ? T.volLabel(x) : tg.def.pan ? (Math.abs(x) < .01 ? 'Centre' : Math.round(Math.abs(x) * 100) + (x < 0 ? ' G' : ' D')) : T.fmtVal(tg.def, x); }
    draw(g, P) {
      const a = this.au, { w, h, left, top } = this; g.fillStyle = P.card; g.fillRect(0, 0, w, h); if (!a) return; const tg = T.target(a.target), col = P.red; this.lines(g, P.line, P.line, P.line2, top, h, a.len); g.textBaseline = 'middle'; g.font = FONT(600, 13, '76%');
      for (const v of [0, .25, .5, .75, 1]) { const y = Math.round(this.V(v)); g.fillStyle = P.line; g.fillRect(left, y, w, 1); if (tg) { g.fillStyle = P.mut; g.textAlign = 'right'; g.fillText(this.fmt(tg, v), left - 8, y); g.textAlign = 'left'; } }
      const xe = this.X(a.len); if (xe < w) { g.fillStyle = P.cot2; g.fillRect(xe, top, w, h); } g.save(); g.beginPath(); g.rect(left - 8, top, w, h); g.clip(); const pt = a.points; g.beginPath(); g.moveTo(this.X(0), this.V(pt[0].v)); for (const q of pt) g.lineTo(this.X(q.t), this.V(q.v)); g.lineTo(xe, this.V(pt[pt.length - 1].v)); g.strokeStyle = col; g.lineWidth = 2.5; g.stroke(); g.lineTo(xe, this.V(0)); g.lineTo(this.X(0), this.V(0)); g.globalAlpha = .16; g.fillStyle = col; g.fill(); g.globalAlpha = 1; for (const q of pt) { g.beginPath(); g.arc(this.X(q.t), this.V(q.v), q === this.cur ? 8 : 6, 0, 7); g.fillStyle = P.card; g.fill(); g.strokeStyle = P.ink; g.lineWidth = 2.5; g.stroke(); } g.restore(); this.ruler(g, P, P.cot2, P.ink, P.line2, a.len); g.fillStyle = P.cot2; g.fillRect(0, 0, left, top);
    }
    shape(n) { const a = this.au; if (!a) return; const L = a.len, S = { up: [[0, 0], [1, 1]], down: [[0, 1], [1, 0]], tri: [[0, 0], [.5, 1], [1, 0]], flat: [[0, .8], [1, .8]] }[n]; if (S) a.points = S.map(([t, v]) => ({ t: t * L, v })); else { a.points = []; for (let t = 0; t < L; t += 96) { if (n === 'pump') a.points.push({ t, v: .05 }, { t: t + 60, v: 1 }, { t: t + 95, v: 1 }); else { const s = n === 'gate' ? 48 : 96; for (let q = 0; q < 96; q += s) a.points.push({ t: t + q, v: 1 }, { t: t + q + s / 2, v: 1 }, { t: t + q + s / 2, v: 0 }, { t: t + q + s - 1, v: 0 }); } } } T.commit('auto'); }
    keydown() { return false; }
  };
  void icon;
}
