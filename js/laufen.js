// Zu Fuß über Ufer und Brücke: reine Rechnung ohne Bild, damit das Prüfskript sie direkt testen kann.
import { M, bodenhoehe, hindernisse } from './masse.js';
const RIALTO = { start: M.start, bodenhoehe, hindernisse };

export class Laeufer {
  constructor(ort = RIALTO) {
    this.ort = ort; Object.assign(this, { x: ort.start.x, z: ort.start.z, y: 0, vy: 0, vx: 0, vz: 0, gier: ort.start.gier, nick: ort.start.nick, auge: M.auge, weg: 0, amBoden: true, beruehrt: '' });
    this.hindernisse = ort.hindernisse();
  }
  // e: { vor, seite (je -1..1), rennen, ducken, springen }
  schritt(dt, e) {
    while (dt > 1e-6) { const d = Math.min(dt, 1 / 60); this.teil(d, e); dt -= d; }
  }
  teil(dt, e) {
    const tempo = e.ducken ? 0.9 : e.rennen ? 4.2 : 1.7;
    const n = Math.hypot(e.vor, e.seite) || 1, k = Math.min(1, Math.hypot(e.vor, e.seite)) / n;
    const s = Math.sin(this.gier), c = Math.cos(this.gier);
    const zx = (-s * e.vor + c * e.seite) * k * tempo, zz = (-c * e.vor - s * e.seite) * k * tempo;
    const f = 1 - Math.exp(-dt * (this.amBoden ? 10 : 2));
    this.vx += (zx - this.vx) * f; this.vz += (zz - this.vz) * f;
    const ax = this.x, az = this.z;
    this.x += this.vx * dt; this.z += this.vz * dt;
    this.frei();
    this.weg += Math.hypot(this.x - ax, this.z - az);
    const boden = this.ort.bodenhoehe(this.x, this.z, this.y);
    if (this.y < boden - 1e-4 && this.vy <= 0) { this.y = Math.min(boden, this.y + 2.6 * dt); this.vy = 0; this.amBoden = true; }   // Kante hochsteigen
    else {
      if (this.amBoden && e.springen) { this.vy = 3.1; this.amBoden = false; }
      this.vy -= 9.81 * dt; this.y += this.vy * dt;
      if (this.vy <= 0 && this.y <= boden + 1e-4) { if (this.y > boden - 0.2) this.y = boden; this.vy = 0; this.amBoden = true; } else this.amBoden = false;
    }
    this.auge += ((e.ducken ? M.augeGeduckt : M.auge) - this.auge) * (1 - Math.exp(-dt * 9));
  }
  frei() {
    const r = M.radius; this.beruehrt = '';
    for (let runde = 0; runde < 4; runde++) {
      for (const h of this.hindernisse) {
        if (this.y > h.y1 || this.y + 1.7 < h.y0) continue;
        if (h.typ === 'kreis') {
          const dx = this.x - h.x, dz = this.z - h.z, d = Math.hypot(dx, dz) || 1e-6, s = h.r + r;
          if (d < s) { this.x = h.x + dx / d * s; this.z = h.z + dz / d * s; this.beruehrt = h.name; }
        } else if (h.typ === 'schraeg') {   // gedrehter Kasten: in seinen eigenen Achsen rechnen
          const px = this.x - h.x, pz = this.z - h.z, u = px * h.cx + pz * h.cz, v = -px * h.cz + pz * h.cx, nu = Math.max(-h.a, Math.min(u, h.a)), nv = Math.max(-h.b, Math.min(v, h.b)), du = u - nu, dv = v - nv, d = Math.hypot(du, dv); let U = u, W = v;
          if (d === 0) { const w = [u + h.a, h.a - u, v + h.b, h.b - v], i = w.indexOf(Math.min(...w)); if (i === 0) U = -h.a - r; else if (i === 1) U = h.a + r; else if (i === 2) W = -h.b - r; else W = h.b + r; } else if (d < r) { U = nu + du / d * r; W = nv + dv / d * r; } else continue;
          this.x = h.x + U * h.cx - W * h.cz; this.z = h.z + U * h.cz + W * h.cx; this.beruehrt = h.name;
        } else {
          const nx = Math.max(h.x0, Math.min(this.x, h.x1)), nz = Math.max(h.z0, Math.min(this.z, h.z1));
          const dx = this.x - nx, dz = this.z - nz, d = Math.hypot(dx, dz);
          if (d === 0) {
            const w = [this.x - h.x0, h.x1 - this.x, this.z - h.z0, h.z1 - this.z], i = w.indexOf(Math.min(...w));
            if (i === 0) this.x = h.x0 - r; else if (i === 1) this.x = h.x1 + r; else if (i === 2) this.z = h.z0 - r; else this.z = h.z1 + r;
            this.beruehrt = h.name;
          } else if (d < r) { this.x = nx + dx / d * r; this.z = nz + dz / d * r; this.beruehrt = h.name; }
        }
      }
    }
  }
}
