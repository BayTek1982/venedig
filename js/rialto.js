// Rialtobrücke mit drei Wegen, Ladenreihen und Torbau, dazu Wasser, Ufer, Häuser, Pfähle und Boote. Feine Teile (Baluster, Fenster, Laternen, Boote) kommen aus fein.js.
import * as THREE from 'three';
import { M, TRITT, STEIG, SEITENHOEHE, deck, deckGlatt, bogenhoehe, BOGEN, HAEUSER, KULISSE, ZAEUNE, PFAEHLE, BOOTE, STEG, zufall } from './masse.js';

import { flaeche, baluster, wandlaterne, standlaterne, LATERNEN, wand, fenster, balkon, markise, dach, boot, blumen, antenne, altane } from './fein.js';

const B = M.bruecke, W = M.wege, L = M.laden, S = M.seitentreppe, U = M.ufer, K = M.kai;
const schieb = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
// Alle Stufenkanten einer Brückenhälfte (x > 0), von außen nach innen: [x außen, x innen, Höhe der Trittfläche]
export const TRITTE = (() => {
  const l = []; let x = B.halb;
  for (let i = 1; i <= B.stufen; i++) { const lang = i === B.stufenUnten ? TRITT + B.absatz : TRITT, x1 = i === B.stufen ? 0 : x - lang; l.push([x, x1, K + i * STEIG]); x = x1; }
  return l;
})();

