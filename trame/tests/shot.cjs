// Captures d'écran. usage : node tests/shot.cjs <dossier>
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const out = process.argv[2], url = 'file://' + path.join(__dirname, '..', 'index.html'), b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const run = async (name, w, h, dark, fn, o = {}) => { const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: dark ? 'dark' : 'light', ...o }), p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errs.push(m.text()); }); await p.goto(url); await p.waitForFunction('T.ready', null, { timeout: 8000 }).catch(() => errs.push('pas prêt')); await p.waitForTimeout(300); await fn(p, async s => { await p.waitForTimeout(250); await p.screenshot({ path: path.join(out, name + '-' + s + '.png') }); }); if (errs.length) console.log(name, 'ERREURS', [...new Set(errs)].slice(0, 6)); await c.close(); };
  const v = async (p, t) => p.evaluate(t => T.show(t), t);
  await Promise.all([
    run('jour', 1440, 900, false, async (p, s) => { await s('rack'); await p.evaluate(() => { T.setPat(T.p.patterns.find(q => q.name === 'Kora').id); T.setCh(T.p.channels.find(c => c.name === 'Kora').id); T.show('roll'); }); await s('roll'); await v(p, 'snd'); await s('son'); await v(p, 'mix'); await s('mix'); await p.evaluate(() => { T.ui.auto = T.p.autos[0].id; T.show('auto'); }); await s('courbe'); }),
    run('nuit', 1440, 900, true, async (p, s) => { await s('rack'); await v(p, 'mix'); await p.keyboard.press('Space'); await p.waitForTimeout(6000); await s('mix-lecture'); }),
    run('volet', 700, 860, false, async (p, s) => { await s('rack'); await v(p, 'arr'); await s('arr'); await v(p, 'mix'); await s('mix'); }),
    run('tel', 390, 780, false, async (p, s) => { await s('rack'); await v(p, 'arr'); await s('arr'); await v(p, 'roll'); await s('roll'); await v(p, 'snd'); await s('son'); await p.click('#libBtn'); await s('lib'); }, { hasTouch: true, isMobile: true })
  ]); await b.close();
})();
