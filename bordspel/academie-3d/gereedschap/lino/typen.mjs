// Vaste bouwstenen om een denker in enkele regels te beschrijven: gezichtstypes, wenkbrauwen en kapsels.
import { VELD, haar } from './haar.mjs';
import { HOED, pruik } from './hoed.mjs';

/** Gezichtstypes. In een beschrijving combineer je ze: kop: ['smal', 'oud', { gier: -20 }]. Wat later staat, wint. */
export const TYPE = {
  // vorm van het hoofd
  smal: { schedelB: .635, jukX: .39, wang: .195, wangX: .28, kaakX: .385, kaak: .110, kinB: .140, muil: .25, halsR: .345 },
  breed: { schedelB: .70, jukX: .445, wang: .26, wangX: .33, kaakX: .46, kaak: .14, kinB: .20, halsR: .41 },
  rond: { schedelB: .69, wang: .285, wangX: .325, wangY: -.40, kaakX: .42, kaak: .145, kinB: .17, kinH: .14, masseter: .6, halsR: .40 },
  hoekig: { kaakX: .455, kaakY: -.56, kaak: .125, kinB: .21, kinH: .125, masseter: 1.2, jukX: .43 },
  mager: { wang: .165, holte: .75, juk: .130, jukX: .42, kaak: .10, slaap: .9, kas: .14, halsR: .33, adams: .8 },
  vol: { wang: .31, wangX: .33, wangY: -.44, kaak: .17, kaakX: .44, kinB: .19, kinH: .16, halsR: .45, masseter: .7 },
  lang: { schedelB: .635, schedelH: .72, kaakX: .39, wangY: -.42, neusY: -.36, mondY: -.65, kinH: .14, halsR: .345 },
  kort: { schedelB: .69, kaakY: -.46, kinH: .11, neusY: -.31, mondY: -.60 },
  voorhoofd: { voorhoofd: .05, schedelH: .72, slaap: .4 },
  vrouw: { schedelB: .65, brauw: .048, brauwY: .180, brauwZ: -.01, glabella: .02, wang: .225, kaakX: .385, kaak: .112, kinB: .130, kinH: .112, kinZ: .62, brugB: .040, punt: .064, vleugelX: .080, vleugel: .050, lipBoven: .044, lipOnder: .056, mondB: .210, halsR: .310, adams: 0, masseter: .7, fisH: .063, schouderB: 1.28 },
  // leeftijd
  jong: { wang: .24, holte: 0, wal: 0, plooi: .2, slaap: .3 },
  oud: { holte: .5, wal: .9, plooi: 1, kas: .13, lipBoven: .028, lipOnder: .036, slaap: .8, oorX: .64 },
  // neus
  neusgroot: { neusZ: 1.02, punt: .092, vleugelX: .108, vleugel: .068, bult: .02 },
  neushaak: { bult: .045, neusZ: 1.01, neusY: -.365, punt: .078, wip: -.03 },
  neusbreed: { vleugelX: .128, vleugel: .079, punt: .094, brugB: .056, brugZ: -.025, neusZ: .95 },
  neusklein: { neusZ: .925, punt: .066, vleugelX: .084, vleugel: .052 },
  neusrecht: { bult: 0, neusZ: .985, brugZ: .02, brugB: .048 },
  neuswip: { wip: .06, neusZ: .945, neusY: -.305 },
  neusplat: { neusZ: .915, brugZ: -.045, punt: .110, vleugelX: .132, vleugel: .080, wip: .04 },
  // mond en kin
  lipvol: { lipBoven: .052, lipOnder: .066, lipZ: .02, mondB: .240 },
  lipdun: { lipBoven: .025, lipOnder: .031 },
  mondbreed: { mondB: .265 }, mondklein: { mondB: .185 },
  kinspits: { kinB: .11, kinH: .13, kinZ: .65 }, kinbreed: { kinB: .23, kinH: .14 }, kinterug: { kinZ: .575 }, kinvooruit: { kinZ: .69 }, kuiltje: { kuil: .7 },
  // ogen en wenkbrauwboog
  brauwzwaar: { brauw: .095, brauwY: .145, brauwZ: .025, kas: .14 },
  ooggroot: { fisH: .069, fisB: .150, oogR: .117 }, oogsmal: { fisH: .046, kas: .09 }, oogdiep: { kas: .16, oogZ: .475 },
  // Oost-Aziatisch gelaat: vlakkere neusbrug, ondiepe oogkas, bredere jukbeenderen
  oostazie: { brugZ: -.035, neusZ: .935, kas: .06, oogZ: .515, jukX: .445, juk: .118, brauw: .052, brauwZ: -.012, glabella: .02, fisH: .048, schuin: .16, vleugelX: .108, vleugel: .064, punt: .082 },
  // Afrikaans gelaat
  afrika: { vleugelX: .126, vleugel: .078, punt: .092, brugB: .055, brugZ: -.022, neusZ: .953, lipBoven: .052, lipOnder: .066, lipZ: .022, mondB: .245, jukX: .44, juk: .122 },
};

