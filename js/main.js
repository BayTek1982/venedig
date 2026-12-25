// Venedig, Rialtobrücke: baut Brücke, Ufer und Häuser aus einfachen Körpern, legt das vorberechnete Morgenlicht und die Foto-Oberflächen an und lässt den Besucher laufen.
import * as THREE from 'three';
import * as rialtoMasse from './masse.js';
import * as markusMasse from './masse-markus.js';
import { MARKUS } from './ort.js';
import { Fn, pass, mrt, output, velocity, velocityViewZ, convertToTexture, uniform, positionWorld, cameraPosition, vec2, vec3, vec4, mix, smoothstep, pow, length, luminance, screenUV, screenCoordinate, interleavedGradientNoise, agxToneMapping, time, sin, step, positionLocal } from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { sharpen } from 'three/addons/tsl/display/SharpenNode.js';
import { STOFFE, LICHT, LICHTKARTE } from './stoffe.js';
import { texturenLaden, rauschbild, stoffeBauen } from './oberflaechen.js';
import { wasserBauen } from './wasser.js';
import { lichtLaden, lichtAnlegen, staerke } from './licht.js';
import { himmelLaden, himmelFarbe, dunstAnlegen } from './himmel.js';
import { Bau } from './bau.js';
const bauen = MARKUS ? (await import('./markus.js')).markusBauen : (await import('./rialto.js')).rialtoBauen;
import { Laeufer } from './laufen.js';
import { Ton } from './ton.js';
import { Finger, HANDY } from './finger.js';
import { vorbereiten, sicherBestellen, fehlende } from './vorbereiten.js';

const ORTE = MARKUS ? { start: markusMasse.START, bodenhoehe: markusMasse.bodenhoehe, hindernisse: markusMasse.hindernisse } : { start: rialtoMasse.M.start, bodenhoehe: rialtoMasse.bodenhoehe, hindernisse: rialtoMasse.hindernisse }, bodenhoehe = ORTE.bodenhoehe;
const el = id => document.getElementById(id);
const fehler = e => { console.error(e); el('start').classList.remove('aus'); el('meldung').textContent = 'Fehler: ' + (e?.message || e); };
addEventListener('error', e => fehler(e.error || e.message)); addEventListener('unhandledrejection', e => fehler(e.reason));

const materialien = {};
for (const [n, [farbe, rauh, metall]] of Object.entries(STOFFE)) materialien[n] = new THREE.MeshStandardNodeMaterial({ name: n, color: farbe, roughness: rauh, metalness: metall });

const renderer = new THREE.WebGPURenderer({ antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.NoToneMapping;   // die Filmkurve steckt im Bildaufbau weiter unten
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.prepend(renderer.domElement);
try { await renderer.init(); } catch (e) { throw new Error('Die Grafikkarte antwortet gerade nicht. Bitte die Seite neu laden (F5) oder den Browser neu starten.', { cause: e }); }
if (renderer.backend.device) sicherBestellen(renderer.backend.device);
renderer.onDeviceLost = i => { renderer.setAnimationLoop(null); document.exitPointerLock(); fehler(new Error('Die Grafikkarte wurde zurückgesetzt. Bitte die Seite neu laden (F5). ' + (i?.message || ''))); };

const szene = new THREE.Scene(); await himmelLaden(); dunstAnlegen(szene);
const kamera = new THREE.PerspectiveCamera(innerWidth < innerHeight ? 84 : 66, innerWidth / innerHeight, 0.08, 600); kamera.rotation.order = 'YXZ';

// Licht: Himmelslicht und zurückgeworfenes Sonnenlicht sind in Blender vorberechnet (licht.js). Die Sonne selbst scheint hier, mit einem einmal gerechneten Schatten.
// Himmel als große Kugel um den Besucher (ohne Dunst, er steckt schon im Foto)
const himmel = new THREE.Mesh(new THREE.SphereGeometry(520, 32, 16), new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false, depthWrite: false })); himmel.material.colorNode = himmelFarbe(positionWorld.sub(cameraPosition).normalize()); himmel.name = 'himmel'; himmel.renderOrder = -1; himmel.frustumCulled = false; szene.add(himmel);
const sonne = new THREE.DirectionalLight(new THREE.Color().setRGB(...LICHT.sonne), LICHT.sonneStaerke); sonne.target.position.set(MARKUS ? -36 : 0, 0, MARKUS ? 48 : 9); sonne.position.set(...LICHT.sonneVon).multiplyScalar(MARKUS ? 3 : 2.2).add(sonne.target.position);   // Ziel mit verschieben, sonst weicht die Richtung vom gerechneten Licht und vom Himmel ab
sonne.castShadow = true; sonne.shadow.mapSize.setScalar(HANDY ? 4096 : 8192); Object.assign(sonne.shadow.camera, MARKUS ? { left: -132, right: 132, top: 128, bottom: -112, near: 1, far: 520 } : { left: -92, right: 92, top: 70, bottom: -70, near: 10, far: 420 }); sonne.shadow.bias = -0.0004; sonne.shadow.normalBias = 0.05; sonne.shadow.autoUpdate = false;
szene.add(sonne, sonne.target);
const [licht, T] = await Promise.all([lichtLaden(), texturenLaden()]); const roh = new URLSearchParams(location.search).has('roh'); lichtAnlegen(materialien, licht, roh);   // ?roh: Umbau ansehen, bevor das Licht neu gerechnet ist
const rausch = rauschbild(), spiegel = wasserBauen(materialien.wasser, szene, rausch);
if (!new URLSearchParams(location.search).has('glatt')) stoffeBauen(materialien, T, rausch);   // ?glatt zeigt zum Vergleich die einfarbigen Flächen

