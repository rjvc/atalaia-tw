  Object.assign(EN, {
    "Atualizar": "Refresh",
    "A atualizar...": "Refreshing...",
    "Não consegui ler {0} de {1} páginas. Se a sessão terminou, volta a entrar no jogo.": "Could not read {0} of {1} pages. If your session has expired, log in to the game again.",
    "Atualizado em {0} s.": "Refreshed in {0} s."
  });
  const SRC = [['inc', 'overview_villages&mode=incomings&subtype=attacks'], ['scav', 'place&mode=scavenge'], ['barracks', 'barracks'], ['stable', 'stable'], ['smith', 'smith'], ['main', 'main'], ['cmds', 'overview'], ['offers', 'market&mode=own_offer']];
  let busy = false;
  const parseAny = (k, html) => { const doc = new DOMParser().parseFromString(html, 'text/html'); return k === 'scav' ? parseScav(html) : k === 'main' ? parseMain(doc) : k === 'cmds' ? parseCmds(doc) : k === 'inc' ? parseInc(doc) : k === 'smith' ? parseSmith(html, doc) : k === 'offers' ? parseOffers(doc) : parseTrain(doc); };
  async function refresh(force) {
    if (busy) return;
    // Vários separadores do jogo abertos: só um lê de cada vez (os dados guardados são partilhados)
    const lk = 'tbp_lock_' + vid, lock = getG(lk, 0);
    if (!force && isNum(lock) && Date.now() - lock < 45000) return;
    busy = true; setG(lk, Date.now());
    try { await refreshInner(force); } catch (e) { console.error('[Atalaia]', e); }
    finally { busy = false; setG(lk, 0); const b2 = $('tbp-ref'); if (b2) { b2.disabled = false; b2.textContent = T('Atualizar'); } }
  }
  async function refreshInner(force) {
    const maxAge = force ? 0 : getG('tbp_every', 15) * 60000, t0 = Date.now(), now = Date.now();
    // Sem pedir nada ao servidor sem razão: só lê uma página se nunca foi lida, se ficou velha,
    // ou se já passou a hora de algo que lá estava a decorrer (obra, recrutamento, busca, comando)
    const passed = (d, x) => x && x > d.t && x <= now;
    const due = k => {
      if (k === 'inc') { const n = +(gd.player.incomings || 0), d = get('d_inc', null); if (!n) { if (d && d.out.length) set('d_inc', { t: now, out: [] }); return false; } return !d || d.out.filter(x => x.end > now).length !== n || now - d.t > 120000; }
      // página que não se deixou ler (sessão terminada, versão diferente): espera 10 minutos antes de tentar outra vez
      if (!force && Date.now() - (getG('tbp_fail_' + vid + '_' + k, 0) || 0) < 600000) return false;
      const d = get('d_' + k, null); if (!d) return true;
      if (now - d.t >= maxAge) return true;
      if (k === 'scav') return (d.opts || []).some(o => passed(d, o.ret));
      if (k === 'cmds') return (d.out || []).some(c => passed(d, c.end));
      return passed(d, d.qEnd);
    };
    const todo = SRC.filter(([k]) => due(k) && !(k === 'scav' && !WORLD.scav) && !(k === 'stable' && !(+V.buildings.stable > 0)) && !(k === 'smith' && !(+V.buildings.smith > 0)) && !(k === 'offers' && !(+V.buildings.market > 0)));
    const btn = $('tbp-ref'); if (btn) { btn.disabled = true; btn.textContent = T('A atualizar...'); }
    // Um pedido de cada vez, com pausa, como alguém a abrir páginas
    const res2 = [];
    for (let i = 0; i < todo.length; i++) {
      const [k, sc] = todo[i];
      if (i) await new Promise(r => setTimeout(r, force ? 350 : 1200 + Math.random() * 1500));
      try { const v = parseAny(k, await (await pfetch(link(sc))).text()); if (v) { set('d_' + k, v); if (k === 'main') set('queue', v.q); res2.push({ status: 'fulfilled' }); } else { setG('tbp_fail_' + vid + '_' + k, Date.now()); res2.push({ status: 'rejected' }); } } catch (e) { setG('tbp_fail_' + vid + '_' + k, Date.now()); res2.push({ status: 'rejected' }); }
    }
    let accOk = false; try { accOk = await refreshAcc(force); } catch (e) { console.error('[Atalaia]', e); }
    const fail = res2.filter(x => x.status === 'rejected').length;
    if (todo.length) setG('tbp_last_' + vid, Date.now());
    if (fail && force) toast(T('Não consegui ler {0} de {1} páginas. Se a sessão terminou, volta a entrar no jogo.', fail, todo.length), false); else if (force) toast(T('Atualizado em {0} s.', ((Date.now() - t0) / 1000).toFixed(1).replace('.', LANG === 'pt' ? ',' : '.')));
    if (force) render(); else if (['agora', 'evol', 'tropas'].includes(tab) || (accOk && tab === 'conta')) safeRender();
  }
  let liveFn = null;
  // Painel do ecrã atual que mostra dados da própria página (Principal: próxima obra do plano; Recrutar: o que recrutar; Mercado: ofertas sugeridas): volta a desenhar-se
  // quando a página muda. Os outros (Assistente, Busca, Recrutar) têm estado próprio e não se redesenham daqui.
  // Só redesenha quando a sugestão muda (o botão não é trocado debaixo do dedo sem razão).
  let ctxKey = null;
  const ctxAgain = () => { const rec = screen === 'train' || screen === 'barracks' || screen === 'stable', mko = screen === 'market' && mode === 'own_offer'; if (screen !== 'main' && !rec && !mko) return; let k = ''; try { k = JSON.stringify(rec ? [recommend().out, nightQueue().n] : mko ? marketAdvice() && marketAdvice().list : (nb => [nb, get('queue', {}), nb && nb.c.map((x, k) => res()[k] < x), nb && !!buildBtn(nb.b, nb.L), nb && buildWhy(nb.b, nb.L)])(nextBuildCost())); } catch (e) {} if (ctxKey === null) { ctxKey = k; return; } if (k === ctxKey) return; const a = document.activeElement, el = $('tbp-ctx'); if (!el || (a && el.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName))) return; ctxKey = k; try { renderCtx(); } catch (e) { console.error('[Atalaia]', e); } };
  if (![5, 10, 15, 30].includes(getG('tbp_every', 15))) setG('tbp_every', 15); // valores antigos (1 a 3 min) eram pedidos a mais
  // Ecrã atual: volta a ler sempre que a página muda (obras, recrutamento, busca), sem pedir nada ao servidor
  {
    const live = { market: () => { if (mode === 'own_offer') { const of = parseOffers(document); if (of) { of.mt = of.t; set('d_offers', of); } return; } const m = parseMerch(document), o0 = get('d_offers', null); if (m && (!o0 || JSON.stringify(o0.m) !== JSON.stringify(m) || Date.now() - (o0.mt || 0) > 300000)) set('d_offers', Object.assign({ t: 0, list: [] }, o0 || {}, { m, mt: Date.now() })); }, train: () => { const v = parseTrainSplit(document); if (v) { set('d_barracks', v.barracks); if (+V.buildings.stable > 0) set('d_stable', v.stable); if (+V.buildings.garage > 0) set('d_garage', v.garage); } }, main: () => { const v = parseMain(document); if (v) { set('d_main', v); set('queue', v.q); } }, barracks: () => { const v = parseTrain(document); if (v) set('d_barracks', v); }, stable: () => { const v = parseTrain(document); if (v) set('d_stable', v); }, smith: () => { const v = parseSmith(document.documentElement.innerHTML, document); if (v) set('d_smith', v); }, overview: () => set('d_cmds', parseCmds(document)) };
    // Busca: os dados vêm no código da página e mostram o estado de quando a página abriu. Lê-se só ao abrir;
    // os envios seguintes atualizam pela resposta do jogo (abaixo), senão regravava dados velhos como se fossem novos.
    // O mesmo no Ferreiro (níveis no código da página): lê-se ao abrir e, depois de uma pesquisa, uma leitura da página.
    const scavPage = screen === 'place' && mode === 'scavenge', staleHtml = scavPage || screen === 'smith';
    if (scavPage) { try { const v = parseScav(document.documentElement.innerHTML); if (v) set('d_scav', v); } catch (e) {} }
    if (screen === 'smith' && live.smith) { try { live.smith(); } catch (e) {} }
    const fn = staleHtml ? null : live[screen];
    const target = document.querySelector('#content_value');
    const keyOf = screen === 'place' && mode === 'scavenge' ? 'd_scav' : screen === 'overview' ? 'd_cmds' : screen === 'train' ? 'd_barracks' : screen === 'market' ? 'd_offers' : 'd_' + screen;
    const sig = () => { const d = get(keyOf, null); if (!d) return ''; const c = Object.assign({}, d); delete c.t; delete c.mt; return JSON.stringify(c); };
    if (fn && target) { let tm = null; new MutationObserver(() => { clearTimeout(tm); tm = setTimeout(() => { const before = sig(); fn(); if (sig() !== before) { safeRender(); ctxAgain(); } }, 700); }).observe(target, { childList: true, subtree: true }); }
    liveFn = fn || null;
    if (fn) { try { fn(); } catch (e) {} } // ler já o ecrã atual, antes de desenhar
  }

  // Cada ação feita no jogo (obra, recrutamento, busca, ataque, recompensa) chega por um pedido AJAX:
  // a seguir relemos os recursos do jogo e só as fontes afetadas por essa ação
  {
    const syncGD = () => {
      const g = W.game_data; if (!g || !g.village || +g.village.id !== +vid) return;
      const v = g.village;
      if (v !== V) ['wood_prod', 'stone_prod', 'iron_prod', 'storage_max', 'pop', 'pop_max'].forEach(k => { if (v[k] != null) V[k] = v[k]; });
      if (v !== V && v.buildings) V.buildings = Object.assign({}, v.buildings);
      const nb = { wood: +v.wood, stone: +v.stone, iron: +v.iron };
      if (['wood', 'stone', 'iron'].some(k => !isNaN(nb[k]) && nb[k] !== base[k])) { base = nb; now0 = Date.now(); }
      if (g.player && gd.player && g.player !== gd.player && g.player.incomings != null) gd.player.incomings = g.player.incomings;
    };
    const affects = u => {
      if (!/ajaxaction=|ajax=/.test(u)) return [];
      const sc = (u.match(/[?&]screen=(\w+)/) || [])[1] || '', md = (u.match(/[?&]mode=(\w+)/) || [])[1] || '';
      if (sc === 'main') return ['main'];
      if (sc === 'barracks' || sc === 'stable') return [sc];
      if (sc === 'train') return ['barracks', 'stable'];
      if (sc === 'scavenge_api' || (sc === 'place' && md === 'scavenge')) return ['scav'];
      if (sc === 'am_farm' || sc === 'place') return ['scav', 'cmds'];
      if (sc === 'smith') return ['smith'];
      return [];
    };
    const mine = (screen === 'place' && mode === 'scavenge') || screen === 'smith' ? '' : screen === 'overview' ? 'cmds' : screen; // estas duas releem-se por pedido (dados no código da página)
    let pend = new Set(), tm = null;
    const run = async () => {
      tm = null; syncGD();
      if (liveFn) { try { liveFn(); } catch (e) {} }
      const keys = [...pend].filter(k => k !== mine && !(screen === 'train' && (k === 'barracks' || k === 'stable'))); pend = new Set();
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i], sc = (SRC.find(x => x[0] === k) || [])[1]; if (!sc) continue;
        if (i) await new Promise(r => setTimeout(r, 600));
        try { const v = parseAny(k, await (await pfetch(link(sc))).text()); if (v) { set('d_' + k, v); if (k === 'main') set('queue', v.q); } } catch (e) {}
      }
      safeRender();
    };
    // Junta ações seguidas (ex.: vários envios no assistente) numa só leitura, no máximo uma a cada 8 s
    let lastRun = 0;
    const qOf = data => { let q = data; try { if (q && typeof q === 'object') q = (W.jQuery || W.$).param(q); } catch (e) { q = ''; } const o = {}; String(q || '').split('&').forEach(kv => { const [k0, v0] = kv.split('='); try { o[decodeURIComponent((k0 || '').replace(/\+/g, ' '))] = decodeURIComponent((v0 || '').replace(/\+/g, ' ')); } catch (e) {} }); return o; };
    const jsOf = xhr => { if (!xhr || xhr.status !== 200) return null; try { const js = JSON.parse(String(xhr.responseText || '')); return js && !js.error && !(js.response && js.response.error) ? js : null; } catch (e) { return null; } };
    // Envio de buscas: lê o que foi pedido e o que o jogo respondeu e atualiza logo, sem pedir nada ao servidor.
    // Se a resposta não se deixar ler, cai no caminho normal: uma só leitura da página da busca, pouco depois.
    const scavSent = (url, data, xhr) => {
      if (!/screen=scavenge_api/.test(url) || !xhr || xhr.status !== 200) return false;
      const txt = String(xhr.responseText || ''); let js = null; try { js = JSON.parse(txt); } catch (e) {}
      if (!js || js.error) return false;
      const full = parseScav(txt); if (full) { set('d_scav', full); return true; }
      const reqs = [];
      Object.entries(qOf(data)).forEach(([k, v]) => {
        const m = k.match(/^squad_requests\[(\d+)\]\[(.+)\]$/); if (!m) return;
        const r = reqs[+m[1]] = reqs[+m[1]] || { units: {} }, f = m[2];
        if (f === 'option_id') r.i = +v - 1; else if (f === 'village_id') r.v = +v;
        else { const u = f.match(/^candidate_squad\]\[unit_counts\]\[(\w+)$/); if (u && U[u[1]] && +v > 0) r.units[u[1]] = +v; }
      });
      const res3 = Array.isArray(js.squad_responses) ? js.squad_responses : null;
      const ok = reqs.filter((r, k) => r && r.i >= 0 && r.i <= 3 && (!r.v || r.v === +vid) && Object.keys(r.units).length && !(res3 && res3[k] && res3[k].success === false));
      const n = scavAfterSend(get('d_scav', null), ok, scavConst(document.documentElement.innerHTML), Date.now());
      if (n) { set('d_scav', n); return true; }
      return false;
    };
    // Assistente de Saque: envio aceite com um modelo conhecido tira logo as tropas desse modelo de casa
    const farmSent = (url, data, xhr) => {
      if (!/screen=am_farm/.test(url) || !/ajaxaction=farm\b/.test(url)) return false;
      const js = jsOf(xhr), d = get('d_scav', null); if (!js || !d || !d.home) return false;
      const cu = (js.response && js.response.current_units) || js.current_units;
      if (isObj(cu) && Object.keys(cu).some(u => U[u])) { const home = {}; Object.keys(cu).forEach(u => { if (U[u]) home[u] = Math.max(0, +cu[u] || 0); }); set('d_scav', Object.assign({}, d, { t: Date.now(), home, loc: 1 })); return true; }
      const q = Object.assign(qOf((url.split('?')[1] || '')), qOf(data)), tu = (get('fa_units', null) || {})[q.template_id]; if (!isObj(tu)) return false;
      const home = Object.assign({}, d.home); Object.keys(tu).forEach(u => { home[u] = Math.max(0, (home[u] || 0) - (+tu[u] || 0)); });
      set('d_scav', Object.assign({}, d, { t: Date.now(), home, loc: 1 })); return true;
    };
    let rtm = null; const soonRender = () => { clearTimeout(rtm); rtm = setTimeout(safeRender, 250); };
    const onAjax = (url, data, xhr) => { url = String(url || ''); let done = false, farm = false; try { done = scavSent(url, data, xhr); farm = !done && farmSent(url, data, xhr); } catch (e) { console.error('[Atalaia]', e); } if (done) { safeRender(); return; } if (farm) soonRender();
      // ação no próprio ecrã (ex.: obra adicionada no Principal): o jogo já pôs a página nova quando a resposta acaba,
      // por isso relê-se logo daqui e redesenha-se, sem esperar pela releitura agrupada nem pedir nada ao servidor
      if (liveFn && mine && affects(url).some(k => k === mine || (screen === 'train' && (k === 'barracks' || k === 'stable')))) setTimeout(() => { try { syncGD(); liveFn(); } catch (e) {} safeRender(); ctxAgain(); }, 60); affects(url).filter(k => !(farm && k === 'scav')).forEach(k => pend.add(k)); clearTimeout(tm); tm = setTimeout(() => { lastRun = Date.now(); run(); }, Math.max(1500, lastRun + 8000 - Date.now())); };
    try { const jq = W.jQuery || W.$; if (jq) jq(W.document).ajaxComplete(toPage(function (ev, xhr, o) { onAjax(o && o.url, o && o.data, xhr); })); } catch (e) {}
  }

