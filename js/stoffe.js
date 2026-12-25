import { MARKUS } from './ort.js';
// Farben und Eigenschaften je Material: [Farbe, Rauheit, Metall]. Die Fotos dazu legt oberflaechen.js an.
export const STOFFE = {
  stein: [0xc9c3b4, 0.8, 0], steinhell: [0xdcd7ca, 0.75, 0], stufe: [0x8f8b84, 0.7, 0], setzstufe: [0x8f8b84, 0.7, 0], pflaster: [0x85827b, 0.7, 0], pflasterfern: [0x85827b, 0.7, 0], ufermauer: [0x6b6557, 0.85, 0],
  gelaender: [0xdcd7ca, 0.75, 0], sockel: [0xc9c3b4, 0.8, 0],
  wasser: [0x16302c, 0.08, 0], blei: [MARKUS ? 0x74818b : 0xa9adac, 0.6, 0], ladentor: [0x4b4a47, 0.75, 0],
  putz1: [0xb98a72, 0.9, 0], putz2: [0xa0604d, 0.9, 0], putz3: [0xc9ad7c, 0.9, 0], putz4: [0xc2a795, 0.9, 0], putz5: [0xb5ac9b, 0.9, 0],
  palastweiss: [0xd6d2c6, 0.8, 0], kaufhof: [0xd9cfbc, 0.85, 0], kulisse: [0xb39d88, 0.95, 0], ziegeldach: [0x8a5b45, 0.9, 0], backstein: [0x8f5f4b, 0.92, 0],
  fenster: [0x14171b, 0.15, 0], sims: [0xd0cbbd, 0.8, 0],
  pfahl: [0x5a5044, 0.9, 0], kante: [0xb9b4a8, 0.6, 0],
  laden1: [0x36463d, 0.6, 0], laden2: [0x4d3826, 0.7, 0], laden3: [0x56665a, 0.65, 0], lamelle: [0x363c3c, 0.7, 0], rahmen: [0xb8b2a4, 0.6, 0], eisen: [0x1c1d1f, 0.5, 0.6], kupfer: [0x5e5348, 0.55, 0.5], laternenglas: [0xe9dcc4, 0.25, 0], markise: [0x2c443a, 0.85, 0], metall: [0xb9bcc0, 0.28, 0.9], seil: [0xa08e6c, 0.95, 0], palina: [0xd9d6cc, 0.55, 0],
  boot: [0x121110, 0.35, 0], bootblau: [0x2a4a6a, 0.5, 0], bootholz: [0x4a3d33, 0.6, 0], plane: [0x3a464c, 0.75, 0], steg: [0x8b8c86, 0.6, 0.2], absperrung: [0x6a5a2a, 0.8, 0],
  innen: [0x2a2522, 0.95, 0], tuerholz: [0x46301f, 0.6, 0], schaufenster: [0x2a2520, 0.12, 0], marmor: [0x7a4c44, 0.35, 0], marmorgruen: [0x35473c, 0.35, 0], markiserot: [0x4c1d1e, 0.85, 0], kasten: [0x8d8f8c, 0.55, 0],
  turmstein: [0xb9a98e, 0.8, 0], domglas: [0x14181c, 0.15, 0], taube: [0x6c7078, 0.8, 0], sternblau: [0x1f3a66, 0.5, 0], mosaik: [0xb58a3a, 0.45, 0], uhr: [0x24406e, 0.5, 0], kupfergruen: [0x5f8f7f, 0.7, 0], gold: [0xc99a3c, 0.35, 0.9], palastrosa: [0xd8bfae, 0.8, 0], marmorwand: [0xcfc6b8, 0.55, 0], bronze: [0x3a3226, 0.5, 0.6], granit: [0x8d817a, 0.6, 0], granitrot: [0x9a7466, 0.6, 0], stoffweiss: [0xe4ddcc, 0.9, 0], mastrot: [0x7c2a20, 0.6, 0], fern: [0xb8a896, 0.9, 0], rosaglas: [0xd9a9a0, 0.4, 0],
  polster: [0x3d1216, 0.85, 0], messing: [0xb08a3c, 0.32, 0.9], topf: [0x7c4a35, 0.9, 0], laub: [0x3f5a26, 0.75, 0], bluete: [0xb0202c, 0.7, 0], altholz: [0x6d6255, 0.9, 0],
};
// Große ebene Flächen bekommen eine eigene Lichtkarte, alles andere fragt das Lichtgitter im Raum ab.
export const LICHTKARTE = MARKUS ? ['pflaster', 'steinhell', 'putz5', 'backstein', 'palastrosa', 'marmorwand'] : ['stein', 'steinhell', 'stufe', 'pflaster', 'putz1', 'putz2', 'putz3', 'putz4', 'putz5', 'palastweiss', 'kaufhof'];
// Bleibt bei der Lichtrechnung weg (nur Zierde, soll ohne Neuberechnung umgebaut werden können)
export const OHNELICHT = ['absperrung'];
export const GITTER = MARKUS ? { von: [-170, -0.1, -46], bis: [96, 35.9, 160], zahl: [107, 16, 83] } : { von: [-66, -0.1, -62], bis: [66, 23.9, 80], zahl: [83, 21, 90] };
// Früher Morgen mit erster Sonne. Vorberechnet (Blender) in zwei Gruppen: 0 = von der Sonne zurückgeworfenes Licht, 1 = Himmelslicht.
// Das direkte Sonnenlicht mit seinem scharfen Schatten rechnet die Grafikkarte selbst (einmal beim Start).
// Markusplatz: später Nachmittag, die Sonne steht im Westen und scheint auf den Dom.
export const LICHT = MARKUS ? {
  himmel: 0xc4cdd6, zenit: [0.30, 0.44, 0.68], himmelHell: 1.3, nebel: 0.0016, belichtung: 1.85, sonne: [1.0, 0.71, 0.44], sonneStaerke: 6.2, sonneVon: [-70, 32, 40], sonneWinkel: 1.2, himmelFarbe: [0.62, 0.74, 0.95], himmelStaerke: 0.42, dunkel: [0.12, 0.14, 0.18], staerke: [1.35, 2.3],
} : {
  himmel: 0xc4cdd6, zenit: [0.30, 0.44, 0.68], himmelHell: 1.3, nebel: 0.0028, belichtung: 1.95,
  sonne: [1.0, 0.74, 0.5], sonneStaerke: 5.4, sonneVon: [70, 22, 38], sonneWinkel: 1.2,     // Winkel in Grad: so weich ist der Schattenrand in der Rechnung
  himmelFarbe: [0.62, 0.74, 0.95], himmelStaerke: 0.42,
  dunkel: [0.12, 0.14, 0.18], staerke: [1.35, 2.3],   // staerke: so stark zählt das Spiel die beiden Gruppen (nach Augenmaß eingestellt, ohne neue Rechnung änderbar)
};
