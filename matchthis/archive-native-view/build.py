from pathlib import Path
import hashlib,sys,re
p=Path(sys.argv[1]);out=Path(sys.argv[2]);m=Path(__file__).parent
before=p.read_bytes()
assert hashlib.sha256(before).hexdigest()=='6c812d464c83460cde88771f83086bcc35f65d2c825a5805b40f586a801f2530','Live viewer changed; stop without overwriting'
s=before.decode()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b)
rep('function archivedYearEntries(){',(m/'native.js').read_text()+'\nfunction archivedYearEntries(){')
rep('const ys=new Set([2025,2026]);','const ys=new Set([2025,2026,...Object.values(mtSourceCatalog).map(x=>x.year)]);')
rep("const allowedPages=['home','archive','cycles'","const allowedPages=['home','archive','sourceResult','cycles'")
rep('  if(!cycles.length&&!others.length){',"""  const src=mtSrcFoldersFor(year),srcCycles=src.filter(([,r])=>r.type==='cycle'||r.type==='final'),srcEvents=src.filter(([,r])=>r.type!=='cycle'&&r.type!=='final');
  if(srcCycles.length)html+='<div class="year-group-title">CYKLE I FINAŁY</div><div class="year-entries">'+mtSrcLinks(srcCycles)+'</div>';
  if(srcEvents.length)html+='<div class="year-group-title">ZAWODY NIEZALEŻNE</div><div class="year-entries">'+mtSrcLinks(srcEvents)+'</div>';
  if(!cycles.length&&!others.length&&!src.length){""")
rep("${cycles.length} ${cycles.length===1?'cykl':'cykli'} · ${events.length} ${events.length===1?'zawody':'zawodów/finałów'}", "${cycles.length+src.filter(([,r])=>r.type==='cycle').length} ${cycles.length+src.filter(([,r])=>r.type==='cycle').length===1?'cykl':'cykli'} · ${events.length+src.filter(([,r])=>r.type!=='cycle').length} ${events.length+src.filter(([,r])=>r.type!=='cycle').length===1?'zawody':'zawodów/finałów'}")
prefix=s.index('function renderArchive(){')
suffix=s.index('function render(){',prefix)
archive=s[prefix:suffix]
a=archive.index('<section class="panel noprint" aria-label="Archiwum źródłowe')
b=archive.index("'+renderYearAccordion(lastYear);",a)
rep(archive,archive[:a]+archive[b:])
rep("else if(page==='archive')html=renderArchive();else if(page==='cycles')","else if(page==='archive')html=renderArchive();else if(page==='sourceResult')html=mtSrcRender();else if(page==='cycles')")
rep("classList.toggle('detail-page',page==='event'||page==='cycle');","classList.toggle('detail-page',page==='event'||page==='cycle'||page==='sourceResult');")
rep('${page===view?\'active\':\'\'}','${page===view||(view===\'archive\'&&page===\'sourceResult\')?\'active\':\'\'}')
s=s.replace("</head>","<style>.mt-src-year-item[href]{text-decoration:none}.mt-src-notes{margin-top:8px}.mt-src-result .weight-value{white-space:nowrap}.mt-src-result .tablewrap{max-width:100%}.mt-src-result .sector-title{margin-top:10px}</style>\n</head>",1)
out.write_text(s)
delta=out.stat().st_size-len(before)
assert 0<delta<17000
print('NET_BYTES_LOCAL',delta)