himmel.castShadow = false; for (const n of ['laub', 'bluete']) materialien[n].side = THREE.DoubleSide;
// Boote und Leinen schaukeln sacht auf den Wellen (am Ufer ist die Leine fest)
{ const p = positionLocal, frei = MARKUS ? step(147, p.z) : smoothstep(16.2, 15.4, p.x.abs()).mul(step(p.y, 3)), hub = sin(time.mul(0.83).add(p.z.mul(0.13)).add(p.x.mul(0.5))).mul(0.022).add(sin(time.mul(1.61).add(p.z.mul(0.29)).add(p.x.mul(1.1))).mul(0.009)); for (const n of ['boot', 'bootblau', 'bootholz', 'plane', 'metall', 'polster', 'messing', 'seil']) materialien[n].positionNode = p.add(vec3(0, hub.mul(frei), 0)); }

const t0 = performance.now(), bau = bauen(new Bau()), welt = roh ? bau.netze(materialien) : bau.netze(materialien, LICHTKARTE, licht.uv); szene.add(welt);
let dreiecke = 0; welt.traverse(n => { if (n.isMesh) { dreiecke += (n.geometry.index ?? n.geometry.attributes.position).count / 3; n.castShadow = n.name !== 'wasser'; n.receiveShadow = true; } });
const bauzeit = performance.now() - t0;

// ---- Bildaufbau: Szene -> dunkle Ecken und Kehlen -> Kantenglättung -> Leuchten heller Stellen -> Kamera (Filmkurve, Randabdunklung, Korn). Aufbau von Neuschwanstein übernommen.
const belichtung = uniform(LICHT.belichtung), aoStaerke = uniform(1), pipeline = new THREE.RenderPipeline(renderer), grund = pass(szene, kamera);
grund.setMRT(mrt({ output, velocity: vec3(velocity, velocityViewZ) })); grund.getTexture('velocity').type = THREE.HalfFloatType;
const tiefe = grund.getTextureNode('depth'), kontakt = ao(tiefe, null, kamera); kontakt.resolutionScale = 0.5; kontakt.radius.value = 0.7; kontakt.samples.value = 8; kontakt.distanceExponent.value = 1.4; kontakt.thickness.value = 0.7;
const farbig = grund.getTextureNode('output'), hell = luminance(farbig.rgb), ecken = mix(1, mix(kontakt.getTextureNode().r.mul(0.85).add(0.15), 1, smoothstep(0.4, 1.6, hell).mul(0.8)), aoStaerke);
const ruhig = convertToTexture(traa(convertToTexture(vec4(farbig.rgb.mul(ecken), 1)), tiefe, grund.getTextureNode('velocity'), kamera)), scharf = sharpen(ruhig, 0.3), glanz = bloom(ruhig, 0.16, 0.6, 1.3);
pipeline.outputNode = Fn(() => {
  const m = screenUV.sub(0.5), f = scharf.rgb.add(glanz.sample(screenUV).rgb), rand = mix(0.68, 1, smoothstep(0.95, 0.3, length(m.mul(vec2(1, 1.08))).mul(1.2)));
  const korn = interleavedGradientNoise(screenCoordinate.add(time.mul(61))).sub(0.5).mul(0.03).add(1), a = pow(agxToneMapping(f.mul(rand).mul(korn), belichtung).rgb.max(0), vec3(1.32)).mul(1.1), l = luminance(a);
  return vec4(mix(vec3(l), a, 1.25).max(0), 1);
})();

