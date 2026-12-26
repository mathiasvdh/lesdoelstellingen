# Overschildert de decors van de vier rondes in waterverf. De vormen blijven die van het spel (zie decor.cjs).
from schilder import *
def verf(pad, f, zaad):
    a = cv2.imread(pad)[..., ::-1].astype(np.float32) / 255; H, W = a.shape[:2]; leeg = cv2.dilate(((a[..., 0] > .97) & (a[..., 1] < .06) & (a[..., 2] > .97)).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0; leeg |= cv2.dilate(leeg.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool) & (np.minimum(a[..., 0], a[..., 2]) - a[..., 1] > .13); b = np.zeros((H, W, 13), np.float32); b[..., 5] = 1; b[..., 2] = 1; b[..., 4] = .6
    q = np.round(a * 255 / 6).astype(int); sl = q[..., 0] * 10000 + q[..., 1] * 100 + q[..., 2]; sl[leeg] = -1; u, inv, n = np.unique(sl, return_inverse=True, return_counts=True); inv = inv.reshape(H, W); b[..., 6] = np.where(leeg, 0, 1); d = Doek(b, f, zaad); d.id = np.where(leeg, 0, 1 + inv); d.deel = d.id * 0
    # randjes van een of twee beeldpunten horen bij het vlak ernaast
    groot = n > 260 * f * f; klein = ~groot[inv] & ~leeg; ix = nd.distance_transform_edt(klein, return_distances=False, return_indices=True); inv = np.where(klein, inv[ix[0], ix[1]], inv); d.id = np.where(leeg, 0, 1 + inv); yy = np.mgrid[0:H, 0:W][0].astype(np.float32)
    for k in np.flatnonzero(groot):
        m0 = (inv == k) & ~leeg
        if not m0.any(): continue
        kl = a[m0].mean(0); m = np.clip((G(m0.astype(np.float32), .7) - .5) * 2.4 + .5, 0, 1); y = np.flatnonzero(m0.any(1)); t = np.clip((yy - y[0]) / max(1, y[-1] - y[0]), 0, 1); z = 11 + k * 3 % 97; gr = m0.sum() > 9000 * f * f
        licht, don = np.clip(kl * 1.03 + .03, 0, .985), np.clip(kl * .80, 0, 1); d.was(m * (.86 + .20 * t), licht, .96, .42, 3.4, .30 if gr else .16, .20, .9, z); d.was(m * d.rand_(.30 + .75 * (1 - t) + .22 * (d.stuk(d.r2, z) - .5), .52, z + 1, .10, .34), mix(licht, don, .85), .55, .20, 3, .30, .2, .8, z + 1)
    s = d.id; E = np.zeros((H, W), np.float32)
    for ax in (0, 1): r = np.roll(s, -1, ax); lum = a.mean(-1); k = (s != r).astype(np.float32) * np.clip(np.abs(a - np.roll(a, -1, ax)).sum(-1) * 2.2, .35, 1); k[-1:] = 0; k[:, -1:] = 0; E = np.maximum(E, k)
    E = np.clip(G(E, .7) * 1.5, 0, 1); vol = G(E, 8 * f); breek = wolk(H, W, 60 * f, 301 + zaad, 3); d.teken(E * glad(.25, .55, breek + .12) * .46 / (1 + 3.2 * np.clip(vol - .10, 0, 1) * 2)); 
    # buiten de vormen loopt de verf wat uit, zodat er bij een ander beeldformaat nooit een lichte rand verschijnt
    ix = nd.distance_transform_edt(leeg, return_distances=False, return_indices=True); uit = d.img[ix[0], ix[1]]; m = np.clip(G(leeg.astype(np.float32), .8), 0, 1)[..., None]; d.img = d.img * (1 - m) + uit * m
    ver = nd.distance_transform_edt(leeg); d.img = np.where((ver > 14)[..., None], np.array(PAPIER), d.img); return d
if __name__ == '__main__':
    import sys
    for r in range(4): verf(f'{sys.argv[1]}/decor-{r}.png', float(sys.argv[2]), 3 + r).uit(f'{sys.argv[1]}/verf-{r}.png')
