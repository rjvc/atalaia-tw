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
  if (![5, 10, 15, 30].includes(getG('tbp_every', 15))) setG('tbp_every', 15); // valores antigos (1 a 3 min) eram pedidos a mais
  // Ecrã atual: volta a ler sempre que a página muda (obras, recrutamento, busca), sem pedir nada ao servidor
  {
    const live = { train: () => { const v = parseTrainSplit(document); if (v) { set('d_barracks', v.barracks); if (+V.buildings.stable > 0) set('d_stable', v.stable); } }, main: () => { const v = parseMain(document); if (v) { set('d_main', v); set('queue', v.q); } }, barracks: () => { const v = parseTrain(document); if (v) set('d_barracks', v); }, stable: () => { const v = parseTrain(document); if (v) set('d_stable', v); }, smith: () => { const v = parseSmith(document.documentElement.innerHTML, document); if (v) set('d_smith', v); }, overview: () => set('d_cmds', parseCmds(document)) };
    const fn = screen === 'place' && mode === 'scavenge' ? () => { const v = parseScav(document.documentElement.innerHTML); if (v) set('d_scav', v); } : live[screen];
    const target = document.querySelector('#content_value');
    const keyOf = screen === 'place' && mode === 'scavenge' ? 'd_scav' : screen === 'overview' ? 'd_cmds' : screen === 'train' ? 'd_barracks' : 'd_' + screen;
    const sig = () => { const d = get(keyOf, null); if (!d) return ''; const c = Object.assign({}, d); delete c.t; return JSON.stringify(c); };
    if (fn && target) { let tm = null; new MutationObserver(() => { clearTimeout(tm); tm = setTimeout(() => { const before = sig(); fn(); if (sig() !== before) safeRender(); }, 700); }).observe(target, { childList: true, subtree: true }); }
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
    const mine = screen === 'place' && mode === 'scavenge' ? 'scav' : screen === 'overview' ? 'cmds' : screen;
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
    const onAjax = url => { affects(String(url || '')).forEach(k => pend.add(k)); clearTimeout(tm); tm = setTimeout(() => { lastRun = Date.now(); run(); }, Math.max(1500, lastRun + 8000 - Date.now())); };
    try { const jq = W.jQuery || W.$; if (jq) jq(W.document).ajaxComplete(toPage(function (ev, xhr, o) { onAjax(o && o.url); })); } catch (e) {}
  }

