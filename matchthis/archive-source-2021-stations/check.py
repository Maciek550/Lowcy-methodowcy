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
  for key,count in [('ix-puchar-2021',58),('mega-final-2021',37),('garbolino-float-2021',41),('matchthis-canal-2021',35),('feeder-king-2021',53),('end-float-2021',30),('end-feeder-2021',28),('mega-season-2021',71),('sezon-2022',73),('xi-puchar-2023',63)]:
   btn=p.locator('[data-source-open="'+key+'"]')
   year=p.locator('details:has([data-source-open="'+key+'"])').first
   if year.get_attribute('open') is None:year.locator('summary').click()
   btn.click()
   tbl=p.locator('.mt-src-result tbody tr')
   expect(tbl).to_have_count(count,timeout=14000)
   if key=='ix-puchar-2021':
    expect(tbl.first).to_contain_text('Mariusz Kurczyński')
    p.locator('[data-source-round="1"]').click()
    expect(p.locator('[data-source-sector="F"]')).to_be_visible()
    p.locator('[data-source-mode="round"]').click()
    expect(tbl).to_have_count(56)
   elif key=='mega-final-2021':
    expect(tbl.first).to_contain_text('Artur Moskwa')
    p.locator('[data-source-round="1"]').click()
    expect(tbl).to_have_count(36)
    expect(p.locator('[data-source-sector="D"]')).to_be_visible()
   elif key=='feeder-king-2021':
    expect(p.locator('[data-source-round="1"]')).to_have_count(0)
    expect(p.locator('[data-source-mode="overall"]')).to_have_count(0)
    expect(p.locator('[data-source-sector="E"]')).to_be_visible()
   elif key=='matchthis-canal-2021':
    p.locator('[data-source-sector="C"]').click()
    expect(tbl).to_have_count(9)
    assert sum(('5,5' in v or '5.5' in v) for v in p.locator('.mt-src-result .points-cell').all_text_contents())==2
   elif key in ('mega-season-2021','sezon-2022'):
    expect(tbl.first).to_contain_text('Artur Niewiadomski')
    p.locator('[data-source-variant="4"]').click()
    expect(tbl.first).to_contain_text('Daniel Ćwikła' if key=='mega-season-2021' else 'Marcin Kowalski')
    p.locator('[data-source-round="7"]').click()
    expect(tbl).to_have_count(count)
   assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'),(key,width)
   p.locator('[data-view="archive"]').first.click()
   expect(p.locator('.year-results')).to_be_visible(timeout=10000)
  assert not errors,errors
  c.close()
 print('PASS: siedem zawodów i cykl 2021, mobilne i desktop, historia 2022–2023')
