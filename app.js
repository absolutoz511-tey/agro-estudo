'use strict';
const C = window.CURSO, D = C.disc;
const tela = document.getElementById('tela');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const mistura = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const DIA = 864e5, hoje = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / DIA);

/* ---------- memória do aparelho ---------- */
const CHAVE = 'agro-ingrid-v1';
const inicial = () => ({ modulo: 7, cartas: {}, quiz: {}, enade: {}, itens: {}, rel: [], notas: {}, nome: '', passos: {}, visto: 0, ultima: '', fonte: 18, tema: '', voz: 1, dias: [], placar: {}, erros: {}, salvas: {}, hoje: { d: 0, n: 0 }, rodada: null, umToque: false, autoLer: false, vibra: true, meta: 10 });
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
/* cada pergunta: o[0] é a certa, x explica a certa, w explica cada errada */
const cartasDe = id => D[id].c.map((c, i) => ({ k: id + ':' + i, d: id, p: c[0], r: c[1], x: c[2], o: [c[1], ...c[3].map(e => e[0])], w: c[3].map(e => e[1]), dica: c[4], campo: c[5] }));
const quizDe = id => D[id].q.map((q, i) => ({ k: id + ':' + i, d: id, quiz: true, ...q }));
function registrar(q, ok) {
  if (!q.quiz) return marcarCarta(q.k, ok);
  M.quiz[q.k] = ok ? 1 : 0;
  if (!ok || M.cartas['q/' + q.k]) marcarCarta('q/' + q.k, ok);
  estudou();
}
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
  parar(); rotuloVoz(); fila = [...partes]; falando = true; player.hidden = false;
  document.getElementById('player-txt').textContent = '🔊 ' + rotulo;
  const proxima = () => {
    if (!falando) return;
    const item = fila.shift();
    if (!item) return parar();
    const u = new SpeechSynthesisUtterance([['⇌', ' em equilíbrio com '], ['→', ' vira '], ['≥', ' maior ou igual a '], ['≤', ' menor ou igual a '], ['²', ' ao quadrado '], ['³', ' ao cubo '], ['×', ' vezes '], ['÷', ' dividido por '], ['−', ' menos '], ['OH⁻', 'O H negativo']].reduce((t, [a, b]) => t.split(a).join(b), item.t));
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
const botaoVoz = document.getElementById('player-voz');
const rotuloVoz = () => botaoVoz.textContent = String(M.voz).replace('.', ',') + '×';
botaoVoz.onclick = () => { const v = [.8, .9, 1, 1.15, 1.3]; M.voz = v[(v.indexOf(M.voz) + 1) % v.length]; salvar(); rotuloVoz(); };

/* ---------- peças de tela ---------- */
let acoes = {};
tela.addEventListener('click', e => { if (e.target.matches('img.q')) return void e.target.parentElement.classList.toggle('zoom'); const b = e.target.closest('[data-a]'); if (b) acoes[b.dataset.a]?.(b); });
const mostrar = (html, a = {}) => { acoes = a; teclas = null; document.body.classList.remove('jogando'); tela.innerHTML = html; };
const barra = p => `<div class="barra" role="progressbar" aria-valuenow="${p}"><i style="width:${p}%"></i></div>`;

/* ---------- a rodada de perguntas ---------- */
const analise = (ok, titulo, porque) => `<div class="ana ${ok ? 'ok' : ''}"><b>${titulo}</b><span>${esc(porque)}</span></div>`;
const chaveQ = q => q.quiz ? 'q/' + q.k : q.k;
const todas = () => Object.keys(D).flatMap(id => [...cartasDe(id), ...quizDe(id)]);
const LETRAS = 'ABCD';
const extras = q => `${q.dica ? `<div class="bloco-x dica"><b>💡 Para lembrar</b><span>${esc(q.dica)}</span></div>` : ''}${q.campo ? `<div class="bloco-x campo"><b>🌱 No campo</b><span>${esc(q.campo)}</span></div>` : ''}`;
let teclas = null;
document.addEventListener('keydown', e => {
  if (!teclas || e.ctrlKey || e.altKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  if (e.key === 'Enter' && /^(BUTTON|A|SUMMARY)$/.test(e.target.tagName)) return;
  teclas(e);
});
function anotar(q, ok) {
  const k = chaveQ(q), p = M.placar[q.d] || [0, 0];
  M.placar[q.d] = [p[0] + (ok ? 1 : 0), p[1] + 1];
  if (ok) delete M.erros[k]; else M.erros[k] = (M.erros[k] || 0) + 1;
  if (M.hoje.d !== hoje()) M.hoje = { d: hoje(), n: 0 };
  M.hoje.n++;
  registrar(q, ok);
  salvar();
}
function perguntas(alvo, lista, { fim = '', aoFim, chave = '' } = {}) {
  let i = 0, certas = 0, seguidas = 0, erradas = [], ops, sel = null, resp = null, retomada = false;
  const g = chave && M.rodada;
  if (g && g.chave === chave && g.i > 0 && g.i < g.ks.length) {
    const mapa = new Map(todas().map(q => [chaveQ(q), q]));
    if (g.ks.every(k => mapa.has(k))) { lista = g.ks.map(k => mapa.get(k)); i = g.i; certas = g.certas; erradas = g.erradas.map(k => mapa.get(k)).filter(Boolean); retomada = true; }
  }
  const guardar = proximo => { if (!chave) return; M.rodada = proximo < lista.length ? { chave, ks: lista.map(chaveQ), i: proximo, certas, erradas: erradas.map(chaveQ) } : null; salvar(); };
  const irTopo = () => window.scrollTo(0, 0);
  const resultado = () => {
    teclas = null; document.body.classList.remove('jogando'); aoFim?.();
    const pct = Math.round(100 * certas / (lista.length || 1));
    const frase = pct === 100 ? 'Tudo certo. Pode seguir em frente.' : pct >= 70 ? 'Muito bem. Falta acertar só alguns pontos.' : pct >= 40 ? 'Está no caminho. Releia os erros e refaça.' : 'Assunto novo é assim mesmo. Leia as explicações com calma e tente de novo.';
    alvo.innerHTML = `<div class="carta destaque centro"><p class="nota-final">${pct}%</p><h3>${certas} de ${lista.length} certas</h3><p>${frase}</p></div>
      ${erradas.length ? `<button class="btn pri bloco" data-a="refazer">${erradas.length === 1 ? 'Refazer a que errei' : `Refazer só as ${erradas.length} que errei`}</button>` : ''}${fim}
      ${erradas.length ? '<h2>Onde você errou</h2><p class="fraco">Toque para abrir a explicação.</p>' + erradas.map(e => `<details class="carta erro-item"><summary>${esc(e.p)}</summary>${analise(true, '✓ Certa: ' + esc(e.o[0]), e.x)}${extras(e)}</details>`).join('') : ''}`;
    irTopo();
    if (pct >= 70) Flores.petalas(40);
  };
  const explicacao = (q, certa) => {
    const marcou = resp >= 0 ? ops[resp] : null, ok = marcou === 0;
    const titulo = ok ? `✅ Acertou!${seguidas > 1 ? ` <small>${seguidas} seguidas</small>` : ''}` : resp < 0 ? '📘 Sem problema, vamos aprender' : '❌ Ainda não';
    const outras = ops.map((o, n) => ({ o, n })).filter(z => z.o !== 0 && z.n !== resp);
    return `<div class="veredito ${ok ? 'ok' : ''}" id="retorno" tabindex="-1" role="status">${titulo}</div>
      ${!ok && resp >= 0 ? `<div class="bloco-x sua"><b>Por que a ${LETRAS[resp]} não é</b><span>${esc(q.w[marcou - 1])}</span></div>` : ''}
      <div class="bloco-x certa-x"><b>${ok ? 'Por que está certa' : `A certa é a ${LETRAS[certa]}: ${esc(q.o[0])}`}</b><span>${esc(q.x)}</span></div>
      ${extras(q)}
      <details class="outras"><summary>Por que as outras ${outras.length} não são</summary>${outras.map(z => `<div class="bloco-x"><b>${LETRAS[z.n]}) ${esc(q.o[z.o])}</b><span>${esc(q.w[z.o - 1])}</span></div>`).join('')}</details>
      <button class="btn bloco" data-a="ouvirx">🔊 Ouvir a explicação</button>`;
  };
  const desenha = () => {
    const q = lista[i];
    if (!q) return resultado();
    document.body.classList.add('jogando');
    ops ||= mistura(q.o.map((_, n) => n));
    const certa = ops.indexOf(0), salva = !!M.salvas[chaveQ(q)], respondida = resp != null;
    alvo.innerHTML = `${retomada ? '<div class="aviso">Você continuou de onde parou. <button class="btn" data-a="zerar">Começar de novo</button></div>' : ''}
      <div class="topo-q"><span class="passo">Pergunta ${i + 1} de ${lista.length}</span><span class="placar" aria-label="${certas} certas e ${erradas.length} erradas"><b class="v">✓ ${certas}</b> <b class="x">✗ ${erradas.length}</b></span></div>
      ${barra(Math.round(100 * (i + (respondida ? 1 : 0)) / lista.length))}
      <div class="ferr"><span class="tag">${ICONE[q.d]} ${esc(D[q.d].nome)}</span><button data-a="menor" aria-label="Diminuir a letra">A−</button><button data-a="maior" aria-label="Aumentar a letra">A+</button><button data-a="salva" aria-pressed="${salva}" aria-label="Salvar esta pergunta">${salva ? '⭐' : '☆'}</button><button data-a="ouvirq" aria-label="Ouvir a pergunta">🔊</button></div>
      <p class="enunciado" id="enun">${esc(q.p)}</p>
      <div role="radiogroup" aria-labelledby="enun">${ops.map((o, n) => {
        const cl = !respondida ? (n === sel ? 'marcada' : '') : o === 0 ? 'certa' : n === resp ? 'errada' : 'apagada';
        const selo = !respondida ? '' : o === 0 ? '<em>✓ certa</em>' : n === resp ? '<em>✗ sua</em>' : '';
        return `<button class="op alt ${cl}" role="radio" aria-checked="${n === (respondida ? resp : sel)}" data-a="marca" data-n="${n}" ${respondida ? 'disabled' : ''}><i>${LETRAS[n]}</i><span>${esc(q.o[o])}</span>${selo}</button>`; }).join('')}</div>
      ${respondida ? explicacao(q, certa) : ''}
      <div class="acao">${respondida
        ? `<button class="btn pri bloco" data-a="prox">${i === lista.length - 1 ? 'Ver resultado' : 'Próxima pergunta'} →</button>`
        : `<button class="btn" data-a="naosei">Não sei</button><button class="btn pri" data-a="confirma" ${sel == null ? 'disabled' : ''}>${sel == null ? 'Escolha uma' : 'Confirmar ' + LETRAS[sel]}</button>`}</div>
      ${respondida ? '<p class="fraco">Pergunta e explicação escritas por IA. Na dúvida, confira com o professor.</p>' : ''}`;
  };
  const marcar = n => {
    if (resp != null) return;
    sel = n;
    if (M.umToque) return confirmar();
    alvo.querySelectorAll('.alt').forEach((b, k) => { b.classList.toggle('marcada', k === n); b.setAttribute('aria-checked', k === n); });
    const c = alvo.querySelector('[data-a=confirma]'); c.disabled = false; c.textContent = 'Confirmar ' + LETRAS[n];
  };
  const confirmar = (valor = sel) => {
    if (resp != null || valor == null) return;
    parar(); resp = valor; retomada = false;
    const q = lista[i], ok = resp >= 0 && ops[resp] === 0;
    if (ok) { certas++; seguidas++; } else { seguidas = 0; erradas.push(q); if (M.vibra) navigator.vibrate?.(120); }
    anotar(q, ok); guardar(i + 1); desenha();
    if (ok) Flores.petalas(seguidas > 2 ? 26 : 14);
    const r = document.getElementById('retorno'); r.focus({ preventScroll: true }); r.scrollIntoView({ block: 'start', behavior: 'smooth' });
    if (M.autoLer) lerExplicacao();
  };
  const lerPergunta = () => falar([{ t: lista[i].p }, ...ops.map((o, n) => ({ t: 'Letra ' + LETRAS[n] + '. ' + lista[i].o[o] }))], 'Pergunta');
  const lerExplicacao = () => { const q = lista[i], marcou = resp >= 0 ? ops[resp] : 0; falar([...(marcou ? [{ t: 'Por que a sua não é. ' + q.w[marcou - 1] }] : []), { t: 'A resposta certa é: ' + q.o[0] + '. ' + q.x }, { t: 'Para lembrar. ' + (q.dica || '') }, { t: 'No campo. ' + (q.campo || '') }], 'Explicação'); };
  const seguir = () => { if (resp == null) return; parar(); i++; ops = null; sel = null; resp = null; desenha(); irTopo(); };
  const letra = d => { M.fonte = Math.min(23, Math.max(15, M.fonte + d)); salvar(); aplicarAparencia(); };
  Object.assign(acoes, {
    marca: b => marcar(+b.dataset.n),
    confirma: () => confirmar(),
    naosei: () => confirmar(-1),
    prox: seguir,
    menor: () => letra(-1), maior: () => letra(1),
    salva: b => { const k = chaveQ(lista[i]); if (M.salvas[k]) delete M.salvas[k]; else M.salvas[k] = 1; salvar(); const s = !!M.salvas[k]; b.textContent = s ? '⭐' : '☆'; b.setAttribute('aria-pressed', s); },
    ouvirq: lerPergunta, ouvirx: lerExplicacao,
    zerar: () => { M.rodada = null; salvar(); lista = mistura(lista); i = certas = seguidas = 0; erradas = []; ops = null; sel = resp = null; retomada = false; desenha(); irTopo(); },
    refazer: () => { lista = mistura(erradas); erradas = []; i = certas = seguidas = 0; ops = null; sel = resp = null; desenha(); irTopo(); } });
  teclas = e => {
    const n = 'abcd'.indexOf(e.key.toLowerCase()), m = '1234'.indexOf(e.key);
    if (n >= 0 || m >= 0) marcar(n >= 0 ? n : m);
    else if (e.key === 'Enter') resp == null ? confirmar() : seguir();
  };
  desenha();
}

/* ---------- desempenho e listas guardadas ---------- */
const desempenho = () => Object.entries(M.placar).filter(([id, v]) => D[id] && v[1]).map(([id, v]) => ({ id, certas: v[0], total: v[1], pct: Math.round(100 * v[0] / v[1]) })).sort((a, b) => a.pct - b.pct || b.total - a.total);
function telaDesempenho() {
  const l = desempenho(), t = l.reduce((s, x) => s + x.total, 0), c = l.reduce((s, x) => s + x.certas, 0);
  if (!t) return mostrar('<p class="centro">Ainda não há respostas. Faça a primeira rodada em qualquer matéria.</p><a class="btn pri bloco" href="#/curso">Escolher matéria</a>');
  mostrar(`<div class="carta destaque centro"><p class="nota-final">${Math.round(100 * c / t)}%</p><p>${c} ${c === 1 ? 'acerto' : 'acertos'} em ${t} ${t === 1 ? 'resposta' : 'respostas'} · ${sequencia()} ${sequencia() === 1 ? 'dia seguido' : 'dias seguidos'}</p></div>
    <a class="btn pri bloco" href="#/d/${l[0].id}/praticar">Treinar a mais fraca: ${esc(D[l[0].id].nome)}</a>
    <h2>Por matéria, da mais fraca para a mais forte</h2>${l.map(x => `<a class="materia" style="${COR(x.id)}" href="#/d/${x.id}"><span class="ico">${ICONE[x.id]}</span><span class="txt"><b>${esc(D[x.id].nome)}</b><small>${x.certas} de ${x.total} · ${x.pct}%</small>${barra(x.pct)}</span><span class="seta">›</span></a>`).join('')}`);
}
function lerArquivoDe(tipo) {
  const mapa = tipo === 'salvas' ? M.salvas : M.erros;
  return todas().filter(q => mapa[chaveQ(q)]).sort((a, b) => (M.erros[chaveQ(b)] || 0) - (M.erros[chaveQ(a)] || 0));
}
function verdadeiroFalso(alvo, id) {
  const lista = mistura(cartasDe(id)).map(c => {
    const n = Math.random() < .5 ? 0 : 1 + (Math.random() * c.w.length | 0);
    return { ...c, n, certo: n === 0 };
  });
  let i = 0, ok = 0, dada = null;
  const desenha = () => {
    const c = lista[i];
    if (!c) return alvo.innerHTML = `<div class="carta destaque"><h3>${ok} de ${lista.length} certas</h3></div>`;
    alvo.innerHTML = `<p class="passo">Verdadeiro ou falso ${i + 1} de ${lista.length}</p><div class="carta"><p class="fraco">${esc(c.p)}</p><p><b>${esc(c.o[c.n])}</b></p>
      ${dada == null ? '<div class="linha"><button class="btn" data-a="v">Verdadeiro</button><button class="btn" data-a="f">Falso</button></div>'
        : `<p class="resultado">${dada === c.certo ? '✅ Acertou.' : '❌ Errado.'} A frase é ${c.certo ? 'verdadeira' : 'falsa'}.</p>
        ${c.certo ? '' : analise(false, 'Por que está errada', c.w[c.n - 1])}${analise(true, 'Certa: ' + esc(c.r), c.x)}${extras(c)}
        <button class="btn pri bloco" data-a="segue">Próxima →</button>`}</div>`;
  };
  const dar = v => { dada = v; const c = lista[i]; if (v === c.certo) ok++; anotar(c, v === c.certo); desenha(); };
  Object.assign(acoes, { v: () => dar(true), f: () => dar(false), segue: () => { i++; dada = null; desenha(); } });
  desenha();
}
function ligar(alvo, id) {
  const pares = mistura(D[id].c).slice(0, 4), direita = mistura(pares.map((_, i) => i));
  const feitos = new Set(); let sel = null, msg = 'Toque numa pergunta e depois na resposta dela.', nota = '';
  const desenha = () => {
    alvo.innerHTML = `<p class="passo">${feitos.size === pares.length ? '🌱 Tudo ligado!' : msg}</p>${nota}
      ${pares.map((p, i) => `<button class="op ${feitos.has(i) ? 'certa' : sel === i ? 'marcada' : ''}" data-a="esq" data-n="${i}">${esc(p[0])}</button>`).join('')}
      <h2>Respostas</h2>${direita.map(i => `<button class="op ${feitos.has(i) ? 'certa' : ''}" data-a="dir" data-n="${i}">${esc(pares[i][1])}</button>`).join('')}`;
  };
  Object.assign(acoes, {
    esq: b => { if (!feitos.has(+b.dataset.n)) { sel = +b.dataset.n; msg = 'Agora toque na resposta.'; desenha(); } },
    dir: b => {
      if (sel == null) return;
      const n = +b.dataset.n;
      if (pares[n][1] === pares[sel][1]) { feitos.add(sel); msg = '✅ Certo.'; nota = analise(true, esc(pares[sel][1]), pares[sel][2]); estudou(); }
      else { msg = '❌ Errado. Tente de novo.'; nota = analise(false, 'Essa resposta é de outra pergunta', `“${pares[n][1]}” responde: ${pares[n][0]}`); }
      sel = null; desenha(); window.scrollTo(0, 0);
    } });
  desenha();
}
function ordenar(alvo, id) {
  const e = mistura(D[id].e)[0];
  let ordem = mistura(e.p.map((_, i) => i)), feito = 0, msg = 'Toque nos passos na ordem certa.';
  const desenha = () => {
    alvo.innerHTML = `<div class="carta"><h3>${esc(e.n)}</h3><p>${feito === e.p.length ? '🌱 Ordem completa!' : esc(msg)}</p>
      <ol class="passos">${e.p.slice(0, feito).map(p => `<li>${esc(p)}</li>`).join('')}</ol>
      ${ordem.filter(i => i >= feito).map(i => `<button class="op" data-a="passo" data-n="${i}">${esc(e.p[i])}</button>`).join('')}</div>`;
  };
  acoes.passo = b => {
    const n = +b.dataset.n;
    if (n === feito) { feito++; msg = '✅ Isso.'; estudou(); }
    else msg = `❌ Errado: “${e.p[n]}” é o passo ${n + 1}. Agora falta o passo ${feito + 1}${feito ? ', que vem depois de “' + e.p[feito - 1] + '”' : ', o que começa tudo'}.`;
    desenha();
  };
  desenha();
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

/* ---------- matérias: ícone, cor e caminho de estudo ---------- */
const ICONE = {gestao_ambiental:'🌎',direito:'⚖️',ia_empreend:'💡',gestao_rural:'📊',metodologia:'🔬',comercializacao:'🛒',desenho:'📐',intro_agro:'👩‍🌾',cidadania:'🤝',bio_vegetal:'🌿',calculo_fisica:'🧮',edafologia:'🟤',libras:'🤟',entomologia:'🐞',quimica:'🧪',ingles:'💬',geotec:'🛰️',morfologia:'🍃',espanhol:'🗨️',fertilidade:'🌱',conservacao:'⛰️',bioquimica:'🧬',mecanizacao:'🚜',fisiologia:'🌻',quimica_agricola:'⚗️',microbiologia:'🦠',anatomia_animal:'🐄',zootecnia:'🐂',estatistica:'📈',horticultura:'🥬',hidraulica:'💧',genetica:'🧬',culturas1:'🌽',fitopatologia:'🍂',tecnologia_prod:'🏭',sementes:'🌰',estagio1:'📓',extensao:'📣',agrometeo:'⛅',estagio2:'📔',plantas_invasoras:'🌾',silvicultura:'🌲',culturas2:'☕',tcc1:'📝',fruticultura:'🍊',paisagismo:'🌷',tcc2:'🎓'};
const COR = id => `--m:${(Object.keys(D).indexOf(id) * 47 + 90) % 360}`;
const PASSOS = [['ler', '📖', 'Ler e ouvir', 'Um assunto por vez'], ['ver', '🖼️', 'Ver os desenhos', 'Esquemas que resumem'], ['cartoes', '🃏', 'Memorizar', 'Marque a resposta certa'], ['praticar', '✏️', 'Praticar', 'Questões de treino']];
const feitos = id => PASSOS.filter(p => M.passos[id]?.[p[0]]).length;
function concluir(id, passo) { (M.passos[id] ||= {})[passo] = 1; estudou(); }
const proximoPasso = id => PASSOS.find(p => !M.passos[id]?.[p[0]]);
function botaoSeguinte(id, passo) {
  const p = PASSOS[PASSOS.findIndex(x => x[0] === passo) + 1];
  return p ? `<a class="btn pri bloco" href="#/d/${id}/${p[0]}" data-troca>Próximo passo: ${p[2]} →</a><a class="btn bloco" href="#/d/${id}" data-troca>Voltar para a matéria</a>`
    : `<p><b>Você terminou o caminho desta matéria. 🎉</b></p><a class="btn pri bloco" href="#/d/${id}" data-troca>Voltar para a matéria</a>`;
}
tela.addEventListener('click', e => { const a = e.target.closest('a[data-troca]'); if (a) { e.preventDefault(); location.replace(a.getAttribute('href')); } });
const cartaDisc = id => `<a class="materia" style="${COR(id)}" href="#/d/${id}"><span class="ico">${ICONE[id]}</span><span class="txt"><b>${esc(D[id].nome)}</b><small>${feitos(id) === 4 ? '✅ Concluída' : feitos(id) ? `${feitos(id)} de 4 passos` : 'Começar'}</small>${barra(feitos(id) * 25)}</span><span class="seta">›</span></a>`;
const vencidas = () => Object.keys(D).flatMap(id => [...cartasDe(id), ...quizDe(id)]).filter(c => vencida(c.quiz ? 'q/' + c.k : c.k));

/* ---------- primeira vez e início ---------- */
let instalador = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalador = e; if (!location.hash || location.hash === '#/hoje') telaHoje(); });
const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const opcoesModulo = () => C.modulos.map(m => `<option value="${m.n}" ${m.n === M.modulo ? 'selected' : ''}>Módulo ${m.n}: ${m.d.map(i => D[i].nome.split(/[:,]| e /)[0]).join(', ')}</option>`).join('');
function boasVindas() {
  mostrar(`<div class="carta destaque centro"><span class="grande">🌱</span><h2>Oi, Ingrid!</h2><p>Aqui você estuda uma matéria em <b>4 passos</b>:</p></div>
    <ol class="resumo">${PASSOS.map(p => `<li><span>${p[1]}</span><b>${p[2]}</b></li>`).join('')}</ol>
    <label for="mod">Em qual módulo você está?</label><select id="mod">${opcoesModulo()}</select>
    <label for="nome">Seu nome completo (vai nos seus PDFs)</label><input id="nome" autocomplete="name" value="${esc(M.nome)}" placeholder="Ingrid …">
    <button class="btn pri bloco" data-a="ok">Começar</button><p class="fraco centro">Dá para mudar depois.</p>`,
    { ok: () => { M.modulo = +document.getElementById('mod').value; M.nome = document.getElementById('nome').value.trim().slice(0, 60); M.visto = 1; salvar(); telaHoje(); window.scrollTo(0, 0); } });
}
function metaDoDia() {
  const n = M.hoje.d === hoje() ? M.hoje.n : 0;
  return `<div class="meta"><span>${n >= M.meta ? '🎉 Meta de hoje cumprida' : `Meta de hoje: ${n} de ${M.meta} perguntas`}</span>${barra(Math.min(100, Math.round(100 * n / M.meta)))}</div>`;
}
function telaHoje() {
  if (!M.visto) return boasVindas();
  const mod = C.modulos[M.modulo - 1], n = vencidas().length;
  const id = (M.ultima && D[M.ultima] && proximoPasso(M.ultima)) ? M.ultima : mod.d.find(proximoPasso) || mod.d[0];
  const p = proximoPasso(id) || PASSOS[3];
  const h = new Date().getHours(), s = sequencia();
  mostrar(`<p class="ola">${h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}, Ingrid 🌱${s > 1 ? ` <span class="fraco">· ${s} dias seguidos</span>` : ''}</p>
    ${metaDoDia()}
    <a class="agora" href="#/d/${id}/${p[0]}"><small>Continue daqui</small><b>${ICONE[id]} ${esc(D[id].nome)}</b><span>${p[1]} ${p[2]} →</span></a>
    ${n ? `<a class="btn bloco" href="#/treinar/revisao">🔁 Revisar o que errei ou está na hora (${n})</a>` : ''}
    <div class="grade tres"><a class="atalho" href="#/treinar/erros"><span>🩹</span>Meus erros (${Object.keys(M.erros).length})</a><a class="atalho" href="#/treinar/salvas"><span>⭐</span>Salvas (${Object.keys(M.salvas).length})</a><a class="atalho" href="#/desempenho"><span>📈</span>Meu desempenho</a></div>
    ${Flores.jardim(Object.values(M.placar).reduce((t, v) => t + v[0], 0))}
    <h2>Suas matérias agora</h2>${mod.d.map(cartaDisc).join('')}
    <p class="centro"><a href="#/curso">Ver todas as matérias do curso</a></p>
    <h2>Anotar no campo</h2><div class="grade"><a class="atalho" href="#/ficha/solo"><span>🟤</span>Ficha de solo</a><a class="atalho" href="#/ficha/inseto"><span>🐞</span>Ficha de inseto</a></div>
    ${instalado() ? '' : `<button class="btn bloco" data-a="instalar">📲 Deixar o app na tela do celular</button>`}`,
    { instalar: async () => { if (instalador) { instalador.prompt(); instalador = null; } else alert('Android (Chrome): toque nos 3 pontinhos ⋮ e em “Adicionar à tela inicial”.\n\niPhone (Safari): toque em Compartilhar e em “Adicionar à Tela de Início”.'); } });
}
function telaCurso() {
  mostrar(`<input id="busca" type="search" placeholder="🔎 Procurar matéria ou assunto" aria-label="Procurar"><div id="lista"></div>`);
  const lista = document.getElementById('lista');
  const limpa = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const grupo = m => `<details><summary>Módulo ${m.n} <small class="fraco">${m.d.map(i => ICONE[i]).join(' ')}</small></summary>${m.d.map(cartaDisc).join('')}</details>`;
  const desenha = q => {
    if (q) {
      const achou = Object.keys(D).filter(id => limpa(D[id].nome + ' ' + D[id].t.flat().join(' ') + ' ' + D[id].c.flat().join(' ')).includes(limpa(q)));
      return lista.innerHTML = achou.map(cartaDisc).join('') || '<p class="centro">Nada encontrado. Tente uma palavra só.</p>';
    }
    lista.innerHTML = `<h2>Agora: módulo ${M.modulo}</h2>${C.modulos[M.modulo - 1].d.map(cartaDisc).join('')}<h2>Outros módulos</h2>${C.modulos.filter(m => m.n !== M.modulo).map(grupo).join('')}
      <p class="fraco">Grade semipresencial da UniCesumar (dez/2026). A ordem da sua turma pode ser outra.</p>`;
  };
  document.getElementById('busca').oninput = e => desenha(e.target.value.trim());
  desenha('');
}

