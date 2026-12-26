// Tibetischer Kalender (Phugpa-Berechnung). Läuft im Browser und beim Bauen der Seite.
// Geprüft gegen den veröffentlichten Kalender 2027 und die Losar-Daten 2025 bis 2030.
const MOON = [0, 5, 10, 15, 19, 22, 24, 25];
const SUN = [0, 6, 10, 11];
const wrap = (T, half, i) => {
  const full = half * 2;
  i = ((i % full) + full) % full;
  const sign = i >= half ? -1 : 1;
  i %= half;
  return sign * T[i > half / 2 ? half - i : i];
};
const lin = (T, half, x) => {
  const a = Math.floor(x);
  const f = wrap(T, half, a);
  return f + (x - a) * (wrap(T, half, a + 1) - f);
};
const lunarEnd = (d, n) => {
  const mean = (n * 167025) / 5656 + (d * 11135) / 11312 + 2015501 + 4783 / 5656;
  const sun = (n * 65) / 804 + (d * 13) / 4824 + 743 / 804;
  const moon = (n * 253) / 3528 + d / 28 + 475 / 3528;
  return Math.floor(mean + lin(MOON, 14, 28 * moon) / 60 - lin(SUN, 6, 12 * (sun - 0.25)) / 60);
};
const monthIndex = (year, month) => Math.floor((67 * (12 * (year - 806) + month - 3) + 13) / 65) + 1;

export const toJD = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5) + 2440588;
export const isoFromJD = (jd) => new Date((jd - 2440588) * 864e5).toISOString().slice(0, 10);
export const jdFromIso = (iso) => { const [y, m, d] = iso.split('-').map(Number); return toJD(y, m, d); };

// Westliches Datum eines tibetischen Tages
export const fromTibetan = (year, month, day) => isoFromJD(lunarEnd(day, monthIndex(year, month)));

const ANIMALS = ['mouse', 'ox', 'tiger', 'hare', 'dragon', 'snake', 'horse', 'sheep', 'monkey', 'bird', 'dog', 'pig'];
const ELEMENTS = ['wood', 'fire', 'earth', 'iron', 'water'];
export const yearName = (y) => ({ element: ELEMENTS[Math.floor((((y - 4) % 10) + 10) % 10 / 2)], animal: ANIMALS[(((y - 4) % 12) + 12) % 12], royal: y + 127 });

export function toTibetan(iso) {
  const jd = jdFromIso(iso);
  let n = Math.floor((jd - 2015502) / 29.530587) - 1;
  while (lunarEnd(30, n) < jd) n++;
  let day = 1;
  while (lunarEnd(day, n) < jd) day++;
  let y = Number(iso.slice(0, 4)) - 1;
  let month = 1;
  while (monthIndex(y, month) < n) { month++; if (month > 12) { month = 1; y++; } }
  return { year: y, month, day, ...yearName(y) };
}

export const tibDigits = (n) => String(n).replace(/\d/g, (c) => String.fromCharCode(0x0f20 + Number(c)));

// Jährliche Festtage und monatliche Praxistage. "id" verweist auf content/holydays.json
export const YEARLY = [
  ['losar', 1, 1], ['chotrul', 1, 15], ['sagadawa', 4, 15], ['chokhor', 6, 4], ['lhabab', 9, 22], ['ngamcho', 10, 25],
];
export const MONTHLY = [['medizin', 8], ['guru', 10], ['vollmond', 15], ['dakini', 25], ['neumond', 30]];

export function holyDays(fromIso, toIso) {
  const out = [];
  for (let y = Number(fromIso.slice(0, 4)) - 1; y <= Number(toIso.slice(0, 4)); y++) {
    const yearly = new Set();
    for (const [id, m, d] of YEARLY) { const date = fromTibetan(y, m, d); yearly.add(date); out.push({ id, date, major: true }); }
    for (let n = monthIndex(y, 1); n < monthIndex(y + 1, 1); n++)
      for (const [id, d] of MONTHLY) { const date = isoFromJD(lunarEnd(d, n)); if (!yearly.has(date)) out.push({ id, date, major: false }); }
  }
  return out.filter((h) => h.date >= fromIso && h.date <= toIso).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : b.major - a.major));
}

// Termine mit Wiederholung in einzelne Tage auflösen
export function expandEvents(events, fromIso, toIso) {
  const out = [];
  for (const e of events) {
    const step = { weekly: 7, biweekly: 14 }[e.repeat] || 0;
    let jd = jdFromIso(e.date);
    const span = e.endDate ? jdFromIso(e.endDate) - jd : 0;
    const until = step ? (e.until || toIso) : e.date;
    const skip = new Set(e.except || []);
    for (; isoFromJD(jd) <= until && isoFromJD(jd) <= toIso; jd += step || 1) {
      const date = isoFromJD(jd);
      if (isoFromJD(jd + span) >= fromIso && !skip.has(date)) out.push({ ...e, date, endDate: span ? isoFromJD(jd + span) : undefined });
    }
  }
  return out.sort((a, b) => (a.date + (a.start || '') < b.date + (b.start || '') ? -1 : 1));
}
