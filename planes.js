// Live military aircraft for the map, from the shared relay (positions: adsb.lol, checked once a minute while the page is open).
const RELAY = 'https://cuba-planes.everettcc10925.workers.dev/?area=mideast';
// What an aircraft is for, from its type code. Codes not listed here are shown as plain military aircraft.
const ROLES = [
  ['Tanker', 'tankers', /^(K35|K46|KC|DC10$|A332$|A339$)/], ['Surveillance', 'surveillance planes', /^(E3|E7|E737|E8|E2|R135|P8|P3|U2|Q4|GLF|GL|SB20|EP3|E6)/],
  ['Transport', 'transports', /^(C17|C5|C30J|C130|C30|A400|IL76|C160|C27|CN35|C295|A124|AN|B74|B75|B73|C40|K39)/], ['Helicopter', 'helicopters', /^(H\d|UH|AH|CH|MH|EC|AS|A139|A149|A169|NH90|S6|S7|S92|MI|V22)/],
  ['Fighter', 'fighters', /^(F\d|FA|EUFI|RFAL|TOR|A10|MIR|HAWK|SU|MG|J)/], ['Bomber', 'bombers', /^(B1$|B2$|B52|B21)/], ['Drone', 'drones', /^(Q\d|MQ|RQ|BTB|TB2|TB3|AKIN|ANKA|HERM|HRON)/]];
export const role = (t) => ROLES.find((r) => r[2].test(t || ''));
export const summary = (L) => {
  const n = L.length, by = ROLES.map(([one, many, re]) => { const c = L.filter((p) => role(p.type)?.[0] === one).length; return c && `${c} ${c === 1 ? many.replace(/s$/, '') : many}`; }).filter(Boolean);
  return n ? `${n} military aircraft picked up${by.length ? `, including ${by.join(', ').replace(/, ([^,]*)$/, by.length > 1 ? ' and $1' : ', $1')}` : ''}.` : 'No military aircraft are being picked up here right now.';
};
// Outlines seen from above, nose up. The same drawings as on the Cuba map.
const BODY = 'M0-12C.95-12 1.5-10.6 1.5-9V-3.7L11.3 3.1C11.7 3.4 11.9 3.8 11.9 4.3V5.4L1.5 2.3V7.5L4.7 9.9V11.3L0 10.1L-4.7 11.3V9.9L-1.5 7.5V2.3L-11.9 5.4V4.3C-11.9 3.8-11.7 3.4-11.3 3.1L-1.5-3.7V-9C-1.5-10.6-.95-12 0-12Z', pod = (x, y) => `M${x - .95} ${y}Q${x} ${y - 1} ${x + .95} ${y}V${y + 3.2}H${x - .95}Z`;
const SHAPE = {
  jet: BODY + pod(4.9, -2.7) + pod(-4.9, -2.7),
  heavy: BODY + pod(4.2, -3.2) + pod(-4.2, -3.2) + pod(7.9, -.6) + pod(-7.9, -.6),
  prop: 'M-3.4-10.2H3.4V-9.2H.9C1.3-8.5 1.5-7.6 1.5-6.6V-4.6H11C11.6-4.6 12-4.1 12-3.5V-2.5C12-2 11.7-1.7 11.2-1.6L1.4-.7L.9 6.2H4C4.6 6.2 4.9 6.6 4.9 7.1V8.4L0 9.2L-4.9 8.4V7.1C-4.9 6.6-4.6 6.2-4 6.2H-.9L-1.4-.7L-11.2-1.6C-11.7-1.7-12-2-12-2.5V-3.5C-12-4.1-11.6-4.6-11-4.6H-1.5V-6.6C-1.5-7.6-1.3-8.5-.9-9.2H-3.4Z',
  fighter: 'M0-12.5L1.5-7.2L2.1-3.2L9.8 4.6V6.6L2.3 5.6L2.6 7L5.4 9.8V11.2L1.3 10.6L0 11.4L-1.3 10.6L-5.4 11.2V9.8L-2.6 7L-2.3 5.6L-9.8 6.6V4.6L-2.1-3.2L-1.5-7.2Z',
  heli: 'M0-6.5C2.2-6.5 3-4.3 3-1.8C3 .8 1.8 2.6.9 3.3V9.2H3V10.7H-3V9.2H-.9V3.3C-1.8 2.6-3 .8-3-1.8C-3-4.3-2.2-6.5 0-6.5ZM8.9-9.4L7.9-10.4L-8.9 6.4L-7.9 7.4ZM-8.9-9.4L-7.9-10.4L8.9 6.4L7.9 7.4Z',
};
const HEAVY = /^(K35|C17|C5|C30|C130|B52|E3|E6|R135|A400|A124|B74|P3|IL|AN)/;
const shape = (t) => { const r = role(t)?.[0]; return r === 'Helicopter' && t !== 'V22' ? 'heli' : r === 'Fighter' ? 'fighter' : r === 'Drone' ? 'prop' : HEAVY.test(t) ? 'heavy' : 'jet'; };
export const glyph = (p, size) => `<path class="ac" d="${SHAPE[shape(p.type || '')]}" transform="rotate(${Number(p.track) || 0}) scale(${size})" fill="var(--mil)"${p.age > 120 ? ' opacity=".55"' : ''}/>`;
export const about = (p) => `<b>${role(p.type)?.[0] || 'Military aircraft'}</b>${p.type ? ` (type ${String(p.type).replace(/[^A-Z0-9]/gi, '')})` : ''}<br>${[Number.isFinite(p.alt) ? `${(Math.round(p.alt / 100) * 100).toLocaleString('en-US')} ft` : '', Number.isFinite(p.speed) ? `${Math.round(p.speed * 1.15078)} mph` : '', p.age > 90 ? `last seen ${Math.round(p.age / 60)} min ago` : ''].filter(Boolean).join(', ')}`;

// Calls back with a list, or null when there are no current positions.
export function follow(on, tell) {
  let good = 0, timer;
  const load = async () => {
    clearTimeout(timer); if (document.hidden || !on()) return;
    let wait = 60e3;
    try {
      const r = await fetch(RELAY, { cache: 'no-store', signal: AbortSignal.timeout(28e3) }), d = r.ok ? await r.json() : null;
      if (!Array.isArray(d?.planes)) throw new Error(r.status);
      good = Date.now(); tell(d.planes.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon)), d.time);
    } catch { if (Date.now() - good > 5 * 60e3) tell(null); if (!good) wait = 20e3; }
    clearTimeout(timer); timer = setTimeout(load, wait);
  };
  document.addEventListener('visibilitychange', load); load(); return load;
}
