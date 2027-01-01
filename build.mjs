// Baut die komplette Website nach ./dist. Keine Abhängigkeiten nötig: node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { symbol, motifPanel, scene, friezeTile, bodLabel, frieze } from './src/art.mjs';
import { holyDays, expandEvents, toTibetan, tibDigits, fromTibetan, YEARLY, MONTHLY } from './src/js/tibcal.js';
import { esc, eventRow, fmt, dayNum, num, berlinToday, addDays, tibDateText } from './src/js/events.js';
import * as legal from './src/legal.mjs';

const ROOT = path.dirname(new URL(import.meta.url).pathname), OUT = path.join(ROOT, 'dist');
const LANGS = ['de', 'en', 'zh', 'bo'], HTMLLANG = { de: 'de', en: 'en', zh: 'zh-Hans', bo: 'bo' }, LNAME = { de: 'Deutsch', en: 'English', zh: '中文', bo: 'བོད་ཡིག' };

function build() {
  const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, 'content', p), 'utf8'));
  const C = read('site.json'), U = read('ui.json'), T = read('pages.json'), H = read('holydays.json'), FAQ = read('faq.json'), GL = read('glossary.json'), TEACH = read('teachers.json'), MEDIA = read('media.json'), GAL = read('gallery.json');
  const EV = read('events.json').filter((e) => C.showExamples || !e.example);
  const SITE = (process.env.SITE_URL || (C.domain ? `https://${C.domain}` : '')).replace(/\/$/, '');
  const BASE = C.domain ? '' : (process.env.BASE_PATH || '').replace(/\/$/, '');
  const today = berlinToday();
  const warn = [];

  fs.rmSync(OUT, { recursive: true, force: true, maxRetries: 5, retryDelay: 60 });
  fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
  for (const d of ['css', 'js', 'fonts']) fs.cpSync(path.join(ROOT, 'src', d), path.join(OUT, 'assets', d), { recursive: true });
  fs.cpSync(path.join(ROOT, 'static'), OUT, { recursive: true, filter: (p) => !p.endsWith('.gitkeep') });
  // Versionsnummer an allen Dateien: nach jeder Änderung lädt der Browser sicher die neue Fassung
  const hash = createHash('sha1');
  for (const d of ['src/css', 'src/js', 'static']) for (const f of fs.readdirSync(path.join(ROOT, d)).sort()) { const q = path.join(ROOT, d, f); if (fs.statSync(q).isFile()) hash.update(f).update(fs.readFileSync(q)); }
  const V = hash.digest('hex').slice(0, 8);
  // Stand der ganzen Website (Texte, Vorlagen, Gestaltung): die Seite vergleicht ihn beim Öffnen und lädt sich bei Bedarf neu
  const all = createHash('sha1').update(V);
  const walk = (d) => { for (const f of fs.readdirSync(d).sort()) { const q = path.join(d, f); fs.statSync(q).isDirectory() ? walk(q) : all.update(f).update(fs.readFileSync(q)); } };
  walk(path.join(ROOT, 'content')); walk(path.join(ROOT, 'static')); walk(path.join(ROOT, 'src')); all.update(fs.readFileSync(path.join(ROOT, 'build.mjs'))).update(today);
  const BUILD = all.digest('hex').slice(0, 10);
  for (const f of fs.readdirSync(path.join(OUT, 'assets/js'))) { const q = path.join(OUT, 'assets/js', f); fs.writeFileSync(q, fs.readFileSync(q, 'utf8').replace(/((?:from|import\()\s*')(\.\/[\w-]+\.js)'/g, `$1$2?v=${V}'`)); }
  const stamp1 = (h) => h.replace(/((?:href|src)="[^"]*(?:assets\/(?:css|js)\/[\w-]+\.(?:css|js)|logo-\w+\.webp|icon-[\w-]+\.png))"/g, `$1?v=${V}"`);
  const write = (p, s) => { const q = path.join(OUT, p); fs.mkdirSync(path.dirname(q), { recursive: true }); fs.writeFileSync(q, s); };
  write('version.json', JSON.stringify({ v: BUILD }));
  write('assets/frieze.svg', friezeTile); write('.nojekyll', '');
  if (C.domain) write('CNAME', C.domain + '\n');

  // ---- Nachrichten
  const md = (s) => {
    const inl = (t) => esc(t).replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img src="$2" alt="$1" loading="lazy">').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, a, h) => /^\s*javascript:/i.test(h) ? a : `<a href="${h}">${a}</a>`).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>');
    return s.trim().split(/\n{2,}/).map((b) => {
      const l = b.split('\n');
      if (/^###? /.test(b)) { const n = b.startsWith('###') ? 3 : 2; return `<h${n}>${inl(l[0].replace(/^#+ /, ''))}</h${n}>` + (l[1] ? md(l.slice(1).join('\n')) : ''); }
      if (l.every((x) => /^[-*] /.test(x))) return `<ul>${l.map((x) => `<li>${inl(x.slice(2))}</li>`).join('')}</ul>`;
      if (l.every((x) => /^\d+\. /.test(x))) return `<ol>${l.map((x) => `<li>${inl(x.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`;
      if (l.every((x) => x.startsWith('>'))) return `<blockquote>${inl(l.map((x) => x.replace(/^> ?/, '')).join(' '))}</blockquote>`;
      return `<p>${inl(l.join(' '))}</p>`;
    }).join('\n');
  };
  const NEWS = fs.readdirSync(path.join(ROOT, 'content/news')).filter((f) => f.endsWith('.md')).map((file) => {
    const raw = fs.readFileSync(path.join(ROOT, 'content/news', file), 'utf8').replace(/\r/g, '');
    const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/); if (!m) { warn.push(`content/news/${file}: Kopfbereich zwischen --- fehlt, übersprungen`); return null; }
    const fm = Object.fromEntries(m[1].split('\n').filter((x) => x.includes(':')).map((x) => { const i = x.indexOf(':'); return [x.slice(0, i).trim(), x.slice(i + 1).trim().replace(/^(["'])(.*)\1$/, '$2')]; }));
    const [de, rest = ''] = m[2].split(/<!--\s*en\s*-->/); const [en, rest2 = ''] = rest.split(/<!--\s*zh\s*-->/); const [zh, bo = ''] = rest2.split(/<!--\s*bo\s*-->/);
    const body = { de, en: en.trim() ? en : de, zh: zh.trim() ? zh : (en.trim() ? en : de), bo: bo.trim() ? bo : (en.trim() ? en : de) };
    const title = { de: fm.title_de, en: fm.title_en || fm.title_de, zh: fm.title_zh || fm.title_en || fm.title_de, bo: fm.title_bo || fm.title_en || fm.title_de };
    return { slug: file.replace(/\.md$/, ''), date: (fm.date || file).slice(0, 10), image: /^(null|~)?$/.test(fm.image || '') ? '' : fm.image, motif: fm.motif || 'rad', title, body };
  }).filter(Boolean).sort((a, b) => (a.date < b.date ? 1 : -1));

  const search = { de: [], en: [], zh: [], bo: [] }, urls = [];

  for (const L of LANGS) {
    const t = (o) => (o == null ? '' : typeof o === 'string' ? o : o[L] || (L === 'bo' && o.en) || o.de || '');
    const u = new Proxy({}, { get: (_, k) => (U[k] ? U[k][L] ?? '' : `?${String(k)}`) });
    const uiAll = Object.fromEntries(Object.entries(U).map(([k, v]) => [k, v[L] ?? ''])); uiAll._lang = L;
    const evL = EV.map((e) => ({ ...e, title: t(e.title), text: t(e.text), place: t(e.place), teacher: t(e.teacher), cost: t(e.cost) }));
    const LP = L === 'de' ? '' : L + '/';
    const NAME = t(C.name), SUB = t(C.descriptor);
    const NAV = [['zentrum', ['zentrum', 'aktuelles', 'mitmachen', 'kontakt']], ['buddhismus', ['buddhismus', 'glossar']], ['praxis', ['praxis', 'butterlampen', 'mediathek']], ['programm', ['programm', 'feiertage']], ['besuch']];
    const label = (s) => u['nav_' + s];
    const field = (id, lab, o = {}) => `<div class="field${o.wide ? ' wide' : ''}"><label for="${id}">${lab}</label>${o.type === 'textarea' ? `<textarea id="${id}" name="${o.name || id}" rows="5"${o.req ? ' required' : ''}></textarea>` : o.type === 'select' ? `<select id="${id}" name="${o.name || id}">${o.options.map((x) => `<option>${esc(x)}</option>`).join('')}</select>` : `<input id="${id}" name="${o.name || id}" type="${o.type || 'text'}"${o.req ? ' required' : ''}${o.auto ? ` autocomplete="${o.auto}"` : ''}${o.max ? ` maxlength="${o.max}"` : ''}>`}</div>`;

    const page = (slug, { title, desc, body, head = '', cls = '', depthSlug }) => {
      const dir = LP + (slug ? slug + '/' : '');
      const is404 = slug === '404';
      const depth = dir.split('/').filter(Boolean).length;
      const R = is404 ? BASE + '/' : depth ? '../'.repeat(depth) : './';
      const link = (s) => R + LP + (s ? s + '/' : '');
      const alt = (l) => R + (l === 'de' ? '' : l + '/') + (slug && !is404 ? slug + '/' : '');
      const fill = (s) => s.replaceAll('{{R}}', R).replace(/\{\{l:([^}]*)\}\}/g, (m, s2) => link(s2));
      const main = slug.split('/')[0];
      const nav = NAV.map(([top, subs]) => {
        const cur = (subs || [top]).includes(main);
        if (!subs) return `<li><a class="top" href="${link(top)}"${cur ? ' aria-current="page"' : ''}>${label(top)}</a></li>`;
        return `<li class="has"><button class="top" type="button" aria-expanded="false"${cur ? ' data-current' : ''}>${label(top)}<svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.500l5 5 5-5"/></svg></button><ul>${subs.map((s) => `<li><a href="${link(s)}"${s === main ? ' aria-current="page"' : ''}>${label(s)}</a></li>`).join('')}</ul></li>`;
      }).join('');
      const soc = Object.entries(C.social).filter(([, v]) => v).map(([k, v]) => `<li><a href="${esc(v)}" rel="noopener me">${k[0].toUpperCase() + k.slice(1)}</a></li>`).join('');
      const ld = !slug ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': ['BuddhistTemple', 'Organization'], name: NAME, alternateName: [SUB, C.nameTibetan], logo: SITE ? SITE + '/logo-dunkel.webp' : undefined, address: { '@type': 'PostalAddress', streetAddress: C.address.street || undefined, postalCode: C.address.zip, addressLocality: C.address.city, addressCountry: 'DE' }, email: C.email || undefined, telephone: C.phone || undefined, url: SITE || undefined }).replace(/</g, '\\u003c')}</script>` : '';
      const data = { lang: L, root: R, base: link(''), ui: uiAll, email: C.email, endpoint: C.formEndpoint, bank: C.bank, map: C.map, name: NAME };
      const html = `<!doctype html>
<html lang="${HTMLLANG[L]}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title ? `${title} | ${NAME}` : `${NAME} | ${SUB}`)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title || `${NAME} | ${SUB}`)}"><meta property="og:site_name" content="${esc(NAME)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website">${L === 'bo' ? '' : `<meta property="og:locale" content="${{ de: 'de_DE', en: 'en_GB', zh: 'zh_CN' }[L]}">`}${SITE && !is404 ? `
<meta property="og:image" content="${SITE}/og.jpg"><meta name="twitter:card" content="summary_large_image"><link rel="canonical" href="${SITE}/${dir}">
${LANGS.map((l) => `<link rel="alternate" hreflang="${HTMLLANG[l]}" href="${SITE}/${l === 'de' ? '' : l + '/'}${slug ? slug + '/' : ''}">`).join('')}` : ''}
<meta name="theme-color" content="#6E1A23">
<link rel="icon" href="${R}icon-64.png" sizes="64x64" type="image/png"><link rel="icon" href="${R}icon-64-hell.png" sizes="64x64" type="image/png" media="(prefers-color-scheme: dark)"><link rel="apple-touch-icon" href="${R}icon-192.png"><link rel="manifest" href="${R}manifest.webmanifest">
<link rel="alternate" type="application/rss+xml" title="${esc(NAME)}" href="${R}${LP}feed.xml">
<link rel="preload" href="${R}assets/fonts/alegreya-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${R}assets/css/fonts.css">${L === 'zh' ? `<link rel="stylesheet" href="${R}assets/css/fonts-zh.css">` : ''}<link rel="stylesheet" href="${R}assets/css/site.css">
<script>try{var m=localStorage.getItem('theme');if(m)document.documentElement.dataset.theme=m}catch(e){}</script>
<script>(function(){var b='${BUILD}';function c(){fetch('${R}version.json?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.json()}).then(function(j){var k='neu-'+j.v+location.pathname;if(!j.v||j.v===b||sessionStorage.getItem(k)||/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName))return;sessionStorage.setItem(k,1);return fetch(location.pathname+location.search,{cache:'reload'}).then(function(){location.reload()})}).catch(function(){})}c();addEventListener('pageshow',function(e){if(e.persisted)c()})})()</script>
<script type="application/json" id="site-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<script type="module" src="${R}assets/js/main.js"></script>${head}${ld}
</head>
<body class="${cls}">
<a class="skip" href="#main">${u.skip}</a>
<header class="site"><div class="bar">
<a class="brand" href="${link('')}"><img class="l-dunkel" src="${R}logo-dunkel.webp" width="62" height="74" alt=""><img class="l-hell" src="${R}logo-hell.webp" width="62" height="74" alt=""><span><b>${esc(NAME)}</b><i>${esc(SUB)}</i></span></a>
<nav id="nav" aria-label="${u.menu}"><ul>${nav}</ul><a class="btn gold" href="${link('spenden')}">${u.nav_spenden}</a><div class="lang lang-m" role="group" aria-label="${u.language}">${LANGS.map((l) => `<a href="${alt(l)}" lang="${HTMLLANG[l]}" hreflang="${HTMLLANG[l]}"${l === L ? ' aria-current="true"' : ''} aria-label="${LNAME[l]}">${l === 'bo' ? bodLabel('lang') : LNAME[l]}</a>`).join('')}</div></nav>
<div class="tools">
<div class="lang" role="group" aria-label="${u.language}">${LANGS.map((l) => `<a href="${alt(l)}" lang="${HTMLLANG[l]}" hreflang="${HTMLLANG[l]}"${l === L ? ' aria-current="true"' : ''} title="${LNAME[l]}" aria-label="${LNAME[l]}">${{ de: 'DE', en: 'EN', zh: '中', bo: bodLabel('kurz') }[l]}</a>`).join('')}</div>
<button type="button" class="ico" data-search aria-label="${u.search}"><svg viewBox="0 0 24 24"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/></svg></button>
<button type="button" class="ico" data-theme-toggle aria-label="${u.theme}"><svg viewBox="0 0 24 24"><path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500Z"/></svg></button>
<button type="button" class="ico burger" data-menu aria-expanded="false" aria-controls="nav" aria-label="${u.menu}"><svg viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18"/></svg></button>
</div></div></header>
<main id="main">
${fill(body)}
</main>
<footer class="site">${frieze()}<div class="wrap foot">
<div class="foot-lead"><img src="${R}logo-hell.webp" width="200" height="239" alt="${esc(NAME)}" loading="lazy"><p>${L === 'bo' ? u.dedication.replace('། །', '།<br>') : u.dedication}</p></div>
<div><h2>${u.footer_contact}</h2><p>${esc(NAME)}<br>${esc(SUB)}<br>${C.address.street ? esc(C.address.street) + '<br>' : ''}${C.address.zip} ${esc(C.address.city)}</p><p>${C.email ? `<a href="mailto:${esc(C.email)}">${esc(C.email)}</a>` : `${u.f_email}: ${u.soon}`}${C.phone ? `<br><a href="tel:${C.phone.replace(/[^+\d]/g, '')}">${esc(C.phone)}</a>` : ''}</p>${soc ? `<ul class="plain">${soc}</ul>` : ''}</div>
<nav aria-label="${u.menu}"><ul class="plain cols">${['zentrum', 'buddhismus', 'praxis', 'programm', 'feiertage', 'butterlampen', 'mediathek', 'glossar', 'aktuelles', 'besuch', 'mitmachen', 'spenden', 'kontakt'].map((s) => `<li><a href="${link(s)}">${label(s)}</a></li>`).join('')}</ul></nav>
<div class="foot-end"><ul class="plain row"><li><a href="${link('impressum')}">${u.nav_impressum}</a></li><li><a href="${link('datenschutz')}">${u.nav_datenschutz}</a></li><li><a href="${R}${LP}feed.xml">RSS</a></li></ul><p>${u.credits}</p></div>
</div></footer>
<dialog id="search" aria-label="${u.search}"><form method="dialog"><div class="sbar"><input type="search" id="q" placeholder="${u.search_ph}" aria-label="${u.search}" autocomplete="off"><button class="btn line" value="x">${u.close}</button></div></form><ul id="hits"></ul></dialog>
<dialog id="event" aria-labelledby="ev-title"><div class="ev-body"></div></dialog>
</body></html>`;
      write(is404 ? '404.html' : dir + 'index.html', stamp1(L === 'bo' ? html.replace(/།[:,] /g, '། ') : html));
      if (!is404) { urls.push(dir); if (!['impressum', 'datenschutz'].includes(slug)) search[L].push({ u: slug ? slug + '/' : '', t: title || NAME, x: desc }); }
    };

    const HUE = { zentrum: 'maroon', buddhismus: 'azur', praxis: 'gruen', programm: 'azur', feiertage: 'cinn', butterlampen: 'night', mediathek: 'teal', glossar: 'gruen', aktuelles: 'maroon', besuch: 'azur', spenden: 'maroon', mitmachen: 'gruen', kontakt: 'teal' };
    const MOT = { zentrum: 'stupa', buddhismus: 'rad', praxis: 'lotus', programm: 'banner', feiertage: 'schirm', butterlampen: 'lampe', mediathek: 'muschel', glossar: 'fische', aktuelles: 'banner', besuch: 'stupa', spenden: 'vase', mitmachen: 'knoten', kontakt: 'muschel' };
    const win = (inner, cls = '') => `<div class="win ${cls}"><div class="pane">${inner}</div></div>`;
    const pic = (src, alt, motif) => (src ? `<img src="{{R}}${esc(src.replace(/^\//, ''))}" alt="${esc(alt)}" loading="lazy">` : motifPanel(motif));
    const head = (slug, title, lead) => `<div class="phead ${HUE[slug] || 'maroon'}"><div class="wrap"><div><h1>${title}</h1>${lead ? `<p>${lead}</p>` : ''}</div>${win(motifPanel(MOT[slug] || 'rad'))}</div></div>`;
    const std = (slug, body, o = {}) => page(slug, { title: t(T[slug].title), desc: t(T[slug].lead), body: head(slug, t(T[slug].title), t(T[slug].lead)) + body, ...o });
    const priv = `<label class="check"><input type="checkbox" name="privacy" required> <span>${u.f_privacy} <a href="{{l:datenschutz}}">${u.nav_datenschutz}</a></span></label><div class="hp" aria-hidden="true"><label>Website <input name="website" tabindex="-1" autocomplete="off"></label></div>`;
    const form = (topic, inner, btn = u.f_send) => `<form class="msg" data-form="${esc(topic)}" novalidate><div class="grid2">${field('name', u.f_name, { req: 1, auto: 'name' })}${field('email', u.f_email, { req: 1, type: 'email', auto: 'email' })}${inner}</div>${priv}<button class="btn" type="submit">${btn}</button><p class="status" role="status"></p></form>`;
    const evJson = `<script type="application/json" id="events-data">${JSON.stringify(evL).replace(/</g, '\\u003c')}</script>`;
    const holyL = Object.fromEntries(Object.entries(H).map(([k, v]) => [k, { t: t(v.title), x: t(v.text), tib: v.tib }]));
    const holyJson = `<script type="application/json" id="holy-data">${JSON.stringify(holyL).replace(/</g, '\\u003c')}</script>`;
    const upcoming = expandEvents(evL, today, addDays(today, 200));
    const firstOf = (list, n) => { const seen = new Set(), o = []; for (const e of list) if (!seen.has(e.id)) { seen.add(e.id); o.push(e); if (o.length === n) break; } return o; };
    const newsItem = (n) => `<li><a href="{{l:aktuelles/${n.slug}}}"><time datetime="${n.date}">${fmt(n.date, L, { day: 'numeric', month: 'long', year: 'numeric' })}</time><strong>${esc(n.title[L])}</strong></a></li>`;
    const mapBox = `<div class="map" data-map><div><button class="btn" type="button">${u.load_map}</button><p>${u.load_map_note}</p></div></div><p><a href="https://www.openstreetmap.org/?mlat=${C.map.lat}&mlon=${C.map.lon}#map=${C.map.zoom}/${C.map.lat}/${C.map.lon}" rel="noopener">${u.open_map}</a></p>`;

    // ---- Startseite
    const h = T.home;
    page('', { desc: t(h.lead), cls: 'home', head: evJson + holyJson, body: `
<section class="hero" data-hero>${scene()}<canvas id="flags" aria-hidden="true"></canvas><div class="wrap hero-txt"><p class="tib" lang="bo">${C.nameTibetan}</p><h1>${t(h.title)}</h1><p class="lead">${t(h.lead)}</p><p class="acts"><a class="btn gold" href="{{l:programm}}">${t(h.cta1)}</a><a class="btn glass" href="{{l:besuch}}">${t(h.cta2)}</a></p></div></section>
${frieze()}
<section class="facade"><div class="wrap">
<div class="today" data-today></div>
<h2>${t(h.doors_h)}</h2>
<ul class="doors">${h.doors.map((d) => `<li><a href="{{l:${d.to}}}">${win(motifPanel(d.motif))}<strong>${t(d.t)}</strong><span>${t(d.d)}</span></a></li>`).join('')}</ul></div></section>
<section class="tint"><div class="wrap split"><div class="sticky"><h2>${t(h.events_h)}</h2><p><a class="btn" href="{{l:programm}}">${u.all_events}</a></p></div><ul class="evs" data-upcoming="5">${firstOf(upcoming, 5).map((e) => eventRow(e, L, uiAll)).join('') || `<li>${u.no_events}</li>`}</ul></div></section>
<section class="mani"><div class="wrap"><div class="mani-txt"><h2>${t(h.wheel_h)}</h2><p>${t(h.wheel_p)}</p><p class="turns"><output id="turns">0</output> ${t(h.wheel_turns)}</p></div><div class="wheel" data-wheel tabindex="0" role="slider" aria-label="${t(h.wheel_h)}" aria-valuemin="0" aria-valuemax="100000" aria-valuenow="0"><div class="knob"></div><div class="cap"></div><div class="drum"><div class="band b1" lang="bo">${'ༀ་མ་ཎི་པདྨེ་ཧཱུྃ། '.repeat(12)}</div><div class="band b2" lang="bo">${'ༀ་མ་ཎི་པདྨེ་ཧཱུྃ། '.repeat(8)}</div><div class="band b3" lang="bo">${'ༀ་མ་ཎི་པདྨེ་ཧཱུྃ། '.repeat(12)}</div><div class="shade"></div></div><div class="cap low"></div><div class="stick"></div></div></div></section>
<section><div class="wrap split news-home"><div><h2>${t(h.news_h)}</h2><ul class="newslist">${NEWS.slice(0, 4).map(newsItem).join('')}</ul><p><a href="{{l:aktuelles}}">${u.back_news}</a></p></div><div class="letter"><h2>${t(h.nl_h)}</h2><p>${t(h.nl_p)}</p><a class="btn" href="${C.newsletterUrl ? esc(C.newsletterUrl) : `{{l:kontakt}}?thema=4`}">${t(h.nl_b)}</a></div></div></section>
<section class="visit"><div class="wrap split"><div><h2>${t(h.visit_h)}</h2><p>${t(h.visit_p)}</p><p><a class="btn" href="{{l:besuch}}">${t(h.visit_b)}</a></p></div><div class="trio">${GAL.slice(0, 3).map((g) => win(pic(g.image, t(g.caption), g.motif))).join('')}</div></div></section>` });

    // ---- Zentrum
    const z = T.zentrum;
    const gloss = (name) => GL.find((g) => g.t.de === name);
    std('zentrum', `<section><div class="wrap split namebox"><div class="biglogo"><img class="l-dunkel" src="{{R}}logo-dunkel.webp" width="752" height="900" alt="${esc(NAME)}"><img class="l-hell" src="{{R}}logo-hell.webp" width="752" height="900" alt="${esc(NAME)}"></div><div><p class="tib" lang="bo">${C.nameTibetan}</p><h2>${t(z.name_h)}</h2><p class="big">${t(z.name_p)}</p></div></div></section>
<section class="tint"><div class="wrap split"><h2>${t(z.why_h)}</h2><div class="prose">${z.why_p.map((p) => `<p>${t(p)}</p>`).join('')}</div></div></section>
<section><div class="wrap"><h2>${t(z.do_h)}</h2><ul class="four">${z.do.map((d) => `<li>${symbol(d.motif)}<h3>${t(d.t)}</h3><p>${t(d.d)}</p></li>`).join('')}</ul></div></section>
<section class="tint"><div class="wrap split"><h2>${t(z.trad_h)}</h2><div class="prose"><p>${t(C.tradition) ? esc(t(C.tradition)) : t(z.trad_p)}</p></div></div></section>
<section><div class="wrap"><h2>${t(z.teach_h)}</h2>${TEACH.length ? `<ul class="teachers">${TEACH.map((p) => `<li>${win(pic(p.image, t(p.name), 'lotus'))}<h3>${esc(t(p.name))}</h3><p class="role">${esc(t(p.role))}</p><p>${esc(t(p.bio))}</p></li>`).join('')}</ul>` : `<p class="measure">${t(z.teach_none)}</p><dl class="titles">${z.titles.map((n) => { const g = gloss(n); return `<div><dt>${t(g.t)} <span class="tib">${L === 'bo' ? g.t.en : g.tib}</span></dt><dd>${t(g.d)}</dd></div>`; }).join('')}</dl>`}</div></section>
<section class="tint"><div class="wrap split"><h2>${t(z.room_h)}</h2><dl class="lines">${z.room.map((r) => `<div><dt>${t(r.t)}</dt><dd>${t(r.d)}</dd></div>`).join('')}</dl></div></section>`);

    // ---- Buddhismus
    const b = T.buddhismus;
    const spoke = (i) => `<g transform="rotate(${i * 45} 200 200)"><g class="spoke" data-spoke="${i}" role="button" tabindex="0" aria-label="${t(b.path[i].t)}"><path class="hit" d="M200 200L150 22A186 186 0 0 1 250 22Z"/><path class="bar" d="M192 160L186 64h28l-6 96Z"/><path class="gem" d="M200 2c12 12 12 22 0 32c-12-10-12-20 0-32Z"/></g></g>`;
    std('buddhismus', `<section><div class="wrap"><h2>${t(b.truth_h)}</h2><ol class="truths">${b.truths.map((x) => `<li><span class="tib" lang="bo">${x.tib}</span><h3>${t(x.t)}</h3><p>${t(x.d)}</p></li>`).join('')}</ol></div></section>
<section class="deep"><div class="wrap split wheel8" data-path><svg viewBox="-10 -10 420 420" role="group" aria-label="${t(b.path_h)}"><circle cx="200" cy="200" r="150" class="rim"/>${b.path.map((_, i) => spoke(i)).join('')}<circle cx="200" cy="200" r="40" class="hub"/><path class="swirl" d="M200 200m0-22a11 11 0 0 1 0 22a11 11 0 0 0 0 22"/></svg><div><h2>${t(b.path_h)}</h2><p>${t(b.path_p)}</p><div class="path-out" aria-live="polite">${b.path.map((x, i) => `<div data-panel="${i}"${i ? ' hidden' : ''}><p class="grp">${t(x.g)}</p><h3>${t(x.t)}</h3><p>${t(x.d)}</p></div>`).join('')}</div></div></div></section>
<section><div class="wrap split"><div><h2>${t(b.yana_h)}</h2><p>${t(b.yana_p)}</p></div><div class="yanas">${b.yanas.map((y) => `<div><h3>${t(y.t)}</h3><p>${t(y.d)}</p></div>`).join('')}</div></div></section>
<section class="tint"><div class="wrap"><h2>${t(b.school_h)}</h2><p class="measure">${t(b.school_p)}</p><div class="tablewrap"><table class="schools"><tbody>${b.schools.map((s) => `<tr><th scope="row"><span class="tib" lang="bo">${s.tib}</span>${L === 'bo' ? '' : L === 'zh' ? s.zh : L === 'en' ? s.t.replace('ü', 'u') : s.t}</th><td class="when">${t(s.c)}</td><td>${t(s.d)}</td></tr>`).join('')}</tbody></table></div></div></section>
<section><div class="wrap"><h2>${t(b.sym_h)}</h2><p class="measure">${t(b.sym_p)}</p><ul class="eight">${b.symbols.map((s) => `<li>${symbol(s.m)}<strong>${t(s.t)}</strong><span>${t(s.d)}</span></li>`).join('')}</ul></div></section>`);

    // ---- Praxis
    const p = T.praxis;
    const beads = Array.from({ length: 108 }, (_, i) => { const a = ((i + 0.5) / 108) * Math.PI * 2 - Math.PI / 2; return `<circle data-b="${i}" cx="${(200 + 168 * Math.cos(a)).toFixed(1)}" cy="${(200 + 168 * Math.sin(a)).toFixed(1)}" r="${(i + 1) % 27 === 0 && i < 107 ? 6.2 : 4.6}"${(i + 1) % 27 === 0 && i < 107 ? ' class="mark"' : ''}/>`; }).join('');
    std('praxis', `<section class="deep"><div class="wrap split timer" data-timer='${esc(JSON.stringify({ start: t(p.start), pause: t(p.pause), resume: t(p.resume), done: t(p.done), log: t(p.log) }))}'><div><h2>${t(p.timer_h)}</h2><p>${t(p.timer_p)}</p>
<fieldset class="chips"><legend>${t(p.minutes)}</legend>${[5, 10, 15, 20, 30, 45, 60].map((m) => `<label><input type="radio" name="min" value="${m}"${m === 10 ? ' checked' : ''}><span>${m}</span></label>`).join('')}</fieldset>
<div class="field"><label for="intv">${t(p.interval)}</label><select id="intv"><option value="0">${t(p.none)}</option>${[1, 5, 10, 15].map((n) => `<option value="${n}">${L === 'de' && n === 1 ? 'jede Minute' : L === 'en' && n === 1 ? 'every minute' : t(p.every).replace('{n}', n)}</option>`).join('')}</select></div>
<p><button class="btn line" type="button" data-bell>${t(p.bell)}</button></p><p class="log" data-log></p></div>
<div class="dial"><svg viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="176" class="track"/><circle cx="200" cy="200" r="176" class="prog" pathLength="1000" stroke-dasharray="1000" stroke-dashoffset="0" transform="rotate(-90 200 200)"/><g class="breath">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path transform="rotate(${a} 200 200)" d="M200 170C176 140 180 90 200 62C220 90 224 140 200 170Z"/>`).join('')}</g></svg><div class="dial-c"><time data-left role="timer">10:00</time><button class="btn gold" type="button" data-go>${t(p.start)}</button><button class="linkbtn" type="button" data-stop hidden>${t(p.stop)}</button></div><p class="status" role="status"></p></div></div></section>
<section><div class="wrap split"><div><h2>${t(p.sit_h)}</h2><p>${t(p.sit_note)}</p></div><dl class="lines">${p.sit.map((s) => `<div><dt>${t(s.t)}</dt><dd>${t(s.d)}</dd></div>`).join('')}</dl></div></section>
<section class="tint"><div class="wrap split"><h2>${t(p.breath_h)}</h2><p class="big">${t(p.breath_p)}</p></div></section>
<section id="mala"><div class="wrap split" data-mala><button type="button" class="mala" aria-label="${t(p.mala_next)}"><svg viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="168" class="string"/>${beads}<circle cx="200" cy="32" r="11" class="guru"/><path d="M200 21v-12M194 9h12l3 -12M200 9v-14M206 9l-9-12" class="tassel"/></svg><span class="mala-c"><output data-count>0</output><span lang="bo" class="tib" data-mtib>${p.mantras[0].tib}</span></span></button><div><h2>${t(p.mala_h)}</h2><p>${t(p.mala_p)}</p><p class="turns"><output data-rounds>0</output> ${t(p.mala_rounds)}</p><p><button class="btn line" type="button" data-reset>${t(p.mala_reset)}</button></p></div></div></section>
<section class="tint"><div class="wrap"><h2>${t(p.mantra_h)}</h2><p class="measure">${t(p.mantra_p)}</p><ul class="mantras">${p.mantras.map((m, i) => `<li><p class="tib" lang="bo">${m.tib}</p><p class="ph">${m.ph}</p><p>${t(m.t)}</p><a href="#mala" class="btn line" data-mantra="${i}" data-tib="${m.tib}">${t(p.mantra_use)}</a></li>`).join('')}</ul></div></section>
<section><div class="wrap"><h2>${t(p.prayer_h)}</h2><div class="prayers">${p.prayers.map((x, i) => `<details${i ? '' : ' open'}><summary>${t(x.t)}</summary><div class="prayer"><div>${x.tib.map((l, k) => `<p><span class="tib" lang="bo">${l}</span><span class="ph">${x.ph[k]}</span></p>`).join('')}</div>${L === 'bo' ? '' : `<p class="tr">${t(x.tr)}</p>`}</div></details>`).join('')}</div></div></section>`);

    // ---- Programm
    const cats = ['meditation', 'lehre', 'ritual', 'kultur'];
    std('programm', `<section><div class="wrap">${C.showExamples && EV.some((e) => e.example) ? `<p class="note">${t(T.programm.note)}</p>` : ''}
<div class="cal" data-calendar><div class="cal-bar"><div class="cal-nav"><button class="ico" type="button" data-prev aria-label="${u.prev}"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><h2 data-month aria-live="polite"></h2><button class="ico" type="button" data-next aria-label="${u.next}"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button><button class="btn line" type="button" data-now>${u.today}</button></div>
<div class="seg" role="group"><button type="button" data-view="month" aria-pressed="true">${u.view_month}</button><button type="button" data-view="list" aria-pressed="false">${u.view_list}</button></div></div>
<div class="filters" role="group"><button type="button" data-cat="" aria-pressed="true">${u.all}</button>${cats.map((c) => `<button type="button" data-cat="${c}" class="ev-${c}" aria-pressed="false">${u['cat_' + c]}</button>`).join('')}</div>
<div class="cal-main"><div class="grid" data-grid></div><aside class="day" data-day aria-live="polite"></aside><ul class="evs" data-list hidden></ul></div>
<noscript><ul class="evs">${upcoming.slice(0, 30).map((e) => eventRow(e, L, uiAll)).join('')}</ul></noscript></div></div></section>
<section class="tint"><div class="wrap split"><div><h2>${u.subscribe_cal}</h2><p>${u.subscribe_help}</p></div><div class="copyrow"><input readonly value="${SITE ? `${SITE}/${LP}kalender.ics` : ''}" data-ics aria-label="${u.subscribe_cal}"><button class="btn" type="button" data-copy>${u.copy}</button></div></div></section>`, { head: evJson + holyJson });

    // ---- Festtage
    const fe = T.feiertage;
    const nextDates = (m, d) => { const o = []; for (let y = +today.slice(0, 4) - 1; o.length < 3; y++) { const x = fromTibetan(y, m, d); if (x >= today) o.push(x); } return o; };
    const longD = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
    const nextMonthly = (id) => holyDays(today, addDays(today, 62)).find((x) => x.id === id)?.date;
    const yearly = YEARLY.map(([id, m, d]) => ({ id, dates: nextDates(m, d) })).sort((a, b2) => (a.dates[0] < b2.dates[0] ? -1 : 1));
    std('feiertage', `<section><div class="wrap"><h2>${t(fe.year_h)}</h2><ol class="feasts">${yearly.map(({ id, dates }) => `<li id="${id}"><div class="feast-d"><b>${dayNum(dates[0], L)}</b><span>${fmt(dates[0], L, { month: 'long' })}<br>${num(dates[0].slice(0, 4), L)}</span></div><div>${L === 'bo' ? '' : `<p class="tib" lang="bo">${H[id].tib}</p>`}<h3>${t(H[id].title)}</h3><p>${t(H[id].text)}</p></div><div class="feast-w"><p>${t(H[id].when)}</p><p>${dates.slice(1).map((x) => fmt(x, L, { day: 'numeric', month: 'short', year: 'numeric' })).join('<br>')}</p></div></li>`).join('')}</ol></div></section>
<section class="tint"><div class="wrap"><h2>${t(fe.month_h)}</h2><ul class="monthly">${MONTHLY.map(([id, d]) => `<li><span class="moon"><span class="tib" lang="bo">${tibDigits(d)}</span></span><div><h3>${t(H[id].title)}</h3><p class="when">${t(H[id].when)}${L === 'bo' ? ' ' : '.'} ${t(fe.next)}: <span data-next="${id}">${nextMonthly(id) ? fmt(nextMonthly(id), L, { day: 'numeric', month: 'long' }) : ''}</span></p><p>${t(H[id].text)}</p></div></li>`).join('')}</ul></div></section>`);

    // ---- Butterlampen
    const bl = T.butterlampen;
    std('butterlampen', `<section class="lamps" data-lamps='${esc(JSON.stringify({ empty: t(bl.empty), count: t(bl.count), remove: t(bl.remove) }))}'><div class="wrap split"><form class="lampform"><div class="field"><label for="lfor">${t(bl.for)}</label><input id="lfor" required maxlength="60" autocomplete="off"></div><div class="field"><label for="lwish">${t(bl.wish)}</label><input id="lwish" maxlength="120" autocomplete="off"></div><button class="btn gold">${t(bl.light)}</button><p class="small">${t(bl.local)}</p></form><div><p class="lampcount" aria-live="polite"></p><ul class="shelf"></ul></div></div><template>${symbol('lampe')}</template></section>
<section><div class="wrap split"><h2>${t(bl.mean_h)}</h2><p class="big">${t(bl.mean_p)}</p></div></section>
<section class="tint"><div class="wrap split"><div><h2>${t(bl.pray_h)}</h2><p>${t(bl.pray_p)}</p></div>${form(t(T.kontakt.topics[2]), field('msg', u.f_message, { type: 'textarea', req: 1, wide: 1, name: 'message' }))}</div></section>`);

    // ---- Mediathek
    const me = T.mediathek;
    const mitem = (m) => { const ti = esc(t(m.title)), sub = `<p class="when">${m.date ? fmt(m.date, L, { day: 'numeric', month: 'long', year: 'numeric' }) : ''}</p>`; if (m.youtubeId) return `<li><div class="yt" data-yt="${esc(m.youtubeId)}"><button type="button" class="btn gold">${u.play_video}</button><p>${u.video_note}</p></div><h3>${ti}</h3>${sub}</li>`; const src = /^https?:/.test(m.file) ? esc(m.file) : `{{R}}${esc((m.file || '').replace(/^\//, ''))}`; if (m.type === 'audio') return `<li><h3>${ti}</h3>${sub}<audio controls preload="none" src="${src}"></audio></li>`; return `<li><h3><a href="${src}">${ti}</a></h3>${sub}</li>`; };
    std('mediathek', `<section><div class="wrap split"><h2>${t(me.live_h)}</h2>${C.livestreamYoutubeId ? `<div class="yt" data-yt="${esc(C.livestreamYoutubeId)}"><button type="button" class="btn gold">${u.play_video}</button><p>${u.video_note}</p></div>` : `<p class="big">${t(me.live_none)}</p>`}</div></section>
<section class="tint"><div class="wrap split"><h2>${t(me.media_h)}</h2>${MEDIA.length ? `<ul class="medialist">${MEDIA.map(mitem).join('')}</ul>` : `<p class="big">${t(me.media_none)}</p>`}</div></section>
<section><div class="wrap"><h2>${t(me.gallery_h)}</h2><ul class="gallery">${GAL.map((g) => `<li>${g.image ? `<button type="button" data-light="{{R}}${esc(g.image.replace(/^\//, ''))}">${win(pic(g.image, t(g.caption)))}</button>` : win(pic('', '', g.motif))}<span>${esc(t(g.caption))}${g.image ? '' : `<br><small>${u.photo_soon}</small>`}</span></li>`).join('')}</ul></div></section>`);

    // ---- Glossar
    const gsort = [...GL].sort((a, c) => t(a.t).localeCompare(t(c.t), L === 'zh' ? 'zh' : L));
    std('glossar', `<section><div class="wrap"><div class="field gfilter"><label for="gf">${t(T.glossar.filter)}</label><input id="gf" type="search" data-filter autocomplete="off"></div><dl class="gloss">${gsort.map((g) => `<div id="${esc(g.t.de.toLowerCase())}"><dt>${t(g.t)}${L === 'bo' ? `<span lang="en">${g.t.en}</span>` : `<span class="tib" lang="bo">${g.tib}</span>`}</dt><dd>${t(g.d)}</dd></div>`).join('')}</dl><p data-none hidden>${u.search_none}</p></div></section>`);
    for (const g of GL) search[L].push({ u: 'glossar/#' + g.t.de.toLowerCase(), t: t(g.t), x: t(g.d) });

    // ---- Aktuelles
    std('aktuelles', `<section><div class="wrap"><ul class="posts">${NEWS.map((n) => `<li><a href="{{l:aktuelles/${n.slug}}}">${win(pic(n.image, '', n.motif))}<div><time datetime="${n.date}">${fmt(n.date, L, { day: 'numeric', month: 'long', year: 'numeric' })}</time><h2>${esc(n.title[L])}</h2><p>${esc(n.body[L].trim().split('\n\n')[0].replace(/[*_[\]]|\([^)]*\)/g, ''))}</p><span class="more">${u.read_more}</span></div></a></li>`).join('')}</ul></div></section>`);
    for (const n of NEWS) page('aktuelles/' + n.slug, { title: n.title[L], desc: n.body[L].trim().split('\n\n')[0].replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').slice(0, 180), body: `<article class="post"><div class="wrap"><p><a href="{{l:aktuelles}}">${u.back_news}</a></p><h1>${esc(n.title[L])}</h1><time datetime="${n.date}">${fmt(n.date, L, longD)}</time><div class="post-in">${win(pic(n.image, '', n.motif))}<div class="prose">${md(n.body[L])}</div></div></div></article>` });

    // ---- Besuch
    const be = T.besuch;
    std('besuch', `<section><div class="wrap"><h2>${t(be.first_h)}</h2><ol class="steps">${be.first.map((s) => `<li><h3>${t(s.t)}</h3><p>${t(s.d)}</p></li>`).join('')}</ol></div></section>
<section class="tint"><div class="wrap split"><h2>${t(be.manners_h)}</h2><ul class="manners">${be.manners.map((m) => `<li>${t(m)}</li>`).join('')}</ul></div></section>
<section id="anreise"><div class="wrap split"><div><h2>${t(be.way_h)}</h2><dl class="lines">${be.ways.map((w) => `<div><dt>${t(w.t)}</dt><dd>${t(w.d)}</dd></div>`).join('')}</dl></div><div><p class="big">${C.address.street ? `${esc(C.address.street)}<br>${C.address.zip} ${esc(C.address.city)}` : t(be.addr_soon)}</p><p>${u.hours}: ${t(C.openingHours) ? esc(t(C.openingHours)) : u.soon}</p>${mapBox}</div></div></section>
<section class="tint"><div class="wrap split"><h2>${t(be.stay_h)}</h2><p class="prose">${t(be.stay_p)}</p></div></section>
<section id="fragen"><div class="wrap split"><h2>${t(be.faq_h)}</h2><div class="faq">${FAQ.map((q) => `<details><summary>${t(q.q)}</summary><p>${t(q.a)}</p></details>`).join('')}</div></div></section>`);
    for (const q of FAQ) search[L].push({ u: 'besuch/#fragen', t: t(q.q), x: t(q.a) });

    // ---- Spenden
    const s = T.spenden, hasBank = C.bank.iban && C.bank.holder;
    std('spenden', `<section><div class="wrap split">${hasBank ? `<div data-giro><h2>${t(s.calc_h)}</h2><p>${t(s.calc_p)}</p><fieldset class="chips"><legend>${t(s.amount)}</legend>${[10, 25, 50, 108, 250].map((a) => `<label><input type="radio" name="amt" value="${a}"${a === 50 ? ' checked' : ''}><span>${a} €</span></label>`).join('')}<input type="number" min="1" step="1" data-free aria-label="${t(s.amount)}" placeholder="€"></fieldset><div class="field"><label for="purp">${t(s.purpose)}</label><select id="purp">${s.purposes.map((x) => `<option value="${esc(x.de)}">${t(x)}</option>`).join('')}</select></div></div><div class="giro"><div class="qr" data-qr></div><dl class="lines"><div><dt>${t(s.holder)}</dt><dd>${esc(C.bank.holder)}</dd></div><div><dt>IBAN</dt><dd class="copyrow"><span>${esc(C.bank.iban)}</span><button class="btn line" type="button" data-copy="${esc(C.bank.iban.replace(/\s/g, ''))}">${u.copy}</button></dd></div>${C.bank.bic ? `<div><dt>BIC</dt><dd>${esc(C.bank.bic)}${C.bank.bankName ? ', ' + esc(C.bank.bankName) : ''}</dd></div>` : ''}</dl></div>` : `<h2>${t(s.bank_h)}</h2><p class="big">${t(s.none)}</p>`}</div>${C.paypalUrl ? `<div class="wrap"><p><a class="btn gold" href="${esc(C.paypalUrl)}" rel="noopener">${t(s.paypal)}</a></p></div>` : ''}<div class="wrap"><p class="note">${C.taxDeductible ? t(s.tax_yes) : t(s.tax_no)}</p></div></section>
<section class="tint"><div class="wrap split"><h2>${t(s.other_h)}</h2><dl class="lines">${s.others.map((o) => `<div><dt>${t(o.t)}</dt><dd>${t(o.d)}</dd></div>`).join('')}</dl></div></section>`);

    // ---- Mitmachen
    const mm = T.mitmachen;
    std('mitmachen', `<section><div class="wrap split"><h2>${t(mm.areas_h)}</h2><dl class="lines">${mm.areas.map((o) => `<div><dt>${t(o.t)}</dt><dd>${t(o.d)}</dd></div>`).join('')}</dl></div></section>
<section class="tint"><div class="wrap split"><h2>${t(mm.member_h)}</h2><p class="big">${t(mm.member_p)}</p></div></section>
<section><div class="wrap split"><h2>${t(mm.form_h)}</h2>${form(t(T.kontakt.topics[3]), `<fieldset class="wide checks"><legend>${t(mm.areas_h)}</legend>${mm.areas.map((a) => `<label class="check"><input type="checkbox" name="areas" value="${t(a.t)}"> <span>${t(a.t)}</span></label>`).join('')}</fieldset>` + field('msg', u.f_message, { type: 'textarea', wide: 1, name: 'message' }))}</div></section>`);

    // ---- Kontakt
    const k = T.kontakt;
    std('kontakt', `<section><div class="wrap split">${`<dl class="lines"><div><dt>${u.address}</dt><dd>${esc(NAME)}<br>${esc(SUB)}<br>${C.address.street ? esc(C.address.street) + '<br>' : ''}${C.address.zip} ${esc(C.address.city)}</dd></div><div><dt>${u.f_email}</dt><dd>${C.email ? `<a href="mailto:${esc(C.email)}">${esc(C.email)}</a>` : u.soon}</dd></div><div><dt>${u.phone}</dt><dd>${C.phone ? esc(C.phone) : u.soon}</dd></div><div><dt>${u.hours}</dt><dd>${t(C.openingHours) ? esc(t(C.openingHours)) : u.soon}</dd></div></dl>`}${form('', field('phone', u.f_phone, { type: 'tel', auto: 'tel' }) + field('people', u.f_people, { type: 'number' }) + field('topic', u.f_topic, { type: 'select', options: k.topics.map(t), wide: 1 }) + field('msg', u.f_message, { type: 'textarea', req: 1, wide: 1, name: 'message' }))}</div></section>`, { head: evJson });

    // ---- Rechtliches
    const onlyDe = { de: '', en: 'The binding version of this page is in German.', zh: '本页以德文版本为准。', bo: 'ཤོག་ངོས་འདི་འཇར་མན་སྐད་ཀྱི་མ་ཡིག་གཞིར་བཟུང་དགོས།' }[L];
    for (const s2 of ['impressum', 'datenschutz']) page(s2, { title: label(s2), desc: label(s2), body: `<article class="post"><div class="wrap"><h1>${label(s2)}</h1>${onlyDe ? `<p class="note">${onlyDe}</p>` : ''}<div class="prose" lang="de">${legal[s2](C)}</div></div></article>` });
    if (L === 'de') page('404', { title: t(T.notfound.title), desc: '', body: `<article class="post"><div class="wrap"><h1>${t(T.notfound.title)}</h1><p class="big">${t(T.notfound.lead)}</p><p><a class="btn" href="{{l:}}">${t(T.notfound.b)}</a></p><p>${LANGS.slice(1).map((l) => `<a lang="${HTMLLANG[l]}" href="${BASE}/${l}/">${T.notfound.title[l]}. ${T.notfound.b[l]}</a>`).join('<br>')}</p></div></article>` });

    // ---- Kalenderdatei, RSS, Suche
    const ie = (x) => String(x).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
    const dt = (d) => d.replace(/-/g, ''), stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
    const fold = (l) => { const o = []; let cur = '', n = 0; for (const ch of l) { const c = Buffer.byteLength(ch); if (n + c > 73) { o.push(cur); cur = ' '; n = 1; } cur += ch; n += c; } o.push(cur); return o.join('\r\n'); };
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Samten Dropen Ling//Kalender//DE', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${ie(NAME)}`, 'X-WR-TIMEZONE:Europe/Berlin', 'BEGIN:VTIMEZONE', 'TZID:Europe/Berlin', 'BEGIN:DAYLIGHT', 'DTSTART:19810329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'END:DAYLIGHT', 'BEGIN:STANDARD', 'DTSTART:19961027T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'END:STANDARD', 'END:VTIMEZONE'];
    for (const e of evL.filter((x) => !x.example)) {
      const tm = (d, h2) => `;TZID=Europe/Berlin:${dt(d)}T${(h2 || '00:00').replace(':', '')}00`;
      ics.push('BEGIN:VEVENT', `UID:${e.id}@zentrum-thale`, `DTSTAMP:${stamp}`, 'DTSTART' + tm(e.date, e.start), 'DTEND' + tm(e.endDate || e.date, e.end || e.start), ...(e.repeat ? [`RRULE:FREQ=WEEKLY;INTERVAL=${e.repeat === 'biweekly' ? 2 : 1}${e.until ? `;UNTIL=${dt(e.until)}T225959Z` : ''}`] : []), ...(e.except || []).map((x) => 'EXDATE' + tm(x, e.start)), `SUMMARY:${ie(e.title)}`, `DESCRIPTION:${ie(e.text)}`, `LOCATION:${ie([e.place, C.address.street, C.address.zip + ' ' + C.address.city].filter(Boolean).join(', '))}`, 'END:VEVENT');
    }
    for (const x of holyDays(addDays(today, -30), addDays(today, 730))) ics.push('BEGIN:VEVENT', `UID:${x.id}-${x.date}@zentrum-thale`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${dt(x.date)}`, `DTEND;VALUE=DATE:${dt(addDays(x.date, 1))}`, `SUMMARY:${ie(t(H[x.id].title))}`, `DESCRIPTION:${ie(t(H[x.id].text))}`, 'TRANSP:TRANSPARENT', 'END:VEVENT');
    ics.push('END:VCALENDAR'); write(LP + 'kalender.ics', ics.map(fold).join('\r\n') + '\r\n');
    const abs = (x) => `${SITE}/${LP}${x}`;
    write(LP + 'feed.xml', `<?xml version="1.0" encoding="utf-8"?><rss version="2.0"><channel><title>${esc(NAME)}</title><link>${abs('')}</link><description>${esc(t(h.lead))}</description><language>${HTMLLANG[L]}</language>${NEWS.map((n) => `<item><title>${esc(n.title[L])}</title><link>${abs(`aktuelles/${n.slug}/`)}</link><guid isPermaLink="false">${n.slug}</guid><pubDate>${new Date(n.date + 'T08:00:00Z').toUTCString()}</pubDate></item>`).join('')}</channel></rss>`);
    for (const e of evL) search[L].push({ u: `programm/#${e.id}`, t: e.title, x: e.text });
    for (const [id, m] of Object.entries(H)) search[L].push({ u: `feiertage/${YEARLY.some((y) => y[0] === id) ? '#' + id : ''}`, t: t(m.title), x: t(m.text) });
    write(LP + 'search.json', JSON.stringify(search[L]));
  }
  write('manifest.webmanifest', JSON.stringify({ name: `${C.name.de}, ${C.descriptor.de}`, short_name: C.name.de, start_url: './', display: 'standalone', background_color: '#FBFBF9', theme_color: '#6E1A23', icons: [192, 512].map((n) => ({ src: `icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) }));
  if (SITE) write('sitemap.xml', `<?xml version="1.0" encoding="utf-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((x) => `<url><loc>${SITE}/${x}</loc></url>`).join('')}</urlset>`);
  write('robots.txt', `User-agent: *\nAllow: /\n${SITE ? `Sitemap: ${SITE}/sitemap.xml\n` : ''}`);

  const todo = [['address.street', C.address.street], ['email', C.email], ['phone', C.phone], ['legal.entity', C.legal.entity], ['legal.representative', C.legal.representative], ['legal.responsible', C.legal.responsible], ['bank.iban', C.bank.iban]].filter((x) => !x[1]).map((x) => x[0]);
  console.log(`Fertig: ${urls.length} Seiten in dist/`);
  if (todo.length) console.log('Noch leer in content/site.json: ' + todo.join(', '));
  if (C.showExamples) console.log('Hinweis: Beispieltermine werden angezeigt (showExamples in content/site.json).');
  warn.forEach((w) => console.warn('Achtung: ' + w));
}
build();

if (process.argv.includes('--serve')) {
  const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.ics': 'text/calendar', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg', '.pdf': 'application/pdf' };
  let timer; for (const d of ['content', 'static']) fs.watch(path.join(ROOT, d), { recursive: true }, () => { clearTimeout(timer); timer = setTimeout(() => { try { build(); } catch (e) { console.error('Fehler:', e.message); } }, 150); });
  http.createServer((q, r) => { let p = path.normalize(decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; const file = path.join(OUT, p); if (!file.startsWith(OUT)) { r.writeHead(403); return r.end(); } fs.readFile(file, (e, b) => { if (e) { r.writeHead(404, { 'content-type': 'text/html; charset=utf-8' }); return r.end(fs.readFileSync(path.join(OUT, '404.html'))); } r.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }); r.end(b); }); }).listen(4173, () => console.log('http://localhost:4173'));
}
