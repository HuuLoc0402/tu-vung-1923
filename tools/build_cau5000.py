# Sinh cau5000.js (các phần câu giao tiếp, bài 6-17) từ file Excel trong vault:
#   tai-lieu/5000 câu AV giao tiếp.xlsx
# Mỗi sheet là một phần (vd "bài 6,7 (84câu)"): dòng "BÀI 6" rồi bảng STT | TIẾNG ANH | TIẾNG VIỆT, dòng "BÀI 7" rồi bảng tiếp.
# Mỗi sheet thành một phần riêng trong app, đúng thứ tự sheet và thứ tự câu trong file.
# Chạy: python -I tools/build_cau5000.py "<đường dẫn file xlsx>"
import json, re, sys, zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

NS = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
REL = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id'

def read_sheets(path):
    z = zipfile.ZipFile(path)
    ss = []
    if 'xl/sharedStrings.xml' in z.namelist():
        for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('m:si', NS):
            ss.append(''.join(t.text or '' for t in si.iter('{%s}t' % NS['m'])))
    rels = {r.get('Id'): r.get('Target') for r in ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))}
    out = []
    for sh in ET.fromstring(z.read('xl/workbook.xml')).find('m:sheets', NS):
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
        out.append((sh.get('name'), rows))
    return out

def tidy(s):
    s = re.sub(r'\s+', ' ', s).strip()
    return re.sub(r'\s+([?!.,])', r'\1', s)  # "Are you hungry ?" -> "Are you hungry?"

# Lỗi gõ trong file: (sheet thứ mấy, STT) -> (chữ trong file, chữ sửa). Sửa để máy chấm đúng khi nói và khi gõ.
FIX_EN = {
    (1, 83): ("Don't forget to practice everyday", "Don't forget to practice every day"),
    (2, 33): ("I'm very busy with with my work and I don't like cooking", "I'm very busy with my work and I don't like cooking"),
    (2, 37): ("Here's is my email address", "Here's my email address"),
    (2, 39): ('Do you like coffe?', 'Do you like coffee?'),
    (4, 63): ('My best friends is John', 'My best friend is John'),
    (5, 14): ('I were looking for some pants for my husband', 'I was looking for some pants for my husband'),
    (5, 28): ('What do you usually do on yoủ birthday?', 'What do you usually do on your birthday?'),
    (5, 33): ('I have living room, a kitchen and two bedrooms', 'I have a living room, a kitchen and two bedrooms'),
}
# Nghĩa tiếng Việt gõ sai hoặc dịch lệch câu tiếng Anh (người học nhìn nghĩa để nói, lệch là nói đúng vẫn bị chấm sai)
FIX_VI = {
    (1, 21): ('Tôi không tưởng dự báo thời tiết, nó thường sai', 'Tôi không tin tưởng dự báo thời tiết, nó thường sai'),
    (2, 3): ('Hôm nay là thứ mấy?', 'Hôm nay là ngày mấy?'),
    (3, 20): ('Bạn thích làm gì trong thời gian rãnh rỗi của bạn?', 'Bạn thích làm gì trong thời gian rảnh rỗi của bạn?'),
    (3, 45): ('Tôi muốn gặp bạn của tôi', 'Tôi muốn bạn gặp bạn của tôi'),
    (4, 41): ('Thích uống yêu thích của bạn là gì?', 'Thức uống yêu thích của bạn là gì?'),
    (4, 67): ('nó màu đỏ', 'Nó màu đỏ'),
    (6, 2): ('Tôi đã mất bình tính', 'Tôi đã mất bình tĩnh'),
}

src = Path(sys.argv[1])
parts = []
for si, (name, rows) in enumerate(read_sheets(src), 1):
    items, lesson = {}, 0
    for a, b, c in rows:
        a = (a or '').strip()
        m = re.match(r'BÀI\s*(\d+)', a.upper())
        if m: lesson = int(m.group(1)); continue
        if a.isdigit() and b and c:
            assert int(a) not in items, (name, a)
            items[int(a)] = [tidy(b), tidy(c), lesson]
    n = len(items)
    assert sorted(items) == list(range(1, n + 1)), (name, sorted(items))
    want = re.search(r'\((\d+)\s*câu\)', name)
    assert want and int(want.group(1)) == n, (name, n)  # số câu ghi ở tên sheet phải khớp
    for (s, no), (old, new) in FIX_EN.items():
        if s == si: assert items[no][0] == old, (name, no, items[no][0]); items[no][0] = new
    for (s, no), (old, new) in FIX_VI.items():
        if s == si: assert items[no][1] == old, (name, no, items[no][1]); items[no][1] = new
    lessons = sorted({v[2] for v in items.values()})
    parts.append({'lessons': lessons, 'items': [[items[k][0], '', items[k][1], '', '', items[k][2]] for k in range(1, n + 1)]})

allen = [r[0].lower().rstrip('?!. ') for p in parts for r in p['items']]
assert len(set(allen)) == len(allen), 'trùng câu'
out = Path(__file__).resolve().parent.parent / 'cau5000.js'
body = ',\n'.join('{ lessons: %s, items: [\n%s] }' % (json.dumps(p['lessons']), ',\n'.join(json.dumps(r, ensure_ascii=False) for r in p['items'])) for p in parts)
out.write_text(
    f'/* Câu tiếng Anh giao tiếp bài {parts[0]["lessons"][0]}-{parts[-1]["lessons"][-1]}, sinh tự động từ tai-lieu/{src.name} trong vault (tools/build_cau5000.py).\n'
    f'   Mỗi sheet của file là một phần. items: [câu, phiên âm (trống), nghĩa, ví dụ (trống), dịch ví dụ (trống), bài trong file] */\n'
    f'const CAU5000 = [\n{body}];\n', encoding='utf-8')
print('saved', [(p['lessons'], len(p['items'])) for p in parts], out)
