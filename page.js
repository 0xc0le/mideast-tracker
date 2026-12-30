import { DATA, H, LEVEL, time, day, status, stale, latest } from './status.js';
import { setupMap } from './map.js?v=4';
const $ = (id) => document.getElementById(id), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const link = (u, t) => /^https:/.test(u || '') ? `<a href="${esc(u)}">${t}</a>` : '';
const PATH = { ok: 'M7 12.5l3.4 3.4L17 9', down: 'M12 7v10M7.5 12.5L12 17l4.5-4.5', stop: 'M8 8l8 8M16 8l-8 8', alert: 'M12 6.5v6.5M12 17.2v.01', q: 'M7 12h10' };
const icon = (k, c) => `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="var(${c})"/><path d="${PATH[k]}" fill="none" stroke="${/warning|serious/.test(c) ? '#0b0b0b' : '#fff'}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
$('theme').onclick = () => {
  const el = document.documentElement, dark = el.dataset.theme ? el.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
  el.dataset.theme = dark ? 'light' : 'dark'; try { localStorage.setItem('theme', el.dataset.theme); } catch {}
};
async function get(f) {
  for (const base of DATA) try { const r = await fetch(base + f, { cache: 'no-cache', signal: AbortSignal.timeout(10e3) }); if (r.ok) return await r.json(); } catch { /* next address */ }
  return null;
}
let S, A, E, M, O, map;
const mean = (rows, i) => { const v = rows.map((r) => r[i]).filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

function head() {
  const v = S ? status(S) : { label: 'Status unavailable', color: '--ink2', icon: 'q', why: 'The latest status didn’t load. Try again in a few minutes.' };
  $('status').style.setProperty('--s', `var(${v.color})`);
  $('status').innerHTML = `<p class="lvl">${icon(v.icon, v.color)}<span>${esc(v.label)}</span></p><p class="why">${esc(v.why)} ${link(v.url, 'Source')}</p>` + (S && v.url ? `<p class="sub">This is the status between Iran, the US and Israel. Checked ${time(S.checked)} ET.</p>` : '');
  const old = !S || stale(S); $('fronts').hidden = !S?.fronts?.length;
  $('frontlist').innerHTML = (S?.fronts || []).map((f) => { const L = old ? ['Not checked recently', '--ink2', 'q'] : LEVEL[f.level] || ['Unknown', '--ink2', 'q']; return `<li><div class="fh"><b>${esc(f.name)}</b><span class="pill">${icon(L[2], L[1])}${L[0]}</span></div><p>${esc(f.summary)} ${link(f.url, 'Source')}</p></li>`; }).join('');
  const a = S?.advisories; $('travel').hidden = !a; if (!a) return;
  const N = { 1: ['Exercise normal precautions', '--good', 'ok'], 2: ['Exercise increased caution', '--warning', 'alert'], 3: ['Reconsider travel', '--serious', 'alert'], 4: ['Do not travel', '--critical', 'stop'] };
  $('adv').innerHTML = [4, 3, 2, 1].filter((l) => a.levels[l]?.length).map((l) => `<p class="adv">${icon(N[l][2], N[l][1])}<b>Level ${l} of 4: ${N[l][0]}</b></p><p class="where">${a.levels[l].map(esc).join(', ')}</p>`).join('') + `<p class="sub">Checked ${time(a.checked)} ET. ${link(a.url, 'State Department')}</p>`;
}
// Average of the days that have a count among the 7 ending at row i.
const avg7 = (R, i, k) => { const v = R.slice(Math.max(0, i - 6), i + 1).map((r) => r[k]).filter((x) => x != null); return v.length > 3 ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const short = (v) => v == null ? '–' : v < 10 ? String(+v.toFixed(1)) : String(Math.round(v));
function ships() {
  const R = A?.rows; $('ships').hidden = !R?.length; if (!R?.length) return;
  const n = R.length - 1, before = R.filter((r) => r[0] >= '2026-01-29' && r[0] <= '2026-02-27'), was = (k) => before.length > 20 ? `Before the war: ${short(mean(before, k))}` : '';
  const f = (label, b, small) => `<div><span>${label}</span><b>${b}</b><small>${small}</small></div>`, o = O?.rows?.at(-1);
  $('when').innerHTML = `${Date.now() - Date.parse(R[n][0]) > 10 * 24 * H ? '<b>Out of date.</b> ' : ''}Daily averages for the 7 days to ${day(R[n][0], { weekday: 'short', month: 'short', day: 'numeric' })}.`;
  $('facts').innerHTML = f('Hormuz, all ships', short(avg7(R, n, 1)), was(1)) + f('Hormuz, tankers', short(avg7(R, n, 2)), was(2)) + f('Bab el-Mandeb', short(avg7(R, n, 3)), was(3)) + (o ? f('Brent oil, a barrel', `$${o[1].toFixed(2)}`, `Spot price, ${day(o[0])}`) : '');
  $('table').innerHTML = '<thead><tr><th>Day</th><th>Hormuz</th><th>Tankers</th><th>Bab el-Mandeb</th></tr></thead><tbody>' + R.slice(-14).reverse().map((x) => `<tr><td>${day(x[0])}</td>${[1, 2, 3].map((i) => `<td>${x[i] ?? '–'}</td>`).join('')}</tr>`).join('') + '</tbody>';
  chart();
}
function chart() {
  const R = A.rows, n = Math.min(+$('range').value, R.length), from = R.length - n, rows = R.slice(from).map((r, i) => [r[0], avg7(R, from + i, 1), avg7(R, from + i, 3)]);
  const el = $('chart'), W = Math.max(300, el.clientWidth || 340), h = 230, L = 30, B = 24, T = 18, max = Math.max(10, ...rows.flatMap((r) => [r[1] || 0, r[2] || 0])), step = [5, 10, 20, 25, 50, 100].find((s) => max / s <= 4) || 100, top = Math.ceil(max / step) * step;
  const t0 = Date.parse(rows[0][0]), t1 = Date.parse(rows.at(-1)[0]), x = (d) => L + (Date.parse(d) - t0) / (t1 - t0) * (W - L - 6), y = (v) => h - B - (h - B - T) * v / top;
  let s = ''; for (let v = 0; v <= top; v += step) s += `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(${v ? '--grid' : '--axis'})"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  const ticks = Math.max(2, Math.min(6, Math.floor(W / 95)));
  for (let i = 0; i < ticks; i++) { const d = rows[Math.round((rows.length - 1) * (i + .5) / ticks)][0]; s += `<text x="${x(d)}" y="${h - 6}" text-anchor="middle">${day(d, n > 200 ? { month: 'short' } : undefined)}</text>`; }
  if (rows[0][0] < '2026-02-28') s += `<line x1="${x('2026-02-28')}" x2="${x('2026-02-28')}" y1="${T - 4}" y2="${h - B}" stroke="var(--ink2)" stroke-dasharray="3 3"/><text x="${x('2026-02-28') + 5}" y="${T - 5}">War begins, Feb 28</text>`;
  for (const [k, c] of [[2, '--c2'], [1, '--c1']]) { let pen = 'M', d = ''; for (const r of rows) if (r[k] == null) pen = 'M'; else { d += `${pen}${x(r[0]).toFixed(1)} ${y(r[k]).toFixed(1)}`; pen = 'L'; } s += `<path d="${d}" fill="none" stroke="var(${c})" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`; }
  el.innerHTML = `<svg viewBox="0 0 ${W} ${h}" role="img" aria-label="Ships per day through the Strait of Hormuz and Bab el-Mandeb. Recent values are in the table below.">${s}<line class="c" y1="${T}" y2="${h - B}" stroke="var(--ink2)" opacity="0"/></svg>`;
  const svg = el.firstChild, c = svg.querySelector('.c'), tip = $('tip');
  svg.onpointermove = svg.onpointerdown = (e) => {
    const b = svg.getBoundingClientRect(), i = Math.max(0, Math.min(rows.length - 1, Math.round(((e.clientX - b.left) * W / b.width - L) / (W - L - 6) * (rows.length - 1)))), d = rows[i][0], r = R[from + i];
    c.setAttribute('x1', x(d)); c.setAttribute('x2', x(d)); c.setAttribute('opacity', .5);
    tip.innerHTML = `<b>${day(d, { month: 'short', day: 'numeric', year: 'numeric' })}</b><br>Hormuz: ${r[1] ?? '–'} that day, average ${short(rows[i][1])}<br>Bab el-Mandeb: ${r[3] ?? '–'} that day, average ${short(rows[i][2])}`; tip.hidden = false;
    tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, e.clientX - tip.offsetWidth / 2)) + 'px'; tip.style.top = Math.max(8, b.top - tip.offsetHeight - 4) + 'px';
  };
  svg.onpointerleave = () => { tip.hidden = true; c.setAttribute('opacity', 0); };
}
function rest() {
  $('timeline').hidden = !E?.length;
  const K = { military: 'Military', maritime: 'At sea', diplomacy: 'Diplomacy', nuclear: 'Nuclear', flights: 'Flights', politics: 'Politics' };
  const row = (e) => `<li><time datetime="${esc(e.time || e.date)}">${day(e.date)}${e.time ? `<small>${time(e.time, { hour: 'numeric', minute: '2-digit' })} ET</small>` : ''}</time><div><b>${esc(e.label)}</b><br><span class="about">${esc(e.detail)}</span><br><span class="about meta">${K[e.kind] || 'Other'} · ${e.basis === 'official' ? 'Officially confirmed' : 'Reported by news media'} <span class="nb">· ${link(e.url, 'Source')}</span></span></div></li>`;
  if (E?.length) { const all = latest(E); $('tl').innerHTML = all.slice(0, 7).map(row).join(''); $('tlmore').hidden = all.length < 8; $('tlold').innerHTML = all.slice(7, 60).map(row).join(''); }
  const L = (M?.markets || []).filter((m) => !m.end || Date.parse(m.end) > Date.now()); $('odds').hidden = !M?.checked; if (!M?.checked) return;
  const pct = (p) => p < .01 ? '<1%' : p > .99 ? '>99%' : `${+(p * 100).toFixed(p < .1 ? 1 : 0)}%`, chg = (w) => { const d = w == null ? null : Math.round(w * 100); return d == null ? '' : d ? `${d > 0 ? 'Up' : 'Down'} ${Math.abs(d)} ${Math.abs(d) === 1 ? 'pt' : 'pts'}, 7 days` : 'Flat, 7 days'; };
  $('oddslist').innerHTML = L.map((m) => `<li><div><b>${esc(m.question.replace(/\?+$/, '?'))}</b><span>${m.end ? `Closes ${time(m.end, { month: 'short', day: 'numeric', year: 'numeric' })}. ` : ''}$${m.volume >= 1e6 ? (m.volume / 1e6).toFixed(1) + ' million' : Math.round(m.volume / 1e3) + 'K'} traded.</span></div><div class="p"><b>${esc(pct(m.p))}</b><span>${chg(m.week)}</span></div></li>`).join('') || '<li>No large betting market on this is open right now.</li>';
  $('oddsnote').textContent = `${Date.now() - Date.parse(M.checked) > 14 * H ? 'Out of date. ' : ''}Prices from Polymarket as of ${time(M.checked)} ET. They are bets, not a forecast or official information, and don’t affect the status above. Odds tied to a deadline usually shrink as it nears.`;
}
async function load() {
  const got = await Promise.all(['situation.json', 'data/ships.json', 'events.json', 'data/markets.json', 'data/oil.json', 'data/travel.json'].map(get));
  [S, A, E, M, O] = [got[0] || S, got[1] || A, got[2] || E, got[3] || M, got[4] || O];
  // The State Department feed comes first. The copy kept by hand in situation.json is the fallback.
  const T = got[5]; if (S && T?.places) { const levels = {}; for (const [n, a] of Object.entries(T.places).sort()) (levels[a.level] ??= []).push(n); S.advisories = { levels, checked: T.checked, url: 'https://travel.state.gov/en/international-travel/travel-advisories.html' }; }
  head(); ships(); rest();
  map ||= setupMap(await get('map.json')); map?.show(S, E);
}
$('range').onchange = chart; let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; if (A?.rows) chart(); } });
load(); setInterval(load, 10 * 60e3);
