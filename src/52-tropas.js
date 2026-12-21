  // ---------- Separador Tropas ----------
  function renderTropas() {
    const s = get('d_scav', null), now = Date.now();
    const units = only(['spear', 'sword', 'axe', 'archer', 'spy', 'light', 'marcher', 'heavy', 'knight']);
    const inScav = u => s ? s.opts.reduce((a, o) => a + (o.ret && o.ret > now && o.units ? (o.units[u] || 0) : 0), 0) : 0;
    let h = `<table class="vis"><tr><th><a href="${link('place')}&mode=units">Unidade</a></th><th>Em casa</th><th>Busca</th><th>Fora</th><th>Total</th></tr>`;
    units.forEach(u => { const home = s ? s.home[u] || 0 : null, tot = unitTot(u), b = inScav(u); if (!tot && !home && !b) return; const fora = tot != null && home != null ? Math.max(0, tot - home - b) : null; h += `<tr><td><a href="${link(U[u][4])}">${uImg(u)} ${U[u][0]}</a></td><td>${home == null ? '?' : fmt(home)}</td><td>${fmt(b)}</td><td>${fora == null ? '?' : fmt(fora)}</td><td>${tot == null ? '?' : fmt(tot)}</td></tr>`; });
    h += '</table>';
    if (s) h += `<table class="vis"><tr><th colspan="2"><a href="${link('place')}&mode=scavenge">Busca minuciosa</a></th></tr>` + s.opts.map((o, i) => `<tr><td><b>${i + 1}</b> <span class="mut">${LF[i] * 100}%</span></td><td>${o.locked ? (o.unlockT && o.unlockT > now ? 'a desbloquear, pronta em ' + cd(o.unlockT) : unlockInfo(s, i)) : o.ret && o.ret > now ? 'volta em ' + cd(o.ret) + ' <span class="mut">(' + clock(o.ret) + ')</span>' : '<span class="warn">livre</span>'}</td></tr>`).join('') + '</table>';
    return h;
  }

