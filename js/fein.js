// Feine Bauteile: Baluster, Fenster mit Läden, Balkone, Laternen, Kamine, Dächer, Boote. Werden von rialto.js an ihren Platz gesetzt.
import * as THREE from 'three';
import { M } from './masse.js';
const K = M.kai, V = (x, y, z) => new THREE.Vector3(x, y, z);

// Gewölbte Fläche aus einer Rechenvorschrift f(u, v) -> [x, y, z], u und v von 0 bis 1
export function flaeche(b, mat, nu, nv, f, um = false) {
  const p = [], t = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...f(i / nu, j / nv)); t.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; um ? ix.push(a, a + 1, c + 1, a, c + 1, c) : ix.push(a, c + 1, a + 1, a, c, c + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix); g.computeVertexNormals();
  const q = g.attributes.uv, a = V(...f(0, 0.5)), e = V(...f(1, 0.5)), c = V(...f(0.5, 0)), d = V(...f(0.5, 1)); for (let l = 0; l < q.count; l++) q.setXY(l, q.getX(l) * a.distanceTo(e), q.getY(l) * c.distanceTo(d));
  return b.dazu(mat, g);
}
// Bauchiger Baluster wie an der echten Brücke: quadratischer Fuß und Kopf, dazwischen gedreht
const PROFIL = [[0.062, 0], [0.075, 0.03], [0.05, 0.07], [0.066, 0.13], [0.092, 0.22], [0.088, 0.3], [0.058, 0.43], [0.04, 0.55], [0.046, 0.6], [0.064, 0.62], [0.06, 0.66]];
export function baluster(b, x, y, z, h = 0.66, r = 1) { b.drehkoerper('gelaender', PROFIL.map(([a, c]) => [a * r, c * h / 0.66]), x, y, z, 10); b.box('gelaender', x, y + 0.01, z, 0.15 * r, 0.05, 0.15 * r); }

// Laterne: sechseckiges Glas, Rippen, Haube
export function laterne(b, x, y, z, g = 1) {
  b.rohr('laternenglas', [x, y, z], [x, y + 0.36 * g, z], 0.09 * g, 0.15 * g, 6);
  for (let i = 0; i < 6; i++) { const w = i * Math.PI / 3; b.stab('eisen', [x + Math.sin(w) * 0.092 * g, y, z + Math.cos(w) * 0.092 * g], [x + Math.sin(w) * 0.153 * g, y + 0.36 * g, z + Math.cos(w) * 0.153 * g], 0.016 * g, 0.016 * g); }
  b.rohr('eisen', [x, y + 0.36 * g, z], [x, y + 0.4 * g, z], 0.185 * g, 0.17 * g, 6); b.rohr('eisen', [x, y + 0.4 * g, z], [x, y + 0.55 * g, z], 0.17 * g, 0.04 * g, 6); b.rohr('eisen', [x, y + 0.55 * g, z], [x, y + 0.64 * g, z], 0.025 * g, 0.012 * g, 6); b.rohr('eisen', [x, y - 0.05 * g, z], [x, y, z], 0.04 * g, 0.1 * g, 6);
}
export function wandlaterne(b, x, y, z, rx, rz) {   // Arm aus der Wand in Richtung (rx, rz)
  const e = [x + rx * 0.85, y + 0.3, z + rz * 0.85]; b.rohr('eisen', [x, y + 0.3, z], e, 0.018, 0.014, 6); b.rohr('eisen', [x, y - 0.25, z], [x + rx * 0.5, y + 0.28, z + rz * 0.5], 0.014, 0.012, 6); b.rohr('eisen', e, [e[0], e[1] - 0.16, e[2]], 0.01, 0.01, 6); laterne(b, e[0], y - 0.5, e[2]);
}
export const LATERNEN = [20, 33.5, 47, 60.5].flatMap(z => [[M.ufer.sued + 0.75, z], [-M.ufer.sued - 0.75, z]]);
export function standlaterne(b, x, z) {
  b.box('gelaender', x, K + 0.09, z, 0.42, 0.18, 0.42); b.drehkoerper('eisen', [[0.13, 0.18], [0.14, 0.3], [0.08, 0.42], [0.075, 0.8], [0.1, 0.86], [0.055, 0.95], [0.045, 2.7], [0.07, 2.76], [0.03, 2.86], [0.03, 2.98]], x, K, z, 10); laterne(b, x, K + 3.0, z, 1.25);
}

