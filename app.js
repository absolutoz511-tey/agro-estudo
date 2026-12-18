'use strict';
const C = window.CURSO, D = C.disc;
const tela = document.getElementById('tela');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const mistura = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const DIA = 864e5, hoje = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / DIA);

/* ---------- memória do aparelho ---------- */
const CHAVE = 'agro-ingrid-v1';
const inicial = () => ({ modulo: 7, cartas: {}, quiz: {}, enade: {}, rel: [], notas: {}, ultima: '', fonte: 17, tema: '', voz: 1, dias: [] });
let M;
try { M = Object.assign(inicial(), JSON.parse(localStorage.getItem(CHAVE))); } catch { M = inicial(); }
function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(M)); return true; }
  catch { alert('A memória do aparelho encheu. Faça o backup em Mais e apague fotos antigas.'); return false; }
}
function estudou() { if (M.dias.at(-1) !== hoje()) { M.dias.push(hoje()); M.dias = M.dias.slice(-400); } salvar(); }
function sequencia() { let n = 0, d = hoje(); const s = new Set(M.dias); if (!s.has(d)) d--; while (s.has(d)) { n++; d--; } return n; }
function aplicarAparencia() {
  document.documentElement.style.setProperty('--fonte', M.fonte + 'px');
  if (M.tema) document.documentElement.dataset.tema = M.tema; else delete document.documentElement.dataset.tema;
}

/* ---------- repetição espaçada ---------- */
const INTERVALO = [0, 1, 3, 7, 14, 30];
const vencida = k => M.cartas[k] && M.cartas[k].dia <= hoje();
function marcarCarta(k, lembrou) {
  const caixa = lembrou ? Math.min((M.cartas[k]?.caixa || 0) + 1, 5) : 0;
  M.cartas[k] = { caixa, dia: hoje() + INTERVALO[caixa] };
  estudou();
}
const cartasDe = id => D[id].c.map((c, i) => ({ k: id + ':' + i, d: id, p: c[0], r: c[1] }));
const quizDe = id => D[id].q.map((q, i) => ({ k: id + ':' + i, d: id, ...q }));
function progresso(id) {
  const total = D[id].c.length + D[id].q.length;
  const feito = cartasDe(id).filter(c => M.cartas[c.k]?.caixa > 0).length + quizDe(id).filter(q => M.quiz[q.k]).length;
  return total ? Math.round(100 * feito / total) : 0;
}

