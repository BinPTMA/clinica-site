/* Monta o site a partir de dados.js. Tudo o que é da clínica muda em dados.js (ou pelo editar.html). */
(() => {
  // Dentro do painel (index.html?previa) mostra o que está sendo editado, antes de salvar
  const D = (() => { try { if (location.search.includes('previa') && parent !== window && parent.__PREVIA__) return parent.__PREVIA__; } catch {} return window.DADOS; })();
  const C = D.clinica, T = D.textos || {};
  // Tema de cores escolhido no painel (marfim ou pedra). O tema "pedra" é o visual cinza original.
  document.documentElement.dataset.tema = D.aparencia?.tema || 'marfim';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--fundo').trim());
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fone = t => String(t ?? '').replace(/\D/g, '');
  const zapCom = msg => `https://wa.me/${fone(C.whatsapp)}?text=${encodeURIComponent(msg)}`;
  const zap = zapCom(D.agendamento.mensagemWhatsApp || 'Olá, gostaria de agendar uma consulta.');
  const zapServico = t => D.agendamento.linkSistema || zapCom(`Olá, gostaria de agendar: ${t}.`);
  const agendar = D.agendamento.linkSistema || zap;
  const zapLegivel = n => { const d = fone(n).replace(/^55/, ''); return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d; };
  const serifUltima = t => { t = String(t || '').trim(); const i = t.lastIndexOf(' '); return i < 0 ? `<span class="serif">${esc(t)}</span>` : `${esc(t.slice(0, i + 1))}<span class="serif">${esc(t.slice(i + 1))}</span>`; };
  const iniciais = n => String(n).replace(/^(Dra?\.?)\s+/i, '').split(/\s+/).filter(Boolean).map(p => p[0]).slice(0, 2).join('');
  const areaDe = m => m.especialidade && m.rqe ? m.especialidade : 'Clínica geral';
  const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ic = {
    seta: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'), esq: svg('<path d="M15 6l-6 6 6 6"/>'), dir: svg('<path d="M9 6l6 6-6 6"/>'),
    msg: svg('<path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.5L3 21l2-5.4A8.5 8.5 0 1 1 21 11.5z"/>'),
    tel: svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
    mail: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'),
    pino: svg('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
    relogio: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')
  };
  const nomeArquivo = location.pathname.split('/').pop() || 'index.html';
  const base = nomeArquivo === 'index.html' ? '' : 'index.html';
  const letra = esc(C.nome.replace(/^Cl[ií]nica\s+/i, '')[0] || 'C');
  document.title = document.title.replace('{nome}', C.nome);

  /* Textos editáveis */
  $$('[data-k]').forEach(el => { el.textContent = el.dataset.k.split('.').reduce((o, k) => o?.[k], D) ?? ''; });
  $$('[data-t]').forEach(el => { const v = T[el.dataset.t] ?? ''; if ('serif' in el.dataset) el.innerHTML = serifUltima(v); else el.textContent = v; });
  const ch = $('#chamada'); if (ch) ch.innerHTML = serifUltima(C.chamada);
  $$('[data-agendar]').forEach(a => a.href = agendar);
  $$('[data-zap]').forEach(a => a.href = zap);

  /* Foto da recepção */
  const pf = $('#painel-foto');
  if (pf && C.fotoRecepcao) { pf.insertAdjacentHTML('afterbegin', `<img src="${esc(C.fotoRecepcao)}" alt="Recepção da ${esc(C.nome)}" fetchpriority="high">`); pf.classList.add('com-foto'); }

  /* Cabeçalho */
  const topo = $('#topo');
  if (topo) {
    const links = [['servicos', 'Serviços'], ['estetica', 'Estética'], ['equipe', 'Equipe'], ['convenios', 'Convênios'], ['contato', 'Contato']];
    topo.className = 'topo';
    topo.innerHTML = `<div class="envolve">
      <a class="marca" href="index.html" aria-label="${esc(C.nome)}, página inicial"><i aria-hidden="true">${letra}</i>${esc(C.nome)}</a>
      <nav class="menu" id="menu" aria-label="Principal">${links.map(([id, t]) => `<a href="${base}#${id}">${t}</a>`).join('')}</nav>
      <a class="btn btn-escuro" href="${esc(agendar)}" target="_blank" rel="noopener">Agendar consulta</a>
      <button class="abre-menu" aria-expanded="false" aria-controls="menu" aria-label="Abrir menu"><span></span><span></span><span></span></button></div>`;
    const bt = $('.abre-menu', topo);
    bt.onclick = () => { const a = topo.classList.toggle('aberto'); bt.setAttribute('aria-expanded', a); bt.setAttribute('aria-label', a ? 'Fechar menu' : 'Abrir menu'); };
    $$('.menu a', topo).forEach(a => a.addEventListener('click', () => { topo.classList.remove('aberto'); bt.setAttribute('aria-expanded', 'false'); }));
    addEventListener('keydown', e => { if (e.key === 'Escape' && topo.classList.contains('aberto')) { bt.click(); bt.focus(); } });
    const marca = () => topo.classList.toggle('rolou', scrollY > 8);
    addEventListener('scroll', marca, { passive: true }); marca();
  }

  /* Rodapé com o bloco legal exigido pelo CFM */
  const rod = $('#rodape');
  if (rod) {
    rod.className = 'rodape escuro';
    rod.innerHTML = `<div class="envolve"><div class="grade">
      <div><a class="marca" href="index.html"><i aria-hidden="true">${letra}</i>${esc(C.nome)}</a><p>${esc(C.descricao)}</p></div>
      <div><h4>Clínica</h4><ul><li><a href="${base}#servicos">Serviços</a></li><li><a href="${base}#estetica">Estética</a></li><li><a href="${base}#equipe">Equipe</a></li><li><a href="${base}#convenios">Convênios</a></li><li><a href="${base}#perguntas">Perguntas</a></li></ul></div>
      <div><h4>Contato</h4><ul><li><a href="tel:${fone(C.telefone)}">${esc(C.telefone)}</a></li><li><a href="${esc(zap)}" target="_blank" rel="noopener">WhatsApp ${esc(zapLegivel(C.whatsapp))}</a></li><li><a href="mailto:${esc(C.email)}">${esc(C.email)}</a></li><li>${esc(C.endereco)}<br>${esc(C.bairroCidade)}</li></ul></div>
      <div><h4>Legal</h4><ul><li><a href="privacidade.html">Política de privacidade</a></li><li><a href="cookies.html">Política de cookies</a></li><li><a href="termos.html">Termos de uso</a></li><li><a href="acessibilidade.html">Acessibilidade</a></li>${D.analytics.scriptUrl ? '<li><button class="link" id="pref-cookies">Preferências de cookies</button></li>' : ''}</ul></div>
    </div>
    <div class="legal">
      <span><b>${esc(C.razaoSocial)}</b> · CNPJ ${esc(C.cnpj)} · ${esc(C.endereco)}, ${esc(C.bairroCidade)}, CEP ${esc(C.cep)}</span>
      <span>Diretor técnico médico: <b>${esc(D.diretorTecnico.nome)}</b> · CRM/${esc(D.diretorTecnico.uf)} ${esc(D.diretorTecnico.crm)}</span>
      <span>As informações deste site são educativas e não substituem consulta médica. Em emergência, ligue 192 (SAMU).</span>
    </div></div>`;
  }

  /* Horário: aberto/fechado agora, no fuso de Brasília */
  const agora = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return { dia: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), hm: `${p.hour}:${p.minute}` };
  };
  const diasDe = h => String(h.diasDaSemana).split(',').map(Number);
  const status = () => {
    const { dia, hm } = agora(), nomes = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
    const hoje = D.horarios.find(h => diasDe(h).includes(dia));
    if (hoje && hm >= hoje.abre && hm < hoje.fecha) return { cls: 'aberto', txt: `Aberto agora · fecha às ${hoje.fecha}` };
    for (let i = 0; i < 8; i++) {
      const d = (dia + i) % 7, h = D.horarios.find(x => diasDe(x).includes(d));
      if (h && (i > 0 || hm < h.abre)) return { cls: 'fechado', txt: `Fechado agora · abre ${i === 0 ? 'hoje' : i === 1 ? 'amanhã' : nomes[d]} às ${h.abre}` };
    }
    return { cls: '', txt: 'Consulte os horários' };
  };
  const st = status();
  const listaHorarios = `<dl>${D.horarios.map(h => `<dt>${esc(h.dias)}</dt><dd>${esc(h.abre)} às ${esc(h.fecha)}</dd>`).join('')}<dt>Domingo e feriados</dt><dd>Fechado</dd></dl>`;
  const put = (sel, html) => { const el = $(sel); if (el) el.innerHTML = html; };
  put('#hoje', `<div class="hoje-status ${st.cls}"><i aria-hidden="true"></i>${esc(st.txt)}</div>${listaHorarios}
    <div class="end"><span>${esc(C.endereco)} · ${esc(C.bairroCidade)}</span><a href="${esc(C.linkMapa)}" target="_blank" rel="noopener">Como chegar</a></div>`);

  /* Seções */
  put('#numeros', D.numeros.filter(n => n.valor).map(n => `<div><b>${esc(n.valor)}</b><span>${esc(n.rotulo)}</span></div>`).join(''));
  const fx = $('#faixa');
  if (fx) { const itens = [...D.servicos, ...D.estetica].map(s => `<span>${esc(s.titulo)}</span>`).join('') + `<span><em>${esc(C.nome)}</em></span>`; fx.innerHTML = itens + itens; }
  put('#lista-servicos', D.servicos.map((s, i) => `<article class="cartao-est"><span class="n">${String(i + 1).padStart(2, '0')}</span><h3>${esc(s.titulo)}</h3><p>${esc(s.texto)}</p>
    <a class="agendar-link" href="${esc(zapServico(s.titulo))}" target="_blank" rel="noopener">Agendar ${ic.seta}</a></article>`).join(''));
  put('#lista-estetica', D.estetica.map(s => `<article class="cartao-est"><h3>${esc(s.titulo)}</h3><p>${esc(s.texto)}</p>${s.quemRealiza ? `<div class="quem">Quem realiza: <b>${esc(s.quemRealiza)}</b></div>` : ''}
    <a class="agendar-link" href="${esc(zapServico(`avaliação para ${s.titulo}`))}" target="_blank" rel="noopener">Agendar avaliação ${ic.seta}</a></article>`).join(''));
  put('#lista-equipe', D.medicos.map(m => {
    // CFM: especialidade só aparece com RQE. Sem RQE, aparece como médico/médica.
    const esp = m.especialidade && m.rqe ? `${esc(m.especialidade)} · RQE ${esc(m.rqe)}` : (/^Dra\b/i.test(m.nome) ? 'Médica' : 'Médico');
    return `<article class="medico" data-area="${esc(areaDe(m))}"><div class="foto">${m.foto ? `<img src="${esc(m.foto)}" alt="Foto de ${esc(m.nome)}" loading="lazy" width="480" height="408">` : `<span aria-hidden="true">${esc(iniciais(m.nome))}</span>`}</div>
      <div class="info">${m.funcao ? `<span class="selo">${esc(m.funcao)}</span>` : ''}<h3>${esc(m.nome)}</h3><div class="esp">${esp}</div><div class="crm">CRM/${esc(m.uf)} ${esc(m.crm)}</div>${m.bio ? `<p class="bio">${esc(m.bio)}</p>` : ''}
      <a class="conferir" href="https://portal.cfm.org.br/busca-medicos/" target="_blank" rel="noopener">Conferir registro no CFM<span class="sr"> (abre o site do Conselho Federal de Medicina)</span></a></div></article>`;
  }).join(''));
  put('#lista-outros', (D.outrosProfissionais || []).filter(o => o.nome).map(o => `<span><b>${esc(o.nome)}</b> · ${esc(o.profissao)} · ${esc(o.conselho)} ${esc(o.registro)}</span>`).join(''));
  put('#lista-convenios', D.convenios.filter(Boolean).map(c => `<li>${esc(c)}</li>`).join(''));
  put('#lista-perguntas', D.perguntas.map(p => `<details><summary>${esc(p.pergunta)}</summary><p>${esc(p.resposta)}</p></details>`).join(''));
  // Contato em cartões: o cartão inteiro é clicável
  put('#tiles', [
    [zap, ic.msg, 'WhatsApp', zapLegivel(C.whatsapp), true],
    [`tel:${fone(C.telefone)}`, ic.tel, 'Ligar', C.telefone],
    [`mailto:${C.email}`, ic.mail, 'E-mail', C.email],
    [C.linkMapa, ic.pino, 'Como chegar', `${C.endereco}, ${C.bairroCidade}`, true]
  ].map(([href, i, t, v, fora]) => `<a class="tile" href="${esc(href)}"${fora ? ' target="_blank" rel="noopener"' : ''}><span class="tile-ic">${i}</span><span class="tile-txt"><b>${esc(t)}</b><span>${esc(v)}</span></span><span class="tile-seta">${ic.seta}</span></a>`).join(''));
  put('#horarios-card', `<div class="hoje-status ${st.cls}"><i aria-hidden="true"></i>${esc(st.txt)}</div>${listaHorarios}`);

  /* Abas Clínica geral / Estética */
  const abas = $$('.abas [role=tab]');
  const abaAtiva = i => abas.forEach((a, j) => { a.setAttribute('aria-selected', j === i); a.tabIndex = j === i ? 0 : -1; const p = $('#' + a.getAttribute('aria-controls')); p.hidden = j !== i; if (j === i) atualizaCarrossel(p); });
  abas.forEach((a, i) => { a.onclick = () => abaAtiva(i); a.onkeydown = e => { if (/Arrow(Left|Right)/.test(e.key)) { const j = (i + 1) % abas.length; abaAtiva(j); abas[j].focus(); } }; });
  const vaiEstetica = () => { if (location.hash === '#estetica' && abas[1]) abaAtiva(1); };
  addEventListener('hashchange', vaiEstetica);
  $$('a[href$="#estetica"]').forEach(a => a.addEventListener('click', () => setTimeout(vaiEstetica)));

  /* Carrossel: rola de lado (arrastar, setas, dedo) para a página não ficar enorme */
  function atualizaCarrossel(raiz) { const c = raiz?.querySelector?.('.trilho') ? raiz : raiz?.closest?.('.carrossel'); c?._atualiza?.(); }
  $$('.carrossel').forEach(c => {
    const t = $('.trilho', c);
    c.insertAdjacentHTML('beforeend', `<div class="carrossel-ctrl"><div class="pontos" aria-hidden="true"></div><button class="seta" data-d="-1" aria-label="Anterior">${ic.esq}</button><button class="seta" data-d="1" aria-label="Próximo">${ic.dir}</button></div>`);
    const ctrl = $('.carrossel-ctrl', c), pts = $('.pontos', ctrl);
    const visiveis = () => [...t.children].filter(x => !x.classList.contains('some'));
    const passo = () => { const v = visiveis(); return v[0] ? v[0].getBoundingClientRect().width + parseFloat(getComputedStyle(t).columnGap || 16) : t.clientWidth; };
    c._atualiza = () => {
      const max = t.scrollWidth - t.clientWidth, n = Math.max(1, Math.round(max / passo()) + 1);
      ctrl.hidden = max < 4;
      if (pts.children.length !== n) pts.innerHTML = '<i></i>'.repeat(n);
      const at = Math.round(t.scrollLeft / passo());
      [...pts.children].forEach((p, i) => p.classList.toggle('on', i === Math.min(at, n - 1)));
      $('[data-d="-1"]', ctrl).disabled = t.scrollLeft < 4; $('[data-d="1"]', ctrl).disabled = t.scrollLeft > max - 4;
    };
    $$('.seta', ctrl).forEach(b => b.onclick = () => t.scrollBy({ left: passo() * Number(b.dataset.d), behavior: 'smooth' }));
    t.addEventListener('scroll', () => requestAnimationFrame(c._atualiza), { passive: true });
    addEventListener('resize', c._atualiza);
    // Arrastar com o mouse no computador
    let x0 = null, s0 = 0, moveu = false;
    t.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; x0 = e.clientX; s0 = t.scrollLeft; moveu = false; t.classList.add('arrastando'); });
    addEventListener('pointermove', e => { if (x0 === null) return; const dx = e.clientX - x0; if (Math.abs(dx) > 4) moveu = true; t.scrollLeft = s0 - dx; });
    addEventListener('pointerup', () => { if (x0 === null) return; x0 = null; t.classList.remove('arrastando'); const p = passo(); t.scrollTo({ left: Math.round(t.scrollLeft / p) * p, behavior: 'smooth' }); });
    t.addEventListener('click', e => { if (moveu) { e.preventDefault(); e.stopPropagation(); moveu = false; } }, true);
    t.addEventListener('dragstart', e => e.preventDefault());
    c._atualiza();
  });
  vaiEstetica();

  /* Filtro da equipe por área */
  const fe = $('#filtros-equipe'), cards = $$('#lista-equipe .medico');
  if (fe && cards.length > 2) {
    const areas = ['Todos', ...new Set(D.medicos.map(areaDe))];
    fe.innerHTML = areas.map((a, i) => `<button type="button" aria-pressed="${i === 0}">${esc(a)}</button>`).join('');
    $$('button', fe).forEach(b => b.onclick = () => {
      $$('button', fe).forEach(x => x.setAttribute('aria-pressed', x === b));
      cards.forEach(c => { const ok = b.textContent === 'Todos' || c.dataset.area === b.textContent; c.classList.toggle('some', !ok); c.classList.remove('entra'); if (ok) { void c.offsetWidth; c.classList.add('entra'); } });
      $('#lista-equipe').scrollTo({ left: 0 }); atualizaCarrossel($('#lista-equipe').closest('.carrossel'));
    });
  }

  /* Guia "Por onde começar" */
  const go = $('#guia-opcoes'), gp = $('#guia-painel'), CAM = (D.caminhos || []).filter(c => c.opcao);
  if (go && CAM.length) {
    go.innerHTML = CAM.map((c, i) => `<button role="tab" id="gt-${i}" aria-selected="false" aria-controls="guia-painel" tabindex="-1">${esc(c.opcao)}</button>`).join('');
    const tabs = [...go.children];
    const mostra = i => {
      const c = CAM[i], quem = D.medicos.filter(m => areaDe(m) === c.area);
      tabs.forEach((t, j) => { t.setAttribute('aria-selected', j === i); t.tabIndex = j === i ? 0 : -1; });
      gp.setAttribute('aria-labelledby', `gt-${i}`);
      gp.innerHTML = `<span class="rotulo">${esc(c.area)}</span><h3>${esc(c.opcao)}</h3><p>${esc(c.explica)}</p>
        ${quem.length ? `<div><span class="rotulo" style="display:block;margin-bottom:10px">Quem atende</span><div class="quem-atende">${quem.map(m => `<a href="#equipe" data-area="${esc(c.area)}"><i aria-hidden="true">${m.foto ? `<img src="${esc(m.foto)}" alt="" loading="lazy" width="32" height="32">` : esc(iniciais(m.nome))}</i><span>${esc(m.nome)}<small>CRM/${esc(m.uf)} ${esc(m.crm)}</small></span></a>`).join('')}</div></div>` : ''}
        <div class="acoes"><a class="btn btn-escuro" href="${esc(zapServico(c.agendar || c.opcao))}" target="_blank" rel="noopener">Agendar ${esc(c.agendar || c.opcao)} ${ic.seta}</a></div>`;
      $$('[data-area]', gp).forEach(a => a.addEventListener('click', () => $$('#filtros-equipe button').find(b => b.textContent === a.dataset.area)?.click()));
    };
    tabs.forEach((t, i) => t.onclick = () => mostra(i));
    go.addEventListener('keydown', e => { const i = tabs.indexOf(document.activeElement), n = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (i < 0 || !n) return; e.preventDefault(); const j = (i + n + tabs.length) % tabs.length; mostra(j); tabs[j].focus(); });
    mostra(0);
  }

  /* Formulário de contato: só nome, contato e mensagem (LGPD: minimização) */
  const f = $('#form-contato');
  if (f) {
    let inicio = Date.now();
    $('#escrever')?.addEventListener('toggle', e => { if (e.target.open) { inicio = Date.now(); f.elements.nome.focus(); } });
    const erro = (nome, msg) => { const i = f.elements[nome], e = $(`#erro-${nome}`); i.setAttribute('aria-invalid', msg ? 'true' : 'false'); e.textContent = msg || ''; return !msg; };
    f.onsubmit = async ev => {
      ev.preventDefault();
      const v = Object.fromEntries(new FormData(f));
      const ok = [
        erro('nome', v.nome.trim().length < 2 ? 'Escreva seu nome.' : ''),
        erro('contato', /\S+@\S+\.\S+/.test(v.contato) || fone(v.contato).length >= 10 ? '' : 'Informe um telefone com DDD ou um e-mail.'),
        erro('mensagem', v.mensagem.trim().length < 5 ? 'Escreva sua mensagem.' : v.mensagem.length > 1000 ? 'Use no máximo 1000 caracteres.' : ''),
        erro('consentimento', v.consentimento ? '' : 'Marque para podermos responder.')
      ].every(Boolean);
      if (!ok) return f.querySelector('[aria-invalid="true"]').focus();
      const geral = $('#erro-geral'), bt = f.querySelector('button[type=submit]');
      geral.textContent = ''; bt.disabled = true; bt.textContent = 'Enviando...';
      try {
        const r = await fetch('api/contato', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...v, ms: Date.now() - inicio }) });
        if (!r.ok) throw new Error('falhou');
        f.innerHTML = '<p class="ok" role="status">Mensagem enviada. A recepção responde em horário de atendimento.</p>';
      } catch {
        geral.innerHTML = `Não foi possível enviar agora. Fale com a recepção pelo <a href="${esc(zap)}" target="_blank" rel="noopener">WhatsApp</a> ou pelo telefone ${esc(C.telefone)}.`;
        bt.disabled = false; bt.textContent = 'Enviar mensagem';
      }
    };
  }

  /* Cookies: o site só usa o necessário. O aviso só aparece se houver script de estatística em dados.js. */
  const url = D.analytics.scriptUrl;
  const ler = () => { try { return localStorage.getItem('cookies'); } catch { return null; } };
  const gravar = v => { try { localStorage.setItem('cookies', v); } catch {} };
  const carrega = () => { if (url && !$('script[data-analytics]')) { const s = document.createElement('script'); s.src = url; s.defer = true; s.dataset.analytics = ''; document.head.appendChild(s); } };
  const banner = () => {
    if ($('.cookies')) return;
    const b = document.createElement('div');
    b.className = 'cookies'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Preferências de cookies');
    b.innerHTML = `<p>Usamos cookies necessários para o site funcionar. Com sua permissão, também usamos estatísticas de visita, sem identificar você. <a href="cookies.html">Saiba mais</a></p>
      <div class="acoes"><button class="btn btn-linha" data-c="recusado">Recusar</button><a class="btn btn-linha" href="cookies.html">Configurar</a><button class="btn btn-linha" data-c="aceito">Aceitar</button></div>`;
    $$('[data-c]', b).forEach(x => x.onclick = () => { gravar(x.dataset.c); if (x.dataset.c === 'aceito') carrega(); b.remove(); });
    document.body.appendChild(b);
  };
  if (url) { if (ler() === 'aceito') carrega(); else if (!ler()) banner(); }
  $('#pref-cookies')?.addEventListener('click', () => { try { localStorage.removeItem('cookies'); } catch {} banner(); });
  window.prefCookies = banner;

  /* Barra de progresso e voltar ao topo */
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const barra = $('#progresso'), topoBt = $('#ao-topo');
  const aoRolar = () => { const max = document.documentElement.scrollHeight - innerHeight; barra?.style.setProperty('--p', max > 0 ? scrollY / max : 0); topoBt?.classList.toggle('mostra', scrollY > innerHeight * 1.2); };
  addEventListener('scroll', aoRolar, { passive: true }); aoRolar();
  topoBt?.addEventListener('click', () => { scrollTo({ top: 0, behavior: calmo ? 'auto' : 'smooth' }); $('.marca')?.focus({ preventScroll: true }); });

  /* Animações (desligam se a pessoa pediu menos movimento no sistema) */
  if (!('IntersectionObserver' in window) || calmo) return;
  document.documentElement.classList.add('com-js');
  ['.cab-secao', '.guia', '.abas', '.carrossel', '.filtros', '.duas-col > div', '.tiles .tile', '.contato-baixo > *'].forEach(sel => $$(sel).forEach((el, i) => { el.classList.add('surge'); el.style.setProperty('--atraso', `${Math.min(i % 6, 5) * 0.07}s`); }));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.surge').forEach(el => io.observe(el));
  $$('.numeros b').forEach(b => {
    const m = b.textContent.match(/^(\D*)(\d+)(.*)$/); if (!m) return;
    const alvo = Number(m[2]), t0 = performance.now() + 350, dur = 1100;
    const passo = t => { const p = Math.min(1, Math.max(0, (t - t0) / dur)), e = 1 - Math.pow(1 - p, 3); b.textContent = m[1] + Math.round(alvo * e) + m[3]; if (p < 1) requestAnimationFrame(passo); };
    requestAnimationFrame(passo);
  });
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.addEventListener('pointermove', e => { const c = e.target.closest?.('.medico, .cartao-est, .tile'); if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`); }, { passive: true });
    const ab = $('.abertura'), hj = $('#hoje');
    ab?.addEventListener('pointermove', e => { const r = ab.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; pf.style.setProperty('--ry', `${x * 6}deg`); pf.style.setProperty('--rx', `${-y * 5}deg`); hj.style.setProperty('--tx', `${x * 14}px`); hj.style.setProperty('--ty', `${y * 10}px`); });
    ab?.addEventListener('pointerleave', () => { ['--rx', '--ry'].forEach(v => pf.style.removeProperty(v)); ['--tx', '--ty'].forEach(v => hj.style.removeProperty(v)); });
    $$('.abertura .btn, .topo .btn-escuro').forEach(b => {
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px, ${(e.clientY - r.top - r.height / 2) * .3}px)`; });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }
})();
