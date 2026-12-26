import os
import time
from pathlib import Path
from playwright.sync_api import sync_playwright,expect

root=os.getenv('CARP_TEST_ROOT','http://localhost:8788/')
sizes=[(320,568),(360,640),(390,760),(430,932),(760,390),(1280,800)]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CARP_CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
    for w,h in sizes:
        c=browser.new_context(viewport={'width':w,'height':h},has_touch=w<500,is_mobile=w<500,service_workers='block',timezone_id='Europe/Warsaw')
        c.route('**/api.php?*',lambda route: route.fulfill(json={'user':None,'csrf':'isolated-layout','officialActive':None,'events':[],'now':int(time.time()*1000)}))
        p=c.new_page()
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.goto(root)
        expect(p).to_have_title("Carp O'CLOCK V81.2")
        p.evaluate("""() => {
          user={name:'IzolowanyTest',role:'admin',mustChange:false};
          state=defaults();tab='timers';online=false;locked=false;
          state.settings.v47Sun=false;
          state.timers=[newTimer(10),newTimer(3),newTimer(5)];
          render();
        }""")
        timers=p.locator('.home-layout .v38-timer')
        expect(timers).to_have_count(3)
        def frames():
            return timers.evaluate_all("""cards=>cards.map(e=>{
              const s=getComputedStyle(e,'::after');
              return [s.borderTopStyle,s.borderTopColor,s.pointerEvents,s.borderTopWidth];
            })""")
        dark=frames()
        assert [x[0] for x in dark]==['solid','dashed','dotted'], dark
        assert len({x[1] for x in dark})==3 and all(x[2:] == ['none','2px'] for x in dark), dark
        before=timers.evaluate_all("cards=>cards.map(e=>{const d=e.querySelector('.digits');return [e.offsetWidth,e.offsetHeight,d.offsetWidth,d.offsetHeight,getComputedStyle(d).fontSize]})")
        p.add_style_tag(content='.home-center .v38-timer[data-frame]::after{content:none!important}')
        after=timers.evaluate_all("cards=>cards.map(e=>{const d=e.querySelector('.digits');return [e.offsetWidth,e.offsetHeight,d.offsetWidth,d.offsetHeight,getComputedStyle(d).fontSize]})")
        assert before==after, (w,h,before,after)
        p.locator('style').last.evaluate('s=>s.remove()')
        measurements=p.locator('.home-layout .v38-timer button:has(.minute-value)').evaluate_all("""buttons=>buttons.map(b=>{
          const val=b.querySelector('.minute-value'),unit=b.querySelector('.minute-unit');
          const a=val.getBoundingClientRect(), u=unit.getBoundingClientRect(), box=b.getBoundingClientRect();
          return {width:box.width,height:box.height,delta:parseFloat(getComputedStyle(val).fontSize)/parseFloat(getComputedStyle(unit).fontSize),
            fits:a.left>=box.left&&u.right<=box.right&&u.top>=box.top&&a.bottom<=box.bottom&&Math.abs(a.bottom-u.bottom)<6};
        })""")
        assert len(measurements)==6 and all(m['fits'] and 1.24<=m['delta']<=1.26 and m['height']>=30 for m in measurements), (w,h,measurements)
        assert p.evaluate('document.documentElement.scrollWidth')<=w
        if h>=701: assert all(m['height']==44 for m in measurements), measurements
        first=timers.first
        if w==390 and os.getenv('CARP_SCREENSHOT'):
            p.locator('.home-center').screenshot(path=os.environ['CARP_SCREENSHOT'])
        first.get_by_role('button',name='+1 min',exact=True).click()
        expect(first.locator('.digits')).to_have_text('00:11:00')
        first.get_by_role('button',name='Odejmij minutę',exact=True).click()
        expect(first.locator('.digits')).to_have_text('00:10:00')
        first.locator('.v38-toggle').click()
        expect(first.locator('.v38-toggle')).to_contain_text('Stop')
        first.locator('.v38-toggle').click()
        expect(first.locator('.v38-toggle')).to_contain_text('Start')
        p.locator('[data-action=v47sun]').click()
        sun=frames()
        assert [x[0] for x in sun]==['solid','dashed','dotted'] and len({x[1] for x in sun})==3, sun
        assert all(a[1]!=b[1] for a,b in zip(dark,sun)), (dark,sun)
        assert not errors,errors
        print(f'{w}x{h}: {measurements[0]}, three distinct frames in both modes; six labels fit; +1, −1, Start/Stop correct')
        c.close()
