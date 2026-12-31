from pathlib import Path
import hashlib,json,re,sys
p=Path(__file__).parent
base,source,out=map(Path,sys.argv[1:]);before=base.read_bytes();raw=source.read_bytes()
assert hashlib.sha256(before).hexdigest()=='19eeba3896fbf489cb70ea4e694b3db9b26b517cc7aceaf2af73e42cb004cdcf'
assert hashlib.sha256(raw).hexdigest()=='6540eda067d04c323c655885b8451d9d9b86b70102d78cc530a0566ff0814899'
new=json.loads((p/'data.json').read_text());cards=json.loads((p/'cards.json').read_text())
assert len(new)==len(cards)==1 and set(new)==set(cards)
assert len(new['matchthis-canal-2015']['rows'])==60
s=before.decode()
def rep(a,b):
 global s
 assert s.count(a)==1,(a[:120],s.count(a))
 s=s.replace(a,b,1)
a='const mtSourceCatalog=Object.freeze({\n'
rep(a,a+''.join(' '+json.dumps(k)+':'+json.dumps(v,ensure_ascii=False,separators=(',',':'))+',\n' for k,v in cards.items()))
# This competition uses source fish points only, not grams or sector points.
rep(" const sectors=[...new Set(list.map(x=>x[1][0]).filter(Boolean))].sort();"," if(m.fishPoints)list.sort((a,b)=>a[1][0].localeCompare(b[1][0])||a[1][3]-b[1][3]||b[1][5]-a[1][5]);\n const sectors=[...new Set(list.map(x=>x[1][0]).filter(Boolean))].sort();")
rep("const group=(rows,sector)=>m.team?",'''const group=(rows,sector)=>m.fishPoints?'<div class="tablewrap"><table class="match-results '+(sector?'sector-result':'round-result')+'"><thead><tr>'+(sector?'':'<th>Sektor</th>')+'<th>Miejsce</th><th class="name-column">Zawodnik</th><th>Pkt za ryby</th></tr></thead><tbody>'+rows.map(([n,x])=>'<tr class="'+(sector?podiumClass(x[3]):'')+'">'+(sector?'':'<td class="sector-cell">'+safeName(x[0])+'</td>')+'<td class="points-cell">'+mtSrcNum(x[3])+'</td><td class="name-cell">'+safeName(n)+(x[4]?' <small title="'+escapeHtml(x[4])+'">†</small>':'')+'</td><td class="weight weight-value">'+weightText(x[5])+'</td></tr>').join('')+'</tbody></table></div>':m.team?''')
rep('''<h3 class="sector-title">Sektor '+safeName(s)+'</h3>''','''<h3 class="sector-title">Sektor '+safeName(s)+(m.fishPoints?(s==='E'?' · Młodzież':' · Seniorzy'):'')+'</h3>''')
rep("safeName(d.note||'Wyniki według protokołu.')+'</p>'+",'''safeName(d.note||'Wyniki według protokołu.')+'</p>'+(m.fishPoints&&d.source&&d.report?'<p class="sub"><a href="'+escapeHtml(d.source)+'" target="_blank" rel="noopener">Dokument wyników</a> · <a href="'+escapeHtml(d.report)+'" target="_blank" rel="noopener">Relacja z zawodów</a></p>':'')+''')
text=raw.decode();m=re.search(r'(<script type="application/json" id="source">)([\s\S]*?)(</script>)',text);assert m
old=json.loads(m[2]);assert not set(old)&set(new)
z=m[2].rstrip();assert z.endswith('}')
merged=z[:-1]+','+json.dumps(new,ensure_ascii=False,separators=(',',':'))[1:-1]+'}'
assert json.loads(merged)==old|new
out.mkdir(parents=True,exist_ok=True)
(out/'index.html').write_bytes(s.encode());(out/'wyniki-archiwalne-2022-2023.html').write_bytes((text[:m.start(2)]+merged+text[m.end(2):]).encode())
diff=sum(x.stat().st_size for x in out.glob('*.html'))-len(before)-len(raw);assert 0<diff<12000
print('NET_BYTES_LOCAL',diff)
