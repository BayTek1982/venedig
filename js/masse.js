// Alle Maße der Rialtobrücke und ihres Umfelds in Metern. Bild, Berührung und Prüfskript rechnen mit denselben Zahlen.
// x: quer über den Kanal (Westen = -x, Seite San Polo; Osten = +x, Seite San Marco), y: hoch (0 = Wasserspiegel),
// z: längs des Kanals (Norden = -z, Süden = +z; die Uferwege liegen südlich der Brücke). Nullpunkt = Mitte unter dem Bogen.
// Belegt: Länge 48 m, Breite 22 m, Spannweite 28 m, 24 Läden (sechs je Reihe und Hälfte). Alles andere an Fotos abgeschätzt, siehe PLAN.md.
export const M = {
  kai: 0.9,                                                   // Pflaster über dem Wasser (nachempfunden)
  bruecke: { halb: 24, breiteHalb: 11, spann: 14, licht: 6.5, kaempfer: 0.3, scheitel: 8.1, podest: 2.5, stufen: 47, stufenUnten: 10, absatz: 3 },
  wege: { mitte: 3.4, laden: 8.0, aussen: 10.65 },            // |z|: Mittelweg bis 3,4, Ladenreihe 3,4 bis 8,0, Außenweg 8,0 bis 10,65, Brüstung bis 11
  laden: { feld: 2.9, je: 6, tor: 3.2, durchgang: 2.1, hoehe: 4.6, torhoehe: 7.2 },
  seitentreppe: { tritte: 9, tritt: 0.32 },                   // südlich an beiden Brückenenden vom Absatz hinab zum Uferweg (x0, x1 siehe unten)
  ufer: { nord: 14, sued: 17, ost: 24, west: 23 },            // Wasserkante nördlich und südlich der Brücke; Hausflucht am Ost- und Westufer
  ende: { platz: 44, kai: 71 },                               // Absperrungen
  welt: 160,
  nah: { x: 66, z0: -62, z1: 80 },                            // bis hierher reicht der Boden mit Lichtkarte
  start: { x: -20, z: 38, gier: -0.4636, nick: 0.06 },
  auge: 1.7, augeGeduckt: 1.0, radius: 0.3,
};
const B = M.bruecke, W = M.wege, S = M.seitentreppe, U = M.ufer;
export const TRITT = (B.halb - B.podest - B.absatz) / B.stufen, STEIG = (B.scheitel - M.kai) / B.stufen;   // 39,4 cm tief, 15,3 cm hoch
// Jede Rampe: zehn Stufen, ein ebener Absatz von 3 m, dann 37 Stufen bis zum Podest im Scheitel
S.x1 = B.halb - B.stufenUnten * TRITT; S.x0 = S.x1 - B.absatz;

