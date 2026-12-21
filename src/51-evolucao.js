  // ---------- Separador Evolução (indicadores) ----------
  function scavPotential() {
    const s = get('d_scav', null); if (!s) return null;
    const now = Date.now(), all = {};
    only(['spear', 'sword', 'axe', 'archer', 'heavy', 'knight']).forEach(u => { all[u] = (s.home[u] || 0) + s.opts.reduce((a, o) => a + (o.ret && o.ret > now && o.units ? (o.units[u] || 0) : 0), 0); });
    const free = s.opts.map((o, i) => o.locked ? -1 : i).filter(i => i >= 0);
    const p = scavPlan(all, free, { d1: 0.45, d2: 1800, d3: 0.8001 }, 'max', 0);
    return p ? p.perH : 0;
  }
  function renderEvol() {
    const r = res(), p = prod().map(x => x * 3600), mines = p.reduce((a, b) => a + b, 0), sp = scavPotential(), now = Date.now();
    const s = get('d_scav', null), rw = get('rewards', null), rr = rw ? rw.r : [0, 0, 0];
    const rows = [];
    const add = (name, val, sev, tip, href) => rows.push(`<tr><td>${dot(sev)}${href ? `<a href="${href}">${name}</a>` : name}${tip ? `<br><span class="mut">${tip}</span>` : ''}</td><td style="text-align:right"><b>${val}</b></td></tr>`);
    // Economia
    const inc = mines + (sp || 0);
    add('Rendimento por hora', fmt(inc), 'b', `minas ${fmt(mines)} + busca ${sp == null ? '?' : fmt(sp)}`, link('overview'));

    const pk = p.indexOf(Math.min(...p)); add('Recurso que trava', RN[pk], 'b', `${fmt(p[pk])}/h; o mais forte ${fmt(Math.max(...p))}/h`, link('main'));
    const popPct = +V.pop_max > 0 ? +V.pop / +V.pop_max * 100 : 0; add('População usada', Math.round(popPct) + '%', popPct > 95 ? 'r' : popPct > 85 ? 'y' : 'g', `${fmt(+V.pop_max - +V.pop)} livres`, link('farm'));
    // Defesa (tropas em casa)
    if (s) {
      const h = s.home, dg = Object.keys(DEF).reduce((a, u) => a + (h[u] || 0) * DEF[u][0], 0), dc = Object.keys(DEF).reduce((a, u) => a + (h[u] || 0) * DEF[u][1], 0);
      add('Defesa em casa (geral / cavalaria)', fmt(dg) + ' / ' + fmt(dc), dg < 2000 ? 'r' : dg < 10000 ? 'y' : 'g', `muralha ${+V.buildings.wall || 0} · sem as tropas em busca`, link('wall'));
      
      
    }
    // Pontos
    const pid = gd.player.id, hist = getG('tbp_pts_' + pid, []), pts = +gd.player.points;
    if (!hist.length || now - hist[hist.length - 1][0] > 3 * 3600000) { hist.push([now, pts]); while (hist.length > 40) hist.shift(); setG('tbp_pts_' + pid, hist); }
    const old = hist.find(x => now - x[0] >= 20 * 3600000 && now - x[0] <= 72 * 3600000);
    const day = old ? (pts - old[1]) / ((now - old[0]) / 86400000) : null;
    // Vizinhos: só jogadores (as bárbaras não entram). A média engana (muitos pequenos, poucos grandes):
    // mediana de todos no raio e os mais fortes. Mapas guardados por versões antigas só têm os 15 mais próximos
    const mp = get('map', null), ps = mp && isObj(mp.ptsStats) && isNum(mp.ptsStats.med) ? mp.ptsStats : null;
    const near15 = mp && Array.isArray(mp.players) ? mp.players.filter(x => isObj(x) && isNum(x.pts)) : [];
    const med = ps ? ps.med : near15.length ? (s => s[Math.floor((s.length - 1) / 2)])(near15.map(x => x.pts).sort((a, b) => a - b)) : null;
    const top = (ps && Array.isArray(ps.top) ? ps.top : [...near15].sort((a, b) => b.pts - a.pts).slice(0, 3)).filter(x => isObj(x) && isNum(x.pts));
    const vizTxt = med == null ? '' : `vizinhos${ps ? ' (' + fmt(ps.n) + ' no raio)' : ''}: mediana ${fmt(Math.round(med))}${top.length ? ' · mais fortes ' + top.map(x => esc(String(x.name || '?')) + ' ' + fmt(x.pts)).join(', ') : ''}`;
    add('Pontos', fmt(pts) + (day != null ? ` (+${fmt(day)}/dia)` : ''), med && pts < med * 0.5 ? 'y' : top.length && top[0].pts > pts * 5 ? 'y' : 'g', vizTxt, link('ranking'));
    return `<table class="vis tbp-ev"><tr><th>Indicador</th><th style="text-align:right">Valor</th></tr>${rows.join('')}</table>` + renderNobre();
  }

