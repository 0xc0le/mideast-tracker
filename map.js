// The regional map: numbered fronts and recent attack sites. Drag, pinch or use the buttons; tap a marker for details.
import { day, time, LEVEL, stale } from './status.js';
import { about, follow, glyph, role, summary } from './planes.js?v=3';
const $ = (id) => document.getElementById(id), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const LIMIT = [22, 9, 68, 44], FLAT = Math.cos(26 * Math.PI / 180);
// name, lon, lat, widest view (degrees across) that still shows it, side of the point for the text (none: a country name without a dot)
const PLACES = [['Iran', 54.5, 32.8, 99], ['Saudi Arabia', 44.5, 24.3, 99], ['Iraq', 42.4, 31.3, 99], ['Yemen', 47.6, 16.2, 99], ['Egypt', 29.4, 27, 99], ['Syria', 38.6, 35.3, 99], ['Turkey', 34, 39.2, 99], ['Oman', 56.6, 20.6, 99], ['Israel', 34.4, 31.2, 0], ['Jordan', 36.7, 31, 26], ['Lebanon', 35.9, 34.1, 9], ['UAE', 54.3, 23.6, 34], ['Qatar', 51.2, 25.2, 14], ['Kuwait', 47.6, 29.3, 26], ['Bahrain', 50.55, 26.05, 9], ['Sudan', 31, 15.5, 99],
  ['Tehran', 51.39, 35.69, 99, 'e'], ['Tel Aviv', 34.78, 32.08, 40, 'e'], ['Jerusalem', 35.21, 31.77, 9, 'e'], ['Beirut', 35.5, 33.89, 14, 'w'], ['Gaza City', 34.46, 31.5, 9, 'w'], ['Baghdad', 44.37, 33.31, 40, 'w'], ['Riyadh', 46.72, 24.71, 24, 'e'], ['Sanaa', 44.21, 15.35, 40, 'w'], ['Damascus', 36.29, 33.51, 14, 'e'], ['Isfahan', 51.68, 32.65, 24, 'e'], ['Bandar Abbas', 56.27, 27.18, 24, 'w'], ['Dubai', 55.27, 25.2, 14, 'w'], ['Doha', 51.53, 25.29, 9, 'e'], ['Basra', 47.78, 30.51, 14, 'w'], ['Jeddah', 39.19, 21.54, 24, 'e'], ['Aden', 45.04, 12.79, 24, 'e'], ['Hodeidah', 42.95, 14.8, 14, 'w'], ['Bushehr', 50.84, 28.97, 14, 'e'], ['Tabriz', 46.3, 38.08, 24, 'e']];
// Where each front's number sits: beside the area, so it doesn't cover the attack markers.
const SPOT = { hormuz: [59, 25], lebanon: [33.6, 34.3], yemen: [43.4, 18.6], gaza: [32.7, 32.1], iraq: [44.6, 35], gulf: [49.7, 27.6] };
const dark = (c) => /warning|serious/.test(c);

