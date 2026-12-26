# Bord 2, Schetsboek: het bord is een gevouwen blad papier met potloodlijnen en per rij een bleke tint. In de hoek van elke lege plaats
# staat een schets met een vleugje verf. De volle kleur zit in de denkers, de ideeën en de boeken.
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
    for r, kl in enumerate((RGB(194,205,214), RGB(238,219,192), RGB(206,215,192))): d.was(d.m(4 + r, r=.6), kl, .62, .35, 4, .34, .18, .6, 40 + r) # een bleke tint per rij
    for n, (dr, kl, st) in enumerate(((.80, WAS[0], .75), (.58, WAS[1], .55), (.34, WAS[2], .55))): d.was(al * d.rand_(T, dr, 20 + n, .06, .20), kl, st, .22, 3, .34, .18, .8, 5 + n)
    for i, kl, st in ((41, RGB(196,188,178), .8), (45, RGB(146,138,130), .95), (43, RGB(118,108,100), .95), (9, RGB(150,140,132), .8), (42, RGB(206,192,180), .7), (47, RGB(214,202,188), .7), (44, RGB(200,188,172), .7), (7, RGB(206,192,174), .6), (8, RGB(180,166,150), .6)): d.was(d.m(i), kl, st, .4, 3, .3, .2, .7, 60 + i)
    boeken = d.m(*range(10, 18)); d.was(boeken * h1(d.deel, 3), RGB(178,170,160), .8, .3, 2, .2, .2, .4, 71)
    for r in (0, 1, 2):
        m = d.m(4 + r, r=.4); y = d.pos[..., 1] - (2 - r) * 1.15; z = d.pos[..., 2] - (r - 1) * 2.15; vl = m * (d.n[..., 1] > .72); mu = m * (d.n[..., 1] < .60) * (y > .01) * (z < 0)
        if r == 0: # staande lijnen: boeken op de muur, planken in de diepte
            q, k = tegel(x + .03 * h1(np.floor(x / .115), 1), .115); h = .50 + .46 * h1(k, 4); potlood(d, mu * np.maximum(streep(q, .005, .008) * (y < h), streep(y - h, .007, .010)), .62); potlood(d, mu * ((streep(y - h + .13, .005, .008) + streep(y - .16, .005, .008)).clip(0, 1)) * (h1(k, 9) > .45), .42); d.was(mu * (y < h) * (h1(k, 6) > .62), WAS[1], .55, .2, 2, .2, .2, .3, 81)
            q, k = tegel(x, .345); potlood(d, vl * streep(q, .009, .012), .54); q2, _ = tegel(z + 1.9 * h1(k, 2), 1.3); potlood(d, vl * streep(q2, .008, .012), .42)
        elif r == 1: # liggende lijnen: schrift op de muur, gelijnd papier op de vloer
            for i, y0 in enumerate((.92, .70, .48, .26)):
                w = x * 34 + 1.6 * np.sin(x * 2.3 + i) + 1.1 * np.sin(x * 5.1 + 2 * i); hoog = .026 + .040 * np.maximum(0, np.sin(x * 9.7 + 1.7 * i)) ** 6; lijn_ = y0 + hoog * np.sin(w); wo = (x + .3 * i) / .52; potlood(d, mu * streep(y - lijn_, .011, .012) * (np.abs(wo - np.floor(wo) - .5) < .40), .60)
            potlood(d, vl * streep(tegel(z + .05, .215)[0], .009, .012), .54); potlood(d, vl * (streep(x + 5.98, .007, .010) + streep(x + 5.92, .004, .008)).clip(0, 1), .55)
        else: # ronde lijnen: bogen op de muur, golven op de vloer die van de tekstballon vertrekken
            a = ((x + 1.21 + 2.42 * 6) / .605) % 1 - .5; ro = np.hypot(a * .605, np.maximum(y - .62, 0)); potlood(d, mu * np.where(y > .62, streep(ro - .245, .007, .010), streep(np.abs(a * .605) - .245, .007, .010)) * (y > .06), .58); potlood(d, mu * np.where(y > .62, streep(ro - .205, .004, .008), streep(np.abs(a * .605) - .205, .004, .008)) * (y > .06), .36); potlood(d, mu * streep(y - .06, .005, .008), .4)
            ro = np.hypot(x + 7.0, (z - .30) * 1.35); potlood(d, vl * streep(tegel(ro, .42)[0], .011, .013) * (ro > .9), .54); potlood(d, vl * streep(tegel(ro + .12, .42)[0], .005, .010) * (ro > .9), .26)
    r_ = np.hypot(d.u - 8.55, d.v + 2.75); potlood(d, d.m(46, r=.4) * streep(tegel(r_, .46)[0], .008, .014), .30)
    q, k = tegel(d.v, .235); q2 = tegel(d.u + .13 * (k % 2), .26)[0]; potlood(d, d.m(40, r=.4) * np.maximum(streep(q, .006, .012), streep(q2, .006, .012)), .30)
    d.teken(al * arceer(d, T, .60, .20, kracht=.46) * (1 - .6 * d.m(45, 43)), POT); d.lijnen(.95, 1.05, RGB(84,70,62), zwak=tuple(range(9, 18)), zwakker=.6, licht=.42, dicht=1.2); d.golf(1.3, 60); return d
