# Zet een geschilderd bord klaar voor het spel: app/bord/voorstel-N.js, met de tekening en de camera waaruit ze geschilderd is.
#   python3 inpakken.py nr tekening.png camera.json x0 y0 x1 y1 kwaliteit [naam=bestand.png ...]
import sys, json, io, os, base64
import numpy as np
from PIL import Image
def web(pad, q): b = io.BytesIO(); Image.open(pad).save(b, 'webp', quality=q, method=6, alpha_quality=88); return b.getvalue()
def pak(nr, prent, camera, vak, q, los, uit):
    url = lambda x: 'data:image/webp;base64,' + base64.b64encode(x).decode(); p = web(prent, q); l = {k: web(v, 82) for k, v in los.items()}
    d = {'kijk': kijkmatrix(camera, vak), 'prent': url(p), 'los': {k: url(v) for k, v in l.items()}}; os.makedirs(os.path.dirname(uit), exist_ok=True)
    open(uit, 'w').write(f'(window.academieBorden ??= {{}})[{nr}] = {json.dumps(d, separators=(",", ":"))};\n'); print(f'voorstel {nr}: tekening {len(p) / 1024:.0f} kB, losse stukken {sum(map(len, l.values())) / 1024:.0f} kB, bestand {os.path.getsize(uit) / 1024:.0f} kB')
def kijkmatrix(camera, vak):
    "van de wereld naar de tekening: de camera van het spel, bijgesneden tot het vak dat geschilderd is"
    c = json.load(open(camera)); x0, y0, x1, y1 = vak; P = np.array(c['proj']).reshape(4, 4).T; V = np.array(c['inv']).reshape(4, 4).T; b, h = c['b'], c['h']
    C = np.eye(4); C[0, 0] = b / (x1 - x0); C[0, 3] = (b - 2 * x0) / (x1 - x0) - 1; C[1, 1] = h / (y1 - y0); C[1, 3] = 1 - (h - 2 * y0) / (y1 - y0); return [round(float(x), 7) for x in (C @ P @ V).T.ravel()]
def pak_decor(prenten, camera, vak, q, uit):
    w = [web(p, q) for p in prenten]; d = {'kijk': kijkmatrix(camera, vak), 'prenten': ['data:image/webp;base64,' + base64.b64encode(x).decode() for x in w]}
    open(uit, 'w').write(f'(window.academieBorden ??= {{}}).decor = {json.dumps(d, separators=(",", ":"))};\n'); print(f'achtergrond: {sum(map(len, w)) / 1024:.0f} kB, bestand {os.path.getsize(uit) / 1024:.0f} kB')
if __name__ == '__main__':
    a = sys.argv; pak(int(a[1]), a[2], a[3], [float(x) for x in a[4:8]], int(a[8]), dict(x.split('=') for x in a[10:]), a[9])