function bruecke(b) {
  // Brückenkörper: Seitenansicht mit Bogen unten und glatter Schräge oben, über die ganze Breite gezogen
  const f = new THREE.Shape(), n = 28, unten = -1.5;
  f.moveTo(-B.halb, unten); f.lineTo(-B.spann, unten); f.lineTo(-B.spann, B.kaempfer);
  for (let i = 1; i < n; i++) { const x = -B.spann + 2 * B.spann * i / n; f.lineTo(x, bogenhoehe(x)); }
  f.lineTo(B.spann, B.kaempfer); f.lineTo(B.spann, unten); f.lineTo(B.halb, unten); f.lineTo(B.halb, K);
  const oben = [[B.halb, K], [S.x1, SEITENHOEHE], [S.x0, SEITENHOEHE], [B.podest, B.scheitel]];   // glatte Schräge knapp unter den Stufen
  for (const [x, y] of oben) f.lineTo(x, y - 0.02); for (const [x, y] of [...oben].reverse()) f.lineTo(-x, y - 0.02);
  f.closePath();
  b.extrudiert('stein', f, 2 * B.breiteHalb, schieb(0, 0, -B.breiteHalb));
  // Stufen als Blöcke über alle drei Wege (das Podest im Scheitel ist ein Block über beide Hälften)
  for (const [x0, x1, y] of TRITTE) { const h = STEIG + 0.02;   // kaum verdeckte Fläche: sonst bleibt der Lichtkarte für den sichtbaren Rand zu wenig Platz
    if (x1 === 0) b.box('stufe', 0, y - h / 2, 0, 2 * x0, h, 2 * B.breiteHalb); else for (const s of [1, -1]) b.box('stufe', s * (x0 + x1) / 2, y - h / 2, 0, x0 - x1, h, 2 * B.breiteHalb); }
  // Setzstufen (senkrechte Flächen): dünne eigene Platten mit Licht aus dem Gitter. Der sichtbare Streifen ist nur 9 cm hoch, dafür ist die Lichtkarte zu grob (er wurde schwarz).
  for (const [x0, , y] of TRITTE) for (const s of [1, -1]) b.box('setzstufe', s * x0, y - STEIG / 2 - 0.03, 0, 0.012, STEIG - 0.06, 2 * B.breiteHalb - 0.02);
  // Helle Kanten aus Istrien-Stein an jeder Stufe (wie am Original)
  for (const [x0, , y] of TRITTE) for (const s of [1, -1]) b.box('kante', s * (x0 - 0.045), y - 0.032, 0, 0.12, 0.074, 2 * B.breiteHalb - 0.02);
  // Bogenrahmen wie am Original: glatter Kranz aus gleich langen Keilsteinen, darüber eine schmale vorstehende Leiste, in der Mitte der Schlussstein
  const w0 = Math.asin(B.spann / BOGEN.r), pt = (w, r) => [Math.sin(w) * r, BOGEN.my + Math.cos(w) * r], kranz = (v, a0, a1, r0, r1, vor, teile) => { const q = new THREE.Shape(); for (let i = 0; i <= teile; i++) { const [x, y] = pt(a0 + (a1 - a0) * i / teile, r0); i ? q.lineTo(x, y) : q.moveTo(x, y); } for (let i = teile; i >= 0; i--) q.lineTo(...pt(a0 + (a1 - a0) * i / teile, r1)); q.closePath(); b.extrudiert('gelaender', q, 0.24 + vor, schieb(0, 0, v > 0 ? B.breiteHalb - 0.24 : -B.breiteHalb - vor)); };
  const keile = 41; for (const v of [1, -1]) { for (let i = 0; i < keile; i++) kranz(v, -w0 + 2 * w0 * (i + 0.008) / keile, -w0 + 2 * w0 * (i + 0.992) / keile, BOGEN.r - 0.01, BOGEN.r + 0.56, 0.05, 2); kranz(v, -w0, w0, BOGEN.r + 0.55, BOGEN.r + 0.64, 0.09, 64); kranz(v, -w0, w0, BOGEN.r + 0.63, BOGEN.r + 0.74, 0.14, 64); kranz(v, -0.022, 0.022, BOGEN.r - 0.04, BOGEN.r + 0.86, 0.2, 2);
    for (const s of [1, -1]) { const e = w0 + 1.6 / BOGEN.r; kranz(v, s > 0 ? w0 : -e, s > 0 ? e : -w0, BOGEN.r - 0.01, BOGEN.r + 0.56, 0.05, 2); kranz(v, s > 0 ? w0 : -e, s > 0 ? e : -w0, BOGEN.r + 0.55, BOGEN.r + 0.74, 0.11, 2); }   // Kranz bis unter die Wasserlinie
    // Glatte Steintafel mit Rahmen im Zwickel (ohne Inschrift)
    for (const s of [1, -1]) { const x = s * 15.75, y = 1.7, z = v * (B.breiteHalb + 0.02); b.box('gelaender', x, y, z, 1.25, 0.78, 0.08); for (const q of [1, -1]) { b.box('gelaender', x, y + q * 0.42, z, 1.45, 0.08, 0.16); b.box('gelaender', x + q * 0.68, y, z, 0.08, 0.78, 0.16); } } }
  // Brüstung außen: Sockel, Baluster (hier noch einfache Rundstäbe), Handlauf. Im Süden bleibt am Absatz die Lücke für die Seitentreppe.
  const strecken = [[B.halb, S.x1], [S.x1, S.x0], [S.x0, B.podest], [B.podest, 0]], zb = (W.aussen + B.breiteHalb) / 2 + 0.02;
  for (const v of [1, -1]) for (const s of [1, -1]) for (const [xa, xb] of strecken) {
    if (v > 0 && xa === S.x1) continue;
    const ya = deckGlatt(xa), yb = deckGlatt(xb), z = v * zb;
    b.stab('gelaender', [s * xa, ya + 0.98, z], [s * xb, yb + 0.98, z], 0.34, 0.16); b.stab('sockel', [s * xa, ya + 0.12, z], [s * xb, yb + 0.12, z], 0.36, 0.3);
    const zahl = Math.max(1, Math.round((xa - xb) / 0.34));
    for (let i = 0; i < zahl; i++) { const x = xa + (xb - xa) * (i + 0.5) / zahl, y = deckGlatt(x); baluster(b, s * x, y + 0.26, z, 0.66); }
    // Gesims unter der Brüstung mit Zahnfries
    b.stab('gelaender', [s * xa, ya - 0.1, v * (B.breiteHalb + 0.08)], [s * xb, yb - 0.1, v * (B.breiteHalb + 0.08)], 0.36, 0.16); b.stab('gelaender', [s * xa, ya - 0.44, v * (B.breiteHalb + 0.02)], [s * xb, yb - 0.44, v * (B.breiteHalb + 0.02)], 0.16, 0.1);
    const zz = Math.round((xa - xb) / 0.32); for (let i = 0; i < zz; i++) { const x = xa + (xb - xa) * (i + 0.5) / zz; b.box('gelaender', s * x, deckGlatt(x) - 0.27, v * (B.breiteHalb + 0.07), 0.17, 0.2, 0.2); }
    b.box('gelaender', s * xa, ya + 0.5, z, 0.42, 1.1, 0.4); b.box('gelaender', s * xa, ya + 1.09, z, 0.5, 0.12, 0.48);   // Pfosten am Anfang jeder Strecke
  }
  // Seitentreppen: Tritte und Wangen
  for (const s of [1, -1]) {
    const xm = s * (S.x0 + S.x1) / 2, z1 = B.breiteHalb + S.tritte * S.tritt;
    for (let i = 0; i < S.tritte; i++) { const y = K + STEIG * (S.tritte - i); b.box('stufe', xm, y - STEIG / 2 - 0.01, B.breiteHalb + (i + 0.5) * S.tritt, B.absatz, STEIG + 0.02, S.tritt); b.box('kante', xm, y - 0.032, B.breiteHalb + (i + 1) * S.tritt - 0.045, B.absatz, 0.074, 0.12); }
    for (let i = -1; i < S.tritte; i++) b.box('setzstufe', xm, K + STEIG * (S.tritte - i) - STEIG / 2 - 0.03, B.breiteHalb + (i + 1) * S.tritt, B.absatz, STEIG - 0.06, 0.012);
    b.box('kante', xm, SEITENHOEHE - 0.032, B.breiteHalb - 0.045, B.absatz, 0.076, 0.12);   // Kante am oberen Absatz
    // Wangen mit schräger Oberkante, darauf Baluster und Handlauf, Pfosten unten und oben
    const zu = z1 + 0.25, hoch = z => K + (SEITENHOEHE - K) * Math.max(0, z1 - z) / (z1 - B.breiteHalb);
    for (const x of [S.x0 - 0.17, S.x1 + 0.17]) { const f = new THREE.Shape(); f.moveTo(B.breiteHalb - 0.02, K - 0.4); f.lineTo(zu, K - 0.4); f.lineTo(zu, K + 0.24); f.lineTo(z1, K + 0.24); f.lineTo(B.breiteHalb - 0.02, SEITENHOEHE + 0.24); f.closePath();
      b.extrudiert('gelaender', f, 0.34, new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0)).setPosition(s * x + 0.17, 0, 0));
      b.stab('gelaender', [s * x, SEITENHOEHE + 1.0, B.breiteHalb], [s * x, K + 1.0, z1], 0.34, 0.16); for (let i = 0; i < 8; i++) { const z = B.breiteHalb + 0.32 + i * 0.32; baluster(b, s * x, hoch(z) + 0.24, z, 0.68); }
      b.box('gelaender', s * x, K + 0.36, zu, 0.44, 1.5, 0.44); b.box('gelaender', s * x, K + 1.16, zu, 0.54, 0.12, 0.54); b.box('gelaender', s * x, SEITENHOEHE + 0.5, B.breiteHalb - 0.02, 0.42, 1.16, 0.42); b.box('gelaender', s * x, SEITENHOEHE + 1.12, B.breiteHalb - 0.02, 0.5, 0.1, 0.5); }
  }
}

