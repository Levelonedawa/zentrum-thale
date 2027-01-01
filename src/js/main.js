import { holyDays, toTibetan, tibDigits, expandEvents } from './tibcal.js';
import { esc, num, eventRow, fmt, berlinToday, addDays, tibDateText, timeText } from './events.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const S = JSON.parse($('#site-data').textContent), ui = S.ui, lang = S.lang;
const json = (id) => { const n = $('#' + id); return n ? JSON.parse(n.textContent) : null; };
export const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const root = document.documentElement;

// ---- Hell/Dunkel. Die Wahl wird als Klartext gespeichert, damit der Kopf sie sofort lesen kann.
const mq = matchMedia('(prefers-color-scheme: dark)');
const saved = () => { try { return localStorage.getItem('theme'); } catch { return null; } };
const applyTheme = () => { root.dataset.theme = saved() || (mq.matches ? 'dark' : 'light'); };
applyTheme(); mq.addEventListener('change', applyTheme);
$('[data-theme-toggle]').onclick = () => { const v = root.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('theme', v); } catch {} root.dataset.theme = v; };

// ---- Menü
const nav = $('#nav'), burger = $('[data-menu]');
burger.onclick = () => burger.setAttribute('aria-expanded', nav.classList.toggle('open'));
const closeSubs = (x) => $$('.has.open').forEach((h) => { if (h !== x) { h.classList.remove('open'); $('.top', h).setAttribute('aria-expanded', 'false'); } });
$$('.has').forEach((h) => {
  const b = $('.top', h), set = (o) => { closeSubs(h); h.classList.toggle('open', o); b.setAttribute('aria-expanded', o); };
  b.onclick = (e) => set(e.detail && matchMedia('(hover:hover)').matches ? true : !h.classList.contains('open'));
  h.onpointerenter = (e) => e.pointerType === 'mouse' && set(true);
  h.onpointerleave = (e) => e.pointerType === 'mouse' && set(false);
  h.addEventListener('focusout', (e) => { if (!h.contains(e.relatedTarget)) set(false); });
});
addEventListener('keydown', (e) => { if (e.key === 'Escape') { const o = $('.has.open'); closeSubs(); if (o) $('.top', o).focus(); if (nav.classList.contains('open')) burger.click(); } });

// ---- Suche
const sd = $('#search'), q = $('#q'), hits = $('#hits'); let index;
const openSearch = async () => { sd.showModal(); q.select(); index ??= await fetch(S.base + 'search.json').then((r) => r.json()).catch(() => []); };
$('[data-search]').onclick = openSearch;
addEventListener('keydown', (e) => { if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !$('dialog[open]'))) { e.preventDefault(); if (!sd.open) openSearch(); } });
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
q.oninput = () => {
  const w = norm(q.value).split(/\s+/).filter(Boolean); if (!w.length || !index) return void (hits.innerHTML = '');
  const r = index.map((i) => { const t = norm(i.t), x = norm(i.x); let s = 0; for (const k of w) { if (t.startsWith(k)) s += 6; else if (t.includes(k)) s += 4; else if (x.includes(k)) s += 1; else return null; } return [s, i]; }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, 12);
  hits.innerHTML = r.length ? r.map(([, i]) => `<li><a href="${S.base + esc(i.u)}"><strong>${esc(i.t)}</strong><span>${esc(i.x.slice(0, 130))}${i.x.length > 130 ? ' …' : ''}</span></a></li>`).join('') : `<li>${ui.search_none}</li>`;
};
q.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#hits a')?.click(); } };
hits.onclick = (e) => { if (e.target.closest('a')) sd.close(); };
$$('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));

// ---- Kopieren
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-copy]'); if (!b) return;
  const v = b.dataset.copy || b.parentElement.querySelector('input').value;
  try { await navigator.clipboard.writeText(v); const o = b.textContent; b.textContent = ui.copied; setTimeout(() => (b.textContent = o), 1600); } catch { b.parentElement.querySelector('input')?.select(); }
});
const ics = $('[data-ics]'); if (ics && !ics.value) ics.value = new URL(S.base + 'kalender.ics', location.href).href;

