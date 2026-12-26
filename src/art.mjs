// Alle Zeichnungen der Website als SVG. Keine Fremdbilder.
const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const f = (n) => Math.round(n * 10) / 10;
const P = (pts) => 'M' + pts.map((p) => f(p[0]) + ' ' + f(p[1])).join('L') + 'Z';

// ---- Acht Glückssymbole + Stupa + Lampe, 100x100, Farben über CSS (--a Fläche, --b Zweitfarbe, --l Linie)
const petal = (cx, cy, w, h, a, c = 'var(--a)') => `<path transform="rotate(${a} ${cx} ${cy})" fill="${c}" d="M${cx} ${cy}C${cx - w} ${cy - h * 0.45} ${cx - w * 0.7} ${cy - h * 0.8} ${cx} ${cy - h}C${cx + w * 0.7} ${cy - h * 0.8} ${cx + w} ${cy - h * 0.45} ${cx} ${cy}Z"/>`;
const wheel = () => {
  let s = '<circle cx="50" cy="50" r="33" fill="var(--b)"/><circle cx="50" cy="50" r="33" fill="none" stroke-width="7" stroke="var(--a)"/><circle cx="50" cy="50" r="37"  fill="none"/><circle cx="50" cy="50" r="29.500" fill="none"/>';
  for (let i = 0; i < 8; i++) s += `<g transform="rotate(${i * 45} 50 50)"><path fill="var(--a)" d="M48 42L46.500 21h7L52 42Z"/><path fill="var(--a)" d="M50 4c4 4 4 7 0 10c-4-3-4-6 0-10Z"/></g>`;
  return s + '<circle cx="50" cy="50" r="10" fill="var(--a)"/><path fill="none" d="M50 50m0-6a3 3 0 0 1 0 6a3 3 0 0 0 0 6M50 50m5.200 3a3 3 0 0 1-5.200-3a3 3 0 0 0-5.200-3"/>';
};
const knot = () => {
  // Diagonales Flechtwerk mit Über-/Unterkreuzungen
  const d = 'M50 10L62 22L38 46L26 34A8.500 8.500 0 0 0 14 46L38 70L50 58L62 70L86 46A8.500 8.500 0 0 0 74 34L62 46L38 22Z M50 90L38 78L62 54L74 66A8.500 8.500 0 0 0 86 54L62 30L50 42L38 30L14 54A8.500 8.500 0 0 0 26 66L38 54L62 78Z';
  return `<g fill="none" stroke-linejoin="round"><path d="${d}" stroke="var(--l)" stroke-width="9"/><path d="${d}" stroke="var(--a)" stroke-width="5.500"/></g>`;
};
const SYM = {
  rad: wheel,
  knoten: knot,
  lotus: () => petal(50, 74, 13, 40, -78, 'var(--b)') + petal(50, 74, 13, 40, 78, 'var(--b)') + petal(50, 74, 14, 46, -52) + petal(50, 74, 14, 46, 52) + petal(50, 74, 14, 52, -27, 'var(--b)') + petal(50, 74, 14, 52, 27, 'var(--b)') + petal(50, 74, 16, 58, 0) + '<path fill="var(--b)" d="M20 76c10-6 50-6 60 0c-8 12-52 12-60 0Z"/><path fill="none" d="M30 78c10 3 30 3 40 0"/>',
  schirm: () => '<path fill="var(--b)" d="M47.500 40h5V92h-5Z"/><path fill="var(--a)" d="M12 46C14 24 32 14 50 14S86 24 88 46Z"/><path fill="none" d="M50 14C38 22 34 34 33 46M50 14c12 8 16 20 17 32"/><path fill="var(--b)" d="M12 46h76l-3 12q-4 5-8 0q-4.500 5-9 0q-4.500 5-9 0q-4.500 5-9 0q-4.500 5-9 0q-4.500 5-9 0q-4.500 5-9 0q-4 5-8 0Z"/><path fill="var(--a)" d="M50 4c4 4 4 7 0 10c-4-3-4-6 0-10Z"/><path fill="none" d="M20 62v16M80 62v16"/><circle cx="20" cy="80" r="2.500" fill="var(--a)"/><circle cx="80" cy="80" r="2.500" fill="var(--a)"/>',
  fische: () => { const fish = '<path fill="var(--a)" d="M40 8C54 18 56 40 46 62C44 68 46 76 54 86C46 86 40 84 38 78C36 84 30 88 22 88C30 78 32 70 31 62C24 40 28 18 40 8Z"/><circle cx="40" cy="20" r="2" fill="var(--l)"/><path fill="none" d="M31 28q9 6 18 0M32 38q7 5 16 0M33 48q7 5 13 0M34 58q6 4 10 0"/>'; return `<g transform="translate(-9 3) rotate(8 50 50)">${fish}</g><g transform="translate(109 3) scale(-1 1) rotate(8 50 50)">${fish}</g>`; },
  vase: () => '<path fill="var(--b)" d="M50 6c7 6 7 12 0 18c-7-6-7-12 0-18Z"/><path fill="var(--b)" d="M34 24h32l-4 7H38Z"/><path fill="var(--a)" d="M41 31h18v8C76 43 82 54 80 64C78 76 68 82 62 84H38C32 82 22 76 20 64C18 54 24 43 41 39Z"/><path fill="var(--b)" d="M20 57q15 7 30 7t30-7l0 9q-14 7-30 7t-30-7Z"/><path fill="var(--b)" d="M36 84h28l6 10H30Z"/><path fill="none" d="M41 39h18"/>',
  muschel: () => '<path fill="var(--a)" d="M28 88C16 70 14 48 30 32C40 22 56 20 68 28C80 36 82 52 74 64C64 78 44 78 28 88Z"/><path fill="var(--b)" d="M28 88C30 70 40 56 58 50C70 47 77 53 74 64C64 78 44 78 28 88Z"/><path fill="var(--a)" d="M68 28C70 16 60 8 50 12C40 15 34 23 30 32C40 22 56 20 68 28Z"/><path fill="none" d="M50 12C54 14 58 18 58 23M27 36C40 30 60 32 72 42M20 52C34 40 54 40 70 47"/><path fill="none" d="M34 80C38 70 48 62 62 60"/>',
  banner: () => '<path fill="var(--b)" d="M47.500 60h5V94h-5Z"/><path fill="var(--a)" d="M50 4c5 5 5 9 0 13c-5-4-5-8 0-13Z"/><path fill="var(--b)" d="M28 26Q50 10 72 26Z"/><path fill="var(--a)" d="M28 26h44v16H28Z"/><path fill="var(--b)" d="M28 42h44v14H28Z"/><path fill="var(--a)" d="M28 56h44v14q-3.700 5-7.300 0q-3.700 5-7.400 0q-3.600 5-7.300 0q-3.700 5-7.300 0q-3.700 5-7.400 0q-3.600 5-7.300 0Z"/><path fill="none" d="M39 26v44M50 26v44M61 26v44"/><path fill="var(--b)" d="M28 26l-9 8 3 14 6-4ZM72 26l9 8-3 14-6-4Z"/>',
  lampe: () => '<path class="flame" fill="var(--a)" d="M50 8C60 22 63 30 58 39C55 44 45 44 42 39C37 30 40 22 50 8Z"/><path class="flame" fill="var(--l)" opacity=".25" d="M50 24c4 6 5 10 3 13c-2 2-4 2-6 0c-2-3-1-7 3-13Z"/><path fill="var(--b)" d="M22 46h56c0 14-10 22-20 24H42C32 68 22 60 22 46Z"/><path fill="var(--a)" d="M20 43h60v6H20Z"/><path fill="var(--b)" d="M46 70h8c0 8 4 12 14 16v8H32v-8c10-4 14-8 14-16Z"/><path fill="none" d="M30 56q5 5 10 0q5 5 10 0q5 5 10 0q5 5 10 0M34 88h32"/>',
  stupa: () => '<path fill="var(--b)" d="M14 88h72v7H14ZM20 80h60v8H20ZM26 72h48v8H26Z"/><path fill="var(--a)" d="M31 66h38v6H31ZM36 66C26 54 30 42 40 40h20c10 2 14 14 4 26Z"/><path fill="var(--b)" d="M50 48c5 3 6 8 6 18H44c0-10 1-15 6-18Z"/><path fill="var(--a)" d="M42 33h16v7H42Z"/><path fill="var(--b)" d="M44 33L48 14h4l4 19Z"/><path fill="none" d="M45.500 28h9M46.500 23h7M47.500 18h5"/><path fill="var(--a)" d="M41 14q9-6 18 0Z"/><circle cx="50" cy="5" r="3" fill="var(--a)"/>',
};
export const symbol = (id, cls = '') => `<svg class="sym sym-${id} ${cls}" viewBox="0 0 100 100" aria-hidden="true"><g stroke="var(--l)" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round">${(SYM[id] || SYM.rad)()}</g></svg>`;

