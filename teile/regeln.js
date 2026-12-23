// Auswahllogik aus Agent-Anweisung v5 und Bausteinbibliothek v5. Alle Texte kommen aus daten.js.
var REGELN = (function (D) {
  const WORD = 'Mit Word oder Excel', PROG = 'Mit einem Rechnungs- oder Buchhaltungsprogramm', KASSE = 'Über ein Faktura-Modul in meinem Kassen- oder Warenwirtschaftssystem',
    HAND = 'Handschriftlich oder mit Vordruck', KEINE = 'Ich stelle keine eigenen Rechnungen';
  const POST = 'Per Post auf Papier', PDF = 'Als PDF per E-Mail', BEIDES = 'Beides, je nach Kunde', PORTAL = 'Über ein Portal des Kunden';
  const JA2 = 'Ja, erstellen und empfangen', NUREMPF = 'Nur empfangen', NURERST = 'Nur erstellen', NEIN2 = 'Nein, beides noch nicht', UNSICHER = 'Ich bin mir nicht sicher';
  const PRIVAT = 'An Privatpersonen', FIRMEN = 'An Firmen, Selbstständige oder Vereine', BEHOERDE = 'An Behörden, Ämter oder öffentliche Einrichtungen';
  const UNTER = '< 800.000€', UEBER = '> 800.000€', UNKLAR = 'Das kann ich gerade nicht einschätzen';
  const BEREIT = 'Ich weiß, was zu tun ist, und bin vorbereitet', GEHOERT = 'Ich habe davon gehört, weiß aber nicht, was für mich gilt', NEU = 'Das Thema ist für mich neu';
  const KONTAKT = 'Ja, bitte melden Sie sich', SPAETER = 'Ja, aber erst im nächsten Quartal', NEINDANKE = 'Nein, danke';
  const OPT = { q3: [WORD, PROG, KASSE, HAND, KEINE], q5: [POST, PDF, BEIDES, PORTAL], q6: [JA2, NUREMPF, NURERST, NEIN2, UNSICHER], q7: ['Ja', 'Nein', UNSICHER],
    q8: ['Bis 10', '10 bis 50', '50 bis 200', 'Mehr als 200'], q9: [FIRMEN, PRIVAT, BEHOERDE], q10: [UNTER, UEBER, UNKLAR], q11: [BEREIT, GEHOERT, NEU], q12: [KONTAKT, SPAETER, NEINDANKE] };

  const FRUEHER = { 'Über mein Kassen- oder Warenwirtschaftssystem': KASSE }; // Antworttexte älterer Fassungen
  const nur = (a, erlaubt) => a.length > 0 && a.every(x => erlaubt.includes(x));
  const frei = (a, q) => a.some(x => x && !OPT[q].includes(x));

  function pflichtstatus(a) {
    if (nur(a.q3, [KEINE])) return 'P1';
    if (nur(a.q9, [PRIVAT])) return 'P2';
    if (!a.q9.length) return 'P6';
    return a.q10 === UEBER ? 'P3' : a.q10 === UNTER ? 'P4' : 'P5';
  }
  function einschaetzung(q, antwort) {
    const liste = D.bausteine.filter(b => b.q === q);
    const b = !antwort ? liste.find(b => b.antwort === 'leer') : liste.find(b => b.antwort === antwort) || liste.find(b => b.antwort.startsWith('Sonstiges'));
    return b ? b.text : 'Klären wir im Gespräch.';
  }
  // Bedingung je Maßnahme, Spalte „Bedingung“
  const WENN = {
    'M03-1': (a) => a.q3.includes(WORD) || a.q3.includes(HAND),
    'M03-2': (a) => a.q3.includes(PROG) || a.q3.includes(KASSE),
    'M03-3': (a) => frei(a.q3, 'q3'),
    'M03-4': (a, p) => (p === 'P3' || p === 'P5') && nur(a.q3, [WORD, HAND]),
    'M03-5': (a, p) => p === 'P1' || p === 'P2',
    'M05-1': (a) => [POST, PDF, BEIDES].includes(a.q5),
    'M05-2': (a) => a.q5 === PORTAL,
    'M05-3': (a) => frei([a.q5], 'q5'),
    'M06-1': (a) => a.q6 === JA2,
    'M06-2': (a) => a.q6 === NUREMPF || a.q6 === NEIN2,
    'M06-3': (a) => a.q6 === NURERST || a.q6 === NEIN2,
    'M06-4': (a) => a.q6 === UNSICHER,
    'M06-5': (a) => !a.q6,
    'M07-1': (a) => a.q7 === 'Ja',
    'M07-2': (a) => a.q7 === 'Nein',
    'M07-3': (a) => a.q7 === UNSICHER || !a.q7,
    'M08-1': (a) => ['50 bis 200', 'Mehr als 200'].includes(a.q8) && (a.q3.includes(PROG) || a.q3.includes(KASSE)),
    'M09-1': (a) => a.q9.includes(BEHOERDE),
    'M09-2': (a, p) => a.q9.includes(FIRMEN) && ['P3', 'P4', 'P5'].includes(p),
    'M09-3': (a) => !a.q9.length,
    'M10-1': (a) => a.q10 === UNKLAR,
    'M11-1': (a) => a.q11 === NEU,
  };
  // Spalte „Entfällt, wenn“
  const ohnePflicht = (a, p) => p === 'P1' || p === 'P2';
  const ENTFAELLT = {
    'M03-2': (a, p, ids) => a.q6 === JA2 || ids.has('M03-1'),
    'M05-3': ohnePflicht, 'M06-1': ohnePflicht, 'M08-1': ohnePflicht, 'M11-1': ohnePflicht,
    'M06-2': (a, p, ids) => ids.has('M03-1') || ids.has('M03-2'),
  };
  function massnahmen(a, p) {
    const prioA = { P3: 1, P5: 1, P4: 2, P6: 2 }[p];
    const ids = new Set(D.massnahmen.filter(m => WENN[m.id](a, p)).map(m => m.id));
    for (const m of D.massnahmen) if (ids.has(m.id) && ENTFAELLT[m.id] && ENTFAELLT[m.id](a, p, ids)) ids.delete(m.id);
    const gesehen = new Set();
    return D.massnahmen.filter(m => ids.has(m.id))
      .map(m => ({ id: m.id, q: m.q, text: m.text, wer: m.wer, prio: m.prio === 'A' ? prioA : +m.prio }))
      .filter(m => m.prio >= 1 && m.prio <= 3 && !gesehen.has(m.text) && gesehen.add(m.text))
      .sort((x, y) => x.prio - y.prio || x.q - y.q);
  }
  function handlungsbedarf(a, p, m) {
    const p1 = m.filter(x => x.prio === 1).length;
    if (a.q6 === NURERST || a.q6 === NEIN2 || ((p === 'P3' || p === 'P5') && a.q6 !== JA2) || p1 >= 2) return 'hoch';
    if (a.q7 === 'Ja' && (a.q6 === JA2 || ((p === 'P1' || p === 'P2') && a.q6 === NUREMPF)) && p1 === 0) return 'gering';
    return 'mittel';
  }
  const datum = d => d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  function folgequartal(d) { return new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3 + 3, 1); }
  function normal(x) {
    const a = {}; for (const k of ['q1', 'q2', 'q4', 'q5', 'q6', 'q7', 'q8', 'q10', 'q11', 'q12', 'q13']) a[k] = String(x[k] || '').trim();
    for (const k of ['q3', 'q9']) a[k] = (Array.isArray(x[k]) ? x[k] : []).map(v => String(v).trim()).map(v => FRUEHER[v] || v).filter(Boolean);
    return a;
  }
  function bericht(roh, am) {
    const a = normal(roh), F = D.fix, tag = datum(am), p = pflichtstatus(a), alle = massnahmen(a, p), hb = handlungsbedarf(a, p, alle);
    const mitZeit = alle.map(m => ({ ...m, wann: D.zeitplan[p][m.prio - 1] })), plan = mitZeit.slice(0, 5), weitere = mitZeit.slice(5);
    const einzeln = (q, werte) => [...new Set(werte.length ? werte.map(w => einschaetzung(q, w)) : [einschaetzung(q, '')])].join(' ');
    const programm = a.q3.includes(PROG) || a.q3.includes(KASSE);
    const zeilen = [
      ['Rechnungserstellung', a.q3.join('; ') + (programm && a.q4 ? ` (${a.q4})` : ''), einzeln(3, a.q3) + (programm && !a.q4 ? ' ' + D.bausteine.find(b => b.id === 'E04-2').text : '')],
      ['Versand', a.q5, einschaetzung(5, a.q5)], ['E-Rechnungsfähigkeit', a.q6, einschaetzung(6, a.q6)], ['Archivierung', a.q7, einschaetzung(7, a.q7)],
      ['Rechnungsvolumen', a.q8, einschaetzung(8, a.q8)], ['Kundenkreis', a.q9.join('; '), einzeln(9, a.q9)], ['Umsatz 2026', a.q10, einschaetzung(10, a.q10)],
    ].map(([thema, angabe, text]) => ({ thema, angabe: angabe || 'keine Angabe', text }));
    const stand = [D.pflicht[p] + (a.q9.includes(BEHOERDE) && ['P3', 'P4', 'P5'].includes(p) ? ' ' + D.pflicht.P7 : ''),
      hb === 'hoch' ? F.F04 : hb === 'gering' ? F.F06 : ['P3', 'P4', 'P5'].includes(p) ? F.F05 : F.F05B];
    if (a.q11 === BEREIT && hb === 'hoch') stand.push(D.k05);
    const ns = a.q10 === UNKLAR && p !== 'P1' && p !== 'P2' ? 'NS03' : a.q12 === NEINDANKE ? 'NS02B' : 'NS01';
    const schritt = [a.q12 === KONTAKT ? F.F12 : a.q12 === SPAETER ? F.F13 : F.F14, D.schritte[ns]];
    if ((p === 'P3' || p === 'P5') && a.q12 !== KONTAKT) schritt.push(F.F15);
    const s = D.standorte.find(s => s.name === a.q1), k = s ? [s.kontakt, s.telefon, s.email].filter(Boolean) : [];
    if (k.length) schritt.push('Ihr Kontakt: ' + k.join(' · '));
    return { a, p, hb, ns, titel: F.F01, kopf: `${a.q2 ? 'Mandantennummer ' + a.q2 : a.q13} · Standort ${a.q1} · ${tag}`, kurz: F.F03, stand, zeilen,
      einleitung: { [BEREIT]: F.F07, [GEHOERT]: F.F08, [NEU]: F.F09 }[a.q11] || F.F10, plan, weitere, ergaenzung: weitere.length ? F.F18 + ' ' + weitere.map(m => `${m.text} (${m.wann}, ${m.wer})`).join('; ') : '', planLeer: F.F11, schritt, hinweis: F.F17.replace('{Berichtsdatum}', tag),
      gemeinsam: mitZeit.filter(m => m.wer === 'gemeinsam mit uns').length, zeitplanAlt: am > new Date(2027, 2, 31, 23, 59),
      datei: `${a.q1}__Bericht_E-Rechnung_${a.q2 || a.q13.split('@')[0]}_${am.getFullYear()}-${String(am.getMonth() + 1).padStart(2, '0')}-${String(am.getDate()).padStart(2, '0')}.pdf`.replace(/[^\wäöüÄÖÜß.\-]+/g, '_') };
  }
  return { OPT, PROG, KASSE, KEINE, UEBER, UNKLAR, KONTAKT, SPAETER, NEINDANKE, bericht, folgequartal, datum };
})(typeof DATEN !== 'undefined' ? DATEN : require('./daten.js'));
if (typeof module !== 'undefined') module.exports = REGELN;
