// Onder de kracht op de grote kaart staat een zin over de denker (het veld aanloop in citaten.json).
import test from 'node:test';
import assert from 'node:assert/strict';
import { maakAcademie } from '../src/data/set.js';

const R = maakAcademie();

// De zin over de denker is een gewone, korte zin: geen slagzin, geen bevel of vraag aan de speler. Of hij juist is en of het een
// slagzin is, kan enkel een lezer beoordelen. Deze test vangt de vorm: een zin die de lezer aanspreekt, zegt van wie de gedachte
// komt; een vraag staat enkel na een dubbelepunt (de vraag van de denker); en de zin begint niet met een bevel.
const BEVEL = /^(Maak|Geef|Kijk|Laat|Ga|Vertrouw|Verdeel|Probeer|Kies|Neem|Hou|Lees|Denk|Redeneer|Twijfel|Zoek|Vraag|Leer|Wees|Doe)\b/;
test('de zin onder de kracht is een korte, gewone zin', () => {
  for (const k of R.kaarten) {
    const z = k.aanloop;
    assert.ok(z.split(/\s+/).length <= 16, `${k.naam}: ${z}`);
    assert.match(z, /^[A-ZŽÀ-Ý].*[.?]$/, `${k.naam}: ${z}`);
    assert.doesNotMatch(z, /[!;\u2013\u2014]|\bDus:/, `${k.naam}: ${z}`);
    assert.doesNotMatch(z, /\b(jouw bord|ronde na ronde|win jij|kies jij)\b/i, `${k.naam}: een zin over het spel, niet over de denker`);
    if (/\b(je|jij|jou|jouw)\b/i.test(z)) assert.match(z, /\b(Volgens|volgens|Voor) [A-ZŽÀ-Ý]|\bVolgens de\b/, `${k.naam}: de zin spreekt de lezer aan zonder te zeggen van wie de gedachte komt: ${z}`);
    if (z.includes('?')) assert.match(z, /:[^?]*\?/, `${k.naam}: een vraag staat enkel na een dubbelepunt: ${z}`);
    assert.doesNotMatch(z, BEVEL, `${k.naam}: de zin begint met een bevel: ${z}`);
  }
  const zin = (id) => R.kaarten.find((k) => k.id === id).aanloop;
  assert.equal(zin(7), 'Veel latere denkers bouwden voort op het werk van Plato.');
  assert.equal(zin(35), 'Pascal legde mee de basis voor de kansrekening.');
  assert.equal(zin(63), 'Volgens Arendt ontstaat politiek waar mensen samen spreken en handelen.');
});
