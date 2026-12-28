from pathlib import Path
import hashlib,json,sys
m=Path(__file__).parent
before=Path(sys.argv[1]).read_bytes()
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
assert hashlib.sha256(before).hexdigest()=='cccbb9c0aa38d06ca06501d1915b2afca508b3160c89734b93c4de9383a9ed3f','Live MatchThis index differs; do not overwrite'
anchor=b' href="/maver-day-2024.html">MAVER DAY 2024'
assert before.count(anchor)==1
p=before.index(b'</p>',before.index(anchor))+4
link='<p><a class="btn small secondary" href="/xi-puchar-matchthis-2023.html">XI Puchar MatchThis · 25–26.11.2023</a></p>'.encode()
area=b'aria-label="Archiwum '+ 'źródłowe 2024'.encode()+b'"><h2>Archiwum '+ 'źródłowe 2024'.encode()+b'</h2>'
assert before.count(area)==1
new=(before[:p]+link+before[p:]).replace(area,'aria-label="Archiwum źródłowe 2023–2024"><h2>Archiwum źródłowe 2023–2024</h2>'.encode())
assert new.count(b'/xi-puchar-matchthis-2023.html')==1
(out/'index.html').write_bytes(new)
rows=json.loads((m/'xi-puchar.json').read_text())
assert len(rows)==63 and all(r[0]==i and r[12]==r[4]+(r[8] or 0) and r[11]==r[5]+(r[9] or r[10]) for i,r in enumerate(rows,1))
assert sum(r[12] for r in rows)==789600 and sum(r[7] is not None for r in rows)==60
page=(m/'xi-puchar.template.html').read_text()
assert page.count('@@ROWS@@')==1
data=json.dumps(rows,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
(out/'xi-puchar-matchthis-2023.html').write_text(page.replace('@@ROWS@@',data))
bytes_added=sum(p.stat().st_size for p in out.glob('*.html'))-len(before)
assert 0<bytes_added<20000
print('NET_BYTES_LOCAL',bytes_added)
