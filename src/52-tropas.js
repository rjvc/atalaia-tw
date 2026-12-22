  Object.assign(EN, {
    'Unidade': 'Unit', 'Em casa': 'At home', 'Busca': 'Scavenge', 'Fora': 'Away', 'Total': 'Total', 'Busca minuciosa': 'Scavenging',
    'a desbloquear, pronta em {0}': 'unlocking, ready in {0}', 'volta em {0} <span class="mut">({1})</span>': 'back in {0} <span class="mut">({1})</span>', 'livre': 'free'
  });
  // ---------- Separador Tropas ----------
  function renderTropas() {
    const s = get('d_scav', null), now = Date.now();
    const units = only(['spear', 'sword', 'axe', 'archer', 'spy', 'light', 'marcher', 'heavy', 'knight']);
    const inScav = u => s ? s.opts.reduce((a, o) => a + (o.ret && o.ret > now && o.units ? (o.units[u] || 0) : 0), 0) : 0;
    let h = `<table class="vis"><tr><th><a href="${link('place')}&mode=units">${T('Unidade')}</a></th><th>${T('Em casa')}</th><th>${T('Busca')}</th><th>${T('Fora')}</th><th>${T('Total')}</th></tr>`;
    units.forEach(u => { const home = s ? s.home[u] || 0 : null, tot = unitTot(u), b = inScav(u); if (!tot && !home && !b) return; const fora = tot != null && home != null ? Math.max(0, tot - home - b) : null; h += `<tr><td><a href="${link(U[u][4])}">${uImg(u)} ${uName(u)}</a></td><td>${home == null ? '?' : fmt(home)}</td><td>${fmt(b)}</td><td>${fora == null ? '?' : fmt(fora)}</td><td>${tot == null ? '?' : fmt(tot)}</td></tr>`; });
    h += '</table>';
    if (s) h += `<table class="vis"><tr><th colspan="2"><a href="${link('place')}&mode=scavenge">${T('Busca minuciosa')}</a></th></tr>` + s.opts.map((o, i) => `<tr><td><b>${i + 1}</b> <span class="mut">${LF[i] * 100}%</span></td><td>${o.locked ? (o.unlockT && o.unlockT > now ? T('a desbloquear, pronta em {0}', cd(o.unlockT)) : unlockInfo(s, i)) : o.ret && o.ret > now ? T('volta em {0} <span class="mut">({1})</span>', cd(o.ret), clock(o.ret)) : '<span class="warn">' + T('livre') + '</span>'}</td></tr>`).join('') + '</table>';
    return h;
  }

