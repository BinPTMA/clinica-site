/* Monta o site a partir de dados.js. Tudo o que é da clínica muda em dados.js (ou pelo editar.html). */
(() => {
  // Dentro do painel (index.html?previa) mostra o que está sendo editado, antes de salvar
  const BRUTO = (() => { try { if (location.search.includes('previa') && parent !== window && parent.__PREVIA__) return parent.__PREVIA__; } catch {} return window.DADOS; })();
  // Idioma: PT (padrão) ou EN. Botão no topo; ?lang=en também funciona. Textos sem tradução ficam em português.
  const idioma = (() => { if (location.search.includes('previa')) return 'pt'; const q = new URLSearchParams(location.search).get('lang'); try { if (q) localStorage.setItem('idioma', q); return (q || localStorage.getItem('idioma')) === 'en' ? 'en' : 'pt'; } catch { return q === 'en' ? 'en' : 'pt'; } })();
  const EN = idioma === 'en' && window.INGLES ? window.INGLES : null;
  const L = v => { if (!EN || typeof v !== 'string') return v; const t = v.trim(); if (!t) return v; if (EN[t]) return v.replace(t, EN[t]); for (const [r, f] of window.INGLES_PADROES || []) if (r.test(t)) return v.replace(t, t.replace(r, f)); return v; };
  const traduz = o => Array.isArray(o) ? o.map(traduz) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, traduz(v)])) : L(o);
  const D = EN ? traduz(BRUTO) : BRUTO;
  document.documentElement.lang = EN ? 'en' : 'pt-BR';
  const C = D.clinica, T = D.textos || {};
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const previa = location.search.includes('previa');
  try {
    if (!calmo && !previa && document.querySelector('.abertura') && !sessionStorage.getItem('abertura-vista')) {
      sessionStorage.setItem('abertura-vista', '1');
      const sp = document.createElement('div');
      sp.className = 'splash'; sp.setAttribute('aria-hidden', 'true');
      sp.innerHTML = '<svg viewBox="0 0 54 54"><rect width="54" height="54" rx="14" fill="#5c4033"/><path d="M15 17l12 22 12-22" fill="none" stroke="#fffcf7" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path class="pulso" d="M9 33h9l3-5 4 9 3-4h17" fill="none" stroke="#c9a882" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      document.body.appendChild(sp);
      setTimeout(() => { sp.classList.add('some'); setTimeout(() => sp.remove(), 600); }, 1150);
    }
  } catch {}
  // Tema de cores escolhido no painel (marfim ou pedra). O tema "pedra" é o visual cinza original.
  document.documentElement.dataset.tema = D.aparencia?.tema || 'marfim';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--fundo').trim());
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fone = t => String(t ?? '').replace(/\D/g, '');
  const zapCom = msg => `https://wa.me/${fone(C.whatsapp)}?text=${encodeURIComponent(msg)}`;
  const zap = zapCom(D.agendamento.mensagemWhatsApp || 'Olá, gostaria de agendar uma consulta.');
  const zapServico = t => D.agendamento.linkSistema || zapCom(EN ? `Hello, I'd like to book: ${t}.` : `Olá, gostaria de agendar: ${t}.`);
  const agendar = D.agendamento.linkSistema || 'agendar.html';
  const fora = h => /^https?:/.test(h) ? ' target="_blank" rel="noopener"' : '';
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
  document.title = L(document.title).replace('{nome}', C.nome);
  // Áreas de serviço: cada uma tem a sua página (area.html?a=nome-da-area)
  const slug = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const AREAS = (D.areas || []).filter(a => a.nome), PROC = (D.procedimentos || []).filter(p => p.titulo);
  // o endereço da página usa o nome em português, para o link ser o mesmo nos dois idiomas
  AREAS.forEach(a => { a.id = slug(((BRUTO.areas || []).find((x, i) => D.areas[i] === a) || a).nome); });
  const linkArea = a => `area.html?a=${a.id}`;
  const linkMedico = m => `medico.html?m=${slug((BRUTO.medicos || [])[D.medicos.indexOf(m)]?.nome || m.nome)}`;
  const procDe = a => PROC.filter(p => slug(p.area) === slug(a.nome));
  const etapasDe = a => String(a.etapas || '').split('\n').map(l => l.split('|').map(x => x.trim())).filter(([t]) => t).map(([t, x = '']) => [t, x]);

  /* Textos editáveis */
  $$('[data-k]').forEach(el => { el.textContent = el.dataset.k.split('.').reduce((o, k) => o?.[k], D) ?? ''; });
  $$('[data-t]').forEach(el => { const v = T[el.dataset.t] ?? ''; if ('serif' in el.dataset) el.innerHTML = serifUltima(v); else el.textContent = v; });
  const ch = $('#chamada'); if (ch) ch.innerHTML = serifUltima(C.chamada);
  $$('[data-agendar]').forEach(a => { a.href = agendar; if (!fora(agendar)) a.removeAttribute('target'); });
  $$('[data-zap]').forEach(a => a.href = zap);

  /* Foto da recepção */
  const pf = $('#painel-foto');
  if (pf && C.videoRecepcao && !calmo) { pf.insertAdjacentHTML('afterbegin', `<video src="${esc(C.videoRecepcao)}"${C.fotoRecepcao ? ` poster="${esc(C.fotoRecepcao)}"` : ''} autoplay muted loop playsinline aria-label="Vídeo da recepção da ${esc(C.nome)}"></video>`); pf.classList.add('com-foto', 'com-video'); }
  else if (pf && C.fotoRecepcao) {
    // Foto do topo + fotos da estrutura e do "Sobre", trocando sozinhas
    const fotos = [...new Map([[C.fotoRecepcao, `Recepção da ${C.nome}`], ...(D.estrutura || []).filter(e => e.foto).map(e => [e.foto, e.legenda || '']), ...(C.fotoSobre ? [[C.fotoSobre, '']] : [])])];
    pf.insertAdjacentHTML('afterbegin', fotos.map(([f, alt], i) => `<img class="slide${i ? '' : ' on'}" src="${esc(f)}" alt="${esc(alt)}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}>`).join(''));
    pf.classList.add('com-foto');
    const sl = $$('.slide', pf);
    if (sl.length > 1 && !calmo && !previa) { let at = 0; setInterval(() => { if (document.hidden) return; sl[at].classList.remove('on'); at = (at + 1) % sl.length; sl[at].classList.add('on'); }, 4500); }
  }

  /* Cabeçalho */
  const topo = $('#topo');
  if (topo) {
    const links = [[`${base}#areas`, 'Serviços'], ['clinica.html', 'A clínica'], ['equipe.html', 'Equipe'], ['duvidas.html', 'Convênios e dúvidas'], [`${base}#contato`, 'Contato']];
    topo.className = 'topo';
    topo.innerHTML = `<div class="envolve">
      <a class="marca" href="index.html" aria-label="${esc(C.nome)}, ${EN ? 'home page' : 'página inicial'}"><i aria-hidden="true">${letra}</i>${esc(C.nome)}</a>
      <nav class="menu" id="menu" aria-label="Principal">${links.map(([h, t]) => `<a href="${h}"${h === nomeArquivo || (nomeArquivo === 'area.html' && t === 'Serviços') ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
      <button type="button" class="idioma" aria-label="${EN ? 'Ver o site em português' : 'View the site in English'}" lang="${EN ? 'pt-BR' : 'en'}"><span${EN ? '' : ' class="on"'}>PT</span><span${EN ? ' class="on"' : ''}>EN</span></button>
      <a class="btn btn-escuro" href="${esc(agendar)}"${fora(agendar)}>Agendar consulta</a>
      <button class="abre-menu" aria-expanded="false" aria-controls="menu" aria-label="Abrir menu"><span></span><span></span><span></span></button></div>`;
    const bt = $('.abre-menu', topo);
    bt.onclick = () => { const a = topo.classList.toggle('aberto'); bt.setAttribute('aria-expanded', a); bt.setAttribute('aria-label', L(a ? 'Fechar menu' : 'Abrir menu')); };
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
      <div><h4>Serviços</h4><ul>${AREAS.map(a => `<li><a href="${linkArea(a)}">${esc(a.nome)}</a></li>`).join('')}</ul></div>
      <div><h4>Clínica</h4><ul><li><a href="clinica.html">A clínica</a></li><li><a href="equipe.html">Equipe</a></li><li><a href="duvidas.html">Convênios</a></li><li><a href="duvidas.html#perguntas">Perguntas</a></li></ul></div>
      <div><h4>Para o paciente</h4><ul><li><a href="agendar.html">Agendar online</a></li><li><a href="preparo.html">Preparo para exames</a></li><li><a href="guia-cirurgia.html">Guia da cirurgia</a></li><li><a href="direitos.html">Direitos do paciente</a></li><li><a href="tour.html">Tour pela clínica</a></li>${(D.imprensa || []).some(i => i.titulo) ? '<li><a href="imprensa.html">Imprensa</a></li>' : ''}</ul></div>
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
  if (fx) { const itens = PROC.map(s => `<span>${esc(s.titulo)}</span>`).join('') + `<span><em>${esc(C.nome)}</em></span>`; fx.innerHTML = itens + itens; }
  const des = d => `<svg class="ilustra" viewBox="0 0 120 120" aria-hidden="true">${d}</svg>`;
  const ILUSTRA = [
    [/valva/i, '<circle cx="60" cy="60" r="38"/><path d="M60 22v38L28 80M60 60l32 20"/><path d="M42 30c6 10 6 20 0 30M78 30c-6 10-6 20 0 30"/>'],
    [/aorta/i, '<path d="M38 112V64c0-26 14-42 34-42s28 14 28 30v60"/><path d="M50 22V6M64 20V4M78 24V8"/><path d="M52 112V66c0-16 8-28 20-28s16 8 16 18v56"/>'],
    [/revasc|ponte|safena/i, '<path d="M60 104C30 84 14 64 14 44c0-14 10-24 23-24 10 0 18 6 23 15 5-9 13-15 23-15 13 0 23 10 23 24 0 20-16 40-46 60z"/><path d="M30 34c10 4 18 18 22 34s10 22 22 24" stroke-dasharray="4 5"/><path d="M80 30c-6 14-6 30 4 46"/>'],
    [/exame|eletro|eco|holter/i, '<rect x="10" y="22" width="100" height="70" rx="10"/><path d="M18 62h22l6-12 8 26 8-34 7 20h33"/><path d="M44 104h32"/>'],
    [/pr[eé]-?oper|preparo/i, '<rect x="26" y="16" width="68" height="92" rx="8"/><path d="M46 16v-6h28v6"/><path d="M60 82c-12-8-18-15-18-23 0-6 4-10 9-10 4 0 7 2 9 6 2-4 5-6 9-6 5 0 9 4 9 10 0 8-6 15-18 23z"/>'],
    [/p[oó]s-?oper|acompanha|retorno/i, '<rect x="14" y="22" width="92" height="84" rx="10"/><path d="M14 44h92M38 12v18M82 12v18"/><path d="M44 74l10 10 22-22"/>'],
    [/toxina/i, '<path d="M78 16l26 26M86 24L40 70l-10 2-8 18 18-8 2-10 46-46"/><path d="M60 50l10 10M52 58l10 10"/>'],
    [/preench|hialur/i, '<path d="M60 12C44 36 30 54 30 72a30 30 0 0 0 60 0c0-18-14-36-30-60z"/><path d="M46 76c0 8 6 14 14 14"/>'],
    [/bioestim|col[aá]geno/i, '<path d="M14 40c16-10 30 10 46 0s30 10 46 0M14 60c16-10 30 10 46 0s30 10 46 0M14 80c16-10 30 10 46 0s30 10 46 0"/>'],
    [/peeling/i, '<path d="M16 86l44-22 44 22-44 22z"/><path d="M16 66l44-22 44 22"/><path d="M16 46l44-22 44 22"/>'],
    [/cicatri/i, '<path d="M14 60c30-14 62-14 92 0"/><path d="M28 46l6 22M44 42l4 24M60 40v24M76 42l-4 24M92 46l-6 22"/>'],
    [/est[eé]t|pele/i, '<path d="M70 14c-24 0-38 18-38 40 0 10-8 18-12 24 6 2 10 4 10 10v6c0 6 6 10 14 10h10v10"/><path d="M70 14c18 0 30 14 30 32"/>'],
    [/./, '<path d="M60 104C30 84 14 64 14 44c0-14 10-24 23-24 10 0 18 6 23 15 5-9 13-15 23-15 13 0 23 10 23 24 0 20-16 40-46 60z"/><path d="M26 58h16l6-10 8 20 6-14 4 4h28"/>']
  ];
  const ilustraDe = t => des(ILUSTRA.find(([r]) => r.test(t))[1]);
  const ehEstetica = a => /dermat|est[eé]t/i.test(a || '');
  const cartaoProc = (p, i, est) => `<article class="cartao-est">${ilustraDe(p.titulo + (est ? ' estética' : ''))}<span class="n">${String(i + 1).padStart(2, '0')}</span><h3>${esc(p.titulo)}</h3><p>${esc(p.texto)}</p>${p.quemRealiza ? `<div class="quem">Quem realiza: <b>${esc(p.quemRealiza)}</b></div>` : ''}
    <a class="agendar-link" href="${esc(zapServico(est ? `${EN ? 'assessment for' : 'avaliação para'} ${p.titulo}` : p.titulo))}" target="_blank" rel="noopener">${est ? 'Agendar avaliação' : 'Agendar'} ${ic.seta}</a></article>`;
  put('#lista-areas', AREAS.map((a, i) => `<a class="area-cartao" href="${linkArea(a)}">
    <span class="area-foto">${a.foto ? `<img src="${esc(a.foto)}" alt="" loading="lazy">` : ''}</span>
    <span class="area-txt"><span class="n">${String(i + 1).padStart(2, '0')}</span><b>${esc(a.nome)}</b><span>${esc(a.resumo || '')}</span><span class="area-ver">Ver serviços ${ic.seta}</span></span></a>`).join(''));
  /* Página de uma área */
  const pa = $('#pagina-area');
  if (pa) {
    const q = new URLSearchParams(location.search).get('a'), a = AREAS.find(x => x.id === q) || AREAS[0];
    if (a) {
      const est = ehEstetica(a.nome), fotos = [a.foto, a.foto2, a.foto3].filter(Boolean), lista = procDe(a);
      const pergs = D.perguntas.filter(p => p.area && slug(p.area) === slug(a.nome));
      document.title = `${a.nome} · ${C.nome}`;
      pa.innerHTML = `<section class="area-topo"><div class="envolve">
        <a class="voltar" href="${base}#areas">${ic.esq} Todos os serviços</a>
        <div class="area-cab"><div><span class="rotulo">${esc(T.areasRotulo || 'Serviços')}</span><h1>${serifUltima(a.nome)}</h1></div>
          <div><p>${esc(a.texto || a.resumo || '')}</p><div class="acoes"><a class="btn btn-escuro" href="${esc(zapServico(est ? `${EN ? 'assessment in' : 'avaliação em'} ${a.nome}` : `${EN ? 'appointment in' : 'consulta em'} ${a.nome}`))}" target="_blank" rel="noopener">Agendar ${est ? 'avaliação' : 'consulta'} ${ic.seta}</a></div></div></div>
        ${fotos.length ? `<div class="area-fotos n${fotos.length}">${fotos.map((f, i) => `<img src="${esc(f)}" alt="" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}>`).join('')}</div>` : ''}</div></section>
      <section class="secao escuro"><div class="envolve">
        <div class="cab-secao"><div><span class="rotulo">O que fazemos</span><h2>${serifUltima(EN ? (lista.length === 1 ? '1 service' : `${lista.length} services`) : (lista.length === 1 ? '1 serviço' : `${lista.length} serviços`))}</h2></div><p>Toque em agendar para falar com a recepção pelo WhatsApp. A mensagem já vai com o nome do serviço.</p></div>
        <div class="grade-proc">${lista.map((p, i) => cartaoProc(p, i, est)).join('')}</div>
        ${est ? `<p class="aviso">${svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>')}Os resultados variam de pessoa para pessoa. A indicação depende de avaliação médica individual. Nenhum procedimento é feito sem consulta de avaliação.</p>` : ''}
      </div></section>
      ${etapasDe(a).length ? `<section class="secao"><div class="envolve"><div class="cab-secao"><div><span class="rotulo">${L('Passo a passo')}</span><h2>${serifUltima(L('O que esperar'))}</h2></div><p>${L('Cada caso é diferente. Na consulta, o médico explica o que vale para você.')}</p></div>
        <ol class="etapas">${etapasDe(a).map(([t, x], i) => `<li><span class="n">${String(i + 1).padStart(2, '0')}</span><h3>${esc(t)}</h3><p>${esc(x)}</p></li>`).join('')}</ol>
        <div class="acoes">${/cirurg/i.test(a.id) ? `<a class="btn btn-linha" href="guia-cirurgia.html">${L('Guia completo da cirurgia')}</a>` : ''}${a.id === 'cardiologia' ? `<a class="btn btn-linha" href="preparo.html">${L('Preparo para exames')}</a>` : ''}<a class="btn btn-escuro" href="agendar.html?area=${a.id}">${L('Pedir horário online')}</a></div></div></section>` : ''}
      ${pergs.length ? `<section class="secao"><div class="envolve duas-col"><div><span class="rotulo">Dúvidas</span><h2 class="h2">${serifUltima((EN ? 'About ' : 'Sobre ') + a.nome.toLowerCase())}</h2><p class="sub"><a href="duvidas.html">Ver todas as perguntas</a></p></div><div class="perguntas">${pergs.map(p => `<details><summary>${esc(p.pergunta)}</summary><p>${esc(p.resposta)}</p></details>`).join('')}</div></div></section>` : ''}
      <section class="secao"><div class="envolve"><div class="cab-secao"><div><span class="rotulo">Outras áreas</span><h2>${serifUltima(L('Veja também'))}</h2></div></div>
        <div class="outras-areas">${AREAS.filter(x => x !== a).map(x => `<a href="${linkArea(x)}">${x.foto ? `<img src="${esc(x.foto)}" alt="" loading="lazy">` : ''}<span>${esc(x.nome)}</span>${ic.seta}</a>`).join('')}</div></div></section>`;
    }
  }
  put('#lista-equipe', D.medicos.map(m => {
    // CFM: especialidade só aparece com RQE. Sem RQE, aparece como médico/médica.
    const esp = m.especialidade && m.rqe ? `${esc(m.especialidade)} · RQE ${esc(m.rqe)}` : (/^Dra\b/i.test(m.nome) ? 'Médica' : 'Médico');
    return `<article class="medico ${ehEstetica(areaDe(m)) ? 'area-est' : 'area-cardio'}" data-area="${esc(areaDe(m))}"><div class="foto">${m.foto ? `<img src="${esc(m.foto)}" alt="Foto de ${esc(m.nome)}" loading="lazy" width="480" height="408">` : `<span aria-hidden="true">${esc(iniciais(m.nome))}</span>`}</div>
      <div class="info">${m.funcao ? `<span class="selo">${esc(m.funcao)}</span>` : ''}<h3><a class="link-medico" href="${linkMedico(m)}">${esc(m.nome)}</a></h3><div class="esp">${esp}</div><div class="crm">CRM/${esc(m.uf)} ${esc(m.crm)}</div>${m.bio ? `<p class="bio">${esc(m.bio)}</p>` : ''}
      <a class="conferir" href="https://portal.cfm.org.br/busca-medicos/" target="_blank" rel="noopener">Conferir registro no CFM<span class="sr"> (abre o site do Conselho Federal de Medicina)</span></a></div></article>`;
  }).join(''));
  const bn = $('#banner-equipe'), comFoto = D.medicos.filter(m => m.foto).slice(0, 4);
  if (bn && comFoto.length >= 2) {
    bn.hidden = false;
    bn.innerHTML = `<div class="banner-fotos">${comFoto.map(m => `<img src="${esc(m.foto)}" alt="" loading="lazy">`).join('')}</div>
      <div class="banner-txt"><span class="rotulo">${esc(T.bannerRotulo || '')}</span><p>${serifUltima(T.bannerTitulo || '')}</p></div>`;
  }
  // Na página "A clínica" as 3 primeiras fotos (Sobre + 2 da galeria) ficam no topo; a galeria mostra o resto
  let gal = (D.galeria || []).filter(g => g.foto);
  const cf = $('#clinica-fotos');
  if (cf) { const topo = [C.fotoSobre, ...gal.map(g => g.foto)].filter(Boolean).slice(0, 3); cf.className = `area-fotos n${topo.length}`; cf.innerHTML = topo.map((f, i) => `<img src="${esc(f)}" alt="" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}>`).join(''); gal = gal.filter(g => !topo.includes(g.foto)); }
  if (gal.length >= 2 && $('#galeria')) {
    $('#galeria').hidden = false;
    put('#lista-galeria', gal.map((g, i) => `<figure class="${i === 0 ? 'alta' : i === 1 ? 'larga' : ''}"><img src="${esc(g.foto)}" alt="${esc(g.legenda || '')}" loading="lazy">${g.legenda ? `<figcaption>${esc(g.legenda)}</figcaption>` : ''}</figure>`).join(''));
  }
  /* Sobre, estrutura, como funciona, depoimentos e chamada final */
  $$('[data-foto]').forEach(el => { const f = C[el.dataset.foto]; if (f) el.innerHTML = `<img src="${esc(f)}" alt="" loading="lazy">`; else el.hidden = true; });
  put('#lista-historia', (D.historia || []).filter(h => h.titulo).map(h => `<li><span class="ano">${esc(h.ano)}</span><div><h3>${esc(h.titulo)}</h3><p>${esc(h.texto)}</p></div></li>`).join(''));
  put('#lista-valores', (D.valores || []).filter(Boolean).map(v => `<li>${esc(v)}</li>`).join(''));
  put('#equipe-resumo', D.medicos.filter(m => m.nome).slice(0, 4).map(m => `<a href="${linkMedico(m)}" class="pessoa"><span class="pessoa-foto">${m.foto ? `<img src="${esc(m.foto)}" alt="" loading="lazy">` : `<i aria-hidden="true">${esc(iniciais(m.nome))}</i>`}</span><b>${esc(m.nome)}</b><span>${m.especialidade && m.rqe ? esc(m.especialidade) : (/^Dra\b/i.test(m.nome) ? 'Médica' : 'Médico')} · CRM/${esc(m.uf)} ${esc(m.crm)}</span></a>`).join(''));
  put('#lista-estrutura', (D.estrutura || []).filter(e => e.foto).map(e => `<figure><img src="${esc(e.foto)}" alt="${esc(e.legenda || '')}" loading="lazy">${e.legenda ? `<figcaption>${esc(e.legenda)}</figcaption>` : ''}</figure>`).join(''));
  put('#lista-passos', (D.passos || []).filter(p => p.titulo).map((p, i) => `<li><span class="n">${String(i + 1).padStart(2, '0')}</span><div><h3>${esc(p.titulo)}</h3><p>${esc(p.texto)}</p></div></li>`).join(''));
  const dep = (D.depoimentos || []).filter(d => d.texto);
  if ($('#depoimentos')) { $('#depoimentos').hidden = !dep.length; put('#lista-depoimentos', dep.map(d => `<figure class="depo"><blockquote>${esc(d.texto)}</blockquote><figcaption>${d.foto ? `<img src="${esc(d.foto)}" alt="" loading="lazy" width="48" height="48">` : ''}<span>${esc(d.nome)}</span></figcaption></figure>`).join('')); }
  const cta = $('#cta-foto');
  if (cta && C.fotoCta) cta.innerHTML = `<picture>${C.fotoCtaCelular ? `<source media="(max-width: 640px)" srcset="${esc(C.fotoCtaCelular)}">` : ''}<img src="${esc(C.fotoCta)}" alt="" loading="lazy"></picture>`;
  put('#lista-outros', (D.outrosProfissionais || []).filter(o => o.nome).map(o => `<span><b>${esc(o.nome)}</b> · ${esc(o.profissao)} · ${esc(o.conselho)} ${esc(o.registro)}</span>`).join(''));
  put('#lista-convenios', D.convenios.filter(Boolean).map(c => `<li>${esc(c)}</li>`).join(''));
  put('#lista-perguntas', D.perguntas.map(p => `<details><summary>${esc(p.pergunta)}</summary><p>${esc(p.resposta)}</p></details>`).join(''));
  // Contato em cartões: o cartão inteiro é clicável
  put('#tiles', [
    [zap, ic.msg, 'WhatsApp', zapLegivel(C.whatsapp), true],
    [`tel:${fone(C.telefone)}`, ic.tel, L('Ligar'), C.telefone],
    [`mailto:${C.email}`, ic.mail, L('E-mail'), C.email],
    [C.linkMapa, ic.pino, 'Como chegar', `${C.endereco}, ${C.bairroCidade}`, true]
  ].map(([href, i, t, v, fora]) => `<a class="tile" href="${esc(href)}"${fora ? ' target="_blank" rel="noopener"' : ''}><span class="tile-ic">${i}</span><span class="tile-txt"><b>${esc(t)}</b><span>${esc(v)}</span></span><span class="tile-seta">${ic.seta}</span></a>`).join(''));
  put('#horarios-card', `<div class="hoje-status ${st.cls}"><i aria-hidden="true"></i>${esc(st.txt)}</div>${listaHorarios}`);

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

  /* Filtro da equipe por área */
  const fe = $('#filtros-equipe'), cards = $$('#lista-equipe .medico');
  if (fe && cards.length > 2) {
    const areas = ['Todos', ...new Set(D.medicos.map(areaDe))];
    fe.innerHTML = areas.map((a, i) => `<button type="button" aria-pressed="${i === 0}" data-a="${i ? esc(a) : ''}">${esc(L(a))}</button>`).join('');
    $$('button', fe).forEach(b => b.onclick = () => {
      $$('button', fe).forEach(x => x.setAttribute('aria-pressed', x === b));
      cards.forEach(c => { const ok = !b.dataset.a || c.dataset.area === b.dataset.a; c.classList.toggle('some', !ok); c.classList.remove('entra'); if (ok) { void c.offsetWidth; c.classList.add('entra'); } });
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
      gp.classList.toggle('area-est', ehEstetica(c.area)); gp.classList.toggle('area-cardio', !ehEstetica(c.area));
      gp.innerHTML = `<span class="rotulo">${esc(c.area)}</span><h3>${esc(c.opcao)}</h3><p>${esc(c.explica)}</p>
        ${quem.length ? `<div><span class="rotulo" style="display:block;margin-bottom:10px">${L('Quem atende')}</span><div class="quem-atende">${quem.map(m => `<a href="${$('#equipe') ? '' : 'equipe.html'}#equipe" data-area="${esc(c.area)}"><i aria-hidden="true">${m.foto ? `<img src="${esc(m.foto)}" alt="" loading="lazy" width="32" height="32">` : esc(iniciais(m.nome))}</i><span>${esc(m.nome)}<small>CRM/${esc(m.uf)} ${esc(m.crm)}</small></span></a>`).join('')}</div></div>` : ''}
        <div class="acoes"><a class="btn btn-escuro" href="${esc(zapServico(c.agendar || c.opcao))}" target="_blank" rel="noopener">${L('Agendar')} ${esc(c.agendar || c.opcao)} ${ic.seta}</a></div>`;
      $$('[data-area]', gp).forEach(a => a.addEventListener('click', () => $$('#filtros-equipe button').find(b => b.dataset.a === a.dataset.area)?.click()));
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
        erro('nome', v.nome.trim().length < 2 ? L('Escreva seu nome.') : ''),
        erro('contato', /\S+@\S+\.\S+/.test(v.contato) || fone(v.contato).length >= 10 ? '' : L('Informe um telefone com DDD ou um e-mail.')),
        erro('mensagem', v.mensagem.trim().length < 5 ? L('Escreva sua mensagem.') : v.mensagem.length > 1000 ? L('Use no máximo 1000 caracteres.') : ''),
        erro('consentimento', v.consentimento ? '' : L('Marque para podermos responder.'))
      ].every(Boolean);
      if (!ok) return f.querySelector('[aria-invalid="true"]').focus();
      const geral = $('#erro-geral'), bt = f.querySelector('button[type=submit]');
      geral.textContent = ''; bt.disabled = true; bt.textContent = L('Enviando...');
      try {
        const r = await fetch('api/contato', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...v, ms: Date.now() - inicio }) });
        if (!r.ok) throw new Error('falhou');
        f.innerHTML = `<p class="ok" role="status">${L('Mensagem enviada. A recepção responde em horário de atendimento.')}</p>`;
      } catch {
        geral.innerHTML = `${L('Não foi possível enviar agora. Fale com a recepção pelo')} <a href="${esc(zap)}" target="_blank" rel="noopener">WhatsApp</a> ${L('ou pelo telefone')} ${esc(C.telefone)}.`;
        bt.disabled = false; bt.textContent = L('Enviar mensagem');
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
    b.innerHTML = `<p>${L('Usamos cookies necessários para o site funcionar. Com sua permissão, também usamos estatísticas de visita, sem identificar você.')} <a href="cookies.html">${L('Saiba mais')}</a></p>
      <div class="acoes"><button class="btn btn-linha" data-c="recusado">${L('Recusar')}</button><a class="btn btn-linha" href="cookies.html">${L('Configurar')}</a><button class="btn btn-linha" data-c="aceito">${L('Aceitar')}</button></div>`;
    $$('[data-c]', b).forEach(x => x.onclick = () => { gravar(x.dataset.c); if (x.dataset.c === 'aceito') carrega(); b.remove(); });
    document.body.appendChild(b);
  };
  if (url) { if (ler() === 'aceito') carrega(); else if (!ler()) banner(); }
  $('#pref-cookies')?.addEventListener('click', () => { try { localStorage.removeItem('cookies'); } catch {} banner(); });
  window.prefCookies = banner;

  /* Barra de baixo no celular (estilo app): atalhos com ícones e o agendar no meio */
  const bm = $('#barra-movel');
  if (bm) {
    const i2 = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const itens = [
      ['abertura', 'index.html', 'Início', i2('<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>')],
      ['areas', `${base}#areas`, 'Serviços', i2('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M6 11h3l1.5-2.5 2 5 1.5-2.5h4"/>')],
      ['agendar', agendar, 'Agendar', i2('<path d="M12 6v12M6 12h12"/>')],
      ['clinica', 'clinica.html', 'A clínica', i2('<path d="M4 20V9l8-5 8 5v11"/><path d="M10 20v-5h4v5M12 8v4M10 10h4"/>')],
      ['contato', `${base}#contato`, 'Contato', i2('<path d="M20 11.5a8 8 0 0 1-11.7 7.1L4 20l1.4-4.1A8 8 0 1 1 20 11.5z"/>')]
    ];
    bm.innerHTML = itens.map(([id, href, t, i]) => id === 'agendar'
      ? `<a class="bm-agendar" href="${esc(href)}"${fora(href)} aria-label="${L('Agendar consulta')}"><span>${i}</span></a>`
      : `<a href="${href}" data-bm="${id}">${i}<span>${t}</span></a>`).join('');
    const alvos = itens.map(([id]) => id === 'abertura' ? $('.abertura') : $('#' + id)).filter(Boolean);
    const daPagina = { 'clinica.html': 'clinica', 'equipe.html': 'clinica', 'area.html': 'areas', 'duvidas.html': 'clinica' }[nomeArquivo];
    if (daPagina) $$('[data-bm]', bm).forEach(a => a.classList.toggle('on', a.dataset.bm === daPagina));
    // a seção ativa é a última cujo topo já passou de 40% da tela
    const marcaBarra = () => {
      const linha = innerHeight * .4, atual = alvos.filter(el => el.getBoundingClientRect().top <= linha).pop() || alvos[0];
      const id = atual.classList.contains('abertura') ? 'abertura' : atual.id;
      $$('[data-bm]', bm).forEach(a => a.classList.toggle('on', a.dataset.bm === id));
    };
    let pedido = 0;
    if (!daPagina) addEventListener('scroll', () => { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; marcaBarra(); }); }, { passive: true });
    if (alvos.length && !daPagina) marcaBarra();
  }


  /* Página de cada médico */
  const pm = $('#pagina-medico');
  if (pm) {
    const q = new URLSearchParams(location.search).get('m'), m = D.medicos.find(x => linkMedico(x).endsWith('=' + q)) || D.medicos[0];
    if (m) {
      const esp = m.especialidade && m.rqe ? `${esc(m.especialidade)} · RQE ${esc(m.rqe)}` : L(/^Dra\b/i.test(m.nome) ? 'Médica' : 'Médico');
      const areasM = AREAS.filter(a => String(BRUTO.medicos[D.medicos.indexOf(m)]?.atende || '').split(',').map(slug).includes(a.id));
      document.title = `${m.nome} · ${C.nome}`;
      pm.innerHTML = `<section class="area-topo"><div class="envolve">
        <a class="voltar" href="equipe.html">${ic.esq} ${L('Toda a equipe')}</a>
        <div class="medico-perfil"><div class="medico-foto">${m.foto ? `<img src="${esc(m.foto)}" alt="${esc(m.nome)}" fetchpriority="high">` : `<i aria-hidden="true">${esc(iniciais(m.nome))}</i>`}</div>
          <div>${m.funcao ? `<span class="selo">${esc(m.funcao)}</span>` : ''}<h1>${serifUltima(m.nome)}</h1><p class="esp">${esp}</p><p class="crm">CRM/${esc(m.uf)} ${esc(m.crm)}</p>
            ${m.bio ? `<p class="bio">${esc(m.bio)}</p>` : ''}${m.formacao ? `<p class="bio"><b>${L('Formação')}:</b> ${esc(m.formacao)}</p>` : ''}
            ${areasM.length ? `<div class="medico-areas"><span class="rotulo">${L('Áreas')}</span>${areasM.map(a => `<a href="${linkArea(a)}">${esc(a.nome)}</a>`).join('')}</div>` : ''}
            <div class="acoes"><a class="btn btn-escuro" href="agendar.html?medico=${linkMedico(m).split('=')[1]}">${L('Pedir horário com')} ${esc(m.nome.split(' ').slice(0, 2).join(' '))}</a>
            <a class="btn btn-linha" href="https://portal.cfm.org.br/busca-medicos/" target="_blank" rel="noopener">${L('Conferir registro no CFM')}</a></div></div></div></div></section>`;
    }
  }

  /* Preparo para exames, guia da cirurgia, imprensa */
  const linhas = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean);
  put('#lista-exames', (D.exames || []).filter(x => x.titulo).map(x => `<details class="exame"><summary><span><b>${esc(x.titulo)}</b>${x.duracao ? `<small>${esc(x.duracao)}</small>` : ''}</span><span class="mais" aria-hidden="true"></span></summary>
    <div class="exame-corpo"><div><span class="rotulo">${L('Antes do exame')}</span><ul>${linhas(x.preparo).map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>${x.levar ? `<div><span class="rotulo">${L('O que levar')}</span><p>${esc(x.levar)}</p></div>` : ''}</div></details>`).join('')
    + `<p class="aviso-claro">${L('Cada pedido médico pode ter orientações próprias. Na dúvida, siga o que seu médico disse e confirme com a recepção.')}</p>`);
  put('#lista-guia', (D.guiaCirurgia || []).filter(x => x.titulo).map((x, i) => `<li><span class="n">${String(i + 1).padStart(2, '0')}</span><div><h3>${esc(x.titulo)}</h3><p>${esc(x.texto)}</p></div></li>`).join(''));
  const al = (D.alertasCirurgia || []).filter(Boolean);
  put('#alertas-cir', al.length ? `<h2>${L('Depois da alta, procure o pronto-socorro se tiver')}</h2><ul>${al.map(a => `<li>${esc(a)}</li>`).join('')}</ul><p>${L('Em emergência, ligue 192 (SAMU).')}</p>` : '');
  const imp = (D.imprensa || []).filter(x => x.titulo);
  put('#lista-imprensa', imp.length ? imp.map(x => `<a class="materia" href="${esc(x.link || '#')}"${x.link ? ' target="_blank" rel="noopener"' : ''}><span class="rotulo">${esc(x.veiculo || '')}${x.data ? ` · ${esc(x.data)}` : ''}</span><b>${esc(x.titulo)}</b>${x.link ? `<span class="area-ver">${L('Ler matéria')} ${ic.seta}</span>` : ''}</a>`).join('') : `<p class="aviso-claro">${L('Em breve.')}</p>`);

  /* Tour: todas as fotos da clínica em tela grande, com setas e miniaturas */
  const tr = $('#tour');
  if (tr) {
    const fotos = [...new Map([[C.fotoSobre, L('Sala de espera')], [C.fotoRecepcao, L('Atendimento')], ...(D.estrutura || []).map(e => [e.foto, e.legenda]), ...(D.galeria || []).map(g => [g.foto, g.legenda])].filter(([f]) => f))];
    let at = 0;
    tr.innerHTML = `<div class="tour-palco"><img id="tour-img" alt=""><button type="button" class="seta tour-ant" aria-label="${L('Anterior')}">${ic.esq}</button><button type="button" class="seta tour-prox" aria-label="${L('Próximo')}">${ic.dir}</button><p class="tour-leg" id="tour-leg" aria-live="polite"></p></div>
      <div class="tour-mini">${fotos.map(([f, l], i) => `<button type="button" data-i="${i}" aria-label="${esc(l || String(i + 1))}"><img src="${esc(f)}" alt="" loading="lazy"></button>`).join('')}</div>`;
    const mostra = i => { at = (i + fotos.length) % fotos.length; const [f, l] = fotos[at]; $('#tour-img').src = f; $('#tour-img').alt = l || ''; $('#tour-leg').textContent = `${at + 1} / ${fotos.length}${l ? ' · ' + l : ''}`; $$('.tour-mini button', tr).forEach((b, j) => b.setAttribute('aria-current', j === at)); };
    $('.tour-ant', tr).onclick = () => mostra(at - 1); $('.tour-prox', tr).onclick = () => mostra(at + 1);
    $$('.tour-mini button', tr).forEach(b => b.onclick = () => mostra(+b.dataset.i));
    addEventListener('keydown', e => { if (e.key === 'ArrowLeft') mostra(at - 1); if (e.key === 'ArrowRight') mostra(at + 1); });
    let x0 = null; $('.tour-palco', tr).addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    $('.tour-palco', tr).addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) mostra(at + (dx < 0 ? 1 : -1)); x0 = null; });
    if (fotos.length) mostra(0);
  }

  /* Agenda online: área → serviço → médico → dia → horário → dados. A recepção confirma depois. */
  const ag = $('#agendar');
  if (ag) {
    const qs = new URLSearchParams(location.search), DIAS = EN ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
    const atende = (m, a) => String(BRUTO.medicos[D.medicos.indexOf(m)]?.atende || '').split(',').map(slug).includes(a.id);
    const idMed = m => linkMedico(m).split('=')[1];
    let st = { area: AREAS.find(a => a.id === qs.get('area')) || null, medico: D.medicos.find(m => idMed(m) === qs.get('medico')) || null, servico: '', dia: '', hora: '' };
    if (st.medico && !st.area) st.area = AREAS.find(a => atende(st.medico, a)) || null;
    const hojeSP = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
    const diaMais = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
    const semana = d => new Date(d + 'T12:00:00Z').getUTCDay();
    // ponytail: São Paulo sem horário de verão (fuso fixo -03:00); revisar se o horário de verão voltar
    const iso = (d, h) => `${d}T${h}:00-03:00`;
    const horarios = m => { const out = [], [hi, mi] = m.agendaInicio.split(':').map(Number), [hf, mf] = m.agendaFim.split(':').map(Number), passo = Number(m.agendaDuracao) || 30; for (let t = hi * 60 + mi; t + passo <= hf * 60 + mf; t += passo) out.push(`${String(t / 60 | 0).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`); return out; };
    const passo = (n, titulo, corpo, ativo = true) => `<section class="ag-passo${ativo ? '' : ' fechado'}"><h2><span>${n}</span>${titulo}</h2>${ativo ? corpo : ''}</section>`;
    let ocupados = [];
    const desenhaAg = async () => {
      const meds = st.area ? D.medicos.filter(m => atende(m, st.area)) : [];
      if (st.medico && st.area && !atende(st.medico, st.area)) st.medico = null;
      let html = passo(1, L('Área'), `<div class="ag-opcoes">${AREAS.map(a => `<button type="button" data-area="${a.id}" aria-pressed="${st.area === a}">${esc(a.nome)}</button>`).join('')}</div>`);
      if (st.area) {
        const servs = procDe(st.area);
        html += passo(2, L('Serviço (opcional)'), `<select id="ag-servico"><option value="">${L('Consulta / ainda não sei')}</option>${servs.map(p => `<option${st.servico === p.titulo ? ' selected' : ''}>${esc(p.titulo)}</option>`).join('')}</select>`);
        html += passo(3, L('Médico'), meds.length ? `<div class="ag-medicos">${meds.map(m => `<button type="button" data-med="${idMed(m)}" aria-pressed="${st.medico === m}"><span class="pessoa-foto">${m.foto ? `<img src="${esc(m.foto)}" alt="">` : `<i>${esc(iniciais(m.nome))}</i>`}</span><b>${esc(m.nome)}</b><small>${m.especialidade && m.rqe ? esc(m.especialidade) : ''}</small></button>`).join('')}</div>`
          : `<p>${L('Esta área ainda não tem agenda online. Fale com a recepção:')} <a class="btn btn-linha" href="${esc(zapServico(st.area.nome))}" target="_blank" rel="noopener">WhatsApp</a></p>`);
      } else html += passo(2, L('Serviço (opcional)'), '', false) + passo(3, L('Médico'), '', false);
      if (st.medico) {
        const m = st.medico, h0 = hojeSP(), dias = [], ds = String(m.agendaDias).split(',').map(Number);
        for (let i = 0; dias.length < 14 && i < 60; i++) { const d = diaMais(h0, i); if (ds.includes(semana(d))) dias.push(d); }
        if (!st.dia || !dias.includes(st.dia)) st.dia = dias[0] || '';
        html += passo(4, L('Dia'), `<div class="ag-dias">${dias.map(d => `<button type="button" data-dia="${d}" aria-pressed="${st.dia === d}"><small>${DIAS[semana(d)]}</small><b>${d.slice(8)}/${d.slice(5, 7)}</b></button>`).join('')}</div>`);
        const livres = horarios(m).filter(h => Date.parse(iso(st.dia, h)) > Date.now() + 3600e3);
        html += passo(5, L('Horário'), livres.length ? `<div class="ag-horas">${livres.map(h => { const oc = ocupados.some(o => Date.parse(o) === Date.parse(iso(st.dia, h))); return `<button type="button" data-hora="${h}" aria-pressed="${st.hora === h}"${oc ? ` disabled title="${L('Ocupado')}"` : ''}>${h}</button>`; }).join('')}</div>` : `<p>${L('Sem horários neste dia. Escolha outro.')}</p>`);
      } else html += passo(4, L('Dia'), '', false) + passo(5, L('Horário'), '', false);
      html += passo(6, L('Seus dados'), st.hora ? `<form class="form" id="ag-form" novalidate>
          <p class="ag-resumo">${esc(st.area.nome)}${st.servico ? ` · ${esc(st.servico)}` : ''} · ${esc(st.medico.nome)} · ${DIAS[semana(st.dia)]} ${st.dia.slice(8)}/${st.dia.slice(5, 7)} ${L('às')} ${st.hora}</p>
          <div class="campo"><label for="ag-nome">${L('Nome')}</label><input id="ag-nome" name="nome" autocomplete="name" maxlength="80" required></div>
          <div class="campo"><label for="ag-contato">${L('Celular com DDD (WhatsApp)')}</label><input id="ag-contato" name="contato" autocomplete="tel" inputmode="tel" maxlength="40" required></div>
          <p class="alerta-saude">${L('Não informe dados de saúde aqui. Eles serão tratados na consulta.')}</p>
          <label class="isca" aria-hidden="true">${L('Não preencha')}<input name="site" tabindex="-1" autocomplete="off"></label>
          <label class="check"><input type="checkbox" name="consentimento" value="sim"><span>${L('Li a')} <a href="privacidade.html">${L('Política de Privacidade')}</a> ${L('e concordo com o uso destes dados apenas para a clínica confirmar meu horário.')}</span></label>
          <p class="erro-geral" id="ag-erro" role="alert"></p>
          <div class="acoes"><button class="btn btn-escuro" type="submit">${L('Enviar pedido')}</button>
          <a class="btn btn-linha" href="${esc(zapCom((EN ? "Hello, I'd like to book: " : 'Olá, gostaria de agendar: ') + [st.area.nome, st.servico, st.medico.nome, `${st.dia.slice(8)}/${st.dia.slice(5, 7)} ${st.hora}`].filter(Boolean).join(' · ')))}" target="_blank" rel="noopener">${L('Prefiro combinar pelo WhatsApp')}</a></div></form>` : '', !!st.hora);
      ag.innerHTML = html;
      $$('[data-area]', ag).forEach(b => b.onclick = () => { st.area = AREAS.find(a => a.id === b.dataset.area); st.medico = null; st.servico = ''; st.hora = ''; desenhaAg(); });
      $('#ag-servico')?.addEventListener('change', e => { st.servico = e.target.value; });
      $$('[data-med]', ag).forEach(b => b.onclick = () => { st.medico = D.medicos.find(m => idMed(m) === b.dataset.med); st.dia = ''; st.hora = ''; carregaOcupados(); });
      $$('[data-dia]', ag).forEach(b => b.onclick = () => { st.dia = b.dataset.dia; st.hora = ''; desenhaAg(); });
      $$('[data-hora]', ag).forEach(b => b.onclick = () => { st.hora = b.dataset.hora; desenhaAg(); setTimeout(() => $('#ag-nome')?.focus(), 50); });
      const f = $('#ag-form');
      if (f) { const t0 = Date.now(); f.onsubmit = async ev => {
        ev.preventDefault(); const v = Object.fromEntries(new FormData(f)), er = $('#ag-erro');
        if (v.nome.trim().length < 2) return er.textContent = L('Escreva seu nome.');
        if (fone(v.contato).length < 10) return er.textContent = L('Informe um celular com DDD.');
        if (!v.consentimento) return er.textContent = L('Marque para podermos confirmar seu horário.');
        const bt = f.querySelector('button[type=submit]'); bt.disabled = true; bt.textContent = L('Enviando...');
        const r = await fetch('api/agenda', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...v, inicio: iso(st.dia, st.hora), medico: BRUTO.medicos[D.medicos.indexOf(st.medico)].nome, servico: st.servico, ms: Date.now() - t0 }) }).catch(() => null);
        const j = r ? await r.json().catch(() => ({})) : {};
        if (r?.ok && j.token) { ag.innerHTML = `<div class="ag-ok"><h2>${serifUltima(L('Pedido enviado!'))}</h2><p>${L('A recepção vai confirmar seu horário pelo WhatsApp ou telefone, em horário de atendimento. Guarde o link abaixo para acompanhar ou cancelar.')}</p><div class="acoes"><a class="btn btn-escuro" href="confirmar.html?t=${esc(j.token)}">${L('Acompanhar meu pedido')}</a><a class="btn btn-linha" href="index.html">${L('Voltar ao início')}</a></div></div>`; return; }
        if (r?.status === 409) { er.textContent = L('Esse horário acabou de ser pedido por outra pessoa. Escolha outro.'); st.hora = ''; await carregaOcupados(); return; }
        er.innerHTML = `${esc(j.erro && !/ocupado/.test(j.erro) ? L(j.erro) : L('Não foi possível enviar agora.'))} <a href="${esc(zap)}" target="_blank" rel="noopener">WhatsApp</a>`;
        bt.disabled = false; bt.textContent = L('Enviar pedido');
      }; }
    };
    const carregaOcupados = async () => {
      if (!st.medico) return desenhaAg();
      const de = hojeSP(), ate = diaMais(de, 60), nome = BRUTO.medicos[D.medicos.indexOf(st.medico)].nome;
      const r = await fetch(`api/agenda/ocupados?medico=${encodeURIComponent(nome)}&de=${de}&ate=${ate}`).catch(() => null);
      ocupados = r?.ok ? await r.json() : []; desenhaAg();
    };
    carregaOcupados();
  }

  /* Confirmação do pedido pelo link (confirmar.html?t=...) */
  const cf2 = $('#confirmar');
  if (cf2) {
    const t = new URLSearchParams(location.search).get('t') || '';
    const nomeSt = { pendente: L('Aguardando a recepção confirmar'), confirmado: L('Confirmado pela clínica'), presenca: L('Presença confirmada'), cancelado: L('Cancelado') };
    const quando = i => new Date(i).toLocaleString(EN ? 'en-US' : 'pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'long', day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' });
    const mostra = async () => {
      const r = await fetch('api/agenda/ver?t=' + encodeURIComponent(t)).catch(() => null), a = r?.ok ? await r.json() : null;
      if (!a) { cf2.innerHTML = `<h1>${serifUltima(L('Pedido não encontrado'))}</h1><p>${L('Confira o link ou fale com a recepção.')}</p><div class="acoes"><a class="btn btn-escuro" href="${esc(zap)}" target="_blank" rel="noopener">WhatsApp</a></div>`; return; }
      const futuro = Date.parse(a.inicio) > Date.now();
      cf2.innerHTML = `<span class="rotulo">${L('Seu pedido')}</span><h1>${serifUltima((EN ? 'Hello, ' : 'Olá, ') + a.nome)}</h1>
        <div class="conf-card st-${esc(a.status)}"><b class="conf-st">${nomeSt[a.status] || esc(a.status)}</b><p class="conf-quando">${esc(quando(a.inicio))}</p><p>${esc(L(a.medico))}${a.servico ? ` · ${esc(L(a.servico))}` : ''}</p><p>${esc(C.endereco)} · ${esc(C.bairroCidade)}</p></div>
        <p class="aviso-claro">${a.status === 'pendente' ? L('Assim que a recepção confirmar, você recebe a mensagem e pode confirmar sua presença aqui.') : a.status === 'confirmado' ? L('Toque em confirmar presença para avisar que você vem.') : ''}</p>
        <div class="acoes">${a.status === 'confirmado' && futuro ? `<button class="btn btn-escuro" data-acao="presenca">${L('Confirmo minha presença')}</button>` : ''}
        ${a.status !== 'cancelado' && futuro ? `<button class="btn btn-linha" data-acao="cancelar">${L('Cancelar horário')}</button>` : ''}<a class="btn btn-linha" href="${esc(C.linkMapa)}" target="_blank" rel="noopener">${L('Como chegar')}</a></div>`;
      $$('[data-acao]', cf2).forEach(b => b.onclick = async () => {
        if (b.dataset.acao === 'cancelar' && b.dataset.certeza !== '1') { b.dataset.certeza = '1'; b.textContent = L('Toque de novo para cancelar'); return; }
        b.disabled = true;
        const r2 = await fetch('api/agenda/acao', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ t, acao: b.dataset.acao }) }).catch(() => null);
        if (!r2?.ok) b.textContent = L('Não foi possível. Fale com a recepção.'); else mostra();
      });
    };
    mostra();
  }

  /* Assistente de dúvidas (respostas prontas, sem inteligência artificial e sem guardar conversa) */
  if (!previa) {
    const chat = document.createElement('div'); chat.className = 'chat';
    const lk = (h, t) => `<a href="${h}">${L(t)}</a>`;
    const respostas = [
      [/cancel|remarc|desmarc|mudar.*hor|reschedul/i, () => `${L('Use o link que você recebeu ao pedir o horário, ou fale com a recepção.')} <a href="${esc(zap)}" target="_blank" rel="noopener">WhatsApp</a>`],
      [/telefone|ligar|contato|whats|e-?mail|phone|contact|call/i, () => `${L('Telefone')}: ${esc(C.telefone)} · WhatsApp: <a href="${esc(zap)}" target="_blank" rel="noopener">${esc(zapLegivel(C.whatsapp))}</a> · ${esc(C.email)}`],
      [/m[eé]dic|doutor|dra?\b|equipe|quem atende|doctor|team/i, () => `${D.medicos.filter(m => m.nome).map(m => `<a href="${linkMedico(m)}">${esc(m.nome)}</a>`).join(', ')}. ${lk('equipe.html', 'Ver a equipe')}`],
      [/cirurgi|operar|opera[cç][aã]o|surgery/i, () => `${lk('guia-cirurgia.html', 'Guia da cirurgia')} · ${lk('area.html?a=' + (AREAS[0]?.id || ''), 'Cirurgia cardiovascular')}`],
      [/servi[cç]o|especialidade|tratamento|[aá]rea|est[eé]tic|pele|cardiolog|integrativ|service|aesthetic/i, () => AREAS.map(a => `<a href="${linkArea(a)}">${esc(a.nome)}</a>`).join(' · ')],
      [/levar|document|carteirinha|bring/i, () => L('Leve documento com foto, carteirinha do convênio (se tiver), pedido médico e exames anteriores, além da lista dos remédios que você toma.')],
      [/primeira|como funciona|first visit|how does/i, () => `${L('Você escolhe a área, o médico e o horário. A recepção confirma pelo WhatsApp antes da consulta.')} ${lk('agendar.html', 'Pedir horário online')}`],
      [/tour|foto|conhecer|estrutura|photos/i, () => `${lk('tour.html', 'Tour pela clínica')} · ${lk('clinica.html', 'A clínica')}`],
      [/privacidade|lgpd|meus dados|privacy/i, () => lk('privacidade.html', 'Política de privacidade')],
      [/direito|reclama|rights/i, () => lk('direitos.html', 'Direitos do paciente')],
      [/hor[aá]rio|abre|fecha|funciona|open|hours/i, () => `${status().txt}. ${D.horarios.map(h => `${h.dias}: ${h.abre}–${h.fecha}`).join(' · ')}.`],
      [/endere|onde fica|chegar|local|address|where/i, () => `${C.endereco}, ${C.bairroCidade}. <a href="${esc(C.linkMapa)}" target="_blank" rel="noopener">${L('Como chegar')}</a>`],
      [/conv[eê]nio|plano|insurance/i, () => `${D.convenios.filter(Boolean).join(', ')}. <a href="duvidas.html">${L('Convênios e dúvidas')}</a>`],
      [/agend|marcar|consulta|hor[aá]rio livre|book|appointment/i, () => `<a href="agendar.html">${L('Pedir horário online')}</a> · <a href="${esc(zap)}" target="_blank" rel="noopener">WhatsApp</a>`],
      [/preparo|jejum|exame|fasting|test|prep|exam/i, () => `<a href="preparo.html">${L('Preparo para exames')}</a>`],
      [/urg[eê]ncia|emerg|dor no peito|chest/i, () => L('Não somos pronto-socorro. Em dor no peito, falta de ar ou outra emergência, ligue 192 (SAMU) ou procure o pronto atendimento mais próximo.')],
      [/pre[cç]o|valor|quanto custa|price|cost/i, () => `${L('Os valores são informados pela recepção.')} <a href="${esc(zap)}" target="_blank" rel="noopener">WhatsApp</a>`]
    ];
    const acha = txt => { for (const [r, f] of respostas) if (r.test(txt)) return f(); const p = D.perguntas.find(x => slug(x.pergunta).split('-').filter(w => w.length > 4).some(w => slug(txt).includes(w))); return p ? esc(p.resposta) : `${L('Não encontrei essa resposta. Fale com a recepção:')} <a href="${esc(zap)}" target="_blank" rel="noopener">WhatsApp</a>`; };
    const sugestoes = [L('Horário de atendimento'), L('Endereço'), L('Convênios'), L('Agendar'), L('Remarcar ou cancelar'), L('Médicos'), L('Serviços'), L('Cirurgia do coração'), L('O que levar'), L('Preparo para exames'), L('Telefone e WhatsApp'), L('Emergência')];
    chat.innerHTML = `<button type="button" class="chat-abre" aria-expanded="false" aria-controls="chat-caixa">${svg('<path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.5L3 21l2-5.4A8.5 8.5 0 1 1 21 11.5z"/>')}<span>${L('Dúvidas?')}</span></button>
      <div class="chat-caixa" id="chat-caixa" role="dialog" aria-label="${L('Dúvidas rápidas')}" hidden><div class="chat-topo"><b>${L('Dúvidas rápidas')}</b><button type="button" class="chat-fecha" aria-label="${L('Fechar')}">×</button></div>
      <div class="chat-msgs" aria-live="polite"><p class="chat-b">${L('Olá! Toque numa pergunta abaixo ou escreva a sua. Não escreva dados de saúde aqui.')}</p></div>
      <div class="chat-sug">${sugestoes.map(t => `<button type="button">${esc(t)}</button>`).join('')}</div>
      <form class="chat-form"><input aria-label="${L('Sua pergunta')}" placeholder="${L('Escreva sua dúvida')}" maxlength="140"><button class="btn btn-escuro" type="submit">${L('Enviar')}</button></form></div>`;
    document.body.appendChild(chat);
    const cx = $('.chat-caixa', chat), ab = $('.chat-abre', chat), msgs = $('.chat-msgs', chat);
    const pergunta = t => { if (!t.trim()) return; msgs.insertAdjacentHTML('beforeend', `<p class="chat-u">${esc(t)}</p><p class="chat-b">${acha(t)}</p>`); msgs.scrollTop = msgs.scrollHeight; };
    const abre = v => { cx.hidden = !v; ab.setAttribute('aria-expanded', v); chat.classList.toggle('aberto', v); if (v) $('input', cx).focus(); };
    ab.onclick = () => abre(cx.hidden); $('.chat-fecha', chat).onclick = () => { abre(false); ab.focus(); };
    $$('.chat-sug button', chat).forEach(b => b.onclick = () => pergunta(b.textContent));
    $('.chat-form', chat).onsubmit = e => { e.preventDefault(); const i = $('input', cx); pergunta(i.value); i.value = ''; };
    addEventListener('keydown', e => { if (e.key === 'Escape' && !cx.hidden) { abre(false); ab.focus(); } });
  }

  /* App no celular (PWA): pode instalar na tela inicial */
  if (!previa && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

  /* Linha de batimento no começo de cada seção: se desenha quando aparece */
  $$('main .secao > .envolve').forEach(env => env.insertAdjacentHTML('afterbegin', '<div class="ecg-sep" aria-hidden="true"><svg viewBox="0 0 220 40"><path d="M0 24h70l8-12 9 22 10-30 10 34 8-14h105"/></svg><i></i></div>'));
  const desenha = $$('.ecg-sep, .cartao-est .ilustra');
  if (calmo || !('IntersectionObserver' in window)) desenha.forEach(el => el.classList.add('visto'));
  else { const od = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); od.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' }); desenha.forEach(el => od.observe(el)); }

  /* Cursor da clínica no computador: ponto escuro com borda branca (aparece em fundo claro e escuro)
     e um anel caramelo que segue com leve atraso e cresce sobre o que é clicável */
  if (!previa && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const cur = document.createElement('div'); cur.className = 'cursor'; cur.setAttribute('aria-hidden', 'true');
    const anel = document.createElement('div'); anel.className = 'cursor-anel'; anel.setAttribute('aria-hidden', 'true');
    document.body.append(anel, cur);
    document.documentElement.classList.add('com-cursor');
    let x = -100, y = -100, ax = -100, ay = -100, rodando = false;
    const segue = () => { ax += (x - ax) * (calmo ? 1 : .22); ay += (y - ay) * (calmo ? 1 : .22); anel.style.transform = `translate3d(${ax}px, ${ay}px, 0)`; rodando = Math.abs(x - ax) + Math.abs(y - ay) > .3; if (rodando) requestAnimationFrame(segue); };
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY;
      cur.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (!rodando) { rodando = true; requestAnimationFrame(segue); }
      const t = e.target.closest?.('input, textarea, select, iframe, video');
      const clica = !t && !!e.target.closest?.('a, button, summary, label, [role=tab], .trilho');
      [cur, anel].forEach(el => { el.classList.toggle('esconde', !!t); el.classList.toggle('grande', clica); el.classList.add('ativo'); });
    }, { passive: true });
    document.addEventListener('pointerleave', () => [cur, anel].forEach(el => el.classList.remove('ativo')));
    addEventListener('pointerdown', () => anel.classList.add('aperta')); addEventListener('pointerup', () => anel.classList.remove('aperta'));
  }

  /* Barra de progresso e voltar ao topo */
  const barra = $('#progresso'), topoBt = $('#ao-topo');
  const aoRolar = () => { const max = document.documentElement.scrollHeight - innerHeight; barra?.style.setProperty('--p', max > 0 ? scrollY / max : 0); topoBt?.classList.toggle('mostra', scrollY > innerHeight * 1.2); };
  addEventListener('scroll', aoRolar, { passive: true }); aoRolar();
  topoBt?.addEventListener('click', () => { scrollTo({ top: 0, behavior: calmo ? 'auto' : 'smooth' }); $('.marca')?.focus({ preventScroll: true }); });

  /* Animações (desligam se a pessoa pediu menos movimento no sistema) */
  /* Idioma: traduz o que é fixo no HTML e nos modelos acima; troca de idioma pelo botão */
  $$('[data-idioma]').forEach(el => { el.hidden = el.dataset.idioma !== idioma; });
  if (EN) {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('script, style, [data-idioma="en"]') ? 2 : 1 });
    for (let n; (n = w.nextNode());) { const t = L(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; }
    $$('[aria-label], [placeholder], [alt], meta[name=description]').forEach(el => ['aria-label', 'placeholder', 'alt', 'content'].forEach(a => { const v = el.getAttribute(a); if (v) el.setAttribute(a, L(v)); }));
  }
  $$('.idioma').forEach(b => b.addEventListener('click', () => { try { localStorage.setItem('idioma', EN ? 'pt' : 'en'); } catch {} const u = new URL(location.href); u.searchParams.delete('lang'); if (!EN) u.searchParams.set('lang', 'en'); location.href = u; }));

  if (!('IntersectionObserver' in window) || calmo) return;
  document.documentElement.classList.add('com-js');
  ['.cab-secao', '.guia', '.area-cartao', '.grade-proc > *', '.jornada li', '.depo', '.linha-tempo li', '.mvv-item', '.pessoa', '.estrutura-grade figure', '.outras-areas a', '.carrossel', '.filtros', '.duas-col > div', '.tiles .tile', '.contato-baixo > *'].forEach(sel => $$(sel).forEach((el, i) => { el.classList.add('surge'); el.style.setProperty('--atraso', `${Math.min(i % 6, 5) * 0.07}s`); }));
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