// ---- Wolke im Stil tibetischer Rollbilder: Bögen mit eingerollten Spiralen
export function cloud(x, y, s, flip = 1, tint = 'var(--cloud)') {
  const lobes = [[-94, 10, 17], [-66, -2, 26], [-24, -16, 37], [26, -8, 31], [64, 3, 24], [94, 12, 14]];
  const d = lobes.map(([cx, cy, r]) => `M${cx - r} ${cy}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`).join('') + 'M-134 28C-116 26-110 12-94 8H94C110 14 120 26 156 28C100 37-70 38-134 28Z';
  // Spiralen: ein Bogen dicht am Rand, der nach innen läuft
  const curls = lobes.slice(1, 5).map(([cx, cy, r]) => { const R = r * 0.78; return `M${f(cx - R)} ${f(cy + r * 0.25)}A${f(R)} ${f(R)} 0 0 1 ${f(cx + R)} ${f(cy)}A${f(R * 0.62)} ${f(R * 0.62)} 0 0 1 ${f(cx - R * 0.24)} ${f(cy + R * 0.02)}A${f(R * 0.34)} ${f(R * 0.34)} 0 0 1 ${f(cx + R * 0.42)} ${f(cy - R * 0.02)}`; }).join('');
  return `<g transform="translate(${x} ${y}) scale(${f(s * flip)} ${s})"><path d="${d}" fill="${tint}"/><path d="${curls}" fill="none" stroke="var(--cloudline)" stroke-width="2.200" stroke-linecap="round"/></g>`;
}

