  Object.assign(EN, {
    'Rendimento por hora': 'Income per hour', 'minas {0} + busca {1}': 'mines {0} + scavenging {1}',
    'Recurso que trava': 'Limiting resource', '{0}/h; o mais forte {1}/h': '{0}/h; strongest {1}/h',
    'População usada': 'Population used', '{0} livres': '{0} free',
    'Defesa em casa (geral / cavalaria)': 'Defence at home (general / cavalry)', 'muralha {0} · sem as tropas em busca': 'wall {0} · without troops out scavenging',
    'vizinhos{0}: mediana {1}{2}': 'neighbours{0}: median {1}{2}', ' ({0} no raio)': ' ({0} in radius)', ' · mais fortes {0}': ' · strongest {0}',
    'Pontos': 'Points', ' (+{0}/dia)': ' (+{0}/day)', 'Indicador': 'Indicator', 'Valor': 'Value'
  });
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
    add(T('Rendimento por hora'), fmt(inc), 'b', T('minas {0} + busca {1}', fmt(mines), sp == null ? '?' : fmt(sp)), link('overview'));

    const pk = p.indexOf(Math.min(...p)); add(T('Recurso que trava'), RN[pk], 'b', T('{0}/h; o mais forte {1}/h', fmt(p[pk]), fmt(Math.max(...p))), link('main'));
    const popPct = +V.pop_max > 0 ? +V.pop / +V.pop_max * 100 : 0; add(T('População usada'), Math.round(popPct) + '%', popPct > 95 ? 'r' : popPct > 85 ? 'y' : 'g', T('{0} livres', fmt(+V.pop_max - +V.pop)), link('farm'));
    // Defesa (tropas em casa)
    if (s) {
      const h = s.home, dg = Object.keys(DEF).reduce((a, u) => a + (h[u] || 0) * DEF[u][0], 0), dc = Object.keys(DEF).reduce((a, u) => a + (h[u] || 0) * DEF[u][1], 0);
      add(T('Defesa em casa (geral / cavalaria)'), fmt(dg) + ' / ' + fmt(dc), dg < 2000 ? 'r' : dg < 10000 ? 'y' : 'g', T('muralha {0} · sem as tropas em busca', +V.buildings.wall || 0), link('wall'));
      
      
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
    const vizTxt = med == null ? '' : T('vizinhos{0}: mediana {1}{2}', ps ? T(' ({0} no raio)', fmt(ps.n)) : '', fmt(Math.round(med)), top.length ? T(' · mais fortes {0}', top.map(x => esc(String(x.name || '?')) + ' ' + fmt(x.pts)).join(', ')) : '');
    add(T('Pontos'), fmt(pts) + (day != null ? T(' (+{0}/dia)', fmt(day)) : ''), med && pts < med * 0.5 ? 'y' : top.length && top[0].pts > pts * 5 ? 'y' : 'g', vizTxt, link('ranking'));
    return `<table class="vis tbp-ev"><tr><th>${T('Indicador')}</th><th style="text-align:right">${T('Valor')}</th></tr>${rows.join('')}</table>` + (loots().length ? renderLoot() : '') + renderNobre();
  }

