  Object.assign(EN, {
    'Raio': 'Radius', 'campos': 'fields', 'Reanalisar': 'Rescan', 'Analisar': 'Scan', 'Ainda sem análise.': 'No scan yet.',
    'Bárbaras': 'Barbarians', 'Quantas': 'How many', 'Pontos médios': 'Average points', 'até {0} campos': 'up to {0} fields',
    'Jogador': 'Player', 'Pontos': 'Points', 'Dist.': 'Dist.', 'Estado': 'Status', 'Inativo?': 'Inactive?', 'Ameaça': 'Threat', 'Mais fraco': 'Weaker',
    'Tribos ({0} jogadores no raio)': 'Tribes ({0} players in radius)', '{0} jogadores': '{0} players', '{0} pts': '{0} pts', 'Nenhuma tribo no raio.': 'No tribe in radius.'
  });
  // ---------- Separador Mapa ----------
  function renderMapa() {
    const m = get('map', null);
    let h = `<div>${T('Raio')} <input type="number" id="tbp-mr" value="${m ? m.R : 15}" min="5" max="30" style="width:46px"> ${T('campos')} <button class="btn" id="tbp-mgo">${m ? T('Reanalisar') : T('Analisar')}</button></div>`;
    if (!m) return h + '<p class="mut">' + T('Ainda sem análise.') + '</p>';
    if (m.ring.length) h += `<table class="vis"><tr><th><a href="${link('map')}">${T('Bárbaras')}</a></th><th>${T('Quantas')}</th><th>${T('Pontos médios')}</th></tr>${m.ring.map(r => `<tr><td>${T('até {0} campos', r[0])}</td><td>${r[1]}</td><td>${fmt(r[2])}</td></tr>`).join('')}</table>`;
    if (m.players.length) h += `<table class="vis"><tr><th>${T('Jogador')}</th><th>${T('Pontos')}</th><th>${T('Dist.')}</th><th>${T('Estado')}</th></tr>${m.players.map(p => {
      const st = p.grow === 0 ? '<span class="ok">' + T('Inativo?') + '</span>' : p.pts >= Math.max(3 * m.myPts, 3000) && p.d <= 15 ? '<span class="warn">' + T('Ameaça') + '</span>' : p.pts < m.myPts / 2 ? '<span class="mut">' + T('Mais fraco') + '</span>' : '';
      return `<tr><td><a href="${link('info_player')}&id=${p.id}">${esc(p.name)}</a>${p.tag ? ' <span class="mut">[' + esc(p.tag) + ']</span>' : ''}</td><td>${fmt(p.pts)}${p.grow ? ' <span class="mut">+' + fmt(p.grow) + '</span>' : ''}</td><td><a href="${link('map')}&x=${p.x}&y=${p.y}">${p.d.toFixed(1)}</a></td><td>${st}</td></tr>`;
    }).join('')}</table>`;
    if (m.tribes.length) h += `<table class="vis"><tr><th colspan="3">${T('Tribos ({0} jogadores no raio)', m.nPlayers)}</th></tr>${m.tribes.length ? m.tribes.map(t => `<tr><td><a href="${link('info_ally')}&id=${esc(t.id)}">[${esc(t.tag)}]</a></td><td>${T('{0} jogadores', t.n)}</td><td>${T('{0} pts', fmt(t.pts))}</td></tr>`).join('') : '<tr><td class="mut">' + T('Nenhuma tribo no raio.') + '</td></tr>'}</table>`;
    return h;
  }

