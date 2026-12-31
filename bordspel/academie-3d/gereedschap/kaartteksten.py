# Het Excel-werk voor kaartteksten.mjs. Weet niets van het spel: krijgt en geeft enkel tekst.
#   python3 kaartteksten.py maak uit.xlsx < inhoud.json     tekent de Excel (vraagt XlsxWriter)
#   python3 kaartteksten.py lees in.xlsx > cellen.json      geeft de cellen van elk blad (vraagt openpyxl)
import datetime
import json
import os
import sys
import zipfile

HIER = os.path.dirname(os.path.abspath(__file__))
GITHUB = 'https://github.com/mathiasvdh/lesdoelstellingen/tree/claude/philosophy-board-game-design-J4sBt/bordspel/kaartteksten'
LETTER = 'Arial'
INKT, ZACHT, LIJN = '#17303A', '#4B5F68', '#D5D2C6'
GRIJS, GEEL, ORANJE = '#EEEDE8', '#FFF0A6', '#F6B48F'
ACCENT, KOP_INFO = '#17434D', '#6B7072'


def kolom(n):
    s = ''
    n += 1
    while n:
        n, r = divmod(n - 1, 26)
        s = chr(65 + r) + s
    return s


def maak(uit, d):
    import xlsxwriter

    wb = xlsxwriter.Workbook(uit)
    # Een vaste datum: hetzelfde spel geeft altijd precies hetzelfde bestand.
    wb.set_properties({'title': 'De Academie: teksten op de kaarten', 'author': 'De Academie', 'created': datetime.datetime(2026, 12, 24)})
    wb.set_size(2400, 1500)

    def f(**k):
        return wb.add_format({'font_name': LETTER, 'font_size': 11, 'font_color': INKT, 'valign': 'top', **k})

    cel = {'text_wrap': True, 'border': 1, 'border_color': LIJN, 'align': 'left', 'indent': 1}
    f_tekst = f(**cel, num_format='@')
    f_info = f(**cel, bg_color=GRIJS, font_color=ZACHT)
    f_nr = f(border=1, border_color=LIJN, bg_color=GRIJS, font_color=ZACHT, align='center')
    kop = {'text_wrap': True, 'border': 1, 'border_color': '#FFFFFF', 'font_color': '#FFFFFF', 'align': 'left', 'indent': 1}
    f_kopinfo = f(**kop, bg_color=KOP_INFO)
    vet, klein = wb.add_format({'font_name': LETTER, 'font_size': 12, 'bold': True, 'font_color': '#FFFFFF'}), wb.add_format({'font_name': LETTER, 'font_size': 9, 'font_color': '#FFFFFF'})
    cf_geel = wb.add_format({'bg_color': GEEL})
    cf_oranje = wb.add_format({'bg_color': ORANJE, 'bold': True})

    gids = wb.add_worksheet('Zo werkt het')
    bladen = [(b, wb.add_worksheet(b['naam'])) for b in d['bladen']]
    oer = wb.add_worksheet('Origineel')
    oer.hide()
    oer.protect()  # zo kan Zoeken en vervangen er niet aan

    # Het verborgen blad met de teksten van nu. Daaraan zien Excel en het spel wat er veranderd is.
    f_oer, f_oerkop = f(num_format='@'), f(bold=True)
    o = 0
    lang, leeg, anders = [], [], []
    for b, ws in bladen:
        naam, rijen, kolommen = b['naam'], b['rijen'], b['kolommen']
        n = len(rijen)
        tekst = [i for i, k in enumerate(kolommen) if k['soort'] == 'tekst']
        if tekst != list(range(tekst[0], tekst[-1] + 1)):
            raise SystemExit(f'{naam}: de tekstkolommen moeten naast elkaar staan')
        oer.write(0, o, f'{naam}|nr', f_oerkop)
        for j, i in enumerate(tekst):
            oer.write_string(0, o + 1 + j, f"{naam}|{kolommen[i]['k']}", f_oerkop)
        p, t = kolom(o + 1 + len(tekst)), kolom(o + 2 + len(tekst))
        oer.write(0, o + 1 + len(tekst), 'rij', f_oerkop)
        oer.write(0, o + 2 + len(tekst), 'veranderd', f_oerkop)
        oer.set_column(o, o, 8)
        oer.set_column(o + 1, o + len(tekst), 30)
        a, z = kolom(tekst[0]), kolom(tekst[-1])
        oa, oz = kolom(o + 1), kolom(o + len(tekst))
        for r, rij in enumerate(rijen):
            oer.write_number(r + 1, o, rij[0], f_oer)
            for j, i in enumerate(tekst):
                if rij[i]:
                    oer.write_string(r + 1, o + 1 + j, rij[i], f_oer)
            # Per kolom, zodat de teller blijft kloppen als iemand er een kolom tussen zet.
            verschil = '+'.join(f'(1-EXACT(INDEX({naam}!${kolom(i)}$2:${kolom(i)}${n + 1},{p}{r + 2}),{kolom(o + 1 + j)}{r + 2}))' for j, i in enumerate(tekst))
            oer.write_formula(r + 1, o + 1 + len(tekst), f'=IFERROR(MATCH({kolom(o)}{r + 2},{naam}!$A$2:$A${n + 1},0),0)', None, r + 1)
            oer.write_formula(r + 1, o + 2 + len(tekst), f'=IF({p}{r + 2}=0,0,IFERROR({verschil},1))', None, 0)
        anders.append(f'SUM(Origineel!{t}2:{t}{n + 1})')
        # Een vaste naam voor dit stuk: zo werkt de kleurregel in elke versie van Excel.
        wb.define_name(f'oud_{naam}', f'=Origineel!${oa}$2:${oz}${n + 1}')
        wb.define_name(f'nrs_{naam}', f'=Origineel!${kolom(o)}$2:${kolom(o)}${n + 1}')
        o += len(tekst) + 4

        # Bovenaan uitgelijnd, zodat de filterknop de tekst niet bedekt.
        ws.set_row(0, 66)
        f_kop = f(**kop, bg_color=b['kleur'])
        for i, k in enumerate(kolommen):
            f_k = f_kop if k['soort'] == 'tekst' else f_kopinfo
            if k.get('onder'):
                ws.write_rich_string(0, i, vet, k['kop'], klein, '\n' + k['onder'], f_k)
            else:
                ws.write_rich_string(0, i, vet, k['kop'], klein, ' ', f_k)
            ws.set_column(i, i, k['breed'])
        kleur = {}
        for r, rij in enumerate(rijen):
            for i, k in enumerate(kolommen):
                w = rij[i]
                if k['soort'] == 'nr':
                    ws.write_number(r + 1, i, w, f_nr)
                elif k['soort'] == 'tekst':
                    ws.write_string(r + 1, i, w, f_tekst) if w else ws.write_blank(r + 1, i, None, f_tekst)
                else:
                    v = f_info
                    if k.get('kleuren'):
                        if w not in kleur:
                            bg, fg = k['kleuren'][w]
                            kleur[w] = f(**cel, bg_color=bg, font_color=fg)
                        v = kleur[w]
                    ws.write_string(r + 1, i, w, v)
        for j, i in enumerate(tekst):
            k, c = kolommen[i], kolom(i)
            fout = f'LEN({c}2)>{k["max"]}'
            if k['moet']:
                fout = f'OR({fout},LEN(TRIM({c}2))=0)'
                leeg.append(f'SUMPRODUCT(--(LEN(TRIM({naam}!{c}2:{c}{n + 1}))=0))')
            lang.append(f'SUMPRODUCT(--(LEN({naam}!{c}2:{c}{n + 1})>{k["max"]}))')
            ws.conditional_format(1, i, n, i, {'type': 'formula', 'criteria': '=' + fout, 'format': cf_oranje, 'stop_if_true': True})
            ws.conditional_format(1, i, n, i, {'type': 'formula', 'criteria': f'=NOT(EXACT({c}2,INDEX(oud_{naam},MATCH($A2,nrs_{naam},0),{j + 1})&""))', 'format': cf_geel})
        for i, k in enumerate(kolommen):
            if k['soort'] != 'tekst':
                ws.data_validation(1, i, n, i, {'validate': 'custom', 'value': '=FALSE', 'ignore_blank': False, 'error_title': 'Ter info', 'error_message': 'Grijze en gekleurde cellen zijn ter info. Pas de witte cellen aan.'})
        ws.ignore_errors({'number_stored_as_text': f'{a}2:{z}{n + 1}'})
        ws.freeze_panes(1, 2)
        ws.autofilter(0, 0, n, len(kolommen))  # een kolom breder: zo sorteren eigen notities rechts van de laatste kolom mee
        ws.set_landscape()
        ws.set_paper(8 if len(kolommen) > 6 else 9)
        ws.fit_to_pages(1, 0)
        ws.repeat_rows(0)
        ws.set_footer(f'&L&"{LETTER}"&9De Academie: {naam}&R&"{LETTER}"&9&P van &N')
        ws.set_tab_color(b['kleur'])

    uitleg(wb, gids, d, f, anders, lang, leeg)
    gids.activate()
    wb.close()


