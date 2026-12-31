from pathlib import Path
import sys,hashlib
base,out=map(Path,sys.argv[1:])
raw=base.read_bytes()
assert hashlib.sha256(raw).hexdigest()=='207d88943151cdbcfea21d71b3d2575f9eb336e6c393b969bd89a41881c10f62'
s=raw.decode()
def rep(a,b):
 global s
 assert s.count(a)==1,(a[:120],s.count(a))
 s=s.replace(a,b,1)
# Original points, weights, sector and peg are only displayed, never recalculated.
rep('function mtSrcFinal(rows,m){','''function mtRoundFacts(weight,loc){
 return (weight!=null?'<span class="round-weight">'+mtSrcWt(weight)+' g</span>':'')+(loc?'<span class="round-locator">'+loc+'</span>':'');
}
function mtSrcFinal(rows,m){''')
rep('const col=m.rounds.map(label=>\'<th class="points-column">\'+safeName(label)+\'</th>\').join(\'\');','const col=m.rounds.map(label=>\'<th class="points-column">\'+safeName(label)+\'<small class="round-label">pkt / waga / stan.</small></th>\').join(\'\');')
rep('''<div class="mobile-tour-bottom">'+(mtSrcLoc(x)?mtSrcLoc(x)+' · ':'')+mtSrcWt(x[2])+(x[2]!=null?' g':'')+'</div>''','''<div class="mobile-tour-bottom">'+mtRoundFacts(x[2],mtSrcLoc(x))+'</div>''')
# Keep the existing points equation, and show known data in the two round cells instead of only the equation.
rep('''<strong class="mt91-points-total">'+pts+' pkt</strong></div>':'<div class="mobile-rounds">''','''<strong class="mt91-points-total">'+pts+' pkt</strong></div><div class="mobile-rounds mt-round-facts">'+pcs.join('')+'</div>':'<div class="mobile-rounds">''')
rep('''+(loc?'<span class="round-locator">'+loc+'</span>':'')+'</td>';''','''+mtRoundFacts(x[2],loc)+'</td>';''')
rep('''<span>'+safeName(m.date)+' · Archiwum</span>''','''<span>Archiwum</span>''')
rep('''<span class="header-date">'+safeName(m.date)+'</span></h1><p class="sub"><strong class="event-date">'+safeName(m.date)+'</strong>'+''','''<span class="header-date">'+safeName(m.date)+'</span></h1><p class="sub mt-source-meta">'+''')
rep('''(m.venue?' · '+safeName(m.venue):'')+' · Archiwum</p>''','''(m.venue?safeName(m.venue):'')+'</p>''')
# Improve the shared 2024+ summary using exact stored weightG only when an actual start exists.
rep('''const locator=entry ? (absent ? 'nie start.' : (sector==='—'&&peg==='—'?'brak danych':sector+' / '+peg)) : '—';''','''const locator=entry ? (absent?'nie start.':(sector!=='—'&&peg!=='—'?sector+' / '+peg:sector!=='—'?sector:peg!=='—'?'Stan. '+peg:'')) : '';
   const facts=mtRoundFacts(entry&&!absent&&original?.weightG!=null?original.weightG:null,locator);''')
