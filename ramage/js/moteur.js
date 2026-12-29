/* Ramage — pilotage : charge le moteur, transforme une voix et un texte en son. */
'use strict';
{
  const SR = R.SR, ORDRE = ['F1', 'F2', 'F3', 'F4', 'F5', 'M1', 'M2', 'M3', 'M4', 'M5'], TTL = 12800, DP = 128, SE = 256, PAS = TTL + DP + SE;
  R.ORDRE = ['F2', 'F4', 'F1', 'F3', 'F5', 'M1', 'M4', 'M3', 'M2', 'M5']; // de la plus aiguë à la plus grave
  R.HZ = { F1: 193, F2: 224, F3: 186, F4: 196, F5: 176, M1: 130, M2: 96, M3: 104, M4: 120, M5: 94 };

  /* ---------- deux ouvriers : la parole, et le timbre. Ils travaillent en même temps. ---------- */
  const M = R.moteur = { etat: { parole: 'absent', timbre: 'absent' }, progres: { parole: 0, timbre: 0 }, poids: { parole: 117.4, timbre: 36.1 }, ecoute: new Set() }, w = {}; let n = 0; const attente = new Map(), dire = () => M.ecoute.forEach(f => f());
  const lancer = nom => w[nom] ??= new Promise((ok, no) => {
    const url = new URL('js/worker.js', document.baseURI).href; let o; const brancher = (x, repli) => { o = x; o.onmessage = e => { const d = e.data; if (d.pret) return ok(o); if (d.besoin) return void fetch(new URL(d.besoin, document.baseURI)).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null).then(b => o.postMessage({ op: 'colis', url: d.besoin, b }, b ? [b] : [])); const a = attente.get(d.id); if (!a) return; if (d.progres) a.progres && a.progres(d.progres); else if (d.avance != null) a.avance && a.avance(d.avance); else { attente.delete(d.id); d.erreur ? a.no(new Error(d.erreur)) : a.ok(d.r); } }; o.onerror = e => { e.preventDefault && e.preventDefault(); if (repli) repli(); else { w[nom] = null; const m = new Error('le moteur n’a pas pu démarrer dans ce navigateur'); no(m); for (const [i, a] of attente) if (a.nom === nom) { attente.delete(i); a.no(m); } } }; };
    /* Trois façons de démarrer, de la plus simple à la plus permissive : les cadres isolés refusent les deux premières. */
    const blob = t => URL.createObjectURL(new Blob([t], { type: 'text/javascript' })), u = JSON.stringify(url), facons = [() => new Worker(url, { type: 'module' }), () => new Worker(blob(`import ${u};`), { type: 'module' }), () => new Worker(blob(`import(${u}).catch(e => setTimeout(() => { throw e; }));`))], essayer = i => { try { brancher(facons[i](), facons[i + 1] && (() => essayer(i + 1))); } catch (e) { if (facons[i + 1]) essayer(i + 1); else { w[nom] = null; no(new Error('ce navigateur ne permet pas de lancer le moteur')); } } }; essayer(0);
  });
  const demander = async (nom, op, q, { avance, progres, signal, transfert = [] } = {}) => { const o = await lancer(nom), id = ++n; if (signal && signal.aborted) throw new Error('annulé'); return new Promise((ok, no) => { attente.set(id, { ok, no, avance, progres, nom }); if (signal) signal.addEventListener('abort', () => o.postMessage({ op: 'annuler', id }), { once: true }); o.postMessage({ id, op, q }, transfert); }); };
  const enCours = {}; M.charger = nom => enCours[nom] ??= (async () => { M.etat[nom] = 'charge'; M.progres[nom] = 0; dire(); try { await Promise.all([demander(nom, 'charger', { groupe: nom }, { progres: p => { M.progres[nom] = p.recu / p.total; M.prepare = p.prepare; M.cache = p.cache > p.total * .5; dire(); } }), nom === 'parole' && styles()]); M.etat[nom] = 'pret'; dire(); } catch (e) { enCours[nom] = null; M.etat[nom] = 'erreur'; dire(); throw e; } })();
  let st = null; const styles = () => st ??= fetch('models/voix.bin').then(r => { if (!r.ok) throw new Error('les voix n’ont pas pu être chargées'); return r.arrayBuffer(); }).then(b => { const a = new Float32Array(b), o = {}; ORDRE.forEach((v, i) => { const d = i * PAS; o[v] = { ttl: a.subarray(d, d + TTL), dp: a.subarray(d + TTL, d + TTL + DP), se: a.subarray(d + TTL + DP, d + PAS) }; }); return o; }).catch(e => { st = null; throw e; }); M.styles = styles;

  /* ---------- une voix devient des réglages pour le moteur ---------- */
  const melange = async (poids, cle, taille) => { const s = await styles(), o = new Float32Array(taille), l = Object.entries(poids).filter(x => x[1] > 0), t = l.reduce((a, x) => a + x[1], 0) || 1; for (const [v, p] of l) { const x = s[v][cle], k = p / t; for (let i = 0; i < taille; i++) o[i] += x[i] * k; } return o; };
  const poidsDe = v => v.type === 'origine' ? { [v.id]: 1 } : v.poids;
  M.empreinteDe = async v => { const b = await melange(poidsDe(v), 'se', SE); if (v.type !== 'moi') return b; const f = v.fidelite ?? 1; return b.map((x, i) => x + (v.se[i] - x) * f); };
  M.empreinte = async pcm => { await M.charger('timbre'); return demander('timbre', 'empreinte', { pcm }); };

  /* Fabrique le son. reglages : { texte, langue, voix, vitesse, pas, graine, effet, carnet }. Rend { pcm, segs }. */
  M.parler = async (q, { avance, morceau, signal } = {}) => {
    const v = q.voix, segs = R.decouper(q.texte, q.langue).slice(0, 400); if (!segs.some(s => s.texte)) throw new Error('écrivez d’abord un texte à dire'); const moi = v.type === 'moi'; await Promise.all([M.charger('parole'), moi && M.charger('timbre')]);
    const P = poidsDe(v), [ttl, dp, base] = await Promise.all([melange(P, 'ttl', TTL), melange(P, 'dp', DP), melange(P, 'se', SE)]), cible = moi && await M.empreinteDe(v), h = v.hauteur || 0, k = Math.pow(2, h / 12), vitesse = 1.05 * (q.vitesse || 1) * (v.vitesse || 1) / k;
    const poids = segs.map(s => Math.max(8, s.texte.length)), tot = poids.reduce((a, b) => a + b, 0), fa = segs.map(() => 0), fb = segs.map(() => 0), maj = () => avance && avance(segs.reduce((s, _, i) => s + poids[i] * (moi ? fa[i] * .35 + fb[i] * .65 : fa[i]), 0) / tot);
    const parts = []; let t = 0, gPrec = 0, suite = Promise.resolve();
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i]; if (signal && signal.aborted) throw new Error('annulé');
      let x = s.texte ? await demander('parole', 'dire', { texte: R.emballer(R.carnet(s.texte, q.carnet), q.langue), ttl, dp, vitesse: Math.max(.45, Math.min(2.2, vitesse)), hauteur: h, pas: q.pas || 8, graine: (q.graine || 1) * 1000 + i }, { signal, avance: f => { fa[i] = f; maj(); } }) : new Float32Array(0); fa[i] = 1; maj();
      const finir = async x => {
        if (x.length) { const vo = R.volume(x); let g = vo.rms ? R.NIVEAU / vo.rms : 1; if (gPrec) g = Math.max(gPrec * .72, Math.min(gPrec * 1.38, g)); gPrec = g; x = R.gain(x, Math.min(g, 12)); }
        const o = new Float32Array(x.length + Math.round((s.pause || 0) * SR)); o.set(x); s.t0 = t; s.t1 = t + x.length / SR; t += o.length / SR; parts.push(o); fb[i] = 1; maj(); if (morceau && !q.effet) morceau(o, s);
      };
      if (moi && x.length) { const y = demander('timbre', 'timbrer', { pcm: x, de: base, vers: cible, graine: 5 }, { signal, avance: f => { fb[i] = f; maj(); } }); y.catch(() => { }); suite = suite.then(async () => finir(await y)); suite.catch(() => { }); if (i % 3 === 2) await suite; } else { await suite; await finir(x); }
    }
    await suite; let pcm = new Float32Array(parts.reduce((a, p) => a + p.length, 0)), o = 0; for (const p of parts) { pcm.set(p, o); o += p.length; } if (q.effet) pcm = await R.effet(pcm, q.effet);
    return { pcm, segs: segs.filter(s => s.texte).map(({ texte, a, b, t0, t1 }) => ({ texte, a, b, t0, t1 })) };
  };
  /* Change la voix d'un enregistrement en gardant le jeu, les pauses et l'intonation. */
  M.transformer = async (pcm, voix, { avance, signal, tau = .3 } = {}) => { await Promise.all([M.charger('timbre'), styles()]); const de = await M.empreinte(pcm), vers = await M.empreinteDe(voix), y = await demander('timbre', 'timbrer', { pcm: pcm.slice(), de, vers, graine: 5, tau }, { signal, avance }), v = R.volume(y); return R.gain(y, v.rms ? Math.min(12, R.NIVEAU / v.rms) : 1); };
  const cos = (a, b) => { let s = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { s += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; } return s / Math.sqrt(x * y || 1); };
  /* Choisit la voix d'origine la plus proche (hauteur d'abord, puis timbre) pour porter « ma voix ». */
  M.plusProche = async (se, hz) => { const s = await styles(); return [...ORDRE].sort((a, b) => { const c = v => (hz ? Math.abs(Math.log2(R.HZ[v] / hz)) * 2 : 0) - cos(s[v].se, se); return c(a) - c(b); })[0]; };
}
