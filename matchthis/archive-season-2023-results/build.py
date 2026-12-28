from pathlib import Path
import hashlib,json,sys
m=Path(__file__).parent
before=Path(sys.argv[1]).read_bytes()
old_html=Path(sys.argv[2]).read_bytes()
out=Path(sys.argv[3]);out.mkdir(parents=True,exist_ok=True)
assert hashlib.sha256(before).hexdigest()==(m/'baseline.txt').read_text().split()[0]
assert hashlib.sha256(old_html).hexdigest()==(m/'baseline.txt').read_text().split()[1]
anchor=b' href="/wyniki-archiwalne-2022-2023.html?zawody=mega-2023">'
assert before.count(anchor)==1
p=before.index(b'</p>',before.index(anchor))+4
links=''.join('<p><a class="btn small secondary" href="/wyniki-archiwalne-2022-2023.html?zawody='+key+'">'+label+'</a></p>' for key,label in [
 ('sezon-2023','MEGA Match This CUP 2023 · klasyfikacja sezonu'),('splawik-2023','Spławik 2023 · wyniki sektorowe')]).encode()
new=before[:p]+links+before[p:]
(out/'index.html').write_bytes(new)
a=old_html.split(b'<script type="application/json" id="source">',1)[1].split(b'</script>',1)[0]
db=json.loads(a)
assert {k:len(e['rows']) for k,e in db.items()}=={'x-puchar-2022':64,'mega-2022':42,'mega-2023':45}
rows=[]
for line in (m/'sp23.tsv').read_text().splitlines():
 s,peg,name,w,p=line.split('\t')
 rows.append([None,name,[[s,int(peg),int(w),int(p),None]],None,None,None])
assert len(rows)==27 and sum(x[2][0][2] for x in rows)==146800
assert len({x[2][0][1] for x in rows})==27
db['splawik-2023']={'title':'Spławik 2023 · wyniki sektorowe','date':'2023','venue':'','note':'27 wyników w sektorach A–C. Brak daty dziennej, łowiska i klasyfikacji końcowej na kartach. Miejsca są sektorowe.','onlyRounds':True,'rows':rows}
season=json.loads((m/'season.json').read_text())
assert len(season['rows'])==84 and [x[0] for x in season['rows']]==list(range(1,85))
assert all(len(x[2])==6 for x in season['rows'])
assert len(season['season'])==6
db['sezon-2023']=season
page=(m/'extended.template.html').read_text()
assert page.count('@@ROWS@@')==1
data=json.dumps(db,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
(out/'wyniki-archiwalne-2022-2023.html').write_text(page.replace('@@ROWS@@',data))
bytes_added=sum(p.stat().st_size for p in out.glob('*.html'))-len(before)-len(old_html)
assert 0<bytes_added<20000
print('NET_BYTES_LOCAL',bytes_added)
