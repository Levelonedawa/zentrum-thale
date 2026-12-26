// Himmel nach Tageszeit in Thale und Gebetsfahnen im Wind
const hero = document.querySelector('[data-hero]'), svg = document.querySelector('#scene'), cv = document.querySelector('#flags'), c = cv.getContext('2d');
const now = new Date(), h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', hour12: false }).format(now)) % 24, m = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', month: 'numeric' }).format(now));
// Sonnenauf- und -untergang grob nach Monat (Ortszeit)
const rise = [8, 7, 6, 6, 5, 5, 5, 6, 6, 7, 7, 8][m - 1], set = [16, 17, 18, 20, 20, 21, 21, 20, 19, 18, 16, 16][m - 1];
hero.dataset.sky = h < rise - 1 || h > set + 1 ? 'night' : h <= rise ? 'dawn' : h >= set ? 'dusk' : 'day';

const COL = ['#1F5FA8', '#F7F7F4', '#C9372C', '#2C8A5B', '#F2B632'], INK = ['rgba(255,255,255,.55)', 'rgba(40,60,110,.5)', 'rgba(255,230,190,.5)', 'rgba(255,255,255,.5)', 'rgba(110,40,20,.5)'];
// Leinen in Koordinaten der Zeichnung: vom Felsen zur Stupaspitze
const LINES = [[[1062, 516], [1560, 178], 78, 17, 1], [[1062, 516], [1300, 440], 34, 9, 0.8], [[1062, 516], [322, 668], 96, 21, 0.9]];
let W, H, dpr, map, wind = 0, gust = 0;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function size() {
  dpr = Math.min(devicePixelRatio || 1, 2); const r = hero.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr;
  if (innerWidth <= 620) { const w = (H * 0.76 * 16) / 9; svg.style.setProperty('--shift', (W / 2 - w * 0.645) + 'px'); }
  const t = svg.getScreenCTM(); map = (x, y) => [t.a * x + t.e - r.left, t.d * y + t.f - r.top]; map.k = t.a;
}
function flag(x, y, ang, s, i, t, amp) {
  const w = 30 * s, ht = 36 * s, N = 7; c.save(); c.translate(x, y); c.rotate(ang);
  const off = (u, v) => Math.sin(t * 2.6 + i * 1.7 + v * 3.2 + u * 2) * v * v * 9 * s * amp + wind * v * v * 26 * s;
  const lift = (u, v) => Math.cos(t * 2.1 + i + u * 4) * v * 2.5 * s * amp - Math.abs(wind) * v * v * 7 * s;
  c.beginPath(); for (let k = 0; k <= N; k++) { const v = k / N; c.lineTo(off(0, v), v * ht + lift(0, v)); } for (let k = N; k >= 0; k--) { const v = k / N; c.lineTo(w + off(1, v), v * ht + lift(1, v)); } c.closePath();
  c.fillStyle = COL[i % 5]; c.fill();
  // Falte
  c.beginPath(); for (let k = 0; k <= N; k++) { const v = k / N; c.lineTo(w * 0.62 + off(0.6, v), v * ht + lift(0.6, v)); } for (let k = N; k >= 0; k--) { const v = k / N; c.lineTo(w + off(1, v), v * ht + lift(1, v)); } c.closePath(); c.fillStyle = 'rgba(10,20,50,.13)'; c.fill();
  // Druck: Windpferd als Feld, Mantrazeilen darum
  c.strokeStyle = INK[i % 5]; c.lineWidth = 1.1 * s; c.beginPath(); for (const v of [0.18, 0.28, 0.72, 0.82]) { c.moveTo(w * 0.14 + off(0.14, v), v * ht + lift(0.14, v)); c.lineTo(w * 0.86 + off(0.86, v), v * ht + lift(0.86, v)); } c.stroke();
  c.strokeRect(w * 0.32 + off(0.5, 0.5), ht * 0.38 + lift(0.5, 0.5), w * 0.36, ht * 0.24); c.restore();
}
function draw(ms) {
  const t = ms / 1000; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); gust *= 0.985; wind += (0.28 + Math.sin(t * 0.37) * 0.22 + gust - wind) * 0.05;
  for (const [a, b, sag, n, sc] of LINES) {
    const A = map(...a), B = map(...b), k = map.k, sg = sag * k * (1 + Math.sin(t * 0.8 + n) * 0.03);
    const pt = (u) => [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u + sg * 4 * u * (1 - u)];
    c.beginPath(); for (let i = 0; i <= 40; i++) c.lineTo(...pt(i / 40)); c.strokeStyle = 'rgba(30,24,40,.75)'; c.lineWidth = Math.max(1, 1.6 * k); c.stroke();
    for (let i = 0; i < n; i++) { const u = (i + 0.35) / n, p = pt(u), p2 = pt(u + 0.01), d = B[0] < A[0] ? -1 : 1; const ang = Math.atan2((p2[1] - p[1]) * d, (p2[0] - p[0]) * d); const s = k * sc; flag(p[0] - (d < 0 ? 30 * s : 0), p[1] + (d < 0 ? -Math.sin(ang) * 30 * s : 0), ang, s, i, t, 1); }
  }
}
size(); addEventListener('resize', () => { size(); if (still) draw(0); });
let lx = null; hero.addEventListener('pointermove', (e) => { if (lx != null) gust = Math.max(-1.6, Math.min(1.6, gust + (e.clientX - lx) * 0.012)); lx = e.clientX; });
if (still) { wind = 0.3; draw(0); } else {
  let vis = true, id = 0; const loop = (ms) => { draw(ms); id = vis ? requestAnimationFrame(loop) : 0; };
  new IntersectionObserver(([x]) => { vis = x.isIntersecting; if (vis && !id) id = requestAnimationFrame(loop); }).observe(hero);
}
