/* Trame — noyau : utilitaires, modèle de projet, historique, stockage.
   Scripts classiques (pas de modules) pour que index.html s'ouvre aussi d'un double-clic. */
'use strict';
const T = window.T = {};

/* ---------- constantes ---------- */
T.PPQ = 96;                 // ticks par noire
T.STEP = 24;                // une double-croche
T.BAR = 384;                // une mesure 4/4
T.NTRACKS = 20;
T.NINS = 16;                // tranches de mixeur (hors sortie générale)

/* Teintures : couleurs des pistes. Toutes portent un texte foncé lisible. */
T.DYES = ['#e4573d', '#f0b429', '#4f9de0', '#58b88a', '#c48be0', '#f08a5d', '#3fbcc4', '#e87fa0', '#a7b84a', '#8f9bf0', '#d9a066', '#b9b4a8'];

/* ---------- utilitaires ---------- */
T.uid = () => Math.random().toString(36).slice(2, 9);
T.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
T.clone = o => JSON.parse(JSON.stringify(o));
T.el = (tag, props, ...kids) => {
  const e = document.createElement(tag);
  for (const k in props || {}) {
    const v = props[k];
    if (v != null && k.startsWith('aria-')) { e.setAttribute(k, String(v)); continue; }
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e && k !== 'list' && typeof v !== 'string') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
};
T.$ = s => document.querySelector(s);
T.icon = (n, size = 16) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('width', size); s.setAttribute('height', size); s.setAttribute('viewBox', '0 0 16 16');
  s.setAttribute('aria-hidden', 'true'); s.classList.add('ic');
  const u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  u.setAttribute('href', '#i-' + n); s.append(u);
  return s;
};
const NOTE = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const NOTE_EN = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
T.noteName = k => NOTE[((k % 12) + 12) % 12] + Math.floor(k / 12); // numérotation FL Studio : do central = C5
T.pitchNames = NOTE;
T.parseNote = s => { const m = /^([A-G])([#b]?)(-?\d)$/.exec(s); return NOTE_EN[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12; };
T.isBlack = k => [1, 3, 6, 8, 10].includes(((k % 12) + 12) % 12);
T.mtof = k => 440 * Math.pow(2, (k - 69) / 12);
T.db = g => g <= 0.0001 ? -Infinity : 20 * Math.log10(g);
T.ink = hex => { // encre lisible sur une couleur de fond
  const c = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * c[0] + .7152 * c[1] + .0722 * c[2] > .2 ? '#15132b' : '#ffffff';
};
T.fmtPos = t => { t = Math.max(0, t); return (Math.floor(t / T.BAR) + 1) + '.' + (Math.floor(t % T.BAR / T.PPQ) + 1) + '.' + (Math.floor(t % T.PPQ / T.STEP) + 1); };
T.tickSec = bpm => 60 / bpm / T.PPQ;

/* ---------- événements ---------- */
const subs = {};
T.on = (ev, fn) => { for (const e of ev.split(' ')) (subs[e] = subs[e] || []).push(fn); };
T.emit = (ev, data) => { for (const f of subs[ev] || []) f(data); };

/* ---------- définitions de paramètres ----------
   [clé, libellé, min, max, défaut, options] ; options : u unité, log échelle log, step, opts liste, tip aide */
const P = (k, label, min, max, def, o) => Object.assign({ k, label, min, max, def }, o);
const waves = ['Sinus', 'Triangle', 'Scie', 'Carré'];
const adsr = (a, d, s, r) => [
  P('a', 'Attaque', .001, 3, a, { u: 's', log: 1, g: 'Volume dans le temps', tip: 'Temps que met le son à apparaître.' }),
  P('d', 'Déclin', .01, 4, d, { u: 's', log: 1, g: 'Volume dans le temps', tip: 'Temps pour redescendre jusqu’au maintien.' }),
  P('s', 'Maintien', 0, 1, s, { u: '%', g: 'Volume dans le temps', tip: 'Niveau tant que la note est tenue.' }),
  P('r', 'Relâche', .005, 5, r, { u: 's', log: 1, g: 'Volume dans le temps', tip: 'Temps d’extinction après la fin de la note.' })];

T.GEN = {
  synth: {
    name: 'Synthé', desc: 'Deux oscillateurs, un filtre, un LFO : basses, nappes, leads.', params: [
      P('w1', 'Onde 1', 0, 3, 2, { opts: waves, g: 'Oscillateurs' }), P('o1', 'Octave 1', -3, 3, 0, { step: 1, g: 'Oscillateurs' }),
      P('w2', 'Onde 2', 0, 3, 2, { opts: waves, g: 'Oscillateurs' }), P('o2', 'Demi-tons 2', -24, 24, 0, { step: 1, g: 'Oscillateurs' }),
      P('mix', 'Mélange 1/2', 0, 1, .5, { u: '%', g: 'Oscillateurs' }), P('det', 'Désaccord', 0, 60, 12, { u: 'ct', g: 'Oscillateurs', tip: 'Épaissit le son en désaccordant les voix.' }),
      P('uni', 'Unisson', 1, 5, 1, { step: 1, g: 'Oscillateurs', tip: 'Nombre de voix empilées par oscillateur.' }), P('sub', 'Sous-basse', 0, 1, 0, { u: '%', g: 'Oscillateurs' }),
      P('noi', 'Bruit', 0, 1, 0, { u: '%', g: 'Oscillateurs' }),
      P('ft', 'Type', 0, 2, 0, { opts: ['Passe-bas', 'Passe-haut', 'Passe-bande'], g: 'Filtre' }), P('cut', 'Coupure', 30, 18000, 4000, { u: 'Hz', log: 1, g: 'Filtre', auto: 1, tip: 'Assombrit ou ouvre le son. À automatiser pour les montées.' }),
      P('res', 'Résonance', 0, 24, 2, { g: 'Filtre' }), P('fe', 'Enveloppe', -4, 6, 1, { u: 'oct', g: 'Filtre', tip: 'De combien l’enveloppe ouvre le filtre.' }),
      P('fa', 'Attaque', .001, 3, .005, { u: 's', log: 1, g: 'Filtre' }), P('fd', 'Déclin', .01, 4, .3, { u: 's', log: 1, g: 'Filtre' }),
      ...adsr(.005, .3, .7, .2),
      P('lt', 'Cible', 0, 3, 0, { opts: ['Aucune', 'Hauteur', 'Filtre', 'Volume'], g: 'LFO' }), P('lr', 'Vitesse', .1, 16, 4, { u: 'Hz', log: 1, g: 'LFO' }), P('la', 'Profondeur', 0, 1, .2, { u: '%', g: 'LFO' }),
      P('mono', 'Jeu', 0, 1, 0, { opts: ['Polyphonique', 'Mono glissé'], g: 'Jeu' }), P('gl', 'Glissé', .005, .6, .06, { u: 's', log: 1, g: 'Jeu' })]
  },
  fm: {
    name: 'Cloches FM', desc: 'Piano électrique, cloches, marimba, orgues percussifs.', params: [
      P('ra', 'Rapport', .25, 14, 2, { step: .25, g: 'Modulation', tip: 'Rapport entre les deux opérateurs : entier = harmonique, sinon métallique.' }), P('ix', 'Brillance', 0, 12, 3, { g: 'Modulation', auto: 0 }),
      P('md', 'Déclin', .01, 4, .5, { u: 's', log: 1, g: 'Modulation' }), P('ms', 'Reste', 0, 1, .1, { u: '%', g: 'Modulation' }),
      P('ra2', 'Rapport 2', .25, 16, 7, { step: .25, g: 'Frappe' }), P('ix2', 'Force', 0, 8, .6, { g: 'Frappe' }), P('md2', 'Durée', .005, 1, .06, { u: 's', log: 1, g: 'Frappe' }),
      ...adsr(.002, 1.4, .0, .3), P('vib', 'Trémolo', 0, 1, 0, { u: '%', g: 'Jeu' })]
  },
  pluck: {
    name: 'Cordes pincées', desc: 'Corde modélisée : guitare, kora, harpe, basse slappée.', params: [
      P('dc', 'Tenue', .2, 8, 3, { u: 's', log: 1, g: 'Corde', tip: 'Durée de vibration de la corde.' }), P('br', 'Brillance', .05, 1, .6, { u: '%', g: 'Corde' }),
      P('po', 'Position', .02, .5, .18, { g: 'Corde', tip: 'Endroit où la corde est pincée : près du chevalet = nasal.' }), P('bo', 'Caisse', 0, 1, .4, { u: '%', g: 'Corde' }),
      P('r', 'Relâche', .01, 4, .35, { u: 's', log: 1, g: 'Jeu' })]
  },
  drum: {
    name: 'Percussion', desc: 'Percussions synthétisées et modelables, une frappe par note.', params: [
      P('kind', 'Modèle', 0, 14, 0, { opts: ['Kick', 'Kick 808', 'Caisse claire', 'Clap', 'Charley fermé', 'Charley ouvert', 'Rimshot', 'Tom', 'Conga', 'Shaker', 'Cloche', 'Crash', 'Ride', 'Log drum', 'Claquement'], g: 'Frappe' }),
      P('tu', 'Hauteur', -24, 24, 0, { u: 'dt', step: 1, g: 'Frappe' }), P('dc', 'Longueur', .1, 3, 1, { u: '×', log: 1, g: 'Frappe' }),
      P('to', 'Timbre', 0, 1, .5, { u: '%', g: 'Frappe' }), P('sn', 'Claquant', 0, 1, .5, { u: '%', g: 'Frappe' }), P('dr', 'Saturation', 0, 1, .15, { u: '%', g: 'Frappe' }),
      P('cg', 'Coupe-groupe', 0, 4, 0, { step: 1, g: 'Jeu', tip: 'Deux percussions du même groupe s’interrompent (charley fermé et ouvert).' }), P('gate', 'Durée', 0, 1, 0, { opts: ['Son entier', 'Suit la note'], g: 'Jeu' })]
  },
  sampler: {
    name: 'Échantillon', desc: 'Votre son, joué à toutes les hauteurs.', params: [
      P('root', 'Note d’origine', 24, 96, 60, { step: 1, note: 1, g: 'Échantillon' }), P('tu', 'Hauteur', -24, 24, 0, { u: 'dt', step: 1, g: 'Échantillon' }),
      P('st', 'Début', 0, .99, 0, { u: '%', g: 'Échantillon' }), P('en', 'Fin', .01, 1, 1, { u: '%', g: 'Échantillon' }),
      P('rev', 'Sens', 0, 1, 0, { opts: ['Normal', 'À l’envers'], g: 'Échantillon' }), P('lp', 'Boucle', 0, 1, 0, { opts: ['Non', 'Oui'], g: 'Échantillon' }),
      P('str', 'Étirement', .5, 2, 1, { u: '×', log: 1, g: 'Échantillon', tip: 'Allonge ou raccourcit sans changer la hauteur.' }),
      P('gate', 'Durée', 0, 1, 0, { opts: ['Son entier', 'Suit la note'], g: 'Jeu' }), P('cg', 'Coupe-groupe', 0, 4, 0, { step: 1, g: 'Jeu' }),
      P('a', 'Attaque', .001, 2, .001, { u: 's', log: 1, g: 'Jeu' }), P('r', 'Relâche', .005, 4, .05, { u: 's', log: 1, g: 'Jeu' }),
      P('cut', 'Coupure', 60, 20000, 20000, { u: 'Hz', log: 1, g: 'Jeu', auto: 1 })]
  }
};

T.FX = {
  eq: {
    name: 'Égaliseur', desc: 'Trois bandes et un coupe-bas.', params: [
      P('hp', 'Coupe-bas', 10, 1000, 10, { u: 'Hz', log: 1 }), P('lg', 'Graves', -18, 18, 0, { u: 'dB' }), P('lf', 'Fréq. graves', 40, 500, 120, { u: 'Hz', log: 1 }),
      P('mg', 'Médiums', -18, 18, 0, { u: 'dB' }), P('mf', 'Fréq. médiums', 200, 8000, 1200, { u: 'Hz', log: 1 }), P('mq', 'Largeur', .3, 6, 1, {}),
      P('hg', 'Aigus', -18, 18, 0, { u: 'dB' }), P('hf', 'Fréq. aigus', 1500, 16000, 7000, { u: 'Hz', log: 1 })]
  },
  filter: { name: 'Filtre', desc: 'Pour les montées et les effets de radio.', params: [P('t', 'Type', 0, 2, 0, { opts: ['Passe-bas', 'Passe-haut', 'Passe-bande'] }), P('f', 'Coupure', 30, 18000, 18000, { u: 'Hz', log: 1 }), P('q', 'Résonance', 0, 20, 1, {})] },
  comp: { name: 'Compresseur', desc: 'Resserre les écarts de niveau.', params: [P('th', 'Seuil', -50, 0, -18, { u: 'dB' }), P('ra', 'Taux', 1, 20, 4, { u: ':1' }), P('at', 'Attaque', .001, .3, .01, { u: 's', log: 1 }), P('re', 'Relâche', .02, 1, .15, { u: 's', log: 1 }), P('g', 'Gain', 0, 18, 2, { u: 'dB' })] },
  pump: { name: 'Pompe', desc: 'Le son s’efface à chaque frappe d’une autre piste (sidechain).', params: [P('src', 'Déclencheur', 0, 0, 0, { chan: 1 }), P('dep', 'Profondeur', 0, 1, .7, { u: '%' }), P('re', 'Retour', .04, .8, .22, { u: 's', log: 1 })] },
  rev: { name: 'Réverbe', desc: 'Place le son dans une pièce ou une salle.', params: [P('sz', 'Taille', .2, 7, 1.8, { u: 's', log: 1 }), P('dp', 'Douceur', 0, 1, .5, { u: '%' }), P('pd', 'Pré-délai', 0, .12, .012, { u: 's' }), P('lo', 'Coupe-bas', 20, 800, 180, { u: 'Hz', log: 1 }), P('mx', 'Dosage', 0, 1, .25, { u: '%' })] },
  del: { name: 'Écho', desc: 'Répétitions calées au tempo.', params: [P('t', 'Temps', 0, 7, 3, { opts: ['1/32', '1/16', '1/8 triolet', '1/8', '1/8 pointé', '1/4', '1/4 pointé', '1/2'] }), P('fb', 'Répétitions', 0, .92, .4, { u: '%' }), P('to', 'Douceur', 500, 16000, 5000, { u: 'Hz', log: 1 }), P('pp', 'Ping-pong', 0, 1, 1, { opts: ['Non', 'Oui'] }), P('mx', 'Dosage', 0, 1, .25, { u: '%' })] },
  dist: { name: 'Saturation', desc: 'De la chaleur à la distorsion.', params: [P('m', 'Modèle', 0, 3, 0, { opts: ['Bande', 'Lampe', 'Dure', 'Pliée'] }), P('dr', 'Poussée', 0, 1, .3, { u: '%' }), P('to', 'Douceur', 500, 18000, 12000, { u: 'Hz', log: 1 }), P('mx', 'Dosage', 0, 1, 1, { u: '%' })] },
  cho: { name: 'Chorus', desc: 'Élargit et fait onduler.', params: [P('ra', 'Vitesse', .05, 6, .7, { u: 'Hz', log: 1 }), P('de', 'Profondeur', 0, 1, .4, { u: '%' }), P('mx', 'Dosage', 0, 1, .4, { u: '%' })] },
  pha: { name: 'Phaser', desc: 'Balayage tournant.', params: [P('ra', 'Vitesse', .03, 6, .35, { u: 'Hz', log: 1 }), P('de', 'Profondeur', 0, 1, .6, { u: '%' }), P('fb', 'Retour', 0, .85, .4, { u: '%' }), P('mx', 'Dosage', 0, 1, .5, { u: '%' })] },
  crush: { name: 'Bitcrush', desc: 'Grain numérique des vieilles machines.', params: [P('b', 'Bits', 2, 12, 7, { step: 1 }), P('to', 'Douceur', 500, 18000, 8000, { u: 'Hz', log: 1 }), P('mx', 'Dosage', 0, 1, .6, { u: '%' })] },
  wide: { name: 'Largeur', desc: 'Resserre au centre ou élargit la stéréo.', params: [P('w', 'Largeur', 0, 2, 1.3, { u: '×' })] },
  lim: { name: 'Limiteur', desc: 'Monte le volume sans dépasser.', params: [P('g', 'Poussée', 0, 18, 3, { u: 'dB' }), P('c', 'Plafond', -6, 0, -1.4, { u: 'dB' })] }
};
T.defaults = defs => { const o = {}; for (const p of defs) o[p.k] = p.def; return o; };
T.fmtVal = (p, v) => {
  if (p.chan) { const c = T.p && T.p.channels.find(c => c.id === v); return c ? c.name : 'Aucun'; }
  if (p.opts) return p.opts[Math.round(v)] || '';
  if (p.note) return T.noteName(Math.round(v));
  if (p.u === '%') return Math.round(v * 100) + ' %';
  if (p.u === 'Hz') return v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 0 : 1).replace('.', ',') + ' kHz' : (v < 20 ? v.toFixed(1).replace('.', ',') : Math.round(v)) + ' Hz';
  if (p.u === 's') return v < 1 ? Math.round(v * 1000) + ' ms' : v.toFixed(2).replace('.', ',') + ' s';
  const n = p.step && p.step >= 1 ? Math.round(v) : +v.toFixed(Math.abs(v) >= 10 ? 1 : 2);
  return (n > 0 && p.min < 0 ? '+' : '') + String(n).replace('.', ',') + (p.u ? ' ' + p.u : '');
};
T.toNorm = (p, v) => p.log ? Math.log(v / p.min) / Math.log(p.max / p.min) : (v - p.min) / (p.max - p.min || 1);
T.fromNorm = (p, n) => {
  n = T.clamp(n, 0, 1);
  let v = p.log ? p.min * Math.pow(p.max / p.min, n) : p.min + n * (p.max - p.min);
  if (p.opts) v = Math.round(v); else if (p.step) v = Math.round(v / p.step) * p.step;
  return v;
};

/* ---------- modèle ---------- */
T.newChannel = (type, name, params, extra) => Object.assign({
  id: T.uid(), name, type, color: T.DYES[0], ins: 0, vol: .8, pan: 0, mute: false, solo: false,
  p: Object.assign(T.defaults(T.GEN[type].params), params)
}, extra);
T.newPattern = (name, bars = 1, color) => ({ id: T.uid(), name, color: color || T.DYES[Math.floor(Math.random() * 11)], len: bars * T.BAR, notes: {} });
T.newInsert = i => ({ name: i ? 'Piste ' + i : 'Sortie', vol: i ? .8 : .85, pan: 0, mute: false, solo: false, out: 0, send: { to: 0, amt: 0 }, fx: [] });
T.newFx = type => ({ id: T.uid(), type, on: true, p: T.defaults(T.FX[type].params) });
T.newProject = () => ({
  v: 1, id: T.uid(), name: 'Sans titre', bpm: 120, swing: 0, key: 0, scale: 'minor',
  channels: [], patterns: [T.newPattern('Motif 1', 1, T.DYES[2])],
  tracks: Array.from({ length: T.NTRACKS }, () => ({ name: '', mute: false })),
  clips: [], autos: [], ins: Array.from({ length: T.NINS + 1 }, (_, i) => T.newInsert(i)), loop: null
});
/* Rend un projet lisible même s'il vient d'une version antérieure ou d'un fichier abîmé. */
T.fixProject = p => {
  const base = T.newProject(), o = Object.assign(base, p);
  if (!Array.isArray(o.patterns) || !o.patterns.length) o.patterns = [T.newPattern('Motif 1')];
  o.bpm = T.clamp(+o.bpm || 120, 40, 240); o.swing = T.clamp(+o.swing || 0, 0, 1);
  o.channels = (o.channels || []).filter(c => T.GEN[c.type]);
  for (const c of o.channels) { c.p = Object.assign(T.defaults(T.GEN[c.type].params), c.p); c.ins = T.clamp(c.ins | 0, 0, T.NINS); }
  o.ins = Array.from({ length: T.NINS + 1 }, (_, i) => Object.assign(T.newInsert(i), (o.ins || [])[i]));
  for (const s of o.ins) { s.fx = (s.fx || []).filter(f => T.FX[f.type]); for (const f of s.fx) { f.id = f.id || T.uid(); f.p = Object.assign(T.defaults(T.FX[f.type].params), f.p); } }
  o.tracks = Array.from({ length: T.NTRACKS }, (_, i) => Object.assign({ name: '', mute: false }, (o.tracks || [])[i]));
  for (const q of o.patterns) { q.notes = q.notes || {}; q.len = Math.max(T.BAR, q.len | 0); }
  const ok = { pat: id => o.patterns.some(x => x.id === id), audio: id => o.channels.some(x => x.id === id), auto: id => (o.autos || []).some(x => x.id === id) };
  o.autos = o.autos || []; o.clips = (o.clips || []).filter(c => ok[c.type] && ok[c.type](c.ref) && c.track < T.NTRACKS);
  return o;
};

/* État de l'interface (non enregistré dans le projet) */
T.p = null;
T.samples = new Map();        // id → {id, name, buf: AudioBuffer, data: ArrayBuffer d'origine}
T.ui = { pat: null, ch: null, ins: 0, view: 'rack', snap: 24, mode: 'pattern', auto: null, keys: true, metro: false, rec: false, chord: 'none', ghost: true };
T.pat = () => T.p.patterns.find(x => x.id === T.ui.pat) || T.p.patterns[0];
T.ch = id => T.p.channels.find(x => x.id === (id || T.ui.ch));
T.songLen = () => T.p.clips.reduce((m, c) => Math.max(m, c.start + c.len), 0);
T.notesOf = (pat, ch) => pat.notes[ch] || (pat.notes[ch] = []);
T.linked = i => T.p.channels.filter(c => c.ins === i);
/* Une seule identité par son : le mixeur reprend le nom et la couleur de la piste reliée. */
T.insName = i => { if (!i) return 'Sortie'; const l = T.linked(i); return T.p.ins[i].custom || (l.length === 1 ? l[0].name : l.length ? l[0].name + ' +' + (l.length - 1) : 'Piste ' + i); };
T.insColor = i => { const l = T.linked(i); return i && l.length ? l[0].color : '#9a97b8'; };
T.freeInsert = () => { for (let i = 1; i <= T.NINS; i++) if (!T.linked(i).length && !T.p.ins[i].fx.length && !T.p.ins.some(s => s.out === i || s.send.to === i)) return i; return T.NINS; };

/* ---------- historique ---------- */
const H = { past: [], future: [], last: null };
T.commit = (what = 'change') => {
  const s = JSON.stringify(T.p);
  if (s === H.last) return;
  if (H.last) { H.past.push(H.last); if (H.past.length > 100) H.past.shift(); }
  H.last = s; H.future.length = 0;
  T.emit('project', what); T.emit('dirty');
};
T.resetHistory = () => { H.past.length = H.future.length = 0; H.last = JSON.stringify(T.p); };
const step = (from, to) => {
  if (!from.length) return false;
  to.push(H.last); H.last = from.pop();
  T.p = JSON.parse(H.last); T.emit('project', 'undo'); T.emit('dirty');
  return true;
};
T.undo = () => step(H.past, H.future);
T.redo = () => step(H.future, H.past);
T.canUndo = () => H.past.length > 0;
T.canRedo = () => H.future.length > 0;

/* ---------- stockage local (IndexedDB) ---------- */
let dbp;
const idb = () => dbp = dbp || new Promise((ok, no) => {
  const r = indexedDB.open('trame', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('projects', { keyPath: 'id' }); r.result.createObjectStore('samples', { keyPath: 'id' }); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const tx = async (store, mode, fn) => {
  const d = await idb();
  return new Promise((ok, no) => { const t = d.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => ok(q && q.result); t.onerror = () => no(t.error); });
};
T.store = {
  save: rec => tx('projects', 'readwrite', s => s.put(rec)), get: id => tx('projects', 'readonly', s => s.get(id)),
  all: () => tx('projects', 'readonly', s => s.getAll()), del: id => tx('projects', 'readwrite', s => s.delete(id)),
  putSample: s => tx('samples', 'readwrite', o => o.put({ id: s.id, name: s.name, data: s.data })), getSample: id => tx('samples', 'readonly', o => o.get(id))
};
T.b64 = buf => { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode.apply(null, a.subarray(i, i + 32768)); return btoa(s); };
T.unb64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
