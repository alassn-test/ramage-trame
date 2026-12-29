/* Trame — bibliothèque : sons, gammes, accords, générateurs d'idées, modèles de morceaux. */
'use strict';
{
  T.SCALES = {
    major: ['Majeur', [0, 2, 4, 5, 7, 9, 11]], minor: ['Mineur', [0, 2, 3, 5, 7, 8, 10]], harm: ['Mineur harmonique', [0, 2, 3, 5, 7, 8, 11]],
    dorian: ['Dorien', [0, 2, 3, 5, 7, 9, 10]], phryg: ['Phrygien', [0, 1, 3, 5, 7, 8, 10]], mixo: ['Mixolydien', [0, 2, 4, 5, 7, 9, 10]],
    pentM: ['Pentatonique majeure', [0, 2, 4, 7, 9]], pentm: ['Pentatonique mineure', [0, 3, 5, 7, 10]], blues: ['Blues', [0, 3, 5, 6, 7, 10]], chrom: ['Chromatique', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]]
  };
  T.CHORDS = { none: ['Note seule', [0]], maj: ['Majeur', [0, 4, 7]], min: ['Mineur', [0, 3, 7]], maj7: ['Majeur 7', [0, 4, 7, 11]], min7: ['Mineur 7', [0, 3, 7, 10]], dom7: ['Septième', [0, 4, 7, 10]], min9: ['Mineur 9', [0, 3, 7, 10, 14]], maj9: ['Majeur 9', [0, 4, 7, 11, 14]], sus2: ['Sus 2', [0, 2, 7]], sus4: ['Sus 4', [0, 5, 7]], dim: ['Diminué', [0, 3, 6]], pow: ['Quinte', [0, 7]], oct: ['Octave', [0, 12]] };
  T.inScale = k => T.SCALES[T.p.scale][1].includes(((k - T.p.key) % 12 + 12) % 12);
  T.snapScale = k => { for (const d of [0, -1, 1, -2, 2]) if (T.inScale(k + d)) return k + d; return k; };

  /* ---------- sons : [nom, type, réglages, couleur, note de démonstration] ---------- */
  const S = (name, type, p, color, demo) => ({ name, type, p, color, demo });
  T.LIB = [
    { cat: 'Batterie', items: [
      S('Kick rond', 'drum', { kind: 0, to: .35, dc: 1, sn: .35, dr: .2 }, 0), S('Kick sec', 'drum', { kind: 0, to: .7, dc: .6, sn: .8, dr: .35 }, 0), S('Kick feutré', 'drum', { kind: 0, to: .12, dc: .75, sn: .1, dr: .05 }, 0),
      S('Caisse claire', 'drum', { kind: 2, to: .5, sn: .5, dr: .15 }, 1), S('Caisse trap', 'drum', { kind: 2, to: .85, sn: .8, dc: .8, dr: .3 }, 1), S('Caisse poussière', 'drum', { kind: 2, to: .1, sn: .35, dc: .7, tu: -3, dr: .4 }, 1),
      S('Clap', 'drum', { kind: 3, to: .5, sn: .5 }, 7), S('Clap large', 'drum', { kind: 3, to: .3, sn: 1, dc: 1.6 }, 7), S('Claquement de doigts', 'drum', { kind: 14, to: .5, sn: .5 }, 7), S('Rimshot', 'drum', { kind: 6, to: .5, sn: .4 }, 5),
      S('Charley fermé', 'drum', { kind: 4, to: .5, sn: .4, cg: 1, dr: 0 }, 8), S('Charley fin', 'drum', { kind: 4, to: 1, sn: .15, dc: .7, cg: 1, dr: 0 }, 8), S('Charley ouvert', 'drum', { kind: 5, to: .5, sn: .5, cg: 1, dr: 0 }, 8), S('Crash', 'drum', { kind: 11, to: .5, dr: 0 }, 11), S('Ride', 'drum', { kind: 12, to: .5, dr: 0 }, 11),
      S('Shaker', 'drum', { kind: 9, to: .5, sn: .5, dr: 0 }, 10), S('Conga', 'drum', { kind: 8, to: .4, sn: .4, dr: 0 }, 10), S('Conga grave', 'drum', { kind: 8, to: .3, sn: .3, tu: -5, dc: 1.3, dr: 0 }, 10), S('Tom', 'drum', { kind: 7, to: .5, dr: .1 }, 5), S('Cloche', 'drum', { kind: 10, to: .4, dr: 0 }, 1)] },
    { cat: 'Basse', items: [
      S('808', 'drum', { kind: 1, to: .4, sn: .4, dr: .45, dc: 1.1 }, 0, 65), S('808 saturée', 'drum', { kind: 1, to: .6, sn: .6, dr: .95, dc: 1 }, 0, 65), S('Log drum', 'drum', { kind: 13, to: .5, sn: .4, dr: .2 }, 5, 60),
      S('Basse ronde', 'synth', { w1: 1, w2: 0, o1: -1, o2: -12, mix: .4, det: 0, cut: 700, res: 1, fe: 1, fd: .2, a: .004, d: .4, s: .7, r: .08 }, 2, 48), S('Basse grondante', 'synth', { w1: 2, w2: 2, o1: -1, o2: -12, mix: .5, det: 28, sub: .5, cut: 480, res: 3, fe: .5, a: .01, s: 1, r: .1, mono: 1 }, 2, 45),
      S('Basse acide', 'synth', { w1: 2, w2: 3, o1: -1, o2: -12, mix: .15, det: 0, cut: 260, res: 15, fe: 3.4, fd: .22, a: .002, d: .3, s: .5, r: .05, mono: 1, gl: .05 }, 8, 48), S('Basse électrique', 'pluck', { dc: 2.2, br: .16, po: .26, bo: .1, r: .08 }, 5, 40), S('Basse FM', 'fm', { ra: 1, ix: 3.2, md: .25, ms: .15, ra2: 3, ix2: .8, a: .002, d: 1.2, s: .4, r: .07 }, 2, 40)] },
    { cat: 'Claviers et cloches', items: [
      S('Piano électrique', 'fm', { ra: 1, ix: 1.3, md: .9, ms: .15, ra2: 14, ix2: .22, md2: .05, a: .002, d: 2.4, s: 0, r: .3, vib: .25 }, 3, 64), S('Piano velours', 'fm', { ra: 1, ix: .7, md: .6, ms: .1, ra2: 7, ix2: .08, md2: .08, a: .006, d: 2, s: .1, r: .4, vib: .15 }, 3, 60), S('Orgue', 'synth', { w1: 0, w2: 0, o1: 0, o2: 12, mix: .4, det: 3, sub: .6, cut: 5000, fe: 0, a: .008, d: .1, s: 1, r: .06, lt: 3, lr: 6, la: .15 }, 5, 60),
      S('Cloche de nuit', 'fm', { ra: 3.5, ix: 2.2, md: 1.2, ms: .05, ra2: 9, ix2: .4, md2: .1, a: .001, d: 2.8, s: 0, r: 1.2 }, 9, 76), S('Boîte à musique', 'fm', { ra: 4, ix: 1.1, md: .3, ms: 0, ra2: 11, ix2: .5, md2: .03, a: .001, d: 1.4, s: 0, r: .8 }, 9, 79), S('Marimba', 'fm', { ra: 4, ix: 1.2, md: .07, ms: 0, ra2: 10, ix2: .5, md2: .02, a: .001, d: .55, s: 0, r: .25 }, 10, 64), S('Balafon', 'fm', { ra: 3, ix: 2.4, md: .09, ms: .04, ra2: 6.25, ix2: 1.4, md2: .03, a: .001, d: .5, s: 0, r: .2 }, 10, 67)] },
    { cat: 'Cordes', items: [
      S('Guitare nylon', 'pluck', { dc: 2.6, br: .42, po: .2, bo: .55, r: .25 }, 5, 64), S('Guitare étouffée', 'pluck', { dc: .4, br: .3, po: .12, bo: .4, r: .08 }, 5, 60), S('Kora', 'pluck', { dc: 3.6, br: .72, po: .28, bo: .7, r: 1.2 }, 1, 67), S('Harpe', 'pluck', { dc: 4.5, br: .5, po: .42, bo: .25, r: 1.8 }, 6, 72), S('Clavecin', 'pluck', { dc: 2.2, br: .97, po: .08, bo: .15, r: .1 }, 1, 64),
      S('Ensemble à cordes', 'synth', { w1: 2, w2: 2, uni: 5, det: 14, mix: .5, cut: 2600, res: .5, fe: .4, fa: .3, a: .22, d: 1, s: .9, r: .5, lt: 1, lr: 5, la: .05 }, 4, 60)] },
    { cat: 'Synthés', items: [
      S('Nappe de soie', 'synth', { w1: 2, w2: 1, uni: 5, det: 20, mix: .4, cut: 1100, res: 1, fe: .8, fa: 1, fd: 2, a: .7, d: 1.5, s: .85, r: 1.6 }, 4, 57), S('Nappe de verre', 'synth', { w1: 1, w2: 0, o2: 12, uni: 3, det: 10, mix: .5, noi: .06, cut: 5200, res: 1, fe: 0, a: .5, d: 1, s: .9, r: 2 }, 6, 64), S('Mur de scies', 'synth', { w1: 2, w2: 2, o2: 12, uni: 5, det: 26, mix: .35, sub: .2, cut: 7500, res: .5, fe: .5, a: .006, d: .5, s: .8, r: .25 }, 9, 60),
      S('Corde pincée synthé', 'synth', { w1: 2, w2: 3, uni: 3, det: 10, mix: .4, cut: 420, res: 3, fe: 3.6, fa: .001, fd: .22, a: .002, d: .35, s: .1, r: .25 }, 6, 64), S('Lead net', 'synth', { w1: 3, w2: 2, det: 9, mix: .4, cut: 4200, res: 2, fe: .8, a: .004, d: .3, s: .8, r: .12, mono: 1, gl: .05, lt: 1, lr: 5.5, la: .06 }, 7, 72), S('Lead doux', 'synth', { w1: 1, w2: 0, det: 5, mix: .4, cut: 3200, res: 1, fe: .4, a: .02, d: .4, s: .8, r: .2, mono: 1, gl: .08, lt: 1, lr: 5, la: .09 }, 7, 72),
      S('Sifflet G', 'synth', { w1: 0, w2: 1, mix: .2, det: 4, cut: 6000, fe: 0, a: .01, s: 1, r: .1, mono: 1, gl: .12, lt: 1, lr: 5.2, la: .12 }, 1, 84), S('Cuivres', 'synth', { w1: 2, w2: 2, uni: 3, det: 9, mix: .5, cut: 700, res: 1.5, fe: 2.4, fa: .05, fd: .5, a: .02, d: .4, s: .8, r: .12 }, 0, 58), S('Flûte', 'synth', { w1: 0, w2: 1, mix: .35, det: 2, noi: .1, cut: 2600, res: 1, fe: .3, fa: .05, a: .05, d: .2, s: .85, r: .14, lt: 1, lr: 5, la: .07 }, 3, 76), S('Voix de brume', 'synth', { w1: 2, w2: 1, uni: 3, det: 16, mix: .5, noi: .04, ft: 2, cut: 900, res: 5, fe: .4, fa: .3, a: .18, d: 1, s: .9, r: .8, lt: 2, lr: .3, la: .25 }, 4, 64), S('Montée de bruit', 'synth', { mix: 0, w1: 0, o1: -3, noi: 1, ft: 2, cut: 500, res: 4, fe: 4, fa: 2.8, a: 2, d: .1, s: 1, r: .3 }, 11, 60)] }
  ];
  const find = name => { for (const c of T.LIB) for (const i of c.items) if (i.name === name) return i; throw new Error('Son inconnu : ' + name); };
  T.fromPreset = (pr, extra) => T.newChannel(pr.type, pr.name, pr.p, Object.assign({ color: T.DYES[pr.color % T.DYES.length], preset: pr.name }, extra));
  T.KITS = [
    ['Kit afro', ['Kick rond', 'Rimshot', 'Caisse claire', 'Charley fermé', 'Shaker', 'Conga', 'Conga grave']], ['Kit trap', ['Kick sec', '808', 'Caisse trap', 'Clap', 'Charley fin', 'Charley ouvert', 'Rimshot']],
    ['Kit house', ['Kick rond', 'Clap large', 'Charley fermé', 'Charley ouvert', 'Ride', 'Shaker']], ['Kit lo-fi', ['Kick feutré', 'Caisse poussière', 'Charley fermé', 'Rimshot', 'Shaker']]
  ];

  /* ---------- notation compacte ---------- */
  const HIT = { X: 1, x: .8, o: .55, '-': .32 };
  const drums = (s, len) => { // un caractère = une double-croche ; r = double frappe, t = triolet serré
    s = s.replace(/\s/g, ''); const out = [];
    for (let i = 0; i < len / T.STEP; i++) { const c = s[i % s.length], t = i * T.STEP; if (HIT[c]) out.push({ t, d: T.STEP, k: 60, v: HIT[c] }); else if (c === 'r') out.push({ t, d: 12, k: 60, v: .7 }, { t: t + 12, d: 12, k: 60, v: .5 }); else if (c === 't') for (let j = 0; j < 3; j++) out.push({ t: t + j * 8, d: 8, k: 60, v: .55 + j * .12 }); }
    return out;
  };
  const melody = (s, len, tr = 0) => { // "pas:notes/durée!vélocité" ; ~ devant la note = glissé
    const out = []; let max = 0; const toks = s.trim().split(/\s+/).map(x => { const m = /^([\d.]+):([^/]+)\/([\d.]+)(?:!([\d.]+))?$/.exec(x); max = Math.max(max, +m[1] + +m[3]); return m; });
    const loop = Math.ceil(max / 16) * T.BAR;
    for (let r = 0; r < len; r += loop) for (const m of toks) for (let nn of m[2].split('+')) { const sl = nn[0] === '~'; if (sl) nn = nn.slice(1); const t = r + Math.round(+m[1] * T.STEP); if (t < len) out.push(Object.assign({ t, d: Math.round(+m[3] * T.STEP), k: T.parseNote(nn) + tr, v: m[4] ? +m[4] : .75 }, sl ? { s: 1 } : null)); }
    return out;
  };
  T.notation = { drums, melody };

  /* ---------- atelier : écrit un morceau en quelques lignes ---------- */
  const song = (name, bpm, key, scale, build) => () => {
    const p = T.newProject(); Object.assign(p, { name, bpm, key, scale, patterns: [], clips: [] }); const chans = {}, pats = {}; let ni = 1;
    const fx = (i, list) => { for (const [ty, pr] of list) { const f = T.newFx(ty); Object.assign(f.p, pr); if (ty === 'pump') f.p.src = chans[pr.src].id; p.ins[i].fx.push(f); } };
    build({
      p, fx,
      ch: (id, preset, vol = .8, pan = 0, fxs = [], pr = {}) => { const c = T.fromPreset(find(preset), { vol, pan }); Object.assign(c.p, pr); c.ins = ni++; chans[id] = c; p.channels.push(c); fx(c.ins, fxs); return c; },
      bus: (nm, fxs) => { const i = T.NINS - p.ins.filter(s => s.custom).length; p.ins[i].custom = nm; fx(i, fxs); return i; },
      send: (id, to, amt) => { p.ins[chans[id].ins].send = { to, amt }; },
      pat: (id, nm, bars, color, notes) => { const q = T.newPattern(nm, bars, T.DYES[color]); for (const c in notes) q.notes[chans[c].id] = /[:]/.test(notes[c]) ? melody(notes[c], q.len) : drums(notes[c], q.len); pats[id] = q; p.patterns.push(q); return q; },
      put: (track, id, ...spans) => { for (const [a, n] of spans) p.clips.push({ id: T.uid(), type: 'pat', ref: pats[id].id, track, start: a * T.BAR, len: n * T.BAR, off: 0 }); p.tracks[track].name = p.tracks[track].name || pats[id].name; },
      auto: (track, nm, target, start, bars, pts) => { const a = { id: T.uid(), name: nm, target: target(chans, p), color: '#f0b429', len: bars * T.BAR, points: pts.map(([t, v]) => ({ t: t * T.BAR, v })) }; p.autos.push(a); p.clips.push({ id: T.uid(), type: 'auto', ref: a.id, track, start: start * T.BAR, len: a.len, off: 0 }); p.tracks[track].name = p.tracks[track].name || nm; }
    });
    return p;
  };
  const cutN = v => T.toNorm(T.GEN.synth.params.find(x => x.k === 'cut'), v), fN = v => T.toNorm(T.FX.filter.params[1], v);

  T.SONGS = [
    ['Afro, 104 BPM', 'Kora, guitare, clave et basse ronde. Morceau complet.', song('Marché de Sandaga', 104, 9, 'minor', o => {
      const verb = o.bus('Salle', [['rev', { sz: 2.2, dp: .55, mx: 1, lo: 260 }]]);
      o.ch('k', 'Kick rond', .77, 0, [['eq', { lg: 1.5, lf: 70, mg: -3, mf: 350 }]]); o.ch('r', 'Rimshot', .8, .12); o.ch('s', 'Caisse claire', .7, 0, [], { dc: .7, to: .7 }); o.ch('sh', 'Shaker', .7, .3); o.ch('h', 'Charley fermé', .66, -.25);
      o.ch('c', 'Conga', .62, -.35); o.ch('cg', 'Conga grave', .64, -.2);
      o.ch('b', 'Basse ronde', .83, 0, [['comp', { th: -20, ra: 4, g: 2 }], ['pump', { src: 'k', dep: .45, re: .14 }]]); o.ch('e', 'Piano électrique', .67, -.1, [['filter', { f: 18000 }], ['cho', { mx: .35 }]]); o.ch('g', 'Guitare nylon', .78, .35, [['eq', { hp: 180, hg: 2 }]]); o.ch('kr', 'Kora', .8, -.15, [['eq', { hp: 200 }]]); o.ch('p', 'Nappe de soie', .56, 0, [['eq', { hp: 220 }], ['pump', { src: 'k', dep: .4, re: .2 }]]); o.ch('f', 'Flûte', .76, .15);
      for (const [i, a] of [['e', .4], ['g', .45], ['kr', .55], ['p', .5], ['f', .6], ['r', .35], ['c', .35], ['s', .3]]) o.send(i, verb, a);
      o.p.swing = .18;
      o.pat('dr', 'Batterie', 1, 0, { k: 'X.....x.X....x..', r: 'x..x..x...x.x...', sh: 'xo-oxo-oxo-oxo-o', h: '..x...x...x...x.', s: '............o...' });
      o.pat('dr2', 'Batterie, relance', 1, 0, { k: 'X.....x.X....xx.', r: 'x..x..x...x.x.x.', sh: 'xo-oxo-oxo-oxo-o', h: '..x...x...x.x.xr', s: '........o.x.xoxx' });
      o.pat('pc', 'Percussions', 2, 10, { c: '..x..xx...x..xx. ..x..xx...x.xrx.', cg: 'x...x.....x..... x...x.....x...x.' });
      o.pat('bs', 'Basse', 4, 2, { b: '0:F2/2.5 3:F2/2 6:A2/2 8:C3/2 11:F2/2 13:C3/2 16:G2/2.5 19:G2/2 22:B2/2 24:D3/2 27:G2/2 29:B2/2 32:A2/2.5 35:A2/2 38:C3/2 40:E3/2 43:A2/2 45:G2/2 48:E2/2.5 51:E2/2 54:G2/2 56:B2/2 59:E2/2 61:E2/2' });
      o.pat('ch', 'Accords', 4, 3, { e: '0:F3+A3+C4+E4/3 3:F3+A3+C4+E4/2!.5 6:F3+A3+C4+E4/6!.65 16:G3+B3+D4+E4/3 19:G3+B3+D4+E4/2!.5 22:G3+B3+D4+E4/6!.65 32:A3+C4+E4+G4/3 35:A3+C4+E4+G4/2!.5 38:A3+C4+E4+G4/6!.65 48:E3+G3+B3+D4/3 51:E3+G3+B3+D4/2!.5 54:E3+G3+B3+D4/6!.65' });
      o.pat('gt', 'Guitare', 4, 5, { g: '0:A4/1.5 2:C5/1.5 3:A4/1 5:F4/1.5 7:A4/1 8:C5/2 11:E5/1 13:C5/2 16:B4/1.5 18:D5/1.5 19:B4/1 21:G4/1.5 23:B4/1 24:D5/2 27:E5/1 29:D5/2 32:C5/1.5 34:E5/1.5 35:C5/1 37:A4/1.5 39:C5/1 40:E5/2 43:G5/1 45:E5/2 48:B4/1.5 50:D5/1.5 51:B4/1 53:G4/1.5 55:B4/1 56:D5/2 59:E5/1 61:G4/2' });
      o.pat('ko', 'Kora', 4, 1, { kr: '0:A4/2 2:C5/2 4:E5/3 7:D5/1 8:C5/2 10:A4/4 16:B4/2 18:D5/2 20:G5/3 23:E5/1 24:D5/2 26:B4/2 28:C5/1!.6 29:D5/1!.6 30:E5/2 32:C5/2 34:E5/2 36:A5/3 39:G5/1 40:E5/2 42:C5/2 44:D5/2 46:E5/2 48:B4/3 51:D5/1 52:E5/6 60:G4/2 62:A4/2 0:F3/4!.6 16:G3/4!.6 32:A3/4!.6 48:E3/4!.6' });
      o.pat('np', 'Nappe', 4, 4, { p: '0:F3+C4+E4+A4/16!.6 16:G3+D4+E4+B4/16!.6 32:A3+C4+E4+G4/16!.6 48:E3+B3+D4+G4/16!.6' });
      o.pat('fl', 'Flûte', 4, 7, { f: '4:E5/4 8:G5/2 10:A5/6 20:G5/3 23:E5/1 24:D5/6 36:C6/3 39:A5/1 40:G5/2 42:E5/4 48:D5/2 50:E5/8!.6' });
      o.put(0, 'dr', [4, 7], [12, 3], [16, 7], [24, 3]); o.put(0, 'dr2', [11, 1], [15, 1], [23, 1], [27, 1]); o.put(1, 'pc', [2, 10], [16, 12]); o.put(2, 'bs', [4, 8], [16, 12]); o.put(3, 'ch', [0, 28]); o.put(4, 'gt', [8, 4], [16, 12]); o.put(5, 'ko', [0, 8], [12, 4], [20, 8]); o.put(6, 'np', [8, 8], [20, 8]); o.put(7, 'fl', [16, 4], [24, 4]);
      o.auto(8, 'Ouverture des accords', (c, p) => 'fx:' + c.e.ins + ':' + p.ins[c.e.ins].fx[0].id + ':f', 0, 4, [[0, fN(350)], [3.5, fN(9000)], [4, fN(18000)]]);
      o.fx(0, [['eq', { hp: 28, hg: 1.2, hf: 9000 }], ['comp', { th: -14, ra: 2, at: .02, re: .2, g: 1 }], ['lim', { g: 5, c: -1.4 }]]);
    })],
    ['Trap, 142 BPM', '808 glissée, charleys roulés, cloche mineure.', song('Verre fumé', 142, 0, 'harm', o => {
      const verb = o.bus('Salle', [['rev', { sz: 3.2, dp: .6, mx: 1, lo: 300 }]]);
      o.ch('k', 'Kick sec', .8); o.ch('8', '808', .57, 0, [['dist', { m: 1, dr: .22, to: 4000, mx: .5 }]]); o.ch('c', 'Clap', .74, 0, [], { dc: 1.3 }); o.ch('s', 'Caisse trap', .7); o.ch('h', 'Charley fin', .72, .12); o.ch('oh', 'Charley ouvert', .62, -.2); o.ch('r', 'Rimshot', .72, -.35);
      o.ch('b', 'Cloche de nuit', .66, .1, [['eq', { hp: 250 }], ['del', { t: 4, fb: .35, mx: .25, to: 3500 }]]); o.ch('p', 'Nappe de soie', .62, 0, [['eq', { hp: 180 }], ['pump', { src: 'k', dep: .5, re: .2 }]]); o.ch('l', 'Lead doux', .66, -.1, [['del', { t: 3, fb: .3, mx: .2 }]]); o.ch('cr', 'Crash', .5);
      for (const [i, a] of [['b', .5], ['p', .4], ['l', .5], ['c', .3], ['r', .4]]) o.send(i, verb, a);
      o.pat('dr', 'Batterie', 2, 0, { k: 'X......x..x..... X..x......x...x.', c: '........X.......', s: '........x.......', h: 'x.x.x.xrx.x.x.t. x.xxx.x.x.trx.x.', oh: '..............x. ................', r: '...x..........x. ......x....x....' });
      o.pat('b8', '808', 4, 5, { 8: '0:C4/6 7:C4/3 10:G4/5 14:~C5/2 16:C4/3 19:C4/7 26:Eb4/3 30:D4/2 32:Ab4/6 39:Ab4/3 42:Ab4/3 45:~Eb4/2 48:G4/3 51:G4/6 58:G4/3 62:B4/2' });
      o.pat('be', 'Cloche', 4, 9, { b: '0:G5/2 2:Eb5/2 4:C5/2 6:D5/2 8:Eb5/4 14:D5/2 16:G5/2 18:Eb5/2 20:C5/2 22:D5/2 24:Eb5/2 26:F5/2 28:Eb5/4 32:C6/2 34:Ab5/2 36:Eb5/2 38:F5/2 40:G5/4 46:F5/2 48:D5/2 50:G5/2 52:B5/2 54:D6/2 56:B5/6' });
      o.pat('pa', 'Nappe', 4, 4, { p: '0:C3+G3+Eb4+G4/32!.6 32:Ab2+Eb3+C4+G4/16!.6 48:G2+D3+B3+F4/16!.6' });
      o.pat('le', 'Lead', 4, 7, { l: '0:C5/6 6:D5/2 8:Eb5/8 18:G5/4 22:F5/2 24:Eb5/6 32:Eb5/6 38:F5/2 40:G5/4 44:Ab5/4 48:G5/8 56:B4/8' });
      o.pat('hit', 'Impact', 1, 11, { cr: 'X...............', k: 'X...............' });
      o.put(0, 'dr', [4, 16], [22, 8]); o.put(1, 'b8', [4, 16], [22, 8]); o.put(2, 'be', [0, 12], [16, 14]); o.put(3, 'pa', [0, 30]); o.put(4, 'le', [12, 8], [22, 8]); o.put(5, 'hit', [4, 1], [12, 1], [22, 1]);
      o.fx(0, [['eq', { hp: 26, hg: 1.5 }], ['lim', { g: 4, c: -1.4 }]]);
    })],
    ['House, 124 BPM', 'Grosse caisse à la noire, accords qui pompent, basse à contretemps.', song('Quai de nuit', 124, 5, 'minor', o => {
      const verb = o.bus('Salle', [['rev', { sz: 2.6, dp: .4, mx: 1, lo: 300 }]]);
      o.ch('k', 'Kick rond', .77, 0, [], { sn: .6 }); o.ch('c', 'Clap large', .68); o.ch('h', 'Charley fermé', .68, .15); o.ch('oh', 'Charley ouvert', .6, -.1); o.ch('rd', 'Ride', .52, .2); o.ch('co', 'Conga', .56, -.35);
      o.ch('b', 'Basse ronde', .78, 0, [['pump', { src: 'k', dep: .75, re: .16 }]], { cut: 900 }); o.ch('s', 'Mur de scies', .76, 0, [['filter', { f: 18000 }], ['eq', { hp: 170 }], ['pump', { src: 'k', dep: .8, re: .24 }]], { a: .004, d: .4, s: .55, r: .2 }); o.ch('p', 'Corde pincée synthé', .78, .2, [['del', { t: 4, fb: .45, mx: .3 }]]); o.ch('or', 'Orgue', .55, -.2, [['cho', {}]]); o.ch('v', 'Voix de brume', .95, 0, [['pump', { src: 'k', dep: .6, re: .22 }]]); o.ch('up', 'Montée de bruit', .5, 0, []);
      for (const [i, a] of [['s', .35], ['p', .5], ['c', .35], ['v', .6], ['or', .3], ['co', .3], ['up', .5]]) o.send(i, verb, a);
      o.pat('ki', 'Kick', 1, 0, { k: 'X...X...X...X...' }); o.pat('dr', 'Batterie', 2, 7, { c: '....X.......X...', oh: '..X...X...X...X.', h: 'x-ox-xox-oxx-xo', co: '...x..x....x..x. ...x..x...xx.xx.' }); o.pat('ri', 'Ride', 1, 11, { rd: 'x.o.x.o.x.o.x.o.' });
      o.pat('ba', 'Basse', 4, 2, { b: '2:F2/2 6:F2/2 10:F2/2 13:Ab2/1 14:F2/2 18:Db2/2 22:Db2/2 26:Db2/2 29:F2/1 30:Ab2/2 34:Ab2/2 38:Ab2/2 42:Ab2/2 45:C3/1 46:Ab2/2 50:Eb2/2 54:Eb2/2 58:Eb2/2 61:G2/1 62:Eb2/2' });
      o.pat('ac', 'Accords', 4, 9, { s: '0:F3+Ab3+C4+Eb4/3 3:F3+Ab3+C4+Eb4/3 6:F3+Ab3+C4+Eb4/2 11:F3+Ab3+C4+Eb4/3 16:Db3+F3+Ab3+C4/3 19:Db3+F3+Ab3+C4/3 22:Db3+F3+Ab3+C4/2 27:Db3+F3+Ab3+C4/3 32:Ab3+C4+Eb4+G4/3 35:Ab3+C4+Eb4+G4/3 38:Ab3+C4+Eb4+G4/2 43:Ab3+C4+Eb4+G4/3 48:Eb3+G3+Bb3+F4/3 51:Eb3+G3+Bb3+F4/3 54:Eb3+G3+Bb3+F4/2 59:Eb3+G3+Bb3+F4/3' });
      o.pat('pl', 'Arpège', 4, 6, { p: '0:C5/1 3:F5/1 6:Ab5/1 8:G5/1 11:F5/1 14:C5/1 16:Ab4/1 19:Db5/1 22:F5/1 24:Eb5/1 27:Db5/1 30:Ab4/1 32:C5/1 35:Eb5/1 38:G5/1 40:Ab5/1 43:G5/1 46:Eb5/1 48:Bb4/1 51:Eb5/1 54:G5/1 56:F5/1 59:Eb5/1 62:Bb4/1' });
      o.pat('vx', 'Voix', 4, 4, { v: '0:C4+F4+Ab4/16!.6 16:Db4+F4+Ab4/16!.6 32:C4+Eb4+Ab4/16!.6 48:Bb3+Eb4+G4/16!.6' }); o.pat('or', 'Orgue', 4, 5, { or: '4:F4+Ab4+C5/1 12:F4+Ab4+C5/1 14:F4+Ab4+C5/1 20:F4+Ab4+Db5/1 28:F4+Ab4+Db5/1 36:Eb4+Ab4+C5/1 44:Eb4+Ab4+C5/1 46:Eb4+Ab4+C5/1 52:Eb4+G4+Bb4/1 60:Eb4+G4+Bb4/1' }); o.pat('mo', 'Montée', 2, 11, { up: '0:C4/31' });
      o.put(0, 'ki', [0, 14], [16, 12], [32, 8]); o.put(1, 'dr', [4, 10], [16, 14], [32, 8]); o.put(2, 'ri', [24, 4], [32, 8]); o.put(3, 'ba', [8, 6], [16, 12], [32, 8]); o.put(4, 'ac', [8, 24], [32, 8]); o.put(5, 'pl', [0, 8], [20, 20]); o.put(6, 'vx', [12, 4], [28, 12]); o.put(7, 'or', [16, 8], [32, 8]); o.put(8, 'mo', [14, 2], [30, 2]);
      o.auto(9, 'Filtre des accords', (c, p) => 'fx:' + c.s.ins + ':' + p.ins[c.s.ins].fx[0].id + ':f', 8, 8, [[0, fN(300)], [5, fN(2500)], [7.9, fN(18000)], [8, fN(18000)]]); o.auto(9, 'Filtre, retour', (c, p) => 'fx:' + c.s.ins + ':' + p.ins[c.s.ins].fx[0].id + ':f', 28, 4, [[0, fN(500)], [4, fN(18000)]]);
      o.fx(0, [['eq', { hp: 28, hg: 1 }], ['comp', { th: -14, ra: 2, at: .02, re: .15, g: 1 }], ['lim', { g: 5, c: -1.4 }]]);
    })],
    ['Lo-fi, 82 BPM', 'Piano électrique, batterie poussiéreuse, swing marqué.', song('Pluie sur le toit', 82, 0, 'major', o => {
      const verb = o.bus('Salle', [['rev', { sz: 1.6, dp: .7, mx: 1, lo: 250 }]]); o.p.swing = .55;
      o.ch('k', 'Kick feutré', .82); o.ch('s', 'Caisse poussière', .72, 0, [['crush', { b: 7, mx: .5 }]]); o.ch('h', 'Charley fermé', .68, .2, [], { to: .2 }); o.ch('r', 'Rimshot', .66, -.3);
      o.ch('b', 'Basse électrique', .84, 0, [['comp', { th: -22, ra: 4, g: 3 }]]); o.ch('e', 'Piano velours', .74, 0, [['dist', { m: 0, dr: .15, to: 3800, mx: .6 }], ['cho', { ra: .4, de: .55, mx: .45 }], ['pump', { src: 'k', dep: .35, re: .25 }]]); o.ch('g', 'Guitare nylon', .84, .25, [['eq', { hp: 200, hg: -4 }], ['del', { t: 4, fb: .3, mx: .2, to: 2500 }]]); o.ch('m', 'Boîte à musique', .64, -.25, [['crush', { b: 8, mx: .4, to: 5000 }]]);
      for (const [i, a] of [['e', .3], ['g', .5], ['m', .6], ['s', .3], ['r', .5]]) o.send(i, verb, a);
      o.pat('dr', 'Batterie', 2, 0, { k: 'X......x..x..... X......x..x..x..', s: '....x.......x... ....x..-....x..-', h: 'x.o.x.o.x.o.x.oo', r: '................ ..........x.....' });
      o.pat('ac', 'Accords', 4, 3, { e: '0:D3+F3+A3+C4+E4/10 11:D3+F3+A3+C4+E4/4!.5 16:G2+F3+B3+E4/10 27:G2+F3+B3+E4/4!.5 32:C3+E3+G3+B3+D4/10 43:C3+E3+G3+B3+D4/4!.5 48:A2+G3+C#4+F4/10 59:A2+G3+C#4+E4/4!.5' });
      o.pat('ba', 'Basse', 4, 2, { b: '0:D2/5 7:D2/2 10:A2/3 14:F2/2 16:G2/5 23:G2/2 26:D2/3 30:B2/2 32:C2/5 39:C2/2 42:G2/3 46:B2/2 48:A2/5 55:A2/2 58:E2/3 61:C#2/3' });
      o.pat('gu', 'Guitare', 4, 5, { g: '2:A4/2 4:C5/2 6:E5/4 12:D5/1 13:C5/3 18:B4/2 20:D5/2 22:E5/5 28:G4/3 34:E5/2 36:D5/2 38:B4/2 40:G4/6 50:A4/2 52:C#5/2 54:E5/2 56:G5/4 60:F5/3' });
      o.pat('bo', 'Boîte à musique', 4, 9, { m: '0:E6/2!.5 6:C6/2!.4 14:A5/2!.4 16:D6/2!.5 22:B5/2!.4 32:B5/2!.5 38:G5/2!.4 46:D6/2!.4 48:C#6/2!.5 54:E6/2!.4' });
      o.put(0, 'dr', [2, 14], [18, 6]); o.put(1, 'ac', [0, 24]); o.put(2, 'ba', [2, 22]); o.put(3, 'gu', [6, 4], [12, 4], [18, 6]); o.put(4, 'bo', [0, 2], [10, 14]);
      o.fx(0, [['eq', { hp: 30, hg: -3, hf: 8000 }], ['dist', { m: 0, dr: .12, to: 11000, mx: .5 }], ['lim', { g: 1.5, c: -1.4 }]]);
    })],
    ['Amapiano, 113 BPM', 'Log drum, shakers et accords de piano.', song('Terrasse', 113, 7, 'minor', o => {
      const verb = o.bus('Salle', [['rev', { sz: 2.4, dp: .5, mx: 1, lo: 280 }]]); o.p.swing = .12;
      o.ch('k', 'Kick feutré', .82); o.ch('l', 'Log drum', .72, 0, [['dist', { m: 0, dr: .2, mx: .5, to: 6000 }]]); o.ch('sh', 'Shaker', .68, .2); o.ch('s2', 'Charley fin', .64, -.25); o.ch('r', 'Rimshot', .72, .15); o.ch('c', 'Clap', .68); o.ch('co', 'Conga', .64, -.35);
      o.ch('e', 'Piano électrique', .7, 0, [['eq', { hp: 160 }], ['pump', { src: 'k', dep: .35, re: .2 }]]); o.ch('p', 'Nappe de verre', .56, 0, [['pump', { src: 'k', dep: .5, re: .25 }]]); o.ch('m', 'Marimba', .8, .2); o.ch('f', 'Flûte', .72, -.15);
      for (const [i, a] of [['e', .45], ['p', .4], ['m', .5], ['r', .45], ['c', .4], ['f', .6]]) o.send(i, verb, a);
      o.pat('dr', 'Batterie', 2, 0, { k: 'X...X...X...X...', sh: 'x-oxx-oxx-oxx-ox', s2: '..x...x...x...x.', r: '...x..x....x..x. ...x..x....x.x..', c: '............x...', co: '......x..x....x. ......x..x..x.x.' });
      o.pat('lo', 'Log drum', 4, 5, { l: '3:G4/2 6:G4/2 8:Bb4/2 11:G4/3 14:F4/2 19:Eb4/2 22:Eb4/3 27:G4/2 30:D4/2 35:C4/2 38:C4/2 40:Eb4/2 43:C4/3 46:D4/2 51:D4/2 54:D4/2 57:F4/1 58:F#4/1 59:A4/2 62:D4/2' });
      o.pat('ac', 'Accords', 4, 3, { e: '0:G3+Bb3+D4+F4/5 6:G3+Bb3+D4+F4/2!.5 10:G3+Bb3+D4+A4/5 16:Eb3+G3+Bb3+D4/5 22:Eb3+G3+Bb3+D4/2!.5 26:Eb3+G3+Bb3+F4/5 32:C3+Eb3+G3+Bb3+D4/5 38:C3+Eb3+G3+Bb3/2!.5 42:C3+Eb3+G3+D4/5 48:D3+F#3+A3+C4/5 54:D3+F#3+A3+C4/2!.5 58:D3+F#3+A3+Eb4/5' });
      o.pat('na', 'Nappe', 4, 6, { p: '0:G4+Bb4+D5/16!.5 16:G4+Bb4+Eb5/16!.5 32:G4+C5+Eb5/16!.5 48:F#4+A4+D5/16!.5' }); o.pat('ma', 'Marimba', 2, 10, { m: '0:D5/2 3:F5/2 6:D5/2 10:Bb4/2 12:C5/2 14:D5/2 19:G5/2 22:F5/2 24:D5/2 27:C5/2 30:Bb4/2' }); o.pat('fl', 'Flûte', 4, 7, { f: '0:D5/6 8:F5/4 12:G5/4 16:Bb5/8 26:G5/4 32:G5/4 36:Eb5/4 40:D5/6 48:A5/6 56:F#5/8' });
      o.put(0, 'dr', [4, 12], [18, 10]); o.put(1, 'lo', [8, 8], [20, 8]); o.put(2, 'ac', [0, 28]); o.put(3, 'na', [4, 24]); o.put(4, 'ma', [4, 8], [20, 8]); o.put(5, 'fl', [12, 8], [24, 4]);
      o.fx(0, [['eq', { hp: 28, hg: 1.5 }], ['lim', { g: 3.5, c: -1.4 }]]);
    })],
    ['Drill, 143 BPM', 'Charleys en tresillo, 808 qui glisse, cordes sombres.', song('Ligne 13', 143, 1, 'phryg', o => {
      const verb = o.bus('Salle', [['rev', { sz: 2.8, dp: .55, mx: 1, lo: 300 }]]);
      o.ch('k', 'Kick sec', .8); o.ch('8', '808 saturée', .66); o.ch('s', 'Caisse trap', .72); o.ch('h', 'Charley fin', .72, .1); o.ch('r', 'Rimshot', .72, -.3); o.ch('oh', 'Charley ouvert', .62, .25);
      o.ch('p', 'Ensemble à cordes', .72, 0, [['eq', { hp: 200 }], ['pump', { src: 'k', dep: .4, re: .2 }]]); o.ch('m', 'Corde pincée synthé', .82, -.1, [['del', { t: 4, fb: .35, mx: .25 }]]); o.ch('b', 'Cloche de nuit', .68, .25);
      for (const [i, a] of [['p', .4], ['m', .5], ['b', .6], ['s', .25], ['r', .5]]) o.send(i, verb, a);
      o.pat('dr', 'Batterie', 2, 0, { k: 'X.....x...x..... x..x......x..x..', s: '......x.......x. ......x.......x.', h: 'x..x..x.x..x..x. x..x..xtx..x..rr', r: '...........x.... .........x......', oh: '................ ............x...' });
      o.pat('b8', '808', 4, 5, { 8: '0:C#4/5 6:C#4/3 10:C#4/4 13:~C#5/2 16:C#4/3 19:A4/6 26:B4/4 29:~F#4/3 32:F#4/5 38:F#4/3 42:F#4/4 45:~F#5/2 48:D4/3 51:D4/5 58:C#4/4 61:~G#4/2' });
      o.pat('co', 'Cordes', 4, 4, { p: '0:C#4+E4+G#4/16!.65 16:A3+C#4+E4/16!.65 32:F#3+A3+C#4/16!.65 48:D4+F#4+A4/8!.65 56:C#4+E4+G#4/8!.65' });
      o.pat('me', 'Mélodie', 4, 6, { m: '0:G#4/2 3:C#5/2 6:E5/2 8:D5/2 11:C#5/2 14:B4/2 16:A4/2 19:C#5/2 22:E5/2 24:F#5/2 27:E5/2 30:C#5/2 32:A4/2 35:C#5/2 38:F#5/2 40:E5/2 43:D5/2 46:C#5/2 48:D5/2 51:F#5/2 54:A5/2 56:G#5/4 60:E5/2 62:D5/2' });
      o.pat('cl', 'Cloches', 4, 9, { b: '0:G#5/4 12:E5/4 16:A5/4 28:E5/4 32:F#5/4 44:C#6/4 48:A5/4 56:G#5/6' });
      o.put(0, 'dr', [4, 12], [20, 8]); o.put(1, 'b8', [4, 12], [20, 8]); o.put(2, 'co', [0, 28]); o.put(3, 'me', [0, 16], [20, 8]); o.put(4, 'cl', [8, 20]);
      o.fx(0, [['eq', { hp: 26, hg: 1.5 }], ['lim', { g: 4.5, c: -1.4 }]]);
    })],
    ['Projet vide', 'Une batterie de base et un piano électrique, rien d’écrit.', song('Sans titre', 120, 0, 'minor', o => {
      o.ch('k', 'Kick rond', .84); o.ch('s', 'Caisse claire', .74); o.ch('c', 'Clap', .68); o.ch('h', 'Charley fermé', .6); o.ch('e', 'Piano électrique', .74); o.pat('a', 'Motif 1', 1, 2, {}); o.fx(0, [['lim', { g: 1.5, c: -1.4 }]]);
    })]
  ];

  /* ---------- générateurs d'idées : partent de la tonalité du projet ---------- */
  const rnd = a => a[Math.floor(Math.random() * a.length)], chance = x => Math.random() < x;
  const deg = (d, base) => { const s = T.SCALES[T.p.scale][1], n = s.length; return base + T.p.key + s[((d % n) + n) % n] + 12 * Math.floor(d / n); };
  const full = () => T.SCALES[T.p.scale][1].length === 7;
  const PROG = [[0, 5, 2, 6], [0, 3, 5, 4], [5, 6, 0, 0], [0, 5, 3, 4], [0, 2, 5, 3], [3, 4, 0, 5], [0, 6, 5, 4]];
  const roots = pat => { // si le motif contient déjà une basse ou des accords, on s'y accorde
    const bars = pat.len / T.BAR, best = []; for (let b = 0; b < bars; b++) { let lo = null; for (const id in pat.notes) { const c = T.ch(id); if (!c || c.type === 'drum' && ![1, 13].includes(Math.round(c.p.kind))) continue; for (const n of pat.notes[id]) if (n.t >= b * T.BAR && n.t < b * T.BAR + 48 && (!lo || n.k < lo)) lo = n.k; } best.push(lo); }
    const pr = rnd(PROG); return best.map((k, i) => { if (k != null) { const s = T.SCALES[T.p.scale][1], pc = ((k - T.p.key) % 12 + 12) % 12, d = s.indexOf(pc); if (d >= 0) return d; } return full() ? pr[i % 4] : 0; });
  };
  T.idea = {
    chords(pat) { const r = roots(pat), rh = rnd([[[0, 15]], [[0, 7], [8, 7]], [[0, 3], [3, 3], [6, 5]], [[0, 5], [6, 2], [10, 5]]]), sev = chance(.6), out = []; r.forEach((d, b) => { let ks = (sev ? [0, 2, 4, 6] : [0, 2, 4]).map(i => deg(d + i, 48)); ks = ks.map((k, i) => i && k > 72 ? k - 12 : k); while (ks[0] > 57) ks[0] -= 12; for (const [s, l] of rh) for (const k of new Set(ks)) out.push({ t: b * T.BAR + s * 24, d: l * 24, k, v: s ? .58 : .72 }); }); return out; },
    bass(pat, c) { const r = roots(pat), base = c.type === 'drum' ? 60 : 36, rh = rnd([[0, 3, 6, 10, 12], [0, 6, 8, 14], [0, 3, 8, 11], [2, 6, 10, 14], [0, 7, 10]]), out = []; r.forEach((d, b) => { let k0 = deg(d, base); if (k0 > base + 10) k0 -= 12; rh.forEach((s, i) => { const nx = rh[i + 1] || 16; out.push({ t: b * T.BAR + s * 24, d: Math.min(3, nx - s) * 24 - 4, k: k0 + (i && chance(.2) ? 12 : i && chance(.2) ? 7 : 0), v: i ? .72 : .88 }); }); }); return out; },
    melody(pat) { const r = roots(pat), rh = rnd([[0, 2, 4, 7, 8, 10], [0, 3, 6, 8, 11, 14], [2, 4, 6, 10, 12], [0, 4, 6, 7, 12]]), out = []; let d = rnd([0, 2, 4]); const motif = rh.map(() => rnd([-1, 1, 1, -2, 2, 0])); r.forEach((q, b) => { d = q + rnd([0, 2, 4]); if (d > 7) d -= T.SCALES[T.p.scale][1].length; rh.forEach((s, i) => { if (b % 4 === 3 && i > 3) return; d = T.clamp(d + motif[i] * (b % 2 && i > 2 ? -1 : 1), -2, 10); const nx = rh[i + 1] || 16; out.push({ t: b * T.BAR + s * 24, d: Math.min(4, nx - s) * 24, k: deg(d, 60), v: .6 + Math.random() * .25 }); }); }); return out; },
    drums(pat, c) {
      const kind = Math.round(c.p.kind), g = { 0: ['X.....x.X....x..', 'X...X...X...X...', 'X......x..x.....', 'X..x..x...x.....'], 2: ['....X.......X...', '........X.......', '....X..-....X..-'], 3: ['....X.......X...', '........X.......'], 4: ['x.x.x.x.x.x.x.x.', 'x.xxx.x.x.trx.x.', 'xoxoxoxoxoxoxoxo', 'x..x..x.x..x..x.'], 5: ['..X...X...X...X.', '..............x.'], 6: ['x..x..x...x.x...', '...x..x....x..x.'], 9: ['xo-oxo-oxo-oxo-o', '..x...x...x...x.'], 8: ['..x..xx...x..xx.', '......x..x....x.'], 14: ['....x.......x...'], 11: ['X...............'], 12: ['x.o.x.o.x.o.x.o.'], 7: ['..........x.x.xx'], 10: ['x..x..x...x.x...'] }[kind] || ['x...x...x...x...'];
      return drums(rnd(g), pat.len);
    }
  };
}
