// Meet alles opnieuw en bewaart de uitslagen in sim/uitslagen. Draai daarna `npm run documenten`.
// Gebruik: node sim/alles.mjs [wingspan]
//   zonder woord   enkel De Academie. De kaarten van Wingspan veranderen niet, dus die uitslagen blijven staan.
//   wingspan       ook Wingspan. Dat is nodig als de spelmotor zelf verandert.
// Een partij hangt enkel af van haar nummer. Twee keer meten met dezelfde kaarten geeft dus twee keer hetzelfde,
// ook met een ander aantal werkers (WERKERS=2).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';

const pad = (x) => new URL(x, import.meta.url).pathname;
const UIT = (f) => pad(`./uitslagen/${f}`);
const ookWingspan = process.argv.includes('wingspan');
const WERKERS = Math.max(1, Number(process.env.WERKERS || os.availableParallelism()) - 1);

const draai = (script, args, env = {}) => new Promise((ja, nee) => {
  const k = spawn(process.execPath, [pad(script), ...args.map(String)], { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'inherit'] });
  let t = ''; k.stdout.on('data', (d) => { t += d; });
  k.on('exit', (c) => (c ? nee(new Error(`${script} ${args.join(' ')} stopte met code ${c}`)) : ja(t)));
});
const meld = (t) => console.log(`${new Date().toISOString().slice(11, 19)} ${t}`);

// Dezelfde computerspeler in beide spellen: [wingspan, academie] in een bestand.
async function vergelijk(bestand, spelers, partijen, bot) {
  const tijdelijk = UIT(`${bestand}.deel`);
  const sets = ookWingspan ? ['wingspan', 'academie'] : ['academie'];
  await draai('./vergelijk.mjs', [spelers, partijen, bot, ...sets], { JSON_UIT: tijdelijk, WERKERS });
  const nieuw = JSON.parse(fs.readFileSync(tijdelijk, 'utf8')); fs.unlinkSync(tijdelijk);
  const w = ookWingspan ? nieuw[0] : JSON.parse(fs.readFileSync(UIT(bestand), 'utf8'))[0];
  if (w.partijen !== partijen) throw new Error(`${bestand}: Wingspan is met ${w.partijen} partijen gemeten. Meet het mee: node sim/alles.mjs wingspan`);
  fs.writeFileSync(UIT(bestand), JSON.stringify([w, nieuw.at(-1)], null, 1));
  meld(`${bestand} klaar: ${nieuw.at(-1).score.gemiddeld} punten gemiddeld`);
}

// Deze twee scripts voegen regels toe aan een bestand. Het nieuwe bestand komt pas op zijn plaats als alles gelukt is.
async function regels(bestand, script, metingen) {
  const tijdelijk = UIT(`${bestand}.deel`);
  fs.rmSync(tijdelijk, { force: true });
  for (const m of metingen) await draai(script, m, { JSON_UIT: tijdelijk, WERKERS: 1 });
  fs.renameSync(tijdelijk, UIT(bestand));
  meld(`${bestand} klaar`);
}

const NIVEAUS = ['student', 'docent', 'professor'];
await Promise.all([
  (async () => {
    await vergelijk('denker-2.json', 2, 5000, 'denker');
    await vergelijk('denker-4.json', 4, 3000, 'denker');
    await vergelijk('denker-3.json', 3, 3000, 'denker');
    await vergelijk('denker-5.json', 5, 2000, 'denker');
    await vergelijk('zoeker-2.json', 2, 1200, 'zoeker');
  })(),
  (async () => {
    await draai('./automaat.mjs', [500, NIVEAUS.join(','), 2, UIT('automaat.json')]); meld('automaat.json klaar');
    await regels('voorraad.jsonl', './voorraad.mjs', [[4, 60, 'docent'], [5, 200, 'docent'], [5, 60, 'professor']]);
    await regels('niveaus.jsonl', './niveaus.mjs', [
      ['zelf', 2, 300, ...NIVEAUS], ['duel', 2, 200, 'docent', 'student'], ['duel', 2, 200, 'professor', 'docent'], ['duel', 2, 100, 'professor', 'student'],
      ['zelf', 3, 160, ...NIVEAUS], ['zelf', 4, 120, ...NIVEAUS],
    ]);
  })(),
]);
meld('Alles gemeten. Draai nu npm run documenten.');
