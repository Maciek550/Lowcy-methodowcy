from pathlib import Path
import hashlib,json,re,sys
p=Path(__file__).parent
base,source,out=map(Path,sys.argv[1:]);before=base.read_bytes();raw=source.read_bytes()
assert hashlib.sha256(before).hexdigest()=='3662d4e174bb1d75dc04890eb8d2b2306560def338154895992843648453987f','Strona zmieniła się od pobrania. Przerwano.'
assert hashlib.sha256(raw).hexdigest()=='1df5e090d887b21d6e7a31c6a070c22821ecf707892be6a1d988cc520a2e9c88','Archiwum się zmieniło. Przerwano.'
new=json.loads((p/'data.json').read_text());cards=json.loads((p/'cards.json').read_text())
assert len(new)==len(cards)==8 and set(new)==set(cards)
assert [len(x['rows']) for x in new.values()]==[58,37,41,35,53,30,28,71]
s=before.decode()
def inject(old,replacement):
 global s
 assert s.count(old)==1,old
 s=s.replace(old,replacement,1)
a='const mtSourceCatalog=Object.freeze({\n'
inject(a,a+''.join(' '+json.dumps(k)+':'+json.dumps(v,ensure_ascii=False,separators=(',',':'))+',\n' for k,v in cards.items()))
inject("(!m.sourcePlace||x[1][0]!=null)", "(!m.sourcePlace||x[1][0]!=null)&&(!m.omitEmptyRound||x[1][2]!=null||x[1][3]!=null)")
inject("m.variants&&mtSrcVariant!=='8'?", "m.variants&&mtSrcVariant!==(m.defaultVariant||'8')?")
inject("mtSrcVariant='8';expandedYear=m.year", "mtSrcVariant=m.defaultVariant||'8';expandedYear=m.year")
inject("[['8','Wszystkie 8'],['5','Najlepsze 5'],['4','Najlepsze 4']].map", "(m.variantChoices||[['8','Wszystkie 8'],['5','Najlepsze 5'],['4','Najlepsze 4']]).map")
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