// Wand mit eigenen Achsen: m = Stelle längs der Wand, y = Höhe, raus = Abstand vor der Wand. seite: 'w' (Wand bei x0), 'o' (x1), 'n' (z0), 's' (z1)
export function wand(b, h, seite) {
  const laengs = seite === 'w' || seite === 'o', fest = { w: h.x0, o: h.x1, n: h.z0, s: h.z1 }[seite], r = seite === 'w' || seite === 'n' ? -1 : 1, von = laengs ? h.z0 : h.x0, bis = laengs ? h.z1 : h.x1;
  const ort = (m, y, raus) => laengs ? [fest + r * raus, y, m] : [m, y, fest + r * raus];
  const N = laengs ? V(r, 0, 0) : V(0, 0, r), X = V(0, 1, 0).cross(N);   // X zeigt, von außen gesehen, nach rechts
  const kasten = (mat, m, y, raus, breit, hoch, dick) => { const [x, yy, z] = ort(m, y, raus + dick / 2); return laengs ? b.box(mat, x, yy, z, dick, hoch, breit) : b.box(mat, x, yy, z, breit, hoch, dick); };
  const form = (mat, s, tiefe, m, y, raus) => { const [x, yy, z] = ort(m, y, raus); return b.extrudiert(mat, s, tiefe, new THREE.Matrix4().makeBasis(X, V(0, 1, 0), N).setPosition(x, yy, z)); };
  const quer = laengs ? X.z : X.x;   // +1 oder -1: Richtung von X auf der Längsachse
  // Flügel eines Fensterladens: Angel bei m, öffnet zur Seite s (±1 längs), winkel 0 = flach an der Wand, 90 = senkrecht ab, 180 = zu
  const fluegel = (mat, m, y, raus, breit, hoch, s, winkel) => { const w = winkel * Math.PI / 180, d = laengs ? V(0, 0, s) : V(s, 0, 0), ri = d.multiplyScalar(Math.cos(w)).addScaledVector(N, Math.sin(w)), nn = V(0, 1, 0).cross(ri), g = new THREE.BoxGeometry(breit, hoch, 0.04), [x, yy, z] = ort(m, y, raus); return b.kasten(mat, g, [breit, hoch, 0.04], new THREE.Matrix4().makeBasis(ri, V(0, 1, 0), nn).setPosition(x + ri.x * breit / 2, yy, z + ri.z * breit / 2)); };
  return { von, bis, lang: bis - von, kasten, form, fluegel, ort, quer, laengs, N };
}
const rahmenform = (w, h, bogen, rand) => {   // Steinrahmen mit Öffnung; Nullpunkt = Mitte unten der Öffnung
  const r = w / 2, a = new THREE.Shape(), i = new THREE.Path(), R = r + rand;
  if (bogen) { a.moveTo(-R, 0); a.lineTo(R, 0); a.lineTo(R, h - r); a.absarc(0, h - r, R, 0, Math.PI); a.closePath(); i.moveTo(-r, 0.001); i.lineTo(-r, h - r); i.absarc(0, h - r, r, Math.PI, 0, true); i.lineTo(r, 0.001); i.closePath(); }
  else { a.moveTo(-R, 0); a.lineTo(R, 0); a.lineTo(R, h + rand); a.lineTo(-R, h + rand); a.closePath(); i.moveTo(-r, 0.001); i.lineTo(-r, h); i.lineTo(r, h); i.lineTo(r, 0.001); i.closePath(); }
  a.holes.push(i); a.curveSegments = 8; return a;
};
const scheibe = (w, h, bogen) => { const r = w / 2, s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(r, 0); if (bogen) { s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI); } else { s.lineTo(r, h); s.lineTo(-r, h); } s.closePath(); return s; };
// Ganzes Fenster: Glas hinten, davor Holzrahmen, Steinrahmen steht 14 cm vor, Sohlbank, Läden. y = Unterkante der Öffnung
export function fenster(b, W, m, y, w, h, o, rz) {
  W.form('fenster', scheibe(w, h, o.bogen), 0.015, m, y, 0.005); W.form('gelaender', rahmenform(w, h, o.bogen, o.rand ?? 0.13), 0.14, m, y, 0);
  const hk = o.bogen ? h - w / 2 : h; W.kasten('rahmen', m, y + h / 2, 0.02, 0.07, h - 0.02, 0.05); for (const s of [1, -1]) W.kasten('rahmen', m + s * (w / 2 - 0.03), y + hk / 2, 0.02, 0.06, hk, 0.05); W.kasten('rahmen', m, y + 0.04, 0.02, w, 0.08, 0.05); W.kasten('rahmen', m, y + hk * (o.bogen ? 1 : 0.68), 0.02, w, 0.06, 0.05); if (!o.bogen) W.kasten('rahmen', m, y + h - 0.03, 0.02, w, 0.06, 0.05);
  W.kasten('gelaender', m, y - 0.06, 0, w + 0.44, 0.12, 0.24);
  if (o.laden) { const zu = rz(), art = zu < 0.12 ? 'zu' : zu < 0.4 ? 'halb' : 'auf'; for (const s of [1, -1]) W.fluegel(o.laden, m + s * w / 2, y + hk / 2 + 0.01, 0.15, w / 2 - 0.01, hk - 0.02, s, art === 'zu' ? 180 : art === 'halb' ? 25 + rz() * 90 : 3 + rz() * 6); }
}
export function balkon(b, W, m, y, breit, stein) {   // Platte auf Konsolen, davor Baluster oder Eisengitter
  const tief = 0.75; W.kasten('gelaender', m, y - 0.08, 0, breit, 0.14, tief); for (let k = 0; k < 3; k++) W.kasten('gelaender', m + (k - 1) * (breit / 2 - 0.22), y - 0.28, 0, 0.16, 0.28, 0.5);
  const n = Math.round(breit / (stein ? 0.24 : 0.12)); W.kasten(stein ? 'gelaender' : 'eisen', m, y + 0.86, tief - (stein ? 0.2 : 0.08), breit, stein ? 0.1 : 0.04, stein ? 0.18 : 0.05);
  for (let i = 0; i <= n; i++) { const [x, yy, z] = W.ort(m - breit / 2 + 0.08 + (breit - 0.16) * i / n, y, tief - 0.1); stein ? baluster(b, x, yy, z, 0.8, 0.8) : b.rohr('eisen', [x, yy, z], [x, yy + 0.86, z], 0.009, 0.009, 4); }
  for (const s of [1, -1]) { const a = W.ort(m + s * (breit / 2 - 0.05), y + 0.86, 0), e = W.ort(m + s * (breit / 2 - 0.05), y + 0.86, tief - 0.05); b.stab(stein ? 'gelaender' : 'eisen', a, e, stein ? 0.14 : 0.04, stein ? 0.1 : 0.04); if (!stein) for (let i = 1; i < 5; i++) { const [x, yy, z] = W.ort(m + s * (breit / 2 - 0.05), y, i * 0.14); b.rohr('eisen', [x, yy, z], [x, yy + 0.86, z], 0.009, 0.009, 4); } else { const [x, yy, z] = W.ort(m + s * (breit / 2 - 0.05), y, 0.33); baluster(b, x, yy, z, 0.8, 0.8); } }
}
export function markise(b, W, m, y, breit) { const a = W.ort(m, y, 0.05), e = W.ort(m, y - 0.75, 1.5); b.stab('markise', a, e, breit, 0.03); W.kasten('markise', m, y - 0.87, 1.48, breit, 0.24, 0.02); for (const s of [1, -1]) { b.rohr('eisen', W.ort(m + s * (breit / 2 - 0.05), y - 1.0, 0), W.ort(m + s * (breit / 2 - 0.05), y - 0.76, 1.45), 0.014, 0.014, 5); } }

