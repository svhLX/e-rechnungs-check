// Fragebogen für Mandanten. Schickt die Antworten an die Datenbank. Von hier aus lassen sie sich nicht lesen.
{
const ERLAUBT = 'Mit „Ja“ erlauben Sie der awicontaxDiCon GmbH & Co. KG, Sie zum Thema E-Rechnung per E-Mail zu kontaktieren. Das können Sie jederzeit unter ' + DICON + ' widerrufen.';
/* Fragebogen */
const leer = () => ({ q1: '', q2: '', q3: [], q4: '', q5: '', q6: '', q7: '', q8: '', q9: [], q10: '', q11: '', q12: '', q13: '' });
let A = leer(), schritt = -1, frei = { q3: '', q5: '' }, letzter = null;
const wahl = (q, multi, sonst) => {
  const setze = [];
  const liste = O[q].map((o, i) => { const inp = el('input', { type: multi ? 'checkbox' : 'radio', name: q, id: `${q}-${i}` }); inp.checked = multi ? A[q].includes(o) : A[q] === o; inp.addEventListener('change', () => {
      if (!multi) { A[q] = o; } else if (inp.checked) { A[q] = q === 'q3' && o === R.KEINE ? [o] : [...A[q].filter(x => x !== R.KEINE || q !== 'q3'), o]; } else A[q] = A[q].filter(x => x !== o);
      setze.forEach(f => f()); melde(''); if (q === 'q3') programm(); }); setze.push(() => { inp.checked = multi ? A[q].includes(o) : A[q] === o; }); return el('label', { class: 'wahl' }, inp, el('span', {}, satz(o))); });
  if (sonst) { const inp = el('input', { type: multi ? 'checkbox' : 'radio', name: q, id: q + '-frei' }), t = el('input', { type: 'text', id: q + '-text', maxlength: '90', placeholder: 'Bitte kurz beschreiben', 'aria-label': 'Sonstiges, Beschreibung' }), box = el('div', { class: 'feld' }, t); t.value = frei[q];
    const hat = () => multi ? A[q].some(x => !O[q].includes(x)) : !!A[q] && !O[q].includes(A[q]); let an = hat(); inp.checked = an; box.hidden = !an;
    const nimm = () => { frei[q] = t.value; const v = t.value.trim() || 'Sonstiges'; if (multi) A[q] = [...A[q].filter(x => O[q].includes(x) && x !== R.KEINE), ...(an ? [v] : [])]; else if (an) A[q] = v; };
    inp.addEventListener('change', () => { an = inp.checked; nimm(); setze.forEach(f => f()); if (an) t.focus(); melde(''); if (q === 'q3') programm(); }); t.addEventListener('input', nimm);
    setze.push(() => { an = hat(); inp.checked = an; box.hidden = !an; }); liste.push(el('label', { class: 'wahl' }, inp, el('span', {}, 'Sonstiges')), box); }
  return el('fieldset', {}, el('legend', { class: 'sr' }, DATEN.fragen[q.slice(1)] || ''), liste);
};
const feld = (q, name, hilfe, p = {}) => { const i = el('input', { id: q, type: 'text', maxlength: '80', ...p }); i.value = A[q]; i.addEventListener('input', () => { A[q] = i.value; melde(''); }); return el('div', { class: 'feld' }, el('label', { for: q }, satz(name)), hilfe && el('small', {}, hilfe), i); };
const melde = t => { const f = $('fehler'); if (f) f.textContent = t; };
const programm = () => { const p = $('programm'); if (p) p.hidden = !(A.q3.includes(R.PROG) || A.q3.includes(R.KASSE)); };
const F = DATEN.fragen;
const FRAGEN = [
  { t: 'Welcher Standort betreut Sie?', inhalt: () => [el('fieldset', { class: 'orte' }, el('legend', { class: 'sr' }, 'Standort'), ORTE.map((o, i) => { const inp = el('input', { type: 'radio', name: 'q1', id: 'q1-' + i, onchange: () => { A.q1 = o; melde(''); } }); inp.checked = A.q1 === o; return el('label', { class: 'wahl' }, inp, o); })), feld('q2', 'Ihre Mandantennummer', null, { inputmode: 'numeric', maxlength: '20' })], ok: () => !A.q1 ? 'Bitte wählen Sie Ihren Standort aus.' : !!A.q2.trim() || 'Bitte tragen Sie Ihre Mandantennummer ein.' },
  { t: F[3], h: 'Mehrere Antworten möglich.', inhalt: () => [wahl('q3', true, true), el('div', { id: 'programm' }, feld('q4', F[4], 'Freiwillig'))], nach: programm, ok: () => A.q3.length > 0 || 'Bitte wählen Sie mindestens eine Antwort aus.' },
  { t: F[5], inhalt: () => wahl('q5', false, true) }, { t: F[6], inhalt: () => wahl('q6') }, { t: F[7], inhalt: () => wahl('q7') }, { t: F[8], inhalt: () => wahl('q8') },
  { t: F[9], h: 'Mehrere Antworten möglich.', inhalt: () => wahl('q9', true) },
  { t: F[10], inhalt: () => wahl('q10'), ok: () => !!A.q10 || 'Bitte wählen Sie eine Antwort aus. Wenn Sie unsicher sind, nehmen Sie die letzte.' },
  { t: 'Wie sicher fühlen Sie sich beim Thema E-Rechnung?', inhalt: () => wahl('q11') },
  { t: 'Möchten Sie, dass wir uns bei Ihnen melden?', inhalt: () => [wahl('q12'), el('p', { class: 'hilfe' }, satz(ERLAUBT)), feld('q13', 'Ihre E-Mail-Adresse', 'Ihre Angaben gehen an die awicontaxDiCon, die Digitalisierungsberatung der awicontaxGroup.', { type: 'email', autocomplete: 'email', maxlength: '120' })], ok: () => !A.q12 ? 'Bitte wählen Sie eine Antwort aus.' : /^\S+@\S+\.\S+$/.test(A.q13.trim()) || 'Bitte geben Sie eine gültige E-Mail-Adresse ein.' },
];
function start() {
  schritt = -1; const ort = ORTE.find(o => '#' + kurz(o) === location.hash); if (ort) A.q1 = ort;
  zeige(el('section', { class: 'start' }, el('i'), el('h1', {}, 'Ihr Stand zur ', el('b', { class: 'nobr' }, 'E-Rechnung')), el('div', { class: 'linie' }),
    el('p', {}, satz('Beantworten Sie einige kurze Fragen. Danach bekommen Sie sofort Ihren persönlichen Bericht mit Maßnahmenplan zum Herunterladen.')), ort && el('p', {}, 'Ihr Standort: ', el('b', {}, ort)), el('button', { class: 'btn', onclick: () => frage(0) }, 'Jetzt starten')));
}
function frage(i) {
  schritt = i; const f = FRAGEN[i], letzte = i === FRAGEN.length - 1;
  const weiter = el('button', { class: 'btn', type: 'submit' }, letzte ? 'Bericht erstellen' : 'Weiter');
  zeige(el('form', { class: 'frage', novalidate: true, onsubmit: async e => { e.preventDefault(); const o = f.ok ? f.ok() : true; if (typeof o === 'string') return melde(o); if (!letzte) return frage(i + 1); weiter.disabled = true; weiter.textContent = 'Bericht wird erstellt'; await fertig(); } },
    el('div', { class: 'fort', 'aria-hidden': 'true' }, FRAGEN.map((_, n) => el('span', { class: n < i ? 'da' : n === i ? 'jetzt' : '' }))),
    el('div', {}, el('p', { class: 'schritt' }, `Frage ${i + 1} von ${FRAGEN.length}`), el('h1', {}, satz(f.t)), f.h && el('p', { class: 'hilfe' }, f.h)), f.inhalt(), el('p', { class: 'fehler', id: 'fehler', role: 'alert' }),
    el('div', { class: 'unten' }, el('button', { class: 'btn leise', type: 'button', onclick: () => i ? frage(i - 1) : start() }, 'Zurück'), weiter)));
  f.nach?.();
}
const ERGEBNIS = { laeuft: 'Laden Sie ihn als PDF herunter. Ihre Angaben werden gerade an die awicontaxDiCon übermittelt.', da: 'Laden Sie ihn als PDF herunter. Die awicontaxDiCon hat Ihre Angaben ebenfalls erhalten.', fehlt: `Laden Sie ihn als PDF herunter. Ihre Angaben konnten nicht übermittelt werden. Versuchen Sie es nochmal oder schicken Sie den Bericht an ${DICON}.` };
async function fertig() {
  const jetzt = new Date(), antwort = { ...A, q2: A.q2.trim(), q13: A.q13.trim(), q3: [...A.q3], q9: [...A.q9] };
  if (!(antwort.q3.includes(R.PROG) || antwort.q3.includes(R.KASSE))) antwort.q4 = '';
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  letzter = { am: jetzt, antwort, stand: 'laeuft', brief: { id, antwort, am: jetzt.toISOString(), ...(antwort.q12 !== R.NEINDANKE ? { einwilligung: { text: ERLAUBT, am: jetzt.toISOString() } } : {}) } };
  A = leer(); frei = { q3: '', q5: '' }; schritt = -1; ergebnis();
}
function ergebnis() {
  const l = letzter;
  berichtSeite(R.bericht(l.antwort, l.am), { titel: 'Ihr Bericht ist fertig', text: ERGEBNIS[l.stand], zurueck: ['Neu starten', () => { letzter = null; start(); }] });
  app.querySelector('.oben').after(el('div', { id: 'zustellung' }));
  if (l.stand !== 'da') zustellen(l);
}
async function zustellen(l) {
  const setze = st => { if (l.stand === 'da') return; l.stand = st; if (letzter !== l || !$('zustellung')) return; $('meldung').textContent = ERGEBNIS[st]; $('zustellung').replaceChildren(...(st === 'fehlt' ? [el('button', { class: 'btn leise', style: 'margin-bottom:24px', onclick: () => { l.stand = 'laeuft'; ergebnis(); } }, 'Nochmal übermitteln')] : [])); };
  try { await ruf('antwort_abgeben', { p: { antwort: l.antwort, einwilligung: l.brief.einwilligung?.text ?? null } }); setze('da'); } catch { setze('fehlt'); }
}
wortmarke(LOGOS.group, 'awicontaxGroup');
const route = () => letzter ? ergebnis() : schritt >= 0 ? frage(schritt) : start();
addEventListener('hashchange', () => { if (!letzter && schritt < 0) start(); });
route();
}