function laeden(b) {
  // Ladenreihen: vorn und hinten eine Steinwand mit sechs Bögen je Hälfte, darin 30 cm zurückgesetzt die geschlossenen Holzfronten
  const zm = (W.mitte + W.laden) / 2, tief = W.laden - W.mitte, r = 1.1, kampf = 2.5, xa0 = L.tor, xe = L.tor + L.je * L.feld;
  const m1 = L.tor + L.feld / 2, m2 = xe - L.feld / 2, steig = (deckGlatt(m2) - deckGlatt(m1)) / (m2 - m1), oben = x => deckGlatt(m1) + L.hoehe + (x - m1) * steig, unten = x => deckGlatt(x) - 0.35;
  for (const s of [1, -1]) for (const v of [1, -1]) {
    for (let i = 0; i < L.je; i++) {
      const xa = L.tor + i * L.feld, xb = xa + L.feld, xm = (xa + xb) / 2, fuss = deck(xm), yb = deckGlatt(xb) + 0.02, hk = oben(xb) - 0.05 - yb;   // nicht tiefer, sonst sticht der Kasten unten durch den Bogen
      b.box('ladentor', s * xm, yb + hk / 2, v * zm, L.feld, hk, tief - 0.6);
      for (const [z, n] of [[v * W.laden, v], [v * W.mitte, -v]]) {   // n: nach außen
        const k = s * n, X = x => k * x, f = new THREE.Shape(), auf = k > 0, P = [];   // im Bild der Wand läuft X nach rechts
        P.push([X(xa), unten(xa)], [X(xm - r), unten(xm - r)], [X(xm - r), fuss + kampf]); for (let j = 1; j < 14; j++) { const w = Math.PI * (1 - j / 14); P.push([X(xm + Math.cos(w) * r), fuss + kampf + Math.sin(w) * r]); } P.push([X(xm + r), fuss + kampf], [X(xm + r), unten(xm + r)], [X(xb), unten(xb)], [X(xb), oben(xb)], [X(xa), oben(xa)]);
        if (!auf) P.reverse(); f.moveTo(...P[0]); for (const q of P.slice(1)) f.lineTo(...q); f.closePath();
        const lage = (t = 0) => new THREE.Matrix4().makeBasis(new THREE.Vector3(n, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, n)).setPosition(0, 0, z + n * t); b.dazu('steinhell', new THREE.ShapeGeometry(f), lage());
        // Laibung: seitliche Wangen und Bogenrundung
        for (const q of [1, -1]) b.box('gelaender', s * (xm + q * (r + 0.04)), fuss + kampf / 2 - 0.4, z - n * 0.16, 0.1, kampf + 0.8, 0.3);
        flaeche(b, 'gelaender', 14, 1, (u, w) => { const a = Math.PI * u; return [s * xm + Math.cos(a) * (r + 0.005), fuss + kampf + Math.sin(a) * (r + 0.005), z - n * 0.32 * w + n * 0.01]; }, n > 0);
        // Bogenrahmen aus Keilsteinen mit Schlussstein
        for (let j = 0; j < 11; j++) { const a0 = Math.PI * (j + 0.03) / 11, a1 = Math.PI * (j + 0.97) / 11, q = new THREE.Shape(), R = j === 5 ? 0.46 : 0.3, pt = (w, ra) => [Math.cos(w) * ra, Math.sin(w) * ra]; q.moveTo(...pt(a0, r)); q.lineTo(...pt(a0, r + R)); q.lineTo(...pt(a1, r + R)); q.lineTo(...pt(a1, r)); q.closePath(); b.extrudiert('gelaender', q, j === 5 ? 0.12 : 0.05, new THREE.Matrix4().makeTranslation(n * s * xm, fuss + kampf, 0).premultiply(lage())); }
        // Holzfront: Querbalken am Kämpfer, vier Türflügel, darüber Lamellen im Halbrund
        const zh = z - n * 0.27; b.box('ladentor', s * xm, fuss + kampf - 0.02, zh + n * 0.05, 2 * r, 0.2, 0.16); for (let j = 0; j < 4; j++) b.box('ladentor', s * (xm + (j - 1.5) * 0.53), fuss + 0.95, zh, 0.5, 2.8, 0.09); for (const h of [0.35, 1.9]) b.box('eisen', s * xm, fuss + h, zh + n * 0.055, 2 * r - 0.1, 0.05, 0.02);
        for (let j = 0; j < 9; j++) { const h = 0.1 + j * 0.108; b.box('lamelle', s * xm, fuss + kampf + 0.04 + h, zh + n * 0.02, 2 * Math.sqrt(Math.max(0.01, r * r - h * h)) - 0.03, 0.09, 0.03, n * 0.6); } b.box('lamelle', s * xm, fuss + kampf + r / 2, zh + n * 0.05, 0.07, r, 0.05);
        // Pfeiler zwischen den Bögen mit Kämpferplatte
        for (const x of i === L.je - 1 ? [xa, xb - 0.17] : [xa]) { const bp = x === xa && i > 0 ? 0.6 : 0.34, xp = x === xa && i === 0 ? xa + 0.17 : x; b.box('gelaender', s * xp, (unten(xp) + deck(xp) + kampf) / 2, z + n * 0.02, bp, deck(xp) + kampf - unten(xp), 0.08); b.box('gelaender', s * xp, deck(xp) + kampf + 0.05, z + n * 0.03, bp + 0.1, 0.16, 0.16); }
      }
    }
    b.box('steinhell', s * (xe - 0.13), (unten(xe) + oben(xe)) / 2, v * zm, 0.3, oben(xe) - unten(xe), tief - 0.04);   // Stirnwand am Brückenfuß
    // Gesims mit Zahnfries, darüber das gewölbte Bleidach mit Stehfalzen, unten abgerundet
    for (const z of [W.mitte - 0.08, W.laden + 0.08]) { b.stab('gelaender', [s * xa0, oben(xa0) + 0.02, v * z], [s * xe, oben(xe) + 0.02, v * z], 0.42, 0.16); b.stab('gelaender', [s * xa0, oben(xa0) - 0.36, v * z], [s * xe, oben(xe) - 0.36, v * z], 0.2, 0.07); for (let i = 0; i < 52; i++) { const x = xa0 + (xe - xa0) * (i + 0.5) / 52; b.box('gelaender', s * x, oben(x) - 0.19, v * z, 0.17, 0.2, 0.27); } }
    b.box('gelaender', s * (xe + 0.06), oben(xe) - 0.04, v * zm, 0.36, 0.2, tief + 0.55);
    const br = tief / 2 + 0.2, stich = 1.05, ende = x => Math.sqrt(1 - Math.pow(1 - Math.min(1, Math.max(0, (xe + 0.15 - x) / 1.9)), 2)), D = (x, q, h = 0) => [s * x, oben(x) + 0.09 + (stich * (1 - q * q) + h) * ende(x), v * zm + q * br * (0.62 + 0.38 * ende(x))];
    flaeche(b, 'blei', 14, 34, (u, w) => D(xa0 - 0.05 + (xe + 0.18 - xa0) * w, -1 + 2 * u), s > 0);
    for (let i = 0; i < 21; i++) { const x = xa0 + 0.3 + i * 0.8; if (x < xe - 0.4) for (let j = 0; j < 10; j++) b.stab('blei', D(x, -1 + j * 0.2, 0.02), D(x, -0.8 + j * 0.2, 0.02), 0.045, 0.06); }
  }
  // Torbau im Scheitel: je Reihe ein Block mit großem Bogen (Durchgang vom Mittelweg zum Außenweg) und Giebel
  for (const v of [1, -1]) {
    // Der Durchgang gehört zum Umriss (kein Loch): sonst läge eine Schwelle genau in der Bodenfläche und der Boden würde schwarz
    const f = new THREE.Shape(), r = L.durchgang; f.moveTo(-L.tor, 0); f.lineTo(-r, 0); f.lineTo(-r, 3.4); f.absarc(0, 3.4, r, Math.PI, 0, true); f.lineTo(r, 0); f.lineTo(L.tor, 0); f.lineTo(L.tor, L.torhoehe); f.lineTo(-L.tor, L.torhoehe); f.closePath();
    b.extrudiert('steinhell', f, tief, schieb(0, B.scheitel, v > 0 ? W.mitte : -W.laden));
    const g = new THREE.Shape(); g.moveTo(-L.tor - 0.25, 0); g.lineTo(L.tor + 0.25, 0); g.lineTo(0, 1.5); g.closePath();
    b.extrudiert('steinhell', g, tief + 0.3, schieb(0, B.scheitel + L.torhoehe + 0.25, (v > 0 ? W.mitte : -W.laden) - 0.15));
    b.box('stein', 0, B.scheitel + L.torhoehe + 0.1, v * zm, 2 * L.tor + 0.5, 0.3, tief + 0.4);
    b.stab('blei', [-L.tor, B.scheitel + L.torhoehe + 0.3, v * zm], [0, B.scheitel + L.torhoehe + 1.85, v * zm], tief + 0.5, 0.12); b.stab('blei', [0, B.scheitel + L.torhoehe + 1.85, v * zm], [L.tor, B.scheitel + L.torhoehe + 0.3, v * zm], tief + 0.5, 0.12);
    const y0 = B.scheitel, yT = y0 + L.torhoehe;
    for (const [z, n] of [[v * W.laden, v], [v * W.mitte, -v]]) {
      for (const s of [1, -1]) { b.box('gelaender', s * (L.tor - 0.42), y0 + 3.1, z + n * 0.06, 0.72, 6.2, 0.16); b.box('gelaender', s * (L.tor - 0.42), y0 + 0.2, z + n * 0.09, 0.86, 0.4, 0.24); b.box('gelaender', s * (L.tor - 0.42), y0 + 6.3, z + n * 0.12, 0.92, 0.22, 0.34); b.box('gelaender', s * (r + 0.16), y0 + 3.35, z + n * 0.05, 0.42, 0.2, 0.2);
        for (let i = 0; i < 9; i++) b.box('gelaender', s * (L.tor - 0.42), y0 + 0.72 + i * 0.66, z + n * 0.09, 0.74, 0.58, 0.16);   // Quader des Pfeilers
        wandlaterne(b, s * (L.tor - 0.42), y0 + 3.6, z + n * 0.16, 0, n);
        b.stab('gelaender', [s * (L.tor + 0.45), yT + 0.3, z + n * 0.18], [0, yT + 1.86, z + n * 0.18], 0.42, 0.2); b.stab('gelaender', [s * (L.tor + 0.3), yT + 0.1, z + n * 0.1], [0, yT + 1.62, z + n * 0.1], 0.2, 0.1); }
      for (let j = 0; j < 15; j++) { const a0 = Math.PI * (j + 0.03) / 15, a1 = Math.PI * (j + 0.97) / 15, q = new THREE.Shape(), R = j === 7 ? 0.75 : 0.42, pt = (w, ra) => [Math.cos(w) * ra, 3.4 + Math.sin(w) * ra]; q.moveTo(...pt(a0, r - 0.01)); q.lineTo(...pt(a0, r + R)); q.lineTo(...pt(a1, r + R)); q.lineTo(...pt(a1, r - 0.01)); q.closePath(); b.extrudiert('gelaender', q, j === 7 ? 0.28 : 0.1, schieb(0, y0, n > 0 ? z : z - (j === 7 ? 0.28 : 0.1))); }
      b.box('gelaender', 0, yT - 0.42, z + n * 0.06, 2 * L.tor + 0.12, 0.16, 0.2); b.box('gelaender', 0, yT + 0.14, z + n * 0.16, 2 * L.tor + 0.9, 0.2, 0.5); for (let i = 0; i < 21; i++) b.box('gelaender', (i - 10) * 0.32, yT - 0.12, z + n * 0.12, 0.17, 0.24, 0.3);
      b.rohr('eisen', [-r, y0 + 3.45, z - n * 0.3], [r, y0 + 3.45, z - n * 0.3], 0.022, 0.022, 8);   // Zuganker
    }
  }
}

