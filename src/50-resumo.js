  // ---------- Situação: ataques a chegar, vizinhança e nível de risco ----------
  const INC_URL = () => link('overview_villages') + '&mode=incomings&subtype=attacks';
  function situation() {
    const now = Date.now(), ic = get('d_inc', null), marks = getG('tbp_incmark', {}), seen = getG('tbp_seen', {});
    let dirty = false;
    const incN = +(gd.player.incomings || 0);
    const all = (ic ? ic.out : []).filter(x => x.end > now).map(x => {
      if (!seen[x.id]) { seen[x.id] = { R: (x.end - now) / 1000, t: now }; dirty = true; }
      const d = x.from ? dist(x.from, x.to || own) : null, g = d != null ? guessUnit(seen[x.id].R, d) : null, k = g ? g[0] : null, mk = marks[x.id];
      // 3: nobre ou aríete (ou marcado real) · 2: infantaria · 1: cavalaria (limpeza ou fake) · 0: batedor ou marcado fake
      const lvl = mk === 'fake' ? 0 : mk === 'real' ? 3 : !k ? 2 : (k === 'snob' || k === 'ram') ? 3 : (k === 'sword' || k === 'axe') ? 2 : k === 'spy' ? 0 : 1;
      return Object.assign({}, x, { d, g, lvl, mk });
    }).sort((a, b) => a.end - b.end);
    if (dirty) setG('tbp_seen', seen);
    // só os ataques a esta aldeia contam para a defesa daqui; os outros aparecem à parte
    const list = all.filter(x => !x.to || sameXY(x.to, own)), away = all.length - list.length;
    // comboio: vários ataques do mesmo sítio a chegar com menos de 1 s entre eles (típico de nobres)
    list.forEach(x => { x.train = list.filter(y => y !== x && x.from && y.from && sameXY(x.from, y.from) && Math.abs(y.end - x.end) <= 1000).length + 1; });
    const real = list.filter(x => x.lvl >= 2), unread = Math.max(0, incN - all.length);
    const first = real[0] || null;
    const sc = get('d_scav', null), late = first && sc ? sc.opts.filter(o => o.ret && o.ret > first.end && o.units) : [];
    const lateU = {}; late.forEach(o => Object.keys(o.units).forEach(u => { lateU[u] = (lateU[u] || 0) + (o.units[u] || 0); }));
    const m = get('map', null), myP = +gd.player.points || 0, threats = (m && m.threats ? m.threats : []).filter(t => t.pts >= Math.max(3 * myP, 3000)), conq = m && m.conq ? m.conq.filter(c => now - c.t < 72 * 3600000 && c.d <= 12) : [];
    const near = threats.filter(t => t.d <= 10), noTribe = !gd.player.ally || gd.player.ally === '0';
    const reasons = []; let level = 0;
    if (real.length) { level = 2; reasons.push(real.length + (real.length > 1 ? ' ataques reais' : ' ataque real') + ' às ' + clock(first.end)); }
    if (late.length) reasons.push('defesa em busca até às ' + clock(Math.max(...late.map(o => o.ret))));
    if (unread) { level = Math.max(level, 1); reasons.push(unread + ' por analisar'); }
    if (away) { level = Math.max(level, 1); reasons.push(away + (away > 1 ? ' ataques' : ' ataque') + ' a outras aldeias'); }
    if (list.some(x => x.lvl === 1)) { level = Math.max(level, 1); reasons.push('cavalaria a chegar'); }
    if (conq.length) { level = Math.max(level, 1); reasons.push(conq[0].by + ' conquistou a ' + conq[0].d.toFixed(0) + ' campos'); }
    if (near.length) { level = Math.max(level, 1); reasons.push(near[0].name + ' (' + fmt(near[0].pts) + ' pts) a ' + near[0].d.toFixed(0) + ' campos'); }
    if (noTribe && (near.length || conq.length)) reasons.push('sem tribo');
    const wallTarget = level === 2 ? 20 : (near.length || conq.length) ? 15 : 0;
    return { all, level, reasons, list, real, first, unread, away, late, lateU, threats, conq, wallTarget, noTribe, map: m };
  }

  // ---------- Separador Agora ----------
  // Agora: só ações concretas (sev 0 urgente, 1 ação) e uma lista curta do que está a decorrer (sev 4)
  function rowsAgora() {
    const rows = [], now = Date.now(), r = res(), p = prod(), cap = +V.storage_max;
    const act = (sev, html, href, attrs) => rows.push({ sev, html: href ? `<a href="${href}"${attrs || ''}>${html}</a>` : html });
    const run = (label, end, href) => rows.push({ sev: 4, label, end, href });
    // Última hora e meia antes de dormir: tudo o que é da noite junta-se num só bloco
    const W8 = wakeWindow(), preSleep = !W8.inside && W8.tS - now < 90 * 60000;
    const night = (html, href, attrs) => rows.push({ sev: 2, html: href ? `<a href="${href}"${attrs || ''}>${html}</a>` : html });
    const q = get('queue', {}), lvl = b => Math.max(+(V.buildings[b] || 0), q[b] || 0);
    const sit = situation(), first = sit.first;
    if (sit.real.length) act(0, `${dot('r')}<b>${sit.real.length} ${sit.real.length > 1 ? 'ataques reais' : 'ataque real'}</b>: o primeiro chega às ${clock(first.end)}`, INC_URL());
    else if (sit.unread) act(0, `${dot('r')}<b>${sit.unread} ataque(s) a chegar</b>: abre para o Atalaia os analisar`, INC_URL());
    const full = r.map((x, k) => p[k] ? Math.max(0, (cap - x) / p[k]) : Infinity), fm = Math.min(...full), fk = full.indexOf(fm);
    if (fm < 1800) act(0, `${dot('r')}Gasta recursos: ${RN[fk].toLowerCase()} enche em ${cd(now + fm * 1000)}`, link('main'));
    if (fm < 7200) schedule('storage', now + Math.max(0, fm - 600) * 1000, 'Armazém quase cheio', RN[fk] + ' enche dentro de 10 minutos em ' + V.name + '.');
    // Obras
    const m = get('d_main', null), nb = nextBuildCost(), busyB = m && m.qEnd > now;
    if (busyB) { run('Obras', m.qEnd, link('main')); schedule('build', m.qEnd, 'Fila de obras vazia', 'A fila de obras de ' + V.name + ' terminou.'); }
    if (nb && (!m || !busyB || m.qEnd - now < 600000)) {
      const e = etaFor(nb.c), rw = get('rewards', null), rr = rw ? rw.r : [0, 0, 0], e2 = Math.max(0, ...nb.c.map((x, k) => (x - r[k] - rr[k]) / (p[k] || 1e-9)));
      if (e <= 0) act(1, `${dot('y')}Construir <b>${esc(B[nb.b][0])} ${nb.L}</b>`, link('main'));
      else if (e2 <= 0) act(1, `${dot('y')}Construir <b>${esc(B[nb.b][0])} ${nb.L}</b> (recolhe recompensas)`, link('main'));
      else { run(`${B[nb.b][0]} ${nb.L}: recursos`, now + e * 1000, link('main')); schedule('plan_' + nb.b + nb.L, now + e * 1000, 'Recursos prontos', B[nb.b][0] + ' ' + nb.L + ' já se pode construir.'); }
    } else if (!nb && m && !busyB) act(1, `${dot('y')}Fila de obras vazia`, link('main'));
    if (+V.pop_max > 0 && +V.pop / +V.pop_max > 0.95 && lvl('farm') <= +(V.buildings.farm || 0) && !(nb && nb.b === 'farm')) act(1, `${dot('y')}Subir a <b>Fazenda</b> (população ${fmt(V.pop)}/${fmt(V.pop_max)})`, link('main'));
    if (sit.wallTarget && lvl('wall') < sit.wallTarget && !(nb && nb.b === 'wall')) act(sit.level === 2 ? 0 : 1, `${dot(sit.level === 2 ? 'r' : 'y')}Subir a <b>Muralha</b> para ${sit.wallTarget} <span class="mut">está no ${lvl('wall')}</span>`, link('main'));
    // Fim da proteção
    const start = +(gd.player.date_started || 0) * 1000, protEnd = start + WORLD.newbieDays * 86400000;
    if (start && protEnd > now) {
      run('Proteção', protEnd);
      if (protEnd - now < 6 * 3600000 && lvl('wall') < 10 && !(nb && nb.b === 'wall')) act(1, `${dot('y')}Subir a <b>Muralha</b> para 10 antes do fim da proteção`, link('main'));
    }
    // Recrutamento
    const rc = recommend();
    const recr = [];
    [['barracks', 'Quartel'], ['stable', 'Estábulo']].forEach(([k, n]) => {
      if (k === 'stable' && !(+V.buildings.stable > 0)) return;
      const d = get('d_' + k, null);
      if (d && d.qEnd > now) { run(n, d.qEnd, link('train')); schedule(k, d.qEnd, n + ' parado', 'O recrutamento no ' + n + ' terminou.'); return; }
      recr.push(...rc.out.filter(([u]) => U[u][4] === k));
    });
    if (recr.length) act(1, `${dot('y')}Recrutar: ${recr.map(([u, x]) => uImg(u) + ' ' + fmt(x)).join(' ')}`, link('train'));
    // Pesquisa
    const sm = get('d_smith', null);
    if (sm) {
      if (sm.qEnd > now) { run('Pesquisa', sm.qEnd, link('smith')); schedule('smith', sm.qEnd, 'Pesquisa concluída', 'Pesquisa pronta em ' + V.name + '.'); }
      else if (+V.buildings.stable >= 3 && sm.lv.light && sm.lv.light[1] < 1) act(1, `${dot('y')}Pesquisar <b>Cavalaria leve</b>`, link('smith'));
    }
    // Busca e leves
    const s0 = get('d_scav', null), s = s0 ? Object.assign({}, s0, { home: Object.assign({}, s0.home) }) : null;
    if (s) s.opts.forEach(o => { if (o.ret && o.ret <= now && o.units) Object.keys(o.units).forEach(u => { s.home[u] = (s.home[u] || 0) + (o.units[u] || 0); }); });
    if (s) {
      const running = s.opts.filter(o => o.ret && o.ret > now), free = s.opts.map((o, i) => (!o.locked && !(o.ret && o.ret > now)) ? i : -1).filter(i => i >= 0);
      const homeCap = only(['spear', 'sword', 'axe', 'archer', 'heavy', 'knight']).reduce((a, u) => a + (s.home[u] || 0) * U[u][3], 0);
      const parados = only(['spear', 'sword', 'archer', 'heavy']).filter(u => s.home[u]).map(u => uImg(u) + ' ' + s.home[u]).join(' ');
      const lcH = s.home.light || 0, popH = scavPop(s.home), popNoLc = popH - lcH * U.light[2];
      if (preSleep && free.length && popH >= SCAV_MIN_POP && (homeCap >= 100 || lcH)) {
        const hh = Math.max(1, Math.round(W8.sec / 1800) / 2);
        night(`Busca até às ${W8.e}h: ${parados}${lcH ? ' ' + uImg('light') + ' ' + lcH : ''}`, link('place') + '&mode=scavenge', ` data-scavh="${hh}"`);
      } else if (free.length && homeCap >= 250 && popNoLc >= SCAV_MIN_POP) {
        if (!first) act(1, `${dot('y')}Lançar busca: ${parados} parados`, link('place') + '&mode=scavenge');
        else if (first.end - now > 45 * 60000) act(1, `${dot('y')}Só busca curta: tem de voltar antes das ${clock(first.end - 10 * 60000)} (${parados} parados)`, link('place') + '&mode=scavenge');
      }
      if (running.length) { run('Busca', Math.min(...running.map(o => o.ret)), link('place') + '&mode=scavenge'); running.forEach(o => schedule('scav', o.ret, 'Busca de volta', 'Tropas da busca voltaram a ' + V.name + '.')); }
      const lcMin = Math.max(1, +((get('fa_lc', null) || {}).a || 1)), wn = wakeWindow();
      if (s.home.light && first) act(0, `${dot('r')}Tira os leves antes das ${clock(first.end)}: ${uImg('light')} ${s.home.light} em casa (manda-os farmar)`, link('am_farm'));
      else if (preSleep) { /* leves vão na busca da noite */ }
      else if (s.home.light >= lcMin && wn.inside && free.length && popH >= SCAV_MIN_POP) act(1, `${dot('b')}Noite: ${uImg('light')} ${s.home.light} ${s.home.light === 1 ? 'leve parado: manda-o' : 'leves parados: manda-os'} na busca longa até às ${wn.e}h`, link('place') + '&mode=scavenge');
      else if (s.home.light >= lcMin) act(1, `${dot('y')}Farmar: ${uImg('light')} ${s.home.light} ${s.home.light === 1 ? 'leve parado' : 'leves parados'}`, link('am_farm'));
      const li = s.opts.findIndex(o => o.locked);
      if (li >= 0 && s.opts[li].unlockT > now) run('Desbloqueio da busca', s.opts[li].unlockT, link('place') + '&mode=scavenge');
      else if (li >= 0 && s.opts[li].unlock && Array.isArray(s.opts[li].unlock.c) && s.opts[li].unlock.c.every((x, k) => r[k] >= x)) { const txt = unlockInfo(s, li), m2 = txt.match(/paga-se em (\d+):/); if (m2 && +m2[1] < 48) act(1, `${dot('b')}Desbloquear a opção ${li + 1} da busca (paga-se em ${m2[1]} h)`, link('place') + '&mode=scavenge'); }
    }
    const c = get('d_cmds', null);
    if (c) { const out = c.out.filter(x => x.end > now); if (out.length) run(out.length + ' comando(s)', Math.min(...out.map(x => x.end)), link('overview')); }
    // Noite
    const w = W8, nq = nightQueue();
    if (preSleep) {
      if (nq.need) night(`Fila noturna: ${uImg('spear')} ${2 * nq.n} ${uImg('sword')} ${nq.n}${nq.n < nq.need ? ' <span class="warn">não chega</span>' : ''} <span class="mut">${RN[nq.fk].toLowerCase()} enche às ${clock(nq.fillAt)}</span>`, link('train'));
      const rwN = get('rewards', null); if (rwN && rwN.r.some(x => x > 0) && nq.need) night('Recompensas: deixa para depois de acordar, não cabem no armazém');
      if (!nq.need) night(`<span class="ok">O armazém aguenta até às ${w.e}h.</span>`);
    } else if (!w.inside && w.tS - now < 3 * 3600000) { const exc = r.map((x, k) => Math.round(x + p[k] * w.sec - cap)); if (exc.some(x => x > 0)) act(1, `${dot('b')}Antes de dormir, gasta ${exc.map((x, k) => x > 0 ? rIco(k) + fmt(x) : '').join(' ')}`, link('train')); }
    // Mercado
    const mk = marketAdvice();
    if (mk) act(1, `${dot('y')}Mercado: oferece ${rIco(mk.from)} ${fmt(mk.n)} por ${rIco(mk.to)} ${fmt(mk.n)} <span class="mut">${B[mk.nb.b][0]} ${mk.nb.L} ${hm(mk.saves)} mais cedo</span>`, link('market') + '&mode=own_offer');
    // Batedores em casa
    if (s && s.home) { const rcf = recommend().cfg, spH = s.home.spy || 0, spT = unitTot('spy') || 0; if (rcf.spy && spT >= rcf.spy && spH < rcf.spy) act(1, `${dot('y')}Batedores em casa: ${spH} de ${rcf.spy} <span class="mut">os outros estão fora</span>`, link('place') + '&mode=units'); }
    return rows.sort((a, b) => a.sev - b.sev);
  }
  // Outras aldeias: o que se sabe da última vez que lá estiveste (sem pedir nada ao servidor)
  function otherVillages() {
    const now = Date.now();
    return Object.entries(myVillages()).filter(([id]) => +id !== +vid).map(([id, v]) => {
      const m = getOf(id, 'd_main', null), s = getOf(id, 'd_scav', null), todo = [];
      if (m && !(m.qEnd > now)) todo.push('obras paradas');
      if (s && s.opts && s.opts.some(o => !o.locked && !(o.ret && o.ret > now))) todo.push('busca livre');
      return { id, name: v.name, x: v.x, y: v.y, todo, known: !!(m || s) };
    }).sort((a, b) => b.todo.length - a.todo.length);
  }
  function renderAgora() {
    const rows = rowsAgora(), acts = rows.filter(r => r.sev <= 1), runs = rows.filter(r => r.sev === 4).sort((a, b) => a.end - b.end), last = getG('tbp_last_' + vid, 0);
    const noData = !get('d_main', null) && !get('d_scav', null), sit = situation(), now = Date.now();
    const ST = ['Segura', 'Atenção', 'Em risco'], SI = ['<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>', '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>', '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="M12 8v5M12 16h.01"/>'];
    const state = `<div class="tbp-state s${sit.level}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${SI[sit.level]}</svg><b>${ST[sit.level]}</b><span>${esc(sit.reasons.slice(0, 2).join(' · ') || 'sem ataques nem vizinhos perigosos à vista')}</span></div>`;
    const LV = ['Fake', 'Cavalaria', 'Provável real', 'Real'];
    let thr = '';
    sit.list.forEach(x => { thr += `<tr><td><b>${clock(x.end)}</b> <span class="mut">${cd(x.end)}</span><div class="mut">${[x.player ? esc(x.player) : '', x.d != null ? x.d.toFixed(1) + ' campos' : '', x.g ? esc(x.g[1]) : '', x.train > 1 ? `<b class="warn">comboio de ${x.train}</b>` : ''].filter(Boolean).join(' · ')}${x.lvl >= 2 ? ` · <a data-snipe="${x.end}">snipe</a>` : ''}</div></td><td class="tbp-inc"><button type="button" class="tbp-lv l${x.lvl}${x.mk ? ' on' : ''}" data-mark="${x.id}" title="Toca para corrigir: Real, Fake ou automático">${LV[x.lvl]}</button></td></tr>`; });
    if (sit.away) thr += `<tr><td colspan="2"><a href="${INC_URL()}">${sit.away} ${sit.away > 1 ? 'ataques' : 'ataque'} a outras aldeias tuas</a></td></tr>`;
    if (sit.unread) thr += `<tr><td colspan="2"><a href="${INC_URL()}">${sit.unread} ataque(s) ainda por ler: abre a lista</a></td></tr>`;
    if (sit.late.length) thr += `<tr><td colspan="2" class="warn">Em busca até às ${clock(Math.max(...sit.late.map(o => o.ret)))}, depois do ataque das ${clock(sit.first.end)}: ${Object.entries(sit.lateU).filter(([, n]) => n).map(([u, n]) => uImg(u) + ' ' + n).join(' ')} não defendem.</td></tr>`;
    sit.conq.forEach(c => { thr += `<tr><td colspan="2"><a href="${link('info_player')}&id=${c.byId}">${esc(c.by)}</a> <span class="mut">${fmt(c.byPts)} pts</span> conquistou <a href="${link('info_village')}&id=${c.id}">${c.x}|${c.y}</a> a ${c.d.toFixed(1)} campos, há ${Math.max(1, Math.round((now - c.t) / 3600000))} h</td></tr>`; });
    sit.threats.filter(t => !sit.conq.some(c => c.byId === t.id)).forEach(t => { thr += `<tr><td colspan="2"><a href="${link('info_player')}&id=${t.id}">${esc(t.name)}</a>${t.tag ? ' <span class="mut">[' + esc(t.tag) + ']</span>' : ''} · ${fmt(t.pts)} pts${t.grow ? ' <span class="mut">(+' + fmt(t.grow) + ' num dia)</span>' : ''} · a ${t.d.toFixed(1)} campos</td></tr>`; });
    if ((sit.conq.length || sit.threats.length) && sit.noTribe) thr += `<tr><td colspan="2" class="warn"><a href="${link('ally')}">Sem tribo: procura uma tribo ativa perto</a></td></tr>`;
    const threats = thr ? `<table class="vis"><tr><th colspan="2">Ameaças</th></tr>${thr}</table>` : '';
    const tri = accData() ? triage() : null, nxt = tri ? nextVillage(tri) : null;
    const ov = tri ? [] : otherVillages();
    const others = ov.length ? `<table class="vis"><tr><th colspan="2">Outras aldeias</th></tr>${ov.map(o => `<tr><td><a href="game.php?village=${o.id}&screen=overview">${esc(o.name)}</a> <span class="mut">${o.x}|${o.y}</span></td><td style="text-align:right" class="${o.todo.length ? 'warn' : 'mut'}">${o.todo.length ? o.todo.join(' · ') : o.known ? 'em ordem' : 'sem dados'}</td></tr>`).join('')}</table>` : '';
    const accLine = tri ? `<table class="vis"><tr><th>Conta</th></tr><tr><td>${tri.length ? `<b>${tri.length}</b> ${tri.length === 1 ? 'aldeia precisa' : 'aldeias precisam'} de ti${nxt ? ` · seguinte: <a href="${nxt.href}">${esc(nxt.v.name)}</a> <span class="mut">${nxt.why[0].txt}</span>` : ''} <a data-nav="conta">ver</a>` : '<span class="ok">Todas as aldeias em ordem.</span>'}</td></tr></table>` : '';
    const mapNote = sit.map ? '' : `<p class="mut">Vizinhança ainda não analisada. <a data-nav="mapa">Analisar</a></p>`;
    const nights = rows.filter(r => r.sev === 2), W9 = wakeWindow();
    const nightT = nights.length ? `<table class="vis"><tr><th>Antes de dormir <span class="mut">${W9.s}h às ${W9.e}h</span></th></tr>${nights.map(r => `<tr><td>${dot('b')}${r.html}</td></tr>`).join('')}</table>` : '';
    return state + threats + nightT + `<table class="vis"><tr><th>Fazer agora</th></tr>${acts.length ? acts.map(r => `<tr><td>${r.html}</td></tr>`).join('') : `<tr><td class="ok">${noData ? 'Sem dados ainda: carrega em Atualizar.' : 'Nada por fazer.'}</td></tr>`}</table>
${runs.length ? `<table class="vis"><tr><th colspan="2">A decorrer</th></tr>${runs.map(r => `<tr><td>${r.href ? `<a href="${r.href}">${esc(r.label)}</a>` : esc(r.label)}</td><td style="text-align:right;white-space:nowrap">${cd(r.end)} <span class="mut">${clock(r.end)}</span></td></tr>`).join('')}</table>` : ''}
${accLine}${others}
<div class="mut" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">Atualizado ${last ? clock(last) : 'nunca'} <button class="btn" id="tbp-ref" style="padding:1px 6px">Atualizar</button>
<details style="display:inline"><summary>Opções</summary><label><input type="checkbox" id="tbp-auto" ${getG('tbp_auto', true) ? 'checked' : ''}> ler as páginas sozinho; no máximo a cada</label> <select id="tbp-every">${[5, 10, 15, 30].map(x => `<option value="${x}" ${x === getG('tbp_every', 15) ? 'selected' : ''}>${x} min</option>`).join('')}</select><div style="margin-top:6px"><button class="btn" id="tbp-diag" type="button">Copiar esta página para diagnóstico</button> <span class="mut">sem dados de sessão</span></div></details></div>${mapNote}`;
  }

  // Desbloquear opção de busca: custo, ganho e retorno
  function unlockInfo(s, i) {
    const o = s.opts[i]; if (!o.unlock) return '<span class="mut">bloqueada</span>';
    if (s.opts.slice(0, i).some(x => x.locked)) return '<span class="mut">bloqueada (desbloqueia antes a anterior)</span>';
    const now = Date.now(), all = {};
    only(['spear', 'sword', 'axe', 'archer', 'heavy', 'knight']).forEach(u => { all[u] = (s.home[u] || 0) + s.opts.reduce((a, x) => a + (x.ret && x.ret > now && x.units ? (x.units[u] || 0) : 0), 0); });
    const cur = s.opts.map((x, k) => x.locked ? -1 : k).filter(k => k >= 0), c = { d1: 0.45, d2: 1800, d3: 0.8001 };
    const p1 = scavPlan(all, cur, c, 'max', 0), p2 = scavPlan(all, [...cur, i], c, 'max', 0);
    const gain = (p2 ? p2.perH : 0) - (p1 ? p1.perH : 0), tot = o.unlock.c.reduce((a, b) => a + b, 0), pay = gain > 0 ? tot / gain : Infinity;
    const cost = o.unlock.c.map((x, k) => RN[k] + ' ' + fmt(x)).join(', ') + ' · demora ' + hm(o.unlock.dur);
    return `<span title="${esc(cost)}">bloqueada · ${gain > 0 ? 'ganho +' + fmt(gain) + '/h, paga-se em ' + (pay < 48 ? hm(pay * 3600) : (pay / 24).toFixed(1).replace('.', ',') + ' dias') : 'ainda não compensa'}</span>`;
  }

