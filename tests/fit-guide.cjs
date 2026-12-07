const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || '/usr/bin/chromium',headless:true,args:['--no-sandbox']});
  try {
    for (const width of [320,390,1440]) {
      const context = await browser.newContext({viewport:{width,height:900}});
      const page = await context.newPage(), errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.goto('http://127.0.0.1:3000/a.html');
      await page.evaluate(()=>{go('detail','denim');openSheet();});
      assert.equal(await page.locator('#fit-entry').count(),0);
      assert.equal(await page.evaluate(()=>dailyfitEvents.length),0);
      // Approved fixture is confined to this isolated test context.
      await page.evaluate(()=>{
        const db=FitStore.load(),r=db.records.denim;
        r.draft.waistMode='circumference';r.approved=FitStore.clone(r.draft);
        FitStore.save(db);refreshApproval();
      });
      await page.waitForFunction(()=>dailyfitEvents.some(e=>e.event==='size_recommend_view'));
      await page.evaluate(()=>{render();render();});
      await page.locator('#fit-entry').click();
      assert.equal(await page.locator('.fit-measure svg[role=img]').count(),2);
      assert.match(await page.locator('.fit-measure svg').first().getAttribute('aria-label'),/허리 밴드 양 끝/);
      assert.equal(await page.locator('#fit-hip').count(),0);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && document.querySelector('.fit-sheet').scrollWidth<=document.querySelector('.fit-sheet').clientWidth),true);
      await page.getByRole('button',{name:'추천 사이즈 확인하기'}).click();
      assert.equal(await page.locator('[aria-invalid=true]').count(),2);
      await page.locator('#fit-waist').fill('36');await page.locator('#fit-thigh').fill('31');
      await page.getByRole('button',{name:'추천 사이즈 확인하기'}).click();
      assert.match(await page.locator('.fit-result').innerText(),/추천 사이즈 S/);
      const events=await page.evaluate(()=>dailyfitEvents);
      for (const name of ['size_recommend_view','size_recommend_click','size_input_start','size_input_error','size_input_complete']) assert.equal(events.filter(e=>e.event===name).length,1,name);
      for (const e of events) {
        assert.equal(e.device,width<768?'mobile':'desktop');assert.equal(e.guide_variant,'illustration');
        assert.equal(e.product_id,'denim');assert.equal(typeof e.page_id,'string');assert.equal('values' in e,false);
      }
      await page.goto('http://127.0.0.1:3000/a.html?fitGuide=text');
      await page.evaluate(()=>{go('detail','denim');openSheet();});await page.locator('#fit-entry').click();
      assert.equal(await page.locator('.fit-measure svg').count(),0);
      assert.match(await page.locator('#fit-guide-waist').innerText(),/허리 밴드/);
      assert.equal(await page.evaluate(()=>dailyfitEvents.find(e=>e.event==='size_recommend_click').guide_variant),'text');
      assert.deepEqual(errors,[]);await context.close();
    }
    console.log('PASS: 320/390/1440px; approval gating; diagrams; text comparison; validation and recommendation; exposure deduplication; device/variant events.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exit(1)});
