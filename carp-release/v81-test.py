import os
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright,expect

root='http://localhost:8788/'
api=root+'api.php?a='
creds=dict(x.split(': ',1) for x in (Path(os.environ['CARP_DATA_DIR'])/'initial').read_text().splitlines())
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('google-chrome'),args=['--no-sandbox'])
    ctx=browser.new_context(viewport={'width':320,'height':568},has_touch=True,is_mobile=True,service_workers='block',timezone_id='Europe/Warsaw')
    def send(c,action,data):
        token=c.request.get(api+'state').json()['csrf']
        return c.request.post(api+action,data=data,headers={'X-CSRF-Token':token})
    assert send(ctx,'login',{'name':'Admin1','password':creds['Admin1']}).ok
    assert send(ctx,'password',{'old':creds['Admin1'],'password':'LocalSpinkaTestV79'}).ok
    assert send(ctx,'spinka',{'count':3,'expected':0}).json()['count']==3
    p=ctx.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(root)
    expect(p).to_have_title("Carp O'CLOCK V81")
    tile=p.locator('.v77-spinka')
    field=p.locator('#v77-spinka-count')
    minus=p.locator('[data-v77-step="-1"]')
    plus=p.locator('[data-v77-step="1"]')
    save=p.locator('#modal').get_by_role('button',name='Zapisz',exact=True)
    cancel=p.locator('#modal').get_by_role('button',name='Anuluj',exact=True)
    expect(tile).to_contain_text('3 szt.')
    def open_count(n):
        tile.tap()
        expect(field).to_have_value(str(n))
    open_count(3)
    boxes=[x.bounding_box() for x in (minus,field,plus)]
    assert all(boxes)
    dec,count,inc=boxes
    assert count['y']+count['height']<=min(dec['y'],inc['y'])
    assert dec['x']<inc['x'] and inc['width']>=dec['width']*2 and inc['height']>dec['height'] and dec['height']>=44,boxes
    for w,h in [(360,640),(390,760),(430,932),(760,390)]:
        p.set_viewport_size({'width':w,'height':h})
        dec,count,inc=[x.bounding_box() for x in (minus,field,plus)]
        assert count['y']+count['height']<=min(dec['y'],inc['y'])
        assert dec['x']<inc['x'] and inc['width']>=dec['width']*2 and inc['height']>dec['height'] and dec['height']>=44
    p.set_viewport_size({'width':320,'height':568})
    minus.tap();expect(field).to_have_value('2')
    cancel.tap();expect(tile).to_contain_text('3 szt.')
    open_count(3);plus.tap();expect(field).to_have_value('4');save.tap()
    expect(tile).to_contain_text('4 szt.')
    open_count(4);minus.tap();expect(field).to_have_value('3')
    minus.tap();minus.tap();minus.tap();expect(field).to_have_value('0')
    expect(minus).to_be_disabled()
    save.tap();expect(tile).to_contain_text('0 szt.')
    open_count(0);expect(minus).to_be_disabled();plus.tap();expect(field).to_have_value('1')
    field.fill('99999');expect(plus).to_be_disabled();minus.tap();expect(field).to_have_value('99998')
    cancel.tap();expect(tile).to_contain_text('0 szt.')
    open_count(0);plus.tap();save.tap();expect(tile).to_contain_text('1 szt.')
    other=browser.new_context(viewport={'width':390,'height':760},is_mobile=True,has_touch=True,service_workers='block')
    assert send(other,'login',{'name':'Admin1','password':'LocalSpinkaTestV79'}).ok
    q=other.new_page();q.goto(root);expect(q.locator('.v77-spinka')).to_contain_text('1 szt.')
    p.reload();expect(tile).to_contain_text('1 szt.')
    p.locator('.header-net-sum').tap()
    expect(p.get_by_role('button',name='ZERUJ cały połów!',exact=True)).to_be_visible()
    p.locator('#modal').get_by_role('button',name='Anuluj',exact=True).tap()
    p.evaluate("""() => {
      addNetCatch('left',5);storeBigFishEntries([2000]);
      const at=Date.now();
      [1000,2000,3000].forEach((weight,i)=>state.catches.unshift({
        id:'v81-fish-'+i,at:at+i,rod:'Asiotr',caught:true,weight,bait:'',species:'sturgeon',releasedAt:at+i}));
      save();render();
    }""")
    st=p.locator('.v77-sturgeon')
    sc=p.locator('#sturgeonSavedCount')
    sw=p.locator('#sturgeonSavedWeight')
    sm=p.locator('[data-sturgeon-step="-1"]')
    sp=p.locator('[data-sturgeon-step="1"]')
    expect(st).to_contain_text('3 szt.')
    st.tap();expect(sc).to_have_text('3 szt.');expect(sw).to_contain_text('6 kg')
    assert sc.bounding_box()['y']+sc.bounding_box()['height']<=min(sm.bounding_box()['y'],sp.bounding_box()['y'])
    assert sp.bounding_box()['width']>=2*sm.bounding_box()['width'] and sp.bounding_box()['height']>sm.bounding_box()['height']
    sm.tap();expect(sc).to_have_text('2 szt.');expect(sw).to_contain_text('3 kg')
    sp.tap();expect(sc).to_have_text('3 szt.');expect(sw).to_contain_text('6 kg')
    sp.tap();expect(sc).to_have_text('4 szt.');expect(sw).to_contain_text('7,5 kg')
    cancel.tap();expect(st).to_contain_text('3 szt.')
    st.tap();sm.tap();sm.tap();sm.tap();expect(sc).to_have_text('0 szt.');expect(sm).to_be_disabled()
    sp.tap();expect(sc).to_have_text('1 szt.');expect(sw).to_contain_text('1 kg')
    sp.tap();expect(sc).to_have_text('2 szt.');expect(sw).to_contain_text('3 kg')
    save.tap();expect(st).to_contain_text('2 szt.')
    assert p.evaluate("()=>overallWeight()===10000&&state.archivedSturgeonV54.length===1&&state.archivedSturgeonV54[0].weight===3000")
    st.tap();sp.tap();save.tap();expect(st).to_contain_text('3 szt.');expect(st).to_contain_text('4,5 kg')
    p.reload();expect(st).to_contain_text('4,5 kg')
    assert p.evaluate("()=>overallWeight()===11500&&netFish('left').length===1&&bigFishGrams()===2000")
    expect(tile).to_contain_text('1 szt.')
    print('PASS V81: Asiotry from stored total, larger +1, cancellation, removes latest recorded weight, archive, new weight, reload, no impact on nets, BF or SPINKA')
    assert not errors,errors
    print('PASS V80: counter above unequal controls on five screens; 3 opens at 3, 3-1=2, 3+1=4, zero/maximum guards, cancel and persist across devices, V78 panel retained')