// ---- Termine
const EV = json('events-data'), HOLY = json('holy-data'), today = berlinToday();
const evDlg = $('#event');
function icsFor(e) {
  const d = (x) => x.replace(/-/g, ''), t = (x) => (x || '00:00').replace(':', '') + '00', c = (x) => String(x).replace(/([\\,;])/g, '\\$1');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Samten Dropen Ling//DE', 'BEGIN:VEVENT', `UID:${e.id}-${e.date}@zentrum-thale`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${d(e.date)}T${t(e.start)}`, `DTEND:${d(e.endDate || e.date)}T${t(e.end || e.start)}`, `SUMMARY:${c(e.title)}`, `DESCRIPTION:${c(e.text)}`, `LOCATION:${c(S.name)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
function openEvent(id, date) {
  const base = EV?.find((x) => x.id === id); if (!base) return;
  const e = { ...base }; if (date) { if (base.endDate) e.endDate = addDays(date, Math.round((new Date(base.endDate) - new Date(base.date)) / 864e5)); e.date = date; }
  const rows = [[ui.address, e.place], [ui['cat_' + e.category], e.teacher], ['€', e.cost]].filter((r) => r[1]);
  $('.ev-body', evDlg).innerHTML = `<p>${fmt(e.date, lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}<br>${esc(timeText(e, lang, ui))}${e.repeat ? ' (' + ui[e.repeat] + ')' : ''}</p><h2 id="ev-title">${esc(e.title)} ${e.example ? `<em class="tag">${ui.example}</em>` : ''}</h2><p>${esc(e.text)}</p><p>${[e.place, e.teacher, e.cost, e.online ? ui.online : ''].filter(Boolean).map(esc).join('<br>')}</p><p class="tibd">${tibDateText(toTibetan(e.date), ui)}</p>
<p class="acts">${e.example ? '' : `<a class="btn" href="${S.base}kontakt/?termin=${encodeURIComponent(e.id)}&tag=${e.date}">${ui.register}</a>`}<button class="btn line" type="button" data-dl>${ui.add_cal}</button><button class="btn line" type="button" data-x>${ui.close}</button></p>`;
  $('[data-x]', evDlg).onclick = () => evDlg.close();
  $('[data-dl]', evDlg).onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([icsFor(e)], { type: 'text/calendar' })); a.download = e.id + '.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); };
  evDlg.showModal();
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-event]'); if (b) openEvent(b.dataset.event, b.dataset.date); });
const hashEvent = () => { const id = decodeURIComponent(location.hash.slice(1)); if (EV && $('[data-calendar]') && EV.some((e) => e.id === id)) { const n = expandEvents(EV.filter((e) => e.id === id), today, addDays(today, 400))[0]; openEvent(id, n?.date); } };
addEventListener('hashchange', hashEvent);

const up = $('[data-upcoming]');
if (up && EV) { const seen = new Set(), l = expandEvents(EV, today, addDays(today, 200)).filter((e) => !seen.has(e.id) && seen.add(e.id)).slice(0, +up.dataset.upcoming); up.innerHTML = l.map((e) => eventRow(e, lang, ui)).join('') || `<li>${ui.no_events}</li>`; }

const inDays = (d) => { const n = Math.round((new Date(d) - new Date(today)) / 864e5); return n === 0 ? ui.is_today : n === 1 ? ui.tomorrow : ui.in_days.replace('{n}', num(n, lang)); };
const td = $('[data-today]');
if (td) {
  const t = toTibetan(today), hs = holyDays(today, addDays(today, 400)), next = hs[0], big = hs.find((h) => h.major && h !== next);
  const line = (h) => `<p><strong>${esc(HOLY[h.id].t)}</strong>${fmt(h.date, lang, { weekday: 'long', day: 'numeric', month: 'long' })}${lang === 'bo' ? ' ' : ', '}${inDays(h.date)}</p>`;
  td.innerHTML = `<div class="num" lang="bo" aria-hidden="true">${tibDigits(t.day)}</div><p><strong>${fmt(today, lang, { weekday: 'long', day: 'numeric', month: 'long' })}</strong>${tibDateText(t, ui)}</p><div class="nextf">${line(next)}${big ? line(big) : ''}</div>`;
}
$$('[data-next]').forEach((n) => { const h = holyDays(today, addDays(today, 62)).find((x) => x.id === n.dataset.next); if (h) n.textContent = `${fmt(h.date, lang, { day: 'numeric', month: 'long' })} (${inDays(h.date)})`; });