export function zufall(saat) {
  let a = saat >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Höhe der Lauffläche auf der Brücke: gestuft (zum Gehen) und glatt (für den Bau der schrägen Teile)
export const stufe = x => { const ax = Math.abs(x); return ax >= B.halb ? 0 : ax > S.x1 ? Math.min(B.stufenUnten, Math.floor((B.halb - ax) / TRITT) + 1) : ax >= S.x0 ? B.stufenUnten : ax <= B.podest ? B.stufen : Math.min(B.stufen, B.stufenUnten + Math.floor((S.x0 - ax) / TRITT) + 1); };
export const deck = x => M.kai + stufe(x) * STEIG;
export const deckGlatt = x => { const ax = Math.abs(x); return M.kai + STEIG * (ax >= B.halb ? 0 : ax > S.x1 ? (B.halb - ax) / TRITT : ax >= S.x0 ? B.stufenUnten : ax <= B.podest ? B.stufen : B.stufenUnten + (S.x0 - ax) / TRITT); };
// Bogen: Kreisstück durch die beiden Kämpfer und den Scheitel
export const BOGEN = (() => { const f = B.licht - B.kaempfer, r = (B.spann * B.spann + f * f) / (2 * f); return { r, my: B.licht - r }; })();
export const bogenhoehe = x => Math.abs(x) >= B.spann ? B.kaempfer : BOGEN.my + Math.sqrt(BOGEN.r * BOGEN.r - x * x);
export const SEITENHOEHE = M.kai + B.stufenUnten * STEIG;   // Höhe des Absatzes = oberes Ende der Seitentreppen

export const aufBruecke = (x, z) => Math.abs(x) < B.halb && Math.abs(z) <= B.breiteHalb;
export const aufSeitentreppe = (x, z) => Math.abs(x) >= S.x0 && Math.abs(x) <= S.x1 && z > B.breiteHalb && z <= B.breiteHalb + S.tritte * S.tritt;
export const imWasser = (x, z) => (z < -B.breiteHalb && Math.abs(x) < U.nord) || (z > B.breiteHalb && Math.abs(x) < U.sued);
export function bodenhoehe(x, z) {
  if (aufBruecke(x, z)) return deck(x);
  if (aufSeitentreppe(x, z)) return M.kai + STEIG * Math.max(0, S.tritte - Math.floor((z - B.breiteHalb) / S.tritt));
  return M.kai;
}

// Häuser. fassaden: Seiten mit Fenstern ('w' = Wand bei x0, 'o' = bei x1, 'n' = bei z0, 's' = bei z1)
export const HAEUSER = (() => {
  const l = [], rz = zufall(1591), farben = ['putz1', 'putz2', 'putz3', 'putz4', 'putz5'], typen = ['gotik', 'schlicht', 'renaissance', 'barock', 'gotik', 'schlicht', 'renaissance'];
  for (const seite of [1, -1]) {
    let z = B.breiteHalb, i = 0; const flucht = seite > 0 ? U.ost : U.west;
    while (z < M.ende.kai + 6) {
      const b = Math.min(7 + rz() * 5, M.ende.kai + 12 - z), g = 3 + Math.floor(rz() * 2.4), tief = 14;
      l.push({ name: (seite > 0 ? 'Osthaus ' : 'Westhaus ') + (i + 1), x0: seite > 0 ? flucht : -flucht - tief, x1: seite > 0 ? flucht + tief : -flucht, z0: z, z1: z + b, geschosse: g, hoehe: 4.0 + (g - 1) * 3.3 + 0.8, mat: farben[(i + (seite > 0 ? 0 : 2)) % 5], typ: typen[(i + (seite > 0 ? 0 : 3)) % 7], fassaden: [seite > 0 ? 'w' : 'o', ...(i === 0 ? ['n'] : [])] });
      z += b; i++;
    }
    // Hauszeile südlich des Platzes am Brückenende, hinter der Uferzeile
{ const a = seite > 0 ? flucht + 14 : -64, e = seite > 0 ? 64 : -flucht - 14, n = 3;
      for (let k = 0; k < n; k++) { const g = [4, 3, 4][k]; l.push({ name: `Platzhaus ${seite > 0 ? 'Ost' : 'West'} ${k + 1}`, x0: a + (e - a) * k / n, x1: a + (e - a) * (k + 1) / n, z0: B.breiteHalb, z1: B.breiteHalb + 16, geschosse: g, hoehe: 4.8 + (g - 1) * [3.3, 3.5, 3.15][k], mat: farben[(k * 2 + (seite > 0 ? 3 : 0)) % 5], typ: ['schlicht', 'gotik', 'barock'][(k + (seite > 0 ? 0 : 1)) % 3], handel: true, fassaden: ['n'] }); } }
  }
  // Die zwei großen Blöcke nördlich der Brücke, direkt am Wasser (nachempfunden: heller Palast im Westen, großer Kaufhof im Osten)
  l.push({ name: 'Palast', x0: -46, x1: -U.nord, z0: -50, z1: -12.5, geschosse: 3, hoehe: 17, mat: 'palastweiss', fassaden: ['o', 's'], gross: true });
  l.push({ name: 'Kaufhof', x0: U.nord, x1: 52, z0: -56, z1: -12.5, geschosse: 4, hoehe: 20, mat: 'kaufhof', fassaden: ['w', 's'], gross: true, zinnen: true });
  return l;
})();
// Kulisse hinter den Absperrungen und an den Kanalbiegungen: einfache Kästen
export const KULISSE = (() => {
  const l = [], rz = zufall(77), reihe = (von, bis, f) => { let a = von; while (a < bis - 0.1) { let e = a + 7 + rz() * 6; if (bis - e < 6) e = bis; f(a, e); a = e; } };
  for (const s of [1, -1]) { const a = (p, q) => s > 0 ? { x0: p, x1: q } : { x0: -q, x1: -p }, zum = s > 0 ? 'w' : 'o';
    reihe(M.ende.kai + 12, 150, (z0, z1) => l.push({ ...a(U.sued + 1, U.sued + 18), z0, z1, hoehe: 11 + rz() * 8, fassaden: z0 < M.ende.kai + 13 ? [zum, 'n'] : [zum] }));
    reihe(56, 140, (z0, z1) => l.push({ ...a(U.nord, U.nord + 20), z0: -z1, z1: -z0, hoehe: 12 + rz() * 9, fassaden: [zum] }));
    reihe(-14, 12, (z0, z1) => l.push({ ...a(58, 64), z0, z1, hoehe: 12 + rz() * 5, fassaden: [zum] }));   // schließt den Platz
    l.push({ x0: s > 0 ? 52 : -64, x1: s > 0 ? 64 : -46, z0: -40, z1: -14, hoehe: 15, fassaden: ['s'] });
  }
  for (const s of [1, -1]) reihe(-36, 36, (x0, x1) => l.push({ x0, x1, z0: s > 0 ? 150 : -160, z1: s > 0 ? 160 : -150, hoehe: 11 + rz() * 8, fassaden: [s > 0 ? 'n' : 's'] }));   // Kanalbiegungen
  const typen = ['gotik', 'schlicht', 'renaissance', 'schlicht', 'barock']; l.forEach((q, i) => { q.geschosse = Math.max(3, Math.round((q.hoehe - 4.8) / 3.4) + 1); q.typ = typen[i % 5]; q.mat = 'kulisse'; });
  return l;
})();
export const ZAEUNE = [
  { x0: M.ende.platz, x1: M.ende.platz + 0.3, z0: -12.5, z1: B.breiteHalb }, { x0: -M.ende.platz - 0.3, x1: -M.ende.platz, z0: -12.5, z1: B.breiteHalb },
  { x0: U.sued, x1: U.ost, z0: M.ende.kai, z1: M.ende.kai + 0.3 }, { x0: -U.west, x1: -U.sued, z0: M.ende.kai, z1: M.ende.kai + 0.3 },
];
// Anlegepfähle im Wasser vor den Uferwegen und festgemachte Boote (Gondel 10,8 x 1,4 m; Sandolo 6,5 x 1,2 m; Lastboot 8 x 1,9 m)
export const PFAEHLE = (() => { const l = [], rz = zufall(9); for (const s of [1, -1]) for (let z = 17; z < 68; z += 3.6 + rz() * 2.2) l.push({ x: s * (U.sued - 0.55 - rz() * 0.2), z, hoch: 1.9 + rz() * 1.5, schief: (rz() - 0.5) * 0.12 }); return l; })();
export const BOOTE = [
  { art: 'gondel', x: 14.9, z: 24, l: 10.8, b: 1.4 }, { art: 'gondel', x: 14.9, z: 36.5, l: 10.8, b: 1.4 }, { art: 'gondel', x: 13.2, z: 30, l: 10.8, b: 1.4 }, { art: 'sandolo', x: 15.3, z: 47, l: 6.5, b: 1.2 }, { art: 'last', x: 14.8, z: 58, l: 8, b: 1.9 },
  { art: 'gondel', x: -14.9, z: 22, l: 10.8, b: 1.4 }, { art: 'sandolo', x: -15.3, z: 32, l: 6.5, b: 1.2 }, { art: 'last', x: -14.8, z: 64, l: 8, b: 1.9 },
];
export const STEG = { x0: -U.sued, x1: -13.4, z0: 42, z1: 57 };   // schwimmender Anleger des Linienboots (ohne Boot)

// Was den Besucher aufhält. y0, y1: Höhenbereich
export function hindernisse() {
  const l = [], k = (name, x0, x1, z0, z1, y0 = -5, y1 = 40) => l.push({ typ: 'kasten', name, x0, x1, z0, z1, y0, y1 });
  k('Wasser', -U.nord, U.nord, -M.welt, -B.breiteHalb); k('Wasser', -U.sued, U.sued, B.breiteHalb, M.welt);
  k('Brüstung', -B.halb, B.halb, -B.breiteHalb - 0.35, -W.aussen);                                   // Nordseite durchgehend
  for (const s of [1, -1]) {
    const a = (p, q) => s > 0 ? [p, q] : [-q, -p];
    k('Brüstung', ...a(0, S.x0), W.aussen, B.breiteHalb + 0.35); k('Brüstung', ...a(S.x1, B.halb), W.aussen, B.breiteHalb + 0.35);
    for (const v of [1, -1]) k('Ladenreihe', ...a(M.laden.durchgang, M.laden.tor + M.laden.je * M.laden.feld), ...(v > 0 ? [W.mitte, W.laden] : [-W.laden, -W.mitte]));
    const z1 = B.breiteHalb + S.tritte * S.tritt;
    k('Treppenwange', ...a(S.x0 - 0.35, S.x0), B.breiteHalb, z1 + 0.45, M.kai, SEITENHOEHE + 1); k('Treppenwange', ...a(S.x1, S.x1 + 0.35), B.breiteHalb, z1 + 0.45, M.kai, SEITENHOEHE + 1);
  }
  for (const h of HAEUSER) k(h.name, h.x0, h.x1, h.z0, h.z1);
  for (const q of KULISSE) k('Haus', q.x0, q.x1, q.z0, q.z1);
  for (const z of [20, 33.5, 47, 60.5]) for (const s of [1, -1]) k('Laterne', s * (U.sued + 0.75) - 0.2, s * (U.sued + 0.75) + 0.2, z - 0.2, z + 0.2);
  for (const q of ZAEUNE) k('Absperrung', q.x0, q.x1, q.z0, q.z1);
  return l;
}
