# Bord 1, Drie plekken: leeszaal, schrijfatelier en zuilengang als een doorlopende waterverf over het hele bord.
from schilder import *
K = {  # per soort: licht, midden, donker
 1: [RGB(206,168,130), RGB(168,126,94), RGB(108,78,62)], 2: [RGB(240,222,194), RGB(216,192,160), RGB(154,122,96)], 3: [RGB(190,196,187), RGB(154,162,155), RGB(102,110,106)], # notenhout, lichte eik, koele steen
 4: [RGB(216,208,190), RGB(182,172,154), RGB(128,116,106)], 5: [RGB(250,246,236), RGB(236,227,210), RGB(184,168,150)], 6: [RGB(222,224,216), RGB(190,193,186), RGB(132,136,132)],
 7: [RGB(190,146,106), RGB(144,102,74), RGB(90,62,50)], 8: [RGB(164,128,98), RGB(118,88,66), RGB(74,54,44)], 9: [RGB(150,122,100), RGB(110,86,70), RGB(74,58,50)],
 10: [RGB(120,136,162), RGB(84,100,128), RGB(52,62,86)], 11: [RGB(176,96,84), RGB(136,66,60), RGB(88,42,42)], 12: [RGB(214,176,108), RGB(176,134,76), RGB(118,86,54)], 13: [RGB(142,160,128), RGB(104,122,94), RGB(68,82,64)],
 14: [RGB(186,180,172), RGB(142,136,130), RGB(94,90,88)], 15: [RGB(198,134,100), RGB(156,98,72), RGB(104,64,50)], 16: [RGB(240,228,200), RGB(208,190,156), RGB(150,132,106)], 17: [RGB(116,142,146), RGB(80,106,112), RGB(50,70,78)],
 19: [RGB(186,196,150), RGB(150,166,118), RGB(104,122,86)],
 20: [RGB(212,228,232), RGB(184,206,214), RGB(140,166,178)], 21: [RGB(253,249,239), RGB(228,218,200), RGB(172,158,140)], 22: [RGB(240,240,233), RGB(206,207,200), RGB(146,148,144)],
 23: [RGB(132,152,116), RGB(94,116,86), RGB(58,76,60)], 24: [RGB(170,184,140), RGB(130,148,104), RGB(84,102,74)], 25: [RGB(92,96,116), RGB(62,64,84), RGB(38,40,56)], 26: [RGB(224,190,118), RGB(184,144,78), RGB(118,88,50)],
 27: [RGB(150,160,168), RGB(112,124,136), RGB(74,84,98)], 29: [RGB(206,142,110), RGB(164,104,78), RGB(108,66,52)], 30: [RGB(156,186,198), RGB(114,150,168), RGB(70,102,122)], 31: [RGB(208,192,142), RGB(168,150,100), RGB(112,96,64)], 32: [RGB(252,248,238), RGB(230,220,202), RGB(172,160,142)], 33: [RGB(254,251,243), RGB(238,230,214), RGB(190,176,156)],
 34: [RGB(236,226,206), RGB(206,192,168), RGB(148,132,114)], 35: [RGB(236,228,210), RGB(208,196,174), RGB(150,136,118)], 36: [RGB(190,112,96), RGB(150,80,70), RGB(100,52,50)], 37: [RGB(252,250,244), RGB(222,216,206), RGB(160,152,144)], 38: [RGB(180,80,70), RGB(136,52,48), RGB(90,34,36)],
 40: [RGB(244,234,212), RGB(218,202,174), RGB(160,142,118)], 41: [RGB(132,160,176), RGB(94,124,144), RGB(58,80,100)], 42: [RGB(204,128,98), RGB(164,92,70), RGB(108,58,48)], 43: [RGB(96,96,106), RGB(66,66,78), RGB(42,42,54)],
 44: [RGB(188,148,110), RGB(146,106,78), RGB(94,66,52)], 45: [RGB(104,114,126), RGB(76,86,100), RGB(52,60,74)], 46: [RGB(236,224,198), RGB(210,194,164), RGB(156,138,114)], 47: [RGB(204,128,98), RGB(164,92,70), RGB(108,58,48)], 48: [RGB(238,230,212), RGB(210,198,176), RGB(152,138,120)],
 50: [RGB(104,154,164), RGB(58,112,124), RGB(32,76,88)], 51: [RGB(206,132,106), RGB(168,90,68), RGB(114,58,46)], 52: [RGB(160,178,112), RGB(118,138,72), RGB(76,92,44)], # de kleur van de rij, zoals op de kaarten
}
KALM = {1: .10, 2: .10, 3: .06, 4: .10, 5: .06, 7: .16, 8: .16, 9: .18, 20: .0, 27: .12, 36: .10, **{i: .20 for i in range(10, 18)}, 23: .12, 24: .10, 41: .04, 45: 0}

