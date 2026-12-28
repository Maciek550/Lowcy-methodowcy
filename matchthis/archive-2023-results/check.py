import os,sys
from playwright.sync_api import sync_playwright,expect
base=sys.argv[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--no-sandbox'])
 for width in (320,390,1280):
  page=b.new_page(viewport={'width':width,'height':750})
  errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
  page.goto(base+'/xi-puchar-matchthis-2023.html')
  r=page.locator('tbody tr')
  expect(r).to_have_count(63)
  assert r.first.locator('td').all_inner_texts()==['1','Borowicz Zbigniew','1','1','2','22\xa0500']
  assert r.nth(22).locator('td').nth(1).inner_text()=='Prymas Robert'
  assert r.nth(23).locator('td').nth(1).inner_text()=='Fołtyn Artur'
  assert r.last.locator('td').nth(3).inner_text()=='20*'
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
  page.get_by_role('button',name='I tura',exact=True).click()
  expect(r).to_have_count(63)
  page.get_by_role('button',name='II tura',exact=True).click()
  expect(r).to_have_count(60)
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  page.get_by_role('searchbox').fill('cwikla')
  expect(r).to_have_count(1)
  expect(r).to_contain_text('Ćwikła Daniel')
  assert not errors,errors
  page.close()
 print('Verified 63 final rows, 63 / 60 starts, exact source order, mobile widths, and accent-free search.')