/* ---------- áudio ---------- */
let fila = [], falando = false;
const player = document.getElementById('player');
function parar() {
  fila = []; falando = false; player.hidden = true;
  window.speechSynthesis?.cancel();
  document.querySelectorAll('.frase.on').forEach(e => e.classList.remove('on'));
}
function falar(partes, rotulo, pausa = 0) {
  if (!window.speechSynthesis) return alert('Este navegador não tem voz. Tente no Chrome ou no Safari.');
  parar(); fila = [...partes]; falando = true; player.hidden = false;
  document.getElementById('player-txt').textContent = '🔊 ' + rotulo;
  const proxima = () => {
    if (!falando) return;
    const item = fila.shift();
    if (!item) return parar();
    const u = new SpeechSynthesisUtterance(item.t.replace(/⇌/g, ' em equilíbrio com ').replace(/→/g, ' vira '));
    u.lang = 'pt-BR'; u.rate = M.voz;
    const voz = speechSynthesis.getVoices().find(v => /pt[-_]BR/i.test(v.lang));
    if (voz) u.voice = voz;
    u.onstart = () => { document.querySelectorAll('.frase.on').forEach(e => e.classList.remove('on')); item.el?.classList.add('on'); item.el?.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
    u.onend = () => setTimeout(proxima, pausa);
    u.onerror = () => parar();
    speechSynthesis.speak(u);
  };
  proxima();
}
document.getElementById('player-parar').onclick = parar;

/* ---------- peças de tela ---------- */
let acoes = {};
tela.addEventListener('click', e => { if (e.target.matches('img.q')) return void e.target.parentElement.classList.toggle('zoom'); const b = e.target.closest('[data-a]'); if (b) acoes[b.dataset.a]?.(b); });
const mostrar = (html, a = {}) => { acoes = a; tela.innerHTML = html; };
const barra = p => `<div class="barra" role="progressbar" aria-valuenow="${p}"><i style="width:${p}%"></i></div>`;
const cartaDisc = id => `<a class="carta" href="#/d/${id}"><h3>${esc(D[id].nome)}</h3><span class="fraco">Módulo ${D[id].mod} · ${progresso(id)}% praticado</span>${barra(progresso(id))}</a>`;
const AUTORAL = '<p class="fraco">Explicações e exercícios desta parte foram escritos por IA (Claude) para estudo. Não são questões oficiais; confira com o material do professor.</p>';

/* ---------- jogos: cartões, quiz, V ou F, ligar, ordenar ---------- */
function cartoes(alvo, lista, fim) {
  let i = 0, virada = false, acertos = 0;
  const desenha = () => {
    const c = lista[i];
    if (!c) return alvo.innerHTML = `<div class="carta destaque"><h3>Terminou 🌱</h3><p>Você lembrou ${acertos} de ${lista.length}. As que errou voltam hoje; as outras voltam em alguns dias.</p>${fim || ''}</div>`;
    alvo.innerHTML = `<p class="fraco">Cartão ${i + 1} de ${lista.length} · ${esc(D[c.d].nome)}</p>
      <div class="carta flash" data-a="virar">${virada ? `<p class="fraco">${esc(c.p)}</p><p><b>${esc(c.r)}</b></p>` : `<p>${esc(c.p)}</p><span class="fraco">Responda em voz alta e toque para virar</span>`}</div>
      <div class="linha">${virada ? '<button class="btn" data-a="errei">Errei</button><button class="btn pri" data-a="lembrei">Lembrei</button>' : '<button class="btn pri" data-a="virar">Virar</button>'}<button class="btn" data-a="ouvir">🔊</button></div>`;
  };
  const passo = ok => { marcarCarta(lista[i].k, ok); if (ok) acertos++; i++; virada = false; desenha(); };
  Object.assign(acoes, { virar: () => { virada = !virada; desenha(); }, lembrei: () => passo(true), errei: () => passo(false),
    ouvir: () => falar([{ t: virada ? lista[i].r : lista[i].p }], 'Cartão') });
  desenha();
}
function quiz(alvo, lista) {
  let i = 0, certas = 0, ops, resp;
  const desenha = () => {
    const q = lista[i];
    if (!q) return alvo.innerHTML = `<div class="carta destaque"><h3>${certas} de ${lista.length} certas</h3><p>Refaça amanhã as que errou. Errar agora é o que fixa.</p></div>`;
    ops ||= mistura(q.o);
    alvo.innerHTML = `<p class="fraco">Questão de treino ${i + 1} de ${lista.length} · escrita por IA · ${esc(D[q.d].nome)}</p>
      <div class="carta"><button class="ouvir" data-a="ouvirq" aria-label="Ouvir">🔊</button><p><b>${esc(q.p)}</b></p>
      ${ops.map((o, n) => `<button class="op ${resp == null ? '' : o === q.o[0] ? 'certa' : n === resp ? 'errada' : ''}" data-a="resp" data-n="${n}">${'ABCD'[n]}) ${esc(o)}</button>`).join('')}
      ${resp == null ? '' : `<p>${ops[resp] === q.o[0] ? '✅ Isso!' : '❌ A certa é: ' + esc(q.o[0])} ${esc(q.x)}</p><button class="btn pri bloco" data-a="prox">Próxima</button>`}</div>`;
  };
  Object.assign(acoes, {
    resp: b => { if (resp != null) return; resp = +b.dataset.n; const ok = ops[resp] === lista[i].o[0]; if (ok) certas++; M.quiz[lista[i].k] = ok ? 1 : 0; estudou(); desenha(); },
    prox: () => { i++; ops = resp = null; desenha(); },
    ouvirq: () => falar([{ t: lista[i].p }, ...ops.map((o, n) => ({ t: 'Letra ' + 'ABCD'[n] + '. ' + o }))], 'Questão') });
  desenha();
}
function verdadeiroFalso(alvo, id) {
  const lista = mistura(cartasDe(id)).map(c => {
    const outras = D[id].c.map(x => x[1]).filter(r => r !== c.r);
    const certo = !outras.length || Math.random() < .5;
    return { ...c, mostrada: certo ? c.r : mistura(outras)[0], certo };
  });
  let i = 0, ok = 0, dada = null;
  const desenha = () => {
    const c = lista[i];
    if (!c) return alvo.innerHTML = `<div class="carta destaque"><h3>${ok} de ${lista.length} certas</h3></div>`;
    alvo.innerHTML = `<p class="fraco">Verdadeiro ou falso ${i + 1} de ${lista.length}</p><div class="carta"><p class="fraco">${esc(c.p)}</p><p><b>${esc(c.mostrada)}</b></p>
      ${dada == null ? '<div class="linha"><button class="btn" data-a="v">Verdadeiro</button><button class="btn" data-a="f">Falso</button></div>'
        : `<p>${dada === c.certo ? '✅ Acertou.' : '❌ Errou.'} Resposta certa: <b>${esc(c.r)}</b></p><button class="btn pri bloco" data-a="segue">Próxima</button>`}</div>`;
  };
  const dar = v => { dada = v; if (v === lista[i].certo) ok++; estudou(); desenha(); };
  Object.assign(acoes, { v: () => dar(true), f: () => dar(false), segue: () => { i++; dada = null; desenha(); } });
  desenha();
}
function ligar(alvo, id) {
  const pares = mistura(D[id].c).slice(0, 4), direita = mistura(pares.map((_, i) => i));
  const feitos = new Set(); let sel = null, msg = 'Toque numa pergunta e depois na resposta dela.';
  const desenha = () => {
    alvo.innerHTML = `<p class="fraco">${feitos.size === pares.length ? '🌱 Tudo ligado!' : msg}</p>
      ${pares.map((p, i) => `<button class="op ${feitos.has(i) ? 'certa' : sel === i ? 'marcada' : ''}" data-a="esq" data-n="${i}">${esc(p[0])}</button>`).join('')}
      <h2>Respostas</h2>${direita.map(i => `<button class="op ${feitos.has(i) ? 'certa' : ''}" data-a="dir" data-n="${i}">${esc(pares[i][1])}</button>`).join('')}`;
  };
  Object.assign(acoes, {
    esq: b => { if (!feitos.has(+b.dataset.n)) { sel = +b.dataset.n; msg = 'Agora toque na resposta.'; desenha(); } },
    dir: b => { if (sel == null) return; const n = +b.dataset.n; if (pares[n][1] === pares[sel][1]) { feitos.add(sel); msg = '✅ Certo.'; estudou(); } else msg = '❌ Não é essa. Tente de novo.'; sel = null; desenha(); } });
  desenha();
}
function ordenar(alvo, id) {
  const e = mistura(D[id].e)[0];
  let ordem = mistura(e.p.map((_, i) => i)), feito = 0, msg = 'Toque nos passos na ordem certa.';
  const desenha = () => {
    alvo.innerHTML = `<div class="carta"><h3>${esc(e.n)}</h3><p class="fraco">${feito === e.p.length ? '🌱 Ordem completa!' : msg}</p>
      <ol class="passos">${e.p.slice(0, feito).map(p => `<li>${esc(p)}</li>`).join('')}</ol>
      ${ordem.filter(i => i >= feito).map(i => `<button class="op" data-a="passo" data-n="${i}">${esc(e.p[i])}</button>`).join('')}</div>`;
  };
  acoes.passo = b => { if (+b.dataset.n === feito) { feito++; msg = '✅ Isso.'; estudou(); } else msg = '❌ Esse vem depois.'; desenha(); };
  desenha();
}
function explicar(alvo, id) {
  const t = mistura(D[id].t)[0];
  alvo.innerHTML = `<div class="carta"><h3>Explique: ${esc(t[0])}</h3><p class="fraco">Escreva como se ensinasse uma colega. Depois compare.</p>
    <textarea id="minha" aria-label="Minha explicação"></textarea><button class="btn pri bloco" data-a="comparar">Comparar</button><div id="comp"></div></div>`;
  acoes.comparar = () => { estudou(); alvo.querySelector('#comp').innerHTML = `<div class="aviso">${esc(t[1])}</div><p class="fraco">O que faltou na sua? Guarde em uma frase nas anotações.</p><button class="btn bloco" data-a="outro">Outro assunto</button>`; };
  acoes.outro = () => explicar(alvo, id);
}