VERF = [RGB(96,146,160), RGB(196,122,96), RGB(140,160,92)] # een vleugje verf in de kleur van de rij, zoals op het naambord
BLEEK = {21: .10, 22: .22, 20: .16, 37: .20, 32: .30, 16: .45}
def schets(b, f, r):
    "een voorwerp in potlood met een vleugje verf in de kleur van de rij: kleur en dekking. De omtrek is overal gesloten."
    d = Doek(b, f, 4 + r); al = d.m(*[i for i in np.unique(d.id) if i > 0], r=.5); T = np.clip(d.T * 1.12, 0, 1); g = d.id * 5000 + d.deel; H, W = d.H, d.W
    sterk = np.full((H, W), .62, np.float32)
    for i, x in BLEEK.items(): sterk[d.id == i] = x
    vlek = 1 + .5 * (d.w1 - .5) + .35 * (d.w2 - .5); d.img = PAPIER + (VERF[r] - PAPIER) * np.clip(G(sterk, .6) * vlek, 0, 1)[..., None]; d.img *= mix(1., .80, d.rand_(T, .62, 3, .10, .22))[..., None] * mix(1., .84, d.rand_(T, .36, 7, .06, .14))[..., None]
    d.img = np.where((d.id == 25)[..., None], POT * 1.05, d.img); blad = np.isin(d.id, (21,)) & (np.abs(d.u) <= 1.01) # regels tekst op een blad
    d.teken(blad * streep(tegel(d.v + 1.0, .30)[0], .030, .03) * (np.abs(d.u) < .74) * (np.abs(d.u) > .14 if (d.id == 11).any() else 1.) * (np.abs(d.v) < .80) * .42, POT)
    d.teken(al * arceer(d, T, .50, .12, stap=7.5, kracht=.42) * (d.id != 25), POT)
    E = np.zeros((H, W), bool); Z = np.zeros((H, W), bool) # omtrek van elk onderdeel, en zwakker: waar een vlak knikt
    for ax in (0, 1):
        q = np.roll(g, -1, ax) != g; q[-1:] = False; q[:, -1:] = False; E |= q; k = ((d.n * np.roll(d.n, -1, ax)).sum(-1) < .55) & (d.id > 0) & (np.roll(d.id, -1, ax) > 0) & ~q; k[-1:] = False; k[:, -1:] = False; Z |= k
    lijn = lambda m, br: np.clip((br * (1 + .55 * (d.stuk(d.r2, 9) - .5)) - nd.distance_transform_edt(~m)) / .9 + .5, 0, 1) if m.any() else np.zeros((H, W), np.float32)
    L_ = np.maximum(lijn(E, 1.7) * .92, lijn(Z, 1.0) * .5) * (.80 + .40 * d.kor); d.teken(L_, RGB(78,64,56)); return np.dstack([np.clip(d.img, 0, 1), np.clip(np.maximum(al, L_), 0, 1)])
