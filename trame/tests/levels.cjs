// Niveau de chaque piste d'un morceau modèle, sans traitement sur la sortie. usage : node tests/levels.cjs <index> <mesure début> <mesures>
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const [i, a, n] = process.argv.slice(2).map(Number), root = path.join(__dirname, '..'), b = await chromium.launch(), pg = await b.newPage(); pg.on('pageerror', e => console.log('ERR', e.message)); await pg.setContent('<!doctype html><body>');
  for (const f of ['core', 'dsp', 'engine', 'library']) await pg.addScriptTag({ path: root + '/js/' + f + '.js' });
  const r = await pg.evaluate(async ([i, a, n]) => {
    T.p = T.fixProject(T.SONGS[i][2]()); T.p.ins[0].fx = []; const out = [];
    const st = async only => { const buf = await T.render({ only, from: a * T.BAR, to: (a + n) * T.BAR, tail: 0, sr: 32000 }), L = buf.getChannelData(0), R = buf.getChannelData(1); let e = 0, p = 0, win = 0, best = 0, lo = 0, lp = 0, d = 0, prev = 0; const N = 3200; for (let j = 0; j < L.length; j++) { const m = (L[j] + R[j]) / 2, x = (L[j] ** 2 + R[j] ** 2) / 2; e += x; win += x; p = Math.max(p, Math.abs(L[j]), Math.abs(R[j])); lp += .025 * (m - lp); lo += lp * lp; d += (m - prev) ** 2; prev = m; if (j % N === N - 1) { best = Math.max(best, win / N); win = 0; } } const db = x => (10 * Math.log10(x || 1e-9)).toFixed(1); return { rms: db(e / L.length), max100: db(best), peak: (20 * Math.log10(p || 1e-9)).toFixed(1), bas: Math.round(lo / e * 100), cen: Math.round(Math.sqrt(d / e) * 32000 / 6.28) }; };
    out.push(['TOUT', await st(null)]); for (const c of T.p.channels) out.push([c.name + ' (' + c.vol + ')', await st(c.ins)]); return out;
  }, [i, a, n]);
  console.log('#' + i); for (const [k, v] of r) console.log(k.padEnd(28), 'rms', v.rms.padStart(6), ' fort', v.max100.padStart(6), ' crête', v.peak.padStart(6), ' <130Hz', String(v.bas).padStart(3) + '%', ' centre', v.cen);
  await b.close();
})();