/* ---------- desenhos ---------- */
const FIG = {
  entomologia: ['O corpo de um inseto', `<svg class="fig" viewBox="0 0 340 250" role="img" aria-label="Inseto visto de cima com cabeça, tórax e abdômen">
    <g stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round">
    <path d="M155 45 Q130 20 105 14M185 45 Q210 20 235 14"/><path d="M148 92 L105 75 L90 52M192 92 L235 75 L250 52M146 108 L95 112 L72 135M194 108 L245 112 L268 135M150 122 L112 158 L105 205M190 122 L228 158 L235 205"/></g>
    <circle cx="170" cy="55" r="20" fill="#8fae4f"/><ellipse cx="170" cy="103" rx="28" ry="30" fill="#c08a3e"/><ellipse cx="170" cy="180" rx="36" ry="52" fill="#7a5232"/>
    <circle cx="158" cy="50" r="5" fill="#111"/><circle cx="182" cy="50" r="5" fill="#111"/>
    <g fill="currentColor" font-size="14"><text x="240" y="16">antena</text><text x="250" y="48">cabeça</text><text x="232" y="228">perna (3 pares)</text><text x="14" y="102">tórax</text><text x="30" y="190">abdômen</text></g>
    <g stroke="currentColor" stroke-dasharray="3 3"><path d="M192 52H245M142 100H55M134 182H92" fill="none"/></g></svg>`],
  edafologia: ['Como ler 10YR 4/3', `<svg class="fig" viewBox="0 0 340 190" role="img" aria-label="10YR é o matiz, 4 é o valor e 3 é o croma">
    <g font-weight="700" font-size="46" fill="currentColor"><text x="40" y="60">10YR</text><text x="185" y="60">4</text><text x="220" y="60">/</text><text x="250" y="60">3</text></g>
    <g font-size="14" fill="currentColor" text-anchor="middle"><text x="100" y="92">MATIZ</text><text x="100" y="112">família da cor</text><text x="198" y="92">VALOR</text><text x="198" y="112">claro/escuro</text><text x="285" y="92">CROMA</text><text x="285" y="112">intensidade</text></g>
    <g>${[1,2,3,4,5,6,7,8].map(v => `<rect x="${20 + v * 30}" y="135" width="30" height="28" fill="hsl(30 0% ${v * 11}%)"/>`).join('')}</g>
    <text x="50" y="182" font-size="13" fill="currentColor">valor 1 (escuro) → valor 8 (claro)</text></svg><p class="fraco">Desenho ilustrativo. Nunca compare solo com as cores da tela: use a carta de Munsell.</p>`],
  quimica: ['Escala de pH', `<svg class="fig" viewBox="0 0 340 90" role="img" aria-label="Escala de pH de 0 a 14">
    ${Array.from({length: 15}, (_, i) => `<rect x="${8 + i * 21.6}" y="20" width="21.6" height="30" fill="hsl(${i * 19} 65% 52%)"/><text x="${19 + i * 21.6}" y="66" font-size="11" text-anchor="middle" fill="currentColor">${i}</text>`).join('')}
    <g font-size="13" fill="currentColor"><text x="8" y="14">ácido</text><text x="150" y="14">neutro (7)</text><text x="300" y="14">básico</text></g></svg>`],
  fertilidade: ['Lei do mínimo (barril)', `<svg class="fig" viewBox="0 0 340 190" role="img" aria-label="Barril com ripas de alturas diferentes; a mais curta limita a água">
    ${[['N',150],['P',80],['K',125],['Ca',140],['Mg',115],['S',130]].map((n, i) => `<rect x="${50 + i * 40}" y="${165 - n[1]}" width="36" height="${n[1]}" fill="#a8763e" stroke="#5a3a1a"/><text x="${68 + i * 40}" y="183" font-size="14" text-anchor="middle" fill="currentColor">${n[0]}</text>`).join('')}
    <rect x="50" y="85" width="236" height="80" fill="#3b8fd4" opacity=".55"/><text x="170" y="75" font-size="13" text-anchor="middle" fill="currentColor">a água para na ripa mais curta (aqui, P)</text></svg>`]
};
const figura = id => FIG[id] ? `<div class="carta"><h3>${FIG[id][0]}</h3>${FIG[id][1]}</div>` : '';
const esquema = e => `<div class="carta"><h3>${esc(e.n)}</h3><ol class="passos ${e.f}">${e.p.map(p => `<li>${esc(p)}</li>`).join('')}</ol></div>`;