def schilder(b, f):
    d = Doek(b, f); u, v = d.u, d.v; rustig = lambda i: [mix(c, PAPIER, KALM.get(i, 0)) for c in K[i]]
    for n, i in enumerate(sorted(K)):
        m = d.m(i)
        if m.max() < .01 or i == 20: continue
        vloer = i in (1, 2, 3, 46); d.deelverf(m, rustig(i), z=n * 7, niv=(.72, .48, .26) if vloer else (.80, .56, .32), hoogsel=.30 if vloer or i in (4, 5, 6, 40) else .55, br=(.08, .22) if vloer else (.05, .16), vlek=.34 if vloer else .24)
    # ---- patronen
    M = lambda i: d.m(i, r=.4)
    a = .40; s_ = (np.abs((u / a) % 2 - 1)) * a + v; q, k = tegel(s_, .125); kol = np.floor(u / a); d.was(M(1) * (h1(k, kol) > .62) * .8, K[1][1], .34, .1, 2, .2, .2, .3, 301); d.was(M(1) * np.maximum(streep(q, .006, .012), streep(tegel(u, a)[0], .006, .012)), K[1][2], .60, 0, 2, .3, .3, .3, 302) # visgraat
    q, k = tegel(v, .235); L_ = 2.1 + .5 * h1(k, 1); uu = u + 3.3 * h1(k, 2); q2, k2 = tegel(uu, L_); d.was(M(2) * (h1(k, k2, 3) > .60), K[2][1], .30, .1, 2, .2, .2, .3, 303); d.was(M(2) * np.maximum(streep(q, .007, .014), streep(q2, .006, .012)), K[2][2], .50, 0, 2, .3, .3, .3, 304) # planken
    k = np.floor(v / .36); L_ = .62 + .22 * h1(k, 5); q = tegel(v + .02 * np.sin(u * 3 + k), .36)[0]; q2, k2 = tegel(u + 2.7 * h1(k, 6), L_); r_ = h1(k, k2, 7); d.was(M(3) * (r_ > .55), K[3][1], .40, .2, 3, .3, .2, .4, 305); d.was(M(3) * (r_ < .14), RGB(176,190,164), .34, .2, 3, .3, .2, .4, 306); d.was(M(3) * np.maximum(streep(q, .010, .016), streep(q2, .009, .016)), RGB(116,124,108), .55, 0, 2, .4, .3, .5, 307) # flagstenen
    r_ = np.hypot(u - 8.55, v + 2.75); ring = tegel(r_, .40)[0]; kr = np.floor(r_ / .40); th = np.arctan2(u - 8.55, v + 2.75) * kr; q2, k2 = tegel(th, .62); d.was(M(46) * (h1(kr, k2, 9) > .60), K[46][1], .32, .2, 3, .3, .2, .4, 308); d.was(M(46) * np.maximum(streep(ring, .009, .016), streep(q2 / np.maximum(kr, 1) * r_, .009, .016)), K[46][2], .42, 0, 2, .4, .3, .5, 309) # plein in kringen
    z_ = np.abs(v); d.was(M(27) * (streep(z_ - .275, .014, .012) + streep(z_ - .315, .005, .010) + streep(np.abs(u) - 5.62, .014, .012) * (z_ < .28)).clip(0, 1), RGB(244,236,214), .0); d.teken((M(27) * (streep(z_ - .275, .013, .012) + .8 * streep(z_ - .235, .005, .010)).clip(0, 1)) * .55, RGB(238,226,196))
    q = np.abs(((u / .24) % 1) - .5) * .24 + z_ * .62; d.teken(M(27) * streep(q - .085, .006, .012) * (z_ < .22) * .42, RGB(238,226,196)) # ruitjes in de loper
    # lucht achter de vensters en de zuilen, met heuvels
    m = M(20); hoog = np.where(d.deel == 21, v / 1.05, .55 + .3 * v); d.was(m * (.55 + .5 * np.clip(hoog, 0, 1)) * np.where(d.deel == 21, .80, .34), RGB(170,204,218), .85, 0, 3, .34, .1, 0, 310); hv = lambda a, b_, c: a + b_ * np.sin(u * 1.1 + c) + .5 * b_ * np.sin(u * 2.7 + c * 2)
    zu = m * (d.deel == 21); d.was(zu * streep(v - hv(.46, .05, 1) + .5, .5, .02), RGB(178,194,180), .75, .3, 3, .2, .1, .6, 311); d.was(zu * streep(v - hv(.30, .045, 4) + .5, .5, .02), RGB(160,178,128), .80, .3, 3, .2, .1, .6, 312)
    # regels op de kleine vellen, een meander in de plint, voegen in de torenmuur
    kl = M(21) * ((d.deel >= 210) & (d.deel < 250) & ((d.deel - 210) % 4 != 0)) ; d.teken(kl * streep(tegel(v, .115)[0], .012, .02) * (np.abs(u) < .74) * (v > .12) * (v < .88) * (h1(np.floor(v / .115), d.deel) > .12) * .38)
    kl = M(21) * ((d.deel >= 300) & (d.deel < 306) | (d.deel == 270)); d.teken(kl * streep(tegel(v, .16)[0], .016, .03) * (np.abs(u) < .70) * (v > .1) * (v < .9) * .30)
    p = (u / .30) % 1; w = (v + .30) / .24; g = lambda x0, x1, y0, y1: ((p >= x0) & (p <= x1) & (w >= y0) & (w <= y1)); me = g(0, 1, .02, .14) | g(.0, .12, .02, .98) | g(.0, .78, .86, .98) | g(.66, .78, .34, .98) | g(.32, .78, .34, .46) | g(.32, .44, .34, .68); d.was(M(35) * me, RGB(176,158,132), .55, .2, 2, .2, .2, .3, 313)
    q, k = tegel(v, .235); q2 = tegel(u + .13 * (k % 2), .26)[0]; d.was(M(40) * np.maximum(streep(q, .006, .012), streep(q2, .006, .012)), K[40][2], .22, 0, 2, .3, .2, .3, 314)
    d.lijnen(.80, zwak=tuple(range(9, 18)) + (21, 25, 26, 37, 22, 32), zwakker=.55, weg=(20,)); d.golf(1.1); return d
def naambord(b, f, kleuren=K, zaad=6):
    "het bord met de naam van een rij, los van de rest: kleur en dekking"
    d = Doek(b, f, zaad); d.T = np.clip(d.T * 1.12, 0, 1.05)
    for n, i in enumerate((50, 51, 52, 33)):
        if d.m(i).max() > .01: d.deelverf(d.m(i), kleuren[i], z=60 + n * 9, hoogsel=.55, vlek=.22)
    d.lijnen(.85); return dekking(d)
if __name__ == '__main__':
    import sys; d = schilder(lees(sys.argv[1]), float(sys.argv[3])); d.uit(sys.argv[2])
