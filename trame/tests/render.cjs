// Rend chaque morceau modèle hors ligne et écrit les WAV. usage : node tests/render.cjs <dossier> [index] [stems]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const out = process.argv[2], only = process.argv[3], stems = process.argv[4] === 'stems', root = path.join(__dirname, '..');
  const b = await chromium.launch(), pg = await b.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await pg.setContent('<!doctype html><body>');
  for (const f of ['core', 'dsp', 'engine', 'library']) await pg.addScriptTag({ path: root + '/js/' + f + '.js' });
  const n = await pg.evaluate(() => T.SONGS.length);
  for (let i = 0; i < n; i++) {
    if (only && only !== 'all' && +only !== i) continue;
    const r = await pg.evaluate(async ([i, stems]) => {
      T.p = T.fixProject(T.SONGS[i][2]()); if (!T.p.clips.length) return null; const t0 = performance.now(), out = [];
      const jobs = [[T.p.name, null]]; if (stems) for (const c of T.p.channels) jobs.push([c.name, c.ins]);
      for (const [name, only] of jobs) { const buf = await T.render({ only }); out.push({ name, b64: T.b64(T.dsp.wav([buf.getChannelData(0), buf.getChannelData(1)], 44100)) }); }
      return { out, ms: performance.now() - t0, len: T.songLen() * T.tickSec(T.p.bpm) };
    }, [i, stems]);
    if (!r) continue;
    r.out.forEach((o, j) => fs.writeFileSync(path.join(out, i + (j ? '-' + String(j).padStart(2, '0') : '') + ' ' + o.name.replace(/\//g, '-') + '.wav'), Buffer.from(o.b64, 'base64')));
    console.log(i, r.out[0].name, r.len.toFixed(1) + ' s', Math.round(r.ms) + ' ms');
  }
  if (errs.length) { console.log('ERREURS', errs); process.exitCode = 1; }
  await b.close();
})();