/* ---------- calculadoras e chaves ---------- */
const num = id => parseFloat(String(document.getElementById(id).value).replace(',', '.'));
const br = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
const CALC = {
  quimica: [
    ['Concentração comum (g/L)', [['m', 'Massa do soluto (g)'], ['v', 'Volume da solução (L)']], v => `C = ${br(v.m)} ÷ ${br(v.v)} = <b>${br(v.m / v.v)} g/L</b>`],
    ['Molaridade (mol/L)', [['m', 'Massa do soluto (g)'], ['mm', 'Massa molar (g/mol)'], ['v', 'Volume (L)']], v => `M = ${br(v.m)} ÷ (${br(v.mm)} × ${br(v.v)}) = <b>${br(v.m / (v.mm * v.v))} mol/L</b>`],
    ['Diluição C1·V1 = C2·V2', [['c1', 'Concentração inicial'], ['v1', 'Volume inicial'], ['v2', 'Volume final']], v => `C2 = <b>${br(v.c1 * v.v1 / v.v2)}</b> (mesma unidade de C1)`]],
  fertilidade: [['Necessidade de calagem (saturação por bases)', [['v2', 'V% desejada'], ['v1', 'V% atual'], ['t', 'CTC (T), cmolc/dm³'], ['prnt', 'PRNT do calcário (%)']], v => `NC = <b>${br(Math.max(0, (v.v2 - v.v1) * v.t / v.prnt))} t/ha</b> (camada de 0–20 cm; confira o manual do seu estado)`]],
  mecanizacao: [['Capacidade de campo (ha/h)', [['l', 'Largura de trabalho (m)'], ['vel', 'Velocidade (km/h)'], ['ef', 'Eficiência (%)']], v => `CCE = <b>${br(v.l * v.vel * v.ef / 1000)} ha/h</b>`],
    ['Taxa de aplicação (L/ha)', [['q', 'Vazão por bico (L/min)'], ['vel', 'Velocidade (km/h)'], ['e', 'Espaço entre bicos (m)']], v => `Q = <b>${br(600 * v.q / (v.vel * v.e))} L/ha</b>`]],
  hidraulica: [['Lâmina de irrigação (mm)', [['eto', 'ETo (mm/dia)'], ['kc', 'Kc'], ['dias', 'Dias entre irrigações'], ['ef', 'Eficiência (%)']], v => `ETc = ${br(v.eto * v.kc)} mm/dia · lâmina bruta = <b>${br(v.eto * v.kc * v.dias * 100 / v.ef)} mm</b>`]]
};
const CHAVE_INSETO = {
  i: ['Como é a asa da frente?', [['Dura como casca, sem nervuras (élitro)', 'col_ou_der'], ['Metade dura, metade fina (hemiélitro)', 'Hemiptera (percevejos). Confirme o bico dobrado sob o corpo.'], ['Com escamas que saem como pó', 'Lepidoptera (borboletas e mariposas).'], ['Alongada, meio coriácea, cobrindo asas em leque', 'ort'], ['Fina e transparente', 'memb'], ['Não tem asas', 'Pode ser forma jovem, operária (formiga, cupim) ou pulgão sem asas. Olhe a boca e a cintura, e peça ajuda ao professor.']]],
  col_ou_der: ['No fim do abdômen há pinças?', [['Sim, pinças e élitros curtos', 'Dermaptera (tesourinhas).'], ['Não, as duas asas duras se encontram no meio das costas', 'Coleoptera (besouros).']]],
  ort: ['Como são as pernas de trás?', [['Grandes, de saltar', 'Orthoptera (gafanhotos, grilos, esperanças).'], ['Iguais às outras, e pernas da frente em garra', 'Mantodea (louva-a-deus).'], ['Iguais, corpo achatado e rápido', 'Blattodea (baratas).']]],
  memb: ['Quantas asas você vê?', [['Duas, e dois “pininhos” atrás (halteres)', 'Diptera (moscas e mosquitos).'], ['Quatro, cintura fina', 'Hymenoptera (abelhas, vespas, formigas aladas).'], ['Quatro, rede muito fechada, corpo longo e olhos enormes', 'Odonata (libélulas).'], ['Quatro, em telhado, bico sugador', 'Hemiptera (cigarras, cigarrinhas, pulgões).'], ['Quatro iguais, mais longas que o corpo, sem cintura', 'Isoptera, hoje dentro de Blattodea (cupins).'], ['Quatro, rede fechada, verde e delicado', 'Neuroptera (crisopídeos, ótimos predadores).']]]
};
function chave(alvo, no = 'i') {
  const [p, ops] = CHAVE_INSETO[no];
  alvo.innerHTML = `<div class="carta destaque"><h3>Chave rápida para a Ordem</h3><p>${p}</p>${ops.map(o => `<button class="op" data-a="no" data-v="${esc(o[1])}">${o[0]}</button>`).join('')}
    ${no !== 'i' ? '<button class="btn" data-a="recomeca">Recomeçar</button>' : ''}<p class="fraco">Simplificada, para começar. Família e espécie pedem chave ilustrada ou especialista.</p></div>`;
  acoes.recomeca = () => chave(alvo);
  acoes.no = b => {
    const v = b.dataset.v;
    if (CHAVE_INSETO[v]) return chave(alvo, v);
    alvo.innerHTML = `<div class="carta destaque"><h3>Provável</h3><p><b>${esc(v)}</b></p><div class="linha"><button class="btn" data-a="recomeca">Recomeçar</button><a class="btn pri" href="#/ficha/inseto">Abrir ficha do inseto</a></div></div>`;
  };
}

