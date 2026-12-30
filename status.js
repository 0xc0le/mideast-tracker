// Status rules and dates. The card on monitoringsituations.xyz mirrors this file.
export const TZ = 'America/New_York', H = 3600e3;
export const time = (t, o = { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) => new Date(t).toLocaleString('en-US', { timeZone: TZ, ...o });
export const day = (d, o = { month: 'short', day: 'numeric' }) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
// Data is read straight from the repo, so hourly updates show without republishing the site. The copy on the site is the fallback.
export const DATA = ['https://raw.githubusercontent.com/0xc0le/mideast-tracker/main/', new URL('./', import.meta.url).href];
export const LEVEL = {
  calm: ['No active fighting', '--good', 'ok'], tense: ['Tense', '--warning', 'alert'], attacks: ['Limited attacks', '--serious', 'alert'], war: ['Open conflict', '--critical', 'stop'],
};
export const stale = (s, now = Date.now()) => !(now - Date.parse(s.checked) < 14 * H);
export function status(s, now = Date.now()) {
  const known = LEVEL[s.level];
  if (!known || stale(s, now)) return { label: 'Not checked recently', color: '--ink2', icon: 'q', why: `The situation was last checked ${time(s.checked)} ET, so it may have changed.${known ? ` Last known status: ${known[0].toLowerCase()}.` : ''}` };
  return { label: known[0], color: known[1], icon: known[2], why: s.summary, url: s.url };
}
export function latest(events) {
  let d = '', at = '';
  return events.map((e, i) => { if (e.date !== d) at = ''; d = e.date; at = e.time || at; return { ...e, at, i }; }).sort((a, b) => b.date.localeCompare(a.date) || b.at.localeCompare(a.at) || b.i - a.i);
}