def uitleg(wb, ws, d, f, anders, lang, leeg):
    ws.hide_gridlines(2)
    ws.set_tab_color(ACCENT)
    for c, breed in enumerate([2, 5, 20, 62, 4]):
        ws.set_column(c, c, breed)
    h = f(font_size=14, bold=True, font_color=ACCENT, valign='vcenter')
    t = f(text_wrap=True, valign='vcenter')
    stap = f(text_wrap=True, valign='vcenter', indent=1)
    cijfer = f(bold=True, font_color='#FFFFFF', bg_color=ACCENT, align='center', valign='vcenter')
    vak = {'border': 1, 'border_color': LIJN, 'text_wrap': True, 'valign': 'vcenter', 'indent': 1}
    v, vv = f(**vak), f(**vak, bold=True)
    r = 1

    # Samengevoegde cellen krijgen in Excel geen hoogte vanzelf. Daarom telt elke regel hier 15 punten.
    def rij(regels=1, marge=7):
        nonlocal r
        ws.set_row(r, regels * 15 + marge)
        r += 1
        return r - 1

    def kop(tekst):
        rij(0, 9)
        ws.write(rij(1, 11), 1, tekst, h)

    ws.write(rij(2, 4), 1, 'De Academie: teksten op de kaarten', f(font_size=20, bold=True, font_color=ACCENT, valign='vcenter'))
    q = rij(3, 4)
    ws.merge_range(q, 1, q, 3, 'In dit bestand staan alle teksten van de 170 denkers, 26 levenswerken en 16 denkrichtingen. Pas aan wat je wil en laad het bestand weer op. Kosten, punten en spelregels blijven gelijk.', t)
    kop('Zo doe je het')
    for i, (z, regels) in enumerate([
        ('Klik onderaan op een blad en typ in de witte cellen. Boven elke kolom staat hoeveel tekens er passen.', 2),
        ('Kijk naar de kleuren. Hieronder staat wat ze betekenen.', 1),
        ('Bewaar het bestand als Excel-werkmap (.xlsx).', 1),
        ('Laad het bestand op. Hieronder staan twee manieren.', 1),
    ]):
        q = rij(regels)
        ws.write(q, 1, i + 1, cijfer)
        ws.merge_range(q, 2, q, 3, z, stap)
        rij(0, 3)
    kop('Kleuren')
    for naam, kl, z in [
        ('Wit', '#FFFFFF', 'Deze tekst kan je aanpassen.'),
        ('Geel', GEEL, 'Deze tekst heb je veranderd.'),
        ('Oranje', ORANJE, 'Deze tekst is te lang of leeg. Maak hem korter of vul hem aan.'),
        ('Grijs', GRIJS, 'Ter info, net als de kolom Wanneer. Dit kan je niet aanpassen.'),
    ]:
        q = rij()
        ws.merge_range(q, 1, q, 2, naam, f(**vak, bg_color=kl, bold=True))
        ws.write(q, 3, z, v)
    kop('Voor je oplaadt')
    for naam, som in [('Veranderde teksten', anders), ('Te lange teksten', lang), ('Lege teksten', leeg)]:
        q = rij()
        ws.merge_range(q, 1, q, 2, naam, v)
        ws.write_formula(q, 3, '=' + '+'.join(som), f(**{**vak, 'text_wrap': False}, bold=True, align='left', num_format='0'), 0)
    q = rij()
    ws.merge_range(q, 1, q, 2, d['keuze']['vraag'], v)
    ws.write(q, 3, d['keuze']['opties'][0], vv)
    ws.data_validation(q, 3, q, 3, {'validate': 'list', 'source': d['keuze']['opties'], 'error_title': d['keuze']['vraag'], 'error_message': 'Kies een van de twee in de lijst.'})
    kop('Opladen')
    q = rij(2)
    ws.merge_range(q, 1, q, 2, 'Via Claude', vv)
    ws.write(q, 3, 'Voeg het bestand toe aan het gesprek over het spel en schrijf erbij: verwerk mijn kaartteksten.', v)
    q = rij(4)
    ws.merge_range(q, 1, q + 1, 2, 'Via GitHub', vv)
    ws.write(q, 3, 'Open de map hieronder. Klik op Add file en Upload files, sleep het bestand in het vak en klik op Commit changes. Op het tabblad Actions zie je na een minuut of het gelukt is: dan staat er een groen vinkje.', v)
    ws.write_url(rij(), 3, GITHUB, f(**vak, font_color='#1F5FA8', underline=1), 'Open de map kaartteksten op GitHub')
    kop('Symbolen in een tekst')
    q = rij(3, 4)
    ws.merge_range(q, 1, q, 3, 'Wat tussen accolades staat, wordt in het spel een symbool. Je mag een symbool verplaatsen, weglaten of er een bij zetten. Dat kan in de kolommen Tekst van de kracht en Wat telt.', t)
    for symbool, z in d['symbolen']:
        q = rij()
        ws.merge_range(q, 1, q, 2, symbool, vv)
        ws.write(q, 3, z[0].upper() + z[1:], v)
    for titel, zinnen in [
        ('Bij het aanpassen', [
            ('Rijen sorteren en filteren mag, met de knoppen in de kop. Een kolom apart sorteren of een cel verwijderen mag niet.', 2),
            ('Plak je tekst uit Word? Dubbelklik eerst in de cel en plak dan pas. Anders komt elke alinea in een andere rij.', 2),
            ('Een kracht blijft hetzelfde doen, ook met een andere tekst. Laat de woorden Citeer, Out of the box denken, Kritiek en Navolging staan: twee levenswerken verwijzen ernaar.', 2),
            ('Op de kaart staat een kracht korter dan in de kolom Tekst van de kracht. Pas je die tekst aan, dan staat jouw tekst ook op de kaart.', 2),
            ('Waarom deze kracht? staat enkel in de Denkersgids als de tekst iets anders zegt dan de zin onder de kracht op de kaart. Die zin zelf staat niet in dit bestand.', 2),
            ('Leefjaren, traditie en kenmerken liggen vast, want het spel telt ermee. Ook wie leerling van wie was, kan je hier niet aanpassen.', 2),
            ('Laat je een korte naam leeg, dan maakt het spel er zelf een uit de naam.', 1),
            ('Eigen notities zet je in de eerste lege kolom rechts. Ze komen niet in het spel en staan niet in het nieuwe bestand. Op GitHub kan iedereen dit bestand openen: zet er geen namen van leerlingen in.', 3),
        ]),
        ('Later verder werken', [
            ('Na het verwerken is er een nieuw bestand met je teksten erin. Je vindt het in de map op GitHub, of je vraagt het aan Claude. De gele cellen zijn dan weer wit. Werk in dat bestand verder.', 3),
            ('Wil je een oude tekst terug en heb je dit bestand nog niet opgeladen? Klik onderaan met de rechtermuisknop op de naam van een blad, kies Zichtbaar maken en open Origineel. Daar staan de teksten van toen dit bestand gemaakt werd.', 3),
            ('Heb je al opgeladen? Zoek de oude tekst dan in een vroeger bestand, op GitHub bij History, en zet hem in het nieuwste bestand.', 2),
            (f'Wil je een ouder bestand helemaal terugzetten? Open het, kies hierboven bij "{d["keuze"]["vraag"]}" voor "{d["keuze"]["opties"][1]}" en laad het op.', 2),
        ]),
    ]:
        kop(titel)
        for z, regels in zinnen:
            q = rij(regels, 4)
            ws.write(q, 1, '\u2022', f(align='center'))
            ws.merge_range(q, 2, q, 3, z, f(text_wrap=True))
    beeld = os.path.join(HIER, 'kaartteksten', 'kaart.png')
    ws.write(1, 5, 'Waar staat welke tekst?', h)
    ws.insert_image(2, 5, beeld, {'x_scale': 0.5, 'y_scale': 0.5, 'object_position': 3, 'description': 'Een grote kaart uit het spel, een kaart in de hand, een levenswerk en een denkrichting. Lijnen tonen waar elke kolom van dit bestand op de kaart staat.'})
    ws.set_paper(9)
    ws.set_margins(0.4, 0.4, 0.4, 0.4)
    ws.fit_to_pages(1, 1)