/* ---------- telas ---------- */
function telaHoje() {
  const mod = C.modulos[M.modulo - 1];
  const vencidas = Object.keys(D).flatMap(cartasDe).filter(c => vencida(c.k));
  const h = new Date().getHours();
  mostrar(`<div class="carta destaque"><h3>${h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}, Ingrid 🌱</h3>
    <p>${sequencia() ? `${sequencia()} dia(s) seguidos estudando.` : 'Dez minutos hoje já contam.'}</p>
    <a class="btn pri bloco" href="#/treinar/revisao">${vencidas.length ? `Revisar ${vencidas.length} cartão(ões) de hoje` : 'Treinar 10 cartões do módulo'}</a>
    ${M.ultima && D[M.ultima] ? `<a class="btn bloco" href="#/d/${M.ultima}">Continuar: ${esc(D[M.ultima].nome)}</a>` : ''}</div>
    <label for="mod">Meu módulo agora</label><select id="mod">${C.modulos.map(m => `<option value="${m.n}" ${m.n === M.modulo ? 'selected' : ''}>Módulo ${m.n}</option>`).join('')}</select>
    ${mod.d.map(cartaDisc).join('')}
    <h2>No campo</h2><div class="grade"><a class="carta" href="#/ficha/solo"><b class="ico">🟤</b>Ficha de solo</a><a class="carta" href="#/ficha/inseto"><b class="ico">🐞</b>Ficha de inseto</a></div>`);
  document.getElementById('mod').onchange = e => { M.modulo = +e.target.value; salvar(); telaHoje(); };
}
function telaCurso() {
  mostrar(`<input id="busca" type="search" placeholder="Buscar matéria ou assunto" aria-label="Buscar"><div id="lista"></div>
    <p class="fraco">Grade de Agronomia semipresencial da UniCesumar, consultada em 18/12/2026. A ordem da sua turma pode ser outra: confira no seu portal.</p>`);
  const lista = document.getElementById('lista');
  const limpa = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const desenha = q => {
    if (q) {
      const achou = Object.keys(D).filter(id => limpa(D[id].nome + ' ' + D[id].t.flat().join(' ') + ' ' + D[id].c.flat().join(' ')).includes(limpa(q)));
      lista.innerHTML = achou.map(cartaDisc).join('') || '<p>Nada encontrado.</p>';
    } else lista.innerHTML = C.modulos.map(m => `<details ${m.n === M.modulo ? 'open' : ''}><summary>Módulo ${m.n}${m.n === M.modulo ? ' · agora' : ''}</summary>${m.d.map(cartaDisc).join('')}</details>`).join('');
  };
  document.getElementById('busca').oninput = e => desenha(e.target.value.trim());
  desenha('');
}
const ABAS = [['entender', '📖 Entender'], ['ver', '🖼️ Ver'], ['cartoes', '🃏 Cartões'], ['exercicios', '✏️ Exercícios'], ['mentalizar', '🧘 Mentalizar'], ['relatorio', '📝 Relatório'], ['oficial', '🏛️ Oficial']];
function telaDisc(id, aba = 'entender', modo) {
  const d = D[id];
  if (!d) return telaCurso();
  M.ultima = id; salvar();
  mostrar(`<div class="chips">${ABAS.map(a => `<a class="${a[0] === aba ? 'on' : ''}" href="#/d/${id}/${a[0]}" data-troca>${a[1]}</a>`).join('')}</div><div id="aba"></div>`);
  tela.querySelectorAll('[data-troca]').forEach(a => a.onclick = e => { e.preventDefault(); location.replace(a.getAttribute('href')); });
  tela.querySelector('.chips .on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  const alvo = document.getElementById('aba');
  if (aba === 'entender') {
    alvo.innerHTML = `<div class="carta destaque"><p>${esc(d.r)}</p><button class="btn pri bloco" data-a="tudo">🔊 Ouvir a matéria toda</button></div>
      ${d.t.map((t, i) => `<div class="carta frase" id="t${i}"><button class="ouvir" data-a="um" data-n="${i}" aria-label="Ouvir">🔊</button><h3>${esc(t[0])}</h3><p>${esc(t[1])}</p></div>`).join('')}
      ${CALC[id] ? `<a class="btn bloco" href="#/d/${id}/ver">🧮 Calculadora desta matéria</a>` : ''}
      <label for="nota">Minhas anotações</label><textarea id="nota">${esc(M.notas[id])}</textarea>${AUTORAL}`;
    document.getElementById('nota').oninput = e => { M.notas[id] = e.target.value; salvar(); };
    acoes.um = b => { const t = d.t[+b.dataset.n]; falar([{ t: t[0] + '. ' + t[1], el: document.getElementById('t' + b.dataset.n) }], t[0]); };
    acoes.tudo = () => falar([{ t: d.r }, ...d.t.map((t, i) => ({ t: t[0] + '. ' + t[1], el: document.getElementById('t' + i) }))], d.nome, 500);
  } else if (aba === 'ver') {
    alvo.innerHTML = `${figura(id)}${d.e.map(esquema).join('')}<div id="chave"></div>
      ${(CALC[id] || []).map((c, k) => `<div class="carta"><h3>🧮 ${c[0]}</h3>${c[1].map(f => `<label for="c${k}_${f[0]}">${f[1]}</label><input id="c${k}_${f[0]}" inputmode="decimal">`).join('')}<button class="btn pri bloco" data-a="calc" data-n="${k}">Calcular</button><p id="r${k}" aria-live="polite"></p></div>`).join('')}`;
    acoes.calc = b => {
      const k = +b.dataset.n, c = CALC[id][k], v = {};
      c[1].forEach(f => v[f[0]] = num(`c${k}_${f[0]}`));
      const falta = Object.values(v).some(x => !Number.isFinite(x) || x < 0);
      const texto = falta ? 'Preencha todos os campos com números.' : c[2](v);
      document.getElementById('r' + k).innerHTML = /∞|NaN/.test(texto) ? 'Não dá para dividir por zero. Confira os valores.' : texto;
    };
    if (id === 'entomologia') chave(document.getElementById('chave'));
  } else if (aba === 'cartoes') {
    cartoes(alvo, mistura(cartasDe(id)));
  } else if (aba === 'exercicios') {
    const jogos = [['quiz', '🎯 Múltipla escolha'], ['vf', '⚖️ Verdadeiro ou falso'], ['ligar', '🔗 Ligar pares'], ['ordem', '🔢 Colocar em ordem'], ['explicar', '🗣️ Explicar com minhas palavras']];
    if (!modo) alvo.innerHTML = jogos.map(j => `<a class="carta" href="#/d/${id}/exercicios/${j[0]}"><h3>${j[1]}</h3></a>`).join('') + AUTORAL;
    else ({ quiz: () => quiz(alvo, mistura(quizDe(id))), vf: () => verdadeiroFalso(alvo, id), ligar: () => ligar(alvo, id), ordem: () => ordenar(alvo, id), explicar: () => explicar(alvo, id) })[modo]?.();
  } else if (aba === 'mentalizar') {
    const frases = d.m.match(/[^.!?]+[.!?]+/g) || [d.m];
    alvo.innerHTML = `<div class="carta destaque"><h3>Mentalização</h3><p class="fraco">Sente, respire três vezes, feche os olhos e só escute. Depois conte com suas palavras o que viu.</p><button class="btn pri bloco" data-a="ment">🔊 Começar (com pausas)</button></div>
      <div class="carta">${frases.map((f, i) => `<p class="frase" id="f${i}">${esc(f.trim())}</p>`).join('')}</div>`;
    acoes.ment = () => falar(frases.map((t, i) => ({ t, el: document.getElementById('f' + i) })), 'Mentalização', 2500);
  } else if (aba === 'relatorio') {
    formulario(alvo, 'estudo', id);
  } else {
    const qs = window.ENADE.filter(q => q.n != null && (C.enadeDisc[q.id] || []).includes(id));
    alvo.innerHTML = `<h2>Questões oficiais do ENADE</h2>${qs.length ? qs.map(linhaEnade).join('') : '<p>Nenhuma questão do ENADE 2019 ou 2023 foi ligada a esta matéria.</p>'}
      <p class="fraco">A ligação da questão com a matéria foi feita pelo Claude; a questão é a original do Inep.</p>
      <h2>Onde conferir</h2>${(FONTES[id] || []).concat(FONTES.geral).map(f => `<a class="carta" href="${f[1]}" target="_blank" rel="noopener">${esc(f[0])} ↗</a>`).join('')}`;
  }
}

/* ---------- treinar ---------- */
function telaTreinar(modo) {
  const ids = C.modulos[M.modulo - 1].d;
  if (modo === 'revisao' || modo === 'cartoes') {
    mostrar('<div id="jogo"></div>');
    let lista = modo === 'revisao' ? Object.keys(D).flatMap(cartasDe).filter(c => vencida(c.k)) : [];
    if (!lista.length) lista = ids.flatMap(cartasDe).sort((a, b) => (M.cartas[a.k]?.caixa ?? -1) - (M.cartas[b.k]?.caixa ?? -1) || Math.random() - .5).slice(0, 10);
    return cartoes(document.getElementById('jogo'), mistura(lista), '<a class="btn pri bloco" href="#/hoje">Voltar ao início</a>');
  }
  if (modo === 'quiz' || modo === 'geral') {
    mostrar('<div id="jogo"></div>');
    return quiz(document.getElementById('jogo'), mistura((modo === 'quiz' ? ids : Object.keys(D)).flatMap(quizDe)).slice(0, 10));
  }
  mostrar(`<p class="fraco">Módulo ${M.modulo} (mude na tela Hoje).</p>
    <a class="carta" href="#/treinar/revisao"><h3>🔁 Revisão do dia</h3><span class="fraco">O que está na hora de lembrar, de todas as matérias</span></a>
    <a class="carta" href="#/treinar/cartoes"><h3>🃏 10 cartões do módulo</h3></a>
    <a class="carta" href="#/treinar/quiz"><h3>🎯 10 questões do módulo</h3></a>
    <a class="carta" href="#/treinar/geral"><h3>🎲 10 questões do curso todo</h3></a>${AUTORAL}`);
}

/* ---------- ENADE ---------- */
const nomeQ = q => `ENADE ${q.ano} · ${q.disc ? 'Discursiva' : 'Questão'} ${q.id.slice(-2)}`;
function linhaEnade(q) {
  const r = M.enade[q.id];
  const marca = r == null ? '' : q.disc ? '📝' : q.g === 'ANULADA' ? '➖' : r === q.g ? '✅' : '❌';
  return `<a class="carta" href="#/q/${q.id}"><h3>${nomeQ(q)} ${marca}</h3><span class="fraco">${(C.enadeDisc[q.id] || []).map(i => esc(D[i].nome)).join(' · ') || 'Formação geral'}</span></a>`;
}
function telaEnade(ano = '2023', parte = 'esp') {
  const qs = window.ENADE.filter(q => q.n != null && String(q.ano) === ano && (parte === 'todas' || !!C.enadeDisc[q.id] === (parte === 'esp')));
  const chip = (a, p, t) => `<a class="${a === ano && p === parte ? 'on' : ''}" href="#/enade/${a}/${p}">${t}</a>`;
  mostrar(`<div class="aviso">Provas <b>oficiais</b> do Inep, mostradas como imagem do caderno original, sem mudar nada.</div>
    <div class="chips">${chip('2023', parte, '2023')}${chip('2019', parte, '2019')}</div><div class="chips">${chip(ano, 'esp', 'Agronomia')}${chip(ano, 'geral', 'Formação geral')}${chip(ano, 'todas', 'Todas')}</div>
    ${qs.map(linhaEnade).join('')}`);
}
function telaQuestao(id) {
  const q = window.ENADE.find(x => x.id === id);
  const ano = window.ENADE.find(x => x.id === q?.ano + '-padrao');
  if (!q || !ano) return telaEnade();
  const lista = window.ENADE.filter(x => x.n != null && x.ano === q.ano);
  const prox = lista[lista.indexOf(q) + 1];
  const desenha = () => {
    const r = M.enade[id];
    let resposta;
    if (q.disc) resposta = `<label for="disc">Minha resposta (rascunho)</label><textarea id="disc">${esc(r)}</textarea><details><summary>Ver o padrão de resposta oficial (todas as discursivas de ${q.ano})</summary>${ano.padrao.map(p => `<div class="rolar"><img class="q" loading="lazy" src="${p}" alt="Padrão de resposta oficial do Inep"></div>`).join('')}</details>`;
    else if (q.g === 'ANULADA') resposta = '<div class="aviso">Esta questão foi <b>anulada</b> no gabarito oficial. Leia, mas não conta.</div>';
    else resposta = `<div class="linha">${'ABCDE'.split('').map(l => `<button class="btn ${r == null ? '' : l === q.g ? 'op certa' : l === r ? 'op errada' : ''}" data-a="marca" data-l="${l}">${l}</button>`).join('')}</div>
      ${r == null ? '' : `<p>${r === q.g ? '✅ Acertou!' : '❌ O gabarito oficial é ' + q.g + '.'} <button class="btn" data-a="refaz">Refazer</button></p>`}`;
    mostrar(`<h2>${nomeQ(q)}</h2><p class="fraco">Toque na imagem para aumentar e arraste para o lado.</p>${q.img.map(p => `<div class="rolar"><img class="q" src="${p}" alt="${nomeQ(q)}, imagem do caderno original"></div>`).join('')}
      ${resposta}<p class="fraco">Fonte: Inep, ENADE ${q.ano}, Agronomia. <a href="${ano.urls[0]}" target="_blank" rel="noopener">Prova</a> · <a href="${ano.urls[1]}" target="_blank" rel="noopener">Gabarito</a> · <a href="${ano.urls[2]}" target="_blank" rel="noopener">Padrão de resposta</a></p>
      ${prox ? `<a class="btn pri bloco" href="#/q/${prox.id}">Próxima questão</a>` : ''}`,
      { marca: b => { if (M.enade[id] != null) return; M.enade[id] = b.dataset.l; estudou(); desenha(); }, refaz: () => { delete M.enade[id]; salvar(); desenha(); } });
    const t = document.getElementById('disc');
    if (t) t.oninput = () => { M.enade[id] = t.value; salvar(); };
  };
  desenha();
}

/* ---------- relatórios e fichas ---------- */
const MODELOS = {
  estudo: ['Relatório de estudo ou aula prática', [['titulo', 'Título'], ['objetivo', 'Objetivo'], ['metodo', 'Materiais e métodos: o que foi usado e como', 1], ['resultado', 'Resultados: o que observei', 1], ['discussao', 'Discussão: por que aconteceu', 1], ['conclusao', 'Conclusão', 1], ['referencias', 'Referências', 1]]],
  solo: ['Ficha de solo', [['titulo', 'Local e ponto'], ['prof', 'Profundidade / horizonte'], ['relevo', 'Posição no relevo (topo, encosta, baixada)'], ['seca', 'Cor seca (ex.: 10YR 5/3)'], ['umida', 'Cor úmida (ex.: 10YR 4/3)'], ['mosq', 'Mosqueados: cor e quantidade'], ['textura', 'Textura ao tato'], ['estrutura', 'Estrutura'], ['obs', 'Observações e hipótese', 1]]],
  inseto: ['Ficha de inseto', [['titulo', 'Nº e nome provável'], ['cultura', 'Planta hospedeira e local'], ['asas', 'Asas'], ['boca', 'Aparelho bucal'], ['antenas', 'Antenas e pernas'], ['ordem', 'Ordem'], ['familia', 'Família'], ['genero', 'Gênero / espécie (só se tiver certeza)'], ['papel', 'Praga, inimigo natural ou polinizador?'], ['obs', 'Observações e o que falta para confirmar', 1]]]
};
function formulario(alvo, tipo, disc, item) {
  const [nome, campos] = MODELOS[tipo];
  const r = item || { id: Date.now(), tipo, disc: disc || '', data: new Date().toLocaleDateString('pt-BR'), v: {}, foto: '' };
  const texto = () => `${nome}${r.disc && D[r.disc] ? ' — ' + D[r.disc].nome : ''}\nIngrid · ${r.data}\n\n` + campos.filter(c => r.v[c[0]]).map(c => `${c[1]}:\n${r.v[c[0]]}`).join('\n\n');
  alvo.innerHTML = `<h2>${nome}</h2>${campos.map(c => `<label for="f_${c[0]}">${c[1]}</label>${c[2] ? `<textarea id="f_${c[0]}">${esc(r.v[c[0]])}</textarea>` : `<input id="f_${c[0]}" value="${esc(r.v[c[0]])}">`}`).join('')}
    <label for="foto">Foto</label><input id="foto" type="file" accept="image/*"><img id="previa" class="foto" alt="Foto da ficha" ${r.foto ? `src="${r.foto}"` : 'hidden'}>
    <button class="btn pri bloco" data-a="guardar">Salvar</button><div class="linha"><button class="btn" data-a="mandar">Compartilhar texto</button><button class="btn" data-a="imprimir">Imprimir / PDF</button></div><p id="ok" aria-live="polite" class="fraco"></p>`;
  const ler = () => campos.forEach(c => r.v[c[0]] = document.getElementById('f_' + c[0]).value);
  document.getElementById('foto').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 900 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      r.foto = c.toDataURL('image/jpeg', .7); URL.revokeObjectURL(img.src);
      const p = document.getElementById('previa'); p.src = r.foto; p.hidden = false;
    };
    img.src = URL.createObjectURL(f);
  };
  acoes.guardar = () => {
    ler();
    const antes = [...M.rel], i = M.rel.findIndex(x => x.id === r.id);
    if (i < 0) M.rel.unshift(r); else M.rel[i] = r;
    if (salvar()) { document.getElementById('ok').textContent = 'Salvo. Fica em Mais → Meus relatórios.'; estudou(); } else M.rel = antes;
  };
  acoes.mandar = async () => {
    ler();
    try { if (navigator.share) await navigator.share({ title: nome, text: texto() }); else { await navigator.clipboard.writeText(texto()); document.getElementById('ok').textContent = 'Texto copiado.'; } }
    catch (e) { if (e.name !== 'AbortError') document.getElementById('ok').textContent = 'Não consegui compartilhar.'; }
  };
  acoes.imprimir = () => { ler(); window.print(); };
}
function telaFicha(tipo, rid) {
  const item = rid && M.rel.find(x => x.id === +rid);
  mostrar('<div id="form"></div>');
  if (MODELOS[tipo]) formulario(document.getElementById('form'), tipo, '', item);
}
function telaRelatorios() {
  mostrar(`<div class="linha"><a class="btn" href="#/ficha/estudo">+ Relatório</a><a class="btn" href="#/ficha/solo">+ Solo</a><a class="btn" href="#/ficha/inseto">+ Inseto</a></div>
    ${M.rel.map(r => `<div class="carta"><a href="#/ficha/${r.tipo}/${r.id}"><h3>${esc(r.v.titulo || MODELOS[r.tipo][0])}</h3></a><span class="fraco">${MODELOS[r.tipo][0]} · ${esc(r.data)}${r.foto ? ' · 📷' : ''}</span><br><button class="btn" data-a="apagar" data-id="${r.id}">Apagar</button></div>`).join('') || '<p>Nada salvo ainda.</p>'}`,
    { apagar: b => { if (confirm('Apagar este registro? Não dá para desfazer.')) { M.rel = M.rel.filter(x => x.id !== +b.dataset.id); salvar(); telaRelatorios(); } } });
}