// Flach geneigtes Ziegeldach mit Überstand, First in Längsrichtung, dazu Giebeldreiecke und Kamine
export function dach(b, h, rz, fein = true) {
  const bx = h.x1 - h.x0, bz = h.z1 - h.z0, xm = (h.x0 + h.x1) / 2, zm = (h.z0 + h.z1) / 2, y = K + h.hoehe, ue = 0.45, hf = Math.min(bx, bz) * 0.17, zuX = bx > bz;
  // Walmdach: vier geneigte Flächen
  const X0 = h.x0 - ue, X1 = h.x1 + ue, Z0 = h.z0 - ue, Z1 = h.z1 + ue, ein = Math.min(bx, bz) / 2 + ue, A = zuX ? [X0 + ein, y + hf, zm] : [xm, y + hf, Z0 + ein], B = zuX ? [X1 - ein, y + hf, zm] : [xm, y + hf, Z1 - ein], u = y - 0.02;
  const d3 = (p, q, r) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...p, ...q, ...r], 3)); g.setIndex([0, 1, 2]); g.computeVertexNormals(); b.dazu('ziegeldach', g); };
  if (zuX) { b.viereck('ziegeldach', [[X0, u, Z1], [X1, u, Z1], B, A]); b.viereck('ziegeldach', [[X1, u, Z0], [X0, u, Z0], A, B]); d3([X0, u, Z0], [X0, u, Z1], A); d3([X1, u, Z1], [X1, u, Z0], B); }
  else { b.viereck('ziegeldach', [[X1, u, Z1], [X1, u, Z0], A, B]); b.viereck('ziegeldach', [[X0, u, Z0], [X0, u, Z1], B, A]); d3([X1, u, Z0], [X0, u, Z0], A); d3([X0, u, Z1], [X1, u, Z1], B); }
  b.box('sims', xm, y - 0.07, zm, bx + 2 * ue - 0.08, 0.1, bz + 2 * ue - 0.08);
  const zahl = fein ? 1 + Math.floor(rz() * 3) : rz() < 0.6 ? 1 : 0;
  for (let i = 0; i < zahl; i++) kamin(b, h.x0 + bx * (0.12 + 0.76 * rz()), y + 0.1, h.z0 + bz * (0.12 + 0.76 * rz()), 1.6 + rz() * 1.6, rz() < 0.4);
}
export function kamin(b, x, y, z, h, kelch) {   // der venezianische Kelch-Kamin oder ein einfacher gemauerter
  b.box('backstein', x, y + h / 2, z, 0.6, h, 0.6);
  if (kelch) b.drehkoerper('backstein', [[0.28, h], [0.32, h + 0.1], [0.62, h + 0.9], [0.66, h + 0.92], [0.66, h + 1.02], [0.0, h + 1.12]], x, y, z, 12); else { b.box('backstein', x, y + h + 0.05, z, 0.76, 0.12, 0.76); b.box('ziegeldach', x, y + h + 0.32, z, 0.7, 0.06, 0.5); for (const s of [1, -1]) b.box('backstein', x + s * 0.25, y + h + 0.2, z, 0.08, 0.2, 0.44); }
}