// ---- Tibetisches Fenster: schwarzer Trapezrahmen, gefälteltes Tuch, Bild oder Zeichnung darin
const HUES = { lotus: ['#1F5F8B', '#F3B9B0', '#D9574A'], rad: ['#7A1F2B', '#F2B632', '#B8432F'], lampe: ['#14284B', '#F6C445', '#C98A1E'], schirm: ['#2C7A66', '#F2B632', '#D9574A'], stupa: ['#4B8FB8', '#FDFDFB', '#E3B23C'], muschel: ['#1F6E74', '#FDFDFB', '#D6E3E1'], vase: ['#B8432F', '#F2B632', '#2C7A66'], knoten: ['#23407A', '#F2B632', '#F2B632'], banner: ['#2C7A66', '#F2B632', '#B8432F'], fische: ['#1F5F8B', '#F2B632', '#F2B632'] };
export function motifPanel(id) {
  const [bg, a, b] = HUES[id] || HUES.rad;
  return `<svg class="motif" viewBox="0 0 300 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="--a:${a};--b:${b};--l:#1a1220;--cloud:rgba(255,255,255,.9);--cloudline:${bg}"><rect width="300" height="360" fill="${bg}"/><circle cx="150" cy="165" r="118" fill="#fff" opacity=".1"/><circle cx="150" cy="165" r="98" fill="#fff" opacity=".1"/><path d="M0 300Q75 262 150 290T300 278V360H0Z" fill="#0d1a2c" opacity=".28"/>${cloud(66, 306, 0.62)}${cloud(246, 326, 0.7, -1)}${cloud(262, 62, 0.4, -1)}<g transform="translate(45 58) scale(2.100)" stroke="var(--l)" stroke-width="1.500" stroke-linejoin="round" stroke-linecap="round">${(SYM[id] || SYM.rad)()}</g></svg>`;
}