function ufer(b) {
  // Boden: nah (bekommt die Lichtkarte) und fern (hinter den Absperrungen, nur Lichtgitter)
  const w = M.welt, N = M.nah, tief = 4, y = K - tief / 2, fl = (mat, x0, x1, z0, z1, ab = 0) => b.box(mat, (x0 + x1) / 2, y - ab, (z0 + z1) / 2, x1 - x0, tief, z1 - z0);
  for (const s of [1, -1]) {
    const a = (p, q) => s > 0 ? [p, q] : [-q, -p];
    const flucht = (s > 0 ? U.ost : U.west) + 0.5, nord = -B.breiteHalb - 2;   // unter den Häusern liegt nur der einfache Boden
    fl('pflaster', ...a(B.halb, 58.5), -B.breiteHalb, B.breiteHalb); fl('pflaster', ...a(U.nord, 58.5), nord, -B.breiteHalb); fl('pflaster', ...a(U.sued, flucht), B.breiteHalb, N.z1);
    fl('pflasterfern', ...a(58.5, N.x), nord, B.breiteHalb); fl('pflasterfern', ...a(U.nord, N.x), N.z0, nord); fl('pflasterfern', ...a(flucht, N.x), B.breiteHalb, N.z1);
    fl('pflasterfern', ...a(N.x, w), N.z0, N.z1); fl('pflasterfern', ...a(U.nord, w), -w, N.z0); fl('pflasterfern', ...a(U.sued, w), N.z1, w);
    // helle Kantensteine an der Wasserkante
    b.box('steinhell', s * (U.sued + 0.2), K - 0.14, (B.breiteHalb + N.z1) / 2, 0.5, 0.32, N.z1 - B.breiteHalb); b.box('steinhell', s * (U.nord + 0.2), K - 0.14, (N.z0 - B.breiteHalb) / 2, 0.5, 0.32, -N.z0 - B.breiteHalb);
    b.box('sockel', s * (U.sued + 0.2), K - 0.14, (N.z1 + w) / 2, 0.5, 0.32, w - N.z1); b.box('sockel', s * (U.nord + 0.2), K - 0.14, (N.z0 - w) / 2, 0.5, 0.32, w + N.z0);
    b.box('ufermauer', s * (U.sued - 0.03), (K - 0.3 - 2) / 2, (B.breiteHalb + w) / 2, 0.1, K - 0.3 + 2, w - B.breiteHalb);
  }
  b.box('wasser', 0, -1, 0, 2 * U.sued, 2, 2 * w);
}

