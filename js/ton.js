// Ton: alles wird im Browser erzeugt, keine Aufnahmen. Wasser am Ufer, Möwen, Tauben, Schritte auf Stein und entfernte Glocken.
import { MARKUS } from './ort.js';
const zuf = (a, b) => a + Math.random() * (b - a);
export class Ton {
  constructor() { this.an = true; try { this.an = localStorage.getItem('venedig-ton') !== 'aus'; } catch { /* geht auch ohne Merken */ } this.c = null; this.schritt = 0; this.weg = 0; this.spielt = false; }
  schalten() { this.an = !this.an; try { localStorage.setItem('venedig-ton', this.an ? 'an' : 'aus'); } catch { /* egal */ } if (this.c) this.regeln(); return this.an; }
  regeln() { const t = this.c.currentTime; this.aus.gain.cancelScheduledValues(t); this.aus.gain.setTargetAtTime(this.an && this.spielt ? 0.85 : 0, t, 0.25); }
  starten(ja) {   // beim Losgehen und bei Pause; der Browser erlaubt Ton erst nach einem Klick
    this.spielt = ja; if (!this.c) { if (!ja) return; try { this.bauen(); } catch { this.c = null; return; } } if (ja) this.c.resume?.(); this.regeln();
  }
  bauen() {
    const c = this.c = new (globalThis.AudioContext ?? globalThis.webkitAudioContext)(), sr = c.sampleRate; this.aus = c.createGain(); this.aus.gain.value = 0; const druck = c.createDynamicsCompressor(); druck.threshold.value = -16; this.aus.connect(druck).connect(c.destination);
    // Rauschen (6 s, Enden überblendet) als Grundstoff für Wasser, Wind und Schritte
    const n = sr * 6, r = this.rauschen = c.createBuffer(1, n, sr), d = r.getChannelData(0); let b = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b = b * 0.97 + w * 0.03; d[i] = w * 0.35 + b * 3.2; } for (let i = 0; i < 4000; i++) { const f = i / 4000; d[i] = d[i] * f + d[n - 4000 + i] * (1 - f); } r.laenge = (n - 4000) / sr;
    // Hall: abklingendes Rauschen, zwischen den Häusern kurz, auf dem großen Platz länger
    const hl = MARKUS ? 3.2 : 1.8, h = c.createBuffer(2, sr * hl, sr); for (let k = 0; k < 2; k++) { const q = h.getChannelData(k); let t = 0; for (let i = 0; i < q.length; i++) { t = t * 0.72 + (Math.random() * 2 - 1) * 0.28; q[i] = t * Math.pow(1 - i / q.length, 3.2); } }
    this.hall = c.createConvolver(); this.hall.buffer = h; const hg = c.createGain(); hg.gain.value = 0.9; this.hall.connect(hg).connect(this.aus);
    const lauf = (tief, hoch, laut) => { const q = c.createBufferSource(), a = c.createBiquadFilter(), z = c.createBiquadFilter(), g = c.createGain(); q.buffer = r; q.loop = true; q.loopEnd = r.laenge; a.type = 'lowpass'; a.frequency.value = tief; z.type = 'highpass'; z.frequency.value = hoch; g.gain.value = laut; q.connect(a).connect(z).connect(g); q.start(0, zuf(0, 4)); return g; };
    this.wasser = c.createGain(); this.wasser.gain.value = 0; this.wasser.connect(this.aus); lauf(420, 90, 0.16).connect(this.wasser);
    // Zwei Wellenschläge mit verschiedenem Takt, dadurch wiederholt sich nichts hörbar
    for (const [tief, hoch, takt, laut] of [[1500, 260, 0.21, 0.15], [2600, 700, 0.33, 0.07]]) { const g = lauf(tief, hoch, laut * 0.5), o = c.createOscillator(), m = c.createGain(); o.frequency.value = takt; m.gain.value = laut * 0.5; o.connect(m).connect(g.gain); o.start(); g.connect(this.wasser); }
    this.wind = lauf(260, 60, 0.05); this.wind.connect(this.aus);
    const t = c.currentTime; this.naechste = { plitsch: t + 1, moewe: t + zuf(3, 7), taube: t + zuf(2, 5), glocke: t + zuf(9, 16) };
  }
  huelle(ziel, t, an, laut, ab) { const g = this.c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(laut, t + an); g.gain.exponentialRampToValueAtTime(0.0001, t + an + ab); g.connect(ziel); return g; }
  ort(seite, nah = 1, hall = 0.5) { const c = this.c, p = c.createStereoPanner?.() ?? c.createGain(), a = c.createGain(), h = c.createGain(); if (p.pan) p.pan.value = Math.max(-1, Math.min(1, seite)); a.gain.value = nah; h.gain.value = hall; p.connect(a).connect(this.aus); p.connect(h).connect(this.hall); return p; }
  tropfen(t) { const c = this.c, o = c.createOscillator(), f = zuf(380, 900); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * zuf(1.3, 1.9), t + 0.07); const g = this.huelle(this.wasser, t, 0.008, zuf(0.02, 0.06), zuf(0.06, 0.13)); o.connect(g); o.start(t); o.stop(t + 0.25); }
  moewe(t) {   // mehrere Rufe, jeder steigt kurz an und fällt dann ab
    const c = this.c, ziel = this.ort(zuf(-0.9, 0.9), zuf(0.25, 0.7), 0.5), zahl = 2 + Math.floor(Math.random() * 5), f0 = zuf(900, 1250); let s = t;
    for (let i = 0; i < zahl; i++) { const l = zuf(0.2, 0.4) * (i ? 0.8 : 1.3), f = f0 * zuf(0.94, 1.05), g = this.huelle(ziel, s, 0.03, 0.055, l), k = c.createBiquadFilter(); k.type = 'bandpass'; k.frequency.value = 2300; k.Q.value = 1.1; k.connect(g);
      for (const [m, laut] of [[1, 0.5], [2.01, 1], [3.02, 0.6]]) { const o = c.createOscillator(), a = c.createGain(); o.type = 'sawtooth'; a.gain.value = laut * 0.5; o.frequency.setValueAtTime(f * m * 0.75, s); o.frequency.linearRampToValueAtTime(f * m * 1.25, s + l * 0.25); o.frequency.exponentialRampToValueAtTime(f * m * 0.72, s + l); o.connect(a).connect(k); o.start(s); o.stop(s + l + 0.1); } s += l + zuf(0.05, 0.16); }
  }
  taube(t) { const c = this.c, ziel = this.ort(zuf(-0.8, 0.8), 0.3, 0.1); let s = t; for (const [l, f] of [[0.28, 330], [0.5, 390], [0.22, 340], [0.45, 370]]) { const o = c.createOscillator(), m = c.createOscillator(), mg = c.createGain(), g = this.huelle(ziel, s, 0.06, 0.05, l); o.frequency.setValueAtTime(f * 0.93, s); o.frequency.linearRampToValueAtTime(f, s + l * 0.4); o.frequency.linearRampToValueAtTime(f * 0.88, s + l); m.frequency.value = 23; mg.gain.value = 9; m.connect(mg).connect(o.frequency); o.connect(g); for (const q of [o, m]) { q.start(s); q.stop(s + l + 0.15); } s += l + 0.09; } }
  glocke(t, f, laut, seite) {   // Teiltöne einer großen Glocke: der tiefe Summton klingt am längsten
    const c = this.c, ziel = this.ort(seite, 0.35, 0.9), k = c.createBiquadFilter(); k.type = 'lowpass'; k.frequency.value = 1700; k.connect(ziel);
    for (const [m, a, l] of [[0.5, 0.55, 7], [1, 0.7, 5], [1.19, 0.5, 3.6], [1.5, 0.25, 2.6], [2, 0.6, 2.4], [2.52, 0.22, 1.5], [3.01, 0.2, 1.1], [4.1, 0.12, 0.7]]) { const o = c.createOscillator(), g = this.huelle(k, t, 0.006, a * laut, l); o.frequency.value = f * m * zuf(0.999, 1.001); o.connect(g); o.start(t); o.stop(t + l + 0.2); }
  }
  fuss(rennt, halle) {   // Absatz und Sohle auf Stein
    const c = this.c, t = c.currentTime + 0.005, ziel = this.ort(this.schritt++ % 2 ? 0.12 : -0.12, 1, halle), laut = (rennt ? 0.46 : 0.28) * zuf(0.8, 1.15);
    for (const [vers, f, q, a, l] of [[0, zuf(1500, 2100), 1.2, 1, 0.035], [0.004, zuf(210, 270), 1, 1.6, 0.06], [rennt ? 0.05 : 0.085, zuf(2600, 3400), 0.8, 0.35, 0.06]]) { const s = c.createBufferSource(), k = c.createBiquadFilter(); s.buffer = this.rauschen; k.type = 'bandpass'; k.frequency.value = f; k.Q.value = q; s.connect(k).connect(this.huelle(ziel, t + vers, 0.003, laut * a, l)); s.start(t + vers, zuf(0, 5), 0.2); }
  }
  // jedes Bild: ufer = Meter bis zum Wasser, halle = 0..1 (unter Bögen hallt es mehr)
  schrittweise(laeufer, ufer, halle, rennt) {
    if (!this.c || !this.spielt || !this.an) { this.weg = laeufer.weg; return; }
    const t = this.c.currentTime, N = this.naechste; this.wasser.gain.setTargetAtTime(1.1 / (1 + Math.pow(Math.max(0, ufer) / 9, 1.5)) + 0.05, t, 0.4);
    if (laeufer.weg - this.weg > (rennt ? 1.15 : 0.75)) { this.weg = laeufer.weg; if (laeufer.amBoden) this.fuss(rennt, 0.12 + halle * 0.6); }
    if (t > N.plitsch) { this.tropfen(t); if (Math.random() < 0.4) this.tropfen(t + zuf(0.05, 0.2)); N.plitsch = t + zuf(0.25, 1.8); }
    if (t > N.moewe) { this.moewe(t); N.moewe = t + zuf(9, 26); }
    if (t > N.taube) { if (MARKUS || Math.random() < 0.3) this.taube(t); N.taube = t + zuf(5, 15); }
    if (t > N.glocke) { const zahl = 5 + Math.floor(Math.random() * 5), laut = MARKUS ? 0.16 : 0.07, seite = zuf(-0.5, 0.5), f = MARKUS ? 196 : 262; for (let i = 0; i < zahl; i++) { this.glocke(t + i * 2.1, f, laut, seite); if (i > 1 && i % 2) this.glocke(t + i * 2.1 + 1.05, f * 1.335, laut * 0.6, seite + 0.2); } N.glocke = t + zuf(75, 130); }
  }
}
