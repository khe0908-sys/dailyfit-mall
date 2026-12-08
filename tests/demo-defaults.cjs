const vm = require('node:vm');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const storage = new Map();
const context = vm.createContext({window:{},localStorage:{
  getItem:key=>storage.get(key)??null,
  setItem:(key,value)=>storage.set(key,value)
}});
vm.runInContext(fs.readFileSync('products.js','utf8'),context);
vm.runInContext(fs.readFileSync('fit-store.js','utf8'),context);
const store = context.window.FitStore;
const legacy = () => {
  const db=store.initial({demo:false});delete db.demoDefaultsVersion;return db;
};
const seed = db => storage.set(store.KEY,JSON.stringify(db));

assert.equal(store.load().records.denim.status,'검수 완료');
assert.equal(store.published('denim').source,'demo');
assert.equal(store.normalized(store.published('denim'),'waist','S'),36);
assert.equal(store.published('denim').parts.hip.enabled,false);
assert.equal(store.validate(store.published('denim'),vm.runInContext('PRODUCTS[0]',context)).length,0);

const old=legacy();old.records.skirt.draft.name='보존할 스커트';seed(old);
const upgraded=store.load();
assert.equal(upgraded.records.denim.approved.source,'demo');
assert.equal(upgraded.records.skirt.draft.name,'보존할 스커트');
assert.equal(upgraded.revision,1);
assert.equal(store.load().revision,1,'Migration runs only once');

for (const approved of [false,true]) {
  const edited=legacy();
  edited.records.denim.draft.name='내가 수정한 데님';
  edited.records.denim.history=[{action:'검수 요청',at:'2026-12-07T00:00:00Z'}];
  if (approved) edited.records.denim.approved={...JSON.parse(JSON.stringify(edited.records.denim.draft)),waistMode:'circumference'};
  const original=JSON.stringify(edited.records.denim);seed(edited);
  assert.equal(JSON.stringify(store.load().records.denim),original,'Preserve all local edits and approvals');
  if (!approved) assert.equal(store.published('denim'),null,'Do not silently approve edited drafts');
}

store.reset();assert.equal(store.published('denim').source,'demo');
const snapshot=store.load(),stale=store.load();store.save(snapshot);
assert.throws(()=>store.save(stale),/다른 화면/);
console.log('PASS: fresh defaults; normalized measurements; untouched legacy upgrade; existing drafts/approvals/history preserved; migration idempotency; reset; stale-write protection.');