const laeufer = new Laeufer(ORTE), tasten = new Set(); let gesperrt = false, messwerte = false, zieht = false;   // gesperrt = Spiel läuft
laeufer.y = bodenhoehe(laeufer.x, laeufer.z);
addEventListener('keydown', e => { if (e.code === 'KeyQ' && !e.repeat) stufeWechseln(); if (e.code === 'KeyM' && !e.repeat) { tonText(ton.schalten()); finger.knoepfe.ton.textContent = ton.an ? 'Ton aus' : 'Ton an'; } if (e.code === 'F3') { messwerte = !messwerte; e.preventDefault(); } if (gesperrt && ['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); tasten.add(e.code); });
addEventListener('keyup', e => tasten.delete(e.code)); addEventListener('blur', () => tasten.clear());
const ton = new Ton(), tonText = an => { const t = el('hinweis'); t.textContent = an ? 'Ton an' : 'Ton aus'; t.style.opacity = 1; clearTimeout(tonText.z); tonText.z = setTimeout(() => { t.style.opacity = 0; }, 1400); return an; };
// Unter Bögen hallen die Schritte mehr; ufer = Meter bis zum Wasser
const umgebung = MARKUS ? () => { let halle = 0; for (const n of ['altprok', 'neuprok', 'west', 'bibost', 'dogewest', 'dogesued']) { const [[ax, az], [bx, bz]] = markusMasse.LINIEN[n], L = markusMasse.LAENGE(n), cx = (bx - ax) / L, cz = (bz - az) / L, px = laeufer.x - ax, pz = laeufer.z - az, s = px * cx + pz * cz, t = px * cz - pz * cx; if (s > 0 && s < L && t > 0 && t < 6) halle = 1; } return [markusMasse.KAI - laeufer.z, halle]; } : () => [Math.max(0, Math.abs(laeufer.x) - (laeufer.z > 0 ? 17 : 14)) + Math.max(0, laeufer.y - 1), Math.abs(laeufer.x) < 3.5 && Math.abs(laeufer.z) < 5 ? 1 : 0.15];
const spielen = an => { gesperrt = an; ton.starten(an); zieht = false; tasten.clear(); el('start').classList.toggle('aus', an); finger.zeigen(an && beruehrt); if (!an) el('meldung').textContent = `Pause. ${beruehrt ? 'Tippen' : 'Klicken'} zum Weitergehen.`; };
const drehen = (x, y) => { laeufer.gier -= x; laeufer.nick = Math.max(-1.5, Math.min(1.5, laeufer.nick - y)); };
const gefangen = () => document.pointerLockElement === renderer.domElement;
let beruehrt = HANDY, schnell = false;
const stufeWechseln = (s = !schnell) => { schnell = s; renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * (s ? 0.67 : 1)); renderer.setSize(innerWidth, innerHeight); aoStaerke.value = s ? 0 : 1; };
const finger = new Finger({ drehen, pause: () => spielen(false), ton: () => tonText(ton.schalten()), grafik: () => { stufeWechseln(); return !schnell; } });
if (!ton.an) finger.knoepfe.ton.textContent = 'Ton an';
if (HANDY) stufeWechseln(true);
el('start').addEventListener('pointerdown', e => { beruehrt = e.pointerType !== 'mouse'; });
document.addEventListener('fullscreenchange', () => { if (beruehrt && gesperrt && !document.fullscreenElement) spielen(false); });
document.addEventListener('visibilitychange', () => { if (document.hidden && beruehrt && gesperrt) spielen(false); });
let bereit = false;   // erst nach dem Übersetzen der Grafikprogramme (vorbereiten.js)
// Lässt sich die Maus nicht einfangen, geht es trotzdem los: dann mit gedrückter Maustaste umsehen, Esc = Pause
el('start').addEventListener('click', async () => { if (!bereit) return; if (beruehrt) { spielen(true); try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* geht auch ohne Vollbild */ } return; } try { await renderer.domElement.requestPointerLock(); } catch { /* Ersatz unten */ } setTimeout(() => { if (!gefangen()) spielen(true); }, 150); });
document.addEventListener('pointerlockchange', () => spielen(gefangen()));
addEventListener('keydown', e => { if (e.code === 'Escape' && gesperrt && !gefangen()) spielen(false); });
renderer.domElement.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; zieht = true; if (gesperrt && !gefangen()) renderer.domElement.requestPointerLock()?.catch?.(() => {}); }); addEventListener('pointerup', () => { zieht = false; });
addEventListener('mousemove', e => { if (!gesperrt || !(gefangen() || zieht)) return; drehen(e.movementX * 0.0021, e.movementY * 0.0021); });
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); kamera.aspect = innerWidth / innerHeight; kamera.fov = innerWidth < innerHeight ? 84 : 66; kamera.updateProjectionMatrix(); });

