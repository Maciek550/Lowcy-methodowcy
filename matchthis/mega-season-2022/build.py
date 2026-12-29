from pathlib import Path
import hashlib,json,re,sys
p=Path(__file__).parent
base,source,out=map(Path,sys.argv[1:]); before=base.read_bytes(); raw=source.read_bytes()
assert hashlib.sha256(before).hexdigest()=='7429fe49327d8a75e18a2085bb2cc5f2123192457b9016035494012f8324e591','Zmieniono stronę, przerwano bez nadpisywania.'
assert hashlib.sha256(raw).hexdigest()=='b2bbeee6cc50ced42d676c8c2a11b88061618f7b88231ffd2ada752878241256','Zmieniono archiwum, przerwano bez nadpisywania.'
record=json.loads((p/'cycle.json').read_text())
assert len(record['rows'])==73 and [len(record['variants'][k]) for k in ('5','4')]==[73,72]
new={'sezon-2022':record}
s=before.decode()
def inject(old,replacement):
 global s
 assert s.count(old)==1,old
 s=s.replace(old,replacement,1)
a='const mtSourceCatalog=Object.freeze({\n'
meta={'year':2022,'name':record['title'],'date':'2022','type':'cycle','rounds':['Kobiałka 1','Kobiałka 2','Kobiałka 3','Wykrot 1','Wykrot 2','Aleksandrów 1','Aleksandrów 2','Aleksandrów 3'],'variants':True}
inject(a,a+' "sezon-2022":'+json.dumps(meta,ensure_ascii=False,separators=(',',':'))+',\n')
inject("const mtSourceLoaded=", "let mtSrcVariant='8';\nconst mtSourceLoaded=")
inject("const title=m.type==='cycle'?'Klasyfikacja cyklu · 4 z 6':'Klasyfikacja końcowa';","const title=m.type==='cycle'?'Klasyfikacja cyklu · '+(m.variants?mtSrcVariant+' z 8':'4 z 6'):'Klasyfikacja końcowa';")
inject("m.type==='cycle'?'CYKL · 4 Z 6'", "m.type==='cycle'?(m.variants?'KLASYFIKACJA CYKLU':'CYKL · 4 Z 6')")
inject("mtSrcFinal(m.rankedOnly?d.rows.filter(r=>r[0]!=null):d.rows,m)","mtSrcFinal(m.variants&&mtSrcVariant!=='8'?d.variants[mtSrcVariant].map(([i,rank,w,pts])=>[rank,d.rows[i][1],d.rows[i][2],w,pts,null]):m.rankedOnly?d.rows.filter(r=>r[0]!=null):d.rows,m)")
a="return head+nav+'<div class=\"result-view mt-src-result\">'+body+notes+'</div>';"
b="""const variants=m.variants&&final&&d?'<div class="sector-tools noprint"><div class="sector-choice" aria-label="Wariant klasyfikacji">'+[['8','Wszystkie 8'],['5','Najlepsze 5'],['4','Najlepsze 4']].map(([id,label])=>'<button type="button" class="'+(id===mtSrcVariant?'active':'')+'" aria-pressed="'+(id===mtSrcVariant)+'" data-source-variant="'+id+'">'+label+'</button>').join('')+'</div></div>':'';
 return head+nav+'<div class="result-view mt-src-result">'+variants+body+notes+'</div>';"""
inject(a,b)
inject("[data-source-sector],[data-source-back],[data-source-retry]","[data-source-sector],[data-source-back],[data-source-retry],[data-source-variant]")
inject("page='sourceResult';selectedId=key;expandedYear=m.year;", "page='sourceResult';selectedId=key;mtSrcVariant='8';expandedYear=m.year;")
inject(" if(b.dataset.sourceMode)resultMode=b.dataset.sourceMode;"," if(['8','5','4'].includes(b.dataset.sourceVariant)&&mtSourceCatalog[selectedId]?.variants)mtSrcVariant=b.dataset.sourceVariant;\n if(b.dataset.sourceMode)resultMode=b.dataset.sourceMode;")
pattern=r'(<script type="application/json" id="source">)([\s\S]*?)(</script>)'
m=re.search(pattern,raw.decode());assert m
old=json.loads(m[2]);assert not set(old)&set(new)
delta=json.dumps(new,ensure_ascii=False,separators=(',',':'))[1:-1]
content=m[2].rstrip()
assert content.endswith('}')
merged=content[:-1]+','+delta+'}'
assert json.loads(merged)==old|new
maver=json.loads(merged)['maver-2022']
assert sum(r[1]=='Marcin Tasmaniec' for r in maver['rows'])==1
assert sum(r[1]=='Wojciech Niewodana' for r in maver['rows'])==1
merged=merged.replace('"Marcin Tasmaniec"','"Marcin Tosnowiec"',1).replace('"Wojciech Niewodana"','"Wojciech Niewdana"',1)
after=json.loads(merged)
assert all(after[k]==v for k,v in old.items() if k!='maver-2022')

text=raw.decode()
out.mkdir(parents=True,exist_ok=True)
(out/'index.html').write_bytes(s.encode())
(out/'wyniki-archiwalne-2022-2023.html').write_bytes((text[:m.start(2)]+merged+text[m.end(2):]).encode())
diff=sum(x.stat().st_size for x in out.glob('*.html'))-len(before)-len(raw)
assert 0<diff<40000
print('NET_BYTES_LOCAL',diff)
