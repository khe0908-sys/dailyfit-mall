const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
  try {
    for (const scenario of ['fresh','edited-unapproved','expired','corrupt','blocked']) {
      const context=await browser.newContext({viewport:{width:390,height:844}});
      const page=await context.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto('http://127.0.0.1:3000/a.html');
      if (scenario==='blocked') {
        await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Disabled','SecurityError')}}));
      } else if (scenario!=='fresh') {
        await page.evaluate(scenario=>{
          const db=FitStore.initial({demo:false});delete db.demoDefaultsVersion;
          db.records.denim.draft.name='기존에 수정한 데님';
          if(scenario==='expired') db.records.denim.approved={...db.records.denim.draft,waistMode:'circumference',end:'2000-01-01T00:00:00Z'};
          localStorage.setItem(FitStore.KEY,scenario==='corrupt'?'invalid json':JSON.stringify(db));
        },scenario);
      }
      const before=scenario==='blocked'?null:await page.evaluate(()=>localStorage.getItem(FitStore.KEY));
      await page.reload();
      // Follow actual customer controls; no admin approval or injected UI state.
      await page.getByText('와이드 데님 팬츠',{exact:true}).click();
      await page.getByRole('button',{name:'구매하기',exact:true}).click();
      await page.getByRole('button',{name:'내 청바지와 비교하기',exact:true}).click();
      assert.equal(await page.locator('.fit-measure svg').count(),2,scenario);
      await page.locator('#fit-waist').fill('36');await page.locator('#fit-thigh').fill('31');
      await page.getByRole('button',{name:'추천 사이즈 확인하기'}).click();
      assert.match(await page.locator('.fit-result').innerText(),/추천 사이즈 S/,scenario);
      if(scenario!=='blocked') assert.equal(await page.evaluate(()=>localStorage.getItem(FitStore.KEY)),before,'Public demo must preserve storage');
      if(['edited-unapproved','expired'].includes(scenario)) {
        await page.goto('http://127.0.0.1:3000/a.html?preview=local');
        await page.evaluate(()=>{go('detail','denim');openSheet()});
        assert.equal(await page.locator('#fit-entry').count(),0,'Local preview honors local visibility rules');
      }
      assert.deepEqual(errors,[],scenario);
      await context.close();
    }
    console.log('PASS: public demo works with fresh, edited/unapproved, expired, corrupt and blocked browser storage; recommendation; original data preserved; local preview gating retained.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