// ---- Die große Landschaft der Startseite
function fir(x, y, h, c) {
  const w = h * 0.36; let d = '';
  for (let i = 0; i < 4; i++) { const t = y - h + (i * h) / 4.6, b = t + h * 0.4, ww = w * (0.38 + i * 0.21); d += `M${f(x)} ${f(t)}L${f(x + ww)} ${f(b)}Q${f(x)} ${f(b - h * 0.07)} ${f(x - ww)} ${f(b)}Z`; }
  return `<path d="${d}" fill="${c}"/>`;
}
function cliff(r, x0, x1, topAt, base, n, pal) {
  let s = ''; const w = (x1 - x0) / n; const cols = [];
  for (let i = 0; i < n; i++) cols.push([x0 + i * w, topAt((i + 0.5) / n) + (r() - 0.5) * 46]);
  // hintere Säulen zuerst (hohe), damit niedrigere davor stehen
  cols.map((c, i) => [...c, i]).sort((a, b) => a[1] - b[1]).forEach(([x, t]) => {
    const ww = w * (1.25 + r() * 0.5), k = ww * (0.52 + r() * 0.16), dip = 10 + r() * 20, lean = (r() - 0.5) * 8;
    s += `<path fill="${pal[1]}" d="${P([[x, t + dip], [x + k * 0.45, t - 6], [x + k, t + dip * 0.7], [x + k + lean, base], [x - 8, base]])}"/>`;
    s += `<path fill="${pal[2]}" d="${P([[x + k, t + dip * 0.7], [x + k * 0.45, t - 6], [x + ww, t + dip * 0.9 + 6], [x + ww + 8, base], [x + k + lean, base]])}"/>`;
    s += `<path fill="${pal[0]}" d="${P([[x, t + dip], [x + k * 0.45, t - 6], [x + k, t + dip * 0.7], [x + k * 0.5, t + dip * 1.7]])}"/>`;
    let y = t + 50 + r() * 40;
    while (y < base - 20) { const a = r() * 0.4; s += `<path d="M${f(x + k * a)} ${f(y)}l${f(k * (0.3 + r() * 0.3))} ${f(6 + r() * 8)}" stroke="${pal[2]}" stroke-width="2.500" fill="none" stroke-linecap="round"/>`; if (r() > 0.5) s += `<path d="M${f(x + k * 0.5)} ${f(y + 10)}l${f((r() - 0.5) * 6)} ${f(26 + r() * 30)}" stroke="${pal[2]}" stroke-width="2" fill="none" opacity=".7"/>`; y += 48 + r() * 60; }
    if (r() > 0.35) s += fir(x + k * 0.5, t + dip * 0.9, 34 + r() * 34, 'var(--fir)');
  });
  return s;
}
function ridge(r, y, amp, step, x0 = -20, x1 = 1640) { const p = []; for (let x = x0; x <= x1; x += step) p.push([x, y - Math.abs(Math.sin(x / 170 + y)) * amp - r() * amp * 0.5]); return p; }

