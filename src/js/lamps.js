export default function (store) {
  const sec = document.querySelector('[data-lamps]'), T = JSON.parse(sec.dataset.lamps), shelf = sec.querySelector('.shelf'), count = sec.querySelector('.lampcount'), tpl = sec.querySelector('template'), form = sec.querySelector('form');
  const WEEK = 7 * 864e5; let L = store.get('lamps', []).filter((l) => Date.now() - l.t < WEEK);
  const draw = () => {
    shelf.replaceChildren(...L.map((l) => { const li = document.createElement('li'), a = document.createElement('strong'), b = document.createElement('span'), x = document.createElement('button'); li.append(tpl.content.cloneNode(true)); a.textContent = l.n; b.textContent = l.w; x.type = 'button'; x.textContent = T.remove; x.onclick = () => { L = L.filter((y) => y !== l); save(); }; li.append(a, b, x); return li; }));
    count.textContent = L.length ? `${L.length} ${T.count}` : T.empty;
  };
  const save = () => { store.set('lamps', L); draw(); };
  form.onsubmit = (e) => { e.preventDefault(); const [n, w] = [form[0].value.trim(), form[1].value.trim()]; if (!n) return form[0].focus(); L.unshift({ n, w, t: Date.now() }); L = L.slice(0, 108); save(); form.reset(); };
  draw();
}