// Boote als gewölbter Rumpf. Bug zeigt nach -z
export function boot(b, q, nr = 0) {
  const l = q.l / 2, gondel = q.art === 'gondel', mat = gondel ? 'boot' : q.art === 'last' ? 'bootblau' : 'bootholz', hb = q.b / 2, tief = -0.22;
  const breit = t => hb * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), gondel ? 2.0 : 2.8)), gondel ? 0.85 : 0.6), bord = t => (gondel ? 0.34 : q.art === 'last' ? 0.62 : 0.36) + (gondel ? 1.0 * Math.pow(Math.abs(t), 4) : 0.34 * Math.pow(Math.abs(t), 2.6)), kiel = t => tief + (gondel ? 1.42 : 0.38) * Math.pow(Math.abs(t), gondel ? 5 : 4);
  const P = (t, p, innen = 0) => { const s = Math.sin(p * Math.PI / 2), c = Math.pow(1 - Math.cos(p * Math.PI / 2), 0.75), w = Math.max(0, breit(t) - innen); return [q.x + s * w * (0.78 + 0.22 * c), kiel(t) + innen + (bord(t) - kiel(t) - innen) * c, q.z + t * l]; };
  const n = 26, hin = (u, v) => P(-1 + 2 * v, -1 + 2 * u); flaeche(b, mat, 14, n, hin, true);
  for (const s of [1, -1]) for (let i = 0; i < n; i++) { const a = P(-1 + 2 * i / n, s), e = P(-1 + 2 * (i + 1) / n, s); b.stab(gondel ? 'boot' : 'bootholz', a, e, 0.06, 0.05); }   // Bordkante
  flaeche(b, gondel ? 'boot' : 'bootholz', 10, n, (u, v) => P(-1 + 2 * v, -1 + 2 * u, 0.05), false);   // Innenseite
  const decke = (mat2, t0, t1, hoch, falten = 0) => flaeche(b, mat2, 12, 16, (u, v) => { const t = t0 + (t1 - t0) * v, p = -1 + 2 * u, r = P(t, 1); return [q.x + p * (breit(t) + 0.035), r[1] + 0.03 + hoch * (1 - p * p) * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0.04, v))), 0.4) + falten * Math.sin(v * 41 + p * 3) * (1 - p * p), q.z + t * l]; }, false);
  // Bretterboden, immer höher als das Wasser (Spiegel bei 0, die Boote schaukeln um gut 3 cm); ohne ihn sieht man das Wasser im Boot
  const boden = (bis, y) => flaeche(b, 'bootholz', 6, 24, (u, v) => { const t = -bis + 2 * bis * v, c = Math.min(1, Math.max(0, (y - kiel(t)) / (bord(t) - kiel(t)))), k = 1 - Math.pow(c, 4 / 3), w = Math.sqrt(Math.max(0, 1 - k * k)) * breit(t) * (0.78 + 0.22 * c) - 0.03; return [q.x + (-1 + 2 * u) * Math.max(0, w), y, q.z + t * l]; }, false);
  if (!gondel) { boden(0.95, 0.08); for (let i = 0; i < 9; i++) { const t = -0.8 + i * 0.2; for (const s of [1, -1]) for (let j = 0; j < 5; j++) { const a = P(t, s * (0.5 + j * 0.095), 0.06), e = P(t, s * (0.5 + (j + 1) * 0.095), 0.06); if (e[1] > 0.06) b.stab('bootholz', a, e, 0.05, 0.035, new THREE.Vector3(-s, 1, 0)); } } }   // dazu Spanten an den Seiten
  if (gondel) { const offen = nr % 3 === 1; decke('boot', -0.96, -0.5, 0.06); decke('boot', 0.5, 0.96, 0.05);
    for (const s of [1, -1]) { for (let i = 0; i < n; i++) { const a = P(-1 + 2 * i / n, s * 0.93), e = P(-1 + 2 * (i + 1) / n, s * 0.93); b.stab('boot', [a[0] + s * 0.012, a[1], a[2]], [e[0] + s * 0.012, e[1], e[2]], 0.02, 0.03); } for (let i = 1; i < 10; i++) { const t = -0.8 + i * 0.16, a = P(t, s * 0.78), e = P(t, s); b.stab('boot', [a[0] + s * 0.014, a[1], a[2]], [e[0] + s * 0.014, e[1], e[2]], 0.035, 0.02); } }   // Zierleiste und senkrechte Leisten am Rumpf
    if (offen) {   // offene Gondel: Boden, Bänke mit roten Polstern, Lehne, Messingzierde
      boden(0.56, 0.075); b.box('boot', q.x, 0.22, q.z + 0.85, hb * 1.26, 0.36, 0.5); b.box('polster', q.x, 0.44, q.z + 0.83, hb * 1.36, 0.12, 0.5, 0.05); b.box('polster', q.x, 0.72, q.z + 1.12, hb * 1.25, 0.46, 0.09, 0.22); b.box('boot', q.x, 0.76, q.z + 1.2, hb * 1.36, 0.56, 0.05, 0.22);
      for (const s of [1, -1]) { b.box('boot', q.x + s * hb * 0.38, 0.2, q.z - 0.35, 0.36, 0.34, 0.36); b.box('polster', q.x + s * hb * 0.38, 0.4, q.z - 0.35, 0.36, 0.07, 0.36); b.drehkoerper('messing', [[0.05, 0], [0.06, 0.03], [0.02, 0.07], [0.035, 0.14], [0.015, 0.2], [0.03, 0.25], [0, 0.3]], q.x + s * hb * 0.86, 0.36, q.z + 0.2, 8); }
      b.box('polster', q.x, 0.05, q.z + 0.15, hb * 0.9, 0.015, 1.1);
    } else { decke('plane', -0.62, 0.66, 0.26, 0.014); for (const t of [-0.45, -0.15, 0.15, 0.45]) { const w = breit(t) + 0.045, y = P(t, 1)[1]; for (const s of [1, -1]) b.rohr('seil', [q.x + s * w, y + 0.03, q.z + t * l], [q.x + s * w * 0.96, y - 0.24, q.z + t * l + 0.05], 0.007, 0.007, 4); } }   // Plane, seitlich festgebunden
    const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(0.1, 0.02); f.quadraticCurveTo(0.03, 0.4, 0.09, 0.72); f.quadraticCurveTo(0.16, 0.98, -0.06, 1.04); f.quadraticCurveTo(-0.3, 1.02, -0.3, 0.84); f.quadraticCurveTo(-0.16, 0.88, -0.1, 0.78); f.quadraticCurveTo(-0.12, 0.4, 0, 0); f.closePath();
    const ma = new THREE.Matrix4().makeBasis(V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0)), bug = P(-0.985, 1); b.extrudiert('metall', f, 0.02, ma.clone().setPosition(q.x + 0.01, bug[1] - 0.42, bug[2])); for (let i = 0; i < 6; i++) b.box('metall', q.x, bug[1] - 0.42 + 0.24 + i * 0.085, bug[2] - 0.13, 0.02, 0.045, 0.2);
    b.box('bootholz', q.x + hb * 0.95, 0.62, q.z + l * 0.42, 0.07, 0.42, 0.12); if (offen) b.rohr('bootholz', [q.x + 0.2, 0.62, q.z - l * 0.3], [q.x - 0.12, 0.72, q.z + l * 0.5], 0.022, 0.026, 7); }   // Ruderstütze
  else { for (const t of q.art === 'last' ? [-0.7] : [-0.45, 0.1, 0.55]) { const w = Math.min(breit(t - 0.17 / l), breit(t + 0.17 / l)), c = (bord(t) - 0.17 - kiel(t)) / (bord(t) - kiel(t)), k = 1 - Math.pow(c, 4 / 3); b.box('bootholz', q.x, bord(t) - 0.14, q.z + t * l, 2 * (w * Math.sqrt(1 - k * k) * (0.78 + 0.22 * c) - 0.03), 0.05, 0.3); } if (q.art === 'last') decke('plane', -0.42, 0.72, 0.42, 0.02); }
  // Festmacherleine zum Ufer
  const land = Math.sign(q.x) * (M.ufer.sued + 0.15), z0 = q.z + l * 0.7, y0 = bord(0.7); if (Math.abs(q.x) > 14) for (let i = 0; i < 6; i++) { const L = t => [q.x + (land - q.x) * t, y0 + (K + 0.02 - y0) * t - Math.sin(Math.PI * t) * 0.16, z0 + t * 0.6]; b.rohr('seil', L(i / 6), L((i + 1) / 6), 0.012, 0.012, 4); }
}

