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
 b=pw.firefox.launch(executable_path='./mt-browsers/firefox-1538/firefox/firefox',env={'MOZ_DISABLE_CONTENT_SANDBOX':'1','MOZ_DISABLE_SOCKET_PROCESS_SANDBOX':'1'})
 for width in (320,390,1280):
  c=b.new_context(viewport={'width':width,'height':820},service_workers='block')
  c.route('**/*',respond)
  p=c.new_page();errors=[];p.on('pageerror',lambda err:errors.append(str(err)))
  p.goto('https://test.invalid/',wait_until='domcontentloaded')
  p.locator('[data-view="archive"]').first.click()
  for key,count in [('mega-final-2020',54),('garbolino-feeder-2020',58),('ix-puchar-2021',58)]:
   btn=p.locator('[data-source-open="'+key+'"]')
   year=p.locator('details:has([data-source-open="'+key+'"])').first
   if year.get_attribute('open') is None:year.locator('summary').click()
   btn.click()
   tbl=p.locator('.mt-src-result tbody tr')
   expect(tbl).to_have_count(count,timeout=14000)
   points=tbl.first.locator('.round-score')
   expect(points.first).to_have_text('1')
   if key in ('mega-final-2020','garbolino-feeder-2020'):
    expect(tbl.locator('.round-locator')).to_have_count(0)
    expect(tbl.first.locator('.round-score').nth(1)).to_have_text('1')
    expect(p.locator('.mt-src-result .mobile-rank-entry').first.locator('.mt91-points-equation')).to_have_text('1+1=2 pkt')
   else:
    expect(tbl.locator('.round-locator').first).to_contain_text(' / ')
   assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'),(key,width)
   p.locator('[data-view="archive"]').first.click()
   expect(p.locator('.year-results')).to_be_visible(timeout=10000)
  assert not errors,errors
  c.close()
 print('PASS: bez pustych oznaczeń; punkty i znane stanowiska zachowane')
