// Collects Middle East data: ships through Hormuz and Bab el-Mandeb, the Brent oil price and betting odds. No keys and no cost. Started hourly by the cuba-planes Worker on Cloudflare, with the GitHub timer as a backup.
import fs from 'node:fs/promises';
import { collectTravel } from './travel.mjs';
import { fileURLToPath } from 'node:url';

const DIR = process.env.DATA_DIR || fileURLToPath(new URL('./data', import.meta.url)), AGENT = 'mideast-tracker (https://github.com/0xc0le/mideast-tracker)';
const fetchOk = async (url) => {
  const r = await fetch(url, { headers: { 'user-agent': AGENT }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`${new URL(url).host} answered HTTP ${r.status}`);
  return r;
};
const D = /^20\d\d-\d\d-\d\d$/, ago = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);

// IMF PortWatch. One row per day: [date, Hormuz ships, Hormuz tankers, Bab el-Mandeb ships]
export const SHIPS = () => 'https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services/Daily_Chokepoints_Data/FeatureServer/0/query?' + new URLSearchParams({ where: `portid IN ('chokepoint4','chokepoint6') AND date>=DATE '${ago(395)}'`, outFields: 'date,portid,portname,n_total,n_tanker', orderByFields: 'date DESC', resultRecordCount: 1000, returnGeometry: false, f: 'json' });
export function parseShips(j, now = Date.now()) {
  if (!Array.isArray(j?.features)) throw new Error(`Unexpected reply from PortWatch: ${j?.error?.code ?? ''} ${j?.error?.message ?? ''} ${(j?.error?.details || []).join(' ')}`.trim());
  const by = new Map(), n = (v) => Number.isInteger(v) && v >= 0 && v < 1000 ? v : null;
  for (const { attributes: a } of j.features) {
    if (!D.test(a?.date) || Date.parse(a.date) > now) continue;
    const r = by.get(a.date) || [a.date, null, null, null];
    if (a.portid === 'chokepoint6' && /Hormuz/.test(a.portname)) { r[1] = n(a.n_total); r[2] = n(a.n_tanker); } else if (a.portid === 'chokepoint4' && /Mande[bl]/.test(a.portname)) r[3] = n(a.n_total); else continue;
    by.set(a.date, r);
  }
  const rows = [...by.values()].sort((x, y) => x[0].localeCompare(y[0]));
  if (rows.length < 300) throw new Error(`Only ${rows.length} usable days`);
  return rows;
}
// Brent spot price, published by the US Energy Information Administration through FRED: [date, dollars]
export function parseOil(csv) {
  const rows = csv.trim().split(/\r?\n/).slice(1).map((l) => l.split(',')).filter(([d, v]) => D.test(d) && +v > 0 && +v < 1000).map(([d, v]) => [d, +v]);
  if (rows.length < 20) throw new Error('No usable oil prices');
  return rows;
}

const list = (v) => { try { const a = typeof v === 'string' ? JSON.parse(v) : v; return Array.isArray(a) ? a : []; } catch { return []; } };
const num = (v) => v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v);
const PLACE = /\b(iran|iranian|israel|israeli|hezbollah|lebanon|houthis?|yemen|hormuz|gaza|hamas|iraq|kuwait|saudi|bahrain|qatar|uae|kharg|qeshm)\b/i;
const TOPIC = /\b(invades?|invasion|blockades?|military|clash|attacks?|strikes?|war|ceasefire|truce|peace|nuclear|enrichment|uranium|hormuz|deal|agreement|talks|meeting|forces enter|troops|ground)\b/i;
// The most traded open market from each event, so one question with ten dates doesn't fill the list.
export function pickMarkets(searches, now = Date.now()) {
  const by = new Map();
  for (const s of searches) {
    if (!Array.isArray(s?.events)) throw new Error('Unexpected reply from the odds search');
    for (const e of s.events) for (const m of e.markets || []) {
      const q = String(m.question || ''), yes = list(m.outcomes).findIndex((o) => /^yes$/i.test(o)), token = list(m.clobTokenIds)[yes], end = Date.parse(m.endDate || e.endDate);
      if (!PLACE.test(q) || !TOPIC.test(q) || m.closed || m.active === false || yes < 0 || !/^\d+$/.test(token || '') || end < now) continue;
      const bid = num(m.bestBid), ask = num(m.bestAsk), p = bid != null && ask != null && ask >= bid && ask - bid <= .1 ? (bid + ask) / 2 : num(m.lastTradePrice) ?? num(list(m.outcomePrices)[yes]), volume = num(m.volumeNum) ?? num(m.volume) ?? 0;
      if (p == null || p < .01 || p > .99 || volume < 50000) continue;
      const key = String(e.id ?? e.slug ?? token), old = by.get(key);
      if (!old || volume > old.volume) by.set(key, { token, question: q, end: Number.isFinite(end) ? new Date(end).toISOString() : null, p: Math.round(p * 1e4) / 1e4, volume: Math.round(volume), week: num(m.oneWeekPriceChange) });
    }
  }
  return [...by.values()].sort((a, b) => b.volume - a.volume).slice(0, 7);
}

async function save(name, make) {
  const file = `${DIR}/${name}.json`, old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => ({}));
  let out;
  try { out = { checked: new Date().toISOString(), ...await make() }; console.log(`${name}: updated`); }
  catch (e) { out = { ...old, error: e.message.slice(0, 200), tried: new Date().toISOString() }; console.log(`${name}: ${e.message}`); process.exitCode = 1; }   // keep the last good data
  await fs.mkdir(DIR, { recursive: true }); await fs.writeFile(file, JSON.stringify(out) + '\n');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await save('ships', async () => {
    for (let i = 1; ; i++) try { return { rows: parseShips(await (await fetchOk(SHIPS())).json()) }; }       // this service sometimes answers with a passing error
    catch (e) { if (i === 4) throw e; console.log(`ships, try ${i}: ${e.message}`); await new Promise((ok) => setTimeout(ok, i * 8000)); }
  });
  await save('oil', async () => ({ rows: parseOil(await (await fetchOk(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=DCOILBRENTEU&cosd=${ago(60)}`)).text()) }));
  await save('markets', async () => ({ markets: pickMarkets(await Promise.all(['iran', 'israel', 'houthi'].map(async (q) => (await fetchOk(`https://gamma-api.polymarket.com/public-search?q=${q}&events_status=active&limit_per_type=40`)).json()))) }));
  const same = ['Bahrain', 'Egypt', 'Gaza', 'Iran', 'Iraq', 'Israel', 'Jordan', 'Kuwait', 'Lebanon', 'Oman', 'Qatar', 'Saudi Arabia', 'Syria', 'United Arab Emirates', 'Yemen'];
  const old = await fs.readFile(`${DIR}/travel.json`, 'utf8').then(JSON.parse).catch(() => ({})), { out, bad } = await collectTravel(old, { places: { ...Object.fromEntries(same.map((n) => [n, n])), 'The West Bank': 'West Bank' }, agent: AGENT });
  await fs.writeFile(`${DIR}/travel.json`, JSON.stringify(out, null, 1) + '\n'); console.log('travel: ' + (bad.join('. ') || 'updated')); if (bad.length) process.exitCode = 1;
}
