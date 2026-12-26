# Maakt de tekeningen van de geschilderde borden opnieuw en zet ze klaar in ../../../app/bord.
#   python3 maak.py werkmap [1 2 3 samen]      vraagt g++, Python 3 met numpy, scipy, opencv en Pillow, en voor de decors Playwright
# samen is wat de borden delen: de vier decors, de naamborden en de tafel. camera.json is de vaste camera van het spel op 1366 bij 768. Veranderen de maten in src/scene/maten.js, haal ze dan opnieuw op.
import os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import schilder, plekken, schets, kleden, achtergrond, inpakken
import cv2, numpy as np
HIER = os.path.dirname(os.path.abspath(__file__)); APP = os.path.join(HIER, '../../../app'); CAM = os.path.join(HIER, 'camera.json')
VAK = (-10, 110, 1376, 645); SCHAAL = 1.6; F = .57; DECOR = (-430, -70, 1800, 330); DS = .85
SCHETSEN = [f's{r}{i}' for r in range(3) for i in range(5)]; VORMEN = ['boek', 'blad', 'ballon']; NAMEN = ['naam0', 'naam1', 'naam2']
def main(werk, wat):
    os.makedirs(werk, exist_ok=True); w = lambda n: os.path.join(werk, n); motor = w('motor'); draai = lambda *a, **k: subprocess.run([str(x) for x in a], check=True, **k)
    draai('g++', '-O3', '-march=native', '-ffast-math', '-fopenmp', '-std=c++17', os.path.join(HIER, 'motor.cpp'), '-o', motor); om = {**os.environ, 'ZON': '6', 'HEMEL': '14'}; doel = lambda n: os.path.join(APP, 'bord', n)
    for nr in (1, 2, 3):
        if str(nr) in wat: draai(motor, CAM, w(f'{nr}.bin'), nr, *VAK, SCHAAL, env=om)
    for n in VORMEN * ('3' in wat): draai(motor, CAM, w(n + '.bin'), 3, -1.08, -.71, 1.08, .71, 250, n, env=om, stderr=subprocess.DEVNULL)
    for n in SCHETSEN * ('2' in wat): draai(motor, CAM, w(n + '.bin'), 2, -1.08, -.71, 1.08, .71, 160, n, env=om, stderr=subprocess.DEVNULL)
    for n in NAMEN * ('samen' in wat): draai(motor, CAM, w(n + '.bin'), 1, -1.02, -1.42, 1.02, .12, 170, n, env=om, stderr=subprocess.DEVNULL)
    def een(): plekken.schilder(schilder.lees(w('1.bin')), F).uit(w('1.png')); inpakken.pak(1, w('1.png'), CAM, VAK, 68, {}, doel('stijl-1.js'))
    def twee():
        schets.schilder(schilder.lees(w('2.bin')), F).uit(w('2.png')); a = np.vstack([np.hstack([schets.schets(schilder.lees(w(f's{r}{i}.bin')), .55) for i in range(5)]) for r in range(3)])
        cv2.imwrite(w('schetsen.png'), np.dstack([np.full(a.shape, k, np.uint8) for k in (70, 78, 92)] + [(np.clip(a, 0, 1) * 255).astype(np.uint8)])); inpakken.pak(2, w('2.png'), CAM, VAK, 62, {'schetsen': w('schetsen.png')}, doel('stijl-2.js'))
    def drie():
        kleden.schilder(schilder.lees(w('3.bin')), F).uit(w('3.png'))
        for n in VORMEN: schilder.bewaar(kleden.los(schilder.lees(w(n + '.bin')), .8, n), w(n + '.png'))
        inpakken.pak(3, w('3.png'), CAM, VAK, 68, {n: w(n + '.png') for n in VORMEN}, doel('stijl-3.js'))
    def samen():
        draai('node', os.path.join(HIER, 'decor.cjs'), os.path.join(APP, 'index.html'), w('decor'), *DECOR, DS)
        for r in range(4): achtergrond.verf(w(f'decor/decor-{r}.png'), .42, 3 + r, achtergrond.ANDERS.get(r, {})).uit(w(f'decor/verf-{r}.png'))
        for n in NAMEN: schilder.bewaar(plekken.naambord(schilder.lees(w(n + '.bin')), .6), w(n + '.png'))
        cv2.imwrite(w('tafel.png'), achtergrond.tafel(1024, 512)); inpakken.pak_samen([w(f'decor/verf-{r}.png') for r in range(4)], CAM, DECOR, 58, [w(n + '.png') for n in NAMEN], w('tafel.png'), doel('achtergrond.js'))
    os.makedirs(os.path.join(APP, 'bord'), exist_ok=True)
    with ThreadPoolExecutor(3) as p: list(p.map(lambda f: f(), [f for n, f in (('1', een), ('2', twee), ('3', drie), ('samen', samen)) if n in wat]))
if __name__ == '__main__': main(sys.argv[1], sys.argv[2:] or ['1', '2', '3', 'samen'])