function chorten(x, y, s) {
  const st = (w, h, yy, c) => `<path d="M${-w / 2} ${yy}h${w}v${h}h${-w}Z" fill="${c}"/>`;
  let rings = '';
  for (let i = 0; i < 13; i++) { const yy = -186 - i * 6.4, w = 30 - i * 1.65; rings += `<rect x="${f(-w / 2)}" y="${f(yy)}" width="${f(w)}" height="4.800" rx="2" fill="${i % 2 ? '#C9402F' : '#F0B429'}"/>`; }
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="6" rx="150" ry="12" fill="#0d2018" opacity=".28"/>
  ${st(230, 16, -10, '#D9DDE0')}${st(206, 34, -44, '#FBFBF8')}${st(216, 8, -50, '#C9402F')}${st(224, 6, -56, '#F0B429')}
  <g fill="#1F5F8B">${[-84, -50, -16, 18, 52].map((a) => `<rect x="${a}" y="-36" width="30" height="18" rx="2"/>`).join('')}</g><g fill="#F0B429">${[-69, -35, -1, 33, 67].map((a) => `<circle cx="${a}" cy="-27" r="5"/>`).join('')}</g>
  ${st(180, 12, -68, '#FBFBF8')}${st(160, 12, -80, '#EEF0EF')}${st(140, 12, -92, '#FBFBF8')}${st(120, 11, -103, '#EEF0EF')}
  <path d="M-50-103C-66-130-62-158-44-166H44C62-158 66-130 50-103Z" fill="#FFFFFE"/><path d="M14-166H44C62-158 66-130 50-103H28C44-130 38-154 14-166Z" fill="#CFD6DA"/>
  <path d="M0-152C14-144 17-130 17-103H-17C-17-130-14-144 0-152Z" fill="#F0B429"/><path d="M0-143C9-137 11-126 11-103H-11C-11-126-9-137 0-143Z" fill="#6E1A23"/>
  <path d="M-52-150q8 9 17 0q9 9 18 0q8 7 17 0q9 7 17 0q9 9 18 0q9 9 17 0" fill="none" stroke="#F0B429" stroke-width="3"/>
  ${st(44, 14, -180, '#FBFBF8')}${st(52, 4, -184, '#F0B429')}${rings}
  <path d="M-24-270Q0-288 24-270L20-262H-20Z" fill="#F0B429"/><path d="M-10-290A11 11 0 0 0 10-290A14 14 0 0 1-10-290Z" fill="#FBFBF8" stroke="#F0B429"/><circle cx="0" cy="-296" r="7" fill="#F0B429"/></g>`;
}
function gompa(x, y, s) {
  const win = (wx, wy, w = 20, h = 30) => `<path d="M${wx - w / 2 - 5} ${wy - 5}h${w + 10}l3 ${h + 9}h${-w - 16}Z" fill="#17131A"/><rect x="${wx - w / 2}" y="${wy}" width="${w}" height="${h}" fill="var(--pane)"/><path d="M${wx} ${wy}v${h}M${wx - w / 2} ${wy + h * 0.45}h${w}" stroke="#17131A" stroke-width="2"/><path d="M${wx - w / 2 - 7} ${wy - 9}h${w + 14}v6h${-w - 14}Z" fill="#C9402F"/><path d="M${wx - w / 2 - 7} ${wy - 4}h${w + 14}v3h${-w - 14}Z" fill="#F0B429"/>`;
  const block = (x0, w, h) => `<path d="M${x0 + 6} ${-h}h${w - 12}l6 ${h}h${-w}Z" fill="#FBFBF8"/><path d="M${x0 + w * 0.8} ${-h}h${w * 0.2 - 6}l6 ${h}h${-w * 0.2 - 4}Z" fill="#CFD6DA"/><path d="M${x0 + 4} ${-h - 2}h${w - 8}v18h${-w + 8}Z" fill="#6E1A23"/><path d="M${x0} ${-h - 6}h${w}v5h${-w}Z" fill="#17131A"/><path d="M${x0 + 3} ${-h + 16}h${w - 6}v3h${-w + 6}Z" fill="#F7F7F4"/>${Array.from({ length: Math.floor((w - 20) / 22) }, (_, i) => `<circle cx="${x0 + 20 + i * 22}" cy="${-h + 7}" r="4.500" fill="#F0B429"/>`).join('')}`;
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="4" rx="190" ry="10" fill="#0d2018" opacity=".25"/>${block(-70, 150, 176)}${win(-40, -140)}${win(5, -140)}${win(50, -140)}${block(-170, 340, 96)}${win(-140, -62)}${win(-98, -62)}${win(98, -62)}${win(140, -62)}
  <path d="M-34-62h68l6 62h-80Z" fill="#17131A"/><path d="M-26-54h52v54h-52Z" fill="#8E2430"/><path d="M0-54V0" stroke="#17131A" stroke-width="3"/><circle cx="-8" cy="-26" r="3" fill="#F0B429"/><circle cx="8" cy="-26" r="3" fill="#F0B429"/><path d="M-42-70h84v9q-7 6-14 0q-7 6-14 0q-7 6-14 0q-7 6-14 0q-7 6-14 0q-7 6-14 0Z" fill="#F0B429"/><path d="M-42-72h84v4h-84Z" fill="#1F5F8B"/>
  <g transform="translate(5 -198)"><circle r="13" fill="none" stroke="#F0B429" stroke-width="4"/><path d="M0-13V13M-13 0H13M-9-9L9 9M9-9L-9 9" stroke="#F0B429" stroke-width="2.500"/><path d="M-20 14h40v5h-40Z" fill="#F0B429"/></g><path d="M-66-184v-22h10v22ZM66-184v-22h10v22Z" fill="#F0B429"/><path d="M-66-196h10M66-196h10" stroke="#6E1A23" stroke-width="3"/></g>`;
}

