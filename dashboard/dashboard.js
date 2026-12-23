// Dashboard der awicontaxDiCon. Die Antworten gibt die Datenbank nur mit gültigem Zugangsschlüssel heraus.
{
const FRAGEBOGEN = 'https://svhlx.github.io/e-rechnungs-check/';
let schluessel = '', antworten = [], geladen = false, freigaben = new Map();
const frei_ = o => !!freigaben.get(kurz(o))?.am; // Der Standort hat das Dokument unterschrieben
async function setzeFreigabe(o, an) { try { await ruf('dashboard_freigabe', { p_schluessel: schluessel, p_ort: kurz(o), p_an: an }); } catch { /* unten neu geladen */ } await laden(); }

/* Interne Ansicht der DiCon */
let ortFilter = 'Alle', offenerBericht = null;
const RANG = { hoch: 0, mittel: 1, gering: 2 }, NSK = { NS01: 'Erstgespräch anbieten', NS02B: 'Angebot auf Wunsch', NS03: 'Umsatz klären' };
function faelle() { const m = new Map(); for (const x of [...antworten].sort((a, b) => a.am < b.am ? -1 : 1)) m.set((x.antwort?.q13 || x.id).toLowerCase(), x); return [...m.values()].filter(x => x.antwort).map(x => ({ ...x, r: R.bericht(x.antwort, new Date(x.am)) })); }
async function setzeStatus(f, an) { try { await ruf('dashboard_status', { p_schluessel: schluessel, p_id: f.id, p_status: an ? 'erledigt' : 'offen' }); } catch { /* unten neu geladen */ } await laden(); }
function zeile(f) {
  const { r } = f, a = r.a, l = (n, ...k) => el('td', { 'data-l': n }, k), am = new Date(f.am);
  return el('tr', { class: f.status === 'erledigt' ? 'erledigt' : '' }, l('Mandant', a.q2 || 'Ohne Nummer', el('small', {}, a.q13)), l('Eingang', R.datum(am)), l('Handlungsbedarf', el('span', { class: 'pille ' + r.hb }, r.hb)), l('Umsatz 2026', a.q10 === R.UNKLAR ? 'unklar' : a.q10),
    l('Kontakt', a.q12 === R.NEINDANKE ? 'Nicht kontaktieren' : [a.q12 === R.KONTAKT ? 'Ja' : 'Später', a.q12 === R.SPAETER && el('small', {}, 'ab ' + R.datum(R.folgequartal(am))), !frei_(a.q1) && el('small', { class: 'warn' }, 'Freigabe fehlt')]), l('Archivierung', a.q7 === 'Ich bin mir nicht sicher' ? 'nicht sicher' : a.q7 || 'keine Angabe'), l('Maßnahmen gemeinsam', String(r.gemeinsam)), l('Nächster Schritt', NSK[r.ns]),
    l('Status', el('label', { class: 'status' }, (() => { const c = el('input', { type: 'checkbox', id: 's-' + f.id, onchange: e => setzeStatus(f, e.currentTarget.checked) }); c.checked = f.status === 'erledigt'; return c; })(), 'Erledigt')), l('Bericht', el('button', { onclick: () => { offenerBericht = f.id; berichtSeite(r, { titel: 'Bericht ' + (a.q2 || a.q13), zurueck: ['Zur Übersicht', () => { offenerBericht = null; kanzlei(); }] }); } }, 'Ansehen')));
}
function kanzlei(still) {
  if (still && offenerBericht) return; offenerBericht = null;
  if (!geladen) return zeige(el('div', { class: 'kanzlei' }, el('h1', {}, 'Auswertung wird geladen')));
  const alle = faelle(), n = o => alle.filter(f => f.r.a.q1 === o).length, orte = [...new Set(alle.map(f => f.r.a.q1))].sort((a, b) => a.localeCompare(b, 'de')); if (ortFilter !== 'Alle' && !orte.includes(ortFilter)) ortFilter = 'Alle';
  const sicht = ortFilter === 'Alle' ? alle : alle.filter(f => f.r.a.q1 === ortFilter), z = (t, w) => el('div', {}, el('b', {}, String(w)), el('span', {}, t)), y = scrollY, fokus = document.activeElement?.id;
  const knoten = el('div', { class: 'kanzlei' }, el('div', { class: 'oben' }, el('h1', {}, satz('Abfrage E-Rechnung, Auswertung')), el('div', { class: 'btns' }, el('button', { class: 'btn leise', onclick: qrDialog }, 'Link für Mandanten'), el('button', { class: 'btn leise', onclick: () => csv(sicht) }, 'Als CSV herunterladen'))),
    el('div', { class: 'zahlen' }, z('Antworten', sicht.length), z('Bedarf hoch', sicht.filter(f => f.r.hb === 'hoch').length), z('Bedarf mittel', sicht.filter(f => f.r.hb === 'mittel').length), z('Bedarf gering', sicht.filter(f => f.r.hb === 'gering').length), z('Mit Kontaktwunsch', sicht.filter(f => f.r.a.q12 !== R.NEINDANKE).length), z('Über 800.000 €', sicht.filter(f => f.r.a.q10 === R.UEBER).length)),
    alle.length ? el('div', { class: 'filter', role: 'group', 'aria-label': 'Standort' }, ['Alle', ...orte].map(o => el('button', { id: 'o-' + kurz(o), 'aria-pressed': String(o === ortFilter), onclick: () => { ortFilter = o; kanzlei(true); } }, o, el('span', {}, String(o === 'Alle' ? alle.length : n(o)))))) : el('div', { class: 'leer' }, 'Noch keine Antworten. Sobald ein Mandant den Fragebogen abschickt, erscheint er hier.'),
    orte.filter(o => ortFilter === 'Alle' || o === ortFilter).map(o => el('section', { class: 'ort' }, el('h2', {}, o + ' ', el('span', {}, n(o) === 1 ? '1 Antwort' : n(o) + ' Antworten'), el('label', { class: 'status freigabe' }, (() => { const c = el('input', { type: 'checkbox', id: 'f-' + kurz(o), onchange: e => setzeFreigabe(o, e.currentTarget.checked) }); c.checked = frei_(o); return c; })(), frei_(o) ? 'Freigabe unterschrieben' : 'Freigabe fehlt')), el('table', { class: 'liste' }, el('thead', {}, el('tr', {}, ['Mandant', 'Eingang', 'Bedarf', 'Umsatz 2026', 'Kontakt', 'Archivierung', 'Gemeinsam', 'Nächster Schritt', 'Status', 'Bericht'].map(t => el('th', {}, t)))), el('tbody', {}, alle.filter(f => f.r.a.q1 === o).sort((a, b) => RANG[a.r.hb] - RANG[b.r.hb] || (a.am < b.am ? 1 : -1)).map(zeile))))));
  if (still) { app.replaceChildren(knoten); scrollTo(0, y); if (fokus) $(fokus)?.focus({ preventScroll: true }); } else zeige(knoten);
}
async function csv(liste) {
  const s = v => { let t = String(v ?? ''); if (/^[=+\-@]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
  const kopf = ['Standort', 'Mandantennummer', 'E-Mail', 'Eingang', 'Handlungsbedarf', 'Rechnungserstellung', 'Programm', 'Versand', 'E-Rechnung', 'Archivierung', 'Rechnungen pro Monat', 'Kundenkreis', 'Umsatz 2026', 'Selbsteinschätzung', 'Kontaktwunsch', 'Freigabe Standort', 'Maßnahmen gemeinsam', 'Status'];
  const z = liste.map(({ r, am, status }) => { const a = r.a; return [a.q1, a.q2, a.q13, R.datum(new Date(am)), r.hb, a.q3.join('; '), a.q4, a.q5, a.q6, a.q7, a.q8, a.q9.join('; '), a.q10, a.q11, a.q12, frei_(a.q1) ? 'ja' : 'fehlt', r.gemeinsam, status]; });
  try { await sichern('Auswertung_E-Rechnung.csv', new Blob(['\ufeff' + [kopf, ...z].map(x => x.map(s).join(';')).join('\r\n')], { type: 'text/csv' })); } catch { /* abgelehnt */ }
}
async function qrDialog() {
  await lade('qrcode.js').catch(() => {}); const bild = el('div'), code = el('code'), sel = el('select', { id: 'qr-ort' }, ORTE.map(o => el('option', {}, o)));
  const mal = () => { if (!frei_(sel.value)) { const k = el('button', { class: 'btn leise', onclick: async () => { await setzeFreigabe(sel.value, true); freigaben.set(kurz(sel.value), { am: 1 }); mal(); } }, 'Freigabe liegt unterschrieben vor'); bild.replaceChildren(el('p', { style: 'margin-bottom:14px' }, `Für ${sel.value} fehlt noch die unterschriebene Freigabe. Erst danach gibt es den Link zum Verschicken.`), k); code.hidden = true; return; } code.hidden = false; const url = FRAGEBOGEN + '#' + kurz(sel.value), q = qrcode(0, 'M'); q.addData(url); q.make(); const c = q.getModuleCount(); let d = ''; for (let y = 0; y < c; y++) for (let x = 0; x < c; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; const ns = 'http://www.w3.org/2000/svg', v = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path'); v.setAttribute('viewBox', `-2 -2 ${c + 4} ${c + 4}`); v.setAttribute('role', 'img'); v.setAttribute('aria-label', 'QR-Code für ' + sel.value); p.setAttribute('d', d); p.setAttribute('fill', '#0F293E'); v.append(p); code.textContent = url; const kop = el('button', { class: 'btn', onclick: async () => { try { await navigator.clipboard.writeText(url); kop.textContent = 'Kopiert'; } catch { getSelection().selectAllChildren(code); kop.textContent = 'Markiert, bitte mit Strg+C kopieren'; } setTimeout(() => { kop.textContent = 'Link kopieren'; }, 2500); } }, 'Link kopieren');
    bild.replaceChildren(kop, el('details', {}, el('summary', {}, 'QR-Code für gedruckte Briefe'), v)); };
  sel.addEventListener('change', mal); if (ortFilter !== 'Alle') sel.value = ortFilter;
  const dlg = el('dialog', { onclose: () => dlg.remove() }, el('h2', {}, 'Link für Mandanten'), el('div', { class: 'qr' }, el('div', { class: 'feld' }, el('label', { for: 'qr-ort' }, 'Standort'), sel), code, bild, el('p', {}, satz('Schick diesen Link an den Standort. Er leitet ihn per E-Mail an seine Mandanten weiter. Der Standort ist im Fragebogen dann schon ausgewählt. Noch nicht verschicken: Der Link führt zur Demo.'))), el('div', { class: 'unten' }, el('span'), el('button', { class: 'btn', onclick: () => dlg.close() }, 'Schließen')));
  document.body.append(dlg); mal(); dlg.showModal();
}

const hinweis = (t, p) => zeige(el('div', { class: 'kanzlei' }, el('div', { class: 'eintritt' }, el('h1', {}, t), el('p', {}, p))));
let stand = '';
async function laden() {
  let x; try { x = await ruf('dashboard_lesen', { p_schluessel: schluessel }); }
  catch (e) { if ([401, 403].includes(e.status)) { geladen = false; try { localStorage.removeItem('zugang'); } catch { /* egal */ } return hinweis('Nur für die awicontaxDiCon', 'Dieses Dashboard öffnet sich nur mit dem persönlichen Link. Bitte öffne den Link aus deiner E-Mail.'); } if (!geladen) hinweis('Keine Verbindung', 'Die Antworten konnten nicht geladen werden. Bitte lade die Seite neu.'); return; }
  const neu = JSON.stringify(x); if (geladen && neu === stand) return; stand = neu;
  antworten = x.antworten; freigaben = new Map(x.freigaben.map(f => [f.ort, f])); const erst = !geladen; geladen = true;
  if (erst) kanzlei(); else if (!document.querySelector('dialog[open]')) kanzlei(true);
}
wortmarke(LOGOS.dicon, 'awicontaxDiCon'); kanzlei();
const anmelden = () => { schluessel = decodeURIComponent(location.hash.slice(1)); if (schluessel) { try { localStorage.setItem('zugang', schluessel); } catch { /* egal */ } history.replaceState(null, '', location.pathname); } else { try { schluessel = localStorage.getItem('zugang') || ''; } catch { /* egal */ } } laden(); };
anmelden(); addEventListener('hashchange', () => { if (location.hash.length > 1) anmelden(); }); setInterval(() => { if (geladen && !document.hidden) laden(); }, 8000); addEventListener('focus', () => geladen && laden());
}
