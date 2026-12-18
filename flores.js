/* Desenhos das flores que ela gosta, o balãozinho de boas-vindas e o jardim. Desenhos originais em SVG. */
(() => {
  const roda = (n, forma, de = 0) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${de + i * 360 / n})">${forma}</g>`).join('');
  const FLORES = {
    jasmim: () => roda(5, '<path d="M0 0C-24-8-28-38-8-46C10-52 24-34 16-18C12-9 6-3 0 0Z" fill="#fffdf6" stroke="#eadfc2" stroke-width="1"/><path d="M0 0C-10-5-13-20-4-27C6-28 11-15 7-8Z" fill="#ffcc2e"/>') + '<circle r="4" fill="#e99a12"/>',
    pincel: () => '<path d="M-10 14C-12 34-7 44 0 46C7 44 12 34 10 14Z" fill="#4f9144"/><path d="M0 46V58" stroke="#4f9144" stroke-width="3"/>' +
      roda(18, '<path d="M0 0L-3-30Q0-36 3-30Z" fill="#e0184f"/>') + roda(12, '<path d="M0 0L-2.5-21Q0-25 2.5-21Z" fill="#f4356b"/>', 15) + '<circle r="7" fill="#c30d40"/>',
    tabaco: () => roda(5, '<path d="M0 0C-12-13-9-30 0-46C9-30 12-13 0 0Z" fill="#fdfbff" stroke="#d9d3e6" stroke-width="1"/><path d="M0-6V-34" stroke="#d9d3e6" stroke-width="1"/>') + '<circle r="7" fill="#b9c06a"/><circle r="3.5" fill="#5d5a1e"/>',
    nabo: () => roda(4, '<path d="M0-2C-8-14-27-36-13-43C-6-47-2-42 0-40C2-42 6-47 13-43C27-36 8-14 0-2Z" fill="#efd3f0" stroke="#c995cf" stroke-width="1"/><path d="M0-6V-30M0-14L-7-28M0-14L7-28" stroke="#c995cf" stroke-width=".8" fill="none"/>', 45) + '<circle r="5" fill="#d8e07a"/><circle cx="-4" cy="-3" r="2" fill="#f0c419"/><circle cx="4" cy="2" r="2" fill="#f0c419"/>',
    roma: () => roda(6, '<path d="M0 0L-10-30Q0-42 10-30Z" fill="#f58a3c"/>', 30) + roda(6, '<path d="M0 0C-22-14-26-40-9-42C-3-46 3-40 9-43C26-38 22-14 0 0Z" fill="#ee2f3b"/>') + '<circle r="10" fill="#d81f2e"/>' + roda(8, '<circle cy="-8" r="2.6" fill="#ffd23c"/>'),
  };
  const NOMES_FLOR = Object.keys(FLORES);
  const folha = '<path d="M0 0C14-20 42-22 62-6C44 14 16 16 0 0Z" fill="#4e9a52"/><path d="M4 0Q30-6 56-6" stroke="#a9d8a4" stroke-width="1.5" fill="none"/>';
  const por = (tipo, x, y, e = 1, giro = 0) => `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${e})"><g class="abre">${FLORES[tipo]()}</g></g>`;
  const ramo = (x, y, giro, e = 1) => `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${e})">${folha}</g>`;
  const icone = tipo => `<svg viewBox="-50 -50 100 ${tipo === 'pincel' ? 112 : 100}" aria-hidden="true">${FLORES[tipo]()}</svg>`;

  function balao() {
    return `<svg viewBox="0 0 360 440" role="img" aria-label="Cada estudo é uma semente. Continua plantando, e precisando, tô aqui.">
      ${ramo(70, 92, 200, 1.1)}${ramo(292, 92, -20, 1.1)}${ramo(70, 355, 150)}${ramo(290, 352, 30)}
      <path d="M180 62C284 62 334 122 334 222C334 318 278 376 204 381L180 424L158 381C80 375 26 318 26 222C26 122 76 62 180 62Z" fill="#fffaf0" stroke="#3f8f4a" stroke-width="4"/>
      <g class="letra" fill="#24502f" text-anchor="middle">
        <text x="180" y="168">Cada estudo</text><text x="180" y="208">é uma semente.</text>
        <text x="180" y="258">Continua plantando,</text><text x="180" y="298">e precisando,</text><text x="180" y="338">tô aqui.</text></g>
      ${por('nabo', 118, 68, .72, 10)}${por('tabaco', 244, 66, .72, 12)}${por('jasmim', 180, 62, 1.15)}
      ${por('pincel', 44, 130, .8, -28)}${por('roma', 318, 128, .82, 18)}
      ${por('tabaco', 52, 344, .66)}${por('jasmim', 306, 340, .74, 20)}${por('nabo', 92, 380, .5)}${por('pincel', 268, 374, .5, 22)}</svg>`;
  }

  function recado() {
    const d = document.createElement('dialog');
    d.id = 'recado';
    d.innerHTML = `${balao()}<button class="btn pri bloco" autofocus>Entrar no meu app 🌱</button>`;
    document.body.append(d);
    d.querySelector('button').onclick = () => d.close();
    d.addEventListener('close', () => { M.recado = 1; salvar(); d.remove(); petalas(24); });
    d.showModal();
  }

  function petalas(n = 14) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cores = ['#fffdf6', '#ffcc2e', '#f4356b', '#efd3f0', '#ee2f3b'];
    const c = document.createElement('div');
    c.className = 'chuva'; c.setAttribute('aria-hidden', 'true');
    c.innerHTML = Array.from({ length: n }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${cores[i % cores.length]};animation-delay:${Math.random() * .4}s;--x:${Math.random() * 120 - 60}px"></i>`).join('');
    document.body.append(c);
    setTimeout(() => c.remove(), 2200);
  }

  /* a cada 10 acertos nasce uma flor */
  function jardim(acertos) {
    const n = Math.floor(acertos / 10), falta = 10 - acertos % 10;
    const vistas = Math.min(n, 9);
    return `<section class="jardim"><div class="topo-q"><b>Seu jardim</b><small>${n} ${n === 1 ? 'flor' : 'flores'}</small></div>
      <div class="canteiro">${Array.from({ length: vistas }, (_, i) => icone(NOMES_FLOR[(n - vistas + i) % NOMES_FLOR.length])).join('')}<span class="broto">🌱</span></div>
      <p>${falta === 1 ? 'Falta 1 acerto' : `Faltam ${falta} acertos`} para a próxima flor.</p></section>`;
  }

  window.Flores = { FLORES, icone, balao, recado, petalas, jardim };
})();