export function scene() {
  const r = rnd(108);
  let snow = '';
  const peaks = [[240, 452, 260], [560, 360, 240], [820, 210, 340], [1090, 300, 260], [1350, 240, 330]];
  for (const [x, t, w] of peaks) {
    const b = 640; snow += `<path fill="var(--pk1)" d="${P([[x - w, b], [x - w * 0.45, t + 170], [x - w * 0.2, t + 90], [x, t], [x + w * 0.24, t + 110], [x + w * 0.5, t + 190], [x + w, b]])}"/>`;
    snow += `<path fill="var(--pk2)" d="${P([[x, t], [x + w * 0.24, t + 110], [x + w * 0.5, t + 190], [x + w, b], [x + w * 0.2, b], [x + w * 0.06, t + 200], [x + w * 0.1, t + 120]])}"/>`;
    snow += `<path fill="var(--snow)" d="${P([[x, t], [x - w * 0.2, t + 90], [x - w * 0.3, t + 122], [x - w * 0.18, t + 112], [x - w * 0.12, t + 146], [x - w * 0.04, t + 108], [x + w * 0.04, t + 150], [x + w * 0.1, t + 118]])}"/><path fill="var(--snow2)" d="${P([[x, t], [x + w * 0.24, t + 110], [x + w * 0.3, t + 140], [x + w * 0.19, t + 128], [x + w * 0.1, t + 118]])}"/>`;
  }
  const hill = (y, amp, c1, c2, id, trees, col) => {
    const p = ridge(r, y, amp, 80); let d = `M-20 900L${f(p[0][0])} ${f(p[0][1])}`;
    for (let i = 1; i < p.length; i++) { const mx = (p[i - 1][0] + p[i][0]) / 2, my = (p[i - 1][1] + p[i][1]) / 2; d += `Q${f(p[i - 1][0])} ${f(p[i - 1][1])} ${f(mx)} ${f(my)}`; }
    d += 'L1640 900Z';
    let t = ''; for (let i = 0; i < trees; i++) { const k = 1 + Math.floor(r() * (p.length - 2)), q = r(); const x = p[k][0] + (q - 0.5) * 80; t += fir(x, p[k][1] + 24 + r() * 34, 40 + r() * 30, col); }
    return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset=".5" stop-color="${c2}"/></linearGradient>${t}<path d="${d}" fill="url(#${id})"/>`;
  };
  let stars = ''; for (let i = 0; i < 110; i++) stars += `<circle cx="${f(r() * 1600)}" cy="${f(r() * 480)}" r="${f(0.8 + r() * 1.6)}" opacity="${f(0.4 + r() * 0.6)}"/>`;
  let flowers = ''; for (let i = 0; i < 90; i++) { const x = r() * 1600, y = 852 + r() * 44; if (x > 545 && x < 800) continue; flowers += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(2 + r() * 3)}" fill="${['#F7F7F4', '#F0B429', '#E7776B', '#F7F7F4'][Math.floor(r() * 4)]}"/>`; }
  let waves = ''; for (let i = 0; i < 20; i++) { const k = i / 20, y = 722 + k * 172, c = 640 - 60 * Math.sin(k * 5.2) - k * 40, w = 8 + k * 100; const x = c + (r() - 0.5) * w; waves += `<path d="M${f(x - 8 - k * 18)} ${f(y)}q${f(8 + k * 12)} ${f(-5 - k * 5)} ${f(16 + k * 24)} 0" />`; }
  const river = (() => { const L = [], R = []; for (let i = 0; i <= 26; i++) { const k = i / 26, y = 704 + k * 208, c = 640 - 60 * Math.sin(k * 5.2) - k * 40, w = 2 + k * k * 90 + k * 26; L.push([c - w, y]); R.unshift([c + w, y]); } return P([...L, ...R]); })();
  const rock = ['var(--r1)', 'var(--r2)', 'var(--r3)'];
  return `<svg id="scene" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--s1)"/><stop offset=".45" stop-color="var(--s2)"/><stop offset=".72" stop-color="var(--s3)"/></linearGradient></defs>
<rect width="1600" height="900" fill="url(#sky)"/>
<g fill="#fff" class="stars">${stars}</g>
<g transform="translate(1010 190)" class="orb"><circle r="118" fill="none" stroke="#C9402F" stroke-width="5" opacity=".55"/><circle r="111" fill="none" stroke="#F0B429" stroke-width="5" opacity=".6"/><circle r="104" fill="none" stroke="#2C7A66" stroke-width="5" opacity=".55"/><circle r="97" fill="none" stroke="#F7F7F4" stroke-width="5" opacity=".6"/><circle r="58" fill="var(--orb)"/></g>
<g class="drift">${cloud(720, 120, 0.75)}${cloud(1330, 110, 1.05, -1)}</g>
${snow}
${cloud(610, 545, 0.8, -1)}${cloud(960, 480, 1.2)}${cloud(1240, 520, 0.9, -1)}
${hill(590, 70, 'var(--h1)', 'var(--h2)', 'g1', 26, 'var(--firfar)')}
${cloud(700, 590, 0.62)}
${hill(660, 46, 'var(--h3)', 'var(--h4)', 'g2', 34, 'var(--fir)')}
<path d="M0 742Q300 690 640 706T1240 700T1600 730V900H0Z" fill="var(--g1)"/>
<path d="${river}" fill="var(--w1)"/><g fill="none" stroke="var(--w2)" stroke-width="2.600" stroke-linecap="round">${waves}</g>
<g>${cliff(r, 1240, 1640, (k) => 470 - 330 * Math.pow(k, 0.75), 830, 9, rock)}</g>
<g>${cliff(r, -40, 330, (k) => 470 + 190 * Math.pow(k, 1.4), 840, 9, rock)}</g>
${gompa(850, 742, 0.62)}
${fir(1185, 742, 110, 'var(--fir)')}${fir(1215, 760, 140, 'var(--firfar)')}${fir(715, 735, 74, 'var(--fir)')}
${chorten(1060, 806, 0.98)}
<path d="M0 838Q220 800 470 846Q560 862 600 900H0Z" fill="var(--g2)"/><path d="M1600 822Q1330 800 1080 832Q820 856 760 900H1600Z" fill="var(--g2)"/>
${flowers}${fir(392, 868, 150, 'var(--fir)')}${fir(440, 884, 110, 'var(--firfar)')}${fir(340, 886, 120, 'var(--firfar)')}${fir(1380, 872, 130, 'var(--fir)')}
<rect class="nightwash" width="1600" height="900"/>
<g class="glow">${''}</g></svg>`;
}