export function setupMap(M) {
  if (!M?.land) return null;
  const pane = $('map'), tip = $('tip'), under = document.createElement('div'), vec = document.createElement('div'); vec.className = 'vec'; pane.append(under, vec);
  const sat = window.satellite(under, LIMIT, { day: 15, night: 27 });   // passes over the region are at about 10:00 and 22:30 UTC
  let V, fronts = [], hits = [], tips = [], old = false, planes = [];
  const shape = () => { const W = Math.max(300, pane.clientWidth || 340); return [W, Math.round(Math.min(W * .98, 620))]; };
  const home = () => { const [W, h] = shape(); return { x: 46.4, y: 25.2, w: Math.max(33, 26.5 / (h / W * FLAT)) }; };
  const fit = () => { const [W, h] = shape(), r = h / W * FLAT; V.w = Math.max(2.5, Math.min(V.w, LIMIT[2] - LIMIT[0], (LIMIT[3] - LIMIT[1]) / r)); V.x = Math.max(LIMIT[0] + V.w / 2, Math.min(LIMIT[2] - V.w / 2, V.x)); V.y = Math.max(LIMIT[1] + V.w * r / 2, Math.min(LIMIT[3] - V.w * r / 2, V.y)); };

  function draw(moving) {
    V ||= home(); fit(); const [W, h] = shape(), k = W / V.w, ky = k / FLAT, x0 = V.x - V.w / 2, x1 = V.x + V.w / 2, y0 = V.y - h / ky / 2, y1 = V.y + h / ky / 2;
    const X = (x) => +((x - x0) * k).toFixed(1), Y = (y) => +((y1 - y) * ky).toFixed(1), inside = (x, y) => x > x0 && x < x1 && y > y0 && y < y1;
    pane.classList.toggle('photo', sat.on); sat.place({ x0, x1, y0, y1, W, h }, !moving); tips = [];
    let s = `<svg viewBox="0 0 ${W} ${h}" role="img" aria-label="Map of the Middle East with numbered fronts, recent attacks and military aircraft. Fronts and attacks are described in the lists on this page.">` +
      `<path d="${M.land.map((r) => 'M' + r.map(([x, y]) => `${X(x)} ${Y(y)}`).join('L') + 'Z').join('')}" fill="${sat.on ? 'none' : 'var(--land)'}" stroke="${sat.on ? 'rgba(255,255,255,.55)' : 'var(--edge)'}" stroke-width="1" stroke-linejoin="round"/>`;
    const across = V.w * Math.min(1, 640 / W) * (W < 480 ? 1.15 : 1);
    for (const [n, x, y, widest, side] of PLACES) if (across <= widest && inside(x, y) && X(x) > 24 && X(x) < W - 24 && Y(y) > 14) {
      const e = side === 'e' ? X(x) < W - 80 : X(x) < 80;
      s += side ? `<circle cx="${X(x)}" cy="${Y(y)}" r="2.5" fill="var(--ink)" pointer-events="none"/><text class="lab" x="${X(x) + (e ? 6 : -6)}" y="${Y(y) + 4}" text-anchor="${e ? 'start' : 'end'}">${n}</text>` : `<text class="lab land" x="${X(x)}" y="${Y(y)}" text-anchor="middle">${n}</text>`;
    }
    const box = [], size = Math.max(.62, Math.min(1, .62 + (33 - V.w) / 40));
    for (const p of $('mil').checked ? planes : []) if (inside(p.lon, p.lat)) {
      const i = tips.push(about(p)) - 1, x = X(p.lon), y = Y(p.lat), r = role(p.type)?.[0];
      // Tankers and surveillance planes get a name where there is room for it.
      const name = (W >= 480 || V.w < 20) && ['Tanker', 'Surveillance'].includes(r) && x < W - 90 && !box.some(([a, b]) => Math.abs(a - x) < 84 && Math.abs(b - y) < 15) && (box.push([x, y]), r);
      s += `<g class="z" data-i="${i}" transform="translate(${x} ${y})"><circle r="14" fill="transparent"/>${glyph(p, size.toFixed(2))}${name ? `<text class="lab ml" x="${(12 * size + 3).toFixed(0)}" y="4">${name}</text>` : ''}</g>`;
    }
    for (const e of hits) if (inside(e.lon, e.lat)) {
      const i = tips.push(`<b>${esc(e.label)}</b><br>${day(e.date)}. ${esc(e.place)}`) - 1;
      s += `<g class="z hit" data-i="${i}" transform="translate(${X(e.lon)} ${Y(e.lat)})"><circle r="16" fill="transparent"/><g class="halo"><circle r="6"/><path d="M0-10V-3M0 10V3M-10 0H-3M10 0H3"/></g><circle r="6"/><path d="M0-10V-3M0 10V3M-10 0H-3M10 0H3"/></g>`;
    }
    fronts.forEach((f, n) => {
      const p = SPOT[f.id], L = old ? ['Not checked recently', '--ink2'] : LEVEL[f.level]; if (!p || !L || !inside(...p)) return;
      const i = tips.push(`<b>${esc(f.name)}: ${L[0].toLowerCase()}</b><br>${esc(f.summary)}`) - 1;
      s += `<g class="z" data-i="${i}" transform="translate(${X(p[0])} ${Y(p[1])})"><circle r="18" fill="transparent"/><circle r="12" fill="var(${L[1]})" stroke="var(--sea)" stroke-width="2"/><text y="5" text-anchor="middle" fill="${dark(L[1]) ? '#0b0b0b' : '#fff'}" style="font-size:14px;font-weight:650">${n + 1}</text></g>`;
    });
    vec.innerHTML = s + '</svg>';
    $('zin').disabled = V.w <= 2.51; $('zout').disabled = V.w >= Math.min(LIMIT[2] - LIMIT[0], (LIMIT[3] - LIMIT[1]) / (h / W * FLAT)) - .01;
  }

  // Moving and zooming. Handlers sit on the container because each redraw replaces the drawing.
  const touch = new Map(); let moved = 0, queued = false, settle;
  const soon = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(true); }); } clearTimeout(settle); settle = setTimeout(() => { if (!touch.size) draw(); }, 300); };
  function zoom(f, px, py) { const r = pane.getBoundingClientRect(), dx = px == null ? 0 : (px - r.left) / r.width - .5, dy = py == null ? 0 : (py - r.top - r.height / 2) / r.width * FLAT, was = V.w; V.w *= f; fit(); V.x += dx * (was - V.w); V.y -= dy * (was - V.w); tip.hidden = true; soon(); }
  const detail = (e) => {
    const i = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-i]')?.dataset.i; if (i == null || !tips[i]) { tip.hidden = true; return; }
    tip.innerHTML = tips[i]; tip.hidden = false; tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, e.clientX - tip.offsetWidth / 2)) + 'px'; tip.style.top = Math.max(8, e.clientY - tip.offsetHeight - 16) + 'px';
  };
  pane.onpointerdown = (e) => { if (e.button) return; if (!touch.size) moved = 0; touch.set(e.pointerId, [e.clientX, e.clientY]); pane.setPointerCapture(e.pointerId); };
  pane.onpointermove = (e) => {
    const old = touch.get(e.pointerId); if (!old) { if (e.pointerType === 'mouse') detail(e); return; }
    const mid = (l) => [l.reduce((a, p) => a + p[0], 0) / l.length, l.reduce((a, p) => a + p[1], 0) / l.length], gap = (l) => l.length > 1 ? Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) : 0;
    const a = [...touch.values()], m0 = mid(a), g0 = gap(a); touch.set(e.pointerId, [e.clientX, e.clientY]); const b = [...touch.values()], m1 = mid(b), g1 = gap(b), W = pane.getBoundingClientRect().width;
    moved += Math.hypot(e.clientX - old[0], e.clientY - old[1]); if (moved < 6 && touch.size < 2) return;
    tip.hidden = true; pane.classList.add('drag'); V.x -= (m1[0] - m0[0]) / W * V.w; V.y += (m1[1] - m0[1]) / W * V.w * FLAT;
    if (g0 > 10 && g1 > 10) zoom(g0 / g1, ...m1); else { fit(); soon(); }
  };
  pane.onpointerup = pane.onpointercancel = (e) => { if (!touch.delete(e.pointerId) || touch.size) return; pane.classList.remove('drag'); if (e.type !== 'pointerup' || moved >= 6) return draw(); detail(e); };
  pane.onpointerleave = (e) => { if (e.pointerType === 'mouse' && !touch.size) tip.hidden = true; };
  pane.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(Math.exp(e.deltaY * .004), e.clientX, e.clientY); }, { passive: false });
  pane.onkeydown = (e) => { const p = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[e.key]; if (p) { V.x += p[0] * V.w; V.y += p[1] * V.w; soon(); } else if (e.key === '+' || e.key === '=') zoom(.6); else if (e.key === '-') zoom(1 / .6); else return; e.preventDefault(); };
  addEventListener('scroll', () => { tip.hidden = true; }, { passive: true });
  $('zin').onclick = () => zoom(.6); $('zout').onclick = () => zoom(1 / .6); $('zhome').onclick = () => { V = home(); draw(); };
  window.satelliteControls(sat, () => draw());
  const load = follow(() => $('mil').checked, (list, at) => {
    planes = list || []; $('milnow').textContent = list ? `${summary(list)} Positions from ${time(at)} ET.` : 'Live plane positions are unavailable right now. The page keeps trying.';
    if (!touch.size) draw();
  });
  const keys = () => { $('milnow').hidden = $('milkey').hidden = !$('mil').checked; };
  keys(); $('mil').onchange = () => { keys(); tip.hidden = true; draw(); load(); };
  let w = 0; new ResizeObserver(() => { const n = pane.clientWidth; if (n && n !== w) { w = n; draw(); } }).observe(pane);

  return { show(s, events) {
    fronts = s?.fronts || []; old = !s || stale(s); hits = (events || []).filter((e) => e.place && Number.isFinite(e.lat) && Number.isFinite(e.lon) && Date.now() - Date.parse(e.date) < 8 * 864e5);
    $('where').hidden = false; if (!touch.size) draw();
  } };
}
