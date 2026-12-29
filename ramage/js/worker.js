/* Ramage — moteur vocal. Tourne dans un fil séparé pour que la page reste fluide.
   Parole : Supertonic 3 (ici compressé en 8 bits). Timbre : OpenVoice V2. Exécution : ONNX Runtime Web. */
import * as ort from '../vendor/ort.wasm.bundle.min.mjs';
const RACINE = new URL('../', import.meta.url).href, SR = 44100, SRT = 22050, SAUT = 3072;
const S = {}, sleep = () => new Promise(r => setTimeout(r)), annules = new Set();
let liste, lettres, base = null;

/* ---------- fichiers du modèle, gardés dans le navigateur après le premier chargement ---------- */
const ouvrir = () => base ??= new Promise(ok => { try { const q = indexedDB.open('ramage-moteur', 1); q.onupgradeneeded = () => q.result.createObjectStore('morceaux'); q.onsuccess = () => ok(q.result); q.onerror = q.onblocked = () => ok(null); } catch (e) { ok(null); } });
const lire = async k => { const d = await ouvrir(); return d && new Promise(ok => { try { const q = d.transaction('morceaux').objectStore('morceaux').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); } catch (e) { ok(null); } }); };
const garder = async (k, v) => { const d = await ouvrir(); return d && new Promise(ok => { try { const t = d.transaction('morceaux', 'readwrite'); t.objectStore('morceaux').put(v, k); t.oncomplete = () => ok(true); t.onerror = t.onabort = () => ok(false); } catch (e) { ok(false); } }); };
async function telecharger(url, progres) {
  let err; for (let essai = 0; essai < 2; essai++) {
    let fait = 0; try {
      const r = await fetch(RACINE + url); if (!r.ok) throw new Error('réponse ' + r.status);
      if (!r.body) { const b = new Uint8Array(await r.arrayBuffer()); progres(b.length); return b; }
      const l = r.body.getReader(), m = []; for (;;) { const { done, value } = await l.read(); if (done) break; m.push(value); fait += value.length; progres(value.length); }
      const b = new Uint8Array(fait); let o = 0; for (const x of m) { b.set(x, o); o += x.length; } return b;
    } catch (e) { err = e; progres(-fait); await new Promise(r => setTimeout(r, 800 * (essai + 1))); }
  }
  /* Certains cadres interdisent à un ouvrier de télécharger : la page le fait alors pour lui. */
  const b = await parPage(url); if (b) { progres(b.length); return b; } throw new Error('un fichier du moteur n’a pas pu être chargé (' + err.message + ')');
}
const colis = new Map(); const parPage = url => new Promise(ok => { colis.set(url, ok); postMessage({ besoin: url }); });
const petit = async url => { try { const r = await fetch(RACINE + url); if (!r.ok) throw 0; return await r.arrayBuffer(); } catch (e) { const b = await parPage(url); if (!b) throw new Error('un fichier du moteur manque : ' + url); return b.buffer; } };
const WASM = { nom: 'vendor/ort-wasm-simd-threaded.wasm', octets: 14848852, cle: 'ort-1.31.1' };
async function charger(groupe, dire) {
  liste ??= JSON.parse(new TextDecoder().decode(await petit('models/liste.json')));
  const noms = Object.keys(liste).filter(n => liste[n].groupe === groupe && !S[n]); if (!noms.length) return;
  const total = noms.reduce((s, n) => s + liste[n].octets, 0) + (ort.env.wasm.wasmBinary ? 0 : WASM.octets); let recu = 0, cache = 0, der = 0;
  const p = n => { recu += n; const t = performance.now(); if (t - der > 80 || recu >= total) { der = t; dire({ recu, total, cache }); } };
  const morceau = async (url, cle) => { const c = await lire(cle); if (c) { cache += c.byteLength; p(c.byteLength); return new Uint8Array(c); } const b = await telecharger(url, p); await garder(cle, b.buffer); return b; };
  if (!ort.env.wasm.wasmBinary) { ort.env.wasm.wasmBinary = (await morceau(WASM.nom, WASM.cle)).buffer; ort.env.wasm.numThreads = 1; ort.env.logLevel = 'error'; }
  if (!lettres && groupe === 'parole') lettres = new Int16Array(await petit('models/lettres.bin'));
  for (const n of noms) {
    const m = liste[n]; let b; if (m.parts.length === 1) b = await morceau(m.parts[0], m.parts[0] + '@' + m.sha); else { b = new Uint8Array(m.octets); let o = 0; for (const u of m.parts) { const x = await morceau(u, u + '@' + m.sha); b.set(x, o); o += x.length; } }
    if (b.length !== m.octets) throw new Error('le fichier « ' + n + ' » est incomplet, rechargez la page');
    dire({ recu, total, cache, prepare: true });
    S[n] = await ort.InferenceSession.create(b, { executionProviders: ['wasm'], extra: { session: { disable_quant_qdq: '1' } } }); await sleep();
  }
}

