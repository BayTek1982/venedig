// Übersetzt alle Grafikprogramme, bevor es losgeht. Ohne das hängt das erste Bild viele Sekunden, weil die Karte alle nacheinander übersetzt.
// Trockenbild: ein Bild wird normal aufgebaut, aber jedes neue Programm nur im Hintergrund bestellt; Three.js lässt Dinge ohne fertiges Programm so lange aus.
//
// Scheitert ein Programm auch nur ein einziges Mal (zum Beispiel weil die Grafikkarte gerade voll ist), lässt Three.js alle Teile damit für immer weg: dann fehlen ganze Hauswände.
// Darum bestellt sicherBestellen() höchstens acht Programme zugleich und versucht jedes gescheiterte bis zu fünfmal.
export function sicherBestellen(geraet, zugleich = 8, versuche = 5) {
  const echt = geraet.createRenderPipelineAsync.bind(geraet), warte = ms => new Promise(r => setTimeout(r, ms)), schlange = []; let laufend = 0;
  const weiter = () => { while (laufend < zugleich && schlange.length) { laufend++; schlange.shift()().finally(() => { laufend--; weiter(); }); } };
  geraet.createRenderPipelineAsync = d => {
    const kopie = { ...d, multisample: { ...d.multisample } };   // Three.js benutzt die Bestellung gleich für das nächste Programm wieder
    for (const k of Object.keys(kopie)) if (kopie[k] === undefined || kopie[k] === null) delete kopie[k]; if (!kopie.layout) kopie.layout = 'auto';
    return new Promise((gut, schlecht) => { schlange.push(async () => {
      for (let i = 1; ; i++) { try { return gut(await echt(kopie)); } catch (e) { console.warn(`Grafikprogramm ${d.label || kopie.label}: Versuch ${i} gescheitert (${e?.message || e})`); if (i >= versuche) return schlecht(e); await warte(150 * i * i); } }
    }); weiter(); });
  };
}
// Alle Grafikprogramme, die trotz allem fehlen (Namen der Materialien). Leer = jedes Teil wird gezeichnet.
export const fehlende = renderer => [...renderer._pipelines.caches.values()].filter(p => { const d = renderer.backend.get(p); return d.error || !d.pipeline; }).map(p => p.fragmentProgram?.name || '?');

export async function vorbereiten(renderer, szene, zeichnen, melden = () => {}) {
  const pl = renderer._pipelines, echt = pl.getForRender, offen = [], versteckt = [];
  szene.traverse(n => { if (n.isMesh && n.frustumCulled) { versteckt.push(n); n.frustumCulled = false; } });   // auch, was gerade nicht im Blick ist: sonst hakt es später beim Umdrehen
  pl.getForRender = function (ding, liste = null) { return echt.call(this, ding, liste ?? offen); };
  try { zeichnen(); } finally { delete pl.getForRender; for (const n of versteckt) n.frustumCulled = true; }
  szene.traverse(n => { if (n.isLight && n.castShadow) n.shadow.needsUpdate = true; });   // der Schatten aus dem Trockenbild ist leer und muss neu gerechnet werden
  let fertig = 0; melden(0, offen.length);
  await Promise.all(offen.map(p => p.then(() => melden(++fertig, offen.length)))); return offen.length;
}
