// Fassaden-Baukasten: Wände mit echten Öffnungen, darin tiefe Laibungen, Glas, Holzrahmen und Säulen. Dazu vier venezianische Haustypen und die zwei großen Paläste an der Rialtobrücke.
// Maße an der Wand: s = Stelle von der Wandmitte nach rechts (von außen gesehen), y = Höhe in der Welt, raus = Abstand vor der Wand (negativ = in der Wand).
import * as THREE from 'three';
import { M } from './masse.js';
import { wand, blumen, wandlaterne } from './fein.js';
const K = M.kai, V = (x, y, z) => new THREE.Vector3(x, y, z);

// Umriss einer Öffnung von links unten über den Bogen nach rechts unten; Nullpunkt = Mitte unten. h = Höhe bis zum höchsten Punkt
export function umriss(art, w, h, n = 10) {
  const r = w / 2, p = [[-r, 0]];
  if (art === 'eck') p.push([-r, h], [r, h]);
  else if (art === 'rund') { for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n); p.push([Math.cos(a) * r, h - r + Math.sin(a) * r]); } }
  else if (art === 'flach') { const f = w * 0.14; for (let i = 0; i <= n; i++) { const t = -1 + 2 * i / n; p.push([t * r, h - f * t * t]); } }
  else {   // venezianischer Spitzbogen: unten rund nach innen, oben geschweift zur Spitze
    const y0 = h - 1.55 * r, m = Math.max(2, Math.round(n / 4)), q = (a, b, c, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c, l = [];
    for (let i = 0; i <= m; i++) { const t = i / m; l.push([q(-r, -r, -0.45 * r, t), y0 + r * q(0, 0.62, 0.95, t)]); } for (let i = 1; i <= m; i++) { const t = i / m; l.push([q(-0.45 * r, -0.12 * r, 0, t), y0 + r * q(0.95, 1.15, 1.55, t)]); }
    p.push(...l, ...l.slice(0, -1).reverse().map(([x, y]) => [-x, y]));
  }
  p.push([r, 0]); return p.filter((a, i) => !i || Math.hypot(a[0] - p[i - 1][0], a[1] - p[i - 1][1]) > 1e-4);
}
export const bogenhoch = (art, w) => art === 'rund' ? w / 2 : art === 'spitz' ? 0.775 * w : 0;
// Linie nach außen versetzen (d < 0: nach innen)
export function versetzt(p, d) {
  return p.map((a, i) => { const v = p[i - 1] ?? null, n = p[i + 1] ?? null, nr = (a1, b1) => { const x = b1[0] - a1[0], y = b1[1] - a1[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; };
    const n1 = v ? nr(v, a) : nr(a, n), n2 = n ? nr(a, n) : n1, mx = n1[0] + n2[0], my = n1[1] + n2[1], l = Math.hypot(mx, my) || 1, k = Math.min(1.9, 1 / Math.max(0.2, (mx * n1[0] + my * n1[1]) / l)); return [a[0] + mx / l * d * k, a[1] + my / l * d * k]; });
}
const formAus = p => { const s = new THREE.Shape(); p.forEach((q, i) => i ? s.lineTo(...q) : s.moveTo(...q)); s.closePath(); return s; };
const loecherAus = p => { const s = new THREE.Path(); p.forEach((q, i) => i ? s.lineTo(...q) : s.moveTo(...q)); s.closePath(); return s; };

const SAEULE = [[1.45, 0], [1.45, 0.05], [1.2, 0.09], [1.0, 0.13], [0.88, 1], [1.05, 1.02], [1.35, 1.12], [1.6, 1.2]];   // Radien in Vielfachen, Höhen: bis 0,13 m Fuß, ab 1 Kapitell
const BALUSTER = [[0.06, 0], [0.05, 0.08], [0.09, 0.24], [0.085, 0.31], [0.042, 0.55], [0.064, 0.62], [0.06, 0.68]];

export class Fassade {
  constructor(b, h, seite, { fein = true, unten = K - 0.3, oben = K + h.hoehe, mat = h.mat, stein = 'gelaender' } = {}) {
    const w = wand(b, h, seite); Object.assign(this, { b, h, w, fein, unten, oben, mat, stein, lang: w.lang, mitte: (w.von + w.bis) / 2, loecher: [], n: fein ? 10 : 6, belegt: [] });
  }
  m(s) { return this.mitte + s * this.w.quer; }
  k(mat, s, y, raus, breit, hoch, dick) { return this.w.kasten(mat, this.m(s), y, raus, breit, hoch, dick); }   // y = Mitte, raus = hintere Seite
  lage(s, y, raus) { const [x, yy, z] = this.w.ort(this.m(s), y, raus), N = this.w.N.clone(), X = V(0, 1, 0).cross(N); return new THREE.Matrix4().makeBasis(X, V(0, 1, 0), N).setPosition(x, yy, z); }
  ort(s, y, raus) { return this.w.ort(this.m(s), y, raus); }
  loch(p, s, y) { this.loecher.push(p.map(([a, c]) => [a + s, c + y])); }
  flach(mat, p, s, y, raus) { return this.b.dazu(mat, new THREE.ShapeGeometry(Array.isArray(p) ? formAus(p) : p, 6), this.lage(s, y, raus)); }
  platte(mat, form, dick, s, y, raus) { return this.b.extrudiert(mat, Array.isArray(form) ? formAus(form) : form, dick, this.lage(s, y, raus)); }
  // Rahmen um eine Öffnung in einem Stück: Vorderseite, Laibung nach innen (tief) und die schmale Außenkante (vor)
  ring(mat, P, rand, tief, vor, s, y, aussen = true) {
    const Q = versetzt(P, rand), p = [], quad = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < P.length - 1; i++) { const f = (q, z) => [q[0], q[1], z]; quad(f(Q[i], vor), f(P[i], vor), f(P[i + 1], vor), f(Q[i + 1], vor)); quad(f(P[i], vor), f(P[i], -tief), f(P[i + 1], -tief), f(P[i + 1], vor)); if (aussen) quad(f(Q[i], vor), f(Q[i + 1], vor), f(Q[i + 1], 0), f(Q[i], 0)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); const t = new Float32Array(p.length / 3 * 2), N = g.attributes.normal; for (let i = 0; i < t.length / 2; i++) { const z = Math.abs(N.getZ(i)) > 0.5; t[i * 2] = z ? p[i * 3] : p[i * 3 + 2]; t[i * 2 + 1] = p[i * 3 + 1] + (z ? 0 : p[i * 3]); } g.setAttribute('uv', new THREE.BufferAttribute(t, 2));
    return this.b.dazu(mat, g, this.lage(s, y, 0));
  }
  saeule(s, y, hoch, r, raus, mat = this.stein) { const [x, , z] = this.ort(s, y, raus), kap = Math.min(0.32, r * 2.4), f = Math.min(1, r / 0.1); this.b.drehkoerper(mat, SAEULE.map(([a, c]) => [a * r, c < 0.14 ? c * f : c < 1.001 ? hoch - kap : hoch - kap + (c - 1) / 0.2 * kap]), x, y, z, this.fein ? 10 : 6); this.k(mat, s, y + hoch + 0.03, raus - r * 1.75, r * 3.5, 0.06, r * 3.5); }
  bal(s, y, hoch, raus, d = 1) { const [x, , z] = this.ort(s, y, raus); this.b.drehkoerper(this.stein, BALUSTER.map(([a, c]) => [a * d, c * hoch / 0.68]), x, y, z, this.balseg ?? (this.fein ? 7 : 4)); }
  gelaender(s, y, breit, raus, hoch = 0.85) { const n = Math.max(1, Math.round((breit - 0.1) / 0.23)); this.k(this.stein, s, y + 0.04, raus - 0.1, breit, 0.08, 0.2); this.k(this.stein, s, y + hoch - 0.05, raus - 0.11, breit, 0.1, 0.22); for (let i = 0; i < n; i++) this.bal(s - breit / 2 + breit * (i + 0.5) / n, y + 0.08, hoch - 0.18, raus); }

  // Glas mit Holzrahmen in einer Öffnung
  glas(p, s, y, w, h, t, art, holz = 'rahmen') {
    this.flach('fenster', p, s, y, -t); const hk = h - bogenhoch(art, w), kreuz = this.fein ? Math.max(1, Math.round(hk / 0.62)) : 1;
    if (this.fein) this.ring(holz, versetzt(p, -0.055), 0.055, t - 0.005, -t + 0.05, s, y, false);
    this.k(holz, s, y + h / 2 - 0.02, -t + 0.005, 0.075, h - 0.06, 0.06); this.k(holz, s, y + 0.045, -t + 0.005, w, 0.09, 0.05);
    for (let i = 1; i <= kreuz; i++) { const yy = i === kreuz && art !== 'eck' ? hk : hk * i / (kreuz + (art === 'eck' ? 1 : 0)); if (yy < h - 0.05) this.k(holz, s, y + yy, -t + 0.005, w, i === kreuz && art !== 'eck' ? 0.07 : 0.03, 0.045); }
  }
  // Ganzes Fenster. o: art, rand, t (Tiefe), laden, sims (Verdachung: 'flach', 'giebel', 'bogen'), gitter, bank
  fenster(s, y, w, h, o = {}, rz = Math.random) {
    const art = o.art ?? 'eck', p = umriss(art, w, h, this.n), rand = o.rand ?? 0.13, t = o.t ?? 0.26, vor = o.vor ?? 0.055;
    this.loch(versetzt(p, rand * 0.5), s, y); this.ring(this.stein, p, rand, t, vor, s, y); this.glas(p, s, y, w, h, t, art, o.holz);
    if (o.bank !== false) { this.k(this.stein, s, y - 0.05, -t, w + 2 * rand + 0.16, 0.1, t + 0.17); if (this.fein) for (const q of [1, -1]) this.k(this.stein, s + q * (w / 2 + rand * 0.4), y - 0.17, 0, 0.11, 0.15, 0.12); }
    const oben = y + h + rand;
    if (o.sims) { this.k(this.stein, s, oben + 0.05, 0, w + 2 * rand + 0.12, 0.1, 0.12); this.k(this.stein, s, oben + 0.14, 0, w + 2 * rand + 0.3, 0.08, 0.22);
      if (o.sims !== 'flach') { const B = w / 2 + rand + 0.17, H = B * 0.42, q = o.sims === 'giebel' ? [[-B, 0], [0, H], [B, 0]] : Array.from({ length: this.n + 1 }, (_, i) => { const a = -1 + 2 * i / this.n; return [a * B, H * (1 - a * a)]; }); this.platte(this.stein, [...q].reverse(), 0.07, s, oben + 0.18, 0); this.ring(this.stein, versetzt(q, -0.1), 0.1, -0.05, 0.22, s, oben + 0.18); } }
    if (o.gitter) { const n = Math.max(3, Math.round(w / 0.17)); for (let i = 1; i < n; i++) this.k('eisen', s - w / 2 + w * i / n, y + h / 2, 0.03, 0.018, h, 0.018); for (let i = 1; i < 4; i++) this.k('eisen', s, y + h * i / 4, 0.045, w + 0.1, 0.022, 0.014); }
    if (o.laden) { const hk = h - (art === 'rund' ? w * 0.42 : art === 'spitz' ? w * 0.5 : 0), zu = rz(), wi = zu < 0.12 ? 180 : zu < 0.34 ? 20 + rz() * 80 : 2 + rz() * 5; for (const q of [1, -1]) this.w.fluegel(o.laden, this.m(s + q * (w / 2 + 0.01)), y + hk / 2, vor + 0.03, w / 2 - 0.015, hk - 0.03, q * this.w.quer, wi); }
  }
  tuer(s, y, w, h, o = {}) {
    const art = o.art ?? 'rund', p = umriss(art, w, h, this.n), rand = o.rand ?? 0.2, t = 0.34, hk = h - bogenhoch(art, w); this.belegt.push([s - w / 2 - rand, s + w / 2 + rand]);
    this.loch(versetzt(p, rand * 0.5), s, y); this.ring(this.stein, p, rand, t, 0.07, s, y); this.flach('fenster', p, s, y, -t); this.k(this.stein, s, y + 0.04, -t, w + 0.5, 0.1, t + 0.3);
    for (const q of [1, -1]) { this.k(o.holz ?? 'tuerholz', s + q * w / 4, y + hk / 2, -t + 0.01, w / 2 - 0.02, hk - 0.05, 0.06); if (this.fein) for (const [a, c] of [[0.27, 0.42], [0.72, 0.38]]) this.k(o.holz ?? 'tuerholz', s + q * w / 4, y + hk * a, -t + 0.07, w / 2 - 0.2, hk * c, 0.022); }
    this.k(o.holz ?? 'tuerholz', s, y + hk, -t + 0.01, w, 0.1, 0.09); if (art !== 'eck' && this.fein) for (let i = 1; i < 6; i++) this.k('eisen', s - w / 2 + w * i / 6, y + hk + bogenhoch(art, w) * 0.42, -t + 0.03, 0.02, bogenhoch(art, w) * 0.8, 0.02);
    if (o.schluss) this.k(this.stein, s, y + h + rand * 0.5, 0, 0.26, rand + 0.2, 0.16);
  }
  // Ladenfront: großes Schaufenster mit Holzfront, Sockel, Tür und Blende (ohne Schrift)
  laden(s, y, w, h, o, rz) {
    const p = umriss(o.art ?? 'eck', w, h, this.n), t = 0.4, holz = o.holz ?? 'tuerholz', tb = Math.min(0.95, w * 0.42), q = rz() < 0.5 ? 1 : -1, hb = 0.42, hk = h - bogenhoch(o.art, w); this.belegt.push([s - w / 2 - 0.16, s + w / 2 + 0.16]);
    this.loch(versetzt(p, 0.08), s, y); this.ring(this.stein, p, 0.16, t, 0.05, s, y); this.flach('schaufenster', p, s, y, -t); this.k(this.stein, s, y + 0.03, -t, w, 0.08, t + 0.2);
    this.k(holz, s, y + hk - 0.16, -t + 0.02, w, 0.34, 0.14); this.k(holz, s - q * tb / 2, y + hb / 2 + 0.05, -t + 0.02, w - tb, hb, 0.12); for (const a of [-w / 2 + 0.04, w / 2 - 0.04, q * (w / 2 - tb)]) this.k(holz, s + a, y + hk / 2, -t + 0.02, 0.08, hk, 0.11);
    if (w - tb > 1.2) this.k(holz, s - q * tb / 2, y + hk / 2, -t + 0.02, 0.05, hk, 0.07); this.k(holz, s + q * (w / 2 - tb / 2), y + 0.35, -t + 0.02, tb - 0.1, 0.6, 0.06); this.k(holz, s + q * (w / 2 - tb / 2), y + 2.1, -t + 0.02, tb, 0.06, 0.08); this.k('messing', s + q * (w / 2 - tb + 0.16), y + 1.1, -t + 0.09, 0.03, 0.3, 0.03);
  }
  // Fensterreihe mit Säulen (Polifora). n Bögen im Abstand a, hs = Höhe bis zum Bogenanfang; masswerk = Vierpässe darüber
  polifora(s, y, n, a, hs, o = {}) {
    const art = o.art ?? 'spitz', d = 0.2, w = a - d, bh = bogenhoch(art, w), r = w / 2, masse = o.masswerk ? 0.62 : 0.14, B = n * a + d, H = hs + 0.12 + bh + masse, t = 0.52, X = i => (i - n / 2) * a;
    const R = umriss('eck', B, H); this.loch(versetzt(R, 0.08), s, y); this.ring(this.stein, R, 0.17, t, 0.06, s, y); if (this.fein) this.ring(this.stein, versetzt(R, 0.12), 0.06, 0, 0.1, s, y);
    const f = new THREE.Shape(), y0 = hs + 0.12; f.moveTo(-B / 2, y0); for (let i = 0; i < n; i++) for (const [px, py] of umriss(art, w, bh, this.n)) f.lineTo(X(i + 0.5) + px, y0 + py); f.lineTo(B / 2, y0); f.lineTo(B / 2, H); f.lineTo(-B / 2, H); f.closePath();
    if (o.masswerk) for (let i = this.fein ? 0 : 1; i <= (this.fein ? n : n - 1); i++) { const x = Math.max(-B / 2 + 0.3, Math.min(B / 2 - 0.3, X(i))), q = []; for (let j = 0; j < (this.fein ? 24 : 12); j++) { const w2 = j / (this.fein ? 24 : 12) * Math.PI * 2, ra = 0.12 * (1 + 0.75 * Math.pow(Math.abs(Math.cos(2 * w2)), 0.6)); q.push([x + Math.cos(w2) * ra, y0 + bh + 0.16 + Math.sin(w2) * ra]); } if (i > 0 && i < n) f.holes.push(loecherAus(q)); }
    this.platte(this.stein, f, 0.2, s, y, -0.17);
    if (this.fein) for (let i = 0; i < n; i++) this.ring(this.stein, umriss(art, w, bh, this.n), 0.06, 0, 0.07, s + X(i + 0.5), y + y0);   // feine Bogenleiste
    for (let i = 0; i <= n; i++) this.saeule(s + X(i), y, hs + 0.06, 0.082, -0.07, o.saeule ?? this.stein);
    for (let i = 0; i < n; i++) { const sx = s + X(i + 0.5), hh = hs + 0.12 + bh, p = umriss('eck', a, hh + 0.1); this.flach('fenster', p, sx, y, -t); this.k('rahmen', sx, y + hh / 2, -t + 0.005, 0.07, hh, 0.05); this.k('rahmen', s + X(i), y + hh / 2, -t + 0.005, 0.16, hh, 0.05); if (this.fein) for (const q of [0.3, 0.62]) this.k('rahmen', sx, y + hs * q, -t + 0.005, a, 0.035, 0.045); this.k('rahmen', sx, y + hs + 0.05, -t + 0.005, a, 0.09, 0.05); }
    if (o.brust) for (let i = 0; i < n; i++) this.gelaender(s + X(i + 0.5), y, w - 0.02, -0.07, 0.9); this.k(this.stein, s, y - 0.06, -t, B + 0.4, 0.13, t + 0.2);
    return { B, H };
  }
  balkon(s, y, breit, tief = 0.8, stein = true) {   // y = Oberkante der Platte
    this.k(this.stein, s, y - 0.07, 0, breit, 0.14, tief); this.k(this.stein, s, y - 0.17, 0, breit - 0.1, 0.06, tief - 0.08); const kz = Math.max(2, Math.round(breit / 1.15) + 1);
    for (let i = 0; i < kz; i++) { const x = s - breit / 2 + 0.18 + (breit - 0.36) * i / (kz - 1), f = [[0, 0], [tief - 0.14, 0], [tief - 0.16, -0.12], [tief * 0.55, -0.2], [tief * 0.42, -0.36], [0.05, -0.5], [0, -0.5]]; if (!this.fein) { this.k(this.stein, x, y - 0.32, 0, 0.16, 0.26, tief * 0.6); continue; } const N = this.w.N.clone(), X2 = V(0, 1, 0).cross(N), [px, py, pz] = this.ort(x, y - 0.2, 0); this.b.extrudiert(this.stein, formAus([...f].reverse()), 0.17, new THREE.Matrix4().makeBasis(N, V(0, 1, 0), X2.clone().negate()).setPosition(px + X2.x * 0.085, py, pz + X2.z * 0.085)); }
    if (stein) { this.gelaender(s, y, breit, tief - 0.13); for (const q of [1, -1]) { const x = s + q * (breit / 2 - 0.1); this.k(this.stein, x, y + 0.45, tief - 0.25, 0.2, 0.9, 0.24); this.k(this.stein, x, y + 0.93, tief - 0.28, 0.27, 0.08, 0.3); this.k(this.stein, x, y + 0.8, 0, 0.18, 0.1, tief - 0.2); for (let i = 0; i < 2; i++) this.bal(x, y + 0.08, 0.67, 0.14 + i * 0.24); } }
    else { const n = Math.round(breit / 0.115); this.k('eisen', s, y + 0.92, tief - 0.09, breit, 0.035, 0.05); this.k('eisen', s, y + 0.1, tief - 0.08, breit, 0.025, 0.025); for (let i = 0; i <= n; i++) this.k('eisen', s - breit / 2 + 0.03 + (breit - 0.06) * i / n, y + 0.5, tief - 0.075, 0.014, 0.86, 0.014); for (let i = 1; i < n; i += 4) { const [x, yy, z] = this.ort(s - breit / 2 + 0.03 + (breit - 0.06) * (i + 0.5) / n, y + 0.62, tief - 0.068), g = new THREE.TorusGeometry(0.045, 0.007, 4, 10); this.b.dazu('eisen', g, this.lage(s - breit / 2 + 0.03 + (breit - 0.06) * (i + 0.5) / n, y + 0.62, tief - 0.068)); }
      for (const q of [1, -1]) { const x = s + q * (breit / 2 - 0.02); this.k('eisen', x, y + 0.92, 0, 0.035, 0.035, tief - 0.05); for (let i = 1; i < 6; i++) this.k('eisen', x, y + 0.5, i * tief / 6.6, 0.014, 0.86, 0.014); } }
  }
  markise(s, y, breit, stoff = 'markise', weit = 1.55) { const a = this.ort(s, y, 0.05), e = this.ort(s, y - 0.7, weit); this.b.stab(stoff, a, e, breit, 0.02); const n = Math.round(breit / 0.3), z = []; for (let i = 0; i <= n; i++) { z.push([-breit / 2 + breit * i / n, -0.3]); if (i < n) z.push([-breit / 2 + breit * (i + 0.25) / n, -0.36], [-breit / 2 + breit * (i + 0.75) / n, -0.36]); } this.platte(stoff, [...z, [breit / 2, 0], [-breit / 2, 0]], 0.012, s, y - 0.7, weit - 0.01); this.k('eisen', s, y + 0.02, 0, breit, 0.09, 0.11);
    for (const q of [1, -1]) this.b.rohr('eisen', this.ort(s + q * (breit / 2 - 0.05), y - 0.95, 0), this.ort(s + q * (breit / 2 - 0.05), y - 0.71, weit - 0.05), 0.013, 0.013, 5); }
  band(y, hoch = 0.16, vor = 0.12) { this.k(this.stein, 0, y, 0, this.lang, hoch, vor); if (this.fein) this.k(this.stein, 0, y - hoch * 0.75, 0, this.lang, hoch * 0.5, vor * 0.55); }
  ecken(y0, y1, links = true, rechts = true) { const h = 0.42, n = Math.floor((y1 - y0) / h); for (let i = 0; i < n; i++) for (const q of [links && -1, rechts && 1]) if (q) { const b = i % 2 ? 0.62 : 0.4; this.k(this.stein, q * (this.lang / 2 - b / 2), y0 + (i + 0.5) * h, 0, b, h - 0.02, 0.05); } }
  gesims(y, art) {   // Traufgesims, y = Oberkante der Wand
    const L = this.lang, n = Math.round(L / (this.fein ? 0.42 : 0.8)); this.k(this.stein, 0, y - 0.62, 0, L, 0.1, 0.09); if (art === 'reich') this.k(this.stein, 0, y - 0.42, 0, L, 0.1, 0.14);
    for (let i = 0; i < n; i++) { const s = -L / 2 + (i + 0.5) * L / n; if (art === 'reich') { this.k(this.stein, s, y - 0.25, 0, 0.17, 0.22, 0.4); if (this.fein) this.k(this.stein, s, y - 0.27, 0.4, 0.13, 0.14, 0.05); } else this.k(this.stein, s, y - 0.22, 0, 0.13, 0.2, 0.3); } this.k(this.stein, 0, y - 0.07, 0, L, 0.14, art === 'reich' ? 0.52 : 0.36);
  }
  scheibe(s, y, r, mat = 'marmor') { const [x, , z] = this.ort(s, y, 0.0), g = new THREE.CylinderGeometry(r, r, 0.07, this.fein ? 20 : 10), k = this.lage(s, y, 0.02).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)); this.b.dazu(mat, g, k); const t = new THREE.TorusGeometry(r + 0.03, 0.035, 5, this.fein ? 20 : 10); this.b.dazu(this.stein, t, this.lage(s, y, 0.04)); }
  sockel(hoch = 0.75) {   // Steinsockel zwischen den Türen
    let a = -this.lang / 2; for (const [p, q] of [...this.belegt].sort((x, y) => x[0] - y[0])) { if (p - a > 0.05) this.k(this.stein, (a + p) / 2, K + hoch / 2, 0, p - a, hoch, 0.045); a = Math.max(a, q); } if (this.lang / 2 - a > 0.05) this.k(this.stein, (a + this.lang / 2) / 2, K + hoch / 2, 0, this.lang / 2 - a, hoch, 0.045);
  }
  fertig() {   // die Wand selbst mit allen gesammelten Öffnungen
    const L = this.lang / 2, f = formAus([[-L, this.unten], [L, this.unten], [L, this.oben], [-L, this.oben]]); for (const p of this.loecher) f.holes.push(loecherAus(p)); return this.b.dazu(this.mat, new THREE.ShapeGeometry(f, 1), this.lage(0, 0, 0));
  }
}
// Hauskörper: die Wände ohne Fenster und innen ein dunkler Kern, damit kein Licht durch die Öffnungen fällt
export function koerper(b, h, innen = 0.72) {
  for (const s of ['w', 'o', 'n', 's']) if (!h.fassaden?.includes(s)) new Fassade(b, h, s, { fein: false }).fertig();
  b.box('innen', (h.x0 + h.x1) / 2, K + h.hoehe / 2 - 0.1, (h.z0 + h.z1) / 2, h.x1 - h.x0 - 2 * innen, h.hoehe - 0.2, h.z1 - h.z0 - 2 * innen);
}

