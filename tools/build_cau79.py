# Sinh cau79.js (79 câu tiếng Anh giao tiếp, bài 4-5) từ file Excel trong vault:
#   tai-lieu/79CAU_AV.xlsx
# Sheet1: dòng "BÀI 4" rồi bảng STT | TIẾNG ANH | TIẾNG VIỆT (câu 1-37), dòng "BÀI 5" rồi câu 38-79.
# File chỉ có câu và nghĩa, không có phiên âm hay câu ví dụ (giống phần 96 câu).
# Chạy: python -I tools/build_cau79.py "<đường dẫn file xlsx>"
import json, re, sys, zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

NS = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
REL = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id'

def read_rows(path):
    z = zipfile.ZipFile(path)
    ss = []
    if 'xl/sharedStrings.xml' in z.namelist():
        for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('m:si', NS):
            ss.append(''.join(t.text or '' for t in si.iter('{%s}t' % NS['m'])))
    rels = {r.get('Id'): r.get('Target') for r in ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))}
    sh = ET.fromstring(z.read('xl/workbook.xml')).find('m:sheets', NS)[0]
    target = 'xl/' + rels[sh.get(REL)].lstrip('/').replace('xl/', '')
    rows = []
    for row in ET.fromstring(z.read(target)).iter('{%s}row' % NS['m']):
        vals = {}
        for c in row.findall('m:c', NS):
            col = 0
            for ch in re.match(r'[A-Z]+', c.get('r')).group():
                col = col * 26 + ord(ch) - 64
            v = c.find('m:v', NS)
            if c.get('t') == 's' and v is not None: val = ss[int(v.text)]
            elif c.get('t') == 'inlineStr': val = ''.join(x.text or '' for x in c.iter('{%s}t' % NS['m']))
            else: val = v.text if v is not None else None
            vals[col - 1] = val
        rows.append([vals.get(i) for i in range(3)])
    return rows

def tidy(s):
    s = re.sub(r'\s+', ' ', s).strip()
    return re.sub(r'\s+([?!.,])', r'\1', s)  # "How do you know ?" -> "How do you know?"

src = Path(sys.argv[1])
items, lesson = {}, 0
for a, b, c in read_rows(src):
    a = (a or '').strip()
    m = re.match(r'BÀI\s*(\d+)', a.upper())
    if m: lesson = int(m.group(1)); continue
    if a.isdigit() and b and c:
        items[int(a)] = [tidy(b), tidy(c), lesson]
assert sorted(items) == list(range(1, 80)), sorted(items)
assert [items[k][2] for k in (1, 37, 38, 79)] == [4, 4, 5, 5]

# Lỗi gõ trong file, sửa để máy chấm đúng khi nói (máy nhận giọng nói sẽ nghe ra chữ đúng chính tả)
FIX = {
    1: ('It,s dangerous to run indoors', "It's dangerous to run indoors"),
    31: ('Would you mind if I I took this chair?', 'Would you mind if I took this chair?'),
    37: ('Everyone is here expect you', 'Everyone is here except you'),
    40: ("No, It's not taken", "No, it's not taken"),
    64: ('You look so beatiful', 'You look so beautiful'),
}
for no, (old, new) in FIX.items():
    assert items[no][0] == old, (no, items[no][0])
    items[no][0] = new

en = [items[k][0] for k in range(1, 80)]
assert len({s.lower().rstrip('?!. ') for s in en}) == 79, 'trùng câu'
rows = [[items[k][0], '', items[k][1], '', '', items[k][2]] for k in range(1, 80)]
out = Path(__file__).resolve().parent.parent / 'cau79.js'
body = ',\n'.join(json.dumps(r, ensure_ascii=False) for r in rows)
out.write_text(
    f'/* 79 câu tiếng Anh giao tiếp (bài 4-5), sinh tự động từ tai-lieu/{src.name} trong vault (tools/build_cau79.py).\n'
    f'   [câu, phiên âm (trống), nghĩa, ví dụ (trống), dịch ví dụ (trống), bài trong file] */\n'
    f'const CAU79 = [{body}];\n', encoding='utf-8')
print('saved', len(rows), out)
