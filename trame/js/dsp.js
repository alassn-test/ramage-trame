/* Trame — traitement du signal : percussions, cordes, réverbe, étirement, fichiers WAV / MIDI / ZIP.
   Fonctions pures : elles prennent des nombres et rendent des tableaux. */
'use strict';
{
  const D = T.dsp = {}, TAU = Math.PI * 2;
  /* Bruit reproductible : le même réglage donne toujours le même son, à l'écoute comme à l'export. */
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  D.rng = rng;
  const svf = (sr, f, q) => { // filtre à variables d'état : [bas, bande, haut]
    let a = 0, b = 0; const g = Math.tan(Math.PI * Math.min(f, sr * .45) / sr), k = 1 / q, a1 = 1 / (1 + g * (g + k));
    const o = [0, 0, 0];
    return x => { const v1 = a1 * (a + g * (x - b)), v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; o[0] = v2; o[1] = v1 * k; o[2] = x - k * v1 - v2; return o; };
  };

  /* ---------- percussions ---------- */
  D.drum = (sr, p) => {
    const kind = Math.round(p.kind), pit = Math.pow(2, p.tu / 12), dc = p.dc, to = p.to, sn = p.sn, r = rng(kind * 977 + 13), nz = () => r() * 2 - 1;
    const base = [.55, 1.9, .42, .45, .13, .6, .12, .6, .45, .16, .5, 2.4, 1.6, 1.1, .3][kind];
    const n = Math.ceil(sr * Math.min(6, base * dc * 1.25 + .03)), out = new Float32Array(n);
    const E = (t, d) => Math.exp(-t / d);
    let ph = 0, ph2 = 0;
    const tone = (t, f0, f1, d) => { ph += TAU * (f1 + (f0 - f1) * E(t, d)) * pit / sr; return Math.sin(ph); };
    const metal = [205.3, 304.4, 369.6, 522.7, 540, 800], mp = metal.map((_, i) => i * .7);
    const metalic = m => { let s = 0; for (let i = 0; i < 6; i++) { mp[i] += metal[i] * m * pit / sr; mp[i] -= Math.floor(mp[i]); s += mp[i] < .5 ? 1 : -1; } return s / 6; };
    let fA, fB, fC;
    switch (kind) {
      case 0: fA = svf(sr, 3500, .7); for (let i = 0; i < n; i++) { const t = i / sr; out[i] = tone(t, 170 + to * 230, 47, .022 + to * .018) * E(t, .17 * dc) * Math.min(1, t * 900) + fA(nz())[0] * E(t, .0035) * sn * .7; } break;
      case 1: for (let i = 0; i < n; i++) { const t = i / sr; out[i] = tone(t, 90 + to * 160, 32.703, .016 + sn * .025) * E(t, .62 * dc) * Math.min(1, t * 700) + nz() * E(t, .002) * sn * .15; } break; // racine Do1
      case 2: fA = svf(sr, 1100 + to * 1500, .6); fB = svf(sr, 7500, .7); for (let i = 0; i < n; i++) { const t = i / sr; ph += TAU * (182 + 90 * E(t, .012)) * pit / sr; ph2 += TAU * 331 * pit / sr; const w = nz(); out[i] = (Math.sin(ph) * .75 + Math.sin(ph2) * .35) * E(t, .075 * dc) * (1.15 - sn * .5) + fB(fA(w)[2])[0] * E(t, .11 * dc) * (.35 + sn * .85); } break;
      case 3: fA = svf(sr, 1150 + to * 900, 1.3); fB = svf(sr, 700, .7); for (let i = 0; i < n; i++) { const t = i / sr; let e = 0; for (const o of [0, .011, .021]) if (t >= o) e = Math.max(e, E(t - o, .0045)); const tail = t > .029 ? E(t - .029, (.06 + sn * .06) * dc) * .85 : 0; const w = nz(), a = fA(w); out[i] = fB(a[1] * 1.6 + a[2] * .16)[2] * Math.max(e, tail) * 1.7; } break;
      case 4: case 5: { fA = svf(sr, 7200 + to * 1800, .8); const d = kind === 4 ? .03 : .21; for (let i = 0; i < n; i++) { const t = i / sr, s = metalic(1.45 + to * .3) * (.75) + nz() * (.25 + sn * .45); out[i] = fA(s)[2] * E(t, d * dc) * Math.min(1, t * 3000) * .95; } break; }
      case 6: fA = svf(sr, 1700, 2.5); for (let i = 0; i < n; i++) { const t = i / sr; ph += TAU * 1650 * pit / sr; ph2 += TAU * (480 + to * 200) * pit / sr; out[i] = (Math.sin(ph) * .6 + Math.sin(ph2) * .6) * E(t, .013 * dc) + fA(nz())[1] * E(t, .01) * sn; } break;
      case 7: for (let i = 0; i < n; i++) { const t = i / sr; out[i] = tone(t, 190 + to * 60, 105, .05) * E(t, .19 * dc) + nz() * E(t, .006) * sn * .3; } break;
      case 8: fA = svf(sr, 2100, 1.2); for (let i = 0; i < n; i++) { const t = i / sr; ph2 += TAU * 512 * pit / sr; out[i] = tone(t, 262 + to * 90, 235, .012) * E(t, .13 * dc) * Math.min(1, t * 1500) + Math.sin(ph2) * E(t, .025) * .28 + fA(nz())[1] * E(t, .008) * sn * .9; } break;
      case 9: fA = svf(sr, 5200 + to * 2500, 1.1); for (let i = 0; i < n; i++) { const t = i / sr, e = t < .028 ? t / .028 : E(t - .028, (.018 + sn * .03) * dc); out[i] = fA(nz())[2] * e * .75; } break;
      case 10: fA = svf(sr, 900 + to * 900, 1.2); for (let i = 0; i < n; i++) { const t = i / sr; ph += 562 * pit / sr; ph2 += 845 * pit / sr; const s = (ph % 1 < .5 ? 1 : -1) + (ph2 % 1 < .5 ? 1 : -1); out[i] = fA(s * .5)[1] * (E(t, .02) * .7 + E(t, .13 * dc) * .6) * 1.5; } break;
      case 11: case 12: { fA = svf(sr, kind === 11 ? 3800 : 5600, .7); fC = svf(sr, 3300 * pit, 5); const d = kind === 11 ? .65 : .42; for (let i = 0; i < n; i++) { const t = i / sr, s = metalic(1.9 + to * .5) * .55 + nz() * (kind === 11 ? .75 : .2); out[i] = fA(s)[2] * (E(t, d * dc) * .8 + E(t, .03) * .45) + (kind === 12 ? fC(metalic(1))[1] * E(t, .22) * .5 : 0); } break; }
      case 13: for (let i = 0; i < n; i++) { const t = i / sr; ph += TAU * (65.406 + 85 * E(t, .012 + to * .012)) * pit / sr; const m = Math.sin(ph * 2 + .3) * (.35 + to) * E(t, .07); out[i] = Math.sin(ph + m * 1.7) * E(t, .3 * dc) * Math.min(1, t * 900) + Math.sin(ph * 4.02) * E(t, .02) * sn * .4; } break; // racine Do2
      case 14: fA = svf(sr, 1900 + to * 1200, 3.2); for (let i = 0; i < n; i++) { const t = i / sr; out[i] = fA(nz())[1] * (E(t, .004) + (t > .008 ? E(t - .008, .022 * dc) * 1.1 : 0)) * 2.2; } break;
    }
    if (p.dr > 0) { const g = 1 + p.dr * 9, k = 1 / Math.tanh(g * .8); for (let i = 0; i < n; i++) out[i] = Math.tanh(out[i] * g * .8) * k * (1 - p.dr * .25); }
    let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(out[i]));
    const g = .92 / (pk || 1), fade = Math.min(n, Math.round(sr * .012));
    for (let i = 0; i < n; i++) out[i] *= g * (i > n - fade ? (n - i) / fade : 1);
    return out;
  };
  /* Note écrite → rapport de vitesse. Les 808 et log drums sont accordés sur Do. */
  D.drumRatio = k => Math.pow(2, (k - 60) / 12);

  /* ---------- corde pincée (Karplus-Strong accordé) ---------- */
  D.pluck = (sr, f, p) => {
    const dur = Math.min(8, p.dc * 1.15 + .1), n = Math.ceil(sr * dur), out = new Float32Array(n), r = rng(Math.round(f * 100));
    const damp = 1 - p.br * .93, period = sr / f - damp * .5, N = Math.floor(period - .5), frac = period - N, ap = (1 - frac) / (1 + frac);
    const g = Math.pow(10, -3 / (f * p.dc)), line = new Float32Array(N);
    /* Attaque plus sombre dans le grave : une corde de basse n'a pas l'éclat d'une corde de kora. */
    const ex0 = svf(sr, Math.min(sr * .4, f * (2.5 + p.br * p.br * 70)), .6);
    for (let i = 0; i < N * 3; i++) { const y = ex0(r() * 2 - 1)[0]; if (i >= N * 2) line[i - N * 2] = y; }
    const pos = Math.max(1, Math.round(N * p.po)), ex = line.slice(); let mean = 0;
    for (let i = 0; i < N; i++) { line[i] = ex[i] - ex[(i - pos + N) % N]; mean += line[i]; }
    for (let i = 0; i < N; i++) line[i] -= mean / N;
    let i0 = 0, prev = 0, ax = 0, ay = 0;
    const b1 = svf(sr, 115, 3), b2 = svf(sr, 235, 3.5), b3 = svf(sr, 430, 2.5);
    for (let i = 0; i < n; i++) {
      const x = line[i0], s = (1 - damp * .5) * x + damp * .5 * prev; prev = x;
      const y = ap * s + ax - ap * ay; ax = s; ay = y;
      line[i0] = y * g; i0 = (i0 + 1) % N;
      out[i] = x + (p.bo ? (b1(x)[1] * .9 + b2(x)[1] * .7 + b3(x)[1] * .4) * p.bo * 1.6 : 0);
    }
    let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(out[i]));
    const k = .85 / (pk || 1), fade = Math.round(sr * .04);
    for (let i = 0; i < n; i++) out[i] *= k * Math.min(1, i / 24) * (i > n - fade ? (n - i) / fade : 1);
    return out;
  };

  /* ---------- réponse de salle ---------- */
  D.impulse = (sr, size, damp) => {
    const n = Math.ceil(sr * size), chans = [new Float32Array(n), new Float32Array(n)];
    chans.forEach((c, k) => {
      const r = rng(71 + k * 31); let lp = 0, e = 0;
      for (let i = 0; i < n; i++) {
        const t = i / n, a = 1 - damp * (.45 + .5 * t); lp += a * ((r() * 2 - 1) - lp);
        c[i] = lp * Math.pow(10, -3 * t) * Math.min(1, i / (sr * .004)); e += c[i] * c[i];
      }
      const early = [.0113, .0191, .0277, .0367, .0431, .0579]; early.forEach((t, j) => { const i = Math.round((t + k * .0023) * sr * Math.min(1, size / 1.5)); if (i < n) c[i] += (j % 2 ? -1 : 1) * .5 * Math.pow(.8, j); });
      const g = 1 / Math.sqrt(e || 1) * 1.15; for (let i = 0; i < n; i++) c[i] *= g;
    });
    return chans;
  };
  D.curve = (mode, amt) => {
    const n = 2049, c = new Float32Array(n), g = 1 + amt * amt * 40;
    for (let i = 0; i < n; i++) {
      const x = i / (n - 1) * 2 - 1; let y;
      if (mode === 0) y = Math.tanh(x * g) / Math.tanh(Math.max(1, g * .75));
      else if (mode === 1) y = (Math.tanh(x * g + .35) - Math.tanh(.35)) / (Math.tanh(g * .8 + .35) || 1);
      else if (mode === 2) y = T.clamp(x * g, -1, 1) * .8;
      else y = Math.sin(x * (1 + amt * 9) * 1.3) * .85;
      c[i] = T.clamp(y, -1, 1);
    }
    return c;
  };
  D.crushCurve = bits => { const n = 4097, c = new Float32Array(n), q = Math.pow(2, bits - 1); for (let i = 0; i < n; i++) c[i] = Math.round((i / (n - 1) * 2 - 1) * q) / q; return c; };

  /* ---------- étirement temporel (WSOLA) : change la durée, pas la hauteur ---------- */
  D.stretch = (chans, sr, ratio) => {
    const win = Math.round(sr * .06), hop = win >> 1, seek = Math.round(sr * .012), n = chans[0].length, outN = Math.round(n * ratio), w = new Float32Array(win);
    for (let i = 0; i < win; i++) w[i] = .5 - .5 * Math.cos(TAU * i / win);
    const out = chans.map(() => new Float32Array(outN + win)), a = chans[0]; let prev = 0;
    for (let o = 0; o < outN; o += hop) {
      const want = Math.round(o / ratio); let best = want;
      if (o) {
        const tgt = prev + hop; let bs = -Infinity;
        for (let s = -seek; s <= seek; s += 4) { const q = want + s; if (q < 0 || q + hop >= n || tgt + hop >= n) continue; let c = 0; for (let i = 0; i < hop; i += 6) c += a[q + i] * a[tgt + i]; if (c > bs) { bs = c; best = q; } }
      }
      chans.forEach((c, k) => { for (let i = 0; i < win; i++) { const v = c[best + i]; if (v) out[k][o + i] += v * (o === 0 && i < hop ? 1 : w[i]); } });
      prev = best;
    }
    return out.map(c => c.subarray(0, outN));
  };
  /* Estimation du tempo d'une boucle : on suppose un nombre entier de mesures et un tempo entre 70 et 180. */
  D.guessBpm = dur => { let best = 120, d = 1e9; for (const bars of [1, 2, 4, 8, 16]) { const b = bars * 240 / dur; if (b >= 70 && b <= 180 && Math.abs(b - 115) < d) { d = Math.abs(b - 115); best = b; } } return best; };

  /* ---------- WAV ---------- */
  D.wav = (chans, sr, bits = 16) => {
    const nc = chans.length, n = chans[0].length, bp = bits / 8, size = n * nc * bp, v = new DataView(new ArrayBuffer(44 + size));
    const s = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
    s(0, 'RIFF'); v.setUint32(4, 36 + size, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, nc, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * nc * bp, true); v.setUint16(32, nc * bp, true); v.setUint16(34, bits, true); s(36, 'data'); v.setUint32(40, size, true);
    let o = 44;
    for (let i = 0; i < n; i++) for (let c = 0; c < nc; c++) {
      const x = T.clamp(chans[c][i], -1, 1);
      if (bits === 16) { v.setInt16(o, Math.round(T.clamp(x * 32767 + (Math.random() - Math.random()) * .5, -32768, 32767)), true); o += 2; }
      else { const q = Math.round(x * 8388607); v.setUint8(o, q & 255); v.setUint8(o + 1, q >> 8 & 255); v.setUint8(o + 2, q >> 16 & 255); o += 3; }
    }
    return v.buffer;
  };

  /* ---------- MIDI ---------- */
  const vlq = n => { const b = [n & 127]; while (n >>= 7) b.unshift(n & 127 | 128); return b; };
  const str = s => [...new TextEncoder().encode(s)];
  D.midi = (bpm, tracks) => { // tracks : [{name, notes:[{t,d,k,v}]}]
    const u32 = n => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255], out = [...str('MThd'), ...u32(6), 0, 1, 0, tracks.length + 1, 0, T.PPQ];
    const chunk = b => out.push(...str('MTrk'), ...u32(b.length), ...b), us = Math.round(6e7 / bpm);
    chunk([0, 255, 81, 3, us >> 16 & 255, us >> 8 & 255, us & 255, 0, 255, 88, 4, 4, 2, 24, 8, 0, 255, 47, 0]);
    tracks.forEach((tr, i) => {
      const nm = str(tr.name).slice(0, 100), b = [0, 255, 3, nm.length, ...nm], ch = tr.drum ? 9 : (i % 16 === 9 ? 10 : i % 16), ev = [];
      for (const n of tr.notes) { const k = T.clamp(n.k, 0, 127); ev.push([Math.round(n.t), 1, 144 | ch, k, T.clamp(Math.round(n.v * 127), 1, 127)], [Math.round(n.t + n.d), 0, 128 | ch, k, 0]); }
      ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]); let last = 0;
      for (const e of ev) { for (const x of vlq(e[0] - last)) b.push(x); b.push(e[2], e[3], e[4]); last = e[0]; }
      b.push(0, 255, 47, 0); chunk(b);
    });
    return new Uint8Array(out).buffer;
  };
  D.readMidi = buf => {
    const v = new DataView(buf), tracks = []; let o = 0, bpm = null;
    const tag = () => { const s = String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3)); o += 4; return s; };
    if (tag() !== 'MThd') throw new Error('Ce fichier n’est pas un fichier MIDI.');
    const hl = v.getUint32(o); const nt = v.getUint16(o + 6), div = v.getUint16(o + 8); o += 4 + hl;
    const k = T.PPQ / (div & 0x8000 ? 480 : div);
    for (let i = 0; i < nt && o < v.byteLength - 8; i++) {
      const id = tag(), len = v.getUint32(o); o += 4; const end = o + len; if (id !== 'MTrk') { o = end; continue; }
      let t = 0, st = 0, name = ''; const on = {}, notes = [];
      const vl = () => { let n = 0, b; do { b = v.getUint8(o++); n = n << 7 | b & 127; } while (b & 128); return n; };
      while (o < end) {
        t += vl(); let b = v.getUint8(o); if (b & 128) { st = b; o++; }
        if (st === 255) { const ty = v.getUint8(o++), l = vl(); if (ty === 81 && !bpm) bpm = 6e7 / (v.getUint8(o) << 16 | v.getUint8(o + 1) << 8 | v.getUint8(o + 2)); if (ty === 3) name = new TextDecoder().decode(new Uint8Array(buf, o, l)); o += l; continue; }
        if (st === 240 || st === 247) { o += vl(); continue; }
        const hi = st & 240, d1 = v.getUint8(o++), d2 = hi === 192 || hi === 208 ? 0 : v.getUint8(o++), key = (st & 15) * 128 + d1;
        if (hi === 144 && d2) on[key] = { t, v: d2 / 127, ch: st & 15 };
        else if ((hi === 128 || hi === 144) && on[key]) { const s = on[key]; notes.push({ t: Math.round(s.t * k), d: Math.max(6, Math.round((t - s.t) * k)), k: d1, v: s.v, ch: s.ch }); delete on[key]; }
      }
      o = end; if (notes.length) tracks.push({ name, notes });
    }
    return { bpm, tracks };
  };

  /* ---------- ZIP sans compression (pour livrer WAV et MIDI) ---------- */
  const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
  D.crc = a => { let c = ~0; for (let i = 0; i < a.length; i++) c = crcT[(c ^ a[i]) & 255] ^ c >>> 8; return ~c >>> 0; };
  D.zip = files => { // [{name, data:ArrayBuffer}]
    const parts = [], dir = []; let off = 0;
    const now = new Date(), tm = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1, dt = now.getFullYear() - 1980 << 9 | now.getMonth() + 1 << 5 | now.getDate();
    for (const f of files) {
      const nm = new Uint8Array(str(f.name)), d = new Uint8Array(f.data), crc = D.crc(d);
      const head = (sig, extra) => { const v = new DataView(new ArrayBuffer(sig === 0x04034b50 ? 30 : 46)); let o = 0; const w = (n, s) => { s === 4 ? v.setUint32(o, n, true) : v.setUint16(o, n, true); o += s; }; w(sig, 4); if (extra) w(20, 2); w(20, 2); w(2048, 2); w(0, 2); w(tm, 2); w(dt, 2); w(crc, 4); w(d.length, 4); w(d.length, 4); w(nm.length, 2); w(0, 2); if (extra) { w(0, 2); w(0, 2); w(0, 2); w(0, 4); w(off, 4); } return v.buffer; };
      parts.push(head(0x04034b50), nm, d); dir.push(head(0x02014b50, true), nm); off += 30 + nm.length + d.length;
    }
    const cd = dir.reduce((s, x) => s + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cd, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...dir, e.buffer], { type: 'application/zip' });
  };
}
