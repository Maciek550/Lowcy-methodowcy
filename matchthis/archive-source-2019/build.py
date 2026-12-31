from pathlib import Path
import hashlib,json,re,sys
p=Path(__file__).parent
base,source,out=map(Path,sys.argv[1:]);before=base.read_bytes();raw=source.read_bytes()
assert hashlib.sha256(before).hexdigest()=='d5a3615352c9d8e1041a1ca05b1dd15fd642ed5d7e760f81038cd5a1f9c2ba01','Strona zmieniła się od pobrania. Przerwano.'
assert hashlib.sha256(raw).hexdigest()=='cbb6442747cb3e2b88abd43f3f19cddc11163c109ba181b19c17415c5f0e1e4f','Archiwum się zmieniło. Przerwano.'
new=json.loads((p/'data.json').read_text());cards=json.loads((p/'cards.json').read_text())
assert len(new)==len(cards)==5 and set(new)==set(cards)
assert [len(x['rows']) for x in new.values()]==[34,6,39,82,62]
assert all(x['year']==2019 for x in cards.values())
s=before.decode()
def inject(old,replacement):
 global s
 assert s.count(old)==1,old
 s=s.replace(old,replacement,1)
a='const mtSourceCatalog=Object.freeze({\n'
inject(a,a+''.join(' '+json.dumps(k)+':'+json.dumps(v,ensure_ascii=False,separators=(',',':'))+',\n' for k,v in cards.items()))
inject("const canSectors=m.type!=='cycle';", "const canSectors=m.type!=='cycle'&&!m.team;") if "const canSectors=m.type!=='cycle';" in s else inject("canSectors=m.type!=='cycle';", "canSectors=m.type!=='cycle'&&!m.team;")
inject("mtSourceCatalog[selectedId]?.type==='cycle'?'round':'sectors'", "(mtSourceCatalog[selectedId]?.type==='cycle'||mtSourceCatalog[selectedId]?.team)?'round':'sectors'")
inject("<th>M.</th><th>Zawodnik</th>'+col+", "<th>M.</th><th>'+ (m.team?'Drużyna':'Zawodnik') +'</th>'+col+")
inject(".sort((a,b)=>a[1][3]-b[1][3]||(b[1][2]??-1)-(a[1][2]??-1)||a[0].localeCompare(b[0],'pl'));", ".sort((a,b)=>(m.year===2019?((a[1][3]??Infinity)-(b[1][3]??Infinity)):a[1][3]-b[1][3])||(b[1][2]??-1)-(a[1][2]??-1)||a[0].localeCompare(b[0],'pl'));")
inject("const group=(rows,sector)=>'<div", "const group=(rows,sector)=>m.team?'<div class=\"tablewrap\"><table class=\"match-results sector-result\"><thead><tr><th>Pkty</th><th class=\"name-column\">Drużyna</th><th>Waga (g)</th></tr></thead><tbody>'+rows.map(([n,x])=>'<tr class=\"'+podiumClass(x[3])+'\"><td class=\"points-cell\">'+mtSrcNum(x[3])+'</td><td class=\"name-cell\">'+safeName(n)+'</td><td class=\"weight weight-value\">'+mtSrcWt(x[2])+'</td></tr>').join('')+'</tbody></table></div>':'<div")
pattern=r'(<script type="application/json" id="source">)([\s\S]*?)(</script>)'
text=raw.decode();m=re.search(pattern,text);assert m
old=json.loads(m[2]);assert not set(old)&set(new)
z=m[2].rstrip();assert z.endswith('}')
merged=z[:-1]+','+json.dumps(new,ensure_ascii=False,separators=(',',':'))[1:-1]+'}'
assert json.loads(merged)==old|new
out.mkdir(parents=True,exist_ok=True)
(out/'index.html').write_bytes(s.encode())
(out/'wyniki-archiwalne-2022-2023.html').write_bytes((text[:m.start(2)]+merged+text[m.end(2):]).encode())
diff=sum(x.stat().st_size for x in out.glob('*.html'))-len(before)-len(raw)
assert 0<diff<75000
print('NET_BYTES_LOCAL',diff)
