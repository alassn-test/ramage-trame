// Comportement dans une page claude.ai simulée : téléchargements, sauvegarde du compte, reprise après mise à jour. usage : node tests/host.cjs
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 760 } }), errs = [], out = []; p.on('pageerror', e => errs.push(e.message)); const ok = (n, c, d) => out.push((c ? 'ok     ' : 'ÉCHEC  ') + n + (c ? '' : ' → ' + d));
  await p.addInitScript(() => {
    const docs = window.__docs = new Map(), files = window.__files = []; const doc = id => ({ set: async v => { docs.set(id, JSON.parse(JSON.stringify(v))); }, get: async () => ({ id, data: () => docs.get(id) }), delete: async () => { docs.delete(id); } });
    const caps = { downloads: { save: async f => { files.push([f.filename, f.data instanceof Blob ? f.data.size : (f.data.byteLength || f.data.length)]); } }, user: { id: async () => 'u1' }, db: { collection: c => { window.__col = c; return { doc, get: async () => ({ docs: [...docs].map(([id, d]) => ({ id, data: () => d })) }) }; } } };
    window.claude = { use: async n => { if (caps[n]) return caps[n]; throw new Error('absent'); }, hot: { snapshot: f => { window.__snap = f; }, ready: f => f({}) } };
  });
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForFunction('T.ready');
  await p.evaluate(() => { T.setPat(T.p.patterns[0].id); }); 
  for (const [t, ext] of [['MP3', 'mp3'], ['WAV 24', 'zip'], ['Pistes', 'zip'], ['MIDI', 'zip']]) { await p.evaluate(() => { document.querySelectorAll('dialog').forEach(d => d.close()); }); await p.waitForTimeout(80); await p.evaluate(() => T.exportDialog()); await p.locator('dialog select').selectOption('pattern'); const n = await p.evaluate(() => window.__files.length); await p.locator('.cards button', { has: p.locator('b', { hasText: t }) }).click(); await p.waitForFunction(n => window.__files.length > n, n, { timeout: 40000 }); const f = await p.evaluate(() => window.__files.at(-1)); ok('livrer ' + t, f[0].endsWith('.' + ext) && f[1] > 100, f.join()); }
  await p.evaluate(() => document.querySelectorAll('dialog').forEach(d => d.close())); await p.fill('#pname', 'Dans le compte'); await p.keyboard.press('Enter'); await p.waitForFunction(() => window.__docs.size > 0, null, { timeout: 9000 }); const d = await p.evaluate(() => [window.__col, [...window.__docs.values()][0].name, JSON.stringify([...window.__docs.values()][0]).length]); ok('sauvegarde dans le compte', d[0] === 'data/users/u1' && d[1] === 'Dans le compte' && d[2] < 256000, d.join()); console.log('taille du document : ' + d[2] + ' octets');
  await p.evaluate(async () => { await T.load(T.SONGS[6][2](), true); }); await p.click('#menu'); await p.locator('.menu button', { hasText: 'Mes projets' }).click(); await p.locator('.lst button', { hasText: 'Dans le compte' }).first().click(); await p.waitForFunction(() => T.p.name === 'Dans le compte', null, { timeout: 5000 }); ok('rouvrir depuis le compte', true);
  const s = await p.evaluate(() => { const s = JSON.parse(JSON.stringify(window.__snap())); return [s.p.name, !!s.ui.view]; }); ok('état conservé lors d’une mise à jour de la page', s[0] === 'Dans le compte' && s[1], s.join());
  console.log(out.join('\n')); if (errs.length) console.log('ERREURS', errs); await b.close();
})();
