import './ui/stijl.css';
import { maakAcademie } from './data/set.js';
import { Wereld } from './scene/wereld.js';
import { plaatsSprite } from './ui/iconen.js';

const R = maakAcademie();
plaatsSprite();
async function start() {
  await Promise.all(['700 40px Vollkorn', '700 20px "Atkinson Hyperlegible Next"', '400 20px "Atkinson Hyperlegible Next"'].map((f) => document.fonts.load(f, 'aŽ')));
  const w = new Wereld(document.getElementById('wereld'), { R, kwaliteit: 'hoog' });
  window.W = w; window.R = R;
  const m = () => w.maat(innerWidth, innerHeight, { l: innerWidth * 0.13, r: 8, t: 48, b: innerHeight * 0.17 });
  addEventListener('resize', m); m();
  w.begin();
  window.klaar = true;
}
start();
