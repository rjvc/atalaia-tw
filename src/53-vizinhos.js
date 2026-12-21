  // ---------- Separador Mapa ----------
  function renderMapa() {
    const m = get('map', null);
    let h = `<div>Raio <input type="number" id="tbp-mr" value="${m ? m.R : 15}" min="5" max="30" style="width:46px"> campos <button class="btn" id="tbp-mgo">${m ? 'Reanalisar' : 'Analisar'}</button></div>`;
    if (!m) return h + '<p class="mut">Ainda sem análise.</p>';
    if (m.ring.length) h += `<table class="vis"><tr><th><a href="${link('map')}">Bárbaras</a></th><th>Quantas</th><th>Pontos médios</th></tr>${m.ring.map(r => `<tr><td>até ${r[0]} campos</td><td>${r[1]}</td><td>${fmt(r[2])}</td></tr>`).join('')}</table>`;
    if (m.players.length) h += `<table class="vis"><tr><th>Jogador</th><th>Pontos</th><th>Dist.</th><th>Estado</th></tr>${m.players.map(p => {
      const st = p.grow === 0 ? '<span class="ok">Inativo?</span>' : p.pts >= Math.max(3 * m.myPts, 3000) && p.d <= 15 ? '<span class="warn">Ameaça</span>' : p.pts < m.myPts / 2 ? '<span class="mut">Mais fraco</span>' : '';
      return `<tr><td><a href="${link('info_player')}&id=${p.id}">${esc(p.name)}</a>${p.tag ? ' <span class="mut">[' + esc(p.tag) + ']</span>' : ''}</td><td>${fmt(p.pts)}${p.grow ? ' <span class="mut">+' + fmt(p.grow) + '</span>' : ''}</td><td><a href="${link('map')}&x=${p.x}&y=${p.y}">${p.d.toFixed(1)}</a></td><td>${st}</td></tr>`;
    }).join('')}</table>`;
    if (m.tribes.length) h += `<table class="vis"><tr><th colspan="3">Tribos (${m.nPlayers} jogadores no raio)</th></tr>${m.tribes.length ? m.tribes.map(t => `<tr><td><a href="${link('info_ally')}&id=${esc(t.id)}">[${esc(t.tag)}]</a></td><td>${t.n} jogadores</td><td>${fmt(t.pts)} pts</td></tr>`).join('') : '<tr><td class="mut">Nenhuma tribo no raio.</td></tr>'}</table>`;
    return h;
  }

