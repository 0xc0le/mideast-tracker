const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const J = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', f), 'utf8')), D = /^\d{4}-\d\d-\d\d$/, L = ['calm', 'tense', 'attacks', 'war'];
const now = Date.parse('2026-12-29T12:00:00Z'), day = (i) => new Date(Date.parse('2026-01-01') + i * 864e5).toISOString().slice(0, 10);
test('ships: pairs the two straits by day, refuses a changed format', async () => {
  const { parseShips } = await import('../collect.mjs'), f = (date, portid, portname, n_total, n_tanker = 1) => ({ attributes: { date, portid, portname, n_total, n_tanker } }), features = [];
  for (let i = 0; i < 330; i++) features.push(f(day(i), 'chokepoint6', 'Strait of Hormuz', i % 9), f(day(i), 'chokepoint4', 'Bab el-Mandeb Strait', 20));
  features.push(f('2027-05-01', 'chokepoint6', 'Strait of Hormuz', 5), f(day(1), 'chokepoint6', 'Panama Canal', 99));
  const r = parseShips({ features }, now); assert.equal(r.length, 330); assert.deepEqual(r[1], [day(1), 1, 1, 20]);
  assert.throws(() => parseShips({ error: {} }, now)); assert.throws(() => parseShips({ features: features.slice(0, 9) }, now));
});
test('oil: skips days without a price', async () => {
  const { parseOil } = await import('../collect.mjs'), rows = Array.from({ length: 25 }, (_, i) => `${day(i)},${80 + i}.5`);
  assert.deepEqual(parseOil(['observation_date,DCOILBRENTEU', ...rows, '2026-02-01,', '2026-02-02,.'].join('\n')).at(-1), [day(24), 104.5]); assert.throws(() => parseOil('<html>'));
});
test('odds: open conflict markets, one per event', async () => {
  const { pickMarkets } = await import('../collect.mjs'); let id = 1; const m = (question, o) => ({ question, outcomes: '["Yes","No"]', clobTokenIds: `["${id++}","2"]`, bestBid: .3, bestAsk: .32, volumeNum: 1e6, endDate: '2027-01-31', ...o });
  const r = pickMarkets([{ events: [{ id: 1, markets: [m('US strikes Iran by Jan 15?'), m('US strikes Iran by Jan 31?', { volumeNum: 2e6 }), m('US strikes Iran by Dec 1?', { endDate: '2026-12-01', volumeNum: 9e6 })] }, { id: 2, markets: [m('Israel wins Eurovision?'), m('Israel x Lebanon ceasefire?', { closed: true })] }] }, { events: [] }], now);
  assert.deepEqual(r.map((x) => [x.question, x.p]), [['US strikes Iran by Jan 31?', .31]]);
});
test('hand-kept files are complete', () => {
  const s = J('situation.json'), e = J('events.json'), ok = (x, n) => L.includes(x.level) && x.summary?.length > 20 && x.summary.length <= n && /^https:/.test(x.url), soon = Date.now() + 6e5;
  assert.ok(ok(s, 240) && Date.parse(s.checked) <= soon); assert.deepEqual(s.fronts.map((f) => f.id), ['hormuz', 'lebanon', 'yemen', 'gaza', 'iraq', 'gulf']);
  for (const f of s.fronts) assert.ok(ok(f, 220) && f.name, f.id);
  const c = Object.values(s.advisories.levels).flat(); assert.ok(Date.parse(s.advisories.checked) <= soon && c.length >= 13 && new Set(c).size === c.length && Object.keys(s.advisories.levels).every((l) => '1234'.includes(l)));
  for (const x of e) {
    assert.ok(D.test(x.date) && Date.parse(x.date) <= Date.now() + 864e5 && x.label.length <= 60 && x.detail.length <= 260 && /^https:/.test(x.url) && ['official', 'reported'].includes(x.basis) && ['military', 'maritime', 'diplomacy', 'nuclear', 'flights', 'politics'].includes(x.kind) && (!x.time || !Number.isNaN(Date.parse(x.time))), x.label);
    assert.ok(!('place' in x || 'lat' in x || 'lon' in x) || x.place && x.lon > 22 && x.lon < 68 && x.lat > 9 && x.lat < 44, `${x.label}: place`);
  }
  assert.deepEqual(e.map((x) => x.date), e.map((x) => x.date).sort());
});
