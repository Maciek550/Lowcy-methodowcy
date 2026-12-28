import os,json,sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(sys.argv[1]); local=os.getenv('LOCAL_TEST')=='1'; base='http://127.0.0.1:8795/' if local else 'https://matchthis.lowcymethodowcy.smallhost.pl/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--no-sandbox'])
 for width in (320,390,1280):
  c=b.new_context(viewport={'width':width,'height':820},service_workers='block')
  if local:
   assets={'/':'new-index.html','/xi-puchar-matchthis-2023.html':'xi.html','/wyniki-archiwalne-2022-2023.html':'source.html','/mt73-state.php':'mt73-state.php.json','/mt60-draws.php':'mt60-draws.php.json'}
   def intercept(route):
    from urllib.parse import urlsplit
    path=urlsplit(route.request.url).path
    name=assets.get(path)
    if not name:return route.fulfill(status=404)
    return route.fulfill(path=root/name,content_type='application/json' if name.endswith('.json') else 'text/html; charset=utf-8')
   c.route('**/*',intercept)
  p=c.new_page();err=[];p.on('pageerror',lambda e:err.append(str(e)))
  p.goto(base,wait_until='domcontentloaded',timeout=20000)
  p.locator('[data-view="archive"]').first.click()
  for year,n in [(2022,2),(2023,4)]:
   accord=p.locator('details[data-year="'+str(year)+'"]')
   expect(accord).to_have_count(1)
   if accord.get_attribute('open') is None:accord.locator('summary').click()
   expect(accord.locator('[data-source-open]')).to_have_count(n)
   assert p.locator('a[href="/xi-puchar-matchthis-2023.html"]').count()==0
  for key,n,who in [('xi-puchar-2023',63,'Borowicz Zbigniew'),('x-puchar-2022',64,'Wojciech Niewdana'),('mega-2022',42,'Artur Niewiadomski'),('mega-2023',45,'Kurczyński Mariusz'),('sezon-2023',84,'KOWALSKI MARCIN'),('splawik-2023',27,'Krawczyk Łukasz')]:
   accord=p.locator('details:has([data-source-open="'+key+'"])').first
   if accord.get_attribute('open') is None:accord.locator('summary').click()
   p.locator('[data-source-open="'+key+'"]').click()
   results=p.locator('.mt-src-result tbody tr')
   expect(results).to_have_count(n,timeout=14000)
   expect(results.first).to_contain_text(who)
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(key,width)
   if key=='x-puchar-2022' and width==1280:
    t=p.locator('.mt-src-result table.summary-event')
    widths=t.locator('thead th').evaluate_all('(hs)=>hs.map(h=>Math.round(h.getBoundingClientRect().width))')
    assert all(40<=w<=110 for w in widths[2:]),widths
    assert t.bounding_box()['width']<580,t.bounding_box()
    print('X Puchar: column widths',widths)
   if key=='xi-puchar-2023':
    p.locator('[data-source-round="1"]').click()
    expect(results).to_have_count(60)
    p.locator('[data-source-mode="round"]').click()
    expect(results).to_have_count(63)
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(key,width)
    p.go_back()
    expect(results).to_have_count(60)
    p.go_back()
    expect(results).to_have_count(63)
   if key not in ('xi-puchar-2023','splawik-2023','sezon-2023'):
    p.locator('[data-source-round="0"]').click()
    expect(p.locator('.mt-src-result table.match-results').first).to_be_visible()
    p.locator('[data-source-mode="round"]').click()
    expect(p.locator('.mt-src-result table.round-result')).to_be_visible()
    assert p.locator('.mt-src-result .tablewrap:visible').evaluate_all('(xs)=>xs.every(x=>x.scrollWidth<=x.clientWidth+1)'),(key,width)
    p.go_back()
    p.go_back()
   if key=='mega-2023':
    assert results.locator('td.pos').all_text_contents().count('—')==27
    expect(p.locator('.mt-src-notes li')).to_have_count(3)
   if key=='sezon-2023':
    p.locator('[data-source-round="5"]').click()
    expect(results).to_have_count(84)
    assert p.locator('.mt-src-result .tablewrap:visible').evaluate_all('(xs)=>xs.every(x=>x.scrollWidth<=x.clientWidth+1)'),(key,width)
    p.go_back()
   p.locator('[data-source-back]').click()
   expect(p.locator('.year-results')).to_be_visible()
  assert not err,err
  c.close()
 print('PASS archive groups, six native views, data, responsive checks and same-document Back')
