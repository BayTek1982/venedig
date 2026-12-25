// Himmel aus einem echten Foto (texturen/himmel.webp, Herkunft in QUELLEN.md): so gedreht, dass die Sonne im Foto dort steht, wo auch das Sonnenlicht herkommt.
import * as THREE from 'three';
import { vec2, vec3, float, dot, mix, texture, atan, asin, positionWorld, cameraPosition, fog, densityFogFactor } from 'three/tsl';
import { LICHT } from './stoffe.js';

const sonne = new THREE.Vector3(...LICHT.sonneVon).normalize(), azimut = Math.atan2(sonne.x, sonne.z), HOCH = Math.PI / 2;
let bild = null, spalte = 0.5, biegung = 1;
export async function himmelLaden() {
  const [b, i] = await Promise.all([fetch('texturen/himmel.webp').then(a => { if (!a.ok) throw new Error('Himmel fehlt (werkzeug/himmel.py)'); return a.blob(); }), fetch('texturen/himmel.json').then(a => a.json())]);
  bild = new THREE.Texture(await createImageBitmap(b, { colorSpaceConversion: 'none' })); bild.wrapS = THREE.RepeatWrapping; bild.colorSpace = THREE.NoColorSpace; bild.needsUpdate = true;
  spalte = i.sonne; biegung = Math.log(i.hoch / 90) / Math.log(Math.asin(sonne.y) / HOCH);   // im Foto steht die Sonne tiefer als im Spiel: die Höhe wird sanft gestreckt
}
// Farbe des Himmels in einer Richtung; stufe > 0 = weichgezeichnet
export const himmelFarbe = (r, stufe = 0) => { const hoch = asin(r.y.clamp(0.0005, 1)).div(HOCH).pow(biegung), u = atan(r.x, r.z).sub(azimut).div(Math.PI * 2).add(spalte), t = texture(bild, vec2(u, float(1).sub(hoch).min(0.994))).level(stufe).rgb; const f = t.mul(t).mul(4).toVar(), g = dot(f, vec3(0.2126, 0.7152, 0.0722)); return mix(vec3(g), f, 1.35).max(0).mul(LICHT.himmelHell); };   // die Farbe etwas kräftiger als im Foto (Morgenhimmel nach Regen)
export function dunstAnlegen(szene) {   // Morgendunst: nimmt in jeder Richtung die Farbe des Himmels dicht über dem Horizont an, dadurch verschwinden ferne Häuser weich
  const b = positionWorld.sub(cameraPosition), r = vec3(b.x, b.xz.length().mul(0.07), b.z).normalize();
  szene.fogNode = fog(himmelFarbe(r, 6).min(1.3).mul(0.92), densityFogFactor(LICHT.nebel));
}