class Fout(Exception):
    pass


def lees(pad):
    if os.path.getsize(pad) > 20_000_000:
        raise Fout('Dit bestand is te groot om de kaartteksten te zijn.')
    with open(pad, 'rb') as b:
        begin = b.read(8)
    if begin.startswith(b'\xd0\xcf\x11\xe0'):
        raise Fout('Dit bestand is beveiligd met een wachtwoord of heeft het oude formaat .xls. Bewaar het als Excel-werkmap (.xlsx) zonder wachtwoord.')
    if not zipfile.is_zipfile(pad):
        raise Fout('Dit is geen Excel-bestand. Bewaar het als Excel-werkmap (.xlsx).')
    import openpyxl
    try:
        with zipfile.ZipFile(pad) as z:
            if 'xl/workbook.xml' not in z.namelist():
                raise Fout('Dit is geen Excel-werkmap. Kies in Excel Opslaan als, en dan Excel-werkmap (.xlsx).')
            if sum(i.file_size for i in z.infolist()) > 200_000_000:
                raise Fout('Dit bestand is te groot om de kaartteksten te zijn.')
        wb = openpyxl.load_workbook(pad, data_only=False)
    except Fout:
        raise
    except Exception as e:
        raise Fout(f'Ik kan dit bestand niet openen ({type(e).__name__}). Open het in Excel en bewaar het opnieuw als .xlsx.') from None
    bladen = []
    for ws in wb.worksheets:
        cellen = []
        for rij in ws.iter_rows(min_row=1, max_row=min(ws.max_row, 2000), max_col=min(ws.max_column, 60)):
            uit = []
            for c in rij:
                v = c.value
                if v is None or v == '':
                    uit.append(None)
                elif c.data_type == 'f':
                    uit.append(['f', ''])
                elif c.data_type == 'e':
                    uit.append(['e', str(v)])
                elif isinstance(v, bool):
                    uit.append(['b', str(v)])
                elif isinstance(v, (int, float)):
                    uit.append(['n', str(int(v)) if float(v).is_integer() else str(v).replace('.', ',')])
                elif isinstance(v, (datetime.date, datetime.time, datetime.timedelta)):
                    uit.append(['d', str(v)])
                else:
                    uit.append(['s', str(v)])
            while uit and uit[-1] is None:
                uit.pop()
            cellen.append(uit)
        while cellen and not cellen[-1]:
            cellen.pop()
        bladen.append({'naam': ws.title, 'cellen': cellen})
    return {'bladen': bladen}


if __name__ == '__main__':
    wat, pad = sys.argv[1], sys.argv[2]
    if wat == 'maak':
        maak(pad, json.loads(sys.stdin.buffer.read().decode('utf8')))
    elif wat == 'lees':
        try:
            d = lees(pad)
        except Fout as e:
            sys.stderr.buffer.write(f'{e}\n'.encode('utf8'))
            sys.exit(3)
        sys.stdout.buffer.write(json.dumps(d, ensure_ascii=False).encode('utf8'))
    else:
        raise SystemExit('Kies maak of lees')