// Blumenkasten mit Geranien: viele kleine Blätter und Blüten als Rauten, zufällig gestreut. raus = Abstand der Kastenmitte von der Wand
export function blumen(b, W, m, y, breit, raus, rz) {
  W.kasten('topf', m, y + 0.09, raus - 0.09, breit, 0.17, 0.18);
  const viele = (mat, zahl, gr, hoch, breitZu) => { const p = [], nn = [], ix = [], t = []; for (let i = 0; i < zahl; i++) {
    const l = (rz() - 0.5) * breit * breitZu, q = rz() * 2 - 1, h = Math.pow(rz(), 0.7) * hoch * (1 - 0.35 * Math.abs(q)), haengt = q > 0.35 && rz() < 0.6, c = V(...W.ort(m + l, y + 0.17 + (haengt ? -h * 0.8 : h), raus + q * 0.16 + (haengt ? 0.08 : 0)));
    const a = V(rz() - 0.5, rz() - 0.5, rz() - 0.5).normalize(), g = gr * (0.7 + rz() * 0.7), e = V(rz() - 0.5, rz() * 0.8, rz() - 0.5).cross(a).normalize(), d = a.clone().cross(e), N = W.N.clone().multiplyScalar(0.6 + q * 0.4).add(V(rz() - 0.5, 0.9, rz() - 0.5)).normalize(), k = p.length / 3;
    for (const [u, v] of [[-1, 0], [0, -0.7], [1, 0], [0, 0.7]]) { p.push(c.x + (e.x * u + d.x * v) * g, c.y + (e.y * u + d.y * v) * g, c.z + (e.z * u + d.z * v) * g); nn.push(N.x, N.y, N.z); t.push(u, v); } ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix); b.dazu(mat, g); };
  const f = breit / 0.9; viele('laub', Math.round(110 * f), 0.045, 0.24, 1.08); viele('bluete', Math.round(46 * f), 0.026, 0.3, 1.0);
}
// Dachantenne und Altane (die hölzerne Dachterrasse vieler venezianischer Häuser)
export function antenne(b, x, y, z, h, rz) { const w = rz() * 3.14, c = Math.cos(w), s = Math.sin(w); b.rohr('eisen', [x, y, z], [x, y + h, z], 0.018, 0.014, 5); for (const [oben, l, zahl] of [[0.12, 0.6, 6], [0.6, 0.4, 3]]) { const yy = y + h - oben; b.rohr('eisen', [x - c * l, yy, z - s * l], [x + c * l, yy, z + s * l], 0.01, 0.01, 4); for (let i = 0; i < zahl; i++) { const t = -l + 2 * l * i / (zahl - 1), q = 0.28 - i * 0.03; b.rohr('eisen', [x + c * t - s * q, yy, z + s * t + c * q], [x + c * t + s * q, yy, z + s * t - c * q], 0.006, 0.006, 3); } } }
export function altane(b, x, z, y, bx, bz) {
  const h = 2.3; for (const s of [1, 0, -1]) for (const q of [1, -1]) b.box('altholz', x + s * bx / 2, y + (h + 1) / 2, z + q * bz / 2, 0.12, h + 1, 0.12);
  b.box('altholz', x, y + h, z, bx + 0.3, 0.1, bz + 0.3); for (const q of [1, -1]) { for (const o of [0.5, 0.98]) b.box('altholz', x, y + h + o, z + q * bz / 2, bx + 0.1, 0.07, 0.07); for (const o of [0.5, 0.98]) b.box('altholz', x + q * bx / 2, y + h + o, z, 0.07, 0.07, bz); const n = Math.round(bx / 0.3); for (let i = 1; i < n; i++) b.box('altholz', x - bx / 2 + bx * i / n, y + h + 0.5, z + q * bz / 2, 0.04, 0.95, 0.04); }
}
