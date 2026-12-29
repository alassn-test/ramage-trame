// Tenue de la lecture en direct : tâches longues, retard de programmation, images par seconde. usage : node tests/perf.cjs [index] [secondes]
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const i = +(process.argv[2] || 0), s = +(process.argv[3] || 10), b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForFunction('T.ready');
  console.log(i, JSON.stringify(await p.evaluate(async ([i, s]) => {
    await T.load(T.SONGS[i][2](), true); T.show('mix'); await new Promise(r => setTimeout(r, 800)); const lt = []; new PerformanceObserver(l => l.getEntries().forEach(e => lt.push(Math.round(e.duration)))).observe({ entryTypes: ['longtask'] });
    let f = 0, run = true, late = 0, tot = 0, late0 = 0; T.initAudio(); const e = T.engine, o = e.schedule.bind(e); let calc = 0; e.schedule = (m, q, a, z, at, fst) => { const t = performance.now(); if (tot++ && at(a) < T.audio.currentTime) { late++; late0 = Math.max(late0, T.audio.currentTime - at(a)); } o(m, q, a, z, at, fst); calc += performance.now() - t; };
    const fr = () => { f++; if (run) requestAnimationFrame(fr); }; const st = Math.floor(T.songLen() * .45 / 384) * 384; const t0 = performance.now(); T.transport.play(st); const start = performance.now() - t0; fr(); const c0 = T.audio.currentTime, w0 = performance.now(); await new Promise(r => setTimeout(r, s * 1000)); run = false;
    return { morceau: T.p.name, demarrage_ms: Math.round(start), images_par_s: Math.round(f / s), taches_longues: lt.length, pire_ms: Math.max(0, ...lt), tranches: tot, en_retard: late, retard_max_ms: Math.round(late0 * 1000), calcul_pct: +(calc / s / 10).toFixed(1), horloge_audio_pct: Math.round((T.audio.currentTime - c0) / ((performance.now() - w0) / 1000) * 100), latence: T.audio.baseLatency };
  }, [i, s])));
  await b.close();
})();
