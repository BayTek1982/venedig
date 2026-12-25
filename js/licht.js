// Vorberechnetes Licht in zwei Gruppen: 0 = von der Sonne zurückgeworfenes Licht, 1 = Himmelslicht.
// Jede Gruppe hat eine Lichtkarte (große ebene Flächen) und ein Lichtgitter (alles andere). Das direkte Sonnenlicht kommt aus main.js dazu.
import * as THREE from 'three';
import { Fn, vec3, float, uniform, texture, texture3D, uv, positionWorld, normalWorld, normalWorldGeometry, select } from 'three/tsl';
import { LICHTORDNER } from './ort.js';
import { GITTER, LICHTKARTE, LICHT } from './stoffe.js';

export const staerke = LICHT.staerke.map(s => uniform(s));

export async function lichtLaden() {
  const hol = async n => { const a = await fetch(LICHTORDNER + '/' + n); if (!a.ok) throw new Error('Licht fehlt: ' + n + ' (werkzeug\\licht.bat laufen lassen)'); return a; }, roh = n => n === 'karte-uv.bin' ? hol(n).then(a => a.arrayBuffer()) : hol(n + '.gz').then(a => new Response(a.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const info = await hol('licht.json').then(a => a.json()), zahl = info.gruppen;
  const [uvs, ...daten] = await Promise.all([roh('karte-uv.bin'), ...Array.from({ length: zahl }, (_, i) => [roh(`karte-${i}.bin`), roh(`gitter-${i}.bin`)]).flat()]);
  const [nx, ny, nz] = info.gitter.zahl, karten = [], gitter = [];
  if (info.gitter.zahl.join() !== GITTER.zahl.join()) throw new Error('Das vorberechnete Licht passt nicht mehr zum Lichtgitter. Bitte neu rechnen (werkzeug\\licht.bat).');
  for (let i = 0; i < zahl; i++) {
    const k = new THREE.DataTexture(new Uint32Array(daten[i * 2]), info.groesse, info.groesse, THREE.RGBFormat, THREE.UnsignedInt5999Type); k.minFilter = k.magFilter = THREE.LinearFilter; k.channel = 1; k.needsUpdate = true; karten.push(k);
    const g = new THREE.Data3DTexture(new Uint16Array(daten[i * 2 + 1]), nx, ny, nz * 6); g.format = THREE.RGBAFormat; g.type = THREE.HalfFloatType; g.minFilter = g.magFilter = THREE.LinearFilter; g.needsUpdate = true; gitter.push(g);
  }
  return { info, uv: new Float32Array(uvs), karten, gitter };
}

const PI = Math.PI, [nx, ny, nz] = GITTER.zahl, von = vec3(...GITTER.von), weite = vec3(...GITTER.bis.map((b, i) => b - GITTER.von[i]));
const lesen = (l, ort) => { const p = ort.sub(von).div(weite).clamp(0, 1).mul(vec3(nx - 1, ny - 1, nz - 1)).add(0.5).toVar(); return seite => { const q = vec3(p.x.div(nx), p.y.div(ny), p.z.add(seite.mul(nz)).div(nz * 6)); return l.gitter.map((g, i) => texture3D(g, q).level(0).rgb.mul(staerke[i])).reduce((a, b) => a.add(b)); }; };
export const gitterLicht = l => Fn(() => {
  const n = normalWorld, lies = lesen(l, positionWorld.add(normalWorldGeometry.mul(0.3))), q = n.mul(n);
  return lies(select(n.x.greaterThan(0), float(0), float(1))).mul(q.x).add(lies(select(n.y.greaterThan(0), float(2), float(3))).mul(q.y)).add(lies(select(n.z.greaterThan(0), float(4), float(5))).mul(q.z)).mul(PI);
})();
export const karteLicht = l => Fn(() => l.karten.map((k, i) => texture(k, uv(1)).rgb.mul(staerke[i])).reduce((a, b) => a.add(b)).mul(PI))();
export function lichtAnlegen(materialien, l, nurGitter = false) {
  for (const [n, m] of Object.entries(materialien)) m.lightMapNode = !nurGitter && LICHTKARTE.includes(n) ? karteLicht(l) : gitterLicht(l);
}