/* ---------- matéria ---------- */
function telaDisc(id, aba, modo) {
  const d = D[id];
  if (!d) return telaCurso();
  M.ultima = id; salvar();
  aba = { entender: 'ler', exercicios: 'praticar' }[aba] || aba;
  if (!aba) {
    const prox = proximoPasso(id), temOficial = window.ENADE.some(q => (C.enadeDisc[q.id] || []).includes(id));
    mostrar(`<div class="capa" style="${COR(id)}"><span class="grande">${ICONE[id]}</span><p>${esc(d.r)}</p></div>
      <h2>Seu caminho</h2><ol class="caminho">${PASSOS.map((p, i) => `<li class="${M.passos[id]?.[p[0]] ? 'feito' : prox?.[0] === p[0] ? 'vez' : ''}"><a href="#/d/${id}/${p[0]}"><i>${M.passos[id]?.[p[0]] ? '✓' : i + 1}</i><span><b>${p[2]}</b><small>${p[3]}</small></span><em>›</em></a></li>`).join('')}</ol>
      <h2>Se quiser mais</h2><div class="grade">
        <a class="atalho" href="#/d/${id}/mentalizar"><span>🧘</span>Mentalizar</a>
        <a class="atalho" href="#/d/${id}/anotar"><span>🗒️</span>Anotações</a>
        <a class="atalho" href="#/d/${id}/relatorio"><span>📝</span>Relatório</a>
        <button class="atalho" data-a="pdfresumo"><span>📄</span>PDF da matéria</button>
        ${temOficial ? `<a class="atalho" href="#/d/${id}/oficial"><span>🏛️</span>Questões de prova</a>` : `<a class="atalho" href="#/d/${id}/oficial"><span>🔗</span>Fontes</a>`}
        ${CALC[id] ? `<a class="atalho" href="#/d/${id}/calcular"><span>🧮</span>Calculadora</a>` : ''}
        ${id === 'entomologia' ? `<a class="atalho" href="#/d/${id}/identificar"><span>🔍</span>Identificar inseto</a>` : ''}
      </div>`, { pdfresumo: () => resumoPDF(id) });
    return;
  }
  mostrar('<div id="aba"></div>');
  const alvo = document.getElementById('aba');
  if (aba === 'ler') {
    let i = 0;
    const um = () => {
      const t = d.t[i], fim = i === d.t.length - 1;
      alvo.innerHTML = `<p class="passo">Assunto ${i + 1} de ${d.t.length}</p>${barra(Math.round(100 * (i + 1) / d.t.length))}
        <article class="leitura"><h2>${esc(t[0])}</h2><p class="frase" id="lendo">${esc(t[1])}</p><button class="btn" data-a="ouvir">🔊 Ouvir</button></article>
        ${fim ? `<button class="btn bloco" data-a="ant" ${i ? '' : 'hidden'}>← Anterior</button>${botaoSeguinte(id, 'ler')}` : `<div class="linha"><button class="btn" data-a="ant" ${i ? '' : 'disabled'}>← Anterior</button><button class="btn pri" data-a="prox">Próximo →</button></div>`}
        <p class="fraco">Texto de estudo escrito por IA. Confira com o material do professor.</p>`;
      if (fim) concluir(id, 'ler');
    };
    const ir = n => { parar(); i = n; um(); window.scrollTo(0, 0); };
    Object.assign(acoes, { ant: () => ir(i - 1), prox: () => ir(i + 1), ouvir: () => falar([{ t: d.t[i][0] + '. ' + d.t[i][1], el: document.getElementById('lendo') }], d.t[i][0]) });
    um();
  } else if (aba === 'ver') {
    alvo.innerHTML = `${figura(id)}${d.e.map(esquema).join('')}<button class="btn pri bloco" data-a="visto">Entendi os desenhos ✓</button><div id="depois"></div>`;
    acoes.visto = b => { concluir(id, 'ver'); b.hidden = true; document.getElementById('depois').innerHTML = botaoSeguinte(id, 'ver'); };
  } else if (aba === 'cartoes') {
    perguntas(alvo, mistura(cartasDe(id)), { chave: id + '/cartoes', fim: botaoSeguinte(id, 'cartoes'), aoFim: () => concluir(id, 'cartoes') });
  } else if (aba === 'praticar') {
    const jogos = [['vf', '⚖️', 'Verdadeiro ou falso'], ['ligar', '🔗', 'Ligar pares'], ['ordem', '🔢', 'Pôr em ordem']];
    if (!modo) {
      perguntas(alvo, mistura(quizDe(id)), { chave: id + '/praticar', aoFim: () => concluir(id, 'praticar'), fim: `${botaoSeguinte(id, 'praticar')}<h2>Outros jeitos de treinar</h2><div class="grade">${jogos.map(j => `<a class="atalho" href="#/d/${id}/praticar/${j[0]}"><span>${j[1]}</span>${j[2]}</a>`).join('')}</div>` });
    } else {
      ({ vf: () => verdadeiroFalso(alvo, id), ligar: () => ligar(alvo, id), ordem: () => ordenar(alvo, id) })[modo]?.();
      alvo.insertAdjacentHTML('afterend', `<a class="btn bloco" href="#/d/${id}">Voltar para a matéria</a>`);
    }
  } else if (aba === 'mentalizar') {
    const frases = d.m.match(/[^.!?]+[.!?]+/g) || [d.m];
    alvo.innerHTML = `<p class="centro">Feche os olhos e só escute.</p><button class="btn pri bloco" data-a="ment">🔊 Começar</button><article class="leitura">${frases.map((f, i) => `<p class="frase" id="f${i}">${esc(f.trim())}</p>`).join('')}</article>`;
    acoes.ment = () => falar(frases.map((t, i) => ({ t, el: document.getElementById('f' + i) })), 'Mentalização', 2500);
  } else if (aba === 'anotar') {
    alvo.innerHTML = `<label for="nota">Minhas anotações desta matéria</label><textarea id="nota" class="alta" placeholder="Escreva aqui. Salva sozinho.">${esc(M.notas[id])}</textarea><p class="fraco">Salva sozinho, só neste aparelho.</p>`;
    document.getElementById('nota').oninput = e => { M.notas[id] = e.target.value; salvar(); };
  } else if (aba === 'calcular' && CALC[id]) {
    alvo.innerHTML = CALC[id].map((c, k) => `<details class="carta" ${k ? '' : 'open'}><summary>🧮 ${c[0]}</summary>${c[1].map(f => `<label for="c${k}_${f[0]}">${f[1]}</label><input id="c${k}_${f[0]}" inputmode="decimal">`).join('')}<button class="btn pri bloco" data-a="calc" data-n="${k}">Calcular</button><p class="resultado" id="r${k}" aria-live="polite"></p></details>`).join('');
    acoes.calc = b => {
      const k = +b.dataset.n, c = CALC[id][k], v = {};
      c[1].forEach(f => v[f[0]] = num(`c${k}_${f[0]}`));
      const falta = Object.values(v).some(x => !Number.isFinite(x) || x < 0);
      const texto = falta ? 'Preencha todos os campos com números.' : c[2](v);
      document.getElementById('r' + k).innerHTML = /∞|NaN/.test(texto) ? 'Não dá para dividir por zero. Confira os valores.' : texto;
    };
  } else if (aba === 'identificar') {
    chave(alvo);
  } else if (aba === 'relatorio') {
    formulario(alvo, 'estudo', id);
  } else {
    const qs = window.ENADE.filter(q => q.n != null && (C.enadeDisc[q.id] || []).includes(id));
    alvo.innerHTML = `${qs.length ? '<h2>Caíram no ENADE</h2>' + qs.map(linhaEnade).join('') + '<p class="fraco">A questão é a original do Inep; a ligação com a matéria foi feita por IA.</p>' : ''}
      <h2>Onde conferir</h2>${(FONTES[id] || []).concat(FONTES.geral).map(f => `<a class="carta" href="${f[1]}" target="_blank" rel="noopener">${esc(f[0])} ↗</a>`).join('')}`;
  }
}

