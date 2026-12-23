// Gemeinsame Bausteine
var R = REGELN, O = R.OPT, app = document.getElementById('app'), $ = id => document.getElementById(id);
document.documentElement.style.setProperty('--boppel', `url(${LOGOS.boppel})`);
const ORTE = DATEN.standorte.map(s => s.name), kurz = o => o.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue');
const el = (tag, p = {}, ...k) => { const e = document.createElement(tag); for (const [n, v] of Object.entries(p || {})) { if (v == null || v === false) continue; if (n.startsWith('on')) e.addEventListener(n.slice(2), v); else if (n === 'class') e.className = v; else e.setAttribute(n, v === true ? '' : v); } e.append(...k.flat(9).filter(x => x != null && x !== false)); return e; };
// „E-Rechnung“ und „E-Mail“ werden nie am Bindestrich getrennt
const satz = t => String(t).split(/(E-(?:Rechnung|Mail)[A-Za-zäöüß]*)/).map((x, i) => i % 2 ? el('span', { class: 'nobr' }, x) : x);
const TEILE = document.currentScript.src.replace(/[^/]*$/, '');
const lade = src => lade[src] ||= new Promise((ok, no) => document.head.append(el('script', { src: TEILE + src, onload: ok, onerror: () => { lade[src] = null; no(new Error(src)); } })));
const zeige = (...n) => { app.replaceChildren(...n.filter(Boolean)); const h = app.querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } scrollTo(0, 0); };

const DICON = 'dicon@awicontax.de';
const wortmarke = (bild, name) => { document.documentElement.style.setProperty('--wm', `url(${bild})`); $('wortmarke').setAttribute('aria-label', name); };
const DB = 'https://rtkasjqvkcriineysahy.supabase.co/rest/v1/rpc/';
async function ruf(name, daten, ms = 15000) { const r = await fetch(DB + name, { method: 'POST', headers: { apikey: 'sb_publishable_LpkBBXVC1a7-NQ7_UACgLA_D2K4pXaV', 'Content-Type': 'application/json' }, body: JSON.stringify(daten), signal: AbortSignal.timeout(ms) }); if (!r.ok) throw Object.assign(new Error(name), { status: r.status }); const t = await r.text(); return t ? JSON.parse(t) : null; }

/* Bericht am Bildschirm */
const blatt = r => el('article', { class: 'blatt' },
  el('header', {}, el('h2', {}, satz(r.titel)), el('p', {}, r.kopf)), el('div', { class: 'kurz' }, el('b', {}, 'Das Thema in Kürze'), el('p', {}, satz(r.kurz))),
  el('section', {}, el('h3', {}, 'Ihr Stand'), el('div', { class: 'stand' }, el('div', { class: 'bedarf' }, 'Handlungsbedarf', el('b', {}, r.hb, el('span', { class: 'punkte', 'aria-hidden': 'true' }, [1, 2, 3].map(n => el('i', { class: n <= { hoch: 3, mittel: 2, gering: 1 }[r.hb] ? 'an' : '' }))))), el('div', {}, r.stand.map(t => el('p', {}, satz(t)))))),
  el('section', {}, el('h3', {}, 'Ihre Angaben im Überblick'), el('table', {}, el('thead', {}, el('tr', {}, ['Thema', 'Ihre Angabe', 'Unsere Einschätzung'].map(t => el('th', {}, t)))), el('tbody', {}, r.zeilen.map(z => el('tr', {}, el('td', {}, satz(z.thema)), el('td', {}, satz(z.angabe)), el('td', {}, satz(z.text))))))),
  el('section', {}, el('h3', {}, 'Ihr Maßnahmenplan'), r.plan.length ? [el('p', { style: 'margin-bottom:12px' }, satz(r.einleitung)), el('table', { class: 'plan' }, el('thead', {}, el('tr', {}, ['Wann', 'Maßnahme', 'Wer'].map(t => el('th', {}, t)))), el('tbody', {}, r.plan.map(m => el('tr', {}, el('td', {}, m.wann), el('td', {}, satz(m.text)), el('td', {}, m.wer))))), r.ergaenzung && el('p', { style: 'margin-top:12px;font-size:15px' }, satz(r.ergaenzung))] : el('p', {}, satz(r.planLeer))),
  el('section', { class: 'schr' }, el('h3', {}, 'Nächster Schritt'), r.schritt.map(t => el('p', {}, satz(t)))), el('p', { class: 'hinweis' }, r.hinweis));
async function sichern(name, blob) {
  const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9000);
}
async function pdf(r, btn) {
  const alt = btn.textContent; btn.disabled = true; btn.textContent = 'PDF wird erstellt';
  try { await Promise.all(['jspdf.js', 'schrift.js', 'pdf.js'].map(lade)); const p = BERICHT_PDF.erzeugen(r); app.dataset.stufe = p.stufe; app.dataset.passt = p.ok; await sichern(r.datei, p.blob); btn.textContent = alt; }
  catch (e) { btn.textContent = /declin|cancel|denied/i.test(e?.code || e?.name || '') ? alt : 'Nochmal versuchen'; }
  btn.disabled = false;
}
function berichtSeite(r, k) {
  zeige(el('div', { class: 'fertig' }, el('div', { class: 'oben' }, el('div', {}, el('h1', {}, k.titel), k.text && el('p', { id: 'meldung', role: 'status' }, k.text)), el('div', { class: 'btns' }, el('button', { class: 'btn', id: 'pdf', onclick: e => pdf(r, e.currentTarget) }, 'PDF herunterladen'), el('button', { class: 'btn leise', onclick: k.zurueck[1] }, k.zurueck[0]))), blatt(r)));
  Promise.all(['jspdf.js', 'schrift.js', 'pdf.js'].map(lade)).catch(() => {});
}

