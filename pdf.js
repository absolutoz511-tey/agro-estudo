'use strict';
/* PDF próprio do app: cada página é desenhada num canvas (A4, 150 dpi) e guardada no arquivo.
   Sem biblioteca, sem internet, igual em qualquer celular. */
const PDF = (() => {
  const L = 1240, A = 1754, M0 = 84, UTIL = L - M0 * 2;
  const SERIF = 'Georgia, "Noto Serif", "Times New Roman", serif';
  const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const TEMAS = {
    solo: { forte: '#6b3f22', medio: '#b9772f', claro: '#f7ecdd', faixa: 'CADERNO DE CAMPO · SOLOS', icone: '🟤' },
    inseto: { forte: '#24542c', medio: '#d49a1f', claro: '#f3f5e2', faixa: 'CADERNO DE CAMPO · ENTOMOLOGIA', icone: '🐞' },
    estudo: { forte: '#2f6b2f', medio: '#7aa83a', claro: '#eef5e6', faixa: 'RELATÓRIO DE ESTUDO', icone: '📝' },
    resumo: { forte: '#1f5f63', medio: '#4ea08f', claro: '#e7f4f1', faixa: 'MEU RESUMO', icone: '📚' }
  };

  function caixa(g, x, y, w, h, r, cor) {
    g.fillStyle = cor; g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.fill();
  }
  function folha(g, x, y, t, ang, cor) {
    g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = cor; g.beginPath();
    g.moveTo(0, 0); g.quadraticCurveTo(t * .5, -t * .42, t, 0); g.quadraticCurveTo(t * .5, t * .42, 0, 0); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = Math.max(1, t / 40); g.beginPath(); g.moveTo(0, 0); g.lineTo(t * .9, 0); g.stroke(); g.restore();
  }
  function ramo(g, x, y, alt, cor, lado) {
    g.strokeStyle = cor; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 18 * lado, y - alt / 2, x + 6 * lado, y - alt); g.stroke();
    for (let i = 1; i <= 4; i++) { const py = y - alt * i / 4.6; folha(g, x + 9 * lado, py, 46 - i * 4, -.6, cor); folha(g, x + 9 * lado, py, 46 - i * 4, Math.PI + .6, cor); }
  }
  function paisagem(g, base, t) {
    g.fillStyle = '#ffd76a'; g.beginPath(); g.arc(L - 170, 118, 62, 0, 7); g.fill();
    g.strokeStyle = '#ffd76a'; g.lineWidth = 6;
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(L - 170 + Math.cos(a) * 78, 118 + Math.sin(a) * 78); g.lineTo(L - 170 + Math.cos(a) * 100, 118 + Math.sin(a) * 100); g.stroke(); }
    const morro = (dy, cor) => { g.fillStyle = cor; g.beginPath(); g.moveTo(0, base); g.lineTo(0, base - dy); g.bezierCurveTo(L * .25, base - dy - 90, L * .45, base - dy + 70, L * .66, base - dy - 10); g.bezierCurveTo(L * .82, base - dy - 70, L * .93, base - dy, L, base - dy - 30); g.lineTo(L, base); g.fill(); };
    morro(96, 'rgba(255,255,255,.16)'); morro(56, t.medio); morro(24, t.claro);
    g.strokeStyle = t.medio; g.lineWidth = 3; g.globalAlpha = .55;
    for (let i = -9; i <= 9; i++) { g.beginPath(); g.moveTo(L / 2 + i * 18, base - 24); g.lineTo(L / 2 + i * 120, base); g.stroke(); }
    g.globalAlpha = 1;
  }
  function desenhoTema(g, tipo, x, y) {
    g.save(); g.translate(x, y);
    caixa(g, -110, -110, 220, 220, 110, '#fff');
    if (tipo === 'solo') {
      g.beginPath(); g.arc(0, 0, 96, 0, 7); g.clip();
      [['#3f2a1c', -96, 46], ['#d8b98a', -50, 24], ['#a5532a', -26, 62], ['#c98d52', 36, 34], ['#8d8a83', 70, 30]].forEach(c => { g.fillStyle = c[0]; g.fillRect(-100, c[1], 200, c[2]); });
      g.strokeStyle = '#e8d5b5'; g.lineWidth = 3;
      [-40, 5, 45].forEach(px => { g.beginPath(); g.moveTo(px, -96); g.quadraticCurveTo(px + 14, -55, px - 6, -10); g.stroke(); });
    } else if (tipo === 'inseto') {
      g.strokeStyle = '#2b2b22'; g.lineWidth = 5; g.lineCap = 'round';
      [[-18, -52, -42, -88], [18, -52, 42, -88], [-24, -14, -74, -34], [24, -14, 74, -34], [-28, 12, -80, 20], [28, 12, 80, 20], [-24, 36, -66, 72], [24, 36, 66, 72]].forEach(p => { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.stroke(); });
      g.fillStyle = '#2b2b22'; g.beginPath(); g.arc(0, -40, 24, 0, 7); g.fill();
      g.fillStyle = '#c33b2f'; g.beginPath(); g.ellipse(0, 18, 46, 56, 0, 0, 7); g.fill();
      g.strokeStyle = '#2b2b22'; g.beginPath(); g.moveTo(0, -36); g.lineTo(0, 74); g.stroke();
      g.fillStyle = '#2b2b22'; [[-22, 2], [22, 2], [-18, 40], [18, 40]].forEach(p => { g.beginPath(); g.arc(p[0], p[1], 9, 0, 7); g.fill(); });
    } else {
      ramo(g, -6, 76, 150, '#3f7f35', 1); ramo(g, 30, 76, 100, '#7aa83a', 1); ramo(g, -34, 76, 92, '#7aa83a', -1);
      caixa(g, -60, 74, 120, 14, 7, '#8a5a33');
    }
    g.restore();
  }
  function linhas(g, texto, larg) {
    const saida = [];
    for (const par of String(texto).split(/\r?\n/)) {
      let atual = '';
      for (let p of par.split(/\s+/)) {
        const junto = atual ? atual + ' ' + p : p;
        if (g.measureText(junto).width <= larg) { atual = junto; continue; }
        if (atual) saida.push(atual);
        while (g.measureText(p).width > larg) { let n = p.length; while (n > 1 && g.measureText(p.slice(0, n)).width > larg) n--; saida.push(p.slice(0, n)); p = p.slice(n); }
        atual = p;
      }
      saida.push(atual);
    }
    return saida;
  }

  function paginas(doc, imagem) {
    const t = TEMAS[doc.tipo] || TEMAS.estudo, pags = [];
    let g, y;
    const nova = () => {
      const c = document.createElement('canvas'); c.width = L; c.height = A; g = c.getContext('2d'); pags.push(c);
      g.fillStyle = '#fffdf8'; g.fillRect(0, 0, L, A);
      if (pags.length === 1) {
        const grad = g.createLinearGradient(0, 0, 0, 440); grad.addColorStop(0, t.forte); grad.addColorStop(1, t.medio);
        g.fillStyle = grad; g.fillRect(0, 0, L, 440);
        paisagem(g, 440, t);
        g.textAlign = 'center'; g.fillStyle = '#fff';
        g.font = `700 25px ${SANS}`; g.fillText(t.faixa.split('').join(' '), L / 2, 74);
        g.font = `italic 700 66px ${SERIF}`; g.fillText(doc.nome, L / 2, 164, UTIL - 260);
        g.font = `400 28px ${SANS}`; g.fillText('Agronomia', L / 2, 210);
        desenhoTema(g, doc.tipo, L / 2, 440);
        y = 620;
        g.fillStyle = t.forte; g.font = `700 52px ${SERIF}`;
        for (const l of linhas(g, doc.titulo, UTIL)) { g.fillText(l, L / 2, y); y += 62; }
        g.fillStyle = '#6d6a60'; g.font = `400 27px ${SANS}`;
        for (const l of linhas(g, doc.subtitulo, UTIL)) { g.fillText(l, L / 2, y); y += 38; }
        folha(g, L / 2 - 8, y + 12, 70, Math.PI + .25, t.medio); folha(g, L / 2 + 8, y + 12, 70, -.25, t.medio);
        y += 70; g.textAlign = 'left';
      } else {
        g.fillStyle = t.forte; g.fillRect(0, 0, L, 22); g.fillStyle = t.medio; g.fillRect(0, 22, L, 8);
        g.textAlign = 'right'; g.fillStyle = t.forte; g.font = `italic 700 26px ${SERIF}`; g.fillText(`${doc.nome} · ${doc.titulo}`.slice(0, 70), L - M0, 80); g.textAlign = 'left';
        y = 130;
      }
    };
    const fim = A - 190;
    nova();
    doc.secoes.forEach(([nome, texto], n) => {
      g.font = `400 30px ${SANS}`;
      const ls = linhas(g, texto, UTIL - 72);
      let i = 0;
      while (i < ls.length) {
        if (y + 190 > fim) nova();
        g.font = `400 30px ${SANS}`;
        const cabem = Math.max(1, Math.floor((fim - y - 120) / 44)), parte = ls.slice(i, i + cabem);
        const h = 96 + parte.length * 44;
        caixa(g, M0, y, UTIL, h, 26, t.claro);
        caixa(g, M0, y + 22, 12, h - 44, 6, t.medio);
        caixa(g, M0 + 36, y + 22, 44, 44, 22, t.forte);
        g.fillStyle = '#fff'; g.font = `700 24px ${SANS}`; g.textAlign = 'center'; g.fillText(String(n + 1), M0 + 58, y + 53); g.textAlign = 'left';
        g.fillStyle = t.forte; g.font = `700 32px ${SERIF}`; g.fillText(nome + (i ? ' (continuação)' : ''), M0 + 100, y + 55, UTIL - 130);
        g.fillStyle = '#25231e'; g.font = `400 30px ${SANS}`;
        parte.forEach((l, k) => g.fillText(l, M0 + 36, y + 112 + k * 44));
        y += h + 30; i += parte.length;
      }
    });
    if (imagem) {
      const k = Math.min((UTIL - 60) / imagem.width, 640 / imagem.height, 1.4), w = imagem.width * k, h = imagem.height * k;
      if (y + h + 120 > fim) nova();
      const x = (L - w) / 2;
      g.save(); g.shadowColor = 'rgba(0,0,0,.22)'; g.shadowBlur = 24; g.shadowOffsetY = 8; caixa(g, x - 22, y, w + 44, h + 92, 14, '#fff'); g.restore();
      g.drawImage(imagem, x, y + 22, w, h);
      g.textAlign = 'center'; g.fillStyle = t.forte; g.font = `italic 28px ${SERIF}`; g.fillText('Registro fotográfico', L / 2, y + h + 64); g.textAlign = 'left';
    }
    pags.forEach((c, i) => {
      const p = c.getContext('2d');
      p.fillStyle = t.claro; p.fillRect(0, A - 130, L, 130); p.fillStyle = t.medio; p.fillRect(0, A - 130, L, 5);
      ramo(p, 56, A - 18, 92, t.forte, 1); ramo(p, L - 56, A - 18, 92, t.forte, -1);
      p.textAlign = 'center'; p.fillStyle = t.forte; p.font = `700 26px ${SERIF}`; p.fillText(`${doc.nome} · Agronomia`, L / 2, A - 72);
      p.fillStyle = '#6d6a60'; p.font = `400 22px ${SANS}`; p.fillText(`${doc.data} · página ${i + 1} de ${pags.length}`, L / 2, A - 36);
    });
    return pags;
  }

  function montar(pags) {
    const cod = new TextEncoder(), partes = [], pos = [];
    let tam = 0;
    const por = x => { const b = typeof x === 'string' ? cod.encode(x) : x; partes.push(b); tam += b.length; };
    const obj = (n, ...corpo) => { pos[n] = tam; por(`${n} 0 obj\n`); corpo.forEach(por); por('\nendobj\n'); };
    por('%PDF-1.4\n');
    const ids = pags.map((_, i) => 3 + i * 3);
    obj(1, '<</Type/Catalog/Pages 2 0 R>>');
    obj(2, `<</Type/Pages/Count ${pags.length}/Kids[${ids.map(i => i + ' 0 R').join(' ')}]>>`);
    pags.forEach((c, i) => {
      const n = ids[i], jpg = Uint8Array.from(atob(c.toDataURL('image/jpeg', .9).split(',')[1]), x => x.charCodeAt(0));
      const fluxo = 'q 595 0 0 842 0 0 cm /I Do Q';
      obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents ${n + 1} 0 R/Resources<</XObject<</I ${n + 2} 0 R>>>>>>`);
      obj(n + 1, `<</Length ${fluxo.length}>>\nstream\n${fluxo}\nendstream`);
      obj(n + 2, `<</Type/XObject/Subtype/Image/Width ${L}/Height ${A}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n`, jpg, '\nendstream');
    });
    const x = tam, total = 3 + pags.length * 3;
    por(`xref\n0 ${total}\n0000000000 65535 f \n` + pos.slice(1).map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<</Size ${total}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
    return new Blob(partes, { type: 'application/pdf' });
  }

  async function gerar(doc) {
    let imagem = null;
    if (doc.foto) { imagem = new Image(); imagem.src = doc.foto; await imagem.decode().catch(() => { imagem = null; }); }
    const pags = paginas(doc, imagem);
    return { blob: montar(pags), paginas: pags };
  }
  return { gerar };
})();
