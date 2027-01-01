export default function (store, lang) {
  const w = document.querySelector('[data-wheel]'), out = document.querySelector('#turns'), bands = [...w.querySelectorAll('.band')], drum = w.querySelector('.drum');
  let x = 0, v = 0, drag = null, turns = store.get('mani', 0), acc = 0, id = 0, per = [];
  // Abstand zwischen zwei Mantras messen, damit das Band nahtlos läuft
  const measure = () => (per = bands.map((b, i) => b.scrollWidth / [12, 8, 12][i]));
  const show = () => { out.textContent = turns.toLocaleString(lang === 'bo' ? 'en' : lang); w.setAttribute('aria-valuenow', turns); };
  const paint = () => bands.forEach((b, i) => { const p = per[i] || 1; b.style.transform = `translateX(${-(((x * [1, 1, 1][i]) % p) + p) % p}px)`; });
  const move = (d) => { x += d; acc += d; const round = drum.clientWidth * 2.2; while (acc >= round) { acc -= round; turns++; show(); store.set('mani', turns); } if (acc < 0) acc = 0; paint(); };
  const loop = () => { if (drag == null) { move(v); v *= 0.988; } id = Math.abs(v) > 0.05 || drag != null ? requestAnimationFrame(loop) : 0; };
  const go = () => { if (!id) id = requestAnimationFrame(loop); };
  w.onpointerdown = (e) => { drag = e.clientX; v = 0; w.setPointerCapture(e.pointerId); go(); };
  w.onpointermove = (e) => { if (drag == null) return; const d = drag - e.clientX; drag = e.clientX; move(d); v = v * 0.6 + d * 0.4; };
  w.onpointerup = w.onpointercancel = () => { drag = null; if (Math.abs(v) < 1) v = 14; v = Math.max(-26, Math.min(26, v)); go(); };
  w.onkeydown = (e) => { if ([' ', 'Enter', 'ArrowLeft', 'ArrowRight'].includes(e.key)) { e.preventDefault(); v = e.key === 'ArrowRight' ? Math.max(0, v - 8) : Math.min(26, v + 12); go(); } };
  document.fonts.ready.then(() => { measure(); paint(); }); addEventListener('resize', measure); measure(); show(); paint();
}
