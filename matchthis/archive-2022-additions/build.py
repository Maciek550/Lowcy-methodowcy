from pathlib import Path
import hashlib,json,re,sys
p=Path(__file__).parent
base,source,out=map(Path,sys.argv[1:]); before=base.read_bytes(); raw=source.read_bytes()
assert hashlib.sha256(before).hexdigest()=='6c7f2a1faab8bd1aaf74251b453902980d1a5263684e859a1058f42549ab720e','Zmieniono stronę, przerwano bez nadpisywania.'
assert hashlib.sha256(raw).hexdigest()=='225e6db4599a99d1f05a8c14e53d852063ff66a0651aa1740fe66686d2c7c01a','Zmieniono archiwum, przerwano bez nadpisywania.'
new=json.loads((p/'additions.json').read_text())
assert len(new)==5 and [len(a['rows']) for a in new.values()]==[41,44,50,23,45]
s=before.decode()
def inject(old,replacement):
 global s
 assert s.count(old)==1,old
 s=s.replace(old,replacement,1)
a='const mtSourceCatalog=Object.freeze({\n'
adds=''
for k,r in new.items():
 meta={'year':2022,'name':r['title'],'date':'05.11.2022' if k=='maver-2022' else '2022','type':'event' if k=='maver-2022' else 'sector','rounds':['Tura 1'],'sourcePlace':True}
 if k=='maver-2022':meta.update(venue='Kanał Żerański, Aleksandrów',days=['05.11.2022'],rankedOnly=True)
 adds+=' '+json.dumps(k)+':'+json.dumps(meta,ensure_ascii=False,separators=(',',':'))+',\n'
inject(a,a+adds)
inject(".filter(x=>x[1]).sort((a,b)=>a[1][3]-b[1][3]",".filter(x=>x[1]&&(!m.sourcePlace||x[1][0]!=null)).sort((a,b)=>a[1][3]-b[1][3]")
pre,s=s.split("function mtSrcRound(rows,m){",1)
post=None
s,post=s.split("function mtSrcRender(){",1)
inject("""<th title="Punkty sektorowe">Pkt. sekt.</th><th class="name-column">Zawodnik</th><th>Stan.</th>""","""<th title="'+(m.sourcePlace?'Miejsce w sektorze':'Punkty sektorowe')+'">'+(m.sourcePlace?'Miejsce':'Pkt. sekt.')+'</th><th class="name-column">Zawodnik</th><th>Stan.</th>""")
s=pre+"function mtSrcRound(rows,m){"+s+"function mtSrcRender(){"+post
inject('mtSrcFinal(d.rows,m):mtSrcRound(d.rows,m)','mtSrcFinal(m.rankedOnly?d.rows.filter(r=>r[0]!=null):d.rows,m):mtSrcRound(d.rows,m)')
pattern=r'(<script type="application/json" id="source">)([\s\S]*?)(</script>)'
m=re.search(pattern,raw.decode());assert m
old=json.loads(m[2]);assert not set(old)&set(new)
delta=json.dumps(new,ensure_ascii=False,separators=(',',':'))[1:-1]
content=m[2].rstrip()
assert content.endswith('}')
merged=content[:-1]+','+delta+'}'
assert json.loads(merged)==old|new
text=raw.decode()
out.mkdir(parents=True,exist_ok=True)
(out/'index.html').write_bytes(s.encode())
(out/'wyniki-archiwalne-2022-2023.html').write_bytes((text[:m.start(2)]+merged+text[m.end(2):]).encode())
diff=sum(x.stat().st_size for x in out.glob('*.html'))-len(before)-len(raw)
assert 0<diff<40000
print('NET_BYTES_LOCAL',diff)