const an = (...c) => c.some(k => tasten.has(k)) ? 1 : 0;
let letzte = performance.now(), bilder = 0, seit = letzte, bps = 0;
function bild(jetzt) {
  const dt = Math.min(0.1, Math.max(0, (jetzt - letzte) / 1000)); letzte = jetzt;
  if (gesperrt) laeufer.schritt(dt, { vor: an('KeyW', 'ArrowUp') - an('KeyS', 'ArrowDown') + finger.vor, seite: an('KeyD', 'ArrowRight') - an('KeyA', 'ArrowLeft') + finger.seite, rennen: an('ShiftLeft', 'ShiftRight') || finger.rennen, ducken: an('KeyC') || finger.ducken, springen: an('Space') || finger.springen });
  ton.schrittweise(laeufer, ...umgebung(), an('ShiftLeft', 'ShiftRight') || finger.rennen);
  const g = laeufer.weg * Math.PI / 0.75;
  kamera.position.set(laeufer.x + Math.cos(laeufer.gier) * Math.sin(g) * 0.012, laeufer.y + laeufer.auge + Math.abs(Math.cos(g)) * 0.022 - 0.022, laeufer.z - Math.sin(laeufer.gier) * Math.sin(g) * 0.012);
  kamera.rotation.set(laeufer.nick, laeufer.gier, 0); himmel.position.copy(kamera.position);
  pipeline.render();
  if (++bilder && jetzt - seit > 500) { bps = bilder * 1000 / (jetzt - seit); bilder = 0; seit = jetzt; el('info').style.display = messwerte ? 'block' : 'none'; if (messwerte) el('info').textContent = `${bps.toFixed(0)} Bilder/s   x ${laeufer.x.toFixed(1)}  z ${laeufer.z.toFixed(1)}  Höhe ${laeufer.y.toFixed(2)}   ${laeufer.beruehrt}`; }
}
// Erst alle Grafikprogramme übersetzen und zwei Bilder fertig rechnen lassen, dann freigeben
await vorbereiten(renderer, szene, () => bild(performance.now()), (n, von) => { el('meldung').textContent = `${MARKUS ? 'Der Platz' : 'Die Brücke'} wird aufgebaut … ${n} von ${von}`; });
for (let i = 0; i < 2; i++) { sonne.shadow.needsUpdate = true; bild(performance.now()); await renderer.backend.device?.queue.onSubmittedWorkDone(); }
const kaputt = renderer.backend.device ? fehlende(renderer) : [];
if (kaputt.length) throw new Error('Die Grafikkarte konnte nicht alles aufbauen, wahrscheinlich ist ihr Speicher voll. Bitte andere Browser-Fenster schließen und die Seite neu laden (F5). Es fehlt: ' + [...new Set(kaputt)].join(', '));
renderer.setAnimationLoop(bild); bereit = true;
el('meldung').textContent = HANDY ? 'Tippen zum Losgehen' : 'Klicken zum Losgehen';

// Zum Prüfen
window.VE = { ton, umgebung, fehlende: () => fehlende(renderer), staerke, licht, finger, stufeWechseln, bild, laeufer, kamera, szene, renderer, materialien, tasten, sonne, ohneMenue: () => el('start').classList.add('aus'), spielen,
  belichtung: v => { belichtung.value = v; }, pipeline, kontakt, glanz, aoStaerke,
  sicht: (x, z, gier = 0, nick = 0) => { Object.assign(laeufer, { x, z, gier, nick, vx: 0, vz: 0, vy: 0 }); laeufer.y = bodenhoehe(x, z); },
  stand: () => ({ bps: +bps.toFixed(1), dreiecke, bauzeit: Math.round(bauzeit), webgpu: !!renderer.backend.isWebGPUBackend, x: laeufer.x, y: laeufer.y, z: laeufer.z, aufrufe: renderer.info.render.drawCalls }) };
