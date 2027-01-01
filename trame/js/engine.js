/* Trame — moteur audio.
   Engine : graphe sonore d'un projet dans un contexte (en direct ou hors ligne : même code, même son).
   Transport : lecture en direct, boucle, position. render() : export. */
'use strict';
{
  const D = T.dsp;
  /* Curseur de volume → gain : 0,8 = 0 dB, 1 = +4,8 dB. */
  T.v2g = v => v <= 0 ? 0 : Math.pow(v / .8, 2.5);
  T.volLabel = v => { const d = T.db(T.v2g(v)); return d === -Infinity ? '−∞ dB' : (d > 0.05 ? '+' : '') + d.toFixed(1).replace('.', ',').replace('-', '−') + ' dB'; };
  const TRIM = .5; // 6 dB de marge par piste, pour empiler sans saturer la sortie
  const DIV = [12, 24, 32, 48, 72, 96, 144, 192]; // temps d'écho en ticks
  const cache = new Map();
  const cached = (key, make) => { let v = cache.get(key); if (!v) { if (cache.size > 900) cache.clear(); cache.set(key, v = make()); } return v; };
  const mkbuf = (ctx, chans, sr) => { const b = ctx.createBuffer(chans.length, Math.max(1, chans[0].length), sr); chans.forEach((c, i) => b.copyToChannel(c, i)); return b; };
  const smooth = (param, v, t, tau = .012) => param.setTargetAtTime(v, t, tau);

  /* ---------- effets : chacun rend {in, out, set(clé, valeur, instant)} ---------- */
  const G = (ctx, v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const BQ = (ctx, type, f, q = .7, gain = 0) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = gain; return b; };
  const wetDry = ctx => { const i = G(ctx), o = G(ctx), dry = G(ctx), wet = G(ctx, 0); i.connect(dry).connect(o); wet.connect(o); return { in: i, out: o, dry, wet, mx: (v, t) => { smooth(dry.gain, Math.cos(v * Math.PI / 2) ** .7, t); smooth(wet.gain, Math.sin(v * Math.PI / 2), t); } }; };
  const FXB = {
    eq(e, p) {
      const c = e.ctx, hp = BQ(c, 'highpass', p.hp), l = BQ(c, 'lowshelf', p.lf), m = BQ(c, 'peaking', p.mf, p.mq), h = BQ(c, 'highshelf', p.hf); hp.connect(l).connect(m).connect(h);
      const map = { hp: hp.frequency, lg: l.gain, lf: l.frequency, mg: m.gain, mf: m.frequency, mq: m.Q, hg: h.gain, hf: h.frequency };
      return { in: hp, out: h, set: (k, v, t) => smooth(map[k], v, t) };
    },
    filter(e, p) { const f = BQ(e.ctx, 'lowpass', p.f, p.q); return { in: f, out: f, set: (k, v, t) => { if (k === 't') f.type = ['lowpass', 'highpass', 'bandpass'][Math.round(v)]; else smooth(k === 'f' ? f.frequency : f.Q, v, t); } }; },
    comp(e) {
      const c = e.ctx.createDynamicsCompressor(), g = G(e.ctx), s = {}; c.knee.value = 6; c.connect(g);
      return { in: c, out: g, set: (k, v, t) => { s[k] = v; if (k === 'th') smooth(c.threshold, v, t); if (k === 'ra') smooth(c.ratio, v, t); if (k === 'at') smooth(c.attack, v, t); if (k === 're') smooth(c.release, v, t); if (s.ra) smooth(g.gain, Math.pow(10, ((s.g || 0) + .6 * (s.th || 0) * (1 - 1 / s.ra)) / 20), t); } };
    },
    pump(e) { const g = G(e.ctx), s = {}; return { in: g, out: g, pump: s, set: (k, v) => { s[k] = v; }, trigger: t => { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(1 - s.dep, t, .004); g.gain.setTargetAtTime(1, t + .028, s.re / 2.5); } }; },
    rev(e, p) {
      const c = e.ctx, w = wetDry(c), d = c.createDelay(.2), hp = BQ(c, 'highpass', p.lo), v = c.createConvolver(), s = {}; v.normalize = false; let key = '', timer;
      w.in.connect(d).connect(hp).connect(v).connect(w.wet);
      const load = () => { v.buffer = cached(key, () => mkbuf(c, D.impulse(c.sampleRate, s.sz, s.dp), c.sampleRate)); };
      return { in: w.in, out: w.out, set: (k, x, t) => { s[k] = x; if (k === 'mx') w.mx(x, t); else if (k === 'pd') smooth(d.delayTime, x, t); else if (k === 'lo') smooth(hp.frequency, x, t); else if (s.sz != null && s.dp != null) { const nk = 'ir|' + c.sampleRate + '|' + s.sz.toFixed(2) + '|' + s.dp.toFixed(2); if (nk !== key) { const first = !key; key = nk; if (first || e.offline) load(); else { clearTimeout(timer); timer = setTimeout(load, 140); } } } } };
    },
    del(e) {
      const c = e.ctx, w = wetDry(c), l = c.createDelay(4), r = c.createDelay(4), fl = G(c, 0), fr = G(c, 0), lp = BQ(c, 'lowpass', 5000), lp2 = BQ(c, 'lowpass', 5000), mg = c.createChannelMerger(2), mono = G(c), s = {};
      mono.channelCount = 1; mono.channelCountMode = 'explicit';
      w.in.connect(mono).connect(l); l.connect(lp); r.connect(lp2); lp.connect(mg, 0, 0); lp2.connect(mg, 0, 1); lp.connect(fl).connect(r); lp2.connect(fr).connect(l); mg.connect(w.wet);
      const self1 = G(c, 0), self2 = G(c, 0), inR = G(c, 0); lp.connect(self1).connect(l); lp2.connect(self2).connect(r); mono.connect(inR).connect(r);
      return { in: w.in, out: w.out, set: (k, v, t) => {
        s[k] = v; if (k === 'mx') w.mx(v, t); if (k === 'to') { smooth(lp.frequency, v, t); smooth(lp2.frequency, v, t); }
        if (k === 't' || k === 'bpm') { const x = Math.min(3.9, DIV[Math.round(s.t || 0)] * T.tickSec(e.p.bpm)); smooth(l.delayTime, x, t, .03); smooth(r.delayTime, x, t, .03); }
        if (s.fb != null && s.pp != null) { const pp = Math.round(s.pp); smooth(fl.gain, pp ? Math.sqrt(s.fb) || 0 : 0, t); smooth(fr.gain, pp ? Math.sqrt(s.fb) || 0 : 0, t); smooth(self1.gain, pp ? 0 : s.fb, t); smooth(self2.gain, pp ? 0 : s.fb, t); smooth(inR.gain, pp ? 0 : 1, t); }
      } };
    },
    dist(e) { const c = e.ctx, w = wetDry(c), sh = c.createWaveShaper(), lp = BQ(c, 'lowpass', 12000, .5), g = G(c), s = {}; sh.oversample = '2x'; let key; w.in.connect(sh).connect(lp).connect(g).connect(w.wet); return { in: w.in, out: w.out, set: (k, v, t) => { s[k] = v; if (k === 'mx') w.mx(v, t); else if (k === 'to') smooth(lp.frequency, v, t); else if (s.m != null && s.dr != null) { const nk = Math.round(s.m) + '|' + s.dr.toFixed(2); if (nk !== key) { key = nk; sh.curve = cached('ds|' + nk, () => D.curve(Math.round(s.m), s.dr)); smooth(g.gain, 1 / (1 + s.dr * 1.6), t); } } } }; },
    crush(e) { const c = e.ctx, w = wetDry(c), sh = c.createWaveShaper(), lp = BQ(c, 'lowpass', 8000, .5); let key; w.in.connect(sh).connect(lp).connect(w.wet); return { in: w.in, out: w.out, set: (k, v, t) => { if (k === 'mx') w.mx(v, t); else if (k === 'to') smooth(lp.frequency, v, t); else if (key !== v) { key = v; sh.curve = D.crushCurve(v); } } }; },
    cho(e) {
      const c = e.ctx, w = wetDry(c), mg = c.createChannelMerger(2), lfo = c.createOscillator(), gs = [], sp = c.createChannelSplitter(2), st = G(c); st.channelCount = 2; st.channelCountMode = 'explicit'; lfo.start(); w.in.connect(st).connect(sp);
      for (const s of [0, 1]) { const d = c.createDelay(.1), g = G(c, .002); d.delayTime.value = .014 + s * .005; lfo.connect(g); const inv = G(c, s ? -1 : 1); g.connect(inv).connect(d.delayTime); sp.connect(d, s); d.connect(mg, 0, s); gs.push(g); }
      mg.connect(w.wet); return { in: w.in, out: w.out, src: [lfo], set: (k, v, t) => { if (k === 'mx') w.mx(v * .7, t); if (k === 'ra') smooth(lfo.frequency, v, t); if (k === 'de') for (const g of gs) smooth(g.gain, .0004 + v * .006, t); } };
    },
    pha(e) {
      const c = e.ctx, w = wetDry(c), lfo = c.createOscillator(), dg = G(c, 800), fb = G(c, 0), ap = [350, 700, 1200, 2100].map(f => BQ(c, 'allpass', f, .6)); lfo.start(); lfo.connect(dg);
      let n = w.in; for (const a of ap) { dg.connect(a.detune); n.connect(a); n = a; } const d = c.createDelay(.01); d.delayTime.value = .003; n.connect(w.wet); n.connect(fb).connect(d).connect(ap[0]);
      return { in: w.in, out: w.out, src: [lfo], set: (k, v, t) => { if (k === 'mx') { smooth(w.dry.gain, 1 - v * .5, t); smooth(w.wet.gain, v * .75, t); } if (k === 'ra') smooth(lfo.frequency, v, t); if (k === 'de') smooth(dg.gain, v * 2200, t); if (k === 'fb') smooth(fb.gain, v * .8, t); } };
    },
    wide(e) {
      const c = e.ctx, i = G(c), sp = c.createChannelSplitter(2), mg = c.createChannelMerger(2), a = [G(c), G(c), G(c, 0), G(c, 0)]; i.channelCount = 2; i.channelCountMode = 'explicit'; i.connect(sp);
      sp.connect(a[0], 0); a[0].connect(mg, 0, 0); sp.connect(a[1], 1); a[1].connect(mg, 0, 1); sp.connect(a[2], 1); a[2].connect(mg, 0, 0); sp.connect(a[3], 0); a[3].connect(mg, 0, 1);
      return { in: i, out: mg, set: (k, v, t) => { smooth(a[0].gain, (1 + v) / 2, t); smooth(a[1].gain, (1 + v) / 2, t); smooth(a[2].gain, (1 - v) / 2, t); smooth(a[3].gain, (1 - v) / 2, t); } };
    },
    lim(e) {
      const c = e.ctx, g = G(c), l = c.createDynamicsCompressor(), o = G(c); l.knee.value = 0; l.ratio.value = 20; l.attack.value = .002; l.release.value = .09; g.connect(l).connect(o);
      return { in: g, out: o, set: (k, v, t) => { if (k === 'g') smooth(g.gain, Math.pow(10, v / 20), t); else { smooth(l.threshold, v - 2, t); smooth(o.gain, Math.pow(10, .6 * (v - 2) * .95 / 20), t); } } };
    }
  };
  /* Paramètres d'effet pilotables en continu par une courbe d'automation. */
  const FX_AUTO = { eq: ['hp', 'lg', 'lf', 'mg', 'mf', 'hg', 'hf'], filter: ['f', 'q'], comp: ['th', 'g'], rev: ['mx'], del: ['mx', 'fb', 'to'], dist: ['mx', 'to'], cho: ['mx', 'ra', 'de'], pha: ['mx', 'ra', 'de', 'fb'], crush: ['mx', 'to'], wide: ['w'], lim: ['g'] };
  const VOLP = { k: 'vol', label: 'Volume', min: 0, max: 1, def: .8, vol: 1 }, PANP = { k: 'pan', label: 'Panoramique', min: -1, max: 1, def: 0, pan: 1 }, SENDP = { k: 'amt', label: 'Envoi', min: 0, max: 1, def: .4, u: '%' };
  T.VOLP = VOLP; T.PANP = PANP; T.SENDP = SENDP;
  /* Cible d'automation : "ch:ID:vol", "ins:3:pan", "fx:3:FXID:mx" → définition, lecture, libellé. */
  T.target = key => {
    const a = key.split(':'), P = T.p;
    if (a[0] === 'ch') { const c = T.ch(a[1]); if (!c) return null; const strip = a[2] === 'vol' ? VOLP : a[2] === 'pan' ? PANP : null, def = strip || T.GEN[c.type].params.find(x => x.k === a[2]); return def && { key, def, who: c.name, color: c.color, get: () => strip ? c[a[2]] : c.p[a[2]] }; }
    const i = +a[1], s = P.ins[i]; if (!s) return null;
    if (a[0] === 'ins') return { key, def: { vol: VOLP, pan: PANP, send: SENDP }[a[2]], who: T.insName(i), color: T.insColor(i), get: () => a[2] === 'send' ? s.send.amt : s[a[2]] };
    const f = s.fx.find(x => x.id === a[2]); if (!f) return null; const def = T.FX[f.type].params.find(x => x.k === a[3]);
    return def && { key, def, who: T.insName(i) + ' · ' + T.FX[f.type].name, color: T.insColor(i), get: () => f.p[a[3]] };
  };
  T.canAuto = key => { const a = key.split(':'); if (a[0] === 'ins') return true; if (a[0] === 'ch') { if (a[2] === 'vol' || a[2] === 'pan') return true; const t = T.target(key); return !!(t && t.def.auto); } const s = T.p.ins[+a[1]], f = s && s.fx.find(x => x.id === a[2]); return !!f && (FX_AUTO[f.type] || []).includes(a[3]); };
  T.autoVal = (au, t) => { const q = au.points; if (!q.length) return .5; if (t <= q[0].t) return q[0].v; for (let i = 1; i < q.length; i++) if (t <= q[i].t) { const a = q[i - 1], b = q[i]; return b.t === a.t ? b.v : a.v + (b.v - a.v) * (t - a.t) / (b.t - a.t); } return q[q.length - 1].v; };

  /* ---------- moteur ---------- */
  T.Engine = class {
    constructor(ctx, project, offline = false) {
      this.ctx = ctx; this.p = project; this.offline = offline; this.chans = new Map(); this.ins = []; this.held = new Map(); this.only = null;
      for (let i = 0; i <= T.NINS; i++) {
        const s = { input: G(ctx), head: G(ctx), vol: G(ctx, 0), pan: ctx.createStereoPanner(), send: G(ctx, 0), an: null, fx: [], sig: null, route: '' };
        s.head.connect(s.pan).connect(s.vol); s.vol.connect(s.send);
        if (!offline) { s.an = ctx.createAnalyser(); s.an.fftSize = i ? 1024 : 2048; s.an.smoothingTimeConstant = .75; s.vol.connect(s.an); }
        this.ins.push(s);
      }
      /* Sortie : écrêtage doux au-delà de −1 dB, pour ne jamais claquer dans le casque ni dans le fichier. */
      const pre = G(ctx, .25), clip = ctx.createWaveShaper(), n = 8193, c = new Float32Array(n);
      for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 4, a = Math.abs(x); c[i] = a < .85 ? x : Math.sign(x) * (.85 + .135 * Math.tanh((a - .85) / .135)); }
      clip.curve = c; this.ins[0].vol.connect(pre).connect(clip).connect(ctx.destination);
      this.noise = cached('noise|' + ctx.sampleRate, () => { const r = D.rng(5), a = new Float32Array(ctx.sampleRate * 2); for (let i = 0; i < a.length; i++) a[i] = r() * 2 - 1; return mkbuf(ctx, [a], ctx.sampleRate); });
      this.sync();
    }
    /* Aligne le graphe sur le projet ; ne reconstruit que ce qui a changé. */
    sync() {
      const P = this.p, ctx = this.ctx, t = ctx.currentTime, tau = this.offline ? .0001 : .012;
      const sm = (key, param, v) => { if (!(this.held.get(key) > t - .3)) param.setTargetAtTime(v, t, tau); };
      const anySolo = P.ins.some(s => s.solo), chSolo = P.channels.some(c => c.solo), live = new Set();
      if (anySolo) { // le solo laisse passer les pistes en aval et en amont
        const down = i => { live.add(i); const s = P.ins[i]; if (i && !live.has(s.out)) down(s.out); if (i && s.send.to && !live.has(s.send.to)) down(s.send.to); };
        const up = i => { live.add(i); P.ins.forEach((s, j) => { if (j && s.out === i && !live.has(j)) up(j); }); };
        P.ins.forEach((s, i) => { if (s.solo) { if (i) up(i); down(i); } });
      }
      P.ins.forEach((s, i) => {
        const n = this.ins[i], sig = s.fx.filter(f => f.on).map(f => f.id + f.type).join();
        if (sig !== n.sig) {
          n.input.disconnect(); for (const f of n.fx) { try { f.node.out.disconnect(); (f.node.src || []).forEach(o => o.stop()); } catch (e) { /* déjà coupé */ } }
          n.fx = s.fx.filter(f => f.on).map(f => ({ id: f.id, type: f.type, node: FXB[f.type](this, f.p), last: {} }));
          let last = n.input; for (const f of n.fx) { last.connect(f.node.in); last = f.node.out; } last.connect(n.head); n.sig = sig;
        }
        for (const f of n.fx) { const m = s.fx.find(x => x.id === f.id); f.p = m.p; for (const d of T.FX[f.type].params) { const v = m.p[d.k]; if (f.last[d.k] !== v && !(this.held.get('fx:' + i + ':' + f.id + ':' + d.k) > t - .3)) { f.last[d.k] = v; f.node.set(d.k, v, t); } } if (f.type === 'del' && f.last.bpm !== P.bpm) { f.last.bpm = P.bpm; f.node.set('bpm', 0, t); } }
        const on = !s.mute && (!anySolo || live.has(i) || !i);
        sm('ins:' + i + ':vol', n.vol.gain, on ? T.v2g(s.vol) : 0); sm('ins:' + i + ':pan', n.pan.pan, s.pan); n.on = on;
        if (i) { const r = s.out + '>' + s.send.to; if (r !== n.route) { if (n.outTo) n.vol.disconnect(n.outTo); if (n.sendTo) n.send.disconnect(n.sendTo); n.outTo = this.ins[s.out].input; n.vol.connect(n.outTo); n.sendTo = s.send.to ? this.ins[s.send.to].input : null; if (n.sendTo) n.send.connect(n.sendTo); n.route = r; } sm('ins:' + i + ':send', n.send.gain, s.send.to ? T.v2g(s.send.amt * .8) : 0); }
      });
      const ids = new Set(P.channels.map(c => c.id));
      for (const [id, n] of this.chans) if (!ids.has(id) && id !== '~') { n.gain.disconnect(); n.pan.disconnect(); this.chans.delete(id); }
      const autoCut = new Set((P.autos || []).map(a => a.target).filter(k => /^ch:.*:cut$/.test(k)).map(k => k.split(':')[1]));
      for (const c of P.channels) {
        let n = this.chans.get(c.id);
        if (!n) { n = { gain: G(ctx, 0), pan: ctx.createStereoPanner(), cut: ctx.createConstantSource(), voices: [], ins: -1 }; n.cut.offset.value = 0; n.cut.start(); n.gain.connect(n.pan); this.chans.set(c.id, n); }
        n.c = c; n.autoCut = autoCut.has(c.id);
        if (n.ins !== c.ins) { n.pan.disconnect(); n.pan.connect(this.ins[c.ins].input); n.ins = c.ins; }
        n.on = !c.mute && (!chSolo || c.solo) && (this.only == null || c.ins === this.only);
        sm('ch:' + c.id + ':vol', n.gain.gain, n.on ? T.v2g(c.vol) * TRIM : 0); sm('ch:' + c.id + ':pan', n.pan.pan, c.pan);
        if (n.autoCut && !(this.held.get('ch:' + c.id + ':cut') > t - .3)) n.cut.offset.setTargetAtTime(0, t, tau);
      }
      this.pumps = this.ins.flatMap(n => n.fx.filter(f => f.type === 'pump'));
    }
    /* Valeur d'automation (déjà convertie en unités du paramètre). */
    auto(key, v, t) {
      const a = key.split(':'); this.held.set(key, t);
      if (a[0] === 'ch') { const n = this.chans.get(a[1]); if (!n) return; if (a[2] === 'vol') smooth(n.gain.gain, n.on ? T.v2g(v) * TRIM : 0, t); else if (a[2] === 'pan') smooth(n.pan.pan, v, t); else smooth(n.cut.offset, 1200 * Math.log2(v / n.c.p.cut), t); return; }
      const s = this.ins[+a[1]]; if (a[0] === 'ins') { if (a[2] === 'vol') smooth(s.vol.gain, s.on ? T.v2g(v) : 0, t); else if (a[2] === 'send') smooth(s.send.gain, s.sendTo ? T.v2g(v * .8) : 0, t); else smooth(s.pan.pan, v, t); return; }
      const f = s.fx.find(x => x.id === a[2]); if (f) { f.node.set(a[3], v, t); f.last[a[3]] = null; }
    }
    release() { this.held.clear(); this.sync(); }

    /* ---------- sources mises en mémoire ---------- */
    drumBuf(c) { const p = c.p, sr = this.ctx.sampleRate; return cached('dr|' + sr + '|' + [p.kind, p.tu, p.dc, p.to, p.sn, p.dr].map(x => +(+x).toFixed(3)).join(), () => mkbuf(this.ctx, [D.drum(sr, p)], sr)); }
    pluckBuf(c, k) { const p = c.p, sr = this.ctx.sampleRate; return cached('pl|' + sr + '|' + k + '|' + [p.dc, p.br, p.po, p.bo].map(x => (+x).toFixed(3)).join(), () => mkbuf(this.ctx, [D.pluck(sr, T.mtof(k), p)], sr)); }
    sampleBuf(c) {
      const s = T.samples.get(c.sample); if (!s || !s.buf) return null; const p = c.p, str = +(+p.str).toFixed(3), rev = Math.round(p.rev); if (str === 1 && !rev) return s.buf;
      return cached('sm|' + s.id + '|' + str + '|' + rev, () => { let ch = []; for (let i = 0; i < s.buf.numberOfChannels; i++) ch.push(s.buf.getChannelData(i).slice()); if (str !== 1) ch = D.stretch(ch, s.buf.sampleRate, str); if (rev) ch.forEach(a => a.reverse()); return mkbuf(this.ctx, ch.map(a => new Float32Array(a)), s.buf.sampleRate); });
    }
    /* Calcule à l'avance les sons nécessaires, pour que la première lecture ne saccade pas. */
    prepare(budget = Infinity) {
      const t0 = performance.now();
      for (const c of this.p.channels) {
        if (c.type === 'reel') { if (!T.zone(c, 60)) T.needBank(c).catch(() => { }); }
        else if (c.type === 'drum') this.drumBuf(c); else if (c.type === 'sampler') this.sampleBuf(c);
        else if (c.type === 'pluck') for (const k of new Set(this.p.patterns.flatMap(q => (q.notes[c.id] || []).map(n => n.k)))) { this.pluckBuf(c, k); if (performance.now() - t0 > budget) return false; }
        if (performance.now() - t0 > budget) return false;
      }
      return true;
    }

    /* ---------- voix ---------- */
    note(id, k, vel, t, dur, tone) { // dur = null : note tenue au clavier
      const n = this.chans.get(id); if (!n || (!n.on && this.offline)) return null;
      const c = n.c, p = c.p, ctx = this.ctx; t = Math.max(t, ctx.currentTime);
      for (const f of this.pumps) if (f.p.src === id) f.node.trigger(t);
      if (!n.on) return null;
      n.voices = n.voices.filter(v => v.end > t - .05);
      if (c.type === 'reel' && !T.zone(c, k)) { T.needBank(c).then(() => { if (!this.offline && dur != null && id !== undefined && !T.transport.playing) this.note(id, k, vel, this.ctx.currentTime + .01, dur); }, () => { }); return null; }
      const amp = .15 + .85 * vel; let v;
      if (c.type === 'synth') v = this.synth(n, p, k, amp, t, dur); else if (c.type === 'fm') v = this.fm(n, p, k, amp, t, dur);
      else v = this.sample(n, c, k, amp, t, dur, tone);
      if (v) { v.k = k; v.t = t; n.voices.push(v); }
      return v;
    }
    env(param, p, peak, t, dur) { // ADSR calculé à la main pour relâcher proprement à tout instant
      const s = Math.max(p.s, .0001), at = x => x < p.a ? peak * x / p.a : peak * (s + (1 - s) * Math.exp(-(x - p.a) * 3 / p.d));
      param.setValueAtTime(0, t);
      const off = (to, r) => { param.cancelScheduledValues(to); param.setValueAtTime(at(Math.max(0, to - t)), to); param.setTargetAtTime(0, to, r / 4); };
      if (dur != null && dur < p.a) { param.linearRampToValueAtTime(at(dur), t + dur); param.setTargetAtTime(0, t + dur, p.r / 4); }
      else { param.linearRampToValueAtTime(peak, t + p.a); param.setTargetAtTime(peak * s, t + p.a, p.d / 3); if (dur != null) { param.setValueAtTime(at(dur), t + dur); param.setTargetAtTime(0, t + dur, p.r / 4); } }
      return off;
    }
    voice(src, out, off, p, t, dur, bend) {
      const v = { end: dur == null ? Infinity : t + dur + p.r * 1.5 + .02, bend, stop: (to, r = p.r) => { if (v.end < to) return; to = Math.max(to, this.ctx.currentTime); off(to, r); v.end = to + r * 1.5 + .02; for (const s of src) s.stop(v.end); } };
      if (dur != null) for (const s of src) s.stop(v.end);
      src[0].onended = () => { out.disconnect(); };
      return v;
    }
    synth(n, p, k, amp, t, dur) {
      const ctx = this.ctx, mix = G(ctx), f = ctx.createBiquadFilter(), g = G(ctx, 0), src = [], pitched = []; let f0 = T.mtof(k), from = f0;
      if (Math.round(p.mono)) { const l = n.voices[n.voices.length - 1]; if (l && l.end > t + .01 && l.t < t) { from = T.mtof(l.k); l.stop(t, .02); } }
      const uni = Math.round(p.uni), nv = uni * 2, lv = .34 / Math.sqrt(uni), pans = uni > 1 ? [-.7, 0, .7].map(x => { const q = ctx.createStereoPanner(); q.pan.value = x; q.connect(mix); return q; }) : null;
      const osc = (type, mul, det, gain, dest) => { if (gain < .002) return; const o = ctx.createOscillator(), a = G(ctx, gain); o.type = ['sine', 'triangle', 'sawtooth', 'square'][type]; o.frequency.setValueAtTime(from * mul, t); if (from !== f0) o.frequency.exponentialRampToValueAtTime(f0 * mul, t + p.gl); o.detune.value = det; o.connect(a).connect(dest || mix); o.start(t); src.push(o); pitched.push([o, mul]); };
      const lvl = [1.35, 1.25, .8, .62];
      for (let i = 0; i < uni; i++) { const sp = uni > 1 ? (i / (uni - 1) * 2 - 1) : 0, d = pans && pans[sp < -.2 ? 0 : sp > .2 ? 2 : 1], w1 = Math.round(p.w1), w2 = Math.round(p.w2); osc(w1, Math.pow(2, Math.round(p.o1)), sp * p.det - (uni === 1 ? p.det * .35 : 0), lv * lvl[w1] * Math.min(1, 2 - 2 * p.mix), d); osc(w2, Math.pow(2, Math.round(p.o2) / 12), -sp * p.det * .8 + (uni === 1 ? p.det * .65 : 0), lv * lvl[w2] * Math.min(1, 2 * p.mix), d); }
      osc(0, .5, 0, p.sub * .5);
      if (p.noi > .002) { const s = ctx.createBufferSource(), a = G(ctx, p.noi * .35); s.buffer = this.noise; s.loop = true; s.connect(a).connect(mix); s.start(t, (k * .137) % 1.5); src.push(s); }
      if (!src.length) return null;
      const peak = Math.pow(2, p.fe) - 0; f.type = ['lowpass', 'highpass', 'bandpass'][Math.round(p.ft)]; f.frequency.value = p.cut; f.Q.value = p.res; n.cut.connect(f.detune);
      if (p.fe) { f.detune.setValueAtTime(0, t); f.detune.linearRampToValueAtTime(p.fe * 1200 * (.4 + .6 * amp), t + p.fa); f.detune.setTargetAtTime(0, t + p.fa, p.fd / 3); }
      void peak; mix.connect(f).connect(g); let out = g;
      const lt = Math.round(p.lt); if (lt && p.la > 0) { const l = ctx.createOscillator(), a = G(ctx); l.frequency.value = p.lr; l.connect(a); if (lt === 1) { a.gain.value = p.la * 120; for (const [o] of pitched) a.connect(o.detune); } else if (lt === 2) { a.gain.value = p.la * 3000; a.connect(f.detune); } else { const tr = G(ctx, 1 - p.la * .5); a.gain.value = p.la * .5; a.connect(tr.gain); g.connect(tr); out = tr; } l.start(t); src.push(l); }
      out.connect(n.gain); const off = this.env(g.gain, p, amp * .8, t, dur);
      const v = this.voice(src, out, off, p, t, dur, (k2, to, d) => { for (const [o, m] of pitched) { o.frequency.setValueAtTime(T.mtof(v.k) * m, to); o.frequency.exponentialRampToValueAtTime(T.mtof(k2) * m, to + d); } });
      const oe = src[0].onended; src[0].onended = () => { oe(); try { n.cut.disconnect(f.detune); } catch (e) { /* piste supprimée */ } };
      return v;
    }
    fm(n, p, k, amp, t, dur) {
      const ctx = this.ctx, f = T.mtof(k), c = ctx.createOscillator(), g = G(ctx, 0), src = [c], mods = []; c.frequency.setValueAtTime(f, t); const dc = BQ(ctx, 'highpass', f * .7, .6); c.connect(dc).connect(g); const soft = Math.min(1, 900 / f + .25);
      const mod = (ratio, ix, d, rest) => { if (ix < .01) return; const m = ctx.createOscillator(), a = G(ctx); const dev = f * ratio * ix * amp * soft; m.frequency.setValueAtTime(f * ratio, t); a.gain.setValueAtTime(dev, t); a.gain.setTargetAtTime(dev * rest, t, d / 3); m.connect(a).connect(c.frequency); m.start(t); src.push(m); mods.push([m, ratio]); };
      mod(p.ra, p.ix, p.md, p.ms); mod(p.ra2, p.ix2, p.md2, 0); let out = g;
      if (p.vib > .01) { const l = ctx.createOscillator(), a = G(ctx, p.vib * .6), q = ctx.createStereoPanner(); l.frequency.value = 5; l.connect(a).connect(q.pan); g.connect(q); out = q; l.start(t); src.push(l); }
      c.start(t); out.connect(n.gain); const off = this.env(g.gain, p, amp * .42, t, dur);
      const v = this.voice(src, out, off, p, t, dur, (k2, to, d) => { for (const [o, m] of [[c, 1], ...mods]) { o.frequency.setValueAtTime(T.mtof(v.k) * m, to); o.frequency.exponentialRampToValueAtTime(T.mtof(k2) * m, to + d); } }); return v;
    }
    sample(n, c, k, amp, t, dur, tone) { // percussions, cordes, échantillons ; tone = {off, dur} pour un clip audio
      const ctx = this.ctx, p = c.p, s = ctx.createBufferSource(), g = G(ctx, 0); let rate = 1, off = 0, len, gate = true, a = .001, r = p.r || .03;
      if (c.type === 'drum') { s.buffer = this.drumBuf(c); rate = D.drumRatio(k); gate = !!Math.round(p.gate); r = .04; if ([1, 13].includes(Math.round(p.kind))) for (const v of n.voices) v.stop(t, .02); }
      else if (c.type === 'pluck') { s.buffer = this.pluckBuf(c, k); }
      else if (c.type === 'reel') { const z = T.zone(c, k); s.buffer = z[1]; rate = Math.pow(2, (k - z[0] + p.tu) / 12); a = p.a; }
      else { s.buffer = this.sampleBuf(c); if (!s.buffer) return null; rate = Math.pow(2, (k - Math.round(p.root) + p.tu) / 12); const L = s.buffer.duration; off = p.st * L; len = Math.max(.005, (p.en - p.st) * L); gate = !!Math.round(p.gate) || !!Math.round(p.lp); a = p.a; if (Math.round(p.lp) && !tone) { s.loop = true; s.loopStart = off; s.loopEnd = off + len; } }
      if (len == null) len = s.buffer.duration;
      if (tone) { off += tone.off * rate; len -= tone.off * rate; if (len <= .002) return null; gate = true; dur = tone.dur; r = .012; a = .002; }
      const cg = c.type === 'drum' || c.type === 'sampler' ? Math.round(p.cg) : 0; if (cg) for (const m of this.chans.values()) if (m.c && Math.round(m.c.p.cg || 0) === cg) for (const v of m.voices) if (v.t < t - .001 || m !== n) v.stop(t, .015);
      s.playbackRate.setValueAtTime(rate, t); let nd = s;
      if ((c.type === 'sampler' || c.type === 'reel') && (p.cut < 19900 || n.autoCut)) { const f = BQ(ctx, 'lowpass', p.cut); n.cut.connect(f.detune); s.connect(f); nd = f; }
      nd.connect(g).connect(n.gain); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp * .9, t + a);
      if (s.loop) s.start(t, off); else s.start(t, off, len);
      const natural = s.loop ? Infinity : t + len / rate, v = { end: natural, stop: (to, rr = r) => { if (v.end < to) return; g.gain.cancelScheduledValues(to); g.gain.setTargetAtTime(0, to, rr / 4); v.end = Math.min(v.end, to + rr * 1.6 + .01); s.stop(v.end); }, bend: (k2, to, d) => { const r2 = rate * Math.pow(2, (k2 - k) / 12), r1 = rate * Math.pow(2, (v.k - k) / 12); s.playbackRate.setValueAtTime(r1, to); s.playbackRate.exponentialRampToValueAtTime(r2, to + d); } };
      if (gate && dur != null && t + dur < natural) { g.gain.setTargetAtTime(0, t + Math.max(dur, a), r / 4); v.end = Math.min(natural, t + dur + r * 1.6 + .01); s.stop(v.end); }
      v.gate = gate; s.onended = () => { g.disconnect(); if (nd !== s) { try { n.cut.disconnect(nd.detune); } catch (e) { /* piste supprimée */ } } };
      return v;
    }
    /* Écoute d'un son de la bibliothèque, sans l'ajouter au projet. */
    audition(c, k, v = .8, d = .5) {
      let n = this.chans.get('~'); const ctx = this.ctx; if (!n) { n = { gain: G(ctx, TRIM), pan: ctx.createStereoPanner(), cut: ctx.createConstantSource(), voices: [] }; n.cut.offset.value = 0; n.cut.start(); n.gain.connect(n.pan).connect(this.ins[0].input); this.chans.set('~', n); }
      for (const x of n.voices) x.stop(ctx.currentTime, .03); n.c = c; n.on = true; return this.note('~', k, v, ctx.currentTime + .005, d);
    }
    slide(id, k, t, d) { const n = this.chans.get(id); if (!n) return; for (const v of n.voices) if (v.end > t && v.t < t && v.bend) { v.bend(k, t, Math.max(.01, d)); v.k = k; } }
    silence() { const t = this.ctx.currentTime; for (const n of this.chans.values()) { for (const v of n.voices) v.stop(t, .03); n.voices = []; } }

    /* ---------- partition → événements ---------- */
    /* Programme tout ce qui tombe dans [a, b[ (ticks) ; at(tick) donne l'instant. first : on démarre au milieu, il faut rattraper les clips audio. */
    schedule(mode, pat, a, b, at, first) {
      const P = this.p, sw = P.swing * 12, sec = T.tickSec(P.bpm);
      const time = x => at(x) + (Math.floor(x / T.STEP) % 2 ? sw * (1 - (x % T.STEP) / T.STEP) * sec : 0);
      const play = (q, base, lo, hi) => { // motif q posé à base, visible entre lo et hi
        for (const c of P.channels) { const ns = q.notes[c.id]; if (!ns) continue; for (const n of ns) { const x = base + n.t; if (x < a || x >= b || x < lo || x >= hi || n.t >= q.len) continue; const d = Math.min(n.d, hi - x) * sec; if (n.s) this.slide(c.id, n.k, time(x), d); else this.note(c.id, n.k, n.v, time(x), d); } }
      };
      if (mode === 'pattern') { play(pat, 0, 0, pat.len); return; }
      for (const cl of P.clips) {
        const end = cl.start + cl.len; if (cl.start >= b || end <= a || P.tracks[cl.track].mute) continue;
        if (cl.type === 'pat') { const q = P.patterns.find(x => x.id === cl.ref); if (!q) continue; const o = cl.start - (cl.off || 0); for (let r = Math.max(0, Math.floor((a - o) / q.len) - 1); o + r * q.len < Math.min(b, end); r++) play(q, o + r * q.len, cl.start, end); }
        else if (cl.type === 'audio') { const s = cl.start; if ((s >= a && s < b) || (first && s < a && end > a)) { const x = Math.max(s, a), c = P.channels.find(c => c.id === cl.ref); if (c) this.note(c.id, Math.round(c.p.root || 60), .97, at(x), null, { off: (x - s + (cl.off || 0)) * sec, dur: (end - x) * sec }); } }
        else { const au = P.autos.find(x => x.id === cl.ref), tg = au && T.target.call(null, au.target); if (tg) for (let x = Math.max(cl.start, first ? a : Math.ceil(a / 6) * 6); x < Math.min(b, end); x += 6) this.auto(au.target, T.fromNorm(tg.def, T.autoVal(au, x - cl.start + (cl.off || 0))), at(x)); }
      }
    }
  };

  /* ---------- lecture en direct ---------- */
  const tr = T.transport = { playing: false, pos: 0, segs: [], next: 0, anchorT: 0, anchorX: 0 };
  T.audio = null;
  T.initAudio = () => {
    if (!T.audio) {
      const ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); T.audio = ctx; T.engine = new T.Engine(ctx, T.p);
      T.on('project', () => { T.engine.p = T.p; T.engine.sync(); idle(); }); let raf = 0; T.on('param', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; T.engine.sync(); }); }); idle();
    }
    if (T.audio.state !== 'running') T.audio.resume();
    return T.engine;
  };
  let idleT; const idle = () => { clearTimeout(idleT); idleT = setTimeout(function go() { if (T.engine && !T.engine.prepare(8)) idleT = setTimeout(go, 20); }, 60); };
  /* L'horloge vit dans un Worker : elle ne ralentit pas quand l'onglet passe en arrière-plan. */
  let clock; const tick = () => pump();
  const startClock = () => { if (clock) return clock.go(); try { const w = new Worker(URL.createObjectURL(new Blob(['let i;onmessage=e=>{clearInterval(i);if(e.data)i=setInterval(()=>postMessage(0),e.data)}'], { type: 'text/javascript' }))); w.onmessage = tick; w.onerror = () => { clock = local; if (tr.playing) clock.go(); }; clock = { go: () => w.postMessage(25), halt: () => w.postMessage(0) }; } catch (e) { clock = local; } clock.go(); };
  let lt; const local = { go: () => { clearInterval(lt); lt = setInterval(tick, 25); }, halt: () => clearInterval(lt) };
  const bounds = () => { if (T.ui.mode === 'pattern') return [0, T.pat().len]; const l = T.p.loop; if (l && l.b > l.a) return [l.a, l.b]; return [0, Math.max(T.BAR, Math.ceil(T.songLen() / T.BAR) * T.BAR)]; };
  T.bounds = bounds;
  const click = (t, strong) => { const c = T.audio, o = c.createOscillator(), g = c.createGain(); o.frequency.value = strong ? 1760 : 1170; g.gain.setValueAtTime(.22, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .06); };
  let bpm0;
  const at = x => tr.anchorT + (x - tr.anchorX) * T.tickSec(bpm0);
  function pump() {
    if (!tr.playing) return; const ctx = T.audio, e = T.engine, horizon = ctx.currentTime + (document.hidden ? .4 : .14);
    if (bpm0 !== T.p.bpm) { const t = at(tr.next); bpm0 = T.p.bpm; tr.anchorT = t; tr.anchorX = tr.next; tr.segs.push({ t, x: tr.next }); }
    let guard = 0;
    while (guard++ < 64) {
      const [lo, hi] = bounds(); if (tr.next >= hi) { const t = at(tr.next); tr.anchorT = t; tr.anchorX = tr.next = lo; tr.segs.push({ t, x: lo }); tr.first = true; T.emit('loop'); }
      let to = tr.next + Math.max(1, Math.ceil((horizon - at(tr.next)) / T.tickSec(bpm0))); if (at(tr.next) >= horizon) break; to = Math.min(to, hi);
      e.schedule(T.ui.mode, T.pat(), tr.next, to, at, tr.first); tr.first = false;
      if (T.ui.metro) for (let x = Math.ceil(tr.next / T.PPQ) * T.PPQ; x < to; x += T.PPQ) click(at(x), x % T.BAR === 0);
      tr.next = to;
    }
    if (tr.segs.length > 40) tr.segs.splice(0, 20);
  }
  tr.now = () => { // position entendue, en ticks
    if (!tr.playing) return tr.pos; const t = T.audio.currentTime - (T.audio.outputLatency || 0); let s = tr.segs[0]; for (const q of tr.segs) if (q.t <= t) s = q; return Math.max(s.x, s.x + (t - s.t) / T.tickSec(bpm0));
  };
  tr.play = (from, countIn) => {
    if (T.missingBanks(T.p).length) { T.initAudio(); T.toast('Chargement des instruments…'); T.loadBanks(T.p).then(() => T.transport.play(from, countIn), () => { }); return; }
    const e = T.initAudio(); if (tr.playing) tr.halt(); const [lo, hi] = bounds(); let x = from != null ? from : tr.pos; if (x < lo || x >= hi) x = lo;
    e.p = T.p; e.prepare(); bpm0 = T.p.bpm; let t = T.audio.currentTime + .06;
    if (countIn) { for (let i = 0; i < 4; i++) click(t + i * 60 / bpm0, !i); t += 240 / bpm0; }
    Object.assign(tr, { playing: true, next: x, anchorT: t, anchorX: x, segs: [{ t, x }], first: true }); startClock(); pump(); T.emit('transport');
  };
  tr.halt = () => { if (!tr.playing) return; tr.playing = false; if (clock) clock.halt(); T.engine.silence(); T.engine.release(); for (const n of T.engine.ins) for (const f of n.fx) if (f.node.pump) { f.node.in.gain.cancelScheduledValues(0); f.node.in.gain.setTargetAtTime(1, T.audio.currentTime, .02); } };
  tr.pause = () => { const x = tr.now(); tr.halt(); tr.pos = x; T.emit('transport'); };
  tr.stop = () => { tr.halt(); tr.pos = bounds()[0]; T.emit('transport'); };
  tr.seek = x => { tr.pos = Math.max(0, x); if (tr.playing) { const p = tr.pos; tr.halt(); tr.play(p); } T.emit('transport'); };
  /* Écoute d'une note seule. */
  T.preview = (id, k = 60, v = .8, d = .35) => { const e = T.initAudio(); return e.note(id, k, v, T.audio.currentTime + .005, d); };

  /* ---------- export ---------- */
  T.render = async ({ mode = 'song', pat, sr = 44100, only = null, tail = 2.5, from, to, project, onProgress } = {}) => {
    const P = project || T.p, prev = T.p; pat = pat || T.pat();
    const a = from != null ? from : 0, b = to != null ? to : mode === 'pattern' ? pat.len : Math.max(T.BAR, T.songLen()), sec = T.tickSec(P.bpm), total = (b - a) * sec + tail;
    await T.loadBanks(P);
    const ctx = new OfflineAudioContext(2, Math.ceil(total * sr), sr), e = new T.Engine(ctx, P, true); e.only = only; e.sync(); e.prepare(); void prev;
    const at = x => .01 + (x - a) * sec, chunk = T.PPQ * 2; let x = a;
    const feed = until => { while (x < b && at(x) < until) { const n = Math.min(b, x + chunk); e.schedule(mode, pat, x, n, at, x === a); x = n; } };
    if (ctx.suspend && !/Firefox/.test(navigator.userAgent)) { // par tranches : la mémoire reste stable sur un long morceau
      const dt = chunk * sec; feed(dt * 2);
      for (let s = dt; s < (b - a) * sec; s += dt) ctx.suspend(s).then(() => { feed(s + dt * 2); if (onProgress) onProgress(s / total); ctx.resume(); });
    } else feed(Infinity);
    const buf = await ctx.startRendering(); if (onProgress) onProgress(1); return buf;
  };
  T.mp3 = async (buf, kbps = 192, onProgress) => {
    const enc = new lamejs.Mp3Encoder(2, buf.sampleRate, kbps), L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length, out = [], B = 1152 * 40, i16 = a => { const o = new Int16Array(a.length); for (let i = 0; i < a.length; i++) o[i] = Math.round(T.clamp(a[i], -1, 1) * 32767); return o; };
    for (let i = 0; i < n; i += B) { const d = enc.encodeBuffer(i16(L.subarray(i, i + B)), i16(R.subarray(i, i + B))); if (d.length) out.push(new Uint8Array(d)); if (onProgress) onProgress(i / n); await new Promise(r => setTimeout(r)); }
    const d = enc.flush(); if (d.length) out.push(new Uint8Array(d)); return new Blob(out, { type: 'audio/mpeg' });
  };
}
