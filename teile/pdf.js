// Bericht als A4-PDF, Maße aus Technik_Layout_Export v2.
var BERICHT_PDF = (function () {
  const NAVY = [15, 41, 62], LEMON = [221, 220, 0], GRAU = [122, 122, 122], LINIE = [217, 220, 222], BOX = [242, 244, 245], PT = 0.352778;
  function erzeugen(r) {
    const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
    for (const g of [300, 400, 600]) { doc.addFileToVFS(`M${g}.ttf`, SCHRIFT[g]); doc.addFont(`M${g}.ttf`, 'M' + g, 'normal'); }
    doc.setProperties({ title: r.titel, author: 'awicontaxGroup' });
    const X = 18, W = 174, sauber = t => String(t).replace(/[^\u0020-\u00ff€„“”‚‘’·–—…]/g, c => c.normalize('NFD').replace(/[^\u0020-\u00ff]/g, '') || '?');
    const font = (g, pt) => { doc.setFont('M' + g, 'normal'); doc.setFontSize(pt); };
    // Umbruch nur an Leerzeichen, damit „E-Rechnung“ nie getrennt wird
    const umbruch = (t, b) => { const out = []; let z = '';
      for (let wort of sauber(t).split(/\s+/)) {
        while (doc.getTextWidth(wort) > b) { const naht = 'Warenwirtschafts'; if (wort.startsWith(naht) && wort.length > naht.length) { if (z) { out.push(z); z = ''; } out.push(naht + '-'); wort = wort.slice(naht.length); continue; } let n = wort.length; while (n > 1 && doc.getTextWidth(wort.slice(0, n)) > b) n--; if (z) { out.push(z); z = ''; } out.push(wort.slice(0, n)); wort = wort.slice(n); }
        const v = z ? z + ' ' + wort : wort; if (doc.getTextWidth(v) > b) { out.push(z); z = wort; } else z = v;
      } if (z) out.push(z); return out; };
    const absatz = (t, x, y, b, g, pt, lh, farbe, trocken) => { font(g, pt); const zeilen = umbruch(t, b), h = pt * PT * lh; if (!trocken) { doc.setTextColor(...farbe); zeilen.forEach((z, i) => doc.text(z, x, y + i * h + h / 2 + pt * PT * 0.35)); } return zeilen.length * h; };

    function seite(plan, stufe, gap, trocken, teil = 0) {
      const FT = stufe >= 2 ? 8.2 : 9, LH = stufe >= 1 ? 1.25 : 1.35, TT = stufe >= 2 ? 7.8 : stufe >= 1 ? 8 : 8.3, TL = stufe >= 1 ? 1.25 : 1.3;
      let y = 11; const T = (...p) => absatz(...p, trocken);
      const h2 = t => { y += T(t, X, y, W, 300, 13, 1.2, NAVY) + 0.9; if (!trocken) { doc.setDrawColor(...LEMON); doc.setLineWidth(0.4); doc.line(X, y, X + W, y); } y += 1.6; };
      const tabelle = (kopf, zeilen, br, pad) => {
        const xs = br.map((_, i) => X + br.slice(0, i).reduce((s, v) => s + v, 0) * W), innen = 2.2;
        const kh = TT * PT * TL + 2 * pad; if (!trocken) { doc.setFillColor(...NAVY); doc.rect(X, y, W, kh, 'F'); }
        kopf.forEach((k, i) => T(k, xs[i] + innen, y + pad, 99, 600, TT, TL, [255, 255, 255])); y += kh;
        for (const z of zeilen) { const hs = z.map((t, i) => T(t, xs[i] + innen, y + pad, br[i] * W - 2 * innen, i === 0 ? 600 : 400, TT, TL, NAVY)); y += Math.max(...hs) + 2 * pad; if (!trocken) { doc.setDrawColor(...LINIE); doc.setLineWidth(0.2); doc.line(X, y, X + W, y); } }
      };
      if (!trocken) { doc.addImage(LOGOS.boppel, 'PNG', X, y, 9, 9); const p = doc.getImageProperties(LOGOS.group), lw = 46; doc.addImage(LOGOS.group, 'PNG', X + W - lw, y + 4.5 - lw * p.height / p.width / 2, lw, lw * p.height / p.width); }
      y += 12; y += T(r.titel, X, y, W, 300, 23, 1.15, NAVY) + 1; y += T(r.kopf, X, y, W, 400, 9, 1.4, GRAU);
      if (teil !== 2) {
      y += gap; { const h = T('Das Thema in Kürze', X + 5, y + 3, W - 9, 600, FT, LH, NAVY) + 0.8, hh = absatz(r.kurz, X + 5, 0, W - 9, 400, FT, LH, NAVY, true), ges = h + hh + 6;
        if (!trocken) { doc.setFillColor(...BOX); doc.rect(X, y, W, ges, 'F'); doc.setFillColor(...LEMON); doc.rect(X, y, 1.2, ges, 'F'); T('Das Thema in Kürze', X + 5, y + 3, W - 9, 600, FT, LH, NAVY); T(r.kurz, X + 5, y + 3 + h, W - 9, 400, FT, LH, NAVY); } y += ges; }
      y += gap; h2('Ihr Stand'); { const lb = 41, tx = X + lb + 4, tb = W - lb - 8; let ih = 0; r.stand.forEach((t, i) => { ih += absatz(t, tx, 0, tb, 400, FT, LH, NAVY, true) + (i ? 1 : 0); }); const ges = Math.max(ih + 5, 16);
        if (!trocken) { doc.setFillColor(...NAVY); doc.rect(X, y, lb, ges, 'F'); doc.setDrawColor(...LINIE); doc.setLineWidth(0.25); doc.rect(X, y, W, ges); T('Handlungsbedarf', X + 4, y + ges / 2 - 6, lb, 400, 8, 1.3, [255, 255, 255]); T(r.hb, X + 4, y + ges / 2 - 1.6, lb, 600, 13, 1.2, [255, 255, 255]);
          font(600, 13); const px = X + 4 + doc.getTextWidth(r.hb) + 4, n = { hoch: 3, mittel: 2, gering: 1 }[r.hb]; for (let i = 0; i < 3; i++) { doc.setFillColor(...(i < n ? LEMON : [75, 95, 111])); doc.circle(px + i * 4.4, y + ges / 2 + 1.3, 1.6, 'F'); }
          let ty = y + (ges - ih) / 2; r.stand.forEach((t, i) => { if (i) ty += 1; ty += T(t, tx, ty, tb, 400, FT, LH, NAVY); }); } y += ges; }
      y += gap; h2('Ihre Angaben im Überblick'); tabelle(['Thema', 'Ihre Angabe', 'Unsere Einschätzung'], r.zeilen.map(z => [z.thema, z.angabe, z.text]), [0.2, 0.22, 0.58], stufe >= 2 ? 0.9 : stufe >= 1 ? 1.1 : 1.3);
      }
      if (teil === 1) return y;
      y += gap; h2('Ihr Maßnahmenplan');
      if (plan.length) { y += T(r.einleitung, X, y, W, 400, FT, LH, NAVY) + 1.2; tabelle(['Wann', 'Maßnahme', 'Wer'], plan.map(m => [m.wann, m.text, m.wer]), [0.2, 0.55, 0.25], stufe >= 2 ? 0.9 : 1.1); if (r.ergaenzung) y += 1.2 + T(r.ergaenzung, X, y + 1.2, W, 400, TT, TL, NAVY); } else y += T(r.planLeer, X, y, W, 400, FT, LH, NAVY);
      y += gap; h2('Nächster Schritt'); r.schritt.forEach((t, i) => { if (i) y += 1; y += T(t, X, y, W, 400, FT, LH, NAVY); });
      return y;
    }
    // Unterkante wie im Musterbericht. Passt es nicht, werden Abstände und Schrift kleiner, Inhalte fallen nie weg.
    const RAND = 9, fuss = absatz(r.hinweis, X, 0, W, 400, 7.5, 1.3, GRAU, true) + 1.8, fy = 297 - RAND - fuss, unten = fy - 3;
    let stufe = 0; const passt = g => seite(r.plan, stufe, g, true) <= unten;
    while (stufe < 2 && !passt(2.5)) stufe++;
    const ok = passt(2.5), fusszeile = () => { doc.setDrawColor(...LINIE); doc.setLineWidth(0.2); doc.line(X, fy, X + W, fy); absatz(r.hinweis, X, fy + 1.8, W, 400, 7.5, 1.3, GRAU, false); };
    // Reicht eine Seite nicht, kommen Maßnahmenplan und nächster Schritt in normaler Größe auf Seite 2.
    const teile = ok ? [0] : [1, 2]; let rest = 0;
    teile.forEach((t, i) => {
      let st = ok ? stufe : 0, gap = 2.5; const p = g => seite(r.plan, st, g, true, t) <= unten; while (st < 2 && !p(2.5)) st++;
      while (gap < (t === 2 ? 6 : 9) && p(gap + 0.25)) gap += 0.25; rest = Math.max(rest, seite(r.plan, st, gap, true, t) - unten);
      if (i) doc.addPage(); seite(r.plan, st, gap, false, t); fusszeile();
    });
    return { doc, stufe, seiten: teile.length, ok: rest <= 0, rest, blob: doc.output('blob') };
  }
  return { erzeugen };
})();
