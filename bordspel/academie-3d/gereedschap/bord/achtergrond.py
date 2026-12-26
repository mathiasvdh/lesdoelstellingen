# Overschildert de decors van de vier rondes in waterverf. De vormen blijven die van het spel (zie decor.cjs). En de verf op de tafel.
from schilder import *
# De burcht van De Middeleeuwen heeft in het spel bijna de kleur van de heuvel. In waterverf valt ze dan weg: ze wordt warme steen.
ANDERS = {1: {(163, 169, 179): (166, 153, 145), (172, 177, 186): (184, 173, 165), (179, 185, 193): (194, 181, 170), (155, 161, 170): (146, 133, 127)}}
def verf(pad, f, zaad, anders={}):
    a = cv2.imread(pad)[..., ::-1].astype(np.float32) / 255; H, W = a.shape[:2]; yy = np.mgrid[0:H, 0:W][0].astype(np.float32)
    leeg = cv2.dilate(((a[..., 0] > .97) & (a[..., 1] < .06) & (a[..., 2] > .97)).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0; leeg |= cv2.dilate(leeg.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool) & (np.minimum(a[..., 0], a[..., 2]) - a[..., 1] > .13)
    q = np.round(a * 255 / 6).astype(int); sl = q[..., 0] * 10000 + q[..., 1] * 100 + q[..., 2]; sl[leeg] = -1; u, inv, n = np.unique(sl, return_inverse=True, return_counts=True); inv = inv.reshape(H, W)
    # randjes van een of twee beeldpunten horen bij het vlak ernaast, ook als ze toevallig de kleur hebben van iets dat verderop staat
    dik = lambda i: cv2.erode((np.abs(cv2.Laplacian(i.astype(np.float32), cv2.CV_32F)) < .5).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    groot = n > 260 * f * f; klein = ~groot[inv] & ~leeg; kern = dik(inv); rand = cv2.dilate(leeg.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    delen = [cv2.connectedComponentsWithStats(((inv == k) & ~leeg).astype(np.uint8), connectivity=8)[:3] for k in np.flatnonzero(groot)]; vol = np.zeros((H, W), bool); dun = []
    for c, l, st in delen: d_, r_ = np.bincount(l[kern], minlength=c), np.bincount(l[rand], minlength=c); vol |= np.isin(l, [i for i in range(1, c) if d_[i]]); dun += [(l, i, st[i]) for i in range(1, c) if not d_[i] and (r_[i] or st[i, 2:4].max() > 14) and d_[1:].any()]
    for l, i, (x, y, b_, h_, _) in dun: q = (slice(max(0, y - 2), y + h_ + 2), slice(max(0, x - 2), x + b_ + 2)); m = l[q] == i; klein[q] |= m & (cv2.dilate(m.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & vol[q]).any()
    ix = nd.distance_transform_edt(klein | leeg, return_distances=False, return_indices=True); inv = np.where(klein, inv[ix[0], ix[1]], inv)
    b = np.zeros((H, W, 13), np.float32); b[..., 2] = 1; b[..., 4] = .6; b[..., 5] = 1; b[..., 6] = np.where(leeg, 0, 1 + inv); d = Doek(b, f, zaad)
    # Voorbij de vorm loopt de verf nog even door. Zo verschijnt er nooit een lichte rand, ook niet bij een ander beeldformaat.
    ver = nd.distance_transform_edt(leeg); smal = np.bincount(inv[dik(inv)], minlength=len(u)) < .25 * np.bincount(inv.ravel(), minlength=len(u)); ix = nd.distance_transform_edt(leeg | smal[inv], return_distances=False, return_indices=True); vlak = np.where(leeg, inv[ix[0], ix[1]], inv); vlak[ver > 15] = -1
    for k in np.flatnonzero(groot):
        m0 = (inv == k) & ~leeg
        if not m0.any(): continue
        kl = np.median(a[m0], 0); kl = next((RGB(*nw) for oud, nw in anders.items() if np.abs(kl * 255 - oud).max() < 1.5), kl)
        m = np.clip((G((vlak == k).astype(np.float32), .7) - .5) * 2.4 + .82, 0, 1); y = np.flatnonzero(m0.any(1)); t = np.clip((yy - y[0]) / max(1, y[-1] - y[0]), 0, 1); z = 11 + k * 3 % 97; gr = m0.sum() > 9000 * f * f
        licht, don = np.clip(kl * 1.03 + .03, 0, .985), np.clip(kl * .80, 0, 1); d.was(m * (.86 + .20 * t), licht, .96, .30, 3.0, .30 if gr else .16, .20, .7, z); d.was(m * d.rand_(.30 + .75 * (1 - t) + .22 * (d.stuk(d.r2, z) - .5), .52, z + 1, .10, .34), mix(licht, don, .85), .55, .20, 3, .30, .2, .8, z + 1)
    s = d.id; E = np.zeros((H, W), np.float32)
    for ax in (0, 1): r = np.roll(s, -1, ax); k = (s != r).astype(np.float32) * np.clip(np.abs(a - np.roll(a, -1, ax)).sum(-1) * 2.2, .35, 1); k[-1:] = 0; k[:, -1:] = 0; E = np.maximum(E, k)
    E = np.clip(G(E, .7) * 1.5, 0, 1); vol = G(E, 8 * f); breek = wolk(H, W, 60 * f, 301 + zaad, 3); d.teken(E * glad(.25, .55, breek + .12) * .46 / (1 + 3.2 * np.clip(vol - .10, 0, 1) * 2)); return d
def tafel(W, H, zaad=5):
    "verf op de tafel in grijs: 128 is de kleur van de ronde, lichter en donkerder komt erbovenop. De randen sluiten op elkaar aan."
    o = 160; h, w = H + o, W + o; r = lambda m, z, ok=4: cv2.resize(wolk(h, w // 3, m, zaad + z, ok), (w, h), interpolation=cv2.INTER_CUBIC) # langgerekt, zoals brede streken
    v = (r(210, 1) - .5) * .26 + (wolk(h, w, 60, zaad + 2, 3) - .5) * .12
    for i, (dr, st) in enumerate(((.40, .09), (.55, .08), (.68, .07))): # een plas verf droogt op met een donkere rand
        n = r(230 - 40 * i, 10 + i) + .10 * (wolk(h, w, 34, zaad + 30 + i, 3) - .5); v += st * (glad(dr - .025, dr + .025, n) - .5) * (-1 if i % 2 else 1) - .16 * np.exp(-np.abs(n - dr) / .008) * glad(.35, .62, wolk(h, w, 120, zaad + 50 + i, 2))
    v += (korrel(h, w, zaad + 70) - .5) * .20; t = glad(0, 1, np.linspace(0, 1, o))
    v[:, :o] = v[:, :o] * t + v[:, W:] * (1 - t); v[:o] = v[:o] * t[:, None] + v[H:] * (1 - t[:, None]); v = v[:H, :W]; return np.clip((v - v.mean()) * 255 + 128, 0, 255).astype(np.uint8)
if __name__ == '__main__':
    import sys
    for r in range(4): verf(f'{sys.argv[1]}/decor-{r}.png', float(sys.argv[2]), 3 + r, ANDERS.get(r, {})).uit(f'{sys.argv[1]}/verf-{r}.png')
