/* Shared, versioned local prototype data. Drafts never replace an approved snapshot. */
(function () {
  const KEY = 'dailyfit.operations.v1';
  const parts = [
    { key: 'waist', label: '허리', guide: '단추와 지퍼를 잠그고 평평하게 놓아 허리 밴드의 양 끝을 재주세요.' },
    { key: 'hip', label: '엉덩이', guide: '평평하게 놓고 엉덩이의 가장 넓은 부분을 가로로 재주세요.' },
    { key: 'thigh', label: '허벅지', guide: '가랑이 바로 아래에서 다리 한쪽의 가로 너비를 재주세요.' }
  ];
  const clone = v => JSON.parse(JSON.stringify(v));
  const number = v => String(v).trim() !== '' && Number.isFinite(Number(v));
  // Published demo defaults use the PRD's example measurements, not real sales data.
  // demo:false is useful for testing the unreviewed author/reviewer workflow.
  function initial({ demo = true } = {}) {
    return { version: 1, demoDefaultsVersion: 1, revision: 0, records: Object.fromEntries(PRODUCTS.map(p => {
      const denim = p.id === 'denim';
      const draft = { productNumber: p.id, name: p.name, waistMode: denim ? 'unknown' : 'flat', start: '', end: '', similar: 0.2, rejectMultiplier: 2,
        parts: Object.fromEntries(parts.map(f => [f.key, { enabled: denim && f.key !== 'hip', weight: f.key === 'waist' ? 65 : f.key === 'thigh' ? 35 : 0, tolerance: f.key === 'thigh' ? 1.5 : 2, guide: f.guide,
          values: Object.fromEntries(p.sizes.map(s => [s.size, denim && f.key !== 'hip' ? p.measure.rows[s.size][f.key === 'waist' ? 0 : 1] : ''])) }])) };
      const demoDenim = demo && denim;
      if (demoDenim) draft.waistMode = 'circumference';
      const verified = demoDenim || (!!p.measure && !denim);
      return [p.id, { status: verified ? '검수 완료' : denim ? '검수 대기' : '미입력', draft,
        approved: verified ? { ...clone(draft), approvedAt: null, ...(demoDenim ? { source: 'demo' } : {}) } : null, originalMeasure: clone(p.measure), reason: '', history: [] }];
    })) };
  }
  function load() {
    const raw = localStorage.getItem(KEY);
    if (!raw) { const db = initial(); localStorage.setItem(KEY, JSON.stringify(db)); return db; }
    const db = JSON.parse(raw);
    if (db.version !== 1 || !db.records || PRODUCTS.some(p => !db.records[p.id])) throw new Error('저장 데이터 형식을 확인해주세요. 데이터 초기화로 복구할 수 있습니다.');
    if (!db.demoDefaultsVersion) {
      // Upgrade only the old untouched denim seed. Preserve edits, approvals and history.
      const previous = initial({ demo: false }).records.denim;
      if (JSON.stringify(db.records.denim) === JSON.stringify(previous)) db.records.denim = initial().records.denim;
      db.demoDefaultsVersion = 1;
      db.revision++;
      localStorage.setItem(KEY, JSON.stringify(db));
    }
    return db;
  }
  function save(db) {
    const current = load();
    if (current.revision !== db.revision) throw new Error('다른 화면에서 데이터가 변경됐습니다. 새로고침 후 다시 시도해주세요.');
    const next = clone(db); next.revision++;
    localStorage.setItem(KEY, JSON.stringify(next)); db.revision = next.revision;
  }
  function normalized(d, key, size) { return Number(d.parts[key].values[size]) / (key === 'waist' && d.waistMode === 'circumference' ? 2 : 1); }
  function validate(d, p) {
    const errors = [];
    if (!d.productNumber.trim() || !d.name.trim()) errors.push('상품 번호·상품명을 입력해주세요');
    const active = parts.filter(f => d.parts[f.key].enabled);
    if (active.some(f => f.key === 'waist') && !['flat', 'circumference'].includes(d.waistMode)) errors.push('허리 실측의 둘레·단면 여부를 확인해주세요');
    for (const f of active) {
      const part = d.parts[f.key];
      for (const s of p.sizes) {
        const raw = part.values[s.size];
        if (!number(raw) || Number(raw) < 1 || Number(raw) > 200 || normalized(d, f.key, s.size) < 1) errors.push(`${f.label} ${s.size}: 숫자(cm)로 입력해주세요`);
      }
      if (!part.guide.trim()) errors.push(`${f.label}: 측정 방법 안내를 입력해주세요`);
    }
    if (active.length && (active.some(f => !number(d.parts[f.key].weight) || Number(d.parts[f.key].weight) < 0) || Math.abs(active.reduce((n, f) => n + Number(d.parts[f.key].weight), 0) - 100) > 0.000001)) errors.push('가중치 합계를 100%로 입력해주세요');
    if (active.some(f => !number(d.parts[f.key].tolerance) || Number(d.parts[f.key].tolerance) <= 0)) errors.push('허용 오차를 확인해주세요');
    if (active.length && (!number(d.similar) || Number(d.similar) < 0 || !number(d.rejectMultiplier) || Number(d.rejectMultiplier) <= 0)) errors.push('유사 사이즈·추천 불가 판단 기준을 확인해주세요');
    if ((d.start && !Number.isFinite(Date.parse(d.start))) || (d.end && !Number.isFinite(Date.parse(d.end))) || (d.start && d.end && Date.parse(d.end) < Date.parse(d.start))) errors.push('노출 기간을 확인해주세요');
    return [...new Set(errors)];
  }
  function eligible(id, d, now) {
    const p = PRODUCTS.find(p => p.id === id);
    if (!d || validate(d, p).length || (d.start && now < Date.parse(d.start)) || (d.end && now > Date.parse(d.end))) return null;
    return d;
  }
  function published(id, now = Date.now()) { return eligible(id, load().records[id]?.approved, now); }
  // Public demos do not read or write a visitor's operational browser storage.
  function demoPublished(id, now = Date.now()) { return eligible(id, initial().records[id]?.approved, now); }
  const escape = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  window.FitStore = { KEY, parts, clone, initial, load, save, validate, normalized, published, demoPublished, escape, reset() { localStorage.setItem(KEY, JSON.stringify(initial())); } };
})();