const cal = $('[data-calendar]');
if (cal) {
  const g = $('[data-grid]', cal), day = $('[data-day]', cal), list = $('[data-list]', cal), main = $('.cal-main', cal);
  let ym = today.slice(0, 7), sel = today, cat = '', view = 'month';
  const shift = (n) => { const [y, m] = ym.split('-').map(Number); ym = new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); sel = ym === today.slice(0, 7) ? today : ym + '-01'; };
  const evs = () => EV.filter((e) => !cat || e.category === cat);
  const on = (l, d) => l.filter((e) => e.date <= d && (e.endDate || e.date) >= d);
  function drawDay() {
    const hs = holyDays(sel, sel), l = on(expandEvents(evs(), sel, sel).concat(), sel);
    day.innerHTML = `<h3>${fmt(sel, lang, { weekday: 'long', day: 'numeric', month: 'long' })}</h3><p class="tibd">${tibDateText(toTibetan(sel), ui)}</p>${hs.map((h) => `<div class="holy${h.major ? ' major' : ''}"><strong>${esc(HOLY[h.id].t)}</strong> <span class="tib" lang="bo">${lang === 'bo' ? '' : HOLY[h.id].tib}</span><br>${esc(HOLY[h.id].x)}</div>`).join('')}${l.length ? `<ul class="evs">${l.map((e) => eventRow(e, lang, ui)).join('')}</ul>` : ''}`;
  }
  function draw() {
    const [y, m] = ym.split('-').map(Number), last = new Date(Date.UTC(y, m, 0)).getUTCDate(), first = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
    const a = `${ym}-01`, b = `${ym}-${last}`;
    $('[data-month]', cal).textContent = fmt(a, lang, { month: 'long', year: 'numeric' });
    main.classList.toggle('list', view === 'list'); g.hidden = day.hidden = view === 'list'; g.style.display = view === 'list' ? 'none' : ''; list.hidden = view !== 'list';
    const E = expandEvents(evs(), a, b);
    if (view === 'list') { list.innerHTML = E.map((e) => eventRow(e, lang, ui)).join('') || `<li>${ui.no_events}</li>`; return; }
    const H = Object.groupBy ? Object.groupBy(holyDays(a, b), (h) => h.date) : holyDays(a, b).reduce((o, h) => ((o[h.date] ??= []).push(h), o), {});
    let s = ''; for (let i = 0; i < 7; i++) s += `<div class="wd">${fmt(addDays('2027-01-04', i), lang, { weekday: 'short' })}</div>`;
    s += '<div class="cell off"></div>'.repeat(first);
    for (let d = 1; d <= last; d++) {
      const iso = `${ym}-${String(d).padStart(2, '0')}`, h = H[iso] || [], ev = on(E, iso);
      s += `<button type="button" class="cell${h.some((x) => x.major) ? ' major' : h.length ? ' minor' : ''}${iso === today ? ' now' : ''}" data-d="${iso}" aria-pressed="${iso === sel}" aria-label="${fmt(iso, lang, { day: 'numeric', month: 'long' })}${h.map((x) => ', ' + esc(HOLY[x.id].t)).join('')}${ev.map((x) => ', ' + esc(x.title)).join('')}"><span class="n"><b>${d}</b><i lang="bo">${tibDigits(toTibetan(iso).day)}</i></span>${h.map((x) => `<span class="h">${esc(HOLY[x.id].t)}</span>`).join('')}<span class="es">${ev.slice(0, 3).map((x) => `<span class="e ev-${x.category}"><span>${esc(x.title)}</span></span>`).join('')}</span></button>`;
    }
    g.innerHTML = s; drawDay();
  }
  g.onclick = (e) => { const c = e.target.closest('[data-d]'); if (!c) return; sel = c.dataset.d; $$('.cell[aria-pressed]', g).forEach((x) => x.setAttribute('aria-pressed', x === c)); drawDay(); if (innerWidth < 900) day.scrollIntoView({ block: 'nearest' }); };
  g.onkeydown = (e) => { const n = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key], c = e.target.closest('[data-d]'); if (!n || !c) return; e.preventDefault(); sel = addDays(c.dataset.d, n); ym = sel.slice(0, 7); draw(); $(`[data-d="${sel}"]`, g).focus(); };
  $('[data-prev]', cal).onclick = () => { shift(-1); draw(); }; $('[data-next]', cal).onclick = () => { shift(1); draw(); }; $('[data-now]', cal).onclick = () => { ym = today.slice(0, 7); sel = today; draw(); };
  $$('[data-view]', cal).forEach((b) => (b.onclick = () => { view = b.dataset.view; $$('[data-view]', cal).forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); }));
  $$('[data-cat]', cal).forEach((b) => (b.onclick = () => { cat = b.dataset.cat; $$('[data-cat]', cal).forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); }));
  draw(); hashEvent();
}