const gruen = zufall(88);   // eigene Zufallsreihe für Blumen und Dachsachen, damit die Häuser gleich bleiben
// Fensterreihen an einer Hauswand
function fassade(b, h, seite, rz) {
  const w = wand(b, h, seite), eg = h.gross ? 5.2 : 4.0, gh = (h.hoehe - 0.8 - eg) / (h.geschosse - 1), achse = h.gross ? 3.4 : 2.45 + rz() * 0.35, zahl = Math.max(1, Math.floor((w.lang - 0.9) / achse)), rand = (w.lang - zahl * achse) / 2;
  const laden = h.gross ? null : ['laden1', 'laden1', 'laden2', 'laden3'][Math.floor(rz() * 4)], bogenGeschoss = rz() < 0.6 ? 1 : 0, mitte = Math.floor(zahl / 2), balk = 1 + Math.floor(rz() * 2);
  for (let i = 0; i < zahl; i++) {
    const m = w.von + rand + (i + 0.5) * achse;
    if (h.gross) { fenster(b, w, m, K + 0.05, 2.1, 4.1, { bogen: true, rand: 0.28 }, rz); }
    else if (i === mitte || rz() < 0.4) { const bg = rz() < 0.5; w.form('gelaender', torform(1.3, 2.7, bg), 0.16, m, K, 0); w.kasten('laden1', m - 0.33, K + (bg ? 1.02 : 1.35), 0.02, 0.62, bg ? 2.04 : 2.7, 0.07); w.kasten('laden1', m + 0.33, K + (bg ? 1.02 : 1.35), 0.02, 0.62, bg ? 2.04 : 2.7, 0.07); if (bg) w.form('fenster', halbrund(0.65), 0.03, m, K + 2.05, 0.01); w.kasten('gelaender', m, K + 0.05, 0, 1.7, 0.1, 0.34); if (rz() < 0.5) markise(b, w, m, K + 3.6, achse - 0.3); }
    else { fenster(b, w, m, K + 1.25, 0.95, 1.35, { bogen: false }, rz); for (let k = 0; k < 5; k++) w.kasten('eisen', m - 0.38 + k * 0.19, K + 1.92, 0.15, 0.018, 1.36, 0.018); for (let k = 0; k < 4; k++) w.kasten('eisen', m, K + 1.45 + k * 0.32, 0.16, 0.95, 0.018, 0.018); }   // Gitter vor den unteren Fenstern
    for (let g = 1; g < h.geschosse; g++) { const y = K + eg + (g - 1) * gh, letzt = g === h.geschosse - 1, bogen = h.gross ? g < h.geschosse - 1 : g === bogenGeschoss, hoch = h.gross ? (letzt ? 1.8 : 2.7) : letzt ? 1.45 : 1.9, tuer = !h.gross ? g === balk && i === mitte : g === 1 && i % 3 === 1;
      fenster(b, w, m, tuer ? y + 0.2 : y + (gh - hoch) * 0.42, h.gross ? 1.45 : 1.0, tuer ? hoch + 0.45 : hoch, { bogen, laden, rand: h.gross ? 0.2 : 0.13 }, rz); if (tuer) balkon(b, w, m, y + 0.14, h.gross ? 2.9 : 2.1, h.gross || rz() < 0.4);
      if (!h.gross && gruen() < (tuer ? 0.75 : 0.16)) tuer ? blumen(b, w, m, y + 0.78, 1.8, 0.82, gruen) : blumen(b, w, m, y + (gh - hoch) * 0.42 + 0.02, 0.9, 0.2, gruen); }
  }
  for (let g = 1; g < h.geschosse; g++) if (h.gross || g === 1) { w.kasten('sims', (w.von + w.bis) / 2, K + eg + (g - 1) * gh - 0.02, 0, w.lang + 0.1, 0.16, 0.14); w.kasten('sims', (w.von + w.bis) / 2, K + eg + (g - 1) * gh - 0.13, 0, w.lang + 0.04, 0.08, 0.08); }
  // Traufgesims mit kleinen Konsolen, Regenrohr an der Hauskante, Sockel aus Stein
  const n = Math.round(w.lang / 0.55); w.kasten('sims', (w.von + w.bis) / 2, K + h.hoehe - 0.5, 0, w.lang, 0.1, 0.1); for (let i = 0; i < n; i++) w.kasten('sims', w.von + (i + 0.5) * w.lang / n, K + h.hoehe - 0.24, 0, 0.14, 0.22, 0.34);
  if (!h.gross) { const a = w.ort(w.von + 0.22, K + 0.1, 0.09), o = w.ort(w.von + 0.22, K + h.hoehe - 0.3, 0.09); b.rohr('kupfer', a, o, 0.05, 0.05, 8); w.kasten('gelaender', (w.von + w.bis) / 2, K + 0.3, 0, w.lang, 0.6, 0.05); }
}
const halbrund = r => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, Math.PI); s.closePath(); return s; };
const torform = (w, h, bogen) => { const r = w / 2, R = r + 0.2, a = new THREE.Shape(), i = new THREE.Path(); a.moveTo(-R, 0); a.lineTo(R, 0); if (bogen) { a.lineTo(R, h - r); a.absarc(0, h - r, R, 0, Math.PI); } else { a.lineTo(R, h + 0.2); a.lineTo(-R, h + 0.2); } a.closePath(); i.moveTo(-r, 0.001); i.lineTo(-r, bogen ? h - r : h); if (bogen) i.absarc(0, h - r, r, Math.PI, 0, true); else i.lineTo(r, h); i.lineTo(r, 0.001); i.closePath(); a.holes.push(i); return a; };
// Ferne Häuser: einfache Fenster mit Rahmen und Läden
function fern(b, q, seite, rz) {
  const w = wand(b, q, seite), achse = 2.6 + rz() * 0.5, zahl = Math.max(1, Math.floor((w.lang - 0.8) / achse)), rand = (w.lang - zahl * achse) / 2, stock = Math.max(2, Math.floor((q.hoehe - 1) / 3.5)), sh = (q.hoehe - 0.9) / stock, laden = rz() < 0.7 ? 'laden1' : 'laden2';
  for (let i = 0; i < zahl; i++) for (let g = 0; g < stock; g++) { const m = w.von + rand + (i + 0.5) * achse, y = K + g * sh + sh * 0.5, hh = g === 0 ? 2.3 : 1.8, zu = rz() < 0.15; w.kasten('gelaender', m, y, 0, 1.24, hh + 0.24, 0.07); w.kasten(zu ? laden : 'fenster', m, y, 0.05, 1.0, hh, 0.04); if (!zu && g > 0) for (const s of [1, -1]) w.kasten(laden, m + s * 0.78, y, 0.05, 0.48, hh, 0.05); }
  w.kasten('sims', (w.von + w.bis) / 2, K + q.hoehe - 0.3, 0, w.lang, 0.3, 0.2);
}
function haeuser(b) {
  const rz = zufall(321);
  for (const h of HAEUSER) {
    const bx = h.x1 - h.x0, bz = h.z1 - h.z0, xm = (h.x0 + h.x1) / 2, zm = (h.z0 + h.z1) / 2;
    b.box(h.mat, xm, K + h.hoehe / 2, zm, bx, h.hoehe, bz);
    if (h.zinnen) { for (let x = h.x0 + 0.5; x < h.x1; x += 1.6) b.box(h.mat, x, K + h.hoehe + 0.5, h.z1 - 0.2, 0.8, 1.0, 0.4); for (let z = h.z0 + 0.5; z < h.z1; z += 1.6) b.box(h.mat, h.x0 + 0.2, K + h.hoehe + 0.5, z, 0.4, 1.0, 0.8); }
    if (h.zinnen) b.box('ziegeldach', xm, K + h.hoehe + 0.1, zm, bx - 1, 0.3, bz - 1); else { dach(b, h, rz); if (gruen() < 0.45) altane(b, xm, zm, K + h.hoehe, Math.min(bx, 9) * 0.5, Math.min(bz, 9) * 0.45); for (let i = 0; i < 2; i++) if (gruen() < 0.7) antenne(b, h.x0 + bx * (0.2 + 0.6 * gruen()), K + h.hoehe + 0.4, h.z0 + bz * (0.2 + 0.6 * gruen()), 2.2 + gruen() * 1.6, gruen); }
    for (const seite of h.fassaden) fassade(b, h, seite, rz);
  }
  for (const q of KULISSE) { b.box('kulisse', (q.x0 + q.x1) / 2, K + q.hoehe / 2, (q.z0 + q.z1) / 2, q.x1 - q.x0, q.hoehe, q.z1 - q.z0); dach(b, q, rz, false); for (const s of q.fassaden ?? []) fern(b, q, s, rz); }
  // Glockenturm hinter den Häusern am Ostufer (erfunden, nach venezianischer Art): Backstein, helle Glockenstube, Bleihaube
  { const [x, z] = [50, 46], h = 34; b.box('backstein', x, K + h / 2, z, 6, h, 6); for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { b.box('backstein', x + dx * 2.7, K + h / 2, z + dz * 2.7, 1.0, h, 1.0); b.box('gelaender', x + dx * 2.5, K + h + 2.6, z + dz * 2.5, 0.9, 4.4, 0.9); }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.box('gelaender', x + dx * 2.5, K + h + 2.4, z + dz * 2.5, 0.35, 4, 0.35); b.box('fenster', x, K + h + 2.4, z, 3.6, 4, 3.6); b.box('gelaender', x, K + h + 0.2, z, 7, 0.5, 7); b.box('gelaender', x, K + h + 4.9, z, 7, 0.6, 7);
    b.drehkoerper('blei', [[2.9, 5.2], [2.9, 7.6], [3.1, 7.7], [3.0, 8.2], [2.7, 9.4], [1.9, 10.8], [0.9, 11.8], [0.35, 12.4], [0.3, 13.4], [0.02, 14.6]], x, K + h, z, 16); }
  for (const [x, z] of LATERNEN) standlaterne(b, x, z);
  // Absperrungen: Steinpoller mit zwei Eisenstangen
  for (const q of ZAEUNE) { const quer = q.x1 - q.x0 > q.z1 - q.z0, l = quer ? q.x1 - q.x0 : q.z1 - q.z0, n = Math.round(l / 2.2), P = t => quer ? [q.x0 + 0.2 + (l - 0.4) * t, (q.z0 + q.z1) / 2] : [(q.x0 + q.x1) / 2, q.z0 + 0.2 + (l - 0.4) * t];
    for (let i = 0; i <= n; i++) { const [x, z] = P(i / n); b.drehkoerper('gelaender', [[0.17, 0], [0.17, 0.1], [0.13, 0.16], [0.11, 0.85], [0.14, 0.9], [0.13, 1.0], [0.07, 1.1], [0, 1.12]], x, K, z, 12); if (i) { const [xa, za] = P((i - 1) / n); for (const h of [0.45, 0.78]) b.rohr('eisen', [xa, K + h, za], [x, K + h, z], 0.016, 0.016, 6); } } }
}

