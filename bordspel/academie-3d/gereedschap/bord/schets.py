# Bord 2, Schetsboek: het bord is een gevouwen blad papier met potloodlijnen en per rij een bleke tint. De kleur zit in de denkers, de
# ideeën en de boeken.
from schilder import *
POT = RGB(92,78,70); WAS = [RGB(226,220,208), RGB(190,182,170), RGB(140,130,120)]
def potlood(d, m, kracht=.5, kleur=POT): # lijn met wisselende druk
    druk = .55 + .75 * d.stuk(d.r2, 9); d.teken(np.clip(m * kracht * druk * (.72 + .56 * d.kor), 0, 1), kleur)
def arceer(d, T, van, tot, hoek=52, stap=4.6, kracht=.5):
    "schuine streepjes, dichter en donkerder in de schaduw"
    H, W = d.H, d.W; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); a = np.radians(hoek); st = stap * d.f * 1.7; s = xx * np.cos(a) + yy * np.sin(a) + 5 * d.f * (d.w1 - .5) * 1.6; k = np.floor(s / st); p = np.abs(s / st - k - .5) * 2
    lang = -xx * np.sin(a) + yy * np.cos(a) + 37 * h1(k, 2) * d.f; stuk = h1(k, np.floor(lang / (34 * d.f)), 7); don = np.clip((van - T) / (van - tot), 0, 1); return streep(p - 0, .20 + .42 * don, .30) * don ** .8 * (stuk > .10) * kracht
def schilder(b, f):
    d = Doek(b, f); T = d.T; x = d.pos[..., 0]; al = (d.id > 0).astype(np.float32)
    papier = d.m(1, 2, 3, 4, 5, 6, 34, 35, 32, 46, r=.6); d.was(papier, RGB(246,239,223), .85, .30, 4, .30, .16, .5, 1)
    for r, kl in enumerate((RGB(190,206,216), RGB(236,212,180), RGB(202,216,186))): d.was(d.m(4 + r, r=.6), kl, .62, .35, 4, .34, .18, .6, 40 + r) # een bleke tint per rij
    for n, (dr, kl, st) in enumerate(((.80, WAS[0], .75), (.58, WAS[1], .55), (.34, WAS[2], .55))): d.was(al * d.rand_(T, dr, 20 + n, .06, .20), kl, st, .22, 3, .34, .18, .8, 5 + n)
    for i, kl, st in ((41, RGB(196,188,178), .8), (45, RGB(146,138,130), .95), (43, RGB(118,108,100), .95), (9, RGB(150,140,132), .8), (42, RGB(206,192,180), .7), (47, RGB(214,202,188), .7), (44, RGB(200,188,172), .7), (7, RGB(206,192,174), .6), (8, RGB(180,166,150), .6)): d.was(d.m(i), kl, st, .4, 3, .3, .2, .7, 60 + i)
    boeken = d.m(*range(10, 18)); d.was(boeken * h1(d.deel, 3), RGB(178,170,160), .8, .3, 2, .2, .2, .4, 71)
    for r in (0, 1, 2):
        m = d.m(4 + r, r=.4); y = d.pos[..., 1] - (2 - r) * 1.15; z = d.pos[..., 2] - (r - 1) * 2.15; vl = m * (d.n[..., 1] > .72); mu = m * (d.n[..., 1] < .60) * (y > .01) * (z < 0)
        if r == 0: # staande lijnen: boeken op de muur, planken in de diepte
            q, k = tegel(x + .03 * h1(np.floor(x / .115), 1), .115); h = .50 + .46 * h1(k, 4); potlood(d, mu * np.maximum(streep(q, .005, .008) * (y < h), streep(y - h, .007, .010)), .62); potlood(d, mu * ((streep(y - h + .13, .005, .008) + streep(y - .16, .005, .008)).clip(0, 1)) * (h1(k, 9) > .45), .42); d.was(mu * (y < h) * (h1(k, 6) > .62), WAS[1], .55, .2, 2, .2, .2, .3, 81)
            q, k = tegel(x, .345); potlood(d, vl * streep(q, .006, .010), .42); q2, _ = tegel(z + 1.9 * h1(k, 2), 1.3); potlood(d, vl * streep(q2, .006, .010), .34)
        elif r == 1: # liggende lijnen: schrift op de muur, gelijnd papier op de vloer
            for i, y0 in enumerate((.92, .70, .48, .26)):
                w = x * 34 + 1.6 * np.sin(x * 2.3 + i) + 1.1 * np.sin(x * 5.1 + 2 * i); hoog = .026 + .040 * np.maximum(0, np.sin(x * 9.7 + 1.7 * i)) ** 6; lijn_ = y0 + hoog * np.sin(w); wo = (x + .3 * i) / .52; potlood(d, mu * streep(y - lijn_, .011, .012) * (np.abs(wo - np.floor(wo) - .5) < .40), .60)
            potlood(d, vl * streep(tegel(z + .05, .172)[0], .006, .010), .44); potlood(d, vl * (streep(x + 5.98, .007, .010) + streep(x + 5.92, .004, .008)).clip(0, 1), .55)
        else: # ronde lijnen: bogen op de muur, golven op de vloer die van de tekstballon vertrekken
            a = ((x + 1.21 + 2.42 * 6) / .605) % 1 - .5; ro = np.hypot(a * .605, np.maximum(y - .62, 0)); potlood(d, mu * np.where(y > .62, streep(ro - .245, .007, .010), streep(np.abs(a * .605) - .245, .007, .010)) * (y > .06), .58); potlood(d, mu * np.where(y > .62, streep(ro - .205, .004, .008), streep(np.abs(a * .605) - .205, .004, .008)) * (y > .06), .36); potlood(d, mu * streep(y - .06, .005, .008), .4)
            ro = np.hypot(x + 7.0, (z - .30) * 1.35); potlood(d, vl * streep(tegel(ro, .37)[0], .008, .012) * (ro > .9), .46); potlood(d, vl * streep(tegel(ro + .11, .37)[0], .004, .010) * (ro > .9), .24)
    r_ = np.hypot(d.u - 8.55, d.v + 2.75); potlood(d, d.m(46, r=.4) * streep(tegel(r_, .46)[0], .008, .014), .30)
    q, k = tegel(d.v, .235); q2 = tegel(d.u + .13 * (k % 2), .26)[0]; potlood(d, d.m(40, r=.4) * np.maximum(streep(q, .006, .012), streep(q2, .006, .012)), .30)
    d.teken(al * arceer(d, T, .60, .20, kracht=.46) * (1 - .6 * d.m(45, 43)), POT); d.lijnen(.95, 1.05, RGB(84,70,62), zwak=tuple(range(9, 18)), zwakker=.6, licht=.42, dicht=1.2); d.golf(1.3, 60); return d
def schets(b, f):
    "een voorwerp in potlood: enkel de dekking telt, de kleur is overal die van het potlood"
    d = Doek(b, f, 4); d.img[:] = 1.; T = np.clip(d.T * 1.10, 0, 1); al = (d.id > 0).astype(np.float32); d.img[:] = 1.
    don = np.isin(d.id, (25, 8, 16, 9)); T = np.where(don, T * .55, np.where(np.isin(d.id, (11, 13, 14, 23, 38, 36, 30)), T * .80, T)); a = np.clip(al * (.10 * (1 - T) + arceer(d, T, .92, .25, stap=3.4, kracht=.60)), 0, 1)
    d.T = T; d.lijnen(1.5, 1.15, np.zeros(3, np.float32), licht=.72, dicht=.35); return np.clip(np.maximum(a, 1 - d.img[..., 0]), 0, 1)