/* ---------- fontes, correções, mais ---------- */
const FONTES = {
  geral: [['Diretrizes do curso de Agronomia (CNE/CES nº 1/2006)', 'http://portal.mec.gov.br/cne/arquivos/pdf/rces01_06.pdf'], ['Infoteca da Embrapa (publicações gratuitas)', 'https://www.infoteca.cnptia.embrapa.br/']],
  edafologia: [['Sistema Brasileiro de Classificação de Solos, 6ª ed. (Embrapa, 2025)', 'https://www.embrapa.br/busca-de-publicacoes/-/publicacao/1176834/sistema-brasileiro-de-classificacao-de-solos']],
  entomologia: [['Manual de insetos e invertebrados da soja (Embrapa)', 'https://www.infoteca.cnptia.embrapa.br/infoteca/handle/doc/449840'], ['Insetos do feijão (Embrapa)', 'https://www.infoteca.cnptia.embrapa.br/infoteca/handle/doc/211046']],
  plantas_invasoras: [['Agrofit: produtos registrados (Mapa)', 'https://agrofit.agricultura.gov.br/agrofit_cons/principal_agrofit_cons']]
};
const CORRECOES = [
  ['Química · slide das bases', 'Ca(OH)₂ libera 2 OH⁻, Al(OH)₃ libera 3 e Sn(OH)₄ libera 4. O slide mostra as equações sem esses números na frente do OH⁻.'],
  ['Química · ácido bórico', 'O slide mostra H₃BO₃ soltando 3 H⁺. Em água ele é um ácido fraco que se comporta como monoácido (ácido de Lewis).'],
  ['Química · força dos oxiácidos', 'Pela regra usual: (O − H) = 0 é fraco, 1 moderado, 2 forte, 3 muito forte. O guia junta 0 e 1 como fraco, e o HClO dá 0, não 1.'],
  ['Química · Mg(OH)₂', 'O guia chama de base forte; muitos livros brasileiros classificam como fraca. Veja o que o seu professor adota.'],
  ['Insetos · idade', 'Besouro adulto não cresce. Diferença de tamanho entre adultos não é “idade”. Quem muda muito com a idade é a larva.'],
  ['Insetos · tégmina', 'Tégmina é de gafanhotos e parentes. Percevejos têm hemiélitros; as asas das cigarras são membranosas.'],
  ['Munsell · referência', '10YR 5/3 tem o nome oficial “brown” (bruno). Para classificar, use o SiBCS 6ª edição (2025).']];
