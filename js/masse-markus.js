// Alle Maße des Markusplatzes in Metern. Der Grundriss stammt aus OpenStreetMap (ODbL, siehe QUELLEN.md), auf die drei Fahnenmasten vor dem Dom ausgerichtet:
// Nullpunkt = mittlerer Mast, x = nach Osten zum Dom, z = nach Süden zum Wasser, y = hoch (0 = Wasserspiegel, Pflaster wie an der Rialtobrücke bei 0,9 m).
// Höhen: Turm 98,6 m und Fassadenhöhen aus OpenStreetMap, der Rest an Fotos abgeschätzt.
import { M } from './masse.js';
export const K = M.kai;
// Fassadenlinien, jeweils von links nach rechts, wenn man von außen davor steht
export const LINIEN = {
  altprok: [[-153.9, -20], [0.1, -34.5]],        // Alte Prokuratien, 50 Bögen
  uhr: [[0.1, -34.5], [22.5, -36.3]],            // Uhrturm mit Seitenflügeln
  west: [[-159.9, 37.6], [-153.9, -20]],         // Westflügel
  neuprok: [[-24.1, 49.1], [-159.9, 37.6]],      // Neue Prokuratien, 36 Felder
  bibnord: [[-11.2, 50.4], [-24.1, 49.1]], bibost: [[-18.6, 134.1], [-11.2, 50.4]], bibsued: [[-58.5, 131], [-18.6, 134.1]],   // Bibliothek, 21 Felder an der Piazzetta
  dom: [[30.5, -21.5], [21.4, 27.5]], domsued: [[21.4, 27.5], [44, 31.7]], domnord: [[88, -11], [30.5, -21.5]],
  dogewest: [[40.1, 45.3], [25.7, 121]], dogesued: [[25.7, 121], [95.6, 134.2]], tor: [[44, 31.7], [40.1, 45.3]],
};
export const LAENGE = n => Math.hypot(LINIEN[n][1][0] - LINIEN[n][0][0], LINIEN[n][1][1] - LINIEN[n][0][1]);
export const TURM = { x: -15.9, z: 34.25, halb: 6.2, dreh: Math.atan2(1.5, 12.3), hoch: 98.6 };
export const MASTEN = [[0, -14.5], [0, 0], [0, 14.5]], SAEULEN = [[-10.1, 130.4], [10.9, 132.7]], KUPPELN = [[52, 8.2, 7.4], [70.5, 11.3, 7.6], [74, -8.4, 5.9], [67.3, 31.3, 5.9], [87.9, 14.8, 6.6]];
export const ARKADE = 5.2;   // Tiefe der Bogengänge
export const FELDER = { altprok: 50, neuprok: 36, west: 15, bibnord: 3, bibost: 21, bibsued: 3 };
export const KAI = 146;
export const WELT = { x0: -200, x1: 110, z0: -75, z1: KAI };
export const START = { x: -112, z: 6, gier: -Math.PI / 2 - 0.02, nick: 0.1 };
export const LATERNEN = [...[58, 74, 90, 106, 122].map(z => [-4, z]), ...[58, 74, 90, 106].map(z => [24 - (z - 58) * 0.19, z]), [-30, 140], [-10, 141], [12, 142], [36, 142]];
export const HAEUSER = [   // Häuser am kleinen Platz nördlich des Doms und hinter dem Uhrturm
  { name: 'Haus Nord 1', x0: 25, x1: 39, z0: -60, z1: -41, geschosse: 4, hoehe: 15.5, mat: 'putz4', typ: 'schlicht', handel: true, fassaden: ['s', 'w'] },
  { name: 'Haus Nord 2', x0: 40.5, x1: 57, z0: -60, z1: -41, geschosse: 3, hoehe: 13.5, mat: 'putz5', typ: 'barock', handel: false, fassaden: ['s'] },
  { name: 'Haus Nord 3', x0: 57, x1: 71, z0: -60, z1: -42, geschosse: 4, hoehe: 15, mat: 'putz2', typ: 'gotik', handel: true, fassaden: ['s'] },
  { name: 'Haus Nord 4', x0: 71, x1: 84, z0: -60, z1: -42.5, geschosse: 4, hoehe: 14.5, mat: 'putz3', typ: 'schlicht', handel: true, fassaden: ['s'] },
  { name: 'Haus Ost', x0: 84, x1: 100, z0: -60, z1: -9, geschosse: 4, hoehe: 17, mat: 'putz5', typ: 'barock', handel: false, fassaden: ['w'] },
  { name: 'Haus hinter dem Uhrturm', x0: -2, x1: 24, z0: -72, z1: -58, geschosse: 4, hoehe: 14, mat: 'putz1', typ: 'schlicht', handel: true, fassaden: ['s'] },
];
export const bodenhoehe = () => K;
export const imWasser = (x, z) => z > KAI;
// Was den Besucher aufhält. typ 'schraeg': gedrehter Kasten mit Mitte (x, z), halber Länge a längs der Richtung (cx, cz) und halber Tiefe b
export function hindernisse() {
  const l = [], k = (name, x0, x1, z0, z1) => l.push({ typ: 'kasten', name, x0, x1, z0, z1, y0: -5, y1: 60 });
  const s = (name, n, s0, s1, t0, t1) => { const [[ax, az], [bx, bz]] = LINIEN[n], L = LAENGE(n), cx = (bx - ax) / L, cz = (bz - az) / L, m = (s0 + s1) / 2, t = (t0 + t1) / 2; l.push({ typ: 'schraeg', name, x: ax + cx * m - cz * t, z: az + cz * m + cx * t, cx, cz, a: (s1 - s0) / 2, b: Math.abs(t1 - t0) / 2, y0: -5, y1: 60 }); };   // t > 0 = vor der Fassade
  const arkade = (n, vor = 0.1, r = 0.42) => { const L = LAENGE(n), f = FELDER[n], a = L / f; for (let i = 0; i <= f; i++) s('Pfeiler', n, Math.max(0, i * a - r), Math.min(L, i * a + r), -0.75, vor); s('Haus', n, 0, L, -20, -ARKADE); s('Wand', n, -1.2, 0.35, -ARKADE - 1, 0); s('Wand', n, L - 0.35, L + 1.2, -ARKADE - 1, 0); };
  arkade('altprok'); arkade('neuprok', 0.6, 0.6); arkade('west', 0.6, 0.6); arkade('bibost', 0.6, 0.6); for (const n of ['bibnord', 'bibsued']) s('Bibliothek', n, 0, LAENGE(n), -4, 0.6);
  s('Uhrturm', 'uhr', 0, 9, -14, 0.15); s('Uhrturm', 'uhr', 13.4, LAENGE('uhr'), -14, 0.15); s('Dom', 'dom', -0.5, LAENGE('dom') + 0.5, -60, 1.1); s('Dogenpalast', 'dogewest', 0, LAENGE('dogewest'), -30, 0.55); s('Dogenpalast', 'dogesued', 0, LAENGE('dogesued'), -30, 0.55); s('Tor', 'tor', -1, LAENGE('tor') + 1, -12, 0.3); s('Dom Süd', 'domsued', 0, LAENGE('domsued'), -20, 0.6);
  l.push({ typ: 'schraeg', name: 'Glockenturm', x: TURM.x, z: TURM.z, cx: Math.cos(TURM.dreh), cz: Math.sin(TURM.dreh), a: TURM.halb + 0.9, b: TURM.halb + 0.9, y0: -5, y1: 60 }, { typ: 'schraeg', name: 'Loggetta', x: -4.7, z: 35.6, cx: Math.cos(TURM.dreh), cz: Math.sin(TURM.dreh), a: 5.9, b: 7.9, y0: -5, y1: 60 });
  for (const [x, z] of MASTEN) l.push({ typ: 'kreis', name: 'Fahnenmast', x, z, r: 1.45, y0: -5, y1: 60 }); for (const [x, z] of SAEULEN) l.push({ typ: 'kreis', name: 'Säule', x, z, r: 2.7, y0: -5, y1: 60 }); for (const [x, z] of LATERNEN) l.push({ typ: 'kreis', name: 'Laterne', x, z, r: 0.4, y0: -5, y1: 60 });
  for (const h of HAEUSER) k(h.name, h.x0, h.x1, h.z0, h.z1); k('Wasser', -400, 400, KAI - 0.4, 700); k('Absperrung', -90, -58, 128, 160); k('Absperrung', 74, 120, 120, 160); k('Gasse', -5, 26, -80, -47); k('Gasse', 22.5, 25.2, -60, -37); k('Rand', 82, 90, -45, -8);
  for (const [n, von, bis, t] of CAFES) s('Kaffeetische', n, von, bis, t, t + 5.4);
  return l;
}
// Kaffeehaus-Tische vor den Bogengängen: Linie, von, bis (längs), Abstand vor der Fassade
export const CAFES = [['altprok', 62, 84, 2.4], ['neuprok', 48, 72, 2.6], ['neuprok', 92, 108, 2.6]];
