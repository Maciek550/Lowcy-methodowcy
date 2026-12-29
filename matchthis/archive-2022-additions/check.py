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
  for key,count in [('maver-2022',32),('open-feeder-2022',44),('open-float-2022',50),('garbolino-feeder-2022',23),('garbolino-float-2022',45),('x-puchar-2022',64),('mega-2022',42),('xi-puchar-2023',63),('sezon-2023',84)]:
   btn=p.locator('[data-source-open="'+key+'"]')
   year=p.locator('details:has([data-source-open="'+key+'"])').first
   if year.get_attribute('open') is None:year.locator('summary').click()
   btn.click()
   tbl=p.locator('.mt-src-result tbody tr')
   if key=='maver-2022':
    expect(tbl).to_have_count(21,timeout=14000)
    expect(tbl.first).to_contain_text('Jakub Rzepczyński')
    expect(tbl.nth(18).locator('.pos')).to_have_text('19')
    expect(tbl.nth(19).locator('.pos')).to_have_text('19')
    p.locator('[data-source-round="0"]').click()
   expect(tbl).to_have_count(count,timeout=14000)
   if 'garbolino' in key or key.startswith('open-') or key=='maver-2022':
    expect(p.locator('.mt-src-result table thead').first).to_contain_text('Miejsce')
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'),(key,width)
    if key=='garbolino-float-2022':
     p.locator('[data-source-sector="D"]').click()
     expect(tbl).to_have_count(11)
     assert sum(('6,5' in v or '6.5' in v) for v in p.locator('.mt-src-result .points-cell').all_text_contents())==2
   p.locator('[data-view="archive"]').first.click()
   expect(p.locator('.year-results')).to_be_visible(timeout=10000)
  assert not errors,errors
  c.close()
 print('PASS: archive 2022 and 2023, five new cards, sectors and ties, 320/390/1280 px')
