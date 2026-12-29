import os,sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect
root=Path(sys.argv[1])
assets={'/':root/'ready/index.html','/xi-puchar-matchthis-2023.html':root/'xi.before','/wyniki-archiwalne-2022-2023.html':root/'ready/wyniki-archiwalne-2022-2023.html','/mt73-state.php':root/'state.before','/mt60-draws.php':root/'draw.before'}
def respond(route):
 path=urlsplit(route.request.url).path
 f=assets.get(path)
 if not f:return route.fulfill(status=404)
 return route.fulfill(path=f,content_type='application/json' if path.endswith('.php') else 'text/html; charset=utf-8')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
 for width in (320,390,1280):
  c=b.new_context(viewport={'width':width,'height':820},service_workers='block')
  c.route('**/*',respond)
  p=c.new_page();errors=[];p.on('pageerror',lambda err:errors.append(str(err)))
  p.goto('https://test.invalid/',wait_until='domcontentloaded')
  p.locator('[data-view="archive"]').first.click()
  for key,count in [('sezon-2022',73),('maver-2022',21),('x-puchar-2022',64),('mega-2022',42),('xi-puchar-2023',63),('sezon-2023',84)]:
   btn=p.locator('[data-source-open="'+key+'"]')
   year=p.locator('details:has([data-source-open="'+key+'"])').first
   if year.get_attribute('open') is None:year.locator('summary').click()
   btn.click()
   tbl=p.locator('.mt-src-result tbody tr')
   expect(tbl).to_have_count(count,timeout=14000)
   if key=='sezon-2022':
    expect(tbl.first).to_contain_text('Artur Niewiadomski')
    for count,r,n in [(73,'5','Łukasz Krawczyk'),(72,'4','Marcin Kowalski'),(73,'8','Artur Niewiadomski')]:
     p.locator(f'[data-source-variant="{r}"]').click()
     expect(tbl).to_have_count(count)
     expect(tbl.first).to_contain_text(n)
     assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'),(key,width,r)
    p.locator('[data-source-round="7"]').click()
    expect(tbl).to_have_count(73)
    expect(p.locator('.mt-src-result .result-title h2')).to_contain_text('Aleksandrów 3')
   p.locator('[data-view="archive"]').first.click()
   expect(p.locator('.year-results')).to_be_visible(timeout=10000)
  assert not errors,errors
  c.close()
 print('PASS: archive 2022 and 2023, eight starts and all three classifications, 320/390/1280 px')
