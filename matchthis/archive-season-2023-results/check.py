import os,sys
from playwright.sync_api import sync_playwright,expect
base=sys.argv[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--no-sandbox'])
 for width in (320,390,1280):
  page=b.new_page(viewport={'width':width,'height':750})
  errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
  for k,n,winner in [('x-puchar-2022',64,'Wojciech Niewdana'),('mega-2022',42,'Artur Niewiadomski'),('mega-2023',45,'Kurczyński Mariusz'),('sezon-2023',84,'Kowalski Marcin'),('splawik-2023',27,'Krawczyk Łukasz')]:
   page.goto(base+'/wyniki-archiwalne-2022-2023.html?zawody='+k)
   r=page.locator('tbody tr'); expect(r).to_have_count(n)
   assert r.first.locator('td').nth(1).inner_text().casefold()==winner.casefold()
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(k,width)
   for t in page.locator('nav button').all():
    t.click();expect(r).to_have_count(n)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(k,width,t.inner_text())
  assert not errors,errors
  page.close()
 print('Verified all five archives including all 84 season rows and all 27 sector rows.')