/** Vormen van de wenkbrauw: [x, y, dikte] van neus naar slaap, in hoofdmaat */
export const BRAUW = {
  gewoon: [[.075, .130, .030], [.17, .175, .054], [.29, .215, .052], [.41, .205, .034], [.51, .140, .005]],
  recht: [[.075, .140, .036], [.18, .165, .054], [.30, .180, .050], [.42, .165, .032], [.51, .120, .005]],
  boog: [[.090, .125, .020], [.18, .195, .036], [.29, .250, .034], [.41, .225, .022], [.50, .150, .004]],
  fijn: [[.095, .150, .012], [.18, .205, .022], [.29, .245, .020], [.41, .220, .013], [.50, .150, .003]],
  zwaar: [[.055, .095, .050], [.16, .140, .082], [.29, .180, .078], [.42, .165, .054], [.54, .095, .008]],
  frons: [[.060, .070, .050], [.16, .125, .070], [.29, .190, .062], [.41, .205, .040], [.52, .160, .006]],
  zorg: [[.080, .200, .036], [.17, .225, .050], [.29, .225, .046], [.41, .180, .030], [.50, .110, .005]],
  borstel: [[.050, .120, .056], [.16, .170, .090], [.29, .205, .092], [.42, .190, .070], [.56, .130, .020]],
};

