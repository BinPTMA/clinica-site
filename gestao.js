/* Gestão da Clínica Vital: início, agenda, pacientes e mensagens.
   Usa a mesma senha do painel do site e os mesmos dados (médicos, horários e serviços vêm do dados.js / Supabase). */
(() => {
  const D = window.DADOS, $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fone = t => String(t ?? '').replace(/\D/g, '');
  const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const TZ = 'America/Sao_Paulo';
  // ponytail: São Paulo sem horário de verão (fuso fixo -03:00); revisar se o horário de verão voltar
  const iso = (dia, hm) => `${dia}T${hm}:00-03:00`;
  const diaDe = i => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(i));
  const horaDe = i => new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(new Date(i));
  const minDe = i => { const [h, m] = horaDe(i).split(':').map(Number); return h * 60 + m; };
  const hoje = () => diaDe(Date.now());
  const diaMais = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
  const semana = d => new Date(d + 'T12:00:00Z').getUTCDay();
  const dataLonga = d => (t => t[0].toUpperCase() + t.slice(1))(new Date(d + 'T12:00:00Z').toLocaleDateString('pt-BR', { timeZone: 'UTC', weekday: 'long', day: '2-digit', month: 'long' }));
  const dataCurta = d => new Date(d + 'T12:00:00Z').toLocaleDateString('pt-BR', { timeZone: 'UTC', weekday: 'short', day: '2-digit', month: '2-digit' });
  const zapDe = c => { const n = fone(c); return n.length >= 10 && !String(c).includes('@') ? `https://wa.me/${n.length <= 11 ? '55' + n : n}` : ''; };
  const ST = { pendente: 'Pendente', confirmado: 'Confirmado', presenca: 'Presença confirmada', atendido: 'Atendido', faltou: 'Faltou', cancelado: 'Cancelado' };
  const CORES = ['#5c4033', '#2f6a8a', '#a67c52', '#5e7a5c', '#8a3a40', '#6a5a8a', '#b07a2a'];
  const MED = D.medicos.filter(m => m.nome), corDe = nome => CORES[Math.max(0, MED.findIndex(m => m.nome === nome)) % CORES.length];
  const SERVICOS = [...new Set((D.procedimentos || []).map(p => p.titulo).filter(Boolean))];
  const stTag = s => `<span class="st st-${esc(s)}">${esc(ST[s] || s)}</span>`;
  const IC = {
    inicio: svg('<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>'),
    agenda: svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    pacientes: svg('<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M16 5.5a3 3 0 0 1 0 5.6M18 14.5a5 5 0 0 1 2.5 4.5"/>'),
    mensagens: svg('<path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.5L3 21l2-5.4A8.5 8.5 0 1 1 21 11.5z"/>')
  };
  $('#nome-clinica').textContent = D.clinica.nome;

  /* Servidor (mesma senha do editar.html) */
  let senha = sessionStorage.getItem('senha-ed') || '';
  const api = async (u, o = {}) => { const r = await fetch(u, { ...o, headers: { 'Content-Type': 'application/json', 'x-senha': senha, ...(o.headers || {}) } }).catch(() => null); if (r?.status === 401) { sessionStorage.removeItem('senha-ed'); location.reload(); } return r; };
  const toast = (t, erro) => { const el = $('#toast'); el.textContent = t; el.classList.toggle('erro', !!erro); el.classList.add('mostra'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('mostra'), 2800); };

  let agenda = [], pacientes = [], mensagens = [];
  const carrega = async () => {
    const [a, p, m] = await Promise.all([api('api/g/agenda?de=' + encodeURIComponent(diaMais(hoje(), -120) + 'T00:00:00-03:00')), api('api/g/pacientes'), api('api/mensagens')]);
    agenda = a?.ok ? await a.json() : []; pacientes = p?.ok ? await p.json() : []; mensagens = m?.ok ? await m.json() : [];
    if (!a?.ok) toast('Não consegui carregar a agenda. O SQL da gestão já foi rodado no Supabase?', true);
    desenha();
  };
  const salvaConsulta = async (id, dados) => {
    const r = await api(id ? 'api/g/agenda/' + id : 'api/g/agenda', { method: id ? 'PATCH' : 'POST', body: JSON.stringify(dados) });
    if (r?.status === 409) { toast('Esse médico já tem consulta nesse horário.', true); return false; }
    if (!r?.ok) { toast('Não foi possível salvar.', true); return false; }
    const n = await r.json(); agenda = id ? agenda.map(x => x.id === id ? { ...x, ...n } : x) : [...agenda, n];
    toast('Agenda atualizada.'); desenha(); return true;
  };

  /* Navegação */
  const MODS = [['inicio', 'Início'], ['agenda', 'Agenda'], ['pacientes', 'Pacientes'], ['mensagens', 'Mensagens']];
  let mod = 'inicio', dia = hoje(), modo = 'dia', filtroMed = '';
  const rota = () => { const h = location.hash.slice(1); mod = MODS.some(([m]) => m === h) ? h : 'inicio'; desenha(); };
  addEventListener('hashchange', rota);
  $('#abre-lado').onclick = () => $('#app').classList.toggle('lado-aberto');
  $('#menu-g').addEventListener('click', () => $('#app').classList.remove('lado-aberto'));
  $('#nova-consulta').onclick = () => abreConsulta(null, { dia: mod === 'agenda' ? dia : hoje() });
  $('#sair').onclick = () => { sessionStorage.removeItem('senha-ed'); location.reload(); };

  const ativos = a => a.status !== 'cancelado';
  const ordena = l => [...l].sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio));
  function desenha() {
    const pend = agenda.filter(a => a.status === 'pendente' && Date.parse(a.inicio) > Date.now()).length;
    $('#menu-g').innerHTML = MODS.map(([m, t]) => `<a href="#${m}"${m === mod ? ' aria-current="page"' : ''}>${IC[m]}${t}${m === 'inicio' && pend ? `<span class="qtd">${pend}</span>` : ''}${m === 'mensagens' && mensagens.length ? `<span class="qtd" style="background:var(--destaque)">${mensagens.length}</span>` : ''}</a>`).join('');
    $('#titulo-g').textContent = MODS.find(([m]) => m === mod)[1];
    $('#sub-g').textContent = mod === 'agenda' ? '' : dataLonga(hoje());
    $('#tela').innerHTML = ({ inicio: telaInicio, agenda: telaAgenda, pacientes: telaPacientes, mensagens: telaMensagens })[mod]();
    liga();
  }

  /* Início */
  const linhaConsulta = a => `<div class="linha-c" data-abre="${esc(a.id)}"><span class="hora">${horaDe(a.inicio)}<small>${a.duracao || 30} min</small></span><span><b>${esc(a.nome)}</b><span class="sub">${esc(a.medico)}${a.servico ? ' · ' + esc(a.servico) : ''}</span></span>${stTag(a.status)}</div>`;
  function telaInicio() {
    const h = hoje(), doDia = ordena(agenda.filter(a => diaDe(a.inicio) === h && ativos(a)));
    const pend = ordena(agenda.filter(a => a.status === 'pendente' && Date.parse(a.inicio) > Date.now()));
    const prox = ordena(agenda.filter(a => ativos(a) && Date.parse(a.inicio) > Date.now() && diaDe(a.inicio) !== h)).slice(0, 6);
    const semanaN = agenda.filter(a => ativos(a) && diaDe(a.inicio) >= h && diaDe(a.inicio) <= diaMais(h, 6)).length;
    return `<div class="kpis">
      <a class="kpi" href="#agenda"><b>${doDia.length}</b><span>consultas hoje</span></a>
      <a class="kpi${pend.length ? ' alerta' : ''}" href="#inicio" data-rola="pedidos"><b>${pend.length}</b><span>pedidos do site para confirmar</span></a>
      <a class="kpi" href="#agenda"><b>${semanaN}</b><span>consultas nos próximos 7 dias</span></a>
      <a class="kpi" href="#pacientes"><b>${pacientes.length}</b><span>pacientes cadastrados</span></a></div>
      <div class="grade-2"><section class="cartao"><h2>Hoje <a href="#agenda">Abrir agenda</a></h2>${doDia.length ? doDia.map(linhaConsulta).join('') : '<p class="vazio">Nenhuma consulta hoje.</p>'}
        ${prox.length ? `<h2 style="margin-top:18px">Próximos dias</h2>${prox.map(a => linhaConsulta(a).replace(`<span class="hora">${horaDe(a.inicio)}`, `<span class="hora">${horaDe(a.inicio)}<small>${dataCurta(diaDe(a.inicio))}</small>`)).join('')}` : ''}</section>
      <section class="cartao" id="pedidos"><h2>Pedidos do site</h2>${pend.length ? pend.map(a => `<div class="pedido"><span class="origem">Pedido pelo site</span><b>${esc(a.nome)} · ${esc(a.contato)}</b><span>${dataCurta(diaDe(a.inicio))} às ${horaDe(a.inicio)} · ${esc(a.medico)}${a.servico ? ' · ' + esc(a.servico) : ''}</span>
        <div class="acoes"><button type="button" class="bt bt-pri bt-mini" data-conf="${esc(a.id)}">Confirmar e avisar no WhatsApp</button><button type="button" class="bt bt-mini" data-abre="${esc(a.id)}">Detalhes</button><button type="button" class="bt bt-mini bt-perigo" data-st="cancelado" data-id="${esc(a.id)}">Recusar</button></div></div>`).join('') : '<p class="vazio">Nenhum pedido esperando confirmação.</p>'}</section></div>`;
  }

  /* Agenda */
  const H_INI = 7, H_FIM = 20, PX = 1.3; // pixels por minuto
  const atendeNoDia = (m, d) => String(m.agendaDias || '').split(',').map(Number).includes(semana(d));
  const faixa = m => { const [a, b] = [m.agendaInicio, m.agendaFim].map(t => { const [h, mi] = String(t || '0:0').split(':').map(Number); return h * 60 + mi; }); return [a, b]; };
  function coluna({ titulo, sub, dia: d, med, hojeCol }) {
    const doDia = agenda.filter(a => diaDe(a.inicio) === d && (!med || a.medico === med.nome) && (!filtroMed || a.medico === filtroMed));
    let livre = '';
    if (med && atendeNoDia(med, d)) { const [a, b] = faixa(med); livre = `<div class="cal-livre" style="top:${(a - H_INI * 60) * PX}px;height:${(b - a) * PX}px"></div>`; }
    const ag = Date.now(), agoraMin = minDe(ag);
    return { cab: `<div class="cal-cab${hojeCol ? ' hoje' : ''}">${esc(titulo)}<small>${esc(sub || '')}</small></div>`,
      col: `<div class="cal-col${med && !atendeNoDia(med, d) ? ' fora' : ''}" data-dia="${d}" data-med="${esc(med?.nome || '')}">${livre}
        ${d === hoje() && agoraMin >= H_INI * 60 && agoraMin <= H_FIM * 60 ? `<div class="agora" style="top:${(agoraMin - H_INI * 60) * PX}px"></div>` : ''}
        ${doDia.map(a => { const t = (minDe(a.inicio) - H_INI * 60) * PX, h = Math.max(22, (a.duracao || 30) * PX - 2); return `<button type="button" class="ev st-${esc(a.status)}" data-abre="${esc(a.id)}" style="top:${t}px;height:${h}px;--cor:${corDe(a.medico)}"><b>${horaDe(a.inicio)} ${esc(a.nome)}</b><small>${med ? esc(a.servico || ST[a.status]) : esc(a.medico)}</small></button>`; }).join('')}</div>` };
  }
  function telaAgenda() {
    let cols;
    if (modo === 'dia') cols = MED.filter(m => !filtroMed || m.nome === filtroMed).map(m => coluna({ titulo: m.nome, sub: atendeNoDia(m, dia) ? `${m.agendaInicio}–${m.agendaFim}` : 'não atende', dia, med: m }));
    else { const ini = diaMais(dia, -semana(dia)); cols = [...Array(7)].map((_, i) => { const d = diaMais(ini, i); return coluna({ titulo: dataCurta(d), dia: d, med: filtroMed ? MED.find(m => m.nome === filtroMed) : null, hojeCol: d === hoje() }); }); }
    const horas = [...Array(H_FIM - H_INI + 1)].map((_, i) => `<span style="top:${i * 60 * PX}px">${String(H_INI + i).padStart(2, '0')}:00</span>`).join('');
    return `<div class="ag-barra"><button type="button" class="bt" data-nav="-1" aria-label="Anterior">‹</button><button type="button" class="bt" data-nav="0">Hoje</button><button type="button" class="bt" data-nav="1" aria-label="Próximo">›</button>
      <span class="data">${modo === 'dia' ? dataLonga(dia) : 'Semana de ' + dataCurta(diaMais(dia, -semana(dia)))}</span>
      <input type="date" id="ir-dia" value="${dia}" aria-label="Ir para o dia">
      <div class="seg"><button type="button" data-modo="dia" aria-pressed="${modo === 'dia'}">Dia</button><button type="button" data-modo="semana" aria-pressed="${modo === 'semana'}">Semana</button></div>
      <select id="filtro-med" aria-label="Médico"><option value="">Todos os médicos</option>${MED.map(m => `<option${m.nome === filtroMed ? ' selected' : ''}>${esc(m.nome)}</option>`).join('')}</select></div>
      <p class="legenda">${MED.map(m => `<span><i style="background:${corDe(m.nome)}"></i>${esc(m.nome)}</span>`).join('')}<span>Clique num horário vago para marcar. Listrado = pedido do site esperando confirmação.</span></p>
      <div class="cal"><div class="cal-grade" style="--cols:${cols.length};--hora:${60 * PX}px"><div class="cal-cab"></div>${cols.map(c => c.cab).join('')}
        <div class="cal-horas" style="height:${(H_FIM - H_INI) * 60 * PX}px">${horas}</div>${cols.map(c => c.col.replace('class="cal-col', `style="height:${(H_FIM - H_INI) * 60 * PX}px" class="cal-col`)).join('')}</div></div>`;
  }

  /* Pacientes */
  let buscaP = '';
  const historicoDe = p => ordena(agenda.filter(a => a.paciente_id === p.id || (fone(p.telefone).length >= 10 && fone(a.contato).endsWith(fone(p.telefone).slice(-9)))));
  function telaPacientes() {
    const b = buscaP.toLowerCase(), lista = pacientes.filter(p => !b || p.nome.toLowerCase().includes(b) || fone(p.telefone).includes(fone(b) || '§'));
    return `<div class="busca"><input id="busca-p" placeholder="Buscar por nome ou telefone" value="${esc(buscaP)}" aria-label="Buscar paciente"><button type="button" class="bt bt-pri" data-novo-p>+ Novo paciente</button></div>
      ${lista.length ? `<div class="tabela-env"><table class="tabela"><thead><tr><th>Nome</th><th>Telefone</th><th>Convênio</th><th>Última consulta</th></tr></thead><tbody>${lista.map(p => { const u = historicoDe(p).filter(a => Date.parse(a.inicio) < Date.now()).pop(); return `<tr data-pac="${esc(p.id)}"><td><b>${esc(p.nome)}</b></td><td>${esc(p.telefone)}</td><td>${esc(p.convenio)}</td><td>${u ? dataCurta(diaDe(u.inicio)) : '—'}</td></tr>`; }).join('')}</tbody></table></div>`
        : `<div class="cartao"><p class="vazio">${pacientes.length ? 'Nenhum paciente encontrado.' : 'Nenhum paciente cadastrado ainda. Eles também podem ser criados ao marcar uma consulta.'}</p></div>`}`;
  }

  /* Mensagens do formulário do site */
  function telaMensagens() {
    return `<section class="cartao">${mensagens.length ? mensagens.map(m => `<div class="msg"><div class="topo-m"><b>${esc(m.nome)} · ${esc(m.contato)}</b><span class="sub" style="color:var(--suave);font-size:13px">${new Date(m.quando).toLocaleString('pt-BR', { timeZone: TZ, dateStyle: 'short', timeStyle: 'short' })}</span></div><p>${esc(m.mensagem)}</p>
      <div>${zapDe(m.contato) ? `<a class="bt bt-mini" href="${zapDe(m.contato)}" target="_blank" rel="noopener">Responder no WhatsApp</a>` : String(m.contato).includes('@') ? `<a class="bt bt-mini" href="mailto:${esc(m.contato)}">Responder por e-mail</a>` : ''}</div></div>`).join('') : '<p class="vazio">Nenhuma mensagem pelo formulário do site.</p>'}</section>`;
  }

  /* Modais */
  const modal = $('#modal'), mf = $('#modal-form');
  const abreModal = html => { mf.innerHTML = `<button type="button" class="fecha" aria-label="Fechar" data-fecha>×</button>${html}`; modal.showModal(); };
  modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('[data-fecha]')) modal.close(); });
  const linkConf = a => new URL('confirmar.html?t=' + a.token, location.href).href;
  const msgConf = a => `Olá, ${String(a.nome).split(' ')[0]}! Seu horário na ${D.clinica.nome} está confirmado: ${dataCurta(diaDe(a.inicio))} às ${horaDe(a.inicio)}, com ${a.medico}. ${a.token ? `Confirme sua presença por este link: ${linkConf(a)}` : ''}`;

  function abreConsulta(id, pre = {}) {
    const a = agenda.find(x => x.id === id);
    if (a && !pre.editar) {
      const z = zapDe(a.contato), pac = pacientes.find(p => p.id === a.paciente_id);
      abreModal(`<h2>${esc(a.nome)}</h2><div class="detalhe"><p><b>${dataLonga(diaDe(a.inicio))}, ${horaDe(a.inicio)}</b> · ${a.duracao || 30} min</p><p>${esc(a.medico)}${a.servico ? ' · ' + esc(a.servico) : ''}</p><p>${esc(a.contato || 'sem contato')}</p>
          <p>${stTag(a.status)} <span class="origem" style="margin-left:6px">${a.origem === 'recepcao' ? 'Marcado pela recepção' : 'Pedido pelo site'}</span></p>${a.observacao ? `<p>${esc(a.observacao)}</p>` : ''}</div>
        <div class="modal-acoes">${a.status === 'pendente' ? `<button type="button" class="bt bt-pri" data-conf="${esc(a.id)}">Confirmar e avisar no WhatsApp</button>` : ''}
          ${['confirmado', 'presenca'].includes(a.status) ? `<button type="button" class="bt bt-pri" data-st="atendido" data-id="${esc(a.id)}">Atendido</button><button type="button" class="bt" data-st="faltou" data-id="${esc(a.id)}">Faltou</button>` : ''}
          ${z && a.status !== 'cancelado' ? `<a class="bt" href="${z}?text=${encodeURIComponent(msgConf(a))}" target="_blank" rel="noopener">WhatsApp</a>` : ''}
          ${!pac && a.status !== 'cancelado' ? `<button type="button" class="bt" data-vira-p="${esc(a.id)}">Cadastrar paciente</button>` : ''}
          <button type="button" class="bt" data-editar="${esc(a.id)}">Editar</button>
          ${a.status !== 'cancelado' ? `<button type="button" class="bt bt-perigo" data-st="cancelado" data-id="${esc(a.id)}">Cancelar</button>` : `<button type="button" class="bt" data-st="confirmado" data-id="${esc(a.id)}">Reabrir</button>`}</div>`);
      return;
    }
    const v = a || { dia: pre.dia || hoje(), hora: pre.hora || '09:00', medico: pre.medico || filtroMed || MED[0]?.nome, duracao: 30, status: 'confirmado' };
    const d0 = a ? diaDe(a.inicio) : v.dia, h0 = a ? horaDe(a.inicio) : v.hora;
    abreModal(`<h2>${a ? 'Editar consulta' : 'Nova consulta'}</h2><div class="campos">
      <div class="campo largo"><label for="c-pac">Paciente</label><input id="c-pac" list="lista-pac" value="${esc(a?.nome || '')}" autocomplete="off" required placeholder="Comece a digitar o nome"><datalist id="lista-pac">${pacientes.map(p => `<option value="${esc(p.nome)}">${esc(p.telefone)}</option>`).join('')}</datalist><span class="dica">Escolha da lista ou digite um nome novo.</span></div>
      <div class="campo"><label for="c-tel">Telefone</label><input id="c-tel" inputmode="tel" value="${esc(a?.contato || '')}"></div>
      <div class="campo"><label for="c-med">Médico</label><select id="c-med">${MED.map(m => `<option${m.nome === (a?.medico || v.medico) ? ' selected' : ''}>${esc(m.nome)}</option>`).join('')}</select></div>
      <div class="campo"><label for="c-dia">Dia</label><input id="c-dia" type="date" value="${d0}" required></div>
      <div class="campo"><label for="c-hora">Horário</label><input id="c-hora" type="time" step="300" value="${h0}" required></div>
      <div class="campo"><label for="c-dur">Duração (min)</label><input id="c-dur" type="number" min="5" max="480" step="5" value="${a?.duracao || v.duracao}"></div>
      <div class="campo"><label for="c-st">Status</label><select id="c-st">${Object.entries(ST).map(([k, t]) => `<option value="${k}"${k === (a?.status || v.status) ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="campo largo"><label for="c-serv">Serviço</label><input id="c-serv" list="lista-serv" value="${esc(a?.servico || '')}"><datalist id="lista-serv">${SERVICOS.map(s => `<option value="${esc(s)}">`).join('')}</datalist></div>
      <div class="campo largo"><label for="c-obs">Observação (sem dados de saúde)</label><textarea id="c-obs" maxlength="500">${esc(a?.observacao || '')}</textarea></div>
      ${a ? '' : '<label class="campo largo" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="c-novo" checked style="width:auto;min-height:0"> Cadastrar como paciente se ainda não existir</label>'}</div>
      <p class="erro" id="c-erro"></p><div class="modal-acoes"><button type="button" class="bt" data-fecha>Voltar</button><button type="button" class="bt bt-pri" id="c-salva">Salvar</button></div>`);
    $('#c-pac').addEventListener('change', e => { const p = pacientes.find(x => x.nome === e.target.value); if (p && !$('#c-tel').value) $('#c-tel').value = p.telefone; });
    $('#c-salva').onclick = async () => {
      const nome = $('#c-pac').value.trim(), dia = $('#c-dia').value, hora = $('#c-hora').value;
      if (nome.length < 2 || !dia || !hora) return $('#c-erro').textContent = 'Preencha paciente, dia e horário.';
      let p = pacientes.find(x => x.nome.toLowerCase() === nome.toLowerCase());
      if (!p && $('#c-novo')?.checked) { const r = await api('api/g/pacientes', { method: 'POST', body: JSON.stringify({ nome, telefone: $('#c-tel').value.trim() }) }); if (r?.ok) { p = await r.json(); pacientes.push(p); } }
      const ok = await salvaConsulta(a?.id, { nome, contato: $('#c-tel').value.trim(), medico: $('#c-med').value, inicio: iso(dia, hora), duracao: Number($('#c-dur').value) || 30, status: $('#c-st').value, servico: $('#c-serv').value.trim(), observacao: $('#c-obs').value.trim(), paciente_id: p?.id || a?.paciente_id || null });
      if (ok) modal.close();
    };
  }
  function abrePaciente(id) {
    const p = pacientes.find(x => x.id === id) || { nome: '', telefone: '', email: '', nascimento: '', convenio: '', observacao: '' }, h = id ? historicoDe(p) : [];
    abreModal(`<h2>${id ? esc(p.nome) : 'Novo paciente'}</h2><div class="campos">
      <div class="campo largo"><label for="p-nome">Nome completo</label><input id="p-nome" value="${esc(p.nome)}" required maxlength="120"></div>
      <div class="campo"><label for="p-tel">Telefone</label><input id="p-tel" inputmode="tel" value="${esc(p.telefone)}"></div>
      <div class="campo"><label for="p-email">E-mail</label><input id="p-email" type="email" value="${esc(p.email)}"></div>
      <div class="campo"><label for="p-nasc">Nascimento</label><input id="p-nasc" type="date" value="${esc(p.nascimento || '')}"></div>
      <div class="campo"><label for="p-conv">Convênio</label><input id="p-conv" list="lista-conv" value="${esc(p.convenio)}"><datalist id="lista-conv">${(D.convenios || []).map(c => `<option value="${esc(c)}">`).join('')}</datalist></div>
      <div class="campo largo"><label for="p-obs">Observação (sem dados de saúde)</label><textarea id="p-obs" maxlength="500">${esc(p.observacao)}</textarea></div></div>
      ${id ? `<div><b style="font-size:14px">Consultas (${h.length})</b><div class="historico" style="margin-top:8px">${h.length ? h.reverse().map(a => `<div><span>${dataCurta(diaDe(a.inicio))} ${horaDe(a.inicio)} · ${esc(a.medico)}</span>${stTag(a.status)}</div>`).join('') : '<span class="vazio">Nenhuma consulta ainda.</span>'}</div></div>` : ''}
      <p class="erro" id="p-erro"></p><div class="modal-acoes">${id ? `<button type="button" class="bt bt-perigo esq" id="p-apaga">Excluir cadastro</button><button type="button" class="bt" id="p-marca">Marcar consulta</button>` : ''}<button type="button" class="bt" data-fecha>Voltar</button><button type="button" class="bt bt-pri" id="p-salva">Salvar</button></div>`);
    $('#p-salva').onclick = async () => {
      const d = { nome: $('#p-nome').value.trim(), telefone: $('#p-tel').value.trim(), email: $('#p-email').value.trim(), nascimento: $('#p-nasc').value || null, convenio: $('#p-conv').value.trim(), observacao: $('#p-obs').value.trim() };
      if (d.nome.length < 2) return $('#p-erro').textContent = 'Escreva o nome.';
      const r = await api(id ? 'api/g/pacientes/' + id : 'api/g/pacientes', { method: id ? 'PATCH' : 'POST', body: JSON.stringify(d) });
      if (!r?.ok) return $('#p-erro').textContent = 'Não foi possível salvar.';
      const n = await r.json(); pacientes = id ? pacientes.map(x => x.id === id ? { ...x, ...n } : x) : [...pacientes, n].sort((a, b) => a.nome.localeCompare(b.nome));
      modal.close(); toast('Paciente salvo.'); desenha();
    };
    $('#p-marca')?.addEventListener('click', () => { modal.close(); abreConsulta(null, {}); setTimeout(() => { $('#c-pac').value = p.nome; $('#c-tel').value = p.telefone; }, 0); });
    $('#p-apaga')?.addEventListener('click', async e => {
      if (e.target.dataset.certeza !== '1') { e.target.dataset.certeza = '1'; e.target.textContent = 'Clique de novo para excluir'; return; }
      const r = await api('api/g/pacientes/' + id, { method: 'DELETE' }); if (!r?.ok) return toast('Não foi possível excluir.', true);
      pacientes = pacientes.filter(x => x.id !== id); modal.close(); toast('Cadastro excluído.'); desenha();
    });
  }

  /* Cliques */
  function liga() {
    $('#busca-p')?.addEventListener('input', e => { buscaP = e.target.value; const pos = e.target.selectionStart; desenha(); const i = $('#busca-p'); i.focus(); i.setSelectionRange(pos, pos); });
    $('#ir-dia')?.addEventListener('change', e => { if (e.target.value) { dia = e.target.value; desenha(); } });
    $('#filtro-med')?.addEventListener('change', e => { filtroMed = e.target.value; desenha(); });
    $$('.cal-col').forEach(c => c.addEventListener('click', e => {
      if (e.target.closest('.ev')) return;
      const y = e.clientY - c.getBoundingClientRect().top, min = Math.floor((H_INI * 60 + y / PX) / 15) * 15;
      abreConsulta(null, { dia: c.dataset.dia, hora: `${String(min / 60 | 0).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`, medico: c.dataset.med || filtroMed || MED[0]?.nome });
    }));
    const agora = $('.agora'); if (agora && mod === 'agenda') $('.cal').scrollTop = Math.max(0, parseFloat(agora.style.top) - 120);
    else if (mod === 'agenda') $('.cal') && ($('.cal').scrollTop = 60 * PX);
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-abre],[data-conf],[data-st],[data-nav],[data-modo],[data-pac],[data-novo-p],[data-editar],[data-vira-p],[data-rola]'); if (!b) return;
    const d = b.dataset;
    if (d.rola) { e.preventDefault(); $('#' + d.rola)?.scrollIntoView({ behavior: 'smooth' }); return; }
    if (d.abre) return abreConsulta(d.abre);
    if (d.editar) return abreConsulta(d.editar, { editar: true });
    if (d.pac) return abrePaciente(d.pac);
    if (d.novoP !== undefined) return abrePaciente(null);
    if (d.nav) { const n = Number(d.nav); dia = n ? diaMais(dia, n * (modo === 'dia' ? 1 : 7)) : hoje(); return desenha(); }
    if (d.modo) { modo = d.modo; return desenha(); }
    if (d.conf) { const a = agenda.find(x => x.id === d.conf), z = zapDe(a.contato); const w = z ? window.open('about:blank', '_blank') : null; if (await salvaConsulta(a.id, { status: 'confirmado' })) { if (w) w.location = `${z}?text=${encodeURIComponent(msgConf(a))}`; if (modal.open) modal.close(); } else w?.close(); return; }
    if (d.st) { if (d.st === 'cancelado' && d.certeza !== '1') { b.dataset.certeza = '1'; b.textContent = 'Clique de novo para confirmar'; return; } if (await salvaConsulta(d.id, { status: d.st }) && modal.open) modal.close(); return; }
    if (d.viraP) { const a = agenda.find(x => x.id === d.viraP); const r = await api('api/g/pacientes', { method: 'POST', body: JSON.stringify({ nome: a.nome, telefone: a.contato }) }); if (!r?.ok) return toast('Não foi possível cadastrar.', true); const p = await r.json(); pacientes.push(p); await salvaConsulta(a.id, { paciente_id: p.id }); modal.close(); toast('Paciente cadastrado.'); }
  });

  /* Entrar */
  async function entra() {
    const r = senha ? await fetch('api/entrar', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-senha': senha } }).catch(() => null) : null;
    if (r?.ok) { sessionStorage.setItem('senha-ed', senha); $('#entrar-tela').hidden = true; $('#app').hidden = false; rota(); carrega(); setInterval(() => { if (!document.hidden && !modal.open) carrega(); }, 60000); return; }
    $('#entrar-tela').hidden = false; $('#app').hidden = true; $('#erro-entrar').textContent = senha ? 'Senha incorreta.' : ''; $('#senha').focus();
  }
  $('#entrar').onsubmit = e => { e.preventDefault(); senha = $('#senha').value.trim(); entra(); };
  entra();
})();