/* ---------- calcul ---------- */
const alea = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gauss = (n, seed) => { const r = alea(seed), o = new Float32Array(n); for (let i = 0; i < n; i += 2) { const a = Math.sqrt(-2 * Math.log(1 - r())), b = 2 * Math.PI * r(); o[i] = a * Math.cos(b); if (i + 1 < n) o[i + 1] = a * Math.sin(b); } return o; };
const T = (d, dims, type = 'float32') => new ort.Tensor(type, d, dims), uns = n => new Float32Array(n).fill(1);
/* Changement de fréquence d'échantillonnage : sinus cardinal fenêtré, coupe les fréquences qui se replieraient. */
function reech(x, pas) {
  if (pas === 1) return x; const n = Math.floor(x.length / pas), o = new Float32Array(n), c = Math.min(1, 1 / pas) * .975, R = Math.ceil(44 / c), Q = 256, tab = new Float32Array(R * Q + 2);
  for (let i = 0; i < tab.length; i++) { const t = i / Q, a = Math.PI * t * c; tab[i] = t >= R ? 0 : (t ? Math.sin(a) / a : 1) * c * (.5 + .5 * Math.cos(Math.PI * t / R)); }
  for (let i = 0; i < n; i++) { const p = i * pas, k = Math.floor(p); let s = 0; for (let j = Math.max(0, k - R + 1), e = Math.min(x.length - 1, k + R); j <= e; j++) { const u = Math.abs(p - j) * Q, v = u | 0; if (v < R * Q) s += x[j] * (tab[v] + (tab[v + 1] - tab[v]) * (u - v)); } o[i] = s; }
  return o;
}
const FFT = (() => { const N = 1024, cs = new Float64Array(N / 2), sn = new Float64Array(N / 2), rv = new Uint16Array(N); for (let i = 0; i < N / 2; i++) { cs[i] = Math.cos(2 * Math.PI * i / N); sn[i] = Math.sin(2 * Math.PI * i / N); } for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < 10; b++) r |= (i >> b & 1) << 9 - b; rv[i] = r; }
  return (re, im) => { for (let i = 0; i < N; i++) { const j = rv[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } } for (let s = 2; s <= N; s <<= 1) { const h = s >> 1, st = N / s; for (let i = 0; i < N; i += s) for (let j = 0, k = 0; j < h; j++, k += st) { const a = i + j, b = a + h, x = re[b] * cs[k] + im[b] * sn[k], y = im[b] * cs[k] - re[b] * sn[k]; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } } }; })();
/* Spectre attendu par OpenVoice : fenêtre de Hann 1024, pas de 256. Rend [images][513]. */
function spectre(x) {
  const P = 384, n = x.length, y = new Float32Array(n + 2 * P); y.set(x, P); for (let i = 0; i < P; i++) { y[P - 1 - i] = x[Math.min(n - 1, i + 1)]; y[P + n + i] = x[Math.max(0, n - 2 - i)]; }
  const F = Math.max(1, Math.floor((y.length - 1024) / 256) + 1), o = new Float32Array(F * 513), re = new Float64Array(1024), im = new Float64Array(1024);
  for (let f = 0; f < F; f++) { for (let i = 0; i < 1024; i++) { re[i] = (y[f * 256 + i] || 0) * (.5 - .5 * Math.cos(2 * Math.PI * i / 1024)); im[i] = 0; } FFT(re, im); for (let k = 0; k < 513; k++) o[f * 513 + k] = Math.sqrt(re[k] * re[k] + im[k] * im[k] + 1e-6); }
  return { o, F };
}
const passe = (x, fc, haut) => { // filtre d'ordre 8 (quatre cellules de Butterworth)
  let y = x; for (const q of [.5098, .6013, .9, 2.5629]) { const w = 2 * Math.PI * fc / SR, a = Math.sin(w) / (2 * q), c = Math.cos(w), a0 = 1 + a, b1 = haut ? -(1 + c) / a0 : (1 - c) / a0, b0 = haut ? -b1 / 2 : b1 / 2, a1 = -2 * c / a0, a2 = (1 - a) / a0, o = new Float32Array(y.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < y.length; i++) { const v = b0 * y[i] + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = y[i]; y2 = y1; y1 = v; o[i] = v; } y = o; } return y; };
function rogner(w) { // retire le silence laissé par le modèle au début et à la fin
  const n = w.length, h = 441; let pic = 0; for (let i = 0; i < n; i++) pic = Math.max(pic, Math.abs(w[i])); const seuil = Math.max(.006, pic * .02); let a = 0, b = n;
  const fort = i => { let s = 0; for (let j = i; j < Math.min(n, i + h); j++) s += w[j] * w[j]; return Math.sqrt(s / h) > seuil * .5; };
  while (a < n - h && !fort(a)) a += h; while (b > a + h && !fort(b - h)) b -= h; a = Math.max(0, a - 1764); b = Math.min(n, b + 3528); const o = w.slice(a, b), f = Math.min(o.length >> 1, 440); for (let i = 0; i < f; i++) { o[i] *= i / f; o[o.length - 1 - i] *= i / f; } return o;
}

