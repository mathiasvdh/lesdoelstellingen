# Pakt de tekeningen en prenten in voor het spel: src/ui/beelden.bin
#   python3 gereedschap/beelden.py          (vraagt Pillow)
# De denkers staan in ../app/denkers, de andere prenten in ../prenten. In prenten.json staat welk bestand bij welke
# denker of tegel hoort. Bij elke denker staat ook waar het gezicht zit (0 = links, 1 = rechts), zodat een smalle
# uitsnede altijd het hoofd toont. In het pakket zit een kleine versie van elke tekening. Op de website haalt het spel
# de grote uit de map denkers.
import io, json, os
from PIL import Image

hier = os.path.dirname(os.path.abspath(__file__))
bron = os.path.join(hier, '../../prenten')
app = os.path.join(hier, '../../app')
lijst = json.load(open(os.path.join(bron, 'prenten.json'), encoding='utf-8'))
MAAT = {'levenswerken': 300, 'denkrichtingen': 300, 'dieren': 160, 'bord': 260}


def klein(bestand, breed, kwaliteit, map_=bron):
    im = Image.open(os.path.join(map_, bestand)).convert('RGB')
    if breed and breed < im.width:
        im = im.resize((breed, round(im.height * breed / im.width)), Image.LANCZOS)
    uit = io.BytesIO()
    im.save(uit, 'webp', quality=kwaliteit, method=6)
    return uit.getvalue(), im.size


kop, data = {}, b''
for sleutel, (bestand, x) in lijst['denkers'].items():
    b, (w, h) = klein(bestand, 480, 66, app)
    kop[sleutel] = [len(data), len(b), w, h, x, bestand]
    data += b
for sleutel, bestand in lijst['andere'].items():
    b, (w, h) = klein(bestand, MAAT.get(bestand.split('/')[0]), 74)
    kop[sleutel] = [len(data), len(b), w, h]
    data += b
j = json.dumps(kop, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
with open(os.path.join(hier, '../src/ui/beelden.bin'), 'wb') as f:
    f.write(len(j).to_bytes(4, 'little') + j + data)
print(f'{len(kop)} beelden, {(4 + len(j) + len(data)) / 1024:.0f} kB')
