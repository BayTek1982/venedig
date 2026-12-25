// Steuerung mit den Fingern: linke Bildhälfte = gehen, rechte = umsehen, dazu Knöpfe. main.js liest vor/seite/rennen/ducken/springen in jedem Bild.
export const HANDY = matchMedia('(pointer: coarse)').matches;
const RAND = 56, TOT = 0.14;   // Weg des Steuerknüppels in Bildpunkten, tote Mitte
export class Finger {
  constructor({ drehen, pause, ton, grafik }) {
    Object.assign(this, { vor: 0, seite: 0, rennen: 0, ducken: 0, springen: 0, geht: null, sieht: null });
    const f = this.feld = document.createElement('div'); f.id = 'finger'; f.className = 'aus';
    f.innerHTML = '<div class="ring"><i></i></div>' + [['pause', 'Pause'], ['ton', 'Ton aus'], ['grafik', 'Schnelle Grafik'], ['rennen', 'Rennen'], ['springen', 'Springen'], ['ducken', 'Ducken']].map(([k, t]) => `<button type="button" data-k="${k}">${t}</button>`).join('');
    document.body.append(f); this.ring = f.querySelector('.ring'); this.knopf = f.querySelector('i'); this.knoepfe = Object.fromEntries([...f.querySelectorAll('button')].map(b => [b.dataset.k, b]));
    const zeig = (k, an) => this.knoepfe[k].classList.toggle('an', !!an); this.zeig = zeig;
    const tun = { pause, ton: () => { this.knoepfe.ton.textContent = ton() ? 'Ton aus' : 'Ton an'; }, grafik: () => { this.knoepfe.grafik.textContent = grafik() ? 'Schöne Grafik' : 'Schnelle Grafik'; }, rennen: () => { this.rennen ^= 1; this.ducken = 0; }, ducken: () => { this.ducken ^= 1; this.rennen = 0; }, springen: () => { this.springen = 1; } };
    f.addEventListener('contextmenu', e => e.preventDefault());
    f.addEventListener('pointerdown', e => {
      e.preventDefault(); const k = e.target.dataset?.k;
      if (k) { if (k === 'springen') this.sprung = e.pointerId; tun[k](); zeig('rennen', this.rennen); zeig('ducken', this.ducken); zeig('springen', this.springen); return; }
      if (e.clientX < innerWidth * 0.45 && this.geht === null) { this.geht = e.pointerId; this.x0 = e.clientX; this.y0 = e.clientY; this.ring.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;bottom:auto;opacity:1`; }
      else if (this.sieht === null) { this.sieht = e.pointerId; this.x = e.clientX; this.y = e.clientY; }
      try { f.setPointerCapture(e.pointerId); } catch { /* Finger schon wieder weg */ }
    });
    f.addEventListener('pointermove', e => {
      if (e.pointerId === this.geht) {
        let dx = (e.clientX - this.x0) / RAND, dy = (e.clientY - this.y0) / RAND; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
        this.knopf.style.transform = `translate(${dx * RAND}px,${dy * RAND}px)`; const g = l < TOT ? 0 : 1; this.seite = dx * g; this.vor = -dy * g;
      } else if (e.pointerId === this.sieht) { drehen((e.clientX - this.x) * 0.0052, (e.clientY - this.y) * 0.0052); this.x = e.clientX; this.y = e.clientY; }
    });
    const los = e => { if (e.pointerId === this.geht) this.stehen(); if (e.pointerId === this.sieht) this.sieht = null; if (e.pointerId === this.sprung) { this.sprung = null; this.springen = 0; zeig('springen', 0); } };
    addEventListener('pointerup', los); addEventListener('pointercancel', los);
  }
  stehen() { this.geht = null; this.vor = this.seite = 0; this.knopf.style.transform = ''; this.ring.style.cssText = ''; }
  zeigen(an) { this.feld.classList.toggle('aus', !an); this.stehen(); this.sieht = this.sprung = null; this.springen = 0; this.zeig('springen', 0); }
}