rep('''<div class="mobile-tour-bottom">${locator}</div>''','''<div class="mobile-tour-bottom">${facts}</div>''')
rep('''<span class="round-score">${value}</span><span class="round-locator">${locator}</span>''','''<span class="round-score">${value}</span>${facts}''')
rep('''<strong class="mt91-points-total">${total} pkt</strong></div></article>''','''<strong class="mt91-points-total">${total} pkt</strong></div><div class="mobile-rounds mt-round-facts">${mobileCells.join('')}</div></article>''')
rep('''<span>${safeName(entityDateLabel(e))} · ${safeName(viewLabel)}''','''<span>${safeName(viewLabel)}''')
# Preserve PDF/FB outputs and scoring, leave unrelated admin layouts alone.
css='''<style id="mt96-result-layout">
/* Only the result views: compact measured tables, shared round facts and medal colors. */
.result-view{--podium-one:#9f750b;--podium-two:#64748b;--podium-three:#a25c32}
.result-view :is(.match-results,.summary-table) tbody tr.podium-1>td,.result-view .mobile-rank-entry.podium-1{background:#fff0bf!important}
.result-view :is(.match-results,.summary-table) tbody tr.podium-2>td,.result-view .mobile-rank-entry.podium-2{background:#e5e9ef!important}
.result-view :is(.match-results,.summary-table) tbody tr.podium-3>td,.result-view .mobile-rank-entry.podium-3{background:#f5ddcb!important}
.detail-heading .header-date{font-weight:750}
.detail-heading .mt-source-meta:not(:empty){display:block;font-size:12px;margin:3px 0 0}
.result-view .summary-table .round-weight{display:block;font-size:12px;font-weight:650;line-height:1.25;color:#253445;font-variant-numeric:tabular-nums}
.result-view .summary-table .round-locator{font-size:11px;min-height:0;margin:1px 0 0}
.result-view .summary-table .round-score{font-size:15px;line-height:1.2}
.result-view .summary-table .weight-value{font-size:14px;font-weight:750}
.result-view .summary-table th .round-label{font-size:10px}
.result-view .summary-table th,.result-view .summary-table td{padding:6px 9px}
.result-view .summary-table .points-total{font-weight:800}
.result-view .summary-mobile-list .mobile-rank-name{font-size:13px;font-weight:700}
.result-view .summary-mobile-list .mobile-tour-bottom{font-size:11px;min-height:0;display:flex;justify-content:space-between;align-items:baseline;gap:4px;flex-wrap:wrap}
.result-view .summary-mobile-list .mobile-tour-bottom:empty{display:none}
.result-view .summary-mobile-list .mobile-tour-bottom .round-weight{font-size:12px;font-weight:700;color:#253445}
.result-view .summary-mobile-list .mobile-tour-cell{padding:4px 6px}
.result-view .summary-mobile-list .mt-round-facts{grid-template-columns:repeat(2,minmax(0,1fr))}
.result-view .summary-mobile-list .mt-round-facts .mobile-tour-cell{border-top:1px solid #dadde1}
.result-view .summary-mobile-list .mt-round-facts .mobile-tour-top b{display:none}
.result-view .summary-mobile-list .mt-round-facts .mobile-tour-cell:has(.mobile-tour-bottom:empty) .mobile-tour-top{opacity:.7}
@media screen and (min-width:781px){
 .result-view .panel:has(> .tablewrap > .summary-event){width:fit-content;max-width:100%;min-width:0}
 .result-view .tablewrap:has(> .summary-table){max-width:100%;width:fit-content}
 .result-view.mt-src-result .tablewrap>table.summary-event,.result-view .tablewrap>table.summary-event{width:max-content;min-width:0;max-width:100%;table-layout:auto!important}
 .result-view .summary-table th:nth-child(2){width:auto!important}
 .result-view .summary-table .name-cell{min-width:170px;max-width:none}
 .result-view .summary-table .points-column{min-width:108px}
 .result-view .summary-event .round-score{display:inline-block;min-width:2ch}
 .result-view .summary-event .round-weight{display:inline-block;margin-left:6px;border-left:1px solid #aeb8c3;padding-left:6px;white-space:nowrap}
 .result-view .summary-event .round-locator{margin-top:3px}
 .result-view .summary-event .name-cell{font-size:14px}
 .result-view .summary-table.summary-cycle{min-width:0;width:max-content;max-width:100%}
 .result-view .summary-cycle .points-column{min-width:64px}
 .result-view .summary-cycle th,.result-view .summary-cycle td{padding:5px 5px}
 .result-view .summary-cycle .name-cell{min-width:150px}
}
@media screen and (max-width:500px){
 .result-view.mt-src-result .tablewrap>table.round-result.match-results{min-width:0!important;table-layout:fixed!important;width:100%!important}
 .result-view.mt-src-result .round-result.match-results th:nth-child(1){width:10%!important}
 .result-view.mt-src-result .round-result.match-results th:nth-child(2){width:12%!important}
 .result-view.mt-src-result .round-result.match-results th.name-column{width:45%!important}
 .result-view.mt-src-result .round-result.match-results th:nth-child(4){width:12%!important}
 .result-view.mt-src-result .round-result.match-results th:last-child{width:21%!important}
 .result-view.mt-src-result .round-result.match-results td{padding:5px 3px!important;font-size:12px}
 .result-view.mt-src-result .round-result.match-results th{font-size:10px;padding:5px 2px!important}
}
</style>'''
rep('</head>',css+'\n</head>') if s.count('</head>')==1 else rep('<style id="mt-src-compact-columns">',css+'\n<style id="mt-src-compact-columns">')
# Place the override last among CSS rules, before the document's first real </head>.
if s.index('id="mt96-result-layout"')<s.index('id="mt-src-compact-columns"'):
 s=s.replace(css+'\n','',1); pos=s.index('</head>');s=s[:pos]+css+'\n'+s[pos:]
out.write_bytes(s.encode())
print('NET_BYTES_LOCAL',len(out.read_bytes())-len(raw))
