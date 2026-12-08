const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || '/usr/bin/chromium', headless:true, args:['--no-sandbox']});
try {
const context = await browser.newContext({timezoneId:'Asia/Seoul', viewport:{width:1440,height:1000}});
const admin = await context.newPage(), shop = await context.newPage();
const errors=[]; for (const p of [admin,shop]) p.on('pageerror',e=>errors.push(e.message));
const goShop = async () => { await shop.goto('http://127.0.0.1:3000/a.html?preview=local'); await shop.evaluate(()=>{go('detail','denim');openSheet();}); };
await admin.goto('http://127.0.0.1:3000/admin.html');
// Start from an unreviewed fixture to exercise the author/reviewer workflow.
await admin.evaluate(()=>localStorage.setItem(FitStore.KEY,JSON.stringify(FitStore.initial({demo:false})))); await admin.reload();
assert.equal(await admin.locator('#submit').isDisabled(),true);
assert.equal(await admin.evaluate(()=>FitStore.load().records.denim.status),'검수 대기');
assert.equal(await admin.evaluate(()=>FitStore.load().records.tee.status),'검수 완료');
await goShop(); assert.equal(await shop.locator('#fit-entry').count(),0); assert.equal(await shop.locator('.radio').count(),3);
await admin.locator('[data-path=waistMode]').selectOption('circumference');
assert.equal(await admin.locator('[data-normalized="waist:S"]').innerText(),'단면 36cm');
assert.equal(await admin.locator('#submit').isEnabled(),true);
for (const [selector,value,message] of [
 ['[aria-label="허리 S"]','','숫자(cm)로 입력해주세요'],
 ['[aria-label="허리 S"]','abc','숫자(cm)로 입력해주세요'],
 ['[aria-label="허리 S"]','201','숫자(cm)로 입력해주세요'],
 ['[aria-label="허리 가중치"]','64','가중치 합계를 100%로 입력해주세요'],
 ['[aria-label="허리 허용 오차"]','0','허용 오차를 확인해주세요']
]) { const el=admin.locator(selector); const old=await el.inputValue(); await el.fill(value); assert.equal(await admin.locator('#submit').isDisabled(),true); assert.ok((await admin.locator('#validation').innerText()).includes(message)); await el.fill(old); }
await admin.locator('[data-path=start]').fill('2026-12-10T12:00');await admin.locator('[data-path=end]').fill('2026-12-09T12:00');assert.ok((await admin.locator('#validation').innerText()).includes('노출 기간을 확인해주세요'));await admin.locator('[data-path=start]').fill(''); await admin.locator('[data-path=end]').fill('');
await admin.locator('[data-path="parts.hip.enabled"]').check();assert.equal(await admin.locator('#submit').isDisabled(),true);await admin.locator('[data-path="parts.hip.enabled"]').uncheck();
await admin.locator('#submit').click();
await admin.locator('[data-role=reviewer]').click();
await admin.locator('#return').click();assert.ok((await admin.locator('#notice').innerText()).includes('사유'));
await admin.locator('#reason').fill('허리 둘레 측정 근거 확인');await admin.locator('#return').click();assert.equal(await admin.evaluate(()=>FitStore.load().records.denim.status),'수정 요청');
await admin.locator('[data-role=author]').click();assert.ok((await admin.locator('.callout').innerText()).includes('허리 둘레 측정 근거 확인'));
await admin.locator('#submit').click();await admin.locator('[data-role=reviewer]').click();await admin.locator('#approve').click();
await shop.waitForSelector('#fit-entry');await shop.locator('#fit-entry').click();
assert.equal(await shop.locator('#fit-hip').count(),0);
await shop.locator('#fit-waist').fill('36');await shop.locator('#fit-thigh').fill('31');await shop.getByRole('button',{name:'추천 사이즈 확인하기'}).click();assert.ok((await shop.locator('.fit-result').innerText()).includes('추천 사이즈 S'));
await shop.getByRole('button',{name:'S 사이즈 선택하기',exact:true}).click();assert.ok((await shop.locator('.radio.on').innerText()).includes('S'));
await admin.locator('[data-role=author]').click();await admin.locator('[aria-label="허리 S"]').fill('74');await admin.locator('#save').click();assert.equal(await admin.evaluate(()=>FitStore.load().records.denim.approved.parts.waist.values.S),'72');
await goShop();await shop.locator('#fit-entry').click();await shop.locator('#fit-waist').fill('36');await shop.locator('#fit-thigh').fill('31');await shop.getByRole('button',{name:'추천 사이즈 확인하기'}).click();assert.ok((await shop.locator('.fit-table').first().innerText()).includes('36cm'));
await admin.locator('#submit').click();await admin.locator('[data-role=reviewer]').click();await admin.locator('#approve').click();
await shop.waitForSelector('#fit-entry');await shop.locator('#fit-entry').click();await shop.locator('#fit-waist').fill('37');await shop.locator('#fit-thigh').fill('31');await shop.getByRole('button',{name:'추천 사이즈 확인하기'}).click();assert.ok((await shop.locator('.fit-table').first().innerText()).includes('37cm'));
const data=await admin.evaluate(()=>FitStore.load());assert.deepEqual(data.records.denim.history.map(h=>h.action),['검수 요청','수정 요청','검수 요청','승인','검수 요청','승인']);
// Time-window gating uses approved data, and drafts never alter its exposure.
assert.equal(await admin.evaluate(()=>{const d=FitStore.load();d.records.denim.approved.start='2099-01-01T00:00:00+09:00';FitStore.save(d);return FitStore.published('denim')}),null);
await goShop();assert.equal(await shop.locator('#fit-entry').count(),0);
await admin.evaluate(()=>{const d=FitStore.load();d.records.denim.approved.start='';d.records.denim.approved.end='2000-01-01T00:00:00Z';FitStore.save(d)});await goShop();assert.equal(await shop.locator('#fit-entry').count(),0);
await admin.evaluate(()=>{const d=FitStore.load();d.records.denim.approved.end='';Object.values(d.records.denim.approved.parts).forEach(p=>p.enabled=false);FitStore.save(d)});await goShop();assert.equal(await shop.locator('#fit-entry').count(),0);
// Optimistic locking rejects stale writers.
assert.equal(await admin.evaluate(()=>{const a=FitStore.load(),b=FitStore.load();FitStore.save(a);try{FitStore.save(b);return false}catch{return true}}),true);
await admin.reload();admin.once('dialog',d=>d.dismiss());await admin.locator('#reset').click();assert.notEqual(await admin.evaluate(()=>FitStore.load().revision),0);
admin.once('dialog',d=>d.accept());await admin.locator('#reset').click();assert.equal(await admin.evaluate(()=>FitStore.load().revision),0);
await admin.screenshot({path:'/tmp/dailyfit-admin-desktop.png',fullPage:true});
await admin.setViewportSize({width:390,height:844});await admin.reload();assert.equal(await admin.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);assert.equal(await admin.locator('#reset').isVisible(),true);await admin.screenshot({path:'/tmp/dailyfit-admin-mobile.png',fullPage:true});
// Missing-data products can be authored and published without inventing measurements.
await admin.setViewportSize({width:1440,height:1000});
await admin.locator('[data-product=skirt]').click();
await admin.locator('[data-path="parts.thigh.enabled"]').check();
await admin.locator('[aria-label="허벅지 S"]').fill('30');await admin.locator('[aria-label="허벅지 M"]').fill('32');await admin.locator('[aria-label="허벅지 가중치"]').fill('100');await admin.locator('#submit').click();await admin.locator('[data-role=reviewer]').click();await admin.locator('#approve').click();
await shop.goto('http://127.0.0.1:3000/a.html?preview=local');await shop.evaluate(()=>{go('detail','skirt');openSheet();});await shop.locator('#fit-entry').click();assert.equal(await shop.locator('#fit-waist').count(),0);await shop.locator('#fit-thigh').fill('31.9');await shop.getByRole('button',{name:'추천 사이즈 확인하기'}).click();assert.ok((await shop.locator('.fit-result').innerText()).includes('추천 사이즈 S'));
await shop.getByRole('button',{name:'실측값 다시 입력하기'}).click();await shop.locator('#fit-thigh').fill('100');await shop.getByRole('button',{name:'추천 사이즈 확인하기'}).click();assert.ok((await shop.locator('.fit-result').innerText()).includes('추천할 수 있는 사이즈가 없어요'));
// Stored text is rendered as text, never markup.
await admin.locator('[data-role=author]').click();await admin.locator('[data-path="parts.thigh.guide"]').fill('<img src=x onerror=alert(1)>');await admin.locator('#submit').click();await admin.locator('[data-role=reviewer]').click();await admin.locator('#approve').click();await shop.waitForSelector('#fit-entry');await shop.locator('#fit-entry').click();assert.equal(await shop.locator('#fit-guide-thigh img').count(),0);
assert.deepEqual(errors,[]);
console.log('PASS: initial states; validation; rejection/re-request/approval; conversion; recommendation; immutable approval; live refresh; exposure; exclusions; stale writes; reset; desktop/mobile. No browser errors.');
} finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exit(1)});
