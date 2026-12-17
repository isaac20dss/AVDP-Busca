"""Casa cada parágrafo das Eras (source 'livro') com a página impressa do PDF do livro.
Só lê o banco; grava o resultado em paginas.csv. Uso: python -I -X utf8 casar.py {pdf} {db} {saida.csv}"""
import csv, re, sqlite3, subprocess, sys, unicodedata

pdf, db, out = sys.argv[1:4]

def norm(s):
    s = unicodedata.normalize('NFKD', s.lower())
    return ''.join(ch for ch in s if ch.isalnum() and not unicodedata.combining(ch))

raw = subprocess.run(['pdftotext', '-enc', 'UTF-8', '-layout', pdf, '-'], capture_output=True).stdout.decode('utf-8', 'replace')
pages = raw.split('\f')
stream, starts, printed = [], [], []
pos = 0
for i, pg in enumerate(pages, 1):
    lines = [l for l in pg.splitlines() if l.strip()]
    num = None
    if lines:
        h = lines[0].strip()
        m = re.match(r'^(\d{1,3})\s{2,}\S', h) or re.search(r'\S\s{2,}(\d{1,3})$', h)
        if m and h.upper() == h:  # cabeçalho corrido em maiúsculas com o número
            num = int(m.group(1)); lines = lines[1:]
    printed.append(num)
    t = norm(' '.join(lines))
    starts.append(pos); stream.append(t); pos += len(t)
big = ''.join(stream)

# página impressa: a do cabeçalho; sem cabeçalho (início de capítulo), deduz pelo vizinho
offs = [i + 1 - p for i, p in enumerate(printed) if p]
off = max(set(offs), key=offs.count)
def page_at(k):
    lo, hi = 0, len(starts) - 1
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if starts[mid] <= k: lo = mid
        else: hi = mid - 1
    return printed[lo] if printed[lo] else (lo + 1 - off), lo + 1

c = sqlite3.connect('file:' + db + '?mode=ro', uri=True)
rows = c.execute("""select p.id, g.code, p.num, p.seq, p.text from msg_paragraphs p
  join msg_variants v on v.id = p.variant_id join msg_groups g on g.id = v.group_id
  where v.source = 'livro' order by g.code, p.seq""").fetchall()

cur, res, miss = 0, [], 0
for pid, code, num, seq, text in rows:
    n = norm(text)
    hit = -1
    for a, L in ((0, 60), (0, 35), (20, 40), (40, 40), (0, 20)):
        key = n[a:a + L]
        if len(key) < 12: continue
        k = big.find(key, cur, cur + 400000)
        if k >= 0: hit = k - a; break
    if hit < 0:
        res.append((pid, code, num, seq, '', '', 'SEM', text[:70])); miss += 1; continue
    pg, idx = page_at(max(hit, 0))
    cur = max(cur, hit + 1)
    res.append((pid, code, num, seq, pg, idx, 'ok', text[:70]))

# sem casamento: herda a página do parágrafo anterior (título, versículo curto)
last = None
for i, r in enumerate(res):
    if r[6] == 'SEM' and last is not None:
        res[i] = r[:4] + (last, '', 'herdou') + r[7:]
    elif r[4] != '':
        last = r[4]

with open(out, 'w', newline='', encoding='utf-8') as f:
    w = csv.writer(f); w.writerow(['paragrafo_id', 'codigo', 'num', 'seq', 'pagina', 'pagina_pdf', 'como', 'inicio'])
    w.writerows(res)
from collections import Counter
print('paragrafos', len(rows), 'sem casamento', miss, Counter(r[6] for r in res), 'offset pdf-impressa', off)
for code in sorted({r[1] for r in res}):
    ps = [r[4] for r in res if r[1] == code and r[4] != '']
    print(code, 'pág.', min(ps), '-', max(ps), 'crescente' if ps == sorted(ps) else 'FORA DE ORDEM')