// ---- Formulare: Formulardienst, sonst E-Mail-Programm
$$('form[data-form]').forEach((f) => {
  const st = $('.status', f), P = new URLSearchParams(location.search);
  if (f.topic) {
    const th = +P.get('thema'), ev = EV?.find((e) => e.id === P.get('termin'));
    if (th) f.topic.selectedIndex = Math.min(th, f.topic.length - 1);
    if (ev) { f.topic.selectedIndex = 1; const d = /^\d{4}-\d\d-\d\d$/.test(P.get('tag') || '') ? P.get('tag') : ev.date; f.message.value = `${ui.register_for}: ${ev.title}, ${fmt(d, lang, { day: 'numeric', month: 'long', year: 'numeric' })}\n`; }
  }
  f.onsubmit = async (e) => {
    e.preventDefault(); st.textContent = ''; $$('.err', f).forEach((x) => x.remove()); let bad;
    for (const i of f.elements) { if (!i.willValidate) continue; const ok = i.validity.valid && !(i.required && i.type !== 'checkbox' && !i.value.trim()); i.setAttribute('aria-invalid', !ok); if (!ok) { bad ??= i; const m = document.createElement('p'); m.className = 'err'; m.textContent = i.validity.typeMismatch ? i.validationMessage : ui.f_required; (i.closest('.field') || i.closest('label')).append(m); } }
    if (bad) return bad.focus();
    const fd = new FormData(f); if (fd.get('website')) return; fd.delete('website'); fd.delete('privacy');
    const topic = fd.get('topic') || f.dataset.form, areas = fd.getAll('areas'), o = Object.fromEntries(fd); if (areas.length) o.areas = areas.join(', '); o.topic = topic; o.language = lang;
    if (S.endpoint) {
      const b = $('[type=submit]', f); b.disabled = true;
      try { const r = await fetch(S.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(o) }); if (!r.ok) throw 0; st.textContent = ui.f_sent; f.reset(); } catch { st.textContent = ui.f_error; }
      b.disabled = false;
    } else if (S.email) {
      const body = [o.message, '', ...Object.entries(o).filter(([k, v]) => v && !['message', 'topic', 'language'].includes(k)).map(([, v]) => v)].join('\n');
      st.textContent = ui.f_mail; location.href = `mailto:${S.email}?subject=${encodeURIComponent(topic)}&body=${encodeURIComponent(body)}`;
    } else st.textContent = ui.f_unset;
  };
});

// ---- Karte und Video erst nach Klick
$$('[data-map] button').forEach((b) => (b.onclick = () => { const { lat, lon } = S.map, d = 0.018, i = document.createElement('iframe'); i.title = 'OpenStreetMap'; i.src = `https://www.openstreetmap.org/export/embed.html?bbox=${lon - d},${lat - d / 2},${lon + d},${lat + d / 2}&layer=mapnik&marker=${lat},${lon}`; b.closest('[data-map]').replaceChildren(i); }));
$$('[data-yt] button').forEach((b) => (b.onclick = () => { const w = b.closest('[data-yt]'), i = document.createElement('iframe'); i.title = 'Video'; i.allow = 'autoplay; fullscreen; picture-in-picture'; i.allowFullscreen = true; i.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(w.dataset.yt)}?autoplay=1`; w.replaceChildren(i); }));
$$('[data-light]').forEach((b) => (b.onclick = () => { let d = $('#light'); if (!d) { d = document.createElement('dialog'); d.id = 'light'; document.body.append(d); d.onclick = () => d.close(); } d.innerHTML = `<img alt=""><button class="btn">${ui.close}</button>`; $('img', d).src = b.dataset.light; $('img', d).alt = $('img', b).alt; d.showModal(); }));

// ---- Glossar
const gf = $('[data-filter]'); if (gf) gf.oninput = () => { const k = norm(gf.value.trim()); let n = 0; $$('.gloss>div').forEach((d) => { const s = norm(d.textContent).includes(k); d.hidden = !s; n += s; }); $('[data-none]').hidden = n > 0; };

// ---- Das Rad mit acht Speichen
const pw = $('[data-path]'); if (pw) { const sp = $$('.spoke', pw), set = (i) => { sp.forEach((s, j) => { s.classList.toggle('on', i === j); s.setAttribute('aria-pressed', i === j); }); $$('[data-panel]', pw).forEach((p, j) => (p.hidden = i !== j)); }; sp.forEach((s, i) => { s.onclick = () => set(i); s.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); set(i); } const n = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (n) { e.preventDefault(); const j = (i + n + 8) % 8; set(j); sp[j].focus(); } }; }); set(0); }

// ---- Größere Funktionen nur laden, wenn die Seite sie braucht
if ($('[data-hero]')) import('./hero.js');
if ($('[data-wheel]')) import('./mani.js').then((m) => m.default(store, lang));
if ($('[data-timer]')) import('./practice.js').then((m) => m.default(store));
if ($('[data-lamps]')) import('./lamps.js').then((m) => m.default(store));
if ($('[data-giro]')) import('./giro.js').then((m) => m.default(S.bank));
