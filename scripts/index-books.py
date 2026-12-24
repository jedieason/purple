"""Build the local search index from OCR and link selected rules to the relevant scans."""
import json
import sqlite3
import subprocess
from pathlib import Path

docs = sorted(Path('參考書籍').glob('*.pdf'))
# Canonical editions in this private seven-file collection. Duplicate editions
# are searchable but never substituted when following a page reference.
editions = dict(A=1, B=3, C=4, D=6, E=5)
if len(docs) != 7:
    raise ValueError("請先確認七份 PDF 及其排序，避免不同版本的頁碼混用。")
out = Path("本機資料庫")
out.mkdir(exist_ok=True)
records = json.loads(subprocess.check_output(['node', 'scripts/rule-index.js']))
db = sqlite3.connect(out / '書籍與判斷.sqlite')
db.executescript("""
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS pages (
  id INTEGER PRIMARY KEY, book TEXT, pdf_page INTEGER, ocr TEXT, UNIQUE(book,pdf_page)
);
CREATE VIRTUAL TABLE IF NOT EXISTS search USING fts5(ocr,content='pages', tokenize='trigram');
CREATE TABLE IF NOT EXISTS rules (
  id TEXT PRIMARY KEY, category TEXT NOT NULL, condition TEXT NOT NULL, summary TEXT NOT NULL, ref TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS rule_pages (
  rule_id TEXT REFERENCES rules(id), page_id INTEGER REFERENCES pages(id), PRIMARY KEY(rule_id,page_id)
);
CREATE VIEW IF NOT EXISTS evidence AS
  SELECT r.*, p.book, p.pdf_page, p.ocr FROM rules r
  JOIN rule_pages l ON l.rule_id = r.id JOIN pages p ON p.id = l.page_id;
""")
with db:
    db.execute("DELETE FROM rule_pages")
    db.execute("DELETE FROM rules")
    db.execute("DELETE FROM pages")
    for txt in sorted(Path("tmp/pdfs").glob('*.txt')):
        i, j = map(int,txt.stem.split('-'))
        db.execute('INSERT INTO pages VALUES(?,?,?,?)', (i*1000+j, docs[i].name, j, txt.read_text()))
    if db.execute('SELECT COUNT(*) FROM pages').fetchone()[0] != 2421:
        raise ValueError('掃描頁數不完整')
    db.execute("INSERT INTO search(search) VALUES ('rebuild')")
    for item in records:
        db.execute('INSERT INTO rules VALUES(:id,:category,:condition,:summary,:ref)', item)
        ref = item['ref']
        edges = list(map(int,ref[1:].split('–')))
        for page in range(edges[0], edges[-1]+1):
            db.execute('INSERT INTO rule_pages VALUES(?,?)', (item['id'], editions[ref[0]]*1000+page))
print(db.execute('SELECT book,count(*),sum(length(ocr)) FROM pages GROUP BY book').fetchall())
print(db.execute('SELECT category,count(*) FROM rules GROUP BY category').fetchall())
print(db.execute('SELECT count(*) FROM evidence').fetchone())
print(db.execute('PRAGMA integrity_check').fetchone())
