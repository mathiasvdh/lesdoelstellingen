# Voorstel 3, Stof en papier: elke rij is een kleed in een kleur uit de kledij van de denkers. Op het kleed ligt per plaats een
# geschilderd voorwerp van papier: een open boek, een vel of een tekstballon.
from schilder import *
from plekken import K as K1
STOF = {4: [RGB(150,158,174), RGB(108,117,137), RGB(64,71,90)], 5: [RGB(190,176,164), RGB(148,132,121), RGB(92,79,73)], 6: [RGB(178,174,140), RGB(134,131,98), RGB(82,80,60)]}  # inktblauw, leigrijs, mosgroen
K = {**{k: v for k, v in K1.items() if k >= 7}, **STOF, 1: STOF[4], 2: STOF[5], 3: STOF[6],
 11: [RGB(150,82,74), RGB(112,54,52), RGB(70,34,36)], 34: [RGB(232,220,198), RGB(200,184,158), RGB(142,124,106)], 35: [RGB(222,208,184), RGB(188,170,144), RGB(132,114,98)], 40: [RGB(238,226,204), RGB(208,190,162), RGB(150,132,110)],
 41: [RGB(112,126,152), RGB(76,90,118), RGB(46,56,80)], 42: [RGB(150,96,80), RGB(114,66,58), RGB(74,42,40)], 47: [RGB(150,96,80), RGB(114,66,58), RGB(74,42,40)], 45: [RGB(110,116,128), RGB(80,86,98), RGB(54,58,70)], 46: [RGB(226,214,192), RGB(196,180,154), RGB(142,126,106)]}
LICHT = {4: RGB(214,220,226), 5: RGB(238,228,212), 6: RGB(232,230,196)}
def rand_(x, z, r):
    "geweven rand vooraan op het kleed, per rij een eigen motief: ruggen van boeken, schuin schrift, golven"
    s = (z - .80) / .13; bin_ = np.abs(s) < 1
    if r == 0: q, k = tegel(x, .115); h = .35 + .60 * h1(k, 3); m = streep(q - .0575, .034, .012) * (s < 1) * (s > 1 - 2 * h) * bin_
    elif r == 1: a = (x + z * .55) / .17; w = a - np.floor(a); m = streep((w - .5) * .17, .017, .012) * bin_ * (h1(np.floor(a), 5) > .16)
    else: a = (x / .30) % 1 - .5; ro = np.hypot(a * .30, (s + 1) * .13); m = np.maximum(streep(ro - .070, .011, .012), streep(ro - .128, .011, .012)) * bin_ * 1.
    return np.clip(m + streep(z - .965, .010, .010) + streep(z - .635, .010, .010), 0, 1)
def schilder(b, f):
    d = Doek(b, f)
    for n, i in enumerate(sorted(K)):
        m = d.m(i)
        if m.max() < .01: continue
        if i in STOF: # de plooien van het kleed: licht op de rug, donker in het dal, en een fijn weefsel
            muur = d.n[..., 1] < .72; T = np.where(muur, .30 + .62 * np.clip(.52 - .55 * d.n[..., 0] + .30 * (d.L - .4), 0, 1), .12 + .80 * d.T); x_, z_ = d.pos[..., 0], d.pos[..., 2]
            d.deelverf(m, K[i], z=n * 7, niv=(.86, .62, .38), st=(1.0, .55, .62), hoogsel=.22, br=(.06, .16), vlek=.15, T=d.zacht(T.astype(np.float32), 2.2)); w_ = (np.sin(x_ * 175) * .5 + np.sin((z_ - d.pos[..., 1]) * 205) * .5) * m; d.teken(np.clip(w_, 0, 1) * .10, K[i][2]); d.teken(np.clip(-w_, 0, 1) * .10, LICHT[i])
        else: d.deelverf(m, K[i], z=n * 7, niv=(.72, .48, .26) if i == 46 else (.80, .56, .32), hoogsel=.30 if i in (40, 46) else .55, br=(.08, .22) if i == 46 else (.05, .16), vlek=.26)
    for r in (0, 1, 2):
        m = d.m(4 + r, r=.4) * (d.deel == 4 + r) * (d.n[..., 1] > .75); x, z = d.pos[..., 0], d.pos[..., 2] - (r - 1) * 2.15; d.teken(m * rand_(x, z, r) * .62, LICHT[4 + r])
        zo = d.m(4 + r, r=.4) * (d.deel == 50 + r); y = d.pos[..., 1] - (2 - r) * 1.15; st = (np.abs((x / .11) % 1 - .5) < .30); d.teken(zo * streep(y + .155, .008, .010) * st * .75, LICHT[4 + r])
    M = lambda i: d.m(i, r=.4); u, v = d.u, d.v
    r_ = np.hypot(u - 8.55, v + 2.75); d.was(M(46) * (streep(tegel(r_, .55)[0], .010, .016)), K[46][2], .34, 0, 2, .4, .3, .5, 309)
    q, k = tegel(v, .235); q2 = tegel(u + .13 * (k % 2), .26)[0]; d.was(M(40) * np.maximum(streep(q, .006, .012), streep(q2, .006, .012)), K[40][2], .22, 0, 2, .3, .2, .3, 314)
    d.lijnen(.80, zwak=tuple(range(9, 18)) + (21, 25, 26, 22, 32), zwakker=.55); d.golf(1.1); return d
PAP = {21: [RGB(253,249,239), RGB(232,222,204), RGB(186,170,150)], 22: [RGB(244,236,218), RGB(214,200,176), RGB(158,140,120)], 11: [RGB(126,140,164), RGB(84,98,124), RGB(48,58,82)]}
def los(b, f, naam):
    "een los voorwerp met een doorzichtige rand errond: kleur en dekking"
    d = Doek(b, f, 3); d.T = np.clip(d.T * 1.24, 0, 1.05); v_ = lambda i: d.m(i)
    for n, i in enumerate(PAP):
        if v_(i).max() > .01: d.deelverf(v_(i), PAP[i], z=40 + n * 9, niv=(.86, .62, .36), st=(.80, .55, .55), hoogsel=.30, br=(.05, .16), vlek=.30)
    x, y = d.pos[..., 0], d.pos[..., 1]; M = v_(21); r = np.random.default_rng(5)
    if naam == 'boek': # enkele regels tekst boven- en onderaan, het midden blijft vrij
        for s in (-1, 1):
            for yy in (.47, .37, -.36, -.46, -.56): d.teken(M * streep(y - yy, .008, .012) * ((s * x > .14) & (s * x < (.86 if h1(yy * 10, s) > .3 else .62))) * (h1(np.floor(x / .13), yy * 7) > .10) * .22)
    elif naam == 'blad':
        for yy in np.arange(-.54, .60, .135): d.teken(M * streep(y - yy, .005, .010) * (np.abs(x) < .93) * .17, RGB(90,104,130))
        d.teken(M * streep(x + .80, .005, .010) * .26, RGB(150,82,74))
    d.lijnen(.85, zwak=(21, 22), zwakker=.8); al = np.clip((G((d.id > 0).astype(np.float32), .9) - .5) * 1.8 + .5, 0, 1); return np.dstack([np.clip(d.img, 0, 1), al])
def bewaar(im, pad): cv2.imwrite(pad, (np.clip(im[..., [2, 1, 0, 3]] * 255 + .5, 0, 255)).astype(np.uint8))
