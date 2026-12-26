  // ================= Plano =================
  Object.assign(EN, {
    '{0}: ter {1}': '{0}: have {1}',
    'Nota': 'Note',
    'Não encontrei o formulário Criar ofertas. Abre esse separador do mercado.': 'Could not find the Create offers form. Open that Market tab.',
    'Não encontrei as quantidades da oferta.': 'Could not find the offer amount fields.',
    'Oferta preenchida. Carrega em Criar.': 'Offer filled in. Press Create.',
    'Abre o ecrã Recrutar.': 'Open the Recruit screen.',
    'Nada para recrutar aqui.': 'Nothing to recruit here.',
    'Campos preenchidos, mas não encontrei o botão Recrutar do jogo.': 'Fields filled in, but I could not find the game\'s Recruit button.'
  });
  let plan = get('plan', { steps: [] }), manual = get('manual', {});
  if (!plan || !Array.isArray(plan.steps)) plan = { steps: [] };
  plan.steps = plan.steps.filter(x => x && (x.t === 'build' ? B[x.b] : x.t === 'unit' ? U[x.u] : x.t === 'note'));
  // Dia e noite = bónus noturno do mundo. Horas fixas do mundo quando as tem; onde cada jogador escolhe a hora
  // (night.active 2) ou sem bónus noturno, a escolha das Opções, 23h às 8h por omissão.
  const nightPick = () => !WORLD.nightOn || WORLD.nightMode >= 2;
  const okH = h => Number.isInteger(h) && h >= 0 && h <= 23;
  const sleepWin = () => {
    if (!nightPick() && okH(WORLD.nightStart) && okH(WORLD.nightEnd) && WORLD.nightStart !== WORLD.nightEnd) return [WORLD.nightStart, WORLD.nightEnd];
    const n = getG('night', null); return n && okH(n.s) && okH(n.e) && n.s !== n.e ? [n.s, n.e] : [23, 8];
  };
  // Uma hora cai no bónus noturno? (a defesa de quem é atacado conta x nightDef)
  const inNight = ts => { if (!WORLD.nightOn) return false; const [s, e] = sleepWin(), h = new Date(ts).getHours(); return s < e ? h >= s && h < e : h >= s || h < e; };
  const unitTot = u => {
    const s = get('d_scav', null), now = Date.now();
    const known = s && s.home ? (s.home[u] || 0) + (s.opts || []).reduce((a, o) => a + (o.ret && o.ret > now && o.units ? (o.units[u] || 0) : 0), 0) : null;
    const b = get('d_' + (U[u] ? U[u][4] : 'barracks'), null), t = b && b.tot && isNum(b.tot[u]) ? b.tot[u] : null;
    if (t != null && (known == null || t >= known)) return t;
    return known; // o total lido é menor do que o que se vê em casa e na busca: leitura errada, usar o mínimo conhecido
  };
  // Em recrutamento, lido na última visita ao Recrutar. Total lido + fila lida = total quando a fila acabar,
  // mesmo que parte da fila já tenha acabado entretanto (essas unidades ainda não estão no total guardado)
  const unitQ = u => { const b = get('d_' + (U[u] ? U[u][4] : 'barracks'), null), q = b && isObj(b.q) && isNum(b.q[u]) ? b.q[u] : 0; return q > 0 ? q : 0; };
  function status(st, i) {
    if (st.t === 'build') { const cur = +(V.buildings[st.b] || 0), q = (get('queue', {})[st.b] || 0); return cur >= st.lvl ? 'feito' : Math.max(cur, q) >= st.lvl ? 'fila' : 'falta'; }
    if (st.t === 'unit') { const t = unitTot(st.u); return t == null ? (manual[i] ? 'feito' : 'falta') : t >= st.n ? 'feito' : t + unitQ(st.u) >= st.n ? 'fila' : 'falta'; }
    return manual[i] ? 'feito' : 'falta';
  }
  const label = st => st.t === 'build' ? bName(st.b) + ' ' + st.lvl : st.t === 'unit' ? T('{0}: ter {1}', uName(st.u), fmt(st.n)) : (st.txt || T('Nota'));
  function nextStep() { const s = plan.steps || []; const i = s.findIndex((x, k) => status(x, k) === 'falta'); return i < 0 ? null : { i, s: s[i] }; }
  function nextBuildStep() { const s = plan.steps || []; const i = s.findIndex((x, k) => x.t === 'build' && status(x, k) === 'falta'); return i < 0 ? null : { i, s: s[i] }; }
  function nextBuildCost() { const n = nextBuildStep(); if (!n) return null; const cur = +(V.buildings[n.s.b] || 0), q = get('queue', {})[n.s.b] || 0; const L = Math.max(cur, q) + 1; return { b: n.s.b, L, c: cost(n.s.b, L) }; }
  const etaFor = c => { const r = res(), p = prod(); return Math.max(0, ...c.map((x, k) => (x - r[k]) / (p[k] || 1e-9))); };

  // ================= Noite =================
  function wakeWindow() {
    const [s, e] = sleepWin(), now = new Date(), at = (h, add) => { const d = new Date(now); d.setHours(h, 0, 0, 0); if (add) d.setDate(d.getDate() + add); return d.getTime(); };
    const inside = s < e ? now.getHours() >= s && now.getHours() < e : now.getHours() >= s || now.getHours() < e;
    let tS, tE;
    if (inside) { tS = now.getTime(); tE = at(e, now.getHours() < e ? 0 : 1); } else { tS = at(s, 0); if (tS < now.getTime()) tS = at(s, 1); tE = at(e, 0); while (tE <= tS) tE += 86400000; }
    return { s, e, inside, tS, sec: (tE - now.getTime()) / 1000 };
  }

  // Fila noturna: lanças e espadas que gastam o que o armazém não aguenta até acordar
  function nightQueue() {
    const w = wakeWindow(), r = res(), p = prod(), cap = +V.storage_max, free = +V.pop_max - +V.pop;
    const exc = r.map((x, k) => x + p[k] * w.sec - cap);
    const pack = [0, 1, 2].map(k => 2 * U.spear[1][k] + U.sword[1][k]);
    const need = Math.max(0, ...exc.map((x, k) => x > 0 ? Math.ceil(x / pack[k]) : 0));
    const mx = Math.max(0, Math.min(...pack.map((c, k) => Math.floor(r[k] / c)), Math.floor(free / 3)));
    const fill = r.map((x, k) => p[k] ? Math.max(0, (cap - x) / p[k]) : Infinity), fk = fill.indexOf(Math.min(...fill));
    return { w, need, n: Math.min(need, mx), fillAt: Date.now() + fill[fk] * 1000, fk };
  }
  // Mercado: o que sobra pelo que falta para a próxima obra do plano (só quando acelera a obra)
  // "As suas ofertas" (separador Criar ofertas): recurso oferecido, pedido, quantidade por oferta e número de ofertas
  // Também lê os mercadores livres ("Comerciantes: 3/10"). Sem tabela mas com o formulário de criar ofertas = nenhuma
  // oferta aberta (lista vazia, para não ficar a contar ofertas antigas já aceites ou retiradas).
  // Mercadores livres/total: barra do mercado (ids do jogo, confirmados numa página real) ou o texto "Mercadores: 2/4"
  function parseMerch(doc) {
    const a = doc.querySelector('#market_merchant_available_count'), b = doc.querySelector('#market_merchant_total_count');
    const dg = e => +(e.textContent.replace(/\D/g, '') || 0); // sem numIn: isto corre antes de o módulo 22 o definir
    if (a && b && /\d/.test(a.textContent) && /\d/.test(b.textContent)) return [dg(a), dg(b)];
    const mm = (doc.body ? doc.body.textContent : '').replace(/\s+/g, ' ').match(GT.merchants); return mm ? [+mm[1], +mm[2]] : null;
  }
  function parseOffers(doc) {
    const m = parseMerch(doc);
    const resOf = c => { const s = [...c.querySelectorAll('span, img')].map(e => (e.className || '') + ' ' + (e.getAttribute('src') || '')).join(' '); const k = RC.findIndex(x => new RegExp('\\b' + x + '\\b|/' + x + '\\.').test(s)); return k; };
    // pelo cabeçalho; senão, a tabela (sem campos do formulário) com linhas de dois recursos em células seguidas e quantidades
    const rowRes = tr => { const c = [...tr.cells]; return c.some((x, i) => resOf(x) >= 0 && c[i + 1] && resOf(c[i + 1]) >= 0 && numIn(x.textContent) > 0); };
    const t = [...doc.querySelectorAll('table')].find(x => { const h = x.rows[0], th = h ? [...h.cells].filter(c => c.tagName === 'TH').map(c => c.textContent).join(' ') : ''; return th && GT.offerHead.every(re => re.test(th)); }) // a 1.ª linha da própria tabela (não a de uma tabela à volta)
      || [...doc.querySelectorAll('table')].find(x => !x.querySelector('input[type="radio"], input[name="sell"], input[name="buy"], table') && [...x.rows].some(rowRes));
    if (!t) { const form = doc.querySelector('input[name="sell"], input[name="buy"]') || [...doc.querySelectorAll('input[type="radio"]')].filter(r => RC.includes(r.value)).length >= 6; return form ? { t: Date.now(), list: [], m, tbl: 0 } : null; }
    const list = [];
    // Página real (PC e telemóvel): numa só célula, o recurso oferecido por cima do pedido ("ferro 2.000 / argila 2.000"), e o
    // número de ofertas na linha de baixo ("Quantidade: N", #offer_count_ID). Também aceita uma célula por recurso.
    const icoRes = e => { const s = (e.className || '') + ' ' + (e.getAttribute('src') || ''); return RC.findIndex(x => new RegExp('\\b' + x + '\\b|/' + x + '\\.').test(s)); };
    const rows = [...t.rows];
    rows.forEach((tr, ri) => { const c = [...tr.cells]; if (c.length < 2 || tr.querySelector('th')) return;
      const qOf = () => { const nx = rows[ri + 1], qe = nx && (nx.querySelector('[id^="offer_count_"]') || (/\d/.test(nx.textContent) && !nx.querySelector('.icon, img') ? nx : null)); return qe ? numIn(qe.textContent) || 1 : 1; };
      const two = c.find(x => [...x.querySelectorAll('span, img')].filter(e => icoRes(e) >= 0).length >= 2);
      if (two) { const ic = [...two.querySelectorAll('span, img')].filter(e => icoRes(e) >= 0), from = icoRes(ic[0]), to = icoRes(ic[1]);
        const n = numIn((ic[0].closest('.nowrap') || ic[0].parentNode).textContent); if (from >= 0 && to >= 0 && from !== to && n > 0) list.push({ from, to, n, q: qOf() }); return; }
      if (c.length < 4) return; const ci = c.findIndex(x => resOf(x) >= 0); if (ci < 0 || !c[ci + 1]) return;
      const from = resOf(c[ci]), to = resOf(c[ci + 1]), n = numIn(c[ci].textContent), q = numIn(c[ci + 2] ? c[ci + 2].textContent : '1') || 1;
      if (from >= 0 && to >= 0 && n > 0) list.push({ from, to, n, q }); });
    return { t: Date.now(), list, m, tbl: 1 };
  }
  // Mercadores por nível do Mercado (tabela do jogo) e mercadores presos nas ofertas abertas (1 por cada 1000)
  const MERCH = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14, 19, 26, 35, 46, 59, 74, 91, 110, 131, 154, 179, 206, 235];
  // Oferta criada pelo botão do Atalaia: fica pendente até se confirmar que saiu do armazém. A confirmação vem dos recursos
  // que o próprio jogo mostra depois de criar (página nova ou resposta), sem pedir nada ao servidor: o recurso oferecido
  // desceu pelo menos o que se ofereceu. Sem essa descida em 1 minuto, a criação conta como falhada e a sugestão volta.
  function mkCheck() {
    const p = get('mk_pend', null); if (!isObj(p) || !isNum(p.t)) return;
    const cur = res()[p.from], age = Date.now() - p.t;
    if (isNum(cur) && cur <= p.r - p.n * 0.95 + 5) { const mine = (get('mk_mine', []) || []).filter(x => Date.now() - x.t < 7200000); mine.push({ from: p.from, to: p.to, n: p.n, t: p.t }); set('mk_mine', mine); set('mk_pend', null); }
    else if (age > 60000 || age < 0) set('mk_pend', null);
  }
  function marketAdvice() {
    if (!(+V.buildings.market > 0)) return null;
    try { mkCheck(); } catch (e) {}
    const nb = nextBuildCost(); if (!nb) return null;
    // ofertas tuas ainda abertas: o recurso pedido conta como se já tivesse chegado (não se sugere outra igual)
    // Ofertas abertas (lidas no separador Criar ofertas e pela sincronização): o pedido conta como já recebido, para não
    // sugerir outra igual. Os mercadores livres lidos só valem se a leitura for recente (menos de 1 h).
    const of = get('d_offers', null), age = of ? Date.now() - of.t : Infinity, fresh = age < 3600000, pend = [0, 0, 0];
    let open = 0, busy = 0;
    const ol = age < 6 * 3600000 ? of.list.slice() : [];
    // Ofertas criadas pelo botão do Atalaia: contam até a página do mercado as mostrar numa tabela lida (no máximo 2 h).
    // Se a tabela não se deixar ler, a sugestão não volta a pedir a mesma oferta.
    (get('mk_mine', []) || []).forEach(x => { if (Date.now() - x.t < 7200000 && !(of && of.tbl && of.t > x.t + 2000)) ol.push({ from: x.from, to: x.to, n: x.n, q: 1 }); });
    ol.forEach(x => { pend[x.to] += x.n * x.q; open += x.q; busy += Math.ceil(x.n / 1000) * x.q; });
    const r = res().map((x, k) => x + pend[k]), p = prod(), c = nb.c;
    // mercadores livres: lidos no mercado (já descontam as ofertas); senão, os do nível menos os presos nas ofertas
    const lvl = Math.min(+V.buildings.market, MERCH.length - 1), mfresh = of && (Date.now() - (of.mt || of.t)) < 3600000, merchants = mfresh && Array.isArray(of.m) && isNum(of.m[0]) ? of.m[0] : Math.max(0, MERCH[lvl] - busy);
    const eta = arr => Math.max(0, ...c.map((x, k) => (x - arr[k]) / (p[k] || 1e-9)));
    // Equilíbrio pela proporção do próximo passo do plano: o total de recursos (com as ofertas a caminho) reparte-se como o
    // custo da obra reparte (muralha puxa argila, ferreiro puxa ferro). O que passa dessa parte vai para o que fica abaixo,
    // uma oferta por par, a maior falta primeiro. Só se oferece o que está mesmo no armazém.
    const tot = r.reduce((a, x) => a + x, 0), cs = c.reduce((a, x) => a + x, 0) || 1, tgt = c.map(x => tot * x / cs), r0 = res();
    const d2 = tgt.map((x, k) => x - r[k]), s2 = tgt.map((x, k) => Math.min(r[k] - x, r0[k])), list = []; let left = merchants * 1000;
    for (let guard = 0; guard < 4 && left >= 300; guard++) {
      const to = d2.indexOf(Math.max(...d2)), from = s2.indexOf(Math.max(...s2));
      if (d2[to] < 300 || s2[from] < 300 || to === from) break;
      let n = Math.min(d2[to], s2[from], left); n = Math.min(Math.ceil(n / 100) * 100, Math.floor(left / 100) * 100, Math.floor(s2[from] / 100) * 100 || 0);
      if (n < 300) break;
      const same = list.find(o => o.from === from && o.to === to); if (same) same.n += n; else list.push({ from, to, n });
      d2[to] -= n; s2[from] -= n; left -= n;
    }
    if (!list.length) return null;
    const after = r.slice(); list.forEach(o => { after[o.to] += o.n; after[o.from] -= o.n; });
    if (eta(r) - eta(after) < 900) return null;
    return { from: list[0].from, to: list[0].to, n: list[0].n, list, nb, saves: eta(r) - eta(after), open, merchants };
  }

  // Criar oferta no mercado (separador "Criar ofertas"): oferece n de um recurso por n de outro, 1 oferta, e carrega em Criar.
  // Os campos procuram-se pelo texto da linha ("oferecer" / "Quero") e pela ordem madeira, argila, ferro dos botões de escolha.
  function marketOffer(o) {
    // Ordem dos campos no formulário (igual no PC e no telemóvel): quantidade + 3 botões (oferecer), quantidade + 3 botões (quero),
    // depois "Quantas ofertas" e "Tempo máximo de viagem". Primeiro pelos nomes conhecidos; se não existirem, pela ordem.
    const root = document.querySelector('#content_value') || document;
    const txt = i => i.tagName === 'INPUT' && /^(text|number|)$/i.test(i.getAttribute('type') || '');
    const groups = []; root.querySelectorAll('input[type="radio"]').forEach(r => { let g = groups.find(x => x.name === r.name); if (!g) groups.push(g = { name: r.name, rs: [] }); g.rs.push(r); });
    const res3 = groups.filter(g => g.rs.length === 3);
    const gS = res3.find(g => /sell/i.test(g.name)) || res3[0], gB = res3.find(g => /buy/i.test(g.name)) || res3.find(g => g !== gS);
    if (!gS || !gB) { toast(T('Não encontrei o formulário Criar ofertas. Abre esse separador do mercado.'), false); return false; }
    const all = [...root.querySelectorAll('input')], before = r => { const k = all.indexOf(r); for (let i = k - 1; i >= 0; i--) if (txt(all[i])) return all[i]; return null; };
    const a1 = root.querySelector('input[name="sell"]') || before(gS.rs[0]), a2 = root.querySelector('input[name="buy"]') || before(gB.rs[0]);
    if (!a1 || !a2 || a1 === a2) { toast(T('Não encontrei as quantidades da oferta.'), false); return false; }
    const fire = i => ['input', 'keyup', 'change'].forEach(ev => i.dispatchEvent(new Event(ev, { bubbles: true })));
    const pick = (g, k) => { const r = g.rs.find(x => x.value === RC[k]) || g.rs[k]; r.checked = true; r.click(); fire(r); };
    a1.value = String(o.n); fire(a1); a2.value = String(o.n); fire(a2); pick(gS, o.from); pick(gB, o.to);
    const after = all.slice(all.indexOf(gB.rs[gB.rs.length - 1]) + 1).filter(txt);
    const mul = root.querySelector('input[name="multi"]') || after.find(i => GT.howMany.test((i.closest('tr, div, label') || {}).textContent || '')) || after[0];
    if (mul) { mul.value = '1'; fire(mul); }
    const form = a1.form || gS.rs[0].form, sb = (form || root).querySelector('input[type="submit"], button[type="submit"]');
    if (!sb) { toast(T('Oferta preenchida. Carrega em Criar.')); return true; }
    return gameClick(sb);
  }

  // ================= Recrutamento recomendado =================
  const researched = u => { const sm = get('d_smith', null); if (!sm || !sm.lv || !Array.isArray(sm.lv[u])) return null; return sm.lv[u][0] >= 1; };
  function recommend() {
    let cfg = getG('tbp_rec', { spy: 15, light: 25, mix: '2:1' });
    const model = modelKey();
    const nb = nextBuildCost(), r = res(), reserve = nb ? nb.c : [0, 0, 0];
    let bud = r.map((x, k) => Math.max(0, x - reserve[k])), pop = +V.pop_max - +V.pop;
    const out = [];
    const take = (u, want) => {
      if (want <= 0) return;
      const c = U[u][1], n = Math.max(0, Math.min(want, ...c.map((x, k) => x ? Math.floor(bud[k] / x) : Infinity), Math.floor(pop / U[u][2])));
      if (!n) return;
      out.push([u, n]); bud = bud.map((x, k) => x - n * c[k]); pop -= n * U[u][2];
    };
    const tot = u => (unitTot(u) || 0) + unitQ(u);
    if (model !== 'meu') {
      // Todas as unidades do modelo sobem juntas até à mesma fração do alvo, a maior que os recursos e a população pagam
      const goals = modelGoals(model), can = goals.filter(g => !g.miss), sg = goals.find(g => g.u === 'spy');
      const at = t => can.map(g => [g.u, Math.max(0, Math.floor(g.goal * t) - g.have)]);
      const fits = l => [0, 1, 2].every(k => l.reduce((a, [u, n]) => a + n * U[u][1][k], 0) <= bud[k]) && l.reduce((a, [u, n]) => a + n * U[u][2], 0) <= pop;
      let lo = 0, hi = 1; if (fits(at(1))) lo = 1; else for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (fits(at(m))) lo = m; else hi = m; }
      cfg = Object.assign({}, cfg, { spy: Math.min(cfg.spy, sg ? sg.goal : cfg.spy) });
      return { out: at(lo).filter(x => x[1] > 0), cfg, nb, model, goals, full: !can.some(g => g.goal > g.have), popFree: +V.pop_max - +V.pop };
    }
    if (+V.buildings.stable > 0) take('spy', cfg.spy - tot('spy'));
    if (+V.buildings.stable >= 3 && researched('light') !== false) take('light', cfg.light - tot('light'));
    const [a, b] = cfg.mix.split(':').map(Number);
    const pack = [0, 1, 2].map(k => a * U.spear[1][k] + b * U.sword[1][k]);
    const n = Math.max(0, Math.min(...pack.map((x, k) => x ? Math.floor(bud[k] / x) : Infinity), Math.floor(pop / (a + b || 1))));
    if (n) { if (a) out.push(['spear', a * n]); if (b) out.push(['sword', b * n]); }
    return { out, cfg, nb, model, popFree: +V.pop_max - +V.pop };
  }
  // Recrutar: um toque = uma ordem no jogo. Limpa os outros campos, põe as quantidades e carrega no botão do próprio jogo.
  function fillTrain(map) {
    const form = document.querySelector('#train_form'); if (!form) { toast(T('Abre o ecrã Recrutar.'), false); return; }
    const fire = i => ['input', 'keyup', 'change'].forEach(ev => i.dispatchEvent(new Event(ev, { bubbles: true })));
    form.querySelectorAll('input[name]').forEach(i => { if (U[i.name] && !(i.name in map) && i.value) { i.value = ''; fire(i); } });
    let any = false;
    Object.entries(map).forEach(([u, n]) => { const i = form.querySelector('input[name="' + u + '"]'); if (i && n > 0) { i.value = String(n); any = true; fire(i); } });
    if (!any) { toast(T('Nada para recrutar aqui.'), false); return; }
    // PC: botão de submeter no formulário. Telemóvel: botão fixo no fundo do ecrã, que pode estar fora do formulário e não ser "submit".
    const isRec = e => !box.contains(e) && GT.recruit.test(e.tagName === 'INPUT' ? e.value : e.textContent);
    const sb = form.querySelector('input.btn-recruit, input[type="submit"], button[type="submit"]')
      || [...form.querySelectorAll('button, input[type="button"], a, .btn, [role="button"]')].find(isRec)
      || [...document.querySelectorAll('.btn-recruit, button, input[type="button"], input[type="submit"], a.btn, a[class*="btn"], [role="button"], .btn')].find(isRec);
    if (!sb) { toast(T('Campos preenchidos, mas não encontrei o botão Recrutar do jogo.'), false); return; }
    gameClick(sb);
  }

