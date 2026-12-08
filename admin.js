const S = FitStore, e = S.escape;
let db, currentId = 'denim', role = 'author', working, dirty = false;
const statusClass = s => ({ '검수 대기': 'pending', '검수 완료': 'approved', '수정 요청': 'returned' }[s] || '');
const pill = s => `<span class="pill ${statusClass(s)}">${s}</span>`;
const product = () => PRODUCTS.find(p => p.id === currentId);
const record = () => db.records[currentId];
const dateText = v => v ? new Date(v).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' }) : '기존 데이터';
const dateInput = v => v ? new Date(Date.parse(v) + 9 * 3600000).toISOString().slice(0, 16) : '';
function notice(message) { document.getElementById('notice').textContent = message; }
function boot() {
  try { db = S.load(); working = S.clone(record().draft); render(); }
  catch (err) { notice(err.message); }
}
function choose(id) {
  if (dirty && !confirm('저장하지 않은 변경사항이 있습니다. 이동할까요?')) return;
  currentId = id; working = S.clone(record().draft); dirty = false; notice(''); render();
}
function renderList() {
  document.getElementById('stats').innerHTML = ['미입력', '검수 대기', '검수 완료', '수정 요청'].map(s => `<div class="stat"><span>${s}</span><b>${Object.values(db.records).filter(r => r.status === s).length.toString().padStart(2, '0')}</b></div>`).join('');
  const query = document.getElementById('search').value.toLowerCase();
  document.getElementById('products').innerHTML = PRODUCTS.filter(p => `${db.records[p.id].draft.name} ${db.records[p.id].draft.productNumber}`.toLowerCase().includes(query)).map(p => `<button class="product ${p.id === currentId ? 'selected' : ''}" data-product="${p.id}" aria-pressed="${p.id === currentId}"><span class="product-icon">${({ denim: '♧', tee: '♧', shirt: '♧', cardigan: '♧', skirt: '♧', bag: '▱' })[p.id]}</span><span class="product-info"><small>${e(db.records[p.id].draft.productNumber)}</small><strong>${e(db.records[p.id].draft.name)}</strong>${pill(db.records[p.id].status)}</span><span class="hint">›</span></button>`).join('') || '<p class="hint" style="padding:20px">검색 결과가 없습니다.</p>';
}
function field(label, path, value, type = 'text', extra = '') {
  return `<label class="field">${label}<input data-path="${path}" type="${type}" value="${e(value)}" ${extra}></label>`;
}
function render() {
  renderList();
  const r = record(), p = product(), d = working;
  document.querySelectorAll('[data-role]').forEach(b => { b.classList.toggle('active', b.dataset.role === role); b.setAttribute('aria-pressed', String(b.dataset.role === role)); });
  document.getElementById('editor').innerHTML = `
    <div class="editor-head"><div><small>상품 데이터 · ${e(p.id)}</small><h2>${e(d.name)}</h2><small>${p.sizes.length}개 판매 사이즈 · 비교 단위 단면(cm)</small></div>${pill(r.status)}</div>
    <div class="editor-body">
    ${p.id === 'denim' && d.waistMode === 'unknown' ? '<div class="callout">ⓘ &nbsp; 허리값 72·76·80cm의 둘레 여부 확인이 필요합니다.<br>측정 방식을 확인하고 임시 추천 기준을 검토한 뒤 승인해주세요. 엉덩이는 데이터가 없어 비교에서 제외했습니다.</div>' : ''}
    ${r.reason ? `<div class="callout"><strong>수정 요청 사유</strong><br>${e(r.reason)}</div>` : ''}
    <form id="data-form" novalidate><fieldset style="border:0;padding:0;margin:0;min-width:0" ${role === 'reviewer' ? 'disabled' : ''}>
    <div class="section"><div class="section-title"><span class="step">01</span><h3>상품 기본 정보</h3></div><div class="grid2">${field('상품 번호', 'productNumber', d.productNumber)}${field('상품명', 'name', d.name)}</div></div>
    <div class="section"><div class="section-title"><span class="step">02</span><h3>사이즈별 실측값</h3></div><p class="hint">모든 판매 사이즈를 입력해주세요. 데이터가 없는 부위는 비교 제외로 유지하세요.</p>
    <label class="field">허리 원본 측정 방식<select data-path="waistMode"><option value="unknown" ${d.waistMode === 'unknown' ? 'selected' : ''}>확인 필요</option><option value="flat" ${d.waistMode === 'flat' ? 'selected' : ''}>단면(cm)</option><option value="circumference" ${d.waistMode === 'circumference' ? 'selected' : ''}>둘레(cm) → 2로 나누어 비교</option></select></label>
    <div class="part-controls">${S.parts.map(f => `<label><input type="checkbox" data-path="parts.${f.key}.enabled" ${d.parts[f.key].enabled ? 'checked' : ''}>${f.label} <small>${d.parts[f.key].enabled ? '비교 사용' : '비교 제외'}</small></label>`).join('')}</div>
    <table><thead><tr><th>사이즈</th>${S.parts.map(f => `<th>${f.label} ${f.key === 'waist' ? (d.waistMode === 'circumference' ? '둘레' : d.waistMode === 'unknown' ? '(방식 미확인)' : '단면') : '단면'}<br><small>cm</small></th>`).join('')}</tr></thead><tbody>${p.sizes.map(s => `<tr><td>${e(s.size)}</td>${S.parts.map(f => `<td>${d.parts[f.key].enabled ? `<input aria-label="${f.label} ${e(s.size)}" data-part="${f.key}" data-size="${e(s.size)}" inputmode="decimal" value="${e(d.parts[f.key].values[s.size])}"><span class="normalized" data-normalized="${f.key}:${e(s.size)}"></span>` : '<small>비교 제외</small>'}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <p class="hint">허리 원본값은 유지되며, 둘레 선택 시 비교값만 ½로 환산합니다.</p><div class="guide-grid">${S.parts.filter(f => d.parts[f.key].enabled).map(f => `<label class="field">${f.label} 측정 방법 안내<textarea data-path="parts.${f.key}.guide">${e(d.parts[f.key].guide)}</textarea></label>`).join('')}</div>
    ${r.originalMeasure ? `<details><summary class="hint">기존 상품 실측 원본 보기</summary><table><thead><tr><th>사이즈</th>${r.originalMeasure.cols.map(c => `<th>${e(c)}</th>`).join('')}</tr></thead><tbody>${Object.entries(r.originalMeasure.rows).map(([size, values]) => `<tr><td>${e(size)}</td>${values.map(v => `<td>${e(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></details>` : ''}</div>
    <div class="section"><div class="section-title"><span class="step">03</span><h3>추천 기준</h3></div><table><thead><tr><th>비교 부위</th><th>가중치 (%)</th><th>허용 오차 (cm)</th></tr></thead><tbody>${S.parts.map(f => `<tr><td>${f.label}</td><td>${d.parts[f.key].enabled ? `<input aria-label="${f.label} 가중치" data-path="parts.${f.key}.weight" inputmode="decimal" value="${e(d.parts[f.key].weight)}">` : '<small>비교 제외</small>'}</td><td>${d.parts[f.key].enabled ? `<input aria-label="${f.label} 허용 오차" data-path="parts.${f.key}.tolerance" inputmode="decimal" value="${e(d.parts[f.key].tolerance)}">` : '—'}</td></tr>`).join('')}</tbody></table><div class="grid2">${field('유사 사이즈: 최저 점수와의 차이 이내', 'similar', d.similar)}${field('추천 불가: 한 부위라도 허용 오차의 N배 초과', 'rejectMultiplier', d.rejectMultiplier)}</div><p class="hint">점수 = Σ(가중치 × |단면 차이| ÷ 허용 오차) ÷ 100. 낮을수록 유사합니다.<br>품절 사이즈는 추천에서 제외합니다. 비교 부위가 없으면 추천 기능을 숨깁니다.</p></div>
    <div class="section"><div class="section-title"><span class="step">04</span><h3>노출 기간</h3></div><div class="grid2">${field('시작 일시 (한국 시간)', 'start', dateInput(d.start), 'datetime-local')}${field('종료 일시 (한국 시간)', 'end', dateInput(d.end), 'datetime-local')}</div><p class="hint">비워두면 기간 제한 없이 사용합니다. 마지막 승인본만 지정 기간에 노출됩니다.</p></div></fieldset></form>
    <div id="validation" aria-live="polite"></div>
    ${role === 'reviewer' ? '<label class="field" style="margin:20px 0">수정 요청 사유<textarea id="reason" placeholder="보완이 필요한 항목과 사유를 입력해주세요."></textarea></label>' : ''}
    <div class="section"><div class="section-title"><h3>운영 기록</h3></div><p class="hint">${r.approved ? `마지막 승인: ${r.approved.source === 'demo' ? '시연용 기본 데이터' : dateText(r.approved.approvedAt)} · 작성 중 변경은 재승인 전까지 쇼핑몰에 반영되지 않습니다.` : '승인 데이터가 없습니다. 쇼핑몰에서 추천 기능이 숨겨집니다.'}</p><div class="history">${r.history.length ? r.history.slice().reverse().map(h => `<p>${dateText(h.at)} · ${e(h.action)}${h.reason ? `<br>↳ ${e(h.reason)}` : ''}</p>`).join('') : '아직 검수 이력이 없습니다.'}</div></div></div>
    <div class="actions"><span class="hint">${role === 'author' ? '작성자 모드 · 저장 후 검수를 요청하세요' : '검토자 모드 · 제출 데이터를 확인하세요'}</span>${role === 'author' ? '<button id="save" class="secondary">임시 저장</button><button id="submit" class="primary">검수 요청 →</button>' : `<button id="return" class="secondary" ${r.status !== '검수 대기' ? 'disabled' : ''}>수정 요청</button><button id="approve" class="primary">승인</button>`}</div>`;
  validateUI();
}
function validateUI() {
  const errors = S.validate(working, product());
  document.getElementById('validation').innerHTML = errors.length ? `<div class="validation"><ul>${errors.map(err => `<li>${e(err)}</li>`).join('')}</ul></div>` : '<div class="valid">✓ 검수 요청에 필요한 입력이 완료되었습니다.</div>';
  const button = document.getElementById(role === 'author' ? 'submit' : 'approve');
  button.disabled = errors.length > 0 || (role === 'reviewer' && record().status !== '검수 대기');
  for (const input of document.querySelectorAll('[data-part]')) {
    const raw = working.parts[input.dataset.part].values[input.dataset.size];
    input.setAttribute('aria-invalid', String(!String(raw).trim() || !Number.isFinite(Number(raw)) || Number(raw) < 1 || Number(raw) > 200));
    const value = S.normalized(working, input.dataset.part, input.dataset.size);
    input.nextElementSibling.textContent = input.dataset.part === 'waist' && working.waistMode === 'circumference' && String(raw).trim() && Number.isFinite(value) ? `단면 ${Number(value.toFixed(2))}cm` : '';
  }
}
function change(event) {
  const el = event.target;
  if (role !== 'author' || (!el.dataset.path && !el.dataset.part)) return;
  if (el.dataset.part) working.parts[el.dataset.part].values[el.dataset.size] = el.value;
  else {
    const keys = el.dataset.path.split('.'), last = keys.pop();
    let target = working; for (const k of keys) target = target[k];
    target[last] = el.type === 'checkbox' ? el.checked : el.type === 'datetime-local' ? (el.value ? new Date(el.value + '+09:00').toISOString() : '') : el.value;
  }
  dirty = true;
  if (el.type === 'checkbox' || el.tagName === 'SELECT') render(); else validateUI();
}
function persist(action) {
  const r = record(), backup = S.clone(r);
  if (['검수 요청', '승인'].includes(action) && S.validate(working, product()).length) return;
  if (action === '임시 저장' || action === '검수 요청') {
    r.draft = S.clone(working);
    if (action === '검수 요청') r.status = '검수 대기';
    else if (dirty && r.status !== '수정 요청') r.status = '미입력';
  } else {
    if (r.status !== '검수 대기') return;
    if (action === '수정 요청') {
      const reason = document.getElementById('reason').value.trim();
      if (!reason) { notice('수정 요청 사유를 입력해주세요'); document.getElementById('reason').focus(); return; }
      r.reason = reason; r.status = '수정 요청';
    } else { r.approved = { ...S.clone(r.draft), approvedAt: new Date().toISOString() }; r.status = '검수 완료'; r.reason = ''; }
  }
  if (action !== '임시 저장') r.history.push({ action, at: new Date().toISOString(), reason: action === '수정 요청' ? r.reason : '' });
  try { S.save(db); dirty = false; render(); notice(`${action}이 완료되었습니다.`); }
  catch (err) { db.records[currentId] = backup; notice(err.message); }
}
document.getElementById('search').addEventListener('input', renderList);
document.getElementById('products').addEventListener('click', event => { const b = event.target.closest('[data-product]'); if (b) choose(b.dataset.product); });
document.getElementById('editor').addEventListener('input', change);
document.getElementById('editor').addEventListener('change', event => { if (event.target.type === 'checkbox' || event.target.tagName === 'SELECT') change(event); });
document.getElementById('editor').addEventListener('submit', event => event.preventDefault());
document.getElementById('editor').addEventListener('click', event => { const action = { save: '임시 저장', submit: '검수 요청', approve: '승인', return: '수정 요청' }[event.target.id]; if (action) persist(action); });
document.querySelectorAll('[data-role]').forEach(b => b.addEventListener('click', () => {
  if (dirty && !confirm('저장하지 않은 변경사항이 있습니다. 역할을 전환할까요?')) return;
  role = b.dataset.role; working = S.clone(record().draft); dirty = false; render(); notice('');
}));
document.getElementById('reset').addEventListener('click', () => { if (!confirm('운영 데이터를 초기 상태로 되돌릴까요? 승인본·작성 중 데이터·검수 이력이 삭제됩니다.')) return; try { S.reset(); dirty = false; boot(); notice('운영 데이터를 초기화했습니다.'); } catch (err) { notice(err.message); } });
// Keep reset reachable when the viewport changes as well as on mobile startup.
const compactLayout = matchMedia('(max-width:850px)');
function placeReset() { (compactLayout.matches ? document.querySelector('main') : document.querySelector('aside')).append(document.getElementById('reset')); }
compactLayout.addEventListener('change', placeReset);
placeReset();
window.addEventListener('beforeunload', event => { if (dirty) { event.preventDefault(); event.returnValue = ''; } });
window.addEventListener('storage', event => { if (event.key === S.KEY) notice('다른 화면에서 데이터가 변경됐습니다. 새로고침 후 확인해주세요.'); });
boot();
