const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const [stateFile,releaseDir,baselineDir,outDir,liveURL]=process.argv.slice(2);
const saved=stateFile?JSON.parse(fs.readFileSync(stateFile,'utf8')):null;
const read=(dir,f)=>fs.readFileSync(path.join(dir,f),'utf8');
const roles={viewer:'MatchThis_MT-95_OGLADACZ.html',admin:'MatchThis_MT-95.html',judge:'MatchThis_MT-95_SEDZIA.html'};
const eid='mt2024-mega-match-this-cup-final';
async function verifyArchive(page,dir){
 const cols=async()=>page.locator('tbody').locator('tr').count();
 await page.locator('#heading').waitFor();
 assert.equal(await cols(),60);
 assert.deepEqual((await page.locator('tbody tr:first-child td').allTextContents()).slice(0,2),['1','KOWALCZYK WOJCIECH']);
 assert.equal(await page.locator('#photo-page option').count(),4);
 await page.locator('tbody .who button').getByText('KOT BOGUMIŁ',{exact:true}).click();
 assert.match(await page.locator('dialog').textContent(),/18\. miejsce, 7 pkt.*sektor D, stanowisko 36, miejsce 6.*podaje 2 pkt/s);
 await page.getByRole('button',{name:'Zamknij',exact:true}).click();
 if(dir){await page.pdf({path:path.join(dir,'final.pdf'),format:'A4',printBackground:true});}
 await page.locator('[data-tab="1"]').click();
 assert.equal(await cols(),60);
 for(const r of await page.locator('tbody tr').all())assert.deepEqual((await r.locator('td').allTextContents()).slice(-2),['—','—']);
 if(dir){await page.pdf({path:path.join(dir,'t1.pdf'),format:'A4'});}
 await page.locator('[data-tab="2"]').click();
 assert.equal(await cols(),56);
 if(dir){await page.pdf({path:path.join(dir,'t2.pdf'),format:'A4'});}
 await page.locator('#sector').selectOption('D');
 assert.equal(await cols(),9);
 const kot=await page.locator('tbody tr').filter({hasText:'KOT BOGUMIŁ'}).locator('td').allTextContents();
 assert.deepEqual(kot.slice(0,4),['D','6','36','KOT BOGUMIŁ']);
 await page.locator('#sector').selectOption('E');
 const zal=await page.locator('tbody tr').filter({hasText:'ZALEWSKI GRZEGORZ'}).locator('td').allTextContents();
 assert.deepEqual(zal.slice(0,4),['E','7','46','ZALEWSKI GRZEGORZ']);
 await page.locator('#search').fill('zalewski');
 assert.equal(await cols(),1);
 if(dir){
  const done=page.waitForEvent('download');await page.locator('#photo').click();const job=await done;
  assert.equal(job.suggestedFilename(),'MatchThis_MAVER_DAY_2024_2_1.jpg');
  await job.saveAs(path.join(dir,'t2.jpg'));
 }
 assert.equal(await page.locator('input:not(#search),[contenteditable],a[data-profile-player]').count(),0);
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox']});
 try{
  if(liveURL){
   const page=await browser.newPage({viewport:{width:390,height:900}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.goto(liveURL,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>document.querySelector('#mt73-sync')?.textContent.includes('Dane z serwera'));
   await page.locator('#nav button[data-view="archive"]').click();
   await page.locator('a[href="/maver-day-2024.html"]').click();
   await verifyArchive(page);
   assert.deepEqual(errors,[]);console.log('MAVER public archive live browser PASS');
   return;
  }
  fs.mkdirSync(outDir,{recursive:true});
  for(const [role,file] of Object.entries(roles)){
   for(const width of (role==='viewer'?[390,1366]:[1366])){
    const page=await browser.newPage({viewport:{width,height:900},acceptDownloads:true});const errors=[],writes=[];
    page.on('pageerror',e=>errors.push(String(e)));
    let patched=false;
    await page.route('**/*',route=>{
     const u=new URL(route.request().url()),p=u.pathname;
     if(route.request().method()!=='GET'){writes.push(p);return route.abort();}
     if(u.hostname!=='test.matchthis.invalid')return route.abort();
     if(p==='/')return route.fulfill({contentType:'text/html',body:read(patched?releaseDir:baselineDir,file)});
     if(p==='/maver-day-2024.html')return route.fulfill({contentType:'text/html',body:read(releaseDir,'maver-day-2024.html')});
     if(p==='/mt73-state.php')return route.fulfill({contentType:'application/json',body:JSON.stringify(role==='viewer'?saved:{csrf:'test-only',role,state:saved})});
     if(p==='/mt60-draws.php')return route.fulfill({contentType:'application/json',body:'{"draws":{}}'});
     if(p.includes('manifest'))return route.fulfill({contentType:'application/manifest+json',body:'{}'});
     if(p.includes('player'))return route.fulfill({status:401,contentType:'application/json',body:'{}'});
     return route.fulfill({status:404,body:''});
    });
    const checkExisting=async()=>{
     await page.goto('https://test.matchthis.invalid/',{waitUntil:'domcontentloaded'});
     await page.waitForFunction(()=>document.querySelector('#mt73-sync')?.textContent.includes('Dane z serwera'));
     assert.equal(await page.locator('body').getAttribute('data-role'),role);
     await page.locator('#nav button[data-view="archive"]').click();
     return await page.locator('details.year-fold').allTextContents();
    };
    const baseline=await checkExisting();patched=true;
    const updated=await checkExisting();assert.deepEqual(updated,baseline);
    await page.locator('a[href="/maver-day-2024.html"]').click();await verifyArchive(page,role==='viewer'&&width===1366?outDir:null);
    assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
    await page.close();
    console.log('MAVER original '+role+' MT95 @'+width+' and isolated archived results PASS');
   }
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});