function telaMais() {
  mostrar(`<a class="carta" href="#/relatorios"><h3>📝 Meus relatórios e fichas (${M.rel.length})</h3></a>
    <a class="carta" href="#/correcoes"><h3>🔎 Pontos para conferir nos materiais</h3></a>
    <a class="carta" href="#/fontes"><h3>📚 Fontes oficiais</h3></a>
    <div class="carta"><h3>Aparência e voz</h3>
      <label for="fonte">Tamanho da letra</label><input id="fonte" type="range" min="15" max="23" value="${M.fonte}">
      <label for="tema">Tema</label><select id="tema">${[['', 'Igual ao do celular'], ['claro', 'Claro'], ['escuro', 'Escuro']].map(o => `<option value="${o[0]}" ${M.tema === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>
      <label for="voz">Velocidade da voz</label><select id="voz">${[.8, .9, 1, 1.15, 1.3].map(v => `<option value="${v}" ${M.voz === v ? 'selected' : ''}>${String(v).replace('.', ',')}×</option>`).join('')}</select></div>
    <div class="carta"><h3>Guardar meu progresso</h3><p class="fraco">Tudo fica só neste aparelho. Faça um backup de vez em quando.</p>
      <button class="btn bloco" data-a="exportar">Baixar backup</button><label for="volta">Restaurar backup</label><input id="volta" type="file" accept=".json,application/json"></div>
    <div class="carta"><h3>Instalar no celular</h3><p>No Android (Chrome): menu ⋮ → <b>Adicionar à tela inicial</b>. No iPhone (Safari): botão compartilhar → <b>Adicionar à Tela de Início</b>.</p></div>`,
    { exportar: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(M)], { type: 'application/json' })); a.download = 'agro-ingrid-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); } });
  const muda = (id, f) => document.getElementById(id).oninput = e => { f(e.target.value); salvar(); aplicarAparencia(); };
  muda('fonte', v => M.fonte = +v); muda('tema', v => M.tema = v); muda('voz', v => M.voz = +v);
  document.getElementById('volta').onchange = async e => {
    try {
      const d = JSON.parse(await e.target.files[0].text());
      if (!d || typeof d.cartas !== 'object' || !Array.isArray(d.rel)) throw 0;
      if (!confirm('Trocar o progresso deste aparelho pelo do backup?')) return;
      const limpo = Object.assign(inicial(), d);
      limpo.rel = limpo.rel.filter(r => r && MODELOS[r.tipo] && r.v).map(r => ({ ...r, id: +r.id, foto: /^data:image\/jpeg;base64,[\w+/=]+$/.test(r.foto) ? r.foto : '' }));
      limpo.fonte = +limpo.fonte || 17; limpo.modulo = C.modulos[limpo.modulo - 1] ? +limpo.modulo : 7;
      M = limpo; salvar(); aplicarAparencia(); alert('Backup restaurado.'); telaMais();
    } catch { alert('Esse arquivo não é um backup deste app.'); }
  };
}

/* ---------- navegação ---------- */
const NOMES = { hoje: 'Agro da Ingrid', curso: 'Meu curso', treinar: 'Treinar', enade: 'ENADE oficial', mais: 'Mais', relatorios: 'Meus relatórios', ficha: 'Registro', correcoes: 'Pontos para conferir', fontes: 'Fontes oficiais', q: 'Questão oficial' };
function rota() {
  parar();
  const [r = 'hoje', a, b, c] = location.hash.slice(2).split('/').filter(Boolean);
  document.getElementById('titulo').textContent = r === 'd' && D[a] ? D[a].nome : NOMES[r] || NOMES.hoje;
  document.getElementById('voltar').hidden = r === 'hoje';
  const aba = { d: 'curso', q: 'enade', ficha: 'mais', relatorios: 'mais', correcoes: 'mais', fontes: 'mais' }[r] || r;
  document.querySelectorAll('nav a').forEach(x => x.classList.toggle('on', x.hash === '#/' + aba));
  if (r === 'd') telaDisc(a, b, c);
  else if (r === 'curso') telaCurso();
  else if (r === 'treinar') telaTreinar(a);
  else if (r === 'enade') telaEnade(a, b);
  else if (r === 'q') telaQuestao(a);
  else if (r === 'ficha') telaFicha(a, b);
  else if (r === 'relatorios') telaRelatorios();
  else if (r === 'mais') telaMais();
  else if (r === 'correcoes') mostrar('<p class="fraco">Achados nos materiais de apoio. Leve ao professor antes de decorar.</p>' + CORRECOES.map(x => `<div class="carta"><h3>${x[0]}</h3><p>${x[1]}</p></div>`).join(''));
  else if (r === 'fontes') mostrar(Object.values(FONTES).flat().map(f => `<a class="carta" href="${f[1]}" target="_blank" rel="noopener">${esc(f[0])} ↗</a>`).join('') +
    '<a class="carta" href="https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enade/provas-e-gabaritos" target="_blank" rel="noopener">Provas e gabaritos do ENADE (Inep) ↗</a><a class="carta" href="https://www.unicesumar.edu.br/cursos/graduacao/bacharelado-em-agronomia/semipresencial/" target="_blank" rel="noopener">Grade do curso (UniCesumar) ↗</a>');
  else telaHoje();
  window.scrollTo(0, 0);
}
document.getElementById('voltar').onclick = () => history.length > 1 ? history.back() : location.hash = '#/hoje';
window.addEventListener('hashchange', rota);
aplicarAparencia();
rota();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
