// Voorlezen met de stemmen van het toestel zelf. Zonder Nederlandse stem verdwijnt de knop.
let stem = null;
const luisteraars = new Set();
function zoek() {
  if (!('speechSynthesis' in window)) return;
  const nl = speechSynthesis.getVoices().filter((v) => /^nl/i.test(v.lang));
  stem = nl.find((v) => /BE/i.test(v.lang)) || nl[0] || null;
  for (const f of luisteraars) f(!!stem);
}
try { zoek(); if ('speechSynthesis' in window) speechSynthesis.addEventListener('voiceschanged', zoek); } catch { /* geen stemmen */ }

export const kanVoorlezen = () => !!stem;
export const bijStem = (f) => { luisteraars.add(f); };
export function leesVoor(tekst) {
  if (!stem) return false;
  speechSynthesis.cancel();
  // Per zin: sommige browsers kappen lange teksten af.
  for (const z of tekst.replace(/v\.Chr\./g, 'voor Christus').match(/[^.!?]+[.!?]*/g) || []) {
    const u = new SpeechSynthesisUtterance(z.trim());
    u.voice = stem; u.lang = stem.lang; u.rate = 0.95;
    speechSynthesis.speak(u);
  }
  return true;
}
export function zwijg() { try { speechSynthesis.cancel(); } catch { /* niets */ } }