const KROES = { krul: { sterkte: 3, freq: 14 }, ribbel: null, bobbel: [.07, .008], tint: 'zwart', lang: [3, 8] };
const knotje = (P, o, tint) => { const k = { boven: [0, 1.06, -.20], achter: [0, .92, -.62], hoog: [0, 1.14, -.10], laag: [.0, .10, -.98] }[o] || o; return HOED.knot(P, { plek: k, ring: null, r: .24, hoog: .19, tint }); };
/** Kapsels: haar: 'kort' of haar: ['kort', { ...afwijkingen }]. knot: 'boven' | 'achter' | 'hoog' | [x,y,z] */
export const KAPSEL = {
  kaal: null,
  kort: { lijn: 'normaal', dik: .055, hoog: .07, veld: VELD.scheiding(-.25, .35), ribbel: { as: 'z', n: 17, amp: .010 }, lang: [14, 46] },
  scheiding: ({ kant = -1 } = {}) => ({ lijn: 'normaal', dik: .075, hoog: .10, veld: VELD.scheiding(kant * .30, .30), ribbel: { as: 'z', n: 14, amp: .012 }, lang: [20, 66] }),
  middenscheiding: { lijn: 'normaal', dik: .09, hoog: .07, veld: VELD.scheiding(0, .15), ribbel: { as: 'z', n: 14, amp: .012 }, lang: [20, 66] },
  achterover: { lijn: 'normaal', dik: .07, hoog: .10, veld: VELD.achterover(.5), ribbel: { as: 'z', n: 13, amp: .014 }, lang: [24, 80] },
  terugwijkend: { lijn: 'inham', dik: .065, hoog: .07, veld: VELD.achterover(.5), ribbel: { as: 'z', n: 14, amp: .012 }, lang: [20, 66] },
  hoogvoorhoofd: { lijn: 'hoog', dik: .06, hoog: .05, veld: VELD.achterover(.6), ribbel: { as: 'z', n: 14, amp: .010 }, lang: [16, 56] },
  kuif: ({ kant = -1 } = {}) => ({ lijn: 'normaal', dik: .075, hoog: .13, bollen: [[kant * -.10, .90, .42, .38, .20, .26, .16]], veld: VELD.achterover(.8), ribbel: { as: 'z', n: 12, amp: .016 }, lang: [24, 80] }),
  golvend: { lijn: 'normaal', dik: .10, hoog: .11, veld: VELD.achterover(.8), krul: { sterkte: .45, freq: 5 }, bobbel: [.22, .018], ribbel: { as: 'z', n: 11, amp: .014 }, lang: [18, 60] },
  krullen: { lijn: 'normaal', dik: .13, hoog: .13, veld: VELD.achterover(.8), krul: { sterkte: 1, freq: 7 }, bobbel: [.15, .026], ribbel: null, lang: [9, 32] },
  wild: { lijn: 'normaal', dik: .20, hoog: .17, veld: VELD.van(0, .1, -.1), krul: { sterkte: .65, freq: 6 }, bobbel: [.19, .040], ribbel: { as: 'z', n: 10, amp: .02 }, lang: [14, 50] },
  kroes: { lijn: 'laag', dik: .05, hoog: .08, ...KROES },
  afro: { lijn: 'laag', dik: .30, hoog: .30, ...KROES, bobbel: [.11, .020], lang: [4, 10] },
  stoppels: { lijn: 'normaal', dik: .018, hoog: .02, ...KROES, bobbel: null, tint: 'donker', lang: [3, 7] },
  tonsuur: { lijn: 'laag', boven: [[0, .74], [40, .77], [90, .82], [180, .88]], dik: .075, hoog: .0, veld: VELD.neer(.5), ribbel: { as: 'y', n: 22, amp: .010 }, lang: [8, 26] },
  krans: { boven: 'krans', dik: .09, hoog: .02, veld: VELD.neer(.4), krul: { sterkte: .5, freq: 6 }, ribbel: { as: 'y', n: 18, amp: .010 }, lang: [10, 40] },
  kranskrul: { boven: 'krans', dik: .13, hoog: .03, veld: VELD.neer(.5), krul: { sterkte: 1, freq: 8 }, bobbel: [.14, .026], ribbel: null, lang: [8, 28] },
  plukken: { boven: [[0, -1], [50, -1], [58, .10], [68, .36], [82, .50], [104, .56], [135, .60], [180, .64]], dik: .12, hoog: .02, bollen: [[.80, .34, -.05, .24, .26, .26], [-.80, .34, -.05, .24, .26, .26]], veld: VELD.van(0, .0, -.1), krul: { sterkte: .5, freq: 7 }, bobbel: [.15, .03], lang: [12, 40] },
  halflang: { lijn: 'normaal', dik: .09, hoog: .08, val: { tot: -.80, uit: .03, dik: .13, golf: .5 }, veld: VELD.scheiding(0, .2), ribbel: { as: 'y', n: 20, amp: .010 }, lang: [24, 90] },
  lang: { lijn: 'normaal', dik: .09, hoog: .08, val: { tot: -1.30, uit: .08, dik: .15, golf: .6 }, veld: VELD.scheiding(0, .2), ribbel: { as: 'y', n: 20, amp: .010 }, lang: [30, 110] },
  // vrouwenkapsels
  opgestoken: { lijn: 'vrouw', dik: .075, hoog: .10, veld: VELD.naar(0, .72, -1.0), ribbel: { as: 'z', n: 15, amp: .012 }, lang: [24, 80] },
  gescheiden: { lijn: 'vrouw', dik: .08, hoog: .05, veld: (x, y, z) => [(x < 0 ? -1 : 1) * (y > .3 ? 1 : .1), -.55 - 1.4 * Math.max(0, .35 - y), -.45 - .3 * z], ribbel: { as: 'z', n: 15, amp: .010 }, lang: [24, 80] },
  bob: { lijn: 'vrouw', dik: .12, hoog: .09, bollen: [[.60, -.18, -.04, .19, .42, .38], [-.60, -.18, -.04, .19, .42, .38]], veld: VELD.scheiding(-.2, .3), ribbel: { as: 'z', n: 14, amp: .014, golf: 1 }, lang: [24, 80] },
  golfbob: { lijn: 'vrouw', dik: .13, hoog: .09, bollen: [[.62, -.06, .02, .17, .32, .34], [-.62, -.06, .02, .17, .32, .34]], veld: VELD.scheiding(-.25, .2), krul: { sterkte: .6, freq: 6.5 }, bobbel: [.20, .022], ribbel: { as: 'z', n: 12, amp: .014, golf: 1.5 }, lang: [18, 60] },
  kortvrouw: { lijn: 'vrouw', dik: .085, hoog: .11, veld: VELD.scheiding(-.25, .3), krul: { sterkte: .3, freq: 5 }, ribbel: { as: 'z', n: 15, amp: .012 }, lang: [16, 50] },
  pony: { lijn: 'pony', dik: .11, hoog: .08, bollen: [[.60, -.18, -.04, .17, .40, .38], [-.60, -.18, -.04, .17, .40, .38]], veld: VELD.vooruit(), ribbel: { as: 'y', n: 20, amp: .010 }, lang: [20, 70] },
  langvrouw: { lijn: 'vrouw', dik: .10, hoog: .08, val: { tot: -1.35, uit: .05, dik: .16, golf: .6 }, veld: VELD.scheiding(0, .2), ribbel: { as: 'y', n: 20, amp: .010 }, lang: [30, 110] },
  pijpenkrullen: { lijn: 'vrouw', dik: .08, hoog: .06, bollen: [[.66, -.10, .16, .15, .34, .18], [-.66, -.10, .16, .15, .34, .18]], veld: VELD.scheiding(0, .2), krul: { sterkte: .5, freq: 8 }, ribbel: { as: 'z', n: 15, amp: .010 }, lang: [14, 50] },
};
/** Zet een korte beschrijving van het haar om in delen */
export function kapsel(P, q, kleur) {
  if (!q || q === 'kaal') return [];
  const [naam, eigen] = typeof q === 'string' ? [q, {}] : Array.isArray(q) ? [q[0], q[1] || {}] : [null, q];
  if (eigen.pruik || naam === 'pruik') return pruik(P, naam === 'pruik' ? eigen : eigen.pruik);
  const b = naam ? KAPSEL[naam] : {}; if (b === undefined) throw new Error(`Onbekend kapsel ${naam}`);
  const { knot, kant, ...rest } = eigen; const basis = typeof b === 'function' ? b({ kant }) : b || {};
  const o = { ...basis, ...(kleur && !(naam === 'kroes' || naam === 'afro') ? { tint: kleur } : kleur ? { tint: kleur } : {}), ...rest };
  const uit = o.lijn || o.boven ? [haar(P, o)] : [];
  if (knot) uit.push(...knotje(P, knot, o.tint || 'donker'));
  return uit;
}
