# Maakt waterverf van wat motor.cpp ziet: wassingen in drie tinten, een donkere rand waar de verf opdroogt, papierkorrel en een
# zachte potloodlijn. Dezelfde werkwijze en dezelfde papierkleur als bij de portretten van de denkers.
import numpy as np, cv2
from scipy import ndimage as nd
RGB = lambda *a: np.array(a, np.float32) / 255
PAPIER = RGB(251, 247, 236); INKT = RGB(74, 54, 46)
glad = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * t
def G(a, s): return cv2.GaussianBlur(a.astype(np.float32), (0, 0), s) if s > .05 else a.astype(np.float32)
def wolk(H, W, maat, zaad, okt=3):
    r = np.random.default_rng(zaad); u = np.zeros((H, W), np.float32); a = 1.; t = 0
    for o in range(okt):
        m = max(2., maat / 2 ** o); g = r.random((int(H / m) + 4, int(W / m) + 4)).astype(np.float32)
        u += a * cv2.resize(g, (int((int(W / m) + 4) * m), int((int(H / m) + 4) * m)), interpolation=cv2.INTER_CUBIC)[:H, :W]; t += a; a *= .5
    u /= t; return np.clip((u - u.mean()) / (u.std() * 4) + .5, 0, 1)
def korrel(H, W, zaad=1):
    a = .55 * wolk(H, W, 3.2, zaad, 2) + .30 * wolk(H, W, 7, zaad + 1, 2) + .15 * np.random.default_rng(zaad + 2).random((H, W)).astype(np.float32)
    return np.clip((a - a.mean()) / (a.std() * 4) + .5, 0, 1).astype(np.float32)
def lees(pad):
    k = np.fromfile(pad, np.int32, 4); H, W, K = int(k[1]), int(k[0]), int(k[2]); return np.fromfile(pad, np.float32, offset=16).reshape(H, W, K)
def h1(*a):
    "vast toeval per vakje"
    v = np.zeros(np.broadcast(*a).shape, np.float64)
    for i, x in enumerate(a): v = v + np.asarray(x, np.float64) * (127.1 + 184.6 * i)
    return (np.abs(np.sin(v + 3.7) * 43758.5453) % 1).astype(np.float32)

