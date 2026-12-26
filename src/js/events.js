// Wird beim Bauen und im Browser benutzt
export const LOCALE = { de: 'de-DE', en: 'en-GB', zh: 'zh-CN' };
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const D = (iso) => new Date(iso + 'T12:00:00Z');
export const fmt = (iso, lang, o) => new Intl.DateTimeFormat(LOCALE[lang], { timeZone: 'UTC', ...o }).format(D(iso));
export const berlinToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export const addDays = (iso, n) => new Date(D(iso).getTime() + n * 864e5).toISOString().slice(0, 10);

export function timeText(e, lang, ui) {
  if (!e.start) return '';
  if (e.endDate) return `${fmt(e.date, lang, { day: 'numeric', month: 'long' })} ${e.start} – ${fmt(e.endDate, lang, { day: 'numeric', month: 'long' })} ${e.end || ''}`.trim();
  return `${e.start}${e.end ? '–' + e.end : ''}${ui.clock ? ' ' + ui.clock : ''}`;
}
export function eventRow(e, lang, ui) {
  const meta = [timeText(e, lang, ui), e.place, e.online ? ui.online : '', e.repeat ? ui[e.repeat] : ''].filter(Boolean);
  return `<li class="ev ev-${esc(e.category)}"><button type="button" data-event="${esc(e.id)}" data-date="${e.date}">
<span class="ev-date"><b>${fmt(e.date, lang, { day: 'numeric' }).replace(/\D/g, '')}</b><span>${fmt(e.date, lang, { month: 'short' })}<br>${fmt(e.date, lang, { weekday: 'short' })}</span></span>
<span class="ev-main"><strong>${esc(e.title)}</strong>${e.example ? ` <em class="tag">${ui.example}</em>` : ''}<span class="ev-meta">${meta.map((m) => `<span>${esc(m)}</span>`).join('')}</span></span></button></li>`;
}
export function tibDateText(t, ui) {
  const A = ['mouse', 'ox', 'tiger', 'hare', 'dragon', 'snake', 'horse', 'sheep', 'monkey', 'bird', 'dog', 'pig'], E = ['wood', 'fire', 'earth', 'iron', 'water'];
  const ord = (n) => (ui._lang === 'en' ? n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th') : n);
  const el = ui.elements.split(',')[E.indexOf(t.element)], an = ui.animals.split(',')[A.indexOf(t.animal)];
  let s = ui.tib_date.replace('{d}', t.day).replace('{m}', ord(t.month)).replace('{e}', el);
  if (ui._lang === 'de') { const gen = { Maus: 'der|Maus', Ochse: 'des|Ochsen', Tiger: 'des|Tigers', Hase: 'des|Hasen', Drache: 'des|Drachen', Schlange: 'der|Schlange', Pferd: 'des|Pferdes', Schaf: 'des|Schafs', Affe: 'des|Affen', Vogel: 'des|Vogels', Hund: 'des|Hundes', Schwein: 'des|Schweins' }[an].split('|'); s = s.replace(/des (\S+)-\{a\}/, `${gen[0]} $1-${gen[1]}`); }
  return s.replace('{a}', an);
}
