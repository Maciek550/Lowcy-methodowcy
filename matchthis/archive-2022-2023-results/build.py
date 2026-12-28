from pathlib import Path
import hashlib,json,sys
m=Path(__file__).parent
before=Path(sys.argv[1]).read_bytes()
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
assert hashlib.sha256(before).hexdigest()=='6c026e7fa8bd5156c6ce8c2e82a5e0c3f29048909f889101568316d785095f56','Live index differs; stopped safely'
anchor=b' href="/xi-puchar-matchthis-2023.html">'
assert before.count(anchor)==1
p=before.index(b'</p>',before.index(anchor))+4
links=''.join('<p><a class="btn small secondary" href="/wyniki-archiwalne-2022-2023.html?zawody='+key+'">'+label+'</a></p>' for key,label in [
 ('x-puchar-2022','X Puchar MatchThis · 26–27.11.2022'),('mega-2022','Finał MEGA Match This CUP 2022'),('mega-2023','Finał MEGA Match This CUP · 11–12.11.2023')]).encode()
old='Archiwum źródłowe 2023–2024'.encode()
assert before.count(old)==2
new=(before[:p]+links+before[p:]).replace(old,'Archiwum źródłowe 2022–2024'.encode())
assert new.count(b'/wyniki-archiwalne-2022-2023.html?zawody=')==3
(out/'index.html').write_bytes(new)
db=json.loads((m/'archive.json').read_text())
assert {k:len(e['rows']) for k,e in db.items()}=={'x-puchar-2022':64,'mega-2022':42,'mega-2023':45}
for e in db.values():
 for rank,name,t,w,p,diff in e['rows']:
  assert sum(r[3] for r in t)==p
  if w is not None:assert sum(r[2] or 0 for r in t)==(diff if diff is not None else w)
assert sum(r[0] is None for r in db['mega-2023']['rows'])==27
assert sum(r[-1] is not None for r in db['mega-2023']['rows'])==3
page=(m/'archive.template.html').read_text()
assert page.count('@@ROWS@@')==1
data=json.dumps(db,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
(out/'wyniki-archiwalne-2022-2023.html').write_text(page.replace('@@ROWS@@',data))
bytes_added=sum(p.stat().st_size for p in out.glob('*.html'))-len(before)
assert 0<bytes_added<32000
print('NET_BYTES_LOCAL',bytes_added)