function wasserdinge(b) {
  for (const p of PFAEHLE) b.rohr('pfahl', [p.x, -2, p.z], [p.x + p.schief * 2, p.hoch, p.z + p.schief], 0.13, 0.1, 12);
  { const rz = zufall(52); for (const p of PFAEHLE) if (rz() < 0.55) for (let i = 0; i < 2; i++) { const a = rz() * 6.28, x = p.x - Math.sign(p.x) * (0.15 + rz() * 0.3), z = p.z + (rz() - 0.5) * 0.7; b.rohr('pfahl', [x, -2, z], [x + Math.cos(a) * 0.12, 1.5 + rz() * 1.4, z + Math.sin(a) * 0.12], 0.09, 0.07, 9); } }   // dünnere Pfähle daneben, wie an echten Anlegestellen
  for (const z of [-15, -19, -23.5, -28]) for (const s of [1, -1]) { b.rohr('palina', [s * (U.nord - 1.1), -2, z], [s * (U.nord - 1.1), 4.2, z], 0.11, 0.1, 14); b.drehkoerper('metall', [[0.1, 4.2], [0.14, 4.28], [0.09, 4.42], [0.0, 4.55]], s * (U.nord - 1.1), 0, z, 10); }   // gestreifte Anlegepfähle vor den Palästen
  BOOTE.forEach((q, i) => boot(b, q, i));
  b.box('steg', (STEG.x0 + STEG.x1) / 2, 0.25, (STEG.z0 + STEG.z1) / 2, STEG.x1 - STEG.x0, 0.5, STEG.z1 - STEG.z0);
}

export function rialtoBauen(b) { bruecke(b); laeden(b); ufer(b); haeuser(b); wasserdinge(b); return b; }
