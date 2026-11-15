// Liga o site ao Supabase quando ele está publicado (Netlify ou outra hospedagem sem servidor).
// Preencha as 3 linhas abaixo. Enquanto estiverem como estão, tudo funciona como antes, pelo node server.js.
const SUPA_URL = 'https://okrhxnraqpgihfgyxucg.supabase.co';          // Supabase > Project Settings > API > Project URL
const SUPA_CHAVE = 'sb_publishable_zeUzLU40vu_f9_QA0uN8Tw_aEE3kp_L';          // a chave "publishable" (anon). Nunca a "secret".
const SUPA_EMAIL = 'fjnascimento2207@gmail.com';            // o e-mail do usuário criado em Authentication > Users

(() => {
  if (SUPA_URL.includes('SEU-PROJETO')) return;
  const rest = SUPA_URL + '/rest/v1/', base = { apikey: SUPA_CHAVE, 'Content-Type': 'application/json' };

  // 1) Conteúdo publicado: troca o dados.js pelo que foi salvo no painel (fica o dados.js se o banco não responder).
  // ponytail: leitura síncrona para o site.js e o painel continuarem iguais; custa ~0,2 s no carregamento.
  if (!location.search.includes('previa')) try {
    const x = new XMLHttpRequest();
    x.open('GET', rest + 'clinica_conteudo?id=eq.1&select=dados', false);
    x.setRequestHeader('apikey', SUPA_CHAVE); x.send();
    const d = x.status === 200 && JSON.parse(x.responseText)[0]?.dados;
    // o que ainda não foi salvo pelo painel (seções novas) vem do dados.js
    const P = window.DADOS;
    if (d && d.clinica && Array.isArray(d.medicos)) window.DADOS = { ...P, ...d, clinica: { ...P.clinica, ...d.clinica }, textos: { ...P.textos, ...d.textos } };
  } catch {}

  // 2) As chamadas api/... que o site e o painel fazem ao server.js passam a ir para o Supabase.
  const original = window.fetch.bind(window);
  const resposta = (cod, obj) => new Response(JSON.stringify(obj ?? {}), { status: cod, headers: { 'Content-Type': 'application/json' } });
  let token = '', expira = 0;
  const entra = async senha => {
    if (token && Date.now() < expira) return true;
    if (!senha) return false;
    const r = await original(SUPA_URL + '/auth/v1/token?grant_type=password', { method: 'POST', headers: base, body: JSON.stringify({ email: SUPA_EMAIL, password: senha }) });
    if (!r.ok) return false;
    const j = await r.json(); token = j.access_token; expira = Date.now() + (j.expires_in - 60) * 1000;
    return true;
  };
  const comLogin = () => ({ ...base, Authorization: 'Bearer ' + token });

  window.fetch = async (entrada, op = {}) => {
    const url = typeof entrada === 'string' ? entrada : entrada.url;
    const m = /^(?:\.\/|\/)?api\/(.+)$/.exec(url);
    if (!m) return original(entrada, op);
    const rota = m[1], metodo = (op.method || 'GET').toUpperCase(), corpo = op.body ? JSON.parse(op.body) : {};
    try {
      if (rota === 'contato') {
        if (corpo.site || Number(corpo.ms) < 2500) return resposta(200, { ok: true }); // robô: finge que deu certo
        const r = await original(rest + 'clinica_mensagens', { method: 'POST', headers: { ...base, Prefer: 'return=minimal' },
          body: JSON.stringify({ nome: corpo.nome, contato: corpo.contato, mensagem: corpo.mensagem, consentimento: corpo.consentimento === 'sim' }) });
        if (r.ok) return resposta(200, { ok: true });
        const e = await r.json().catch(() => ({}));
        return resposta(400, { erro: /muitas/i.test(e.message || '') ? 'Muitas mensagens agora. Tente mais tarde ou chame no WhatsApp.' : 'Preencha os campos.' });
      }
      const rpc = (f, args, h = base) => original(rest + 'rpc/' + f, { method: 'POST', headers: h, body: JSON.stringify(args) });
      const q = new URLSearchParams(rota.split('?')[1] || ''), r0 = rota.split('?')[0];
      if (r0 === 'agenda/ocupados') { const r = await rpc('clinica_ocupados', { p_medico: q.get('medico'), p_de: q.get('de'), p_ate: q.get('ate') }); return resposta(r.ok ? 200 : 400, r.ok ? await r.json() : []); }
      if (r0 === 'agenda' && metodo === 'POST') {
        if (corpo.site || Number(corpo.ms) < 2500) return resposta(200, { token: 'robo' });
        const r = await rpc('clinica_agendar', { p_inicio: corpo.inicio, p_medico: corpo.medico, p_servico: corpo.servico || '', p_nome: corpo.nome, p_contato: corpo.contato, p_consentimento: corpo.consentimento === 'sim' });
        if (r.ok) return resposta(200, { token: await r.json() });
        const e = await r.json().catch(() => ({})), m = e.message || '';
        return resposta(/ocupado/i.test(m) ? 409 : 400, { erro: /ocupado/i.test(m) ? 'ocupado' : /muitos/i.test(m) ? 'Muitos pedidos agora. Tente mais tarde ou chame no WhatsApp.' : 'Não foi possível enviar o pedido.' });
      }
      if (r0 === 'agenda/ver') { const r = await rpc('clinica_ver_agendamento', { p_token: q.get('t') }); const l = r.ok ? await r.json() : []; return l[0] ? resposta(200, l[0]) : resposta(404, { erro: 'Não encontrado.' }); }
      if (r0 === 'agenda/acao' && metodo === 'POST') { const r = await rpc('clinica_paciente_acao', { p_token: corpo.t, p_acao: corpo.acao }); return r.ok ? resposta(200, { status: await r.json() }) : resposta(400, { erro: 'Não foi possível.' }); }
      if (rota === 'estado') return resposta(200, { temSenha: true });
      const senha = (op.headers || {})['x-senha'];
      if (!(await entra(senha))) return resposta(401, { erro: 'Senha incorreta.' });
      if (rota === 'entrar') return resposta(200, { ok: true });
      if (rota === 'dados' && metodo === 'PUT') {
        const r = await original(rest + 'clinica_conteudo?id=eq.1', { method: 'PATCH', headers: { ...comLogin(), Prefer: 'return=representation' }, body: JSON.stringify({ dados: corpo, atualizado: new Date().toISOString() }) });
        const linhas = r.ok ? await r.json() : [];
        return linhas.length ? resposta(200, { ok: true }) : resposta(r.status === 401 ? 401 : 403, { erro: 'Sem permissão para salvar.' });
      }
      // Gestão: agenda e pacientes direto nas tabelas (o Supabase confere se é editor)
      const g = /^g\/(agenda|pacientes)(?:\/([\w-]+))?$/.exec(r0);
      if (g) {
        const tab = g[1] === 'agenda' ? 'clinica_agendamentos' : 'clinica_pacientes', h = { ...comLogin(), Prefer: 'return=representation' };
        let r;
        if (metodo === 'GET') r = await original(rest + tab + '?select=*&order=' + (g[1] === 'agenda' ? 'inicio.asc' : 'nome.asc') + (q.get('de') ? '&inicio=gte.' + encodeURIComponent(q.get('de')) : ''), { headers: comLogin() });
        else if (metodo === 'POST' && !g[2]) r = await original(rest + tab, { method: 'POST', headers: h, body: JSON.stringify(g[1] === 'agenda' ? { ...corpo, origem: 'recepcao', consentimento: true } : corpo) });
        else if (g[2] && (metodo === 'PATCH' || metodo === 'DELETE')) r = await original(rest + tab + '?id=eq.' + encodeURIComponent(g[2]), { method: metodo, headers: h, body: metodo === 'PATCH' ? JSON.stringify(corpo) : undefined });
        else return resposta(405, { erro: 'Método não permitido.' });
        const j = await r.json().catch(() => null);
        if (!r.ok) return resposta(/duplicate|unique|23505/i.test(JSON.stringify(j)) ? 409 : r.status, { erro: /duplicate|unique|23505/i.test(JSON.stringify(j)) ? 'ocupado' : 'Não foi possível salvar.' });
        return resposta(200, Array.isArray(j) && metodo !== 'GET' ? j[0] || { ok: true } : j ?? { ok: true });
      }
      if (rota === 'agenda/lista') {
        const desde = new Date(Date.now() - 864e5).toISOString();
        const r = await original(rest + 'clinica_agendamentos?select=id,criado,inicio,medico,servico,nome,contato,status,token&inicio=gte.' + encodeURIComponent(desde) + '&order=inicio.asc', { headers: comLogin() });
        return resposta(r.status, await r.json());
      }
      if (rota === 'agenda/status' && metodo === 'POST') {
        const r = await original(rest + 'clinica_agendamentos?id=eq.' + encodeURIComponent(corpo.id), { method: 'PATCH', headers: { ...comLogin(), Prefer: 'return=minimal' }, body: JSON.stringify({ status: corpo.status }) });
        return resposta(r.ok ? 200 : 400, { ok: r.ok });
      }
      if (rota === 'mensagens' && metodo === 'GET') {
        const r = await original(rest + 'clinica_mensagens?select=id,quando,nome,contato,mensagem,consentimento&order=quando.desc', { headers: comLogin() });
        return resposta(r.status, await r.json());
      }
      if (rota.startsWith('mensagens/') && metodo === 'DELETE') {
        const r = await original(rest + 'clinica_mensagens?id=eq.' + encodeURIComponent(rota.split('/')[1]), { method: 'DELETE', headers: comLogin() });
        return resposta(r.ok ? 200 : r.status, { ok: r.ok });
      }
      if (rota === 'foto' && metodo === 'POST') {
        const tipo = /^data:image\/(jpeg|png|webp);base64,/.exec(corpo.dados || '');
        if (!tipo) return resposta(400, { erro: 'Envie uma foto JPG, PNG ou WEBP.' });
        const bin = atob(corpo.dados.slice(tipo[0].length)), bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
        const blob = new Blob([bytes], { type: 'image/' + tipo[1] });
        if (blob.size > 6e6) return resposta(400, { erro: 'Foto muito grande (máximo 6 MB).' });
        const nome = String(corpo.nome || 'foto').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0, 40) || 'foto';
        const caminho = `${nome}-${Date.now().toString(36)}.${tipo[1] === 'jpeg' ? 'jpg' : tipo[1]}`;
        const r = await original(`${SUPA_URL}/storage/v1/object/clinica-fotos/${caminho}`, { method: 'POST', headers: { apikey: SUPA_CHAVE, Authorization: 'Bearer ' + token, 'Content-Type': blob.type }, body: blob });
        if (!r.ok) return resposta(400, { erro: 'Não foi possível enviar a foto.' });
        return resposta(200, { caminho: `${SUPA_URL}/storage/v1/object/public/clinica-fotos/${caminho}` });
      }
      return resposta(404, { erro: 'Não encontrado.' });
    } catch { return resposta(503, { erro: 'Sem conexão com o banco.' }); }
  };
})();
