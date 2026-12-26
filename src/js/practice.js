let ctx;
// Klangschale aus Teiltönen, kein Tonarchiv nötig
export function bowl(vol = 0.5) {
  ctx ??= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume();
  const t = ctx.currentTime + 0.03, out = ctx.createGain(); out.gain.value = vol; out.connect(ctx.destination);
  for (const [r, g, d] of [[1, 0.5, 9], [1.004, 0.32, 9], [2.71, 0.3, 6], [2.722, 0.16, 6], [5.18, 0.14, 3.2], [8.3, 0.06, 1.6]]) { const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.value = 212 * r; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.012); a.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(a).connect(out); o.start(t); o.stop(t + d + 0.1); }
}
export default function (store) {
  const $ = (s, r = document) => r.querySelector(s), box = $('[data-timer]'), T = JSON.parse(box.dataset.timer), left = $('[data-left]', box), prog = $('.prog', box), go = $('[data-go]', box), stop = $('[data-stop]', box), st = $('.status', box), dial = $('.dial', box);
  let total = 600, rest = 600, end = 0, id = 0, lastInt = 0, lock;
  const log = () => { const l = store.get('sits', { n: 0, s: 0 }); $('[data-log]', box).textContent = l.s ? T.log.replace('{n}', l.n).replace('{s}', l.s) : ''; };
  const paint = () => { const s = Math.max(0, Math.ceil(rest)); left.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; prog.style.strokeDashoffset = 1000 * (1 - rest / total); };
  const wake = async (on) => { try { if (on) lock = await navigator.wakeLock?.request('screen'); else { await lock?.release(); lock = null; } } catch {} };
  const halt = () => { clearInterval(id); id = 0; dial.classList.remove('running'); wake(false); };
  const reset = () => { halt(); rest = total; stop.hidden = true; go.textContent = T.start; paint(); };
  const tick = () => {
    rest = (end - Date.now()) / 1000; const iv = +$('#intv', box).value * 60, done = total - rest;
    if (rest <= 0) { const l = store.get('sits', { n: 0, s: 0 }); store.set('sits', { n: l.n + total / 60, s: l.s + 1 }); bowl(); setTimeout(bowl, 4500); reset(); st.textContent = T.done; log(); return; }
    if (iv && Math.floor(done / iv) > lastInt) { lastInt = Math.floor(done / iv); bowl(0.28); } paint();
  };
  go.onclick = () => { st.textContent = ''; if (id) { rest = (end - Date.now()) / 1000; halt(); go.textContent = T.resume; return; } if (rest === total) { bowl(); lastInt = 0; } end = Date.now() + rest * 1000; id = setInterval(tick, 250); dial.classList.add('running'); go.textContent = T.pause; stop.hidden = false; wake(true); };
  stop.onclick = reset; $('[data-bell]', box).onclick = () => bowl();
  box.querySelectorAll('[name=min]').forEach((r) => (r.onchange = () => { total = r.value * 60; st.textContent = ''; reset(); }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && id) wake(true); });
  paint(); log();

  const m = $('[data-mala]'), beads = [...m.querySelectorAll('[data-b]')], cnt = $('[data-count]', m), rnd = $('[data-rounds]', m); let s = store.get('mala', { c: 0, r: 0 });
  const show = () => { beads.forEach((b, i) => b.classList.toggle('done', i < s.c)); cnt.textContent = s.c; rnd.textContent = s.r; };
  const next = () => { if (s.c === 108) s.c = 0; s.c++; if (s.c === 108) { s.r++; navigator.vibrate?.([30, 60, 30]); bowl(0.2); } else navigator.vibrate?.(8); show(); store.set('mala', s); };
  $('.mala', m).onclick = next; $('[data-reset]', m).onclick = () => { s = { c: 0, r: 0 }; show(); store.set('mala', s); };
  document.querySelectorAll('[data-mantra]').forEach((a) => a.addEventListener('click', () => { $('[data-mtib]', m).textContent = a.dataset.tib; setTimeout(() => $('.mala', m).focus({ preventScroll: true }), 50); })); show();
}
