// Foto-Oberflächen (texturen/, Herkunft in QUELLEN.md) und gerechnete Spuren: Fugen, Regenläufer, Flecken, Algen, abgeplatzter Putz.
// Jedes Foto wird so gerechnet, dass seine mittlere Helligkeit 1 ist: mal Stoff-Farbe ergibt im Mittel wieder die Farbe, mit der das Licht vorberechnet wurde.
// Koordinaten in Metern aus bau.js (uv); "teil".x ist eine Zufallszahl je Bauteil (also je Hauswand, Stufe oder Baluster).
import * as THREE from 'three';
import { round, vec2, vec3, float, texture, uv, attribute, positionWorld, normalWorldGeometry, cameraPosition, normalMap, mix, smoothstep, abs, fract, floor, max, min, dot, sin, sqrt, pow, fwidth, step, time } from 'three/tsl';
import { STOFFE, LICHT } from './stoffe.js';
import { himmelFarbe } from './himmel.js';
import { M } from './masse.js';
import { MARKUS } from './ort.js';
import { mosaikbild, uhrbild } from './mosaik.js';

export const GROESSE = { putz: 2.0, putzalt: 1.85, stein: 1.7, pflaster: 3.0, dach: 2.5, holz: 1.1, planken: 1.8 };   // Meter je Kachel
export async function texturenLaden() {
  const hol = async (datei, farbe) => {
    const a = await fetch('texturen/' + datei + '.webp'); if (!a.ok) throw new Error('Oberfläche fehlt: ' + datei);
    const t = new THREE.Texture(await createImageBitmap(await a.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = farbe ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t;
  };
  const T = { mittel: await fetch('texturen/mittel.json').then(a => a.json()) }; await Promise.all(Object.keys(GROESSE).flatMap(n => [hol(n + '-f', true).then(t => T[n + 'F'] = t), hol(n + '-n').then(t => T[n + 'N'] = t)])); return T;
}
// Weiches, kachelbares Rauschen in vier Kanälen (für Flecken, Läufer und Schadstellen)
export function rauschbild(n = 256) {
  let s = 12345; const rz = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, d = new Uint8Array(n * n * 4);
  for (let k = 0; k < 4; k++) { const f = new Float32Array(n * n);
    for (const [g, kraft] of [[8, 0.5], [16, 0.28], [32, 0.15], [64, 0.07]]) { const w = Float32Array.from({ length: g * g }, rz), wert = (x, y) => w[(y % g) * g + x % g];
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const fx = x * g / n, fy = y * g / n, x0 = Math.floor(fx), y0 = Math.floor(fy), a = fx - x0, b = fy - y0, sa = a * a * (3 - 2 * a), sb = b * b * (3 - 2 * b);
        f[y * n + x] += kraft * ((wert(x0, y0) * (1 - sa) + wert(x0 + 1, y0) * sa) * (1 - sb) + (wert(x0, y0 + 1) * (1 - sa) + wert(x0 + 1, y0 + 1) * sa) * sb); } }
    let lo = 1, hi = 0; for (const v of f) { lo = Math.min(lo, v); hi = Math.max(hi, v); } for (let i = 0; i < n * n; i++) d[i * 4 + k] = Math.round((f[i] - lo) / (hi - lo) * 255); }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

const farbe = h => { const c = new THREE.Color(h); return vec3(c.r, c.g, c.b); }, ton = n => farbe(STOFFE[n][0]);
const grau = f => dot(f, vec3(0.2126, 0.7152, 0.0722)), hash = p => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453));
const neigung = (b, kraft = 1) => { const n = b.xy.mul(2).sub(1); return normalMap(vec3(b.xy, sqrt(max(float(1).sub(dot(n, n)), 0.05)).mul(0.5).add(0.5)), vec2(kraft, kraft)); };
// Fugenbild aus Quadern (Länge l, Höhe h in Metern, Reihen versetzt): fuge = 1 im Stein, kleiner in der Fuge; stein = Zufallszahl je Quader. In der Ferne blenden die Fugen weich aus, sonst flimmern sie.
const quader = (p, l, h, breit = 0.012) => {
  const reihe = floor(p.y.div(h)), x = p.x.add(hash(vec2(reihe, 3.1)).mul(0.3).add(fract(reihe.mul(0.5))).mul(l)).div(l), a = vec2(fract(x).mul(l), fract(p.y.div(h)).mul(h)), rand = min(min(a.x, float(l).sub(a.x)), min(a.y, float(h).sub(a.y)));
  const b = max(fwidth(p.x).add(fwidth(p.y)), breit); return { fuge: mix(1, smoothstep(b.mul(0.25), b, rand), float(breit).div(b).clamp(0, 1)), stein: hash(vec2(floor(x), reihe)) };
};

