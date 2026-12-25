// Welcher Ort wird gezeigt? Es ist immer nur einer geladen, damit die Grafikkarte nicht überläuft.  index.html?ort=markus  bzw.  ORT=markus node ...
const wunsch = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('ort') : globalThis.process?.env.ORT;
export const ORT = wunsch === 'markus' ? 'markus' : 'rialto', MARKUS = ORT === 'markus';
export const LICHTORDNER = MARKUS ? 'licht-markus' : 'licht';
