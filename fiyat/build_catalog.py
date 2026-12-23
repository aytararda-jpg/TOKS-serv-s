"""Build the TOKS FİYAT app from the supplied, macro-enabled sales workbook.

Only cell values are read. The workbook and its macros are never executed or edited.
Usage: python3 build_catalog.py /path/to/sales.xlsm
"""
import json
import sys
from pathlib import Path
from openpyxl import load_workbook

SOURCE = Path(sys.argv[1])
TEMPLATE = Path(__file__).with_name('template.html')
OUTPUT = Path(__file__).with_name('index.html')


def category(row):
    if row >= 276: return 'İşçilik dahil değişimler'
    if row >= 229: return 'Sarf ve diğer'
    if row >= 197: return 'Branda ve aksesuar'
    if row >= 182: return 'Çamurluk ve yük'
    if row >= 150: return 'Demir, profil ve sarf'
    if row >= 119: return 'Bağlantı ve aksesuar'
    if row >= 78: return 'Donanım ve profil'
    if row >= 68: return 'Taban ve reflektif'
    if row >= 49: return 'Kilit ve baba'
    if row >= 20: return 'Kapı ve menteşe'
    return 'Ray ve çatı'


def currency(note):
    note = str(note or '').upper()
    if 'EURO' in note: return 'EUR'
    if 'DOLAR' in note: return 'USD'
    return 'TRY'


sheet = load_workbook(SOURCE, read_only=True, data_only=True, keep_vba=True).active
items = []
for row_no, row in enumerate(sheet.iter_rows(values_only=True), 1):
    if row_no < 3: continue
    name = ' '.join(str(row[1] or '').split())
    price = row[3]
    if not name or name in ('BRANDA AKSESUARLARI', 'DEĞİŞİMLER İŞÇİLİK DAHİL SATIŞ FİYATLARI'):
        continue
    if not isinstance(price, (float, int)) or isinstance(price, bool):
        continue
    item = {
        'id': f'xlsm_{row_no}',
        'name': name,
        'unit': {'AD': 'ADET', 'MT': 'METRE', 'M2': 'M²', 'KİLO': 'KG'}.get(str(row[2] or '').strip(), str(row[2] or '').strip() or 'ADET'),
        'price': round(float(price), 6) if price > 0 else None,
        'currency': currency(row[4]),
        'category': category(row_no),
        'row': row_no,
        'note': str(row[4] or '').strip(),
    }
    items.append(item)

# JSON inside a script element must not be able to close the element.
blob = json.dumps(items, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
html = TEMPLATE.read_text().replace('/*__CATALOG__*/', blob)
OUTPUT.write_text(html)
print(f'{len(items)} items, {sum(x["price"] is not None for x in items)} priced -> {OUTPUT}')