/* ---------- revisão ---------- */
function telaTreinar(tipo = 'revisao') {
  mostrar('<div id="jogo"></div>');
  let lista = tipo === 'salvas' || tipo === 'erros' ? lerArquivoDe(tipo) : vencidas();
  if (!lista.length && tipo === 'salvas') return mostrar('<p class="centro">Nenhuma pergunta salva. Toque na estrela ☆ durante uma pergunta.</p><a class="btn pri bloco" href="#/hoje">Voltar ao início</a>');
  if (!lista.length && tipo === 'erros') return mostrar('<p class="centro">Nenhum erro pendente. 🌱</p><a class="btn pri bloco" href="#/hoje">Voltar ao início</a>');
  if (!lista.length) lista = C.modulos[M.modulo - 1].d.flatMap(cartasDe);
  lista = tipo === 'revisao' ? mistura(lista).slice(0, M.meta) : mistura(lista.slice(0, 20));
  perguntas(document.getElementById('jogo'), lista, { chave: 'treinar/' + tipo, fim: '<a class="btn bloco" href="#/hoje">Voltar ao início</a>' });
}

/* ---------- ENADE ---------- */
const nomeQ = q => `ENADE ${q.ano} · ${q.disc ? 'Discursiva' : 'Questão'} ${q.id.slice(-2)}`;
const marcaQ = q => M.enade[q.id] == null ? '' : q.disc ? 'feita' : q.g === 'ANULADA' ? '' : M.enade[q.id] === q.g ? 'certa' : 'errada';
function linhaEnade(q) {
  return `<a class="carta" href="#/q/${q.id}"><b>${nomeQ(q)}</b> ${{ certa: '✅', errada: '❌', feita: '📝' }[marcaQ(q)] || ''}</a>`;
}
function telaEnade(ano = '2023', parte = 'esp') {
  const qs = window.ENADE.filter(q => q.n != null && String(q.ano) === ano && !!C.enadeDisc[q.id] === (parte === 'esp'));
  const livre = qs.find(q => M.enade[q.id] == null && q.g !== 'ANULADA') || qs[0];
  const aba = (on, href, t) => `<a class="${on ? 'on' : ''}" href="${href}" data-troca>${t}</a>`;
  mostrar(`<p class="centro">Questões de prova de verdade, do jeito que saíram.</p>
    <div class="alterna">${aba(ano === '2023', `#/enade/2023/${parte}`, 'Prova 2023')}${aba(ano === '2019', `#/enade/2019/${parte}`, 'Prova 2019')}</div>
    <div class="alterna">${aba(parte === 'esp', `#/enade/${ano}/esp`, 'Agronomia')}${aba(parte === 'geral', `#/enade/${ano}/geral`, 'Conhecimentos gerais')}</div>
    <a class="btn pri bloco" href="#/q/${livre.id}">▶ Responder a próxima</a>
    <p class="fraco centro">Ou escolha o número:</p><div class="numeros">${qs.map(q => `<a class="${marcaQ(q)}" href="#/q/${q.id}">${q.disc ? 'D' : ''}${+q.id.slice(-2)}</a>`).join('')}</div>`);
}
const cobra = q => C.coment[q.id]?.k ? `<div class="bloco-x dica"><b>🎯 O que a questão cobra</b><span>${esc(C.coment[q.id].k)}</span></div>` : '';
function comentario(q, marcada) {
  const c = C.coment[q.id];
  const nota = '<p class="fraco">Explicação escrita por IA para estudo, conferida com o gabarito. Não é do Inep.</p>';
  if (c.x) return `<div class="aviso">${esc(c.x)}</div>${cobra(q)}`;
  const acertou = marcada === q.g;
  if (c.s) {
    const meus = c.s['ABCDE'.indexOf(marcada)].split(','), certas = c.s['ABCDE'.indexOf(q.g)].split(',');
    const frase = ([n, v, t]) => analise(v, `${n} · ${v ? '✓ Certa' : '✗ Errada'}${v && !meus.includes(n) ? ' · você deixou de fora' : !v && meus.includes(n) ? ' · você marcou como certa' : ''}`, t);
    const trocadas = c.i.filter(([n]) => meus.includes(n) !== certas.includes(n)), resto = c.i.filter(x => !trocadas.includes(x));
    return `${cobra(q)}<div class="bloco-x certa-x"><b>Certas: ${certas.join(', ')} → letra ${q.g}</b><span>Você marcou ${marcada} (${meus.join(', ')}).</span></div>
      ${trocadas.length ? '<h3>Onde a sua resposta se perdeu</h3>' + trocadas.map(frase).join('') + (resto.length ? `<details class="outras"><summary>Ver as outras ${resto.length} frases</summary>${resto.map(frase).join('')}</details>` : '') : '<h3>Frase por frase</h3>' + resto.map(frase).join('')}${nota}`;
  }
  if (c.i) return `${cobra(q)}<div class="bloco-x certa-x"><b>A letra certa é ${q.g}</b><span>Você marcou ${marcada}.</span></div><h3>Uma de cada vez</h3>${c.i.map(([n, v, t]) => analise(v, `Asserção ${n} · ${v ? '✓ Verdadeira' : '✗ Falsa'}`, t)).join('')}
    ${c.f ? `<div class="bloco-x"><b>Como elas se ligam</b><span>${esc(c.f)}</span></div>` : ''}${nota}`;
  const outras = [...'ABCDE'].filter(l => l !== q.g && l !== marcada);
  return `${cobra(q)}${acertou ? '' : `<div class="bloco-x sua"><b>Por que a ${marcada} não é</b><span>${esc(c.a[marcada])}</span></div>`}
    <div class="bloco-x certa-x"><b>${acertou ? 'Por que está certa' : 'A certa é a ' + q.g}</b><span>${esc(c.a[q.g])}</span></div>
    <details class="outras"><summary>Por que as outras ${outras.length} não são</summary>${outras.map(l => `<div class="bloco-x"><b>${l})</b><span>${esc(c.a[l])}</span></div>`).join('')}</details>${nota}`;
}
function conferirDiscursiva(q) {
  const itens = C.coment[q.id].d, meus = M.itens[q.id] || [];
  return `<details class="carta" id="conferir"><summary>✔️ Conferir minha resposta</summary><p>Marque o que a sua resposta tem. O que ficar sem marcar é o que faltou.</p>
    ${itens.map((t, n) => `<label class="item"><input type="checkbox" data-item="${n}" ${meus[n] ? 'checked' : ''}> <span>${esc(t)}</span></label>`).join('')}
    <p class="resultado" id="nota-d" aria-live="polite"></p><p class="fraco">Lista escrita por IA como guia. A resposta esperada oficial está abaixo.</p></details>`;
}
function ligarDiscursiva(q) {
  const caixas = [...document.querySelectorAll('[data-item]')];
  const conta = () => { const n = caixas.filter(x => x.checked).length; document.getElementById('nota-d').textContent = `${n} de ${caixas.length} pontos.`; };
  caixas.forEach(x => x.onchange = () => { (M.itens[q.id] ||= [])[+x.dataset.item] = x.checked ? 1 : 0; estudou(); conta(); });
  conta();
}
function telaQuestao(id) {
  const q = window.ENADE.find(x => x.id === id);
  const ano = window.ENADE.find(x => x.id === q?.ano + '-padrao');
  if (!q || !ano) return telaEnade();
  const lista = window.ENADE.filter(x => x.n != null && x.ano === q.ano && !!C.enadeDisc[x.id] === !!C.enadeDisc[id]);
  const prox = lista[lista.indexOf(q) + 1];
  const desenha = () => {
    const r = M.enade[id];
    let resposta;
    if (q.disc) resposta = `${cobra(q)}<label for="disc">Minha resposta</label><textarea id="disc">${esc(r)}</textarea>${conferirDiscursiva(q)}<details class="carta"><summary>Ver a resposta oficial esperada</summary>${ano.padrao.map(p => `<div class="rolar"><img class="q" loading="lazy" src="${p}" alt="Padrão de resposta oficial do Inep"></div>`).join('')}</details>`;
    else if (q.g === 'ANULADA') resposta = comentario(q);
    else resposta = `<p class="passo">Qual a sua resposta?</p><div class="letras">${'ABCDE'.split('').map(l => `<button class="${r == null ? '' : l === q.g ? 'certa' : l === r ? 'errada' : ''}" data-a="marca" data-l="${l}">${l}</button>`).join('')}</div>
      ${r == null ? '' : `<div class="veredito ${r === q.g ? 'ok' : ''}" id="retorno" tabindex="-1" role="status">${r === q.g ? '✅ Acertou!' : '❌ Ainda não. A certa é a ' + q.g + '.'}</div>${comentario(q, r)}<button class="btn bloco" data-a="refaz">Refazer esta questão</button>`}`;
    mostrar(`<p class="passo">${nomeQ(q)}</p>${q.img.map(p => `<div class="rolar"><img class="q" src="${p}" alt="${nomeQ(q)}, imagem do caderno original"></div>`).join('')}
      <p class="fraco centro">🔍 Toque na imagem para aumentar</p>${resposta}
      ${prox ? `<a class="btn ${r != null || q.disc || q.g === 'ANULADA' ? 'pri' : ''} bloco" href="#/q/${prox.id}" data-troca>Próxima questão →</a>` : ''}
      <p class="fraco centro">Fonte: Inep. <a href="${ano.urls[0]}" target="_blank" rel="noopener">Prova</a> · <a href="${ano.urls[1]}" target="_blank" rel="noopener">Gabarito</a> · <a href="${ano.urls[2]}" target="_blank" rel="noopener">Padrão</a></p>`,
      { marca: b => { if (M.enade[id] != null) return; M.enade[id] = b.dataset.l; estudou(); desenha(); document.getElementById('retorno').scrollIntoView({ block: 'start', behavior: 'smooth' }); }, refaz: () => { delete M.enade[id]; salvar(); desenha(); } });
    const t = document.getElementById('disc');
    if (t) { t.oninput = () => { M.enade[id] = t.value; salvar(); }; ligarDiscursiva(q); }
  };
  desenha();
}

/* ---------- PDF ---------- */
const hojeBR = () => new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
const nomePDF = () => (M.nome || '').trim() || 'Ingrid';
async function abrirPDF(doc, voltar) {
  parar();
  const alvo = document.getElementById('tela');
  mostrar(`<p class="centro">Desenhando o seu PDF… 🌱</p>`);
  const { blob, paginas } = await PDF.gerar({ nome: nomePDF(), data: hojeBR(), ...doc });
  const limpo = (doc.titulo || 'agro').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\w ]+/g, '').trim().slice(0, 40) || 'agro';
  const arq = new File([blob], limpo + '.pdf', { type: 'application/pdf' });
  const manda = !!navigator.canShare?.({ files: [arq] });
  const url = URL.createObjectURL(blob);
  mostrar(`<label for="nomepdf">Nome que aparece no PDF</label><input id="nomepdf" value="${esc(nomePDF())}" placeholder="Seu nome completo">
    <a class="btn pri bloco" href="${url}" download="${esc(arq.name)}">⬇️ Salvar PDF</a>
    ${manda ? '<button class="btn bloco" data-a="enviar">📤 Compartilhar</button>' : ''}
    <button class="btn bloco" data-a="volta">← Voltar</button>
    <p class="fraco centro">${paginas.length} página(s). Assim vai ficar:</p>${paginas.map((c, i) => `<img class="folha" src="${c.toDataURL('image/jpeg', .7)}" alt="Página ${i + 1} do PDF">`).join('')}`,
    { enviar: async () => { try { await navigator.share({ files: [arq], title: doc.titulo }); } catch (e) { if (e.name !== 'AbortError') alert('Não consegui compartilhar. Use Salvar PDF.'); } },
      volta: () => { URL.revokeObjectURL(url); voltar(); } });
  document.getElementById('nomepdf').onchange = e => { M.nome = e.target.value.slice(0, 60); salvar(); URL.revokeObjectURL(url); abrirPDF(doc, voltar); };
  window.scrollTo(0, 0);
}
function resumoPDF(id) {
  const d = D[id];
  const secoes = d.t.map(t => [t[0], t[1]]);
  if (M.notas[id]?.trim()) secoes.push(['Minhas anotações', M.notas[id]]);
  abrirPDF({ tipo: 'resumo', titulo: d.nome, subtitulo: `${d.r} (Texto de estudo escrito por IA; confira com o professor.)`, secoes }, () => telaDisc(id));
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
    <button class="btn pri bloco" data-a="guardar">Salvar</button><div class="linha"><button class="btn" data-a="mandar">Compartilhar texto</button><button class="btn pri" data-a="pdf">📄 Gerar meu PDF</button></div><p id="ok" aria-live="polite" class="fraco"></p>`;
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
  acoes.pdf = () => {
    ler();
    const secoes = campos.filter(c => c[0] !== 'titulo' && r.v[c[0]]?.trim()).map(c => [c[1].split(/[:(]/)[0].trim(), r.v[c[0]]]);
    if (!secoes.length && !r.foto) { document.getElementById('ok').textContent = 'Preencha pelo menos um campo antes.'; return; }
    abrirPDF({ tipo: r.tipo, titulo: r.v.titulo || nome, subtitulo: [r.disc && D[r.disc]?.nome, r.data].filter(Boolean).join(' · '), secoes, foto: r.foto },
      () => { mostrar('<div id="form"></div>'); formulario(document.getElementById('form'), r.tipo, r.disc, r); });
  };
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
  mostrar(`<label for="nome">Meu nome nos PDFs</label><input id="nome" value="${esc(M.nome)}" placeholder="Nome completo"><label for="mod">Meu módulo</label><select id="mod">${opcoesModulo()}</select><a class="carta" href="#/relatorios"><h3>📝 Meus relatórios e fichas (${M.rel.length})</h3></a>
    <a class="carta" href="#/correcoes"><h3>🔎 Pontos para conferir nos materiais</h3></a>
    <a class="carta" href="#/fontes"><h3>📚 Fontes oficiais</h3></a>
    <div class="carta"><h3>Aparência e voz</h3>
      <label for="fonte">Tamanho da letra</label><input id="fonte" type="range" min="15" max="23" value="${M.fonte}">
      <label for="tema">Tema</label><select id="tema">${[['', 'Igual ao do celular'], ['claro', 'Claro'], ['escuro', 'Escuro']].map(o => `<option value="${o[0]}" ${M.tema === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>
      <label for="voz">Velocidade da voz</label><select id="voz">${[.8, .9, 1, 1.15, 1.3].map(v => `<option value="${v}" ${M.voz === v ? 'selected' : ''}>${String(v).replace('.', ',')}×</option>`).join('')}</select></div>
    <div class="carta"><h3>Como eu quero responder</h3>
      <label class="item"><input type="checkbox" id="umToque" ${M.umToque ? 'checked' : ''}> <span>Responder com um toque só (sem o botão Confirmar)</span></label>
      <label class="item"><input type="checkbox" id="autoLer" ${M.autoLer ? 'checked' : ''}> <span>Ler a explicação em voz alta sozinho</span></label>
      <label class="item"><input type="checkbox" id="vibra" ${M.vibra ? 'checked' : ''}> <span>Vibrar quando eu errar (só em alguns celulares)</span></label>
      <label for="meta">Meta de perguntas por dia</label><select id="meta">${[5, 10, 20, 30].map(v => `<option ${M.meta === v ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <div class="carta"><h3>Guardar meu progresso</h3><p class="fraco">Tudo fica só neste aparelho. Faça um backup de vez em quando.</p>
      <button class="btn bloco" data-a="exportar">Baixar backup</button><label for="volta">Restaurar backup</label><input id="volta" type="file" accept=".json,application/json"></div>
    <div class="carta"><h3>Instalar no celular</h3><p>No Android (Chrome): menu ⋮ → <b>Adicionar à tela inicial</b>. No iPhone (Safari): botão compartilhar → <b>Adicionar à Tela de Início</b>.</p></div>`,
    { exportar: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(M)], { type: 'application/json' })); a.download = 'agro-ingrid-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); } });
  document.getElementById('mod').onchange = e => { M.modulo = +e.target.value; salvar(); };
  document.getElementById('nome').oninput = e => { M.nome = e.target.value.slice(0, 60); salvar(); };
  const muda = (id, f) => document.getElementById(id).oninput = e => { f(e.target.value); salvar(); aplicarAparencia(); };
  muda('fonte', v => M.fonte = +v); muda('tema', v => M.tema = v); muda('voz', v => M.voz = +v);
  ['umToque', 'autoLer', 'vibra'].forEach(k => document.getElementById(k).onchange = e => { M[k] = e.target.checked; salvar(); });
  document.getElementById('meta').onchange = e => { M.meta = +e.target.value; salvar(); };
  document.getElementById('volta').onchange = async e => {
    try {
      const d = JSON.parse(await e.target.files[0].text());
      if (!d || typeof d.cartas !== 'object' || !Array.isArray(d.rel)) throw 0;
      if (!confirm('Trocar o progresso deste aparelho pelo do backup?')) return;
      const limpo = Object.assign(inicial(), d);
      limpo.rel = limpo.rel.filter(r => r && MODELOS[r.tipo] && r.v).map(r => ({ ...r, id: +r.id, foto: /^data:image\/jpeg;base64,[\w+/=]+$/.test(r.foto) ? r.foto : '' }));
      limpo.fonte = +limpo.fonte || 18; limpo.modulo = C.modulos[limpo.modulo - 1] ? +limpo.modulo : 7;
      limpo.passos = limpo.passos && typeof limpo.passos === 'object' ? limpo.passos : {}; limpo.visto = 1;
      const base = inicial(); for (const k of ['placar', 'erros', 'salvas']) if (!limpo[k] || typeof limpo[k] !== 'object') limpo[k] = base[k];
      limpo.placar = Object.fromEntries(Object.entries(limpo.placar).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, [+v[0] || 0, +v[1] || 0]]));
      limpo.hoje = { d: +limpo.hoje?.d || 0, n: +limpo.hoje?.n || 0 }; limpo.meta = +limpo.meta || 10; limpo.voz = +limpo.voz || 1; limpo.rodada = null; M = limpo; salvar(); aplicarAparencia(); alert('Backup restaurado.'); telaMais();
    } catch { alert('Esse arquivo não é um backup deste app.'); }
  };
}

/* ---------- navegação ---------- */
const NOMES = { hoje: 'Agro da Ingrid', curso: 'Matérias', treinar: 'Revisão', enade: 'Provas do ENADE', mais: 'Ajustes e mais', relatorios: 'Meus relatórios', ficha: 'Minha ficha', correcoes: 'Pontos para conferir', fontes: 'Fontes oficiais', desempenho: 'Meu desempenho', q: 'Questão oficial' };
function rota() {
  parar();
  const [r = 'hoje', a, b, c] = location.hash.slice(2).split('/').filter(Boolean);
  document.getElementById('titulo').textContent = r === 'd' && D[a] ? (b ? { ler: 'Ler e ouvir', ver: 'Desenhos', cartoes: 'Memorizar', praticar: 'Praticar', mentalizar: 'Mentalizar', anotar: 'Anotações', relatorio: 'Relatório', oficial: 'Provas e fontes', calcular: 'Calculadora', identificar: 'Identificar inseto' }[b] || D[a].nome : D[a].nome) : NOMES[r] || NOMES.hoje;
  document.getElementById('voltar').hidden = r === 'hoje';
  const aba = { d: 'curso', q: 'enade', ficha: 'mais', relatorios: 'mais', correcoes: 'mais', fontes: 'mais', treinar: 'hoje', desempenho: 'hoje' }[r] || r;
  document.body.classList.toggle('primeira', !M.visto && r === 'hoje');
  document.querySelectorAll('nav a').forEach(x => x.classList.toggle('on', x.hash === '#/' + aba));
  if (r === 'treinar') document.getElementById('titulo').textContent = { erros: 'Meus erros', salvas: 'Perguntas salvas' }[a] || 'Revisão';
  if (r === 'd') telaDisc(a, b, c);
  else if (r === 'curso') telaCurso();
  else if (r === 'treinar') telaTreinar(a);
  else if (r === 'enade') telaEnade(a, b);
  else if (r === 'q') telaQuestao(a);
  else if (r === 'ficha') telaFicha(a, b);
  else if (r === 'relatorios') telaRelatorios();
  else if (r === 'mais') telaMais();
  else if (r === 'desempenho') telaDesempenho();
  else if (r === 'correcoes') mostrar('<p class="fraco">Achados nos materiais de apoio. Leve ao professor antes de decorar.</p>' + CORRECOES.map(x => `<div class="carta"><h3>${x[0]}</h3><p>${x[1]}</p></div>`).join(''));
  else if (r === 'fontes') mostrar(Object.values(FONTES).flat().map(f => `<a class="carta" href="${f[1]}" target="_blank" rel="noopener">${esc(f[0])} ↗</a>`).join('') +
    '<a class="carta" href="https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enade/provas-e-gabaritos" target="_blank" rel="noopener">Provas e gabaritos do ENADE (Inep) ↗</a><a class="carta" href="https://www.unicesumar.edu.br/cursos/graduacao/bacharelado-em-agronomia/semipresencial/" target="_blank" rel="noopener">Grade do curso (UniCesumar) ↗</a>');
  else telaHoje();
  window.scrollTo(0, 0);
  tela.classList.remove('entra'); void tela.offsetWidth; tela.classList.add('entra');
}
document.getElementById('voltar').onclick = () => history.length > 1 ? history.back() : location.hash = '#/hoje';
window.addEventListener('hashchange', rota);
aplicarAparencia();
rota();
if (!M.recado) Flores.recado();
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const tinha = !!navigator.serviceWorker.controller;
  let recarregou = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinha && !recarregou) { recarregou = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
