  // ================= Eficiência dos saques =================
  // Relatório aberto pelo jogador: lê-se a própria página. "Ler todos os relatórios": um toque lê a lista e cada relatório de
  // saque ainda não lido, um pedido por segundo, cada relatório uma só vez. Nunca corre sozinho.
  Object.assign(EN, {
    'Eficiência dos saques': 'Loot efficiency', 'Este saque': 'This attack', 'Eficiência': 'Efficiency', 'Por leve e hora': 'Per light cavalry and hour', 'Voltaram cheios': 'Came back full',
    'Custo das baixas': 'Cost of losses', 'Saldo': 'Balance', '{0} de {1} ({2}%)': '{0} of {1} ({2}%)',
    'O jogo só guarda o último relatório de cada aldeia: faltam os saques anteriores, por isso não dá para calcular o total por dia. Lê os novos depois de cada ronda para juntar histórico.': 'The game keeps only the latest report of each village: earlier hauls are missing, so the daily total cannot be worked out. Read the new ones after each round to build up history.',
    'Ainda sem dados neste período.': 'No data for this period yet.', 'Saques lidos': 'Reports read', 'Período': 'Period', 'tudo': 'all', '24 horas': '24 hours', '{0} dias': '{0} days',
    'Ler todos os relatórios': 'Read all reports', 'Ler os relatórios novos': 'Read the new reports', 'Parar': 'Stop',
    'Um pedido por segundo; cada relatório só se lê uma vez e fica marcado como lido no jogo.': 'One request per second; each report is read only once and is marked as read in the game.',
    'A procurar relatórios: página {0}, {1} por ler': 'Looking for reports: page {0}, {1} to read', 'A ler {0} de {1}, faltam {2}': 'Reading {0} of {1}, {2} left',
    'Já está a ler noutro separador.': 'Already reading in another tab.', 'O jogo pediu uma verificação. Parei: resolve-a no jogo e volta a tentar.': 'The game asked for a verification. Stopped: solve it in the game and try again.',
    'Não encontrei a lista de relatórios. Copia essa página para diagnóstico.': 'Could not find the report list. Copy that page for diagnostics.', 'A sessão do jogo terminou: volta a entrar e toca outra vez.': 'Your game session has ended: log in again and tap once more.', 'O servidor respondeu com o erro {0}.': 'The server answered with error {0}.', 'Sem resposta do servidor.': 'No answer from the server.', 'Erro do Atalaia: {0}.': 'Atalaia error: {0}.',
    'Faltam {0}: toca outra vez para continuar.': '{0} left: tap again to continue.', 'Páginas que não abriram: {0}. Toca outra vez para as ler.': 'Pages that did not open: {0}. Tap again to read them.', 'O servidor não respondeu bem: espero um pouco e tento outra vez.': 'The server did not answer properly: waiting a little before trying again.',
    'Parado. O que já foi lido fica guardado.': 'Stopped. What was already read is saved.', 'Não há relatórios de saque novos.': 'No new loot reports.', '{0} saques lidos.': '{0} loot reports read.',
    'Total saqueado': 'Total looted', 'Por dia': 'Per day', '{0} ({1}% das minas)': '{0} ({1}% of the mines)', 'Leves em viagem': 'Light cavalry travelling', '{0}% do tempo': '{0}% of the time',
    'Onde melhorar': 'Where to improve', 'Campos': 'Fields', 'Leves': 'LC', 'Cheios': 'Full', 'mais de {0}': 'over {0}',
    'Poucos relatórios para tirar conclusões: lê todos.': 'Too few reports to draw conclusions: read them all.',
    '{0} aldeias dão prejuízo (baixas de {1}): tira-as da lista ou limpa-as primeiro.': '{0} villages lose resources (losses of {1}): take them off the list or clear them first.', '1 aldeia dá prejuízo (baixas de {0}): tira-a da lista ou limpa-a primeiro.': '1 village loses resources (losses of {0}): take it off the list or clear it first.',
    '{0}% voltaram cheios: as bárbaras têm mais do que levas. Manda mais 1 leve por ataque.': '{0}% came back full: the villages have more than you carry. Send 1 more light cavalry per attack.',
    'Só {0}% voltaram cheios: manda menos leves por ataque ou ataca mais aldeias.': 'Only {0}% came back full: send fewer light cavalry per attack or attack more villages.',
    'A mais de {0} campos cada leve rende {1} por hora, contra {2} até {0}: ataca primeiro as próximas.': 'Beyond {0} fields each light cavalry yields {1} per hour, against {2} up to {0}: attack the nearby ones first.',
    'As leves só andam em viagem {0}% do tempo: envia mais vezes por dia.': 'Your light cavalry only travel {0}% of the time: send more often per day.', 'Nada de grave: o farm está equilibrado.': 'Nothing serious: your farming is balanced.',
    'No assistente, {0}% das últimas {1} cargas voltaram cheias.': 'In the assistant, {0}% of the last {1} hauls came back full.',
    'perde mais do que traz: para de atacar ou limpa-a primeiro': 'loses more than it brings: stop attacking or clear it first', 'perde tropas: explora antes de atacar': 'losing troops: scout before attacking',
    'sempre cheia: manda mais leves': 'always full: send more light cavalry', 'quase vazia: ataca menos vezes': 'nearly empty: attack less often',
    'Aldeia': 'Village', 'Saques': 'Attacks', 'Leve/h': 'LC/h', 'Mais {0} aldeias': '{0} more villages'
  });
  const LOOT_MAX = 4000, lootMon = s => ['jan', 'f', 'mar', 'a[bp]r', 'ma[iy]', 'jun', 'jul', 'a[gu][og]?', 's', 'o', 'n', 'd'].findIndex(m => new RegExp('^' + m, 'i').test(s));
  const isMine = c => !!c && ((c[0] === own[0] && c[1] === own[1]) || Object.values(myVillages()).some(v => v.x === c[0] && v.y === c[1]));
  // "27/dez./2026 (19:15:24)" ou "Dec 27, 2026 19:15:24"
  function lootWhen(t) {
    const h = t.match(/(\d{1,2}):(\d{2}):(\d{2})/), a = t.match(/(\d{1,2})[\/. ]+([a-zç]{3,})[\/., ]+(\d{4})/i), b = t.match(/([a-z]{3,})\.? (\d{1,2}), ?(\d{4})/i);
    const d = a ? [+a[3], lootMon(a[2]), +a[1]] : b ? [+b[3], lootMon(b[1]), +b[2]] : null;
    return h && d && d[1] >= 0 ? new Date(d[0], d[1], d[2], +h[1], +h[2], +h[3]).getTime() : null;
  }
  // Relatório de um ataque meu a uma bárbara. Lê-se pelos rótulos das linhas (Origem, Quantidade, Baixas, Destino, Saque)
  function parseReport(doc, view) {
    const R = GT.report, o = { u: {}, l: {} }, us = allU(), dg = s => +String(s).replace(/\D/g, '') || 0;
    let side = '', barb = false, sent = false, haul = null;
    [...doc.querySelectorAll('tr')].filter(r => !r.querySelector('tr') && r.cells.length > 1).forEach(r => {
      const lb = r.cells[0].textContent.trim(), rest = [...r.cells].slice(1), txt = rest.map(c => c.textContent).join(' ').replace(/\s+/g, ' ').trim();
      if (R.time.test(lb)) o.t = lootWhen(txt);
      else if (R.from.test(lb)) { side = 'a'; o.o = coordsIn(txt)[0]; }
      else if (R.def.test(lb)) barb = /^-+$/.test(txt);
      else if (R.to.test(lb)) { side = 'd'; o.x = coordsIn(txt)[0]; const a = r.querySelector('a[href*="info_village"]'); o.v = a ? +((a.getAttribute('href').match(/[?&]id=(\d+)/) || [])[1] || 0) : 0; }
      else if (side === 'a' && (R.qty.test(lb) || R.loss.test(lb))) {
        const to = R.qty.test(lb) ? o.u : o.l, byC = c => (c.className.match(/unit-item-(\w+)/) || [])[1];
        if (rest.length !== us.length && !rest.some(byC)) return;
        if (to === o.u) sent = true;
        rest.forEach((c, i) => { const u = byC(c) || us[i], n = dg(c.textContent); if (U[u] && n) to[u] = n; });
      } else if (R.haul.test(lb)) { const m = txt.match(/(\d[\d.]*)\s*\/\s*(\d[\d.]*)\s*$/); if (m) haul = [dg(m[1]), dg(m[2])];
        const c = r.cells[1].cloneNode(true); c.querySelectorAll('span, img').forEach(e => { const k = RC.findIndex(x => new RegExp('\\b' + x + '\\b').test((e.className || '') + ' ' + (e.getAttribute('src') || ''))); if (k >= 0) e.replaceWith('#' + k + ':'); });
        o.r = [0, 0, 0]; [...c.textContent.replace(/\s+/g, '').matchAll(/#(\d):([\d.]+)/g)].forEach(x => { o.r[+x[1]] += dg(x[2]); }); }
    });
    if (!o.o || !o.x || !barb || !isMine(o.o) || (!sent && !haul)) return null;
    const cap = q => Object.entries(q).reduce((a, [u, n]) => a + n * U[u][3], 0), left = {}; Object.entries(o.u).forEach(([u, n]) => { left[u] = n - (o.l[u] || 0); });
    o.n = haul ? haul[0] : 0; o.c = haul ? haul[1] : Math.max(0, cap(left)); o.s = Math.max(o.c, cap(o.u));
    if (!o.s) return null; // só batedores: não é um saque
    o.t = o.t || Date.now(); o.i = view || o.t + ':' + o.x.join('|');
    return o;
  }
  const loots = () => getG('tbp_loots', []);
  function lootAdd(list) { const l = new Map(loots().map(x => [x.i, x])); list.filter(Boolean).forEach(o => l.set(o.i, o)); setG('tbp_loots', [...l.values()].sort((a, b) => a.t - b.t).slice(-LOOT_MAX)); }
  // Minutos por campo da unidade mais lenta enviada
  const lootSpd = u => (SPD[u] || SPD[{ spear: 'axe', archer: 'axe', marcher: 'light', knight: 'light', catapult: 'ram' }[u]] || SPD.light)[1];
  // Soma de vários saques. h: horas de viagem (ida e volta) de cada 80 de carga enviada, ou seja, de cada leve
  function lootSum(list) {
    const s = { k: list.length, n: 0, s: 0, full: 0, h: 0, lh: 0, cost: 0, r: [0, 0, 0] };
    list.forEach(x => { const us = Object.keys(x.u), sp = us.length ? Math.max(...us.map(lootSpd)) : lootSpd('light');
      s.n += x.n; s.s += x.s; if (x.c > 0 && x.n >= x.c) s.full++; const hh = 2 * dist(x.o, x.x) * sp / 60; s.h += x.s / (U.light[3] || 80) * hh; s.lh += (x.u.light || 0) * hh; if (x.r) x.r.forEach((v, k) => { s.r[k] += v; });
      Object.entries(x.l).forEach(([u, n]) => { s.cost += n * U[u][1].reduce((a, b) => a + b, 0); }); });
    s.eff = s.s ? Math.round(s.n / s.s * 100) : 0; s.rate = s.h ? s.n / s.h : 0; s.net = s.n - s.cost;
    s.tip = s.cost && s.net < 0 ? ['r', T('perde mais do que traz: para de atacar ou limpa-a primeiro')] : s.cost ? ['y', T('perde tropas: explora antes de atacar')] : s.k >= 2 && s.full === s.k ? ['g', T('sempre cheia: manda mais leves')] : s.k >= 2 && s.eff < 50 ? ['y', T('quase vazia: ataca menos vezes')] : null;
    return s;
  }
  function lootVillages(list) {
    const g = {}; (list || loots()).forEach(x => { const k = x.x.join('|'); (g[k] = g[k] || []).push(x); });
    // o conselho vem dos últimos 10 saques a cada aldeia; as contas, do período todo
    return Object.entries(g).map(([k, l]) => Object.assign(lootSum(l), { at: k, v: (l.find(x => x.v) || {}).v || 0, tip: lootSum(l.slice(-10)).tip })).sort((a, b) => (b.net < 0) - (a.net < 0) || b.rate - a.rate);
  }

  // ---------- Ler todos os relatórios ----------
  const lootRun = { on: false, stop: false, msg: '', wait: 1000 };
  // Lista de relatórios: os meus ataques a bárbaras (pelo título) e as outras páginas e pastas. Os endereços fazem-se só com
  // pasta e página, nunca com a ligação do jogo (podia ser a de apagar)
  function lootFind(doc, group) {
    const ids = new Map(), at = new Map(), odd = new Set(), pages = new Set(), barbs = new Set((get('barbs', null) || { list: [] }).list.map(b => b.x + '|' + b.y));
    doc.querySelectorAll('a[href*="view="]').forEach(a => { const h = a.getAttribute('href'), m = h.match(/[?&]view=(\d+)/); if (!m || !/[?&]screen=report\b/.test(h)) return;
      const t = a.textContent.replace(/\s+/g, ' '), c = coordsIn(t), 
        // título mudado ou cortado: não dá para saber pelo nome, lê-se uma vez e o próprio relatório decide
        ok = c.length >= 2 ? isMine(c[0]) && (GT.barb.test(t) || barbs.has(c[1].join('|'))) : false;
      if (c.length < 2 && t.trim() && a.closest('#report_list')) odd.add(m[1]); if (ok) at.set(m[1], c[1].join('|')); ids.set(m[1], ids.get(m[1]) || ok); });
    [...[...doc.querySelectorAll('a[href*="screen=report"]')].map(a => a.getAttribute('href')), ...[...doc.querySelectorAll('option')].map(o => o.value)].forEach(h => {
      if (/[?&](view|action)=/.test(h) || !/screen=report\b/.test(h)) return; const f = h.match(/[?&]from=(\d+)/), g = h.match(/[?&]group_id=(-?\d+)/); if (f || g) pages.add((g ? g[1] : group) + ':' + (f ? f[1] : 0)); });
    // numa pasta há relatórios de tudo: os de título desconhecido só contam se a pasta for mesmo a dos saques
    const hits = [...ids.values()].filter(Boolean).length, farm = hits > 0 && hits * 2 >= ids.size; if (!+group || farm) odd.forEach(i => ids.set(i, true));
    return { ids, at, pages: [...pages], farm };
  }
  // O jogo pode guardar só o último relatório de cada aldeia: muitas aldeias e nenhuma repetida. Nesse caso faltam saques e as
  // contas por dia dariam muito abaixo do real. Vale o que se viu na lista do jogo; sem isso, os relatórios guardados
  const lootOnce = a => a.length >= 30 && new Set(a).size === a.length;
  const lootLast = () => { const f = getG('tbp_lootlast', null); if (f !== null) return f; if (!lootOnce(loots().map(x => x.x.join('|')))) return false; setG('tbp_lootlast', true); return true; };
  const lootHost = () => box.querySelectorAll('.tbp-loot').forEach(e => { e.outerHTML = renderLoot(); restoreDet(); });
  const lootMsg = m => { lootRun.msg = m; box.querySelectorAll('.tbp-lootp').forEach(e => { e.textContent = m; }); };
  async function lootReadAll() {
    if (lootRun.on) { lootRun.stop = true; return; }
    if (Date.now() - (getG('tbp_lootlock', 0) || 0) < 15000) { toast(T('Já está a ler noutro separador.'), false); return; }
    Object.assign(lootRun, { on: true, stop: false, msg: '' }); lootHost();
    lootLast(); const seenAt = new Map(), skip = getG('tbp_lootskip', []), done = new Set([...loots().filter(x => x.r || !x.n).map(x => x.i), ...skip]), all = !!getG('tbp_lootall', false); let buf = [], end = '', good = false, n = 0, first = true;
    const flush = () => { if (buf.length) lootAdd(buf); buf = []; setG('tbp_lootskip', skip.slice(-LOOT_MAX)); };
    // um pedido de cada vez; para se o jogo pedir uma verificação
    const ask = async (q, wait) => { if (!first) await new Promise(r => setTimeout(r, wait)); first = false; if (lootRun.stop) throw 'stop'; setG('tbp_lootlock', Date.now());
      let r, html; try { r = await pfetch(link('report') + q); html = await r.text(); } catch (e) { throw T('Sem resposta do servidor.'); }
      if (r.ok === false) throw T('O servidor respondeu com o erro {0}.', r.status); const doc = new DOMParser().parseFromString(html, 'text/html');
      if (doc.querySelector('#botprotection_quest, #bot_check, .bot-protection-row, .h-captcha, .g-recaptcha, iframe[src*="captcha"]')) throw 'bot';
      if (!doc.querySelector('#content_value, #report_list, #attack_info_att')) throw T('A sessão do jogo terminou: volta a entrar e toca outra vez.'); return doc; };
    // uma falha isolada não para a leitura: espera 5 e depois 10 vezes mais e tenta outra vez; só duas páginas seguidas a falhar param
    let down = 0, lost = 0, why = '', left = 0;
    const page = async q => { for (const w of [1, 5, 10]) { try { const d = await ask(q, lootRun.wait * w); down = 0; return d; } catch (e) { if (e === 'stop' || e === 'bot') throw e; why = e; if (w < 10) lootMsg(T('O servidor não respondeu bem: espero um pouco e tento outra vez.')); } }
      lost++; if (++down >= 2) throw why; return null; };
    window.addEventListener('pagehide', flush);
    try {
      const g0 = (location.search.match(/[?&]group_id=(-?\d+)/) || [])[1], q = [...new Set([getG('tbp_lootgroup', 0), screen === 'report' && g0].filter(g => +g).map(g => g + ':0')), ':0'], seen = new Set(q), todo = new Set(), old = new Set(); let k = 0, any = false, farm = false;
      while (q.length && k < 400) {
        const [g, f] = q.shift().split(':'); if (old.has(g) && f !== '0') continue;
        const doc = await page((+g ? '&mode=all' : '&mode=attack') + (g ? '&group_id=' + g : '') + (+f ? '&from=' + f : '')); k++; if (!doc) continue;
        const L = lootFind(doc, g); if (L.farm && +g) farm = true; L.at.forEach((v, i) => seenAt.set(i, v));
        if (L.ids.size) any = true;
        const fresh = [...L.ids].filter(([i]) => !done.has(i)); fresh.forEach(([i, ok]) => { if (ok) todo.add(i); });
        // já se leu tudo uma vez: quando uma página não traz saques novos, as seguintes dessa pasta são mais antigas
        if (all && L.ids.size && !fresh.some(x => x[1])) old.add(g);
        // com a pasta dos saques encontrada, chegam ela e a lista de ataques: as outras pastas não se abrem
        L.pages.forEach(p => { if (!seen.has(p) && (!farm || !/:0$/.test(p))) { seen.add(p); q.push(p); } });
        lootMsg(T('A procurar relatórios: página {0}, {1} por ler', k, todo.size));
      }
      { const a = [...seenAt.values()]; if (lootOnce(a)) setG('tbp_lootlast', true); else if (a.length - new Set(a).size >= 3) setG('tbp_lootlast', false); }
      if (!any) end = why || T('Não encontrei a lista de relatórios. Copia essa página para diagnóstico.');
      else {
        const ids = [...todo].sort((a, b) => b - a); const t0 = Date.now(); // os mais recentes primeiro
        for (let i = 0; i < ids.length; i++) {
          left = ids.length - i; const secs = left * (i > 2 ? (Date.now() - t0) / i : lootRun.wait + 400); lootMsg(T('A ler {0} de {1}, faltam {2}', i + 1, ids.length, hm(secs / 1000)));
          const doc = await page('&mode=all&view=' + ids[i]), o = doc && parseReport(doc, ids[i]);
          if (o) { buf.push(o); n++; } else if (doc) skip.push(ids[i]); // página do jogo que não é um saque meu: não volta a pedi-la
          if (i % 10 === 9) { flush(); lootHost(); }
        }
        left = 0; if (!lost) { good = true; setG('tbp_lootall', true); }
        end = ids.length ? T('{0} saques lidos.', n) : T('Não há relatórios de saque novos.'); if (lost) end += ' ' + T('Páginas que não abriram: {0}. Toca outra vez para as ler.', lost);
      }
    } catch (e) { end = e === 'stop' ? T('Parado. O que já foi lido fica guardado.') : e === 'bot' ? T('O jogo pediu uma verificação. Parei: resolve-a no jogo e volta a tentar.') : typeof e === 'string' ? e : T('Erro do Atalaia: {0}.', String(e && e.message || e).slice(0, 80));
      if (left && e !== 'bot') end += ' ' + T('Faltam {0}: toca outra vez para continuar.', left); if (typeof e !== 'string') console.error('[Atalaia]', e); }
    window.removeEventListener('pagehide', flush); flush(); setG('tbp_lootlock', 0);
    Object.assign(lootRun, { on: false, stop: false, msg: end }); toast(end, good); lootHost();
  }

  // ---------- Análise geral ----------
  const lootUI = { per: 0 }; // período em dias; 0 = tudo
  const lootBands = [[0, 5], [5, 10], [10, 15], [15, Infinity]];
  // Médias por dia e uso das leves: só com os saques desta aldeia, do primeiro lido no período até agora
  function lootDaily(l) {
    const m = l.filter(x => x.o[0] === own[0] && x.o[1] === own[1]); if (!m.length || !getG('tbp_lootall', false) || lootLast()) return null;
    const span = (Date.now() - Math.min(...m.map(x => x.t))) / 3600000; if (span < 6) return null;
    const s = lootSum(m), mines = prod().reduce((a, b) => a + b, 0) * 86400, day = s.n / span * 24, lc = unitTot('light');
    return { day, pct: mines > 0 ? Math.round(day / mines * 100) : null, use: lc > 0 && s.lh ? Math.min(100, Math.round(s.lh / (lc * span) * 100)) : null };
  }
  function lootTips(l) {
    const S = lootSum(l), out = [], D = lootDaily(l); if (S.k < 10) return [['b', T('Poucos relatórios para tirar conclusões: lê todos.')]];
    const bad = lootVillages(l).filter(v => v.net < 0), full = Math.round(S.full / S.k * 100);
    if (bad.length) { const c = fmt(bad.reduce((a, v) => a + v.cost, 0)); out.push(['r', bad.length > 1 ? T('{0} aldeias dão prejuízo (baixas de {1}): tira-as da lista ou limpa-as primeiro.', bad.length, c) : T('1 aldeia dá prejuízo (baixas de {0}): tira-a da lista ou limpa-a primeiro.', c)]); }
    if (full >= 80) out.push(['y', T('{0}% voltaram cheios: as bárbaras têm mais do que levas. Manda mais 1 leve por ataque.', full)]); else if (full < 40) out.push(['y', T('Só {0}% voltaram cheios: manda menos leves por ataque ou ataca mais aldeias.', full)]);
    const cut = [5, 10, 15].map(c => [c, lootSum(l.filter(x => dist(x.o, x.x) <= c)), lootSum(l.filter(x => dist(x.o, x.x) > c))]).find(([, a, b]) => a.k >= 5 && b.k >= 5 && b.rate < a.rate / 2);
    if (cut) out.push(['y', T('A mais de {0} campos cada leve rende {1} por hora, contra {2} até {0}: ataca primeiro as próximas.', cut[0], fmt(cut[2].rate), fmt(cut[1].rate))]);
    if (D && D.use != null && D.use < 50) out.push(['y', T('As leves só andam em viagem {0}% do tempo: envia mais vezes por dia.', D.use)]);
    return out.length ? out : [['g', T('Nada de grave: o farm está equilibrado.')]];
  }
  const lootOpen = () => screen === 'report' ? loots().find(x => x.i === (location.search.match(/[?&]view=(\d+)/) || [])[1]) : null;
  function renderLoot() {
    const l0 = loots(), l = lootUI.per ? l0.filter(x => Date.now() - x.t < lootUI.per * 86400000) : l0, cur = lootOpen(), S = lootSum(l), tr = (a, b) => `<tr><td>${a}</td><td style="text-align:right"><b>${b}</b></td></tr>`, money = s => tr(T('Custo das baixas'), `<span class="warn">${fmt(s.cost)}</span>`) + tr(T('Saldo'), `<span class="${s.net < 0 ? 'warn' : 'ok'}">${fmt(s.net)}</span>`);
    let h = '<div class="tbp-loot">';
    if (cur) { const c = lootSum([cur]); h += `<table class="vis"><tr><th colspan="2">${T('Este saque')}</th></tr>${tr(T('Eficiência'), T('{0} de {1} ({2}%)', fmt(c.n), fmt(c.s), c.eff))}${tr(T('Por leve e hora'), fmt(c.rate))}${c.cost ? money(c) : ''}</table>`; }
    h += `<table class="vis"><tr><th colspan="2">${T('Eficiência dos saques')}</th></tr><tr><td colspan="2"><button class="btn${lootRun.on ? '' : ' btn-confirm-yes'} tbp-lootall" type="button">${lootRun.on ? T('Parar') : getG('tbp_lootall', false) ? T('Ler os relatórios novos') : T('Ler todos os relatórios')}</button> <b class="tbp-lootp">${esc(lootRun.msg)}</b><div class="mut">${T('Um pedido por segundo; cada relatório só se lê uma vez e fica marcado como lido no jogo.')}</div></td></tr>`;
    h += `<tr><td>${T('Período')}</td><td style="text-align:right"><select class="tbp-lootper">${[[0, T('tudo')], [1, T('24 horas')], [3, T('{0} dias', 3)], [7, T('{0} dias', 7)]].map(([v, n]) => `<option value="${v}"${v === lootUI.per ? ' selected' : ''}>${n}</option>`).join('')}</select></td></tr>`;
    const bits = Object.values(get('fa_hist', {})).map(x => String(x.b || '')).join(''), as = bits.length >= 5 ? `<div class="mut">${T('No assistente, {0}% das últimas {1} cargas voltaram cheias.', Math.round((bits.split('1').length - 1) / bits.length * 100), bits.length)}</div>` : '';
    if (!l.length) return h + `<tr><td colspan="2" class="mut">${T('Ainda sem dados neste período.')}${as}</td></tr></table></div>`;
    const D = lootDaily(l), pc = s => Math.round(s.full / s.k * 100) + '%';
    h += tr(T('Saques lidos'), fmt(S.k)) + tr(T('Total saqueado'), fmt(S.n) + (S.r.some(Boolean) ? `<div style="font-weight:normal">${S.r.map((x, k) => rIco(k) + fmt(x)).join(' ')}</div>` : ''));
    if (D) h += tr(T('Por dia'), D.pct == null ? fmt(D.day) : T('{0} ({1}% das minas)', fmt(D.day), D.pct));
    h += tr(T('Eficiência'), T('{0} de {1} ({2}%)', fmt(S.n), fmt(S.s), S.eff)) + tr(T('Voltaram cheios'), T('{0} de {1} ({2}%)', fmt(S.full), fmt(S.k), Math.round(S.full / S.k * 100))) + tr(T('Por leve e hora'), fmt(S.rate));
    if (D && D.use != null) h += tr(T('Leves em viagem'), T('{0}% do tempo', D.use));
    if (S.cost) h += money(S);
    if (lootLast()) h += `<tr><td colspan="2" class="mut">${T('O jogo só guarda o último relatório de cada aldeia: faltam os saques anteriores, por isso não dá para calcular o total por dia. Lê os novos depois de cada ronda para juntar histórico.')}</td></tr>`;
    h += `</table><table class="vis"><tr><th>${T('Onde melhorar')}</th></tr>${lootTips(l).map(([c, t]) => `<tr><td>${dot(c)}${t}</td></tr>`).join('')}${as ? `<tr><td>${as}</td></tr>` : ''}</table>`;
    const tab4 = (title, rows) => rows.length ? `<table class="vis"><tr><th>${title}</th><th>${T('Saques')}</th><th>${T('Cheios')}</th><th>${T('Leve/h')}</th></tr>${rows.map(([n, s]) => `<tr><td>${n}</td><td>${fmt(s.k)}</td><td>${pc(s)}</td><td>${fmt(s.rate)}</td></tr>`).join('')}</table>` : '';
    const grp = (defs, f) => defs.map(([n, t]) => [n, lootSum(l.filter(x => t(f(x))))]).filter(x => x[1].k);
    h += tab4(T('Campos'), grp(lootBands.map(([a, b]) => [b === Infinity ? T('mais de {0}', a) : a + ' - ' + b, d => d > a && d <= b]), x => dist(x.o, x.x)));
    h += tab4(T('Leves'), grp([[1, 1], [2, 2], [3, 3], [4, 5], [6, 10], [11, Infinity]].map(([a, b]) => [b === Infinity ? T('mais de {0}', a - 1) : a === b ? a : a + ' - ' + b, n => n >= a && n <= b]), x => x.u.light || 0));
    const vs = lootVillages(l), top = Math.max(10, vs.filter(v => v.net < 0).length), row = v => `<tr><td>${v.tip ? dot(v.tip[0]) : ''}${v.v ? `<a href="${link('info_village')}&id=${v.v}">${v.at}</a>` : v.at}${v.tip ? `<div class="mut">${v.tip[1]}</div>` : ''}</td><td>${v.k}</td><td>${v.eff}%</td><td>${fmt(v.rate)}</td></tr>`;
    const hd = `<tr><th>${T('Aldeia')}</th><th>${T('Saques')}</th><th>${T('Eficiência')}</th><th>${T('Leve/h')}</th></tr>`;
    h += `<table class="vis">${hd}${vs.slice(0, top).map(row).join('')}</table>`;
    if (vs.length > top) h += `<details><summary class="mut">${T('Mais {0} aldeias', vs.length - top)}</summary><table class="vis">${hd}${vs.slice(top).map(row).join('')}</table></details>`;
    return h + '</div>';
  }
  if (screen === 'report') { try { const m = location.search.match(/[?&]view=(\d+)/); const o = m && parseReport(document, m[1]); if (o) lootAdd([o]);
    // a pasta onde o jogador guarda os saques: fica só no browser dele e é a primeira a ler
    const g = +(location.search.match(/[?&]group_id=(-?\d+)/) || [])[1]; if (g && (m ? o : lootFind(document, g).farm)) setG('tbp_lootgroup', g); } catch (e) { console.error('[Atalaia]', e); } }
