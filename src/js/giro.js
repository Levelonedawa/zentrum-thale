import qrcode from './qrcode.js';
// EPC-QR-Code (GiroCode) für SEPA-Überweisungen
export default function (bank) {
  const box = document.querySelector('[data-giro]'), qr = document.querySelector('[data-qr]'), free = box.querySelector('[data-free]'), purp = box.querySelector('#purp');
  const draw = () => {
    const a = Math.min(999999, +free.value || +box.querySelector('[name=amt]:checked')?.value || 0); if (!a) return;
    const q = qrcode(0, 'M'); const text = ['BCD', '002', '1', 'SCT', (bank.bic || '').replace(/\s/g, ''), bank.holder.slice(0, 70), bank.iban.replace(/\s/g, ''), 'EUR' + a.toFixed(2), '', '', purp.value.slice(0, 140)].join('\n');
    q.addData(unescape(encodeURIComponent(text)), 'Byte'); q.make(); qr.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  };
  free.oninput = () => { if (+free.value) box.querySelectorAll('[name=amt]').forEach((r) => (r.checked = false)); draw(); };
  box.querySelectorAll('[name=amt]').forEach((r) => (r.onchange = () => { free.value = ''; draw(); })); purp.onchange = draw; draw();
}