class Doek:
    def __init__(s, b, f=.6, zaad=1):
        s.b = b; s.H, s.W = b.shape[:2]; s.f = f; s.zz = zaad; s.id = np.rint(b[..., 6]).astype(int); s.deel = np.rint(b[..., 10]).astype(int); s.t = np.where(s.id > 0, b[..., 0], 60.); s.n = b[..., 1:4]; s.L = b[..., 4]; s.AO = b[..., 5]; s.pos = b[..., 7:10]; s.u = b[..., 11]; s.v = b[..., 12]
        s.kor = korrel(s.H, s.W, 21); h_, w_ = s.H + 230, s.W + 330; s.r1 = wolk(h_, w_, 130 * f, 11, 4); s.r2 = wolk(h_, w_, 38 * f, 12, 3); s.wx = wolk(h_, w_, 26 * f, 13, 2) - .5; s.wy = wolk(h_, w_, 26 * f, 14, 2) - .5; s.w1 = s.stuk(s.r1, 0); s.w2 = s.stuk(s.r2, 0)
        s.img = np.ones((s.H, s.W, 3), np.float32) * PAPIER * (1 - .012 * (s.kor - .5) * 2)[..., None]
        T = .60 * s.L + .52 * s.AO * (.74 + .26 * s.n[..., 1]); s.T0 = np.where(s.id > 0, np.clip(T, 0, 1.05), 1.); s.T = s.zacht(s.T0, 1.6)
    def zacht(s, T, sg):
        "vervagen binnen hetzelfde onderdeel, zodat licht niet over randen loopt"
        w = np.zeros((s.H, s.W), np.float32); u = w.copy(); r = int(sg * s.f * 3 + 1); g = np.exp(-np.arange(-r, r + 1) ** 2 / (2 * (sg * s.f) ** 2)); sl = s.id * 5000 + s.deel
        for ax in (1, 0):
            u[:] = 0; w[:] = 0
            for k in range(-r, r + 1): zelfde = np.roll(sl, k, ax) == sl; u += np.where(zelfde, np.roll(T, k, ax), 0) * g[k + r]; w += zelfde * g[k + r]
            T = u / np.maximum(w, 1e-4)
        return T.astype(np.float32)
    def stuk(s, a, z): oy, ox = (z * 131 + 17) % 229, (z * 77 + 29) % 327; return a[oy:oy + s.H, ox:ox + s.W] # telkens een andere uitsnede van dezelfde wolken
    def vak(s, m, ruim=6):
        y = np.flatnonzero(m.max(1) > .004); x = np.flatnonzero(m.max(0) > .004)
        return None if not len(y) else (slice(max(0, y[0] - ruim), y[-1] + ruim + 1), slice(max(0, x[0] - ruim), x[-1] + ruim + 1))
    def was(s, m, kl, d=1., rand=.45, rb=3.2, vlek=.35, korrel=.22, golf=1.1, z=0):
        q = s.vak(m)
        if q is None: return
        f = s.f; rol = lambda a: s.stuk(a, z)[q]; m = m[q].astype(np.float32); h, w = m.shape
        if golf: yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); m = np.clip(cv2.remap(m, xx + rol(s.wx) * golf * f * 4, yy + rol(s.wy) * golf * f * 4, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE), 0, 1)
        D = cv2.distanceTransform((m > .5).astype(np.uint8), cv2.DIST_L2, 5) / f; e = np.exp(-(D / rb) ** 1.3) * (m > .02)
        x = m * d * (1 + vlek * (rol(s.r1) - .5) * 2 + vlek * .5 * (rol(s.r2) - .5) * 2) * (1 + rand * e) * (1 + korrel * (s.kor[q] - .5) * 2)
        s.img[q] *= np.exp(np.clip(x, 0, 3)[..., None] * np.log(np.clip(np.asarray(kl) / PAPIER, .02, 1)))
    def m(s, *ids, r=.8): return np.clip((G(np.isin(s.id, ids).astype(np.float32), r * s.f) - .5) * 2.4 + .5, 0, 1)
    def rand_(s, T, dr, z, lo=.05, hi=.18): # een schaduwrand die nu eens scherp en dan weer zacht is
        w = mix(lo, hi, glad(.38, .72, s.stuk(s.r1, z * 3 + 5))); return np.clip((dr - T) / w + .5, 0, 1)
    def deelverf(s, m, kl, niv=(.80, .56, .32), st=(.92, .60, .60), z=0, hoogsel=.55, br=(.05, .16), rand=.40, vlek=.26, T=None):
        "een onderdeel in vier lagen, van licht naar donker, zoals bij de portretten"
        T = s.T if T is None else T; a, b, c = kl
        s.was(m * np.clip(1 - hoogsel * glad(.86, 1.02, T), 0, 1), a, st[0], rand, 3, vlek, .20, .9, z + 1); s.was(m * s.rand_(T, niv[0], z + 2, *br), mix(a, b, .75), st[1], .32, 2.6, vlek, .20, .8, z + 2)
        s.was(m * s.rand_(T, niv[1], z + 3, *br), mix(b, c, .35), st[2], .28, 2.4, vlek, .2, .8, z + 3); s.was(m * s.rand_(T, niv[2], z + 4, .03, .10), mix(b, c, .85), st[2] * .8, .22, 2.2, .3, .2, .7, z + 4)
    def lijnen(s, kracht=.75, dun=1., kleur=INKT, weg=(), zwak=(), zwakker=.45, licht=.12, dicht=2.4):
        "een zachte lijn waar iets voor iets anders staat of waar twee onderdelen elkaar raken; minder druk in het licht"
        E = np.zeros((s.H, s.W), np.float32); g = s.id * 5000 + s.deel
        for dy, dx in ((0, 1), (1, 0)):
            r = lambda a: np.roll(a, (-dy, -dx), (0, 1)); sp = np.abs(s.t - r(s.t)); k = np.where(sp > .055, 1., 0); k = np.maximum(k, np.where(g != r(g), .72, 0)); k = np.maximum(k, np.where(((s.n * r(s.n)).sum(-1) < .62) & (s.id > 0) & (r(s.id) > 0), .55, 0)); k[-1:] = 0; k[:, -1:] = 0
            u = np.isin(s.id, weg) | np.isin(r(s.id), weg); k = np.where(u, 0, k); w = np.isin(s.id, zwak) & np.isin(r(s.id), zwak); k = np.where(w, k * zwakker, k); E = np.maximum(E, k)
        E = G(E, .62 * dun) * 1.55; vol = G(E, 9 * s.f); breek = wolk(s.H, s.W, 70 * s.f, 301 + s.zz, 3); a = np.clip(E, 0, 1) * np.clip(1.15 - s.T, licht, 1) * glad(.22, .48, breek + .34 * (1 - s.T)) / (1 + dicht * np.clip(vol - .16, 0, 1) * 3)
        s.teken(a * kracht, kleur)
    def teken(s, a, kleur=INKT): a = np.clip(a * (1 + .25 * (s.kor - .5) * 2), 0, 1)[..., None]; s.img = s.img * (1 - a) + np.asarray(kleur) * a
    def golf(s, uit=1.3, maat=70):
        "de hele tekening een beetje uit de losse hand"
        dx, dy = (wolk(s.H, s.W, maat * s.f, 41, 2) - .5) * 2 * uit * s.f, (wolk(s.H, s.W, maat * s.f, 42, 2) - .5) * 2 * uit * s.f; yy, xx = np.mgrid[0:s.H, 0:s.W].astype(np.float32); s.img = cv2.remap(s.img, xx + dx, yy + dy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    def uit(s, pad): cv2.imwrite(pad, np.clip(s.img[..., ::-1] * 255 + .5, 0, 255).astype(np.uint8))

def dekking(d): "kleur en dekking: buiten de vorm is het doorzichtig"; return np.dstack([np.clip(d.img, 0, 1), np.clip((G((d.id > 0).astype(np.float32), .9) - .5) * 1.8 + .5, 0, 1)])
def bewaar(im, pad): cv2.imwrite(pad, (np.clip(im[..., [2, 1, 0, 3]] * 255 + .5, 0, 255)).astype(np.uint8))
streep = lambda v, br, zacht: np.clip((br - np.abs(v)) / zacht + .5, 0, 1)
def tegel(a, stap): "afstand tot de dichtste grens tussen vakjes, en het nummer van het vakje"; i = np.floor(a / stap); r = a - i * stap; return np.minimum(r, stap - r), i
