// Wasser des Kanals: Wellen aus einem Wellenspektrum (viele kleine Sinuswellen mit verschiedenen Längen und Richtungen, wie bei echtem Wasser), darin spiegeln sich Brücke, Häuser und Himmel.
// Die Spiegelung wird als zweites Bild von unten gezeichnet (halbe Auflösung) und je nach Neigung der Welle verschoben. Steil von oben sieht man in das trübe, olivgrüne Wasser.
import * as THREE from 'three';
import { vec2, vec3, float, texture, reflector, time, positionWorld, cameraPosition, transformNormalToView, dot, max, pow, mix, sqrt, smoothstep } from 'three/tsl';
import { himmelFarbe } from './himmel.js';

export const WASSER = { wellen: 1.0, verschieben: 0.95, aufloesung: 0.5, tief: [0.082, 0.092, 0.05] };
// Neigungen der Wellen als kachelbares Bild: x und y = Neigung, z = Quadrat der Neigung (daraus weiß die Ferne, wie rau das Wasser dort ist)
export function wellenbild(n = 256) {
  let s = 777; const rz = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, sx = new Float32Array(n * n), sy = new Float32Array(n * n), sin = Float32Array.from({ length: n }, (_, i) => Math.sin(i / n * Math.PI * 2));
  for (let i = 0; i < 110; i++) { const k = 2.2 * Math.pow(24, rz()), w = (rz() - 0.5) * 2.6 + 0.5, kx = Math.round(Math.cos(w) * k), ky = Math.round(Math.sin(w) * k), kk = Math.hypot(kx, ky) || 1, a = Math.pow(kk, -0.55), ph = Math.floor(rz() * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = sin[(((kx * x + ky * y + ph) % n) + n) % n] * a; sx[y * n + x] += c * kx / kk; sy[y * n + x] += c * ky / kk; } }
  let q = 0; for (let i = 0; i < n * n; i++) q += sx[i] ** 2 + sy[i] ** 2; const g = 1 / Math.sqrt(q / (n * n)), d = new Uint16Array(n * n * 4), H = THREE.DataUtils.toHalfFloat;
  for (let i = 0; i < n * n; i++) { const a = sx[i] * g, b = sy[i] * g; d.set([H(a), H(b), H(a * a + b * b), H(1)], i * 4); }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
export function wasserBauen(m, szene, R) {
  const sp = reflector({ resolutionScale: WASSER.aufloesung, bounces: false }); sp.target.rotateX(-Math.PI / 2); sp.target.position.y = 0; szene.add(sp.target);
  const W = wellenbild(), p = positionWorld.xz, t = time, dreh = (q, w) => vec2(q.x.mul(Math.cos(w)).sub(q.y.mul(Math.sin(w))), q.x.mul(Math.sin(w)).add(q.y.mul(Math.cos(w))));
  // Drei Lagen: lange Dünung, Wellen, feines Kräuseln. Jede ist gedreht und zieht in eine andere Richtung, so wiederholt sich nichts sichtbar.
  let nei = vec2(0), streu = float(0);
  for (const [weite, w, vx, vz, kraft] of [[23, 0.4, 0.016, 0.022, 0.034], [9.1, 2.1, -0.045, 0.03, 0.042], [3.3, 4.4, 0.09, -0.07, 0.042]]) { const b = texture(W, dreh(p, w).div(weite).add(vec2(t.mul(vx), t.mul(vz)))).xyz; nei = nei.add(dreh(b.xy, -w).mul(kraft)); streu = streu.add(b.z.sub(dot(b.xy, b.xy)).max(0).mul(kraft * kraft)); }
  const boe = texture(R, p.div(61).add(t.mul(0.004))).x.mul(0.9).add(0.55), n2 = nei.mul(boe).mul(WASSER.wellen).toVar(), rau = streu.mul(boe).mul(boe).toVar();   // Böen: stellenweise glatter, stellenweise krauser
  const n = vec3(n2.x.negate(), 1, n2.y.negate()).normalize(), zu = positionWorld.sub(cameraPosition), blick = zu.normalize(), d = zu.xz.normalize(), laengs = dot(n2, d), quer = dot(n2, vec2(d.y, d.x.negate()));
  // Eine zum Betrachter geneigte Welle zeigt höher gelegene Dinge, im Spiegelbild also weiter unten
  const grund = sp.uvNode, ort = grund.add(vec2(quer.mul(blick.y.abs().add(0.05)).mul(0.8), laengs.mul(WASSER.verschieben))).toVar(), breit = sqrt(rau).mul(WASSER.verschieben * 0.8).add(0.0015).toVar();
  const probe = o => sp.sample(ort.add(vec2(0, breit.mul(o))).clamp(0.002, 0.998)).rgb;
  const bild = probe(-1.1).mul(0.2).add(probe(-0.35).mul(0.3)).add(probe(0.35).mul(0.3)).add(probe(1.1).mul(0.2));
  const auf = blick.reflect(n), himmel = himmelFarbe(vec3(auf.x, auf.y.abs().add(0.05), auf.z).normalize(), 3), gespiegelt = mix(bild, himmel, smoothstep(0.9, 1.0, ort.y));
  const flach = pow(float(1).sub(max(dot(blick.negate(), n), 0).add(sqrt(rau).mul(0.35)).min(1)), 5).mul(0.97).add(0.022);
  const trueb = texture(R, p.div(37).add(t.mul(0.003))).y.mul(0.3).add(0.85);
  m.colorNode = vec3(...WASSER.tief).mul(trueb).mul(flach.oneMinus()); m.roughnessNode = sqrt(rau).mul(1.6).add(0.1).min(0.5); m.normalNode = transformNormalToView(n); m.emissiveNode = gespiegelt.mul(flach);
  return sp;
}