/* ---------- dire une phrase ---------- */
async function dire(q, id) {
  const t = q.texte, L = t.length, ids = new BigInt64Array(L); for (let i = 0; i < L; i++) ids[i] = BigInt(lettres[t.charCodeAt(i)] ?? -1);
  const text_ids = T(ids, [1, L], 'int64'), text_mask = T(uns(L), [1, 1, L]), style_ttl = T(q.ttl, [1, 50, 256]);
  const dur = (await S.duree.run({ text_ids, style_dp: T(q.dp, [1, 8, 16]), text_mask })).duration.data[0] / q.vitesse;
  const text_emb = (await S.texte.run({ text_ids, style_ttl, text_mask })).text_emb, n = Math.max(SAUT, Math.floor(dur * SR)), F = Math.ceil(n / SAUT), latent_mask = T(uns(F), [1, 1, F]); let x = T(gauss(144 * F, q.graine), [1, 144, F]);
  for (let i = 0; i < q.pas; i++) { x = (await S.chant.run({ noisy_latent: x, text_emb, style_ttl, latent_mask, text_mask, current_step: T(new Float32Array([i]), [1]), total_step: T(new Float32Array([q.pas]), [1]) })).denoised_latent; postMessage({ id, avance: (i + 1) / (q.pas + 1) }); await sleep(); if (annules.has(id)) throw new Error('annulé'); }
  let w = (await S.onde.run({ latent: x })).wav_tts.data.slice(0, n); w = rogner(w); return q.hauteur ? reech(w, Math.pow(2, q.hauteur / 12)) : w;
}
/* ---------- empreinte d'une voix, puis transfert de timbre ---------- */
async function empreinte(x44) { const { o, F } = spectre(reech(x44, 2)); return (await S.empreinte.run({ spec: T(o, [1, F, 513]) })).g.data.slice(); }
async function timbrer(q, id) {
  const x = reech(q.pcm, 2), n = Math.ceil(x.length / 256) * 256, y = new Float32Array(Math.max(n, 256 * 40)); y.set(x); const { o, F } = spectre(y), B = gauss(192 * F, q.graine || 0), sortie = new Float32Array(F * 256), PAS = 344, CTX = 40;
  for (let a = 0; a < F; a += PAS) {
    const d = Math.max(0, a - CTX), f = Math.min(F, a + PAS + CTX), m = f - d, spec = new Float32Array(513 * m), noise = new Float32Array(192 * m);
    for (let i = 0; i < m; i++) { for (let k = 0; k < 513; k++) spec[k * m + i] = o[(d + i) * 513 + k]; for (let k = 0; k < 192; k++) noise[k * m + i] = B[(d + i) * 192 + k]; }
    const w = (await S.timbre.run({ spec: T(spec, [1, 513, m]), g_src: T(q.de, [1, 256, 1]), g_tgt: T(q.vers, [1, 256, 1]), noise: T(noise, [1, 192, m]), tau: T(new Float32Array([q.tau ?? .3]), [1]) })).audio.data;
    const fin = Math.min(F, a + PAS) * 256; for (let i = a * 256, j = (a - d) * 256; i < fin; i++, j++) sortie[i] = w[j]; if (a) for (let i = 0; i < 256; i++) { const p = a * 256 + i; sortie[p] = sortie[p] * (i / 256) + (garde[i] ?? sortie[p]) * (1 - i / 256); }
    var garde = f > fin / 256 ? w.slice((a + PAS - d) * 256, (a + PAS - d) * 256 + 256) : []; postMessage({ id, avance: Math.min(1, (a + PAS) / F) }); await sleep(); if (annules.has(id)) throw new Error('annulé');
  }
  /* Le transfert s'arrête à 11 kHz : on rend l'air du haut du spectre avec celui de l'original. */
  const bas = reech(sortie.subarray(0, x.length), .5), r = new Float32Array(q.pcm.length), haut = passe(q.pcm, 10400, true), b = passe(bas, 10400, false); let ea = 1e-9, eb = 1e-9; for (let i = 0; i < r.length; i++) { ea += (b[i] || 0) ** 2; eb += q.pcm[i] ** 2; }
  const g = Math.min(1.2, Math.sqrt(ea / eb)); for (let i = 0; i < r.length; i++) r[i] = (b[i] || 0) + haut[i] * g; return r;
}

const file = []; let occupe = false;
async function tourner() { if (occupe) return; occupe = true; while (file.length) { const { id, op, q } = file.shift(); if (annules.has(id)) { postMessage({ id, erreur: 'annulé' }); continue; } try { let r; if (op === 'charger') r = await charger(q.groupe, p => postMessage({ id, progres: p })); else if (op === 'dire') r = await dire(q, id); else if (op === 'empreinte') r = await empreinte(q.pcm); else if (op === 'timbrer') r = await timbrer(q, id); postMessage({ id, ok: true, r }, r && r.buffer ? [r.buffer] : []); } catch (e) { postMessage({ id, erreur: String(e && e.message || e) }); } annules.delete(id); } occupe = false; }
onmessage = e => { if (e.data.op === 'colis') { colis.get(e.data.url)?.(e.data.b && new Uint8Array(e.data.b)); colis.delete(e.data.url); } else if (e.data.op === 'annuler') annules.add(e.data.id); else { file.push(e.data); tourner(); } };
postMessage({ pret: true });
