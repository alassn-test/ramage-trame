/* Trame — instruments réels : vrais enregistrements, chargés à la demande depuis samples/. */
'use strict';
{
  T.bank = {}; const bufs = {}, wait = {};
  const ids = ['piano', 'orgue', 'harmonium', 'guitare', 'violon'];
  const base = k => T.GEN.sampler.params.find(x => x.k === k);
  T.GEN.reel = { name: 'Instrument réel', desc: 'Enregistrements d’un véritable instrument.', params: [
    { ...base('tu'), g: 'Jeu' }, { ...base('a'), def: .003 }, { ...base('r'), def: .35 }, base('cut')] };
  const script = id => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'samples/' + id + '.js'; s.onload = ok; s.onerror = () => { s.remove(); ko(new Error(id)); }; document.head.append(s); });
  T.loadBank = id => bufs[id] ? Promise.resolve() : wait[id] || (wait[id] = (async () => {
    await script(id);
    const c = new OfflineAudioContext(2, 1, 44100);
    bufs[id] = await Promise.all(T.bank[id].map(async ([k, b]) => [k, await c.decodeAudioData(Uint8Array.from(atob(b), x => x.charCodeAt(0)).buffer)]));
    delete T.bank[id];
  })().catch(e => { delete wait[id]; T.toast('Impossible de charger cet instrument.', true); throw e; }));
  const bankOf = c => ids[Math.round(c.p.bk)];
  T.GEN.reel.params.push({ k: 'bk', label: 'Instrument', name: 'Instrument', min: 0, max: 4, def: 0, opts: ['Piano à queue', 'Orgue', 'Harmonium', 'Guitare acoustique', 'Violon'], g: 'Jeu' });
  T.missingBanks = p => [...new Set(p.channels.filter(c => c.type === 'reel' && !bufs[bankOf(c)]).map(bankOf))];
  T.loadBanks = p => Promise.all(T.missingBanks(p).map(T.loadBank));
  /* échantillon le plus proche de la note demandée */
  T.zone = (c, k) => { const z = bufs[bankOf(c)]; if (!z) return null; return z.reduce((a, b) => Math.abs(b[0] - k) < Math.abs(a[0] - k) ? b : a); };
  T.needBank = c => T.loadBank(bankOf(c));
  const S = (name, p, color, demo) => ({ name, type: 'reel', p, color, demo });
  T.LIB.splice(2, 0, { cat: 'Pianos et instruments réels', items: [
    S('Piano à queue', { bk: 0 }, 3, 60), S('Piano doux', { bk: 0, cut: 1800, a: .012, r: .7 }, 4, 60), S('Piano résonnant', { bk: 0, r: 2.5 }, 6, 72), S('Piano lo-fi', { bk: 0, cut: 900, tu: 0 }, 5, 60), S('Piano grave', { bk: 0, r: .8 }, 2, 36),
    S('Orgue réel', { bk: 1, r: .1 }, 5, 60), S('Harmonium', { bk: 2, a: .04, r: .25 }, 7, 60), S('Guitare acoustique', { bk: 3 }, 1, 55), S('Violon', { bk: 4, a: .05, r: .3 }, 8, 69)] });
}
/* préchargement : les instruments du morceau sont prêts avant la première lecture */
addEventListener('load', () => { const pre = () => { if (T.p) T.loadBanks(T.p).catch(() => { }); }; T.on('project', pre); setTimeout(pre, 100); });
