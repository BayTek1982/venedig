// Übersetzt alle Grafikprogramme, bevor es losgeht. Ohne das hängt das erste Bild viele Sekunden, weil die Karte alle nacheinander übersetzt.
// Trockenbild: ein Bild wird normal aufgebaut, aber jedes neue Programm nur im Hintergrund bestellt; Three.js lässt Dinge ohne fertiges Programm so lange aus.
export async function vorbereiten(renderer, szene, zeichnen, melden = () => {}) {
  const pl = renderer._pipelines, echt = pl.getForRender, offen = [], versteckt = [];
  szene.traverse(n => { if (n.isMesh && n.frustumCulled) { versteckt.push(n); n.frustumCulled = false; } });   // auch, was gerade nicht im Blick ist: sonst hakt es später beim Umdrehen
  pl.getForRender = function (ding, liste = null) { return echt.call(this, ding, liste ?? offen); };
  try { zeichnen(); } finally { delete pl.getForRender; for (const n of versteckt) n.frustumCulled = true; }
  szene.traverse(n => { if (n.isLight && n.castShadow) n.shadow.needsUpdate = true; });   // der Schatten aus dem Trockenbild ist leer und muss neu gerechnet werden
  let fertig = 0; melden(0, offen.length);
  await Promise.all(offen.map(p => p.then(() => melden(++fertig, offen.length)))); return offen.length;
}
