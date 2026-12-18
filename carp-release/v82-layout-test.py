import os
import time
import shutil
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=os.getenv('CARP_TEST_ROOT','http://localhost:8788/')
preview=sys.argv[1] if len(sys.argv)>1 else None
sizes=[(320,568),(360,640),(390,760),(430,932),(1280,800)]
with sync_playwright() as pw:
    chrome=shutil.which('google-chrome') or shutil.which('chromium')
    browser=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox'])
    for w,h in sizes:
        c=browser.new_context(viewport={'width':w,'height':h},has_touch=w<500,is_mobile=w<500,service_workers='block',timezone_id='Europe/Warsaw')
        c.route('**/api.php?*',lambda route: route.fulfill(json={'user':None,'csrf':'isolated-layout','officialActive':None,'events':[],'now':int(time.time()*1000)}))
        p=c.new_page()
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.goto(root)
        expect(p).to_have_title("Carp O'CLOCK V82")
        p.evaluate("""() => {
          user={name:'IzolowanyTest',role:'admin',mustChange:false};
          state=defaults();tab='timers';online=false;locked=false;
          state.settings.v47Sun=false;
          state.timers=[newTimer(10),newTimer(3),newTimer(5)];
          for(const [net,weight] of [['left',14000],['right',27555],['third',30000]]) {
            state.catches.push({id:net,caught:true,weight,net});
          }
          render();fitKeepnets();
        }""")
        expect(p.locator('.home-layout .v38-timer')).to_have_count(3)
        expect(p.locator('.v77-tools>button')).to_have_count(5)
        expect(p.locator('.home-layout .v82-zone')).to_have_count(3)
        z=p.evaluate("""() => {
          const box=e=>e.getBoundingClientRect();
          const cards=[...document.querySelectorAll('.v38-timer')];
          const texts=[...document.querySelectorAll('.home-layout .v69-net-line, .home-layout .v52-free, .v77-tools button strong, .v77-tools button small')];
          const nav=box(document.querySelector('#nav'));
          return {
            width:document.documentElement.scrollWidth,
            nav:nav.top,
            tools:box(document.querySelector('.v38-tools')).bottom,
            logo:document.querySelector('.brand img').naturalWidth,
            tileSizes:[...document.querySelectorAll('.v82-slot')].map(e=>parseFloat(getComputedStyle(e).fontSize)),
            patterns:cards.map(e=>getComputedStyle(e).getPropertyValue('--v82-pattern')),
            cards:cards.map(e=>{const d=e.querySelector('.digits'),g=getComputedStyle(d),area=box(d),r=document.createRange();r.selectNodeContents(d);const text=r.getBoundingClientRect();return {size:parseFloat(g.fontSize),head:box(e.querySelector('.v38-timer-head')).bottom,bottom:box(e).bottom,top:area.top,areaBottom:area.bottom,textTop:text.top,textBottom:text.bottom,sound:box(e.querySelector('.v47-sound')).top,buttons:box(e.querySelector('.v38-timer-actions')).top}}),
            clipped:texts.flatMap(e=>{const r=document.createRange();r.selectNodeContents(e);const b=r.getBoundingClientRect(),p=box(e.closest('button'));return b.left<p.left+0.5||b.right>p.right-0.5?[e.textContent]:[]}),
            net:[...document.querySelectorAll('.net-tile')].map(e=>e.dataset.limitState)
          }
        }""")
        print(w,h,z,flush=True)
        if preview and w in (320,390): p.screenshot(path=str(Path(preview)/f'carp-{w}.png'))
        assert z['width']<=w and not z['clipped'] and z['logo']>0,z
        assert max(x['bottom'] for x in z['cards'])<=z['nav']+1 and z['tools']<=z['nav']+2,z
        assert min(z['tileSizes'])>=17 and len(set(z['patterns']))==3,z
        assert z['net']==['normal','warn','full'],z
        assert all(x['head']<=x['top']+5 and x['areaBottom']<=x['buttons']+2 for x in z['cards']),z
        first=p.locator('.v38-timer').first
        first.get_by_role('button',name='+1 min',exact=True).click()
        expect(first.locator('.digits')).to_have_text('00:11:00')
        first.locator('.v38-toggle').click()
        expect(first.locator('.v38-toggle')).to_contain_text('Stop')
        first.locator('.v38-toggle').click()
        expect(first.locator('.v38-toggle')).to_contain_text('Start')
        p.locator('[data-action=v47sun]').click()
        expect(p.locator('body')).to_have_class(__import__('re').compile('v47-sun'))
        assert not errors,errors
        c.close()
    print('PASS: logo, zones, patterns, no clipping or navigation collision, full start/stop and sun mode via actual controls across five layouts')