// Fries über den Mauern: Penbe-Band mit goldenen Scheiben
export const frieze = () => '<div class="frieze" aria-hidden="true"></div>';
export const friezeTile = `<svg xmlns="http://www.w3.org/2000/svg" width="88" height="64" viewBox="0 0 88 64"><rect width="88" height="64" fill="#6E1A23"/><g stroke="#571119" stroke-width="1.500">${Array.from({ length: 22 }, (_, i) => `<path d="M${i * 4 + 1} ${9 + (i % 3)}V${54 - (i % 2) * 2}"/>`).join('')}</g><rect width="88" height="7" fill="#17131A"/><rect y="7" width="88" height="3" fill="#F0B429"/><rect y="56" width="88" height="8" fill="#17131A"/><g fill="#F7F7F4">${[11, 33, 55, 77].map((x) => `<circle cx="${x}" cy="60" r="2.600"/>`).join('')}</g><g transform="translate(44 33)"><circle r="15" fill="#F0B429"/><circle r="15" fill="none" stroke="#9A6A10" stroke-width="1.500"/><path d="M0-10V10M-10 0H10M-7-7L7 7M7-7L-7 7" stroke="#9A6A10" stroke-width="1.800"/><circle r="4" fill="#F0B429" stroke="#9A6A10" stroke-width="1.500"/></g></svg>`;
export const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" style="--a:#F0B429;--b:#8E2430;--l:#3b0a10"><rect width="100" height="100" rx="18" fill="#6E1A23"/><g stroke="#3b0a10" stroke-width="1.500" transform="translate(7 7) scale(.86)">${wheel()}</g></svg>`;
