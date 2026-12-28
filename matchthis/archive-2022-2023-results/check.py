import os,sys
from playwright.sync_api import sync_playwright,expect
base=sys.argv[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--no-sandbox'])
 for width in (320,390,1280):
  page=b.new_page(viewport={'width':width,'height':750})
  errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
  for k,n,winner,turas in [('x-puchar-2022',64,'Wojciech Niewdana',2),('mega-2022',42,'Artur Niewiadomski',3),('mega-2023',45,'Kurczyński Mariusz',2)]:
   page.goto(base+'/wyniki-archiwalne-2022-2023.html?zawody='+k)
   r=page.locator('tbody tr')
   expect(r).to_have_count(n)
   expect(r.first.locator('td').nth(1)).to_have_text(winner)
   if k=='x-puchar-2022':expect(r.last.locator('td').first).to_have_text('NK')
   if k=='mega-2023':
    assert r.locator('td:first-child').all_text_contents().count('—')==27
    assert page.locator('#diff li').count()==3
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(k,width)
   for label in ('I','II','III')[:turas]:
    page.get_by_role('button',name=label+' tura',exact=True).click()
    expect(r).to_have_count(n)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(k,width,label)
   page.get_by_role('searchbox').fill(winner.split()[0])
   assert r.count()>=1
  assert not errors,errors
  page.close()
 print('Verified 151 final entries, all 7 rounds, source NK/blank places, discrepancies, and phone widths.')