// Helle Streifen aus Istrien-Stein im Pflaster des Markusplatzes: lange Bahnen, dazwischen ineinander liegende Rechtecke. Auf der Piazzetta gedreht.
const streifen = p => {
  const band = (a, b = 0.21) => { const f = fwidth(a).max(0.01); return smoothstep(f, 0, abs(a).sub(b)); }, muster = (l, q, lang, breit) => { const c = fract(l.div(lang)).sub(0.5).mul(lang), v = fract(q.div(breit)).sub(0.5).mul(breit), innen = (a, b, x, y) => band(abs(x).sub(a), 0.16).mul(step(abs(y), b + 0.16)).max(band(abs(y).sub(b), 0.16).mul(step(abs(x), a + 0.16))); return band(abs(v).sub(breit / 2 - 0.2)).max(innen(lang / 2 - 2.1, breit / 2 - 2.0, c, v)).max(innen(lang / 2 - 4.0, breit / 2 - 3.6, c, v).mul(0.9)); };
  const w = 0.115, x2 = p.x.add(3).mul(Math.cos(w)).add(p.y.sub(50).mul(Math.sin(w))), z2 = p.y.sub(50).mul(Math.cos(w)).sub(p.x.add(3).mul(Math.sin(w)));
  // Piazza: drei lange Bahnen, nur die mittleren beiden Felder tragen Rechtecke, außen liegen ruhige Platten
  const q = p.y.sub(p.x.mul(0.012)).sub(4), bahn = band(abs(q).sub(6.6), 0.17).max(band(abs(q).sub(7.5), 0.09)).max(band(abs(q).sub(20.5), 0.15)), c = fract(p.x.div(15.4)).sub(0.5).mul(15.4), r = (a, b, d) => band(abs(c).sub(a), d).mul(step(abs(q), b + d)).max(band(abs(q).sub(b), d).mul(step(abs(c), a + d)));
  const piazza = bahn.max(r(5.9, 4.6, 0.15)).max(r(3.6, 2.5, 0.12)).max(band(c.abs().sub(7.7), 0.13).mul(step(abs(q), 6.6))), piazzetta = band(abs(x2.sub(8)).sub(9), 0.16).max(band(abs(x2.sub(8)).sub(3.4), 0.13)).max(band(fract(z2.div(9.6)).sub(0.5).mul(9.6), 0.13).mul(step(abs(x2.sub(8)), 9)));
  return mix(piazza, piazzetta, step(48, p.y)).mul(step(p.y, 143)).clamp(0, 1);
};
export function stoffeBauen(materialien, T, R) {
  const u = uv(), w = positionWorld, zufall = attribute('teil', 'vec2').x, rausch = p => texture(R, p), N = normalWorldGeometry;
  const foto = (n, p) => { const q = p.div(GROESSE[n]), b = texture(T[n + 'N'], q); return { f: texture(T[n + 'F'], q).rgb.div(vec3(...T.mittel[n])), roh: b, rauh: b.z, h: b.w }; };
  const wand = smoothstep(0.5, 0.2, abs(N.y)), versatz = vec2(fract(zufall.mul(17.3)), fract(zufall.mul(5.7))).mul(4);
  const setze = (n, f, k, kraft = 1, rauh = null) => { const m = materialien[n]; m.colorNode = f; m.normalNode = neigung(k.roh, kraft); m.roughnessNode = rauh ?? k.rauh; };
  const blick = w.sub(cameraPosition).normalize(), spiegel = blick.reflect(N), flach = (f0, e = 5) => pow(float(1).sub(abs(dot(blick, N))).clamp(0, 1), e).mul(1 - f0).add(f0);
  const glanz = (n, f0, stark, stufe = 3) => { materialien[n].emissiveNode = himmelFarbe(vec3(spiegel.x, abs(spiegel.y), spiegel.z), stufe).min(2).mul(flach(f0)).mul(stark).mul(smoothstep(-0.5, 0.2, spiegel.y)); };
  // Am Wasser: grüner Algenstreifen bis gut einen halben Meter über dem Wasserspiegel, unregelmäßig, darüber ein grauer Saum
  const kante = rausch(vec2(w.x.add(w.z), w.y).div(5)).x.sub(0.5).mul(0.5), algen = smoothstep(0.8, 0.3, w.y.add(kante)), saum = smoothstep(1.9, 0.6, w.y.add(kante)).mul(0.45).mul(wand);
  const amWasser = f => mix(f.mul(saum.oneMinus()), mix(vec3(0.03, 0.045, 0.022), vec3(0.075, 0.095, 0.035), rausch(w.xz.add(w.y).div(1.7)).y), algen.mul(0.92));

  // Istrien-Stein: fast weiß, mit schwarzer Kruste in Läufern und unter Vorsprüngen, grau an den Oberseiten; Quaderfugen auf großen Wänden
  const quaderart = { stein: [1.15, 0.52], steinhell: [0.95, 0.42], palastweiss: [1.05, 0.46] };
  for (const n of ['stein', 'steinhell', 'gelaender', 'turmstein', 'sockel', 'sims', 'kante', 'palastweiss', 'kaufhof']) {
    const klein = n === 'gelaender' || n === 'sims' || n === 'kante', k = foto('stein', u.add(versatz)), fl = rausch(vec2(w.x.add(w.z), w.y).div(vec2(7.3, 9.1))), lauf = rausch(vec2(w.x.add(w.z).div(13), w.y.div(90)).add(0.37)), fein = rausch(vec2(w.x.add(w.z), w.y.sub(w.z.mul(0.3))).div(4.7));
    const q = quaderart[n] ? quader(u, ...quaderart[n]) : { fuge: float(1), stein: zufall };
    const kruste = smoothstep(0.52, 0.8, lauf.x.mul(0.55).add(fl.y.mul(0.3)).add(fein.x.mul(0.22))).mul(wand).mul(MARKUS ? 0.45 : n === 'kaufhof' ? 0.35 : n === 'kante' ? 0 : 0.72), oben = smoothstep(0.5, 0.9, N.y).mul(n === 'kante' ? 0.1 : 0.5), unter = smoothstep(-0.2, -0.7, N.y).mul(0.3);
    let f = mix(vec3(grau(k.f)), k.f, 0.4).pow(vec3(0.8)).mul(ton(n)).mul(mix(0.86, 1.1, fl.w)).mul(mix(klein ? 0.86 : 0.83, 1.07, q.stein)).mul(mix(vec3(1), vec3(1.04, 0.97, 0.84), smoothstep(0.45, 0.8, fein.z).mul(0.7)));
    f = f.mul(mix(vec3(1), vec3(0.17, 0.165, 0.155), kruste)).mul(oben.add(unter).mul(fein.y.mul(0.8).add(0.5)).oneMinus()).mul(mix(0.36, 1, q.fuge));
    if (n !== 'kante') { const h = w.x.add(w.z), st = rausch(vec2(h.div(1.35), w.y.div(17))), st2 = rausch(vec2(h.div(0.42), w.y.div(9)).add(0.5)), regen = smoothstep(0.5, 0.85, st.y.mul(0.62).add(st2.x.mul(0.38))).mul(wand); f = f.mul(mix(vec3(1), vec3(0.5, 0.48, 0.44), regen.mul(MARKUS ? 0.62 : 0.5))).mul(mix(0.93, 1.05, rausch(vec2(h, w.y).div(0.9)).w)); }
    setze(n, amWasser(f), k, klein ? 0.45 : 0.7, mix(k.rauh, float(n === 'kante' ? 0.55 : 0.85), 0.6));
  }
  // Unter dem Brückenbogen: Sonnenflecken, die das bewegte Wasser an den Stein wirft
  { const p = w.xz, a = rausch(p.div(5.3).add(time.mul(vec2(0.021, 0.013)))).x, b = rausch(p.div(4.1).sub(time.mul(vec2(0.017, 0.024)))).y, netz = pow(float(1).sub(abs(a.sub(b)).mul(2.2)).clamp(0, 1), 5), ort = smoothstep(0.05, -0.35, N.y).mul(smoothstep(-M.bruecke.breiteHalb, 9, w.z)).mul(smoothstep(6.8, 2.5, w.y));
    const schein = smoothstep(0.05, -0.35, N.y).mul(smoothstep(-16, 10, w.z).mul(0.7).add(0.3)).mul(0.012);
    materialien.stein.emissiveNode = materialien.stein.colorNode.mul(vec3(0.85, 0.95, 0.8).mul(schein).add(vec3(...LICHT.sonne).mul(netz.mul(ort).mul(0.08)))); }

  // Putz der Häuser: Farbe je Haus, ausgeblichen und fleckig; unten und an schadhaften Stellen bricht alter Putz mit Backstein durch
  const palette = [0xb98a72, 0xa0604d, 0xc9ad7c, 0xc2a795, 0xb5ac9b, 0xbf9a66, 0xa8786a, 0xcbbfa6].map(farbe);
  for (const n of ['putz1', 'putz2', 'putz3', 'putz4', 'putz5', 'kulisse']) {
    const p = u.add(versatz), k = foto('putz', p), alt = foto('putzalt', p.add(3.7)), fl = rausch(u.div(vec2(29, 23)).add(zufall)), fl2 = rausch(u.div(vec2(8.3, 9.7)).add(zufall)), lauf = rausch(u.div(vec2(12, 95)).add(zufall.mul(5)));
    const schaden = n === 'kulisse' ? float(0) : smoothstep(0.62, 0.74, fl.x.mul(0.5).add(fl2.y.mul(0.17)).add(alt.h.mul(0.33)).add(smoothstep(4.2, 0.9, w.y).mul(0.2))).mul(wand);
    const grund = n === 'kulisse' ? palette.reduce((a, c, i) => mix(a, c, step(i / palette.length, zufall)), palette[0]) : ton(n);
    const verblasst = mix(grund, vec3(grau(grund)).mul(vec3(1.12, 1.06, 0.98)), smoothstep(0.35, 0.8, fl2.x).mul(0.45));
    const frisch = mix(vec3(grau(k.f)), k.f, 0.2).pow(vec3(1.25)).mul(verblasst).mul(mix(0.76, 1.14, fl.y)).mul(smoothstep(0.48, 0.78, lauf.z).mul(smoothstep(0.3, 0.6, fl.w)).mul(0.42).oneMinus());
    const unten = smoothstep(3.0, 0.9, w.y.add(fl2.z.sub(0.5).mul(1.6))), f = mix(frisch, mix(alt.f.mul(vec3(...T.mittel.putzalt)).mul(0.85), alt.f.mul(grund), 0.35), schaden).mul(mix(vec3(1), vec3(0.62, 0.61, 0.57), unten.mul(0.8)));
    const m = materialien[n]; m.colorNode = f; m.roughnessNode = mix(k.rauh, alt.rauh, schaden); m.normalNode = neigung(mix(k.roh, alt.roh, schaden), 0.8);
  }
  { const k = foto('putzalt', u.add(versatz)), q = quader(u, 0.26, 0.072, 0.01), fl = rausch(u.div(6).add(zufall)); setze('backstein', mix(vec3(0.42, 0.37, 0.31), ton('backstein').mul(mix(0.7, 1.25, q.stein)), q.fuge).mul(mix(0.7, 1.15, fl.x)).mul(grau(k.f).mul(0.3).add(0.7)), k, 0.5); }

  // Trachytplatten: glatt, grau, je Platte ein eigener Ton; morgens an einigen Stellen noch feucht
  { const q = quader(u, 0.8, 0.39, 0.012), k = foto('pflaster', u.add(vec2(q.stein.mul(7), q.stein.mul(3)))), streif = MARKUS ? streifen(w.xz) : float(0), fl = rausch(u.div(17)), nass = smoothstep(MARKUS ? 0.72 : 0.5, MARKUS ? 0.95 : 0.72, rausch(u.div(7.3)).y.mul(0.75).add(k.h.mul(0.25))), rand = smoothstep(0.0, 1.0, q.fuge);
    const f = mix(vec3(grau(k.f)), k.f, 0.6).pow(vec3(0.9)).mul(mix(0.74, 1.18, q.stein)).mul(mix(0.84, 1.1, fl.x)).mul(mix(1, 0.7, nass)).mul(mix(0.3, 1, rand)), r = mix(k.rauh.mul(0.4).add(0.42), float(0.2), nass.mul(rand));
    for (const n of ['pflaster', 'pflasterfern']) { setze(n, MARKUS ? mix(f.mul(ton(n)), mix(vec3(grau(k.f)), k.f, 0.4).mul(vec3(0.39, 0.37, 0.325)).mul(mix(0.85, 1.1, fl.x)).mul(mix(1, 0.7, nass)).mul(mix(0.5, 1, quader(u, 1.3, 9, 0.012).fuge)), streif.mul(smoothstep(0.15, 0.5, rausch(u.div(2.6)).z.add(k.h.mul(0.35)))).mul(0.9)).mul(mix(vec3(0.84, 0.8, 0.74), vec3(1.06, 1.03, 0.98), rausch(u.div(31)).y)) : f.mul(ton(n)), k, 0.7, r); materialien[n].emissiveNode = himmelFarbe(vec3(spiegel.x, abs(spiegel.y).add(0.08), spiegel.z).normalize(), 4).min(1.6).mul(flach(0.03)).mul(nass.mul(MARKUS ? 0.3 : 0.14).add(0.05)).mul(rand); } }
  { const seite = step(M.bruecke.breiteHalb, abs(w.z)), p = mix(vec2(w.z, w.x.add(w.y)), vec2(w.x, w.z.add(w.y)), seite).add(vec2(zufall.mul(9), 0)), q = quader(vec2(p.x, 0.5), 1.35, 1, 0.01), k = foto('pflaster', p.add(q.stein.mul(5))), fl = rausch(u.div(7).add(zufall)), tritt = smoothstep(0.5, 0.9, N.y);
    for (const n of ['stufe', 'setzstufe']) setze(n, mix(vec3(grau(k.f)), k.f, 0.5).mul(ton(n)).mul(mix(0.85, 1.15, q.stein)).mul(mix(0.85, 1.15, fl.x)).mul(mix(0.68, 1, tritt)).mul(mix(0.35, 1, q.fuge)), k, 0.6, k.rauh.mul(0.4).add(0.4)); }
  { const p = vec2(w.z, w.y), q = quader(p, 1.1, 0.42, 0.018), k = foto('stein', p.add(q.stein)); setze('ufermauer', amWasser(k.f.mul(ton('ufermauer')).mul(mix(0.7, 1.2, q.stein)).mul(mix(0.3, 1, q.fuge))), k); }

  // Ziegeldach: Ziegelreihen laufen immer in Richtung des Gefälles
  { const d = N.xz.add(vec2(0.0001, 0.0002)).normalize(), p = vec2(w.x.mul(d.y).sub(w.z.mul(d.x)), dot(w.xz, d).negate().div(max(N.y, 0.3))), k = foto('dach', p.add(versatz)), fl = rausch(p.div(9).add(zufall)), moos = smoothstep(0.55, 0.8, fl.y).mul(0.6);
    setze('ziegeldach', mix(vec3(grau(k.f)), k.f, 0.5).mul(ton('ziegeldach')).mul(mix(0.7, 1.2, fl.x)).mul(mix(vec3(1), vec3(0.6, 0.66, 0.5), moos)), k, 1); }
  // Holz: Pfähle (unten nass und bewachsen), Planken für Boote und Anleger, dunkle alte Ladenfronten mit abgegriffener Farbe
  { const k = foto('holz', u.add(versatz)); setze('pfahl', mix(mix(vec3(grau(k.f)), k.f, 0.35).mul(ton('pfahl')).mul(mix(1.25, 0.85, zufall)), mix(vec3(0.02, 0.028, 0.016), vec3(0.06, 0.075, 0.03), k.h), smoothstep(1.0, 0.35, w.y.add(kante)).mul(0.92)), k); }
  for (const n of ['bootholz', 'steg']) { const k = foto('planken', u.add(versatz)); setze(n, mix(vec3(grau(k.f)), k.f, 0.18).mul(ton(n)).mul(mix(0.6, 1.2, k.h)).mul(mix(0.72, 1.18, rausch(w.xz.add(w.y).div(1.9)).x)), k, 0.9); }
  { const p = u.add(versatz), k = foto('holz', p), fl = rausch(p.div(2.1)), ab = smoothstep(0.55, 0.75, fl.x.mul(0.6).add(k.h.mul(0.4))), brett = smoothstep(0.0, 0.012, abs(fract(u.x.div(0.125)).sub(0.5)).mul(0.125).sub(0.0)); setze('ladentor', mix(farbe(0x363e40), ton('ladentor'), step(0.55, hash(vec2(floor(w.x.abs().sub(M.laden.tor).div(M.laden.feld)), floor(w.z.div(2)).add(step(0, w.x).mul(7)))))).mul(grau(k.f).mul(0.6).add(0.4)).mul(mix(vec3(1), vec3(1.9, 1.7, 1.5), ab.mul(0.5))).mul(mix(0.35, 1, brett)), k, 0.8); }
  // Fensterläden: schräge Lamellen, in der Ferne weich ausgeblendet, die Farbe verwittert
  for (const n of ['laden1', 'laden2', 'laden3', 'lamelle']) { const k = foto('holz', u.add(versatz)), lam = fract(u.y.div(0.058)), b = fwidth(u.y).div(0.058).clamp(0, 1), schatten = n === 'lamelle' ? float(1) : mix(smoothstep(0.0, 0.75, lam).mul(0.75).add(0.3), 0.68, b), rand = n === 'lamelle' ? float(0) : step(0.19, abs(u.x)).mul(0.6);
    const m = materialien[n]; m.colorNode = ton(n).mul(mix(0.75, 1.3, zufall)).mul(mix(schatten, 1, rand)).mul(grau(k.f).mul(0.45).add(0.6)); m.roughnessNode = float(0.72); }
  { const fl = rausch(w.xz.add(w.y).div(1.1)); materialien.rahmen.colorNode = ton('rahmen').mul(mix(0.6, 1.1, fl.x)); materialien.eisen.colorNode = ton('eisen').mul(mix(vec3(0.8), vec3(1.9, 1.3, 0.9), smoothstep(0.6, 0.85, fl.y))); }
  { const falte = rausch(vec2(w.z.add(w.x).div(0.9), w.y.div(6))); for (const n of ['markise', 'markiserot']) { const lg = w.z.add(w.x), naht = smoothstep(0, 0.012, abs(fract(lg.div(0.92)).sub(0.5)).mul(0.92)), dreck = rausch(vec2(lg.div(2.3), w.y.div(3.1))); materialien[n].colorNode = mix(ton(n), vec3(grau(ton(n))).mul(1.5), smoothstep(0.4, 0.8, dreck.y).mul(0.4)).mul(mix(0.6, 1.25, falte.x)).mul(mix(0.6, 1, naht)).mul(mix(1, 0.68, smoothstep(0.55, 0.85, dreck.z))); } const t = rausch(u.div(vec2(1.2, 2.7)).add(zufall)); materialien.plane.colorNode = mix(ton('plane'), farbe(0x26343d), step(0.6, zufall)).mul(mix(0.7, 1.25, t.x)); }
  materialien.palina.colorNode = mix(mix(farbe(0x27507f), ton('palina'), smoothstep(0.48, 0.52, abs(fract(u.y.div(0.95).add(u.x.div(0.66))).sub(0.5)).mul(2))), vec3(0.03, 0.045, 0.022), smoothstep(2.75, 2.2, w.y.add(2)).mul(0.9)).mul(rausch(w.xz.add(w.y).div(2)).x.mul(0.4).add(0.75));
  // Blei: stumpfes Grau mit hellen Oxidflecken und Läufern
  { const fl = rausch(u.div(vec2(2.3, 5))), l2 = rausch(u.div(vec2(5, 0.6))); materialien.blei.colorNode = ton('blei').mul(mix(0.62, 1.2, fl.x)).mul(mix(0.8, 1.08, l2.y)).mul(MARKUS ? mix(vec3(0.8, 0.86, 0.92), vec3(1.25, 1.24, 1.2), smoothstep(0.6, 0.9, rausch(vec2(u.x.div(1.6), u.y.div(14))).x)) : vec3(1)); materialien.blei.roughnessNode = mix(0.42, 0.75, fl.y); }
  glanz('blei', 0.03, 0.25, 6); glanz('boot', 0.04, 0.22, 5); glanz('messing', 0.6, 0.9, 5); materialien.messing.emissiveNode = materialien.messing.emissiveNode.mul(vec3(1.0, 0.62, 0.22)); materialien.polster.colorNode = ton('polster').mul(rausch(w.xz.add(w.y).div(0.7)).x.mul(0.9).add(0.55)); glanz('metall', 0.6, 0.8, 4); glanz('eisen', 0.04, 0.16, 5); glanz('bootblau', 0.04, 0.5, 4); glanz('kante', 0.03, 0.2, 5);
  { const k = foto('holz', u.add(versatz)); setze('altholz', mix(vec3(grau(k.f)), k.f, 0.3).mul(ton('altholz')), k); }
  // Blumen: jedes Blatt ein eigener Ton, etwas Licht scheint hindurch
  { const z = fract(sin(dot(floor(w.mul(23)), vec3(12.99, 78.23, 37.72))).mul(43758.5)); materialien.laub.colorNode = mix(ton('laub').mul(0.6), vec3(0.11, 0.17, 0.035), z); materialien.bluete.colorNode = mix(mix(ton('bluete'), farbe(0xd8667a), step(0.5, zufall)), farbe(0xe9d6d2), step(0.82, zufall)).mul(mix(0.7, 1.2, z)); }
  materialien.laternenglas.colorNode = vec3(0.5, 0.44, 0.34); materialien.laternenglas.emissiveNode = vec3(1.0, 0.62, 0.3).mul(1.5);
  if (MARKUS) {
    { const t = texture(mosaikbild(), u); materialien.mosaik.colorNode = t.rgb; materialien.mosaik.roughnessNode = float(0.5); materialien.mosaik.emissiveNode = t.rgb.mul(himmelFarbe(vec3(spiegel.x, abs(spiegel.y).add(0.2), spiegel.z).normalize(), 4).min(1.5)).mul(0.28); const z = texture(uhrbild(), u); materialien.uhr.colorNode = z.rgb; }
    // Marmorplatten: jede Tafel ein anderer Stein, grau, creme, rosa oder grünlich, mit Adern und dunklen Läufern
    { const q = quader(u, 1.15, 2.05, 0.014), p = u.add(vec2(q.stein.mul(31), q.stein.mul(17))), a = rausch(p.div(vec2(3.1, 5.2))), b = rausch(vec2(p.x.div(1.9), p.y.div(6.5)).add(a.xy.mul(0.22))), ader = smoothstep(0.16, 0, abs(b.x.sub(0.5))).mul(b.z), k = foto('stein', p), lauf = rausch(vec2(u.x.div(11), u.y.div(80))), z = q.stein;
      const art = mix(mix(mix(vec3(0.62, 0.6, 0.56), vec3(0.72, 0.66, 0.55), step(0.4, z)), vec3(0.56, 0.45, 0.39), step(0.7, z)), vec3(0.42, 0.47, 0.42), step(0.88, z));
      setze('marmorwand', art.mul(mix(0.66, 1.08, a.y.mul(0.6).add(b.y.mul(0.4)))).mul(mix(vec3(1), vec3(0.6, 0.59, 0.6), ader.mul(0.75))).mul(mix(vec3(grau(k.f)), vec3(1), 0.6)).mul(mix(0.45, 1, q.fuge)).mul(mix(1, 0.5, smoothstep(0.55, 0.8, lauf.x.mul(0.7).add(a.z.mul(0.3))))), k, 0.25, mix(float(0.42), float(0.75), a.z)); }
    // Rautenmuster des Dogenpalasts aus hellen und rosa Steinen
    { const st = vec2(0.3, 0.15), c = floor(u.div(st)), q = { fuge: smoothstep(0, 0.012, min(fract(u.x.div(0.3)).mul(0.3), fract(u.y.div(0.15)).mul(0.15))).max(smoothstep(0.004, 0.02, fwidth(u.x).add(fwidth(u.y)))) }, m = c.add(0.5).mul(st), d = abs(fract(m.x.div(3.6)).sub(0.5)).mul(2).add(abs(fract(m.y.div(3.6)).sub(0.5)).mul(2)), linie = step(0.62, fract(d.mul(1.5).add(0.3))), z = hash(c), k = foto('stein', u.add(z)), fl = rausch(vec2(u.x.div(9), u.y.div(13)));
      const f = mix(vec3(0.72, 0.64, 0.54), vec3(0.59, 0.42, 0.345), linie).mul(mix(0.86, 1.1, z)), mitte = vec3(0.66, 0.535, 0.445), fern = fwidth(u.x).add(fwidth(u.y)); setze('palastrosa', mix(f, mitte, smoothstep(0.5, 1.8, fern)).mul(mix(vec3(grau(k.f)), vec3(1), 0.4)).mul(mix(0.62, 1, q.fuge)).mul(mix(0.8, 1.08, fl.x)), k, 0.5); }
    for (const n of ['granit', 'granitrot']) { const a = rausch(vec2(w.x.sub(w.z), w.y.add(w.x)).div(0.83)), b = rausch(vec2(w.x.sub(w.z), w.y).div(2.7)); materialien[n].colorNode = ton(n).mul(mix(0.82, 1.15, a.w)).mul(mix(0.75, 1.15, b.y)); materialien[n].roughnessNode = float(0.55); }
    { const l = rausch(vec2(w.x.add(w.z).div(3.1), w.y.div(24))), fl = rausch(w.xz.add(w.y).div(5)); materialien.kupfergruen.colorNode = mix(ton('kupfergruen').mul(mix(0.7, 1.25, l.x)), vec3(0.16, 0.17, 0.13), smoothstep(0.55, 0.85, l.y.mul(0.6).add(fl.x.mul(0.4))).mul(0.7)); }
    { const fl = rausch(w.xz.add(w.y).div(1.3)); glanz('gold', 0.75, 1.0, 4); materialien.gold.emissiveNode = materialien.gold.emissiveNode.mul(vec3(0.86, 0.56, 0.22)).mul(mix(0.55, 1.05, fl.y)).add(vec3(0.055, 0.036, 0.015)); materialien.gold.colorNode = ton('gold').mul(mix(0.6, 1.1, fl.x)); glanz('bronze', 0.12, 0.4, 6); materialien.bronze.emissiveNode = materialien.bronze.emissiveNode.mul(vec3(1.0, 0.72, 0.45)); { const br = rausch(vec2(w.x.add(w.z), w.y).div(vec2(1.9, 3.7))); materialien.bronze.colorNode = mix(ton('bronze').mul(mix(0.7, 1.4, br.x)), vec3(0.075, 0.105, 0.08), smoothstep(0.45, 0.8, br.y).mul(0.5)); materialien.bronze.emissiveNode = materialien.bronze.emissiveNode.mul(0.45); } materialien.sternblau.colorNode = ton('sternblau').mul(mix(0.7, 1.2, fl.x)); materialien.stoffweiss.colorNode = ton('stoffweiss').mul(mix(0.75, 1.05, fl.z)); }
    materialien.rosaglas.colorNode = ton('rosaglas'); materialien.rosaglas.emissiveNode = vec3(0.55, 0.3, 0.24).mul(0.35);
    { const fl = rausch(w.xy.div(vec2(16, 9))); materialien.fern.colorNode = mix(vec3(0.52, 0.42, 0.34), vec3(0.62, 0.55, 0.46), step(0.5, hash(floor(w.xx.div(11))))).mul(mix(0.75, 1.1, fl.x)); }
    { const fl = rausch(w.xz.add(w.y).div(0.6)); materialien.taube.colorNode = ton('taube').mul(mix(0.45, 1.1, fl.x)); glanz('domglas', 0.05, 0.6, 3); materialien.domglas.colorNode = vec3(0.022, 0.024, 0.026).mul(mix(0.5, 1.6, rausch(u.div(3)).x)); }
  }
  // Türen und Ladenfronten aus gestrichenem Holz, Marmorscheiben mit Adern
  { const k = foto('holz', u.add(versatz)), fl = rausch(w.xz.add(w.y).div(1.3)); setze('tuerholz', mix(ton('tuerholz'), farbe(0x22332b), step(0.55, hash(floor(w.xz.add(vec2(w.z, w.x).mul(0.37)).div(5))))).mul(grau(k.f).mul(0.7).add(0.35)).mul(mix(0.75, 1.2, fl.x)), k, 0.6, k.rauh.mul(0.5).add(0.25)); }
  for (const n of ['marmor', 'marmorgruen']) { const a = rausch(MARKUS ? vec2(w.x.add(w.z).div(1.7), w.y.div(4.3)) : w.xy.add(w.z).div(3.1)), ader = smoothstep(0.05, 0, abs(a.x.sub(0.5))).mul(MARKUS ? 0.12 : 0.22); materialien[n].colorNode = mix((MARKUS && n === 'marmor' ? mix(vec3(0.36, 0.2, 0.165), ton(n), 0.35) : ton(n)).mul(mix(0.75, 1.2, a.y)), vec3(0.5, 0.46, 0.41), ader); materialien[n].roughnessNode = float(0.4); }
  // Fenster: darin spiegelt sich unten das Haus gegenüber, darüber der Himmel. Jede kleine Scheibe steht etwas anders und wellt sich, wie altes Glas. Dahinter dunkle Zimmer, manchmal ein Vorhang oder Lampenlicht.
  for (const n of ['fenster', 'schaufenster']) { const laden = n === 'schaufenster', zelle = vec2(step(0, u.x), floor(u.y.div(laden ? 9 : 0.6))), h1 = hash(zelle.add(zufall.mul(91.7))), h2 = hash(zelle.add(zufall.mul(47.3)).add(5.1)), z3 = fract(zufall.mul(23.9));
    const wackel = vec3(h1.sub(0.5), h2.sub(0.5), h1.add(h2).mul(0.5).sub(0.5)).mul(laden ? 0.02 : 0.075), wellig = rausch(w.xz.add(w.y).div(2.9)).xyz.sub(0.5).mul(laden ? 0.02 : 0.05), sp = blick.reflect(N.add(wackel).add(wellig).normalize());
    const haus = mix(vec3(0.14, 0.11, 0.085), vec3(0.4, 0.29, 0.19), rausch(sp.xz.mul(1.3)).x), bild = mix(haus, himmelFarbe(vec3(sp.x, max(sp.y, 0.02), sp.z), 1).min(2.2), smoothstep(0.1, 0.2, sp.y.add(rausch(sp.xz.mul(2.1)).y.mul(0.12))));
    // Vorhang mit Falten an beiden Seiten; Blick ins Zimmer: Rückwand und Decke verschieben sich mit dem Standpunkt
    const quer = vec3(N.z, 0, N.x.negate()), bx = dot(blick, quer).div(max(abs(dot(blick, N)), 0.15)), by = blick.y.div(max(abs(dot(blick, N)), 0.15)), innen = vec2(u.x.sub(bx.mul(1.4)), u.y.add(by.mul(1.4)));
    const vorhang = step(laden ? 2 : 0.5, fract(zufall.mul(13.1))).mul(smoothstep(0.16, 0.24, abs(u.x).add(rausch(vec2(u.y.div(3), zufall)).x.mul(0.08)))), falten = sin(u.x.mul(70).add(sin(u.y.mul(2.2)).mul(1.4))).mul(0.22).add(0.75), tiefe = rausch(innen.div(laden ? 1.7 : 3.1).add(zufall)).xyz;
    const lampe = laden ? step(0.45, fract(zufall.mul(7.7))) : step(0.9, fract(zufall.mul(7.7))), m = materialien[n], zimmer = mix(vec3(0.02, 0.018, 0.016), vec3(0.085, 0.07, 0.055), smoothstep(0.35, 0.75, tiefe.x)).mul(laden ? 1.6 : 1), stoffton = mix(vec3(0.42, 0.39, 0.33), vec3(0.33, 0.2, 0.14), step(0.7, z3));
    m.colorNode = mix(zimmer, stoffton.mul(falten), vorhang).mul(0.8); m.roughnessNode = float(0.1);
    const warm = vec3(1.0, 0.56, 0.24).mul(lampe).mul(mix(smoothstep(0.2, 0.8, tiefe.y).mul(0.7).add(0.3), falten.mul(0.55), vorhang)).mul(laden ? 0.5 : 0.42).mul(smoothstep(-0.2, 1.6, innen.y).mul(0.6).add(0.4));
    if (laden) {   // Regale im Laden: Bretter, darauf Waren in vielen Tönen, von oben beleuchtet
      const q = vec2(innen.x.add(zufall.mul(17)).div(0.31), innen.y.div(0.52)), fach = floor(q), o = fract(q), h3 = hash(fach.add(round(zufall.mul(97)))), h4 = hash(fach.add(round(zufall.mul(97))).add(9.7)), ware = smoothstep(0.1, 0.16, o.x).mul(smoothstep(h4.mul(0.4).add(0.55), h4.mul(0.4).add(0.48), o.x)).mul(smoothstep(h3.mul(0.55).add(0.22), h3.mul(0.55).add(0.16), o.y)).mul(step(0.34, h3)), brett = step(0.9, o.y), tuch = mix(mix(vec3(0.34, 0.16, 0.09), vec3(0.42, 0.36, 0.26), h4), mix(vec3(0.12, 0.17, 0.2), vec3(0.3, 0.09, 0.08), h3), step(0.55, fract(h4.mul(7.3))));
      const regal = mix(mix(vec3(0.045, 0.032, 0.022), tuch, ware.mul(0.85)), vec3(0.16, 0.1, 0.06), brett), schein2 = smoothstep(-0.3, 1, o.y).mul(0.5).add(0.5).mul(smoothstep(3.4, 0.6, abs(innen.y.sub(1.9)).add(0.5)));
      m.colorNode = regal.mul(0.6); m.emissiveNode = bild.mul(flach(0.075, 4)).mul(0.95).add(regal.mul(schein2).mul(vec3(1.0, 0.7, 0.42)).mul(mix(0.1, 0.95, lampe))); continue; }
    m.emissiveNode = bild.mul(flach(0.075, 4)).mul(0.95).add(warm); }
}
