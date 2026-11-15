// Servidor local do site (só Node, sem instalar nada): node server.js  →  http://localhost:8080
// - serve as páginas
// - /editar.html grava dados.js (precisa da senha mostrada no terminal na primeira vez)
// - recebe o formulário de contato e guarda em mensagens.json (vê e apaga no editar.html)
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const RAIZ = __dirname, PORTA = Number(process.env.PORT) || 8080, HOST = process.env.HOST || '127.0.0.1';
const ARQ_SENHA = path.join(RAIZ, '.senha'), ARQ_MSG = path.join(RAIZ, 'mensagens.json'), ARQ_AGENDA = path.join(RAIZ, 'agenda.json'), ARQ_PAC = path.join(RAIZ, 'pacientes.json'), ARQ_DADOS = path.join(RAIZ, 'dados.js');
// A senha é criada no primeiro acesso ao editar.html (fica no arquivo .senha; apague o arquivo para criar outra).
let SENHA = fs.existsSync(ARQ_SENHA) ? fs.readFileSync(ARQ_SENHA, 'utf8').trim() : '';
const BLOQUEADOS = new Set(['.senha', 'mensagens.json', 'agenda.json', 'pacientes.json', 'server.js', 'LEIA-ME.txt', 'CONFORMIDADE.md']);
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json' };
const SEG = {
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' https:; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self' https:; frame-ancestors 'self'; form-action 'self'; base-uri 'self'"
};
const lerAgenda = () => { try { return JSON.parse(fs.readFileSync(ARQ_AGENDA, 'utf8')); } catch { return []; } };
const lerPac = () => { try { return JSON.parse(fs.readFileSync(ARQ_PAC, 'utf8')); } catch { return []; } };
const gravaPac = l => fs.writeFileSync(ARQ_PAC, JSON.stringify(l, null, 1));
const gravaAgenda = l => fs.writeFileSync(ARQ_AGENDA, JSON.stringify(l, null, 1));
const lerMsgs = () => { try { return JSON.parse(fs.readFileSync(ARQ_MSG, 'utf8')); } catch { return []; } };
const json = (res, cod, obj) => { res.writeHead(cod, { ...SEG, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
const corpo = (req, max) => new Promise((ok, falha) => { let t = ''; req.on('data', c => { t += c; if (t.length > max) { falha(new Error('grande')); req.destroy(); } }); req.on('end', () => { try { ok(JSON.parse(t || '{}')); } catch { falha(new Error('json')); } }); });
const autorizado = req => { const s = Buffer.from(String(req.headers['x-senha'] || '')), k = Buffer.from(SENHA); return SENHA !== '' && s.length === k.length && crypto.timingSafeEqual(s, k); };
const local = ip => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip);
const TIPO_FOTO = b => b[0] === 0xff && b[1] === 0xd8 ? 'jpg' : b.slice(0, 4).toString('hex') === '89504e47' ? 'png' : b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP' ? 'webp' : null;
const tentativas = new Map(); // ponytail: limite em memória por IP; some ao reiniciar, basta para um site pequeno
const limite = (ip, max) => { const ag = Date.now(), l = (tentativas.get(ip) || []).filter(t => ag - t < 3600e3); l.push(ag); tentativas.set(ip, l); return l.length > max; };
const limpa = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, n);

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  // Pelo link do Cloudflare a conexão chega como "local"; o IP real vem no cabeçalho.
  const deFora = !!(req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for']);
  const ip = String(req.headers['cf-connecting-ip'] || req.socket.remoteAddress);
  try {
    if (url.pathname === '/api/contato' && req.method === 'POST') {
      if (limite(ip, 10)) return json(res, 429, { erro: 'Muitas mensagens. Tente mais tarde.' });
      const d = await corpo(req, 4000);
      if (d.site || Number(d.ms) < 2500) return json(res, 200, { ok: true }); // robô: finge que deu certo
      const m = { id: crypto.randomUUID(), quando: new Date().toISOString(), nome: limpa(d.nome, 80), contato: limpa(d.contato, 120), mensagem: limpa(d.mensagem, 1000), consentimento: d.consentimento === 'sim' };
      if (m.nome.length < 2 || m.contato.length < 6 || m.mensagem.length < 5 || !m.consentimento) return json(res, 400, { erro: 'Preencha os campos.' });
      const prazo = Date.now() - 365 * 864e5; // LGPD: mensagens com mais de 12 meses são apagadas
      fs.writeFileSync(ARQ_MSG, JSON.stringify([m, ...lerMsgs().filter(x => Date.parse(x.quando) > prazo)].slice(0, 2000), null, 1));
      return json(res, 200, { ok: true });
    }
    if (url.pathname === '/api/agenda/ocupados') {
      const m = url.searchParams.get('medico') || '', de = Date.parse(url.searchParams.get('de') + 'T00:00:00-03:00'), ate = Date.parse(url.searchParams.get('ate') + 'T23:59:59-03:00');
      return json(res, 200, lerAgenda().filter(a => a.medico === m && a.status !== 'cancelado' && Date.parse(a.inicio) >= de && Date.parse(a.inicio) <= ate).map(a => a.inicio));
    }
    if (url.pathname === '/api/agenda' && req.method === 'POST') {
      if (limite('ag' + ip, 10)) return json(res, 429, { erro: 'Muitos pedidos agora. Tente mais tarde.' });
      const d = await corpo(req, 4000);
      if (d.site || Number(d.ms) < 2500) return json(res, 200, { token: 'robo' });
      const ini = Date.parse(d.inicio), a = { id: crypto.randomUUID(), criado: new Date().toISOString(), inicio: new Date(ini).toISOString(), medico: limpa(d.medico, 80), servico: limpa(d.servico, 120), nome: limpa(d.nome, 80), contato: limpa(d.contato, 120), status: 'pendente', token: crypto.randomUUID() };
      if (!(ini > Date.now() + 3600e3 && ini < Date.now() + 90 * 864e5)) return json(res, 400, { erro: 'Horário inválido.' });
      if (a.nome.length < 2 || a.contato.length < 6 || a.medico.length < 2 || d.consentimento !== 'sim') return json(res, 400, { erro: 'Preencha os campos.' });
      const l = lerAgenda().filter(x => Date.parse(x.inicio) > Date.now() - 365 * 864e5);
      if (l.some(x => x.medico === a.medico && x.inicio === a.inicio && x.status !== 'cancelado')) return json(res, 409, { erro: 'ocupado' });
      gravaAgenda([...l, a]);
      return json(res, 200, { token: a.token });
    }
    if (url.pathname === '/api/agenda/ver') {
      const a = lerAgenda().find(x => x.token === url.searchParams.get('t'));
      return a ? json(res, 200, { inicio: a.inicio, medico: a.medico, servico: a.servico, status: a.status, nome: a.nome.split(' ')[0] }) : json(res, 404, { erro: 'Não encontrado.' });
    }
    if (url.pathname === '/api/agenda/acao' && req.method === 'POST') {
      const d = await corpo(req, 1000), l = lerAgenda(), a = l.find(x => x.token === d.t && Date.parse(x.inicio) > Date.now());
      const ok = a && (d.acao === 'presenca' ? a.status === 'confirmado' : d.acao === 'cancelar' && a.status !== 'cancelado');
      if (!ok) return json(res, 400, { erro: 'Não foi possível.' });
      a.status = d.acao === 'presenca' ? 'presenca' : 'cancelado'; gravaAgenda(l);
      return json(res, 200, { status: a.status });
    }
    if (url.pathname === '/api/estado') return json(res, 200, { temSenha: SENHA !== '' });
    if (url.pathname === '/api/criar-senha' && req.method === 'POST') {
      if (SENHA) return json(res, 403, { erro: 'A senha já existe. Para trocar, apague o arquivo .senha e reinicie.' });
      if (deFora || !local(ip)) return json(res, 403, { erro: 'Crie a senha no computador onde o site está rodando (http://localhost:8080/editar.html).' });
      const d = await corpo(req, 1000), nova = String(d.senha || '').trim();
      if (nova.length < 6) return json(res, 400, { erro: 'Use pelo menos 6 caracteres.' });
      fs.writeFileSync(ARQ_SENHA, nova); SENHA = nova;
      return json(res, 200, { ok: true });
    }
    if (url.pathname.startsWith('/api/')) {
      if (limite('adm' + ip, 300) || !autorizado(req)) return json(res, 401, { erro: 'Senha incorreta.' });
      if (url.pathname === '/api/foto' && req.method === 'POST') {
        const d = await corpo(req, 9e6), b = Buffer.from(String(d.dados || '').replace(/^data:[^,]*,/, ''), 'base64'), tipo = TIPO_FOTO(b);
        if (!tipo) return json(res, 400, { erro: 'Envie uma foto JPG, PNG ou WEBP.' });
        if (b.length > 6e6) return json(res, 400, { erro: 'Foto muito grande (máximo 6 MB).' });
        const nome = String(d.nome || 'foto').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0, 40) || 'foto';
        fs.mkdirSync(path.join(RAIZ, 'img'), { recursive: true });
        const arq = `img/${nome}-${Date.now().toString(36)}.${tipo}`;
        fs.writeFileSync(path.join(RAIZ, arq), b);
        return json(res, 200, { caminho: arq });
      }
      if (url.pathname === '/api/entrar') return json(res, 200, { ok: true });
      // Gestão (gestao.html): agenda e pacientes. Mesmas regras do CLINICA_GESTAO.sql.
      const g = /^\/api\/g\/(agenda|pacientes)(?:\/([\w-]+))?$/.exec(url.pathname);
      if (g) {
        const ag = g[1] === 'agenda', ler = ag ? lerAgenda : lerPac, grava = ag ? gravaAgenda : gravaPac, l = ler();
        const STS = ['pendente', 'confirmado', 'presenca', 'atendido', 'faltou', 'cancelado'];
        const campos = ag ? { inicio: 400, medico: 80, servico: 120, nome: 80, contato: 120, status: 20, duracao: 0, paciente_id: 60, observacao: 500 } : { nome: 120, telefone: 40, email: 160, nascimento: 10, convenio: 80, observacao: 500 };
        const limpo = d => Object.fromEntries(Object.entries(d).filter(([k]) => k in campos).map(([k, v]) => [k, k === 'duracao' ? Math.min(480, Math.max(5, Number(v) || 30)) : k === 'inicio' ? new Date(v).toISOString() : limpa(v, campos[k])]));
        const conflito = (a, sem) => ag && a.status !== 'cancelado' && l.some(x => x.id !== sem && x.medico === a.medico && x.inicio === a.inicio && x.status !== 'cancelado');
        if (req.method === 'GET') return json(res, 200, ag ? l : l.sort((a, b) => a.nome.localeCompare(b.nome)));
        if (req.method === 'POST' && !g[2]) {
          const d = limpo(await corpo(req, 4000));
          const n = ag ? { id: crypto.randomUUID(), criado: new Date().toISOString(), status: 'confirmado', duracao: 30, servico: '', contato: '', observacao: '', paciente_id: null, ...d, origem: 'recepcao', token: crypto.randomUUID() } : { id: crypto.randomUUID(), criado: new Date().toISOString(), telefone: '', email: '', nascimento: null, convenio: '', observacao: '', ...d };
          if (!n.nome || n.nome.length < 2 || (ag && (!n.medico || isNaN(Date.parse(n.inicio)) || !STS.includes(n.status)))) return json(res, 400, { erro: 'Preencha os campos.' });
          if (conflito(n)) return json(res, 409, { erro: 'ocupado' });
          grava([...l, n]); return json(res, 200, n);
        }
        const x = l.find(y => y.id === g[2]);
        if (!x) return json(res, 404, { erro: 'Não encontrado.' });
        if (req.method === 'PATCH') {
          const d = limpo(await corpo(req, 4000));
          if (d.status && !STS.includes(d.status)) return json(res, 400, { erro: 'Status inválido.' });
          const n = { ...x, ...d };
          if (conflito(n, x.id)) return json(res, 409, { erro: 'ocupado' });
          Object.assign(x, n); grava(l); return json(res, 200, x);
        }
        if (req.method === 'DELETE' && !ag) { grava(l.filter(y => y.id !== x.id)); return json(res, 200, { ok: true }); }
        return json(res, 405, { erro: 'Método não permitido.' });
      }
      if (url.pathname === '/api/agenda/lista') return json(res, 200, lerAgenda().filter(a => Date.parse(a.inicio) > Date.now() - 864e5).sort((a, b) => a.inicio.localeCompare(b.inicio)));
      if (url.pathname === '/api/agenda/status' && req.method === 'POST') {
        const d = await corpo(req, 1000), l = lerAgenda(), a = l.find(x => x.id === d.id);
        if (!a || !['pendente', 'confirmado', 'presenca', 'cancelado'].includes(d.status)) return json(res, 400, { erro: 'Pedido inválido.' });
        a.status = d.status; gravaAgenda(l); return json(res, 200, { ok: true });
      }
      if (url.pathname === '/api/mensagens' && req.method === 'GET') return json(res, 200, lerMsgs());
      if (url.pathname.startsWith('/api/mensagens/') && req.method === 'DELETE') { const id = url.pathname.split('/').pop(); fs.writeFileSync(ARQ_MSG, JSON.stringify(lerMsgs().filter(x => x.id !== id), null, 1)); return json(res, 200, { ok: true }); }
      if (url.pathname === '/api/dados' && req.method === 'PUT') {
        const d = await corpo(req, 500000);
        if (!d || typeof d !== 'object' || !d.clinica || !Array.isArray(d.medicos)) return json(res, 400, { erro: 'Dados inválidos.' });
        if (fs.existsSync(ARQ_DADOS)) fs.copyFileSync(ARQ_DADOS, ARQ_DADOS.replace(/\.js$/, '.anterior.js'));
        fs.writeFileSync(ARQ_DADOS, 'window.DADOS = ' + JSON.stringify(d, null, 2) + ';\n');
        return json(res, 200, { ok: true });
      }
      return json(res, 404, { erro: 'Não encontrado.' });
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { erro: 'Método não permitido.' });
    let rel = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
    const arq = path.resolve(RAIZ, rel);
    if (!arq.startsWith(RAIZ + path.sep) || BLOQUEADOS.has(path.basename(arq)) || path.basename(arq).startsWith('.')) return enviar404(res);
    fs.stat(arq, (e, st) => {
      if (e || !st.isFile()) return enviar404(res);
      res.writeHead(200, { ...SEG, 'Content-Type': TIPOS[path.extname(arq).toLowerCase()] || 'application/octet-stream', 'Cache-Control': /dados|editar/.test(arq) ? 'no-store' : 'no-cache' });
      fs.createReadStream(arq).pipe(res);
    });
  } catch (e) { json(res, 400, { erro: 'Pedido inválido.' }); }
}).listen(PORTA, HOST, () => {
  console.log(`Site:   http://localhost:${PORTA}`);
  console.log(`Editar: http://localhost:${PORTA}/editar.html   ${SENHA ? '(use a senha que você criou; esqueceu? apague o arquivo .senha e reinicie)' : '(no primeiro acesso você cria a senha)'}`);
});
function enviar404(res) { res.writeHead(404, { ...SEG, 'Content-Type': 'text/html; charset=utf-8' }); fs.createReadStream(path.join(RAIZ, '404.html')).pipe(res); }
