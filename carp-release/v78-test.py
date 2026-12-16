import os
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright,expect

root='http://localhost:8788/'
api=root+'api.php?a='
creds=dict(x.split(': ',1) for x in (Path(os.environ['CARP_DATA_DIR'])/'initial').read_text().splitlines())
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('google-chrome'),args=['--no-sandbox'])
    ctx=browser.new_context(viewport={'width':320,'height':568},is_mobile=True,has_touch=True,service_workers='block',timezone_id='Europe/Warsaw')
    def call(action,data):
        token=ctx.request.get(api+'state').json()['csrf']
        return ctx.request.post(api+action,data=data,headers={'X-CSRF-Token':token})
    assert call('login',{'name':'Admin1','password':creds['Admin1']}).ok
    assert call('password',{'old':creds['Admin1'],'password':'LocalResetTestV78'}).ok
    assert call('spinka',{'count':2,'expected':0}).json()['count']==2
    p=ctx.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(root)
    expect(p).to_have_title("Carp O'CLOCK V78")
    expect(p.locator('.v77-spinka')).to_contain_text('2 szt.')
    p.locator('.home-layout .net-tile[data-net=left]').tap()
    p.locator('#modal [data-kg="5"]').tap()
    expect(p.locator('#modal .bait-picker')).to_be_visible()
    p.locator('#modal [data-action=closemodal]:visible').first.tap()
    p.locator('.v38-timer').first.locator('[data-action=v38minute]').tap()
    p.locator('.v38-timer').first.locator('[data-action=v38toggle]').tap()
    p.evaluate("""() => {
      addNetCatch('right',4); addNetCatch('third',3); storeBigFishEntries([2000]);
      state.catches.push({id:uid(),at:Date.now(),rod:'Asiotr',species:'sturgeon',caught:true,weight:1500},
        {id:'cast-v78',at:Date.now(),rod:'Wędka test',caught:false,weight:0});
      state.archivedCompetitionsV57=[{id:'prev-v78',archivedAt:Date.now(),competition:{name:'Starszy wynik'},total:8000,catches:[],bf:[],history:[],timers:[]}];
      log('Test','Wpis zachowany');
      save();render();
    }""")
    total=p.locator('.header-net-sum')
    prompt=p.locator('#carp-message')
    expect(total).to_contain_text('15,5 kg')
    before=p.evaluate("()=>[state.timers[0].end,state.history.map(x=>x.name),state.eventId]")
    def open_prompt():
        total.tap()
        expect(p.locator('#modal')).to_be_visible()
        p.get_by_role('button',name='ZERUJ cały połów!',exact=True).tap()
        expect(prompt).to_be_visible()
        expect(prompt).to_contain_text('Wyzerować cały połów?')
        rect=prompt.bounding_box()
        assert rect['x']>=0 and rect['y']>=0 and rect['x']+rect['width']<=321 and rect['y']+rect['height']<=569,rect
        assert p.evaluate("overallWeight()===15500")
    open_prompt()
    prompt.get_by_role('button',name='Anuluj').tap()
    expect(prompt).to_have_count(0)
    expect(total).to_contain_text('15,5 kg')
    open_prompt()
    p.keyboard.press('Escape')
    expect(prompt).to_have_count(0)
    expect(total).to_contain_text('15,5 kg')
    open_prompt()
    prompt.get_by_role('button',name='Zeruj połów',exact=True).tap()
    expect(prompt).to_have_count(0)
    expect(total).to_contain_text('0 kg')
    def check():
        assert p.evaluate("""() => overallWeight()===0 && netFish('left').length===0 &&
          netFish('right').length===0 && netFish('third').length===0 && !bigFishEntries().length &&
          sturgeonCount()===0 && state.catches.length===1 && state.catches[0].id==='cast-v78' &&
          state.archivedCompetitionsV57.length===2 && state.archivedCompetitionsV57[0].id==='prev-v78' &&
          state.archivedCompetitionsV57[1].total===15500 && state.timers[0].running &&
          state.history.some(x=>x.name==='Wpis zachowany')""")
        assert p.evaluate("()=>[state.timers[0].end,state.history.map(x=>x.name),state.eventId]")==before
        expect(p.locator('.v77-spinka')).to_contain_text('2 szt.')
    check()
    p.reload()
    expect(total).to_contain_text('0 kg')
    check()
    total.tap()
    expect(p.get_by_text('Starszy wynik',exact=True)).to_have_count(1)
    p.get_by_role('button',name='ZERUJ cały połów!',exact=True).tap()
    expect(prompt).to_have_count(0)
    check()
    assert not errors,errors
    print('PASS V78: tap, cancel, Escape, confirm, three nets/BF/Asiotry zeroed, archive and reload, timer/history/casts/spinka preserved')