const LADEN = ['laden1', 'laden1', 'laden2', 'laden3'], TUCH = ['markise', 'markiserot', 'markise', 'plane'];
// Erdgeschoss am Ufer: Läden mit Markisen, Haustür, vergitterte Fenster
function erdgeschoss(f, eg, rz, handel) {
  const zahl = Math.max(2, Math.floor((f.lang - 0.5) / 2.75)), a = (f.lang - 0.5) / zahl, tor = Math.floor(rz() * zahl), art = ['eck', 'rund', 'flach'][Math.floor(rz() * 3)], holz = rz() < 0.5 ? 'tuerholz' : 'laden1', tuch = TUCH[Math.floor(rz() * 4)], bogen = art === 'rund'; let von = null, bis = null;
  for (let i = 0; i < zahl; i++) { const s = -f.lang / 2 + 0.25 + (i + 0.5) * a;
    if (i === tor) { f.tuer(s, K, 1.25, 2.75, { art: rz() < 0.6 ? 'rund' : 'eck', schluss: true }); if (f.fein && rz() < 0.6) { const [x, y, z] = f.ort(s + a / 2 - 0.12, K + 2.7, 0.03); wandlaterne(f.b, x, y, z, f.w.N.x, f.w.N.z); } }
    else if (handel) { f.laden(s, K, Math.min(2.15, a - 0.5), bogen ? 3.15 : 2.75, { art, holz }, rz); von ??= s - a / 2; bis = s + a / 2; if (rz() < 0.72 && f.fein) f.markise(s, K + (bogen ? 3.5 : 3.25), a - 0.16, tuch); }
    else { f.fenster(s, K + 1.25, 0.95, 1.35, { gitter: f.fein, rand: 0.15 }, rz); f.k(f.stein, s, K + 3.15, 0, 1.0, 0.09, 0.07); } }
}
function dinge(f, rz) {   // Regenrohr, Kabel, kleine Kästen
  const s = (rz() < 0.5 ? 1 : -1) * (f.lang / 2 - 0.16), o = f.oben - 0.35; f.b.rohr('kupfer', f.ort(s, K + 0.1, 0.11), f.ort(s, o, 0.11), 0.05, 0.05, 8); for (let y = K + 1.5; y < o; y += 2.6) f.k('eisen', s, y, 0.02, 0.14, 0.05, 0.16);
  if (!f.fein) return; const y = K + 3.72; f.k('eisen', 0, y, 0.005, f.lang - 0.3, 0.018, 0.018); f.k('kasten', -s + Math.sign(s) * 0.5, K + 1.62, 0.0, 0.2, 0.26, 0.07); f.b.rohr('eisen', f.ort(-s + Math.sign(s) * 0.5, K + 1.75, 0.03), f.ort(-s + Math.sign(s) * 0.5, y, 0.02), 0.012, 0.012, 5);
}
// Ein Wohnhaus oder Palazzo. h: geschosse, hoehe, typ
export function haus(b, h, seite, rz, fein = true, gruen = rz) {
  const f = new Fassade(b, h, seite, { fein }), typ = h.typ ?? 'schlicht', eg = 4.0, stock = h.geschosse, gh = (h.hoehe - 0.8 - eg) / (stock - 1), L = f.lang, laden = LADEN[Math.floor(rz() * 4)], nobel = typ !== 'schlicht';
  erdgeschoss(f, eg, rz, h.handel ?? rz() < 0.7);
  for (let g = 1; g < stock; g++) {
    const y = K + eg + (g - 1) * gh, letzt = g === stock - 1 && stock > 3, unterm = y + 0.12;
    if (nobel && !letzt && L > 6) {
      if (typ === 'barock') { const zahl = Math.max(2, Math.floor((L - 0.6) / 2.35)), a = (L - 0.6) / zahl; for (let i = 0; i < zahl; i++) { const s = -L / 2 + 0.3 + (i + 0.5) * a, balk = g === 1 && Math.abs(s) < a * 1.01; f.fenster(s, balk ? unterm + 0.02 : y + 0.72, 1.05, balk ? 2.3 : 1.75, { sims: g === 1 ? (i % 2 ? 'bogen' : 'giebel') : 'flach', rand: 0.16, laden: g > 1 ? laden : null, bank: !balk }, rz); } if (g === 1) f.balkon(0, unterm, Math.min(L - 0.8, a * (zahl % 2 ? 3 : 2) - 0.1), 0.8); }
      else { const gotik = typ === 'gotik', a = 1.12, n = L > 10.4 ? 5 : L > 8.6 ? 4 : 3, art = gotik ? 'spitz' : 'rund', q = f.polifora(0, unterm, n, a, gotik ? 1.42 : 1.72, { art, masswerk: gotik && g === 1 && gh > 3.1, brust: g > 1 }); if (g === 1) f.balkon(0, unterm - 0.02, q.B + 0.5, 0.8);
        const rest = (L - q.B) / 2 - 0.25, za = rest > 3.3 ? 2 : rest > 1.35 ? 1 : 0; for (let i = 0; i < za; i++) for (const v of [1, -1]) { const s = v * (q.B / 2 + 0.2 + rest * (i + 0.5) / za); f.fenster(s, unterm + 0.62, 0.86, gotik ? 1.95 : 1.8, { art, rand: 0.14, laden: rz() < 0.4 ? laden : null }, rz); if (!gotik && g === 1) f.scheibe(s, unterm + 2.72, 0.15, rz() < 0.5 ? 'marmor' : 'marmorgruen'); if (fein && g === 1 && gruen() < 0.35) blumen(b, f.w, f.m(s), unterm + 0.64, 0.9, 0.2, gruen); } }
    } else {
      const achse = 2.1 + rz() * 0.25, zahl = Math.max(2, Math.floor((L - 0.5) / achse)), a = (L - 0.5) / zahl, hoch = letzt ? 1.3 : 1.75, bogen = !letzt && rz() < 0.3, mitte = Math.floor(rz() * zahl), balk = !letzt && rz() < 0.65;
      for (let i = 0; i < zahl; i++) { const s = -L / 2 + 0.25 + (i + 0.5) * a, t = balk && i === mitte, wy = t ? unterm : y + (gh - hoch) * 0.48; f.fenster(s, wy, 0.98, t ? hoch + (wy, 0.62) : hoch, { art: bogen ? 'rund' : 'eck', rand: 0.12, laden, bank: !t }, rz); if (t) { f.balkon(s, unterm, 1.95, 0.72, rz() < 0.35); if (fein && gruen() < 0.8) blumen(b, f.w, f.m(s), unterm + 0.72, 1.7, 0.78, gruen); } else if (fein && gruen() < 0.2) blumen(b, f.w, f.m(s), wy + 0.02, 0.9, 0.2, gruen); }
    }
    if (g === 1 || nobel) f.band(y - 0.05, nobel ? 0.17 : 0.13, nobel ? 0.13 : 0.08);
  }
  if (nobel || rz() < 0.4) f.ecken(K + 0.75, f.oben - 0.65); f.gesims(f.oben, nobel ? 'reich' : 'einfach'); f.sockel(); dinge(f, rz); f.fertig();
}
// Der helle Palast nordwestlich der Brücke: drei Geschosse mit Doppelbogenfenstern, Pilastern, Friesen und Marmorscheiben (nach Art des Palazzo dei Camerlenghi)
export function palast(b, h, seite, rz) {
  const f = new Fassade(b, h, seite, { stein: 'gelaender' }), feld = 3.55, zahl = Math.floor((f.lang - 0.8) / feld), a = (f.lang - 0.8) / zahl, S = i => -f.lang / 2 + 0.4 + (i + 0.5) * a;
  const lage = [[0, 4.9], [4.9, 6.3], [11.2, 5.1]];
  for (let g = 0; g < 3; g++) { const y = K + lage[g][0], hh = lage[g][1];
    for (let i = 0; i < zahl; i++) { const s = S(i);
      if (g === 0) { for (const v of [1, -1]) { f.fenster(s + v * 0.78, y + 0.95, 0.92, 1.35, { gitter: true, rand: 0.15 }, rz); f.fenster(s + v * 0.78, y + 3.05, 0.92, 0.95, { gitter: true, rand: 0.13 }, rz); } }
      else for (const v of [1, -1]) { const hoch = g === 1 ? 4.1 : 3.3; f.fenster(s + v * 0.78, y + 0.85, 1.05, hoch, { art: 'rund', rand: 0.15, t: 0.34, vor: 0.09 }, rz); f.k(f.stein, s + v * 0.78, y + 0.36, 0, 1.2, 0.55, 0.06); f.k('marmor', s + v * 0.78, y + 0.36, 0.06, 0.86, 0.3, 0.015); f.scheibe(s, y + 0.85 + hoch - 0.1, 0.17, i % 2 ? 'marmor' : 'marmorgruen'); }
    }
    for (let i = 0; i <= zahl; i++) { const s = Math.max(-f.lang / 2 + 0.22, Math.min(f.lang / 2 - 0.22, S(i) - a / 2)); if (g === 0) { for (let j = 0; j < 8; j++) f.k(f.stein, s, y + 0.8 + j * 0.46, 0, 0.44, 0.42, 0.07); continue; } f.k(f.stein, s, y + hh / 2 - 0.1, 0, 0.36, hh - 0.6, 0.11); f.k(f.stein, s, y + 0.24, 0, 0.44, 0.42, 0.16); f.k(f.stein, s, y + hh - 0.62, 0, 0.46, 0.14, 0.18); f.k(f.stein, s, y + hh - 0.78, 0, 0.4, 0.18, 0.14); }
    if (g < 2) { const yy = y + hh; f.k(f.stein, 0, yy - 0.42, 0, f.lang, 0.1, 0.14); f.k(f.stein, 0, yy - 0.04, 0, f.lang, 0.16, 0.26); const n = Math.round(f.lang / 0.34); for (let j = 0; j < n; j++) f.k(f.stein, -f.lang / 2 + (j + 0.5) * f.lang / n, yy - 0.18, 0, 0.13, 0.13, 0.19); }
  }
  f.gesims(f.oben, 'reich'); f.sockel(0.7); f.fertig();
}
// Zinne nach Art des großen Kaufhofs: ausgeschnittene helle Platte mit Kugel
export function zierzinne(b, F, s, y, fein = true) {
  const l = [[0.34, 0], [0.34, 0.5], [0.24, 0.62], [0.3, 0.85], [0.33, 1.05], [0.2, 1.25], [0.1, 1.38], [0.08, 1.62]], f = formAus([...l, ...[...l].reverse().map(([x, yy]) => [-x, yy])]), q = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; q.push([Math.cos(a) * 0.13, 0.86 + Math.sin(a) * 0.13]); } f.holes.push(loecherAus(q));
  F.platte(F.stein, f, 0.16, s, y, -0.3); const [x, yy, z] = F.ort(s, y + 1.72, -0.22), g = new THREE.SphereGeometry(0.12, fein ? 10 : 6, fein ? 8 : 5); b.dazu(F.stein, g, new THREE.Matrix4().makeTranslation(x, yy, z));
}
// Der große Kaufhof nordöstlich der Brücke: heller Putz, am Wasser fünf große Bögen, darüber Reihen aus Zwillingsfenstern, oben Zierzinnen
export function kaufhof(b, h, seite, rz) {
  const f = new Fassade(b, h, seite), a = 3.05, zahl = Math.floor((f.lang - 1.4) / a), S = i => (i - (zahl - 1) / 2) * a, wasser = seite === 'w' || seite === 'o', mitte = (zahl - 1) / 2, paar = (s, y, w, hoch, art, o = {}) => { for (const v of [1, -1]) f.fenster(s + v * (w / 2 + 0.1), y, w, hoch, { art, rand: 0.1, t: 0.3, ...o }, rz); };
  for (let i = 0; i < zahl; i++) { const s = S(i), tor = Math.abs(i - mitte) <= 2.01;
    if (tor) { const w = 2.42, p = umriss('rund', w, 4.9, 14), t = 0.7; f.loch(versetzt(p, 0.12), s, K); f.ring(f.stein, p, 0.26, t, 0.08, s, K); f.belegt.push([s - 1.5, s + 1.5]); f.flach('fenster', p, s, K, -t + 0.01); for (const v of [-0.6, 0.6]) { f.k('tuerholz', s + v, K + 1.75, -t + 0.02, 1.18, 3.45, 0.06); f.k('tuerholz', s + v, K + 0.9, -t + 0.08, 0.9, 1.1, 0.03); f.k('tuerholz', s + v, K + 2.5, -t + 0.08, 0.9, 1.5, 0.03); } f.k('tuerholz', s, K + 3.55, -t + 0.02, w, 0.16, 0.12); for (let j = 1; j < 7; j++) f.k('eisen', s - w / 2 + w * j / 7, K + 4.1, -t + 0.05, 0.025, 1.2, 0.025); for (const v of [1, -1]) { f.k(f.stein, s + v * (w / 2 + 0.17), K + 3.62, 0, 0.42, 0.18, 0.17); f.k(f.stein, s + v * (w / 2 + 0.17), K + 0.3, 0, 0.42, 0.6, 0.15); } f.scheibe(s + a / 2, K + 4.75, 0.2); }
    else if (wasser) { paar(s, K + 1.4, 0.72, 1.1, 'eck', { gitter: true }); paar(s, K + 3.55, 0.72, 1.0, 'eck', { gitter: true }); }
    else f.laden(s, K, 2.1, 3.3, { art: 'rund', holz: 'tuerholz' }, rz);
    paar(s, K + 6.75, 0.84, 2.0, 'rund'); if (Math.abs(i - mitte) <= 1.01) f.k(f.stein, s, K + 6.5, 0, 2.3, 0.08, 0.3); paar(s, K + 11.0, 0.84, 1.9, 'rund'); paar(s, K + 15.4, 0.74, 1.45, 'eck'); }
  for (const y of [5.85, 10.15, 14.55]) f.band(K + y, 0.2, 0.14); for (const v of [1, -1]) { const s = v * (f.lang / 2 - 3.6); f.balkon(s, K + 6.35, 5.6, 0.85); }
  f.ecken(K + 0.8, f.oben - 0.7); f.gesims(f.oben, 'reich'); f.sockel(0.8); const n = Math.round(f.lang / 0.95); for (let i = 0; i < n; i++) zierzinne(b, f, -f.lang / 2 + (i + 0.5) * f.lang / n, f.oben); f.fertig();
}
// Traufziegel: kleine Halbrohre am Dachrand, gegen den Himmel als Wellenlinie zu sehen
export function traufziegel(b, h, seite) {
  const w = wand(b, h, seite), n = Math.round((w.lang + 0.9) / 0.21), y = K + h.hoehe + 0.02, p = [], q = 5, r = 0.085; for (let i = 0; i < n; i++) { const m = w.von - 0.45 + (i + 0.5) * (w.lang + 0.9) / n; for (let j = 0; j < q; j++) { const a0 = Math.PI * j / q, a1 = Math.PI * (j + 1) / q, P = (a, raus, hoch) => w.ort(m + Math.cos(a) * r * w.quer, y + Math.sin(a) * r * 0.9 + hoch, raus), A = P(a0, 0.52, 0), B = P(a1, 0.52, 0), C = P(a1, -0.2, 0.25), D = P(a0, -0.2, 0.25); p.push(...A, ...C, ...D, ...A, ...B, ...C); if (j > 0) p.push(...P(0, 0.52, 0), ...B, ...A); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); const N = g.attributes.normal, P = g.attributes.position; let falsch = 0; for (let i = 0; i < N.count; i++) if (N.getY(i) < -0.01) falsch++; if (falsch > N.count / 2) { const ix = []; for (let i = 0; i < P.count; i += 3) ix.push(i, i + 2, i + 1); g.setIndex(ix); g.computeVertexNormals(); } b.dazu('ziegeldach', g);
}
