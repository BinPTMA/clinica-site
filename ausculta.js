/* Trecho "O coração por dentro": vídeo (gerado no Flow) virado em quadros que andam com a rolagem.
   Computador: ausculta/d (1280×720, 24 q/s na parte que muda). Celular: ausculta/m (576×720, 12 q/s).
   A cena desliza até a posição da rolagem e mistura quadros vizinhos, então não treme. */
(() => {
  const box = document.getElementById('ausc'), cv = document.getElementById('ausc-cv');
  if (!box || !cv) return;
  if (!innerWidth) { addEventListener('resize', () => location.reload(), { once: true }); return; } // aba aberta escondida: espera o tamanho real
  if (matchMedia('(max-width: 860px)').matches) return modoVideo();
  const mq = matchMedia('(max-width: 860px)'), H = 720;
  let cel, A, B, N, W, DX, pasta, imgs;
  const src = i => pasta + (i < A ? 'a' + String(i + 1).padStart(3, '0') : 'b' + String(i - A + 1).padStart(3, '0')) + '.webp';
  const ctx = cv.getContext('2d'), carga = document.getElementById('ausc-carga');
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let prontos = 0, alvo = 0, pos = 0, ultimo = -1, comecou = false;

  // carrega 1 a cada 8 quadros primeiro (a cena já funciona) e depois preenche o resto
  let ordem = [], fila = 0, versao = 0;
  // computador e celular usam quadros diferentes; ao girar a tela ou mudar o tamanho, troca o conjunto
  function escolher() {
    cel = mq.matches; A = cel ? 32 : 64; B = cel ? 166 : 332; N = A + B; W = cel ? 576 : 1280; DX = cel ? 352 : 0;
    pasta = cel ? 'ausculta/m/' : 'ausculta/d/'; imgs = new Array(N); prontos = 0; fila = 0; versao++; ultimo = -1;
    ordem = []; const visto = new Set();
    for (const passo of [8, 4, 2, 1]) for (let i = 0; i < N; i += passo) if (!visto.has(i)) { visto.add(i); ordem.push(i); }
    if (reduz) ordem = [N - 1];
    carga.style.opacity = 1; carga.textContent = '';
    if (comecou) for (let k = 0; k < 6; k++) proximo();
  }
  const proximo = () => {
    if (fila >= ordem.length) return;
    const v = versao, i = ordem[fila++], im = new Image(); im.src = src(i);
    im.decode().catch(() => {}).then(() => {
      if (v !== versao) return;
      imgs[i] = im; prontos++; ultimo = -1;
      if (prontos >= ordem.length) carga.style.opacity = 0; else carga.textContent = `${Math.round(prontos / ordem.length * 100)}%`;
      proximo();
    });
  };
  // só começa a baixar quando o trecho estiver chegando na tela
  new IntersectionObserver((es, ob) => { if (es[0].isIntersecting && !comecou) { comecou = true; for (let k = 0; k < 6; k++) proximo(); ob.disconnect(); } }, { rootMargin: '600px' }).observe(box);
  escolher();
  mq.addEventListener('change', () => location.reload()); // virou celular (vídeo com play) ou computador (rolagem)
  const perto = (i, d) => { for (let j = i; j >= 0 && j < N; j += d) if (imgs[j]) return j; return -1; };

  const NOMES = [['Veia cava superior', [622, 295], 'e', 232], ['Pulmão direito', [470, 345], 'e', 322], ['Átrio direito', [612, 410], 'e', 410], ['Ventrículo direito', [665, 500], 'e', 500],
    ['Artéria carótida', [718, 140], 'd', 112], ['Aorta', [700, 300], 'd', 202], ['Tronco pulmonar', [712, 356], 'd', 290], ['Pulmão esquerdo', [880, 420], 'd', 380], ['Descendente anterior', [735, 482], 'd', 470], ['Ventrículo esquerdo', [782, 545], 'd', 560]];
  const traduz = t => (document.documentElement.lang || '').startsWith('en') && window.INGLES && INGLES[t] || t;
  document.getElementById('ausc-lista').innerHTML = NOMES.map((n, i) => `<li><b>${i + 1}</b>${traduz(n[0])}</li>`).join('');
  const PASSOS = [0, .2, .45, .8], lis = [...box.querySelectorAll('.ausc-passos li')], trilho = document.getElementById('ausc-trilho');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  function quadro(f) {
    const dpr = Math.min(devicePixelRatio || 1, 2), cw = cv.clientWidth, ch = cv.clientHeight;
    if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingQuality = 'high';
    const s = Math.max(cw / W, ch / H), ox = (cw - W * s) / 2, oy = (ch - H * s) / 2, i0 = Math.floor(f);
    let a = perto(i0, -1); if (a < 0) a = perto(i0, 1); if (a < 0) return;
    const b = perto(Math.min(N - 1, Math.max(a + 1, i0 + 1)), 1);
    ctx.globalAlpha = 1; ctx.drawImage(imgs[a], ox, oy, W * s, H * s);
    if (b > a) { const t = clamp((f - a) / (b - a)); if (t > .02) { ctx.globalAlpha = t; ctx.drawImage(imgs[b], ox, oy, W * s, H * s); ctx.globalAlpha = 1; } }
    if (Math.abs(a - i0) <= 8) nomes(f / (N - 1), s, ox, oy, cw); // nomes só sobre o quadro certo (ainda carregando = sem nomes)
  }
  function nomes(p, s, ox, oy, cw) {
    const pontos = cel || cw < 560, X = v => ox + (v - DX) * s, Y = v => oy + v * s;
    NOMES.forEach(([nome, [x, y], lado, ty], n) => {
      const t = clamp((p - .84 - n * .011) / .035); if (!t) return; ctx.globalAlpha = t;
      if (pontos) {
        ctx.fillStyle = '#2e2018'; ctx.beginPath(); ctx.arc(X(x), Y(y), 11, 0, 7); ctx.fill();
        ctx.fillStyle = '#f6f1e7'; ctx.font = '700 11px Manrope, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n + 1, X(x), Y(y) + .5);
        ctx.globalAlpha = 1; return;
      }
      const ex = lado === 'd' ? 1000 : 360, tx = lado === 'd' ? 1012 : 348, meio = [X(ex), Y(ty)], fim = [X(tx), Y(ty)];
      ctx.strokeStyle = '#2e2018'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(X(x), Y(y)); ctx.lineTo(...meio); ctx.lineTo(...fim); ctx.stroke();
      ctx.fillStyle = '#fffaf2'; ctx.beginPath(); ctx.arc(X(x), Y(y), 4.5, 0, 7); ctx.fill(); ctx.fillStyle = '#2e2018'; ctx.beginPath(); ctx.arc(X(x), Y(y), 2.5, 0, 7); ctx.fill();
      const fs = Math.max(13, 21 * s); ctx.font = `italic ${fs}px "Instrument Serif", Georgia, serif`; ctx.textBaseline = 'middle';
      const txt = traduz(nome), w = ctx.measureText(txt).width, px = fs * .45, bx = lado === 'd' ? fim[0] : fim[0] - w - px * 2;
      ctx.fillStyle = 'rgba(251,248,242,.9)'; ctx.beginPath(); ctx.roundRect(bx, fim[1] - fs * .66, w + px * 2, fs * 1.32, fs * .66); ctx.fill();
      ctx.fillStyle = '#2e2018'; ctx.textAlign = 'left'; ctx.fillText(txt, bx + px, fim[1] + 1); ctx.globalAlpha = 1;
    });
  }
  const medir = () => { if (reduz) { alvo = N - 1; return; } const r = box.getBoundingClientRect(); alvo = clamp(-r.top / (r.height - innerHeight)) * (N - 1); };
  function loop() {
    const d = alvo - pos; pos = Math.abs(d) < .02 ? alvo : pos + d * .12;
    if (pos !== ultimo) {
      quadro(pos); ultimo = pos;
      const p = pos / (N - 1), k = PASSOS.filter(x => p >= x).length - 1;
      lis.forEach((li, i) => li.classList.toggle('on', i === k));
      box.classList.toggle('fim', p >= .84);
      trilho.style.height = `calc(${clamp(p / .8) * 100}% - 20px)`;
    }
    requestAnimationFrame(loop);
  }
  addEventListener('scroll', medir, { passive: true });
  addEventListener('resize', () => { medir(); ultimo = -1; });
  document.fonts?.ready.then(() => { ultimo = -1; });
  medir(); pos = alvo; loop();

  /* Celular: vídeo em pé que toca sozinho (mudo, em loop) quando aparece na tela e pausa quando sai.
     Se o celular bloquear a reprodução automática (iPhone em economia de bateria), aparece o botão de play. */
  function modoVideo() {
    box.classList.add('modo-video');
    const mold = box.querySelector('.ausc-moldura'), lis = [...box.querySelectorAll('.ausc-passos li')];
    const en = (document.documentElement.lang || '').startsWith('en') && window.INGLES;
    const tr = t => en && INGLES[t] || t;
    const NOMES = ['Veia cava superior', 'Pulmão direito', 'Átrio direito', 'Ventrículo direito', 'Artéria carótida', 'Aorta', 'Tronco pulmonar', 'Pulmão esquerdo', 'Descendente anterior', 'Ventrículo esquerdo'];
    const PONTOS = [[622, 295], [470, 345], [612, 410], [665, 500], [718, 140], [700, 300], [712, 356], [880, 420], [735, 482], [782, 545]];
    const TEMPOS = [0, 3.1, 6.3, 10.7]; // tempos do vídeo acelerado (13 s)
    cv.remove(); document.getElementById('ausc-carga')?.remove();
    mold.insertAdjacentHTML('beforeend', `
      <video class="ausc-video" src="ausculta/celular.mp4" poster="ausculta/capa.webp" playsinline muted loop preload="none"></video>
      <div class="ausc-pontos" aria-hidden="true">${PONTOS.map(([x, y], i) => `<span style="left:${((x - 352) / 576 * 100).toFixed(1)}%;top:${(y / 720 * 100).toFixed(1)}%;--i:${i}">${i + 1}</span>`).join('')}</div>
      <button class="ausc-play" type="button" aria-label="${tr('Assistir')}" hidden><i></i><span>${tr('Assistir')} <small>13 s</small></span></button>
      <button class="ausc-som" type="button">${tr('Ligar som')}</button>`);
    document.getElementById('ausc-lista').innerHTML = NOMES.map((n, i) => `<li><b>${i + 1}</b>${tr(n)}</li>`).join('');
    const v = mold.querySelector('video'), play = mold.querySelector('.ausc-play'), som = mold.querySelector('.ausc-som');
    const etapa = t => { const k = TEMPOS.filter(x => t >= x).length - 1; lis.forEach((li, i) => li.classList.toggle('on', i === k)); box.classList.toggle('fim', t >= 11.1); };
    etapa(0);
    let naTela = false, pausadoPelaPessoa = false;
    const tocar = () => v.play().then(() => { play.hidden = true; }).catch(() => { play.hidden = false; });
    new IntersectionObserver(es => {
      naTela = es[0].isIntersecting;
      if (naTela && !pausadoPelaPessoa) { v.preload = 'auto'; tocar(); } else if (!naTela) v.pause();
    }, { threshold: .45 }).observe(mold);
    play.onclick = () => { pausadoPelaPessoa = false; tocar(); };
    v.onclick = () => { if (v.paused) { pausadoPelaPessoa = false; tocar(); } else { pausadoPelaPessoa = true; v.pause(); play.hidden = false; } };
    v.ontimeupdate = () => etapa(v.currentTime);
    som.onclick = () => { v.muted = !v.muted; som.textContent = tr(v.muted ? 'Ligar som' : 'Desligar som'); if (v.paused) tocar(); };
  }
})();
