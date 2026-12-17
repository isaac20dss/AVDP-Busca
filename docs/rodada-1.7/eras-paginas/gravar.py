"""Grava a coluna page dos parágrafos das Eras a partir de paginas.csv. Uso: gravar.py {db} {csv}"""
import csv, sqlite3, sys
db, src = sys.argv[1:3]
rows = list(csv.DictReader(open(src, encoding='utf-8')))
c = sqlite3.connect(db)
with c:
    for r in rows:
        c.execute("""update msg_paragraphs set page = ? where id = ? and variant_id in
                     (select id from msg_variants where source = 'livro')""", (int(r['pagina']), int(r['paragrafo_id'])))
n = c.execute("""select count(*), sum(page > 0) from msg_paragraphs p join msg_variants v on v.id = p.variant_id
                 where v.source = 'livro'""").fetchone()
print('paragrafos das Eras', n[0], 'com pagina', n[1])
print(c.execute('pragma integrity_check').fetchone()[0])
