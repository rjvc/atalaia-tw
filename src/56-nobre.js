  // ---------- Nobre: caminho até ao primeiro nobre e alvos ----------
  Object.assign(EN, {
    'madeira +100%': 'wood +100%',
    'argila +100%': 'clay +100%',
    'ferro +100%': 'iron +100%',
    'população +10%': 'population +10%',
    'quartel rápido': 'fast barracks',
    'estábulo rápido': 'fast stable',
    'oficina rápida': 'fast workshop',
    'recursos +30%': 'resources +30%',
    'armazém e mercadores': 'warehouse and merchants',
    'feito': 'done',
    'Academia': 'Academy',
    'o nobre paga {0} de uma vez': 'the nobleman costs {0} at once',
    'Pacote de recursos': 'Resource package',
    'confirma o custo no jogo': 'check the cost in the game',
    'Moeda de ouro': 'Gold coin',
    'Nobre': 'Nobleman',
    '{0} de população': '{0} population',
    'Caminho até ao 1.º nobre': 'Path to the 1st nobleman',
    '{0} dias': '{0} days',
    '<b>{0}</b> só com as minas · falta {1} · trava: <b>{2}</b>': '<b>{0}</b> with mines only · missing {1} · bottleneck: <b>{2}</b>',
    '(requisitos clássicos; confirma no jogo)': '(classic requirements; check in the game)',
    'Alvos de conquista: analisa a vizinhança em <a data-nav="mapa">Vizinhos</a>.': 'Conquest targets: scan the neighbourhood in <a data-nav="mapa">Neighbours</a>.',
    'Sem alvos bons no raio de {0} campos.': 'No good targets within {0} fields.',
    'Alvos de conquista': 'Conquest targets',
    'pts': 'pts',
    'bárbara': 'barbarian',
    'inativo: {0}': 'inactive: {0}',
    'bónus': 'bonus',
    '{0} campos': '{0} fields',
    'nobre {0}': 'nobleman {0}',
    'Inativos: espia antes, podem ter tropas.': 'Inactive: scout first, they may have troops.',
    'Bárbaras: limpa com leves antes do comboio.': 'Barbarians: clear with light cavalry before the train.'
  });
  // Antes da Academia: o que falta construir, o armazém que aguenta o nobre e o recurso que trava.
  // Com Academia: moeda e nobre. Em ambos: as melhores aldeias a conquistar perto.
  const BN = { 1: T('madeira +100%'), 2: T('argila +100%'), 3: T('ferro +100%'), 4: T('população +10%'), 5: T('quartel rápido'), 6: T('estábulo rápido'), 7: T('oficina rápida'), 8: T('recursos +30%'), 9: T('armazém e mercadores') };
  const NOBLE_COST = U.snob[1];
  const storageCap = L => Math.round(1000 * 1.2294934 ** (L - 1));
  function renderNobre() {
    const q = get('queue', {}), lv = b => Math.max(+(V.buildings[b] || 0), q[b] || 0), now = Date.now();
    const r = res(), p = prod().map(x => x * 3600), rw = get('rewards', null), rr = rw ? rw.r : [0, 0, 0];
    const have = r.map((x, k) => x + rr[k]), rows = [], need = [0, 0, 0];
    const addCost = c => c.forEach((x, k) => { need[k] += x; });
    const hasAcad = +(V.buildings.snob || 0) > 0;
    const maxCost = Math.max(...NOBLE_COST, ...WORLD.coin);
    let Ls = 1; while (storageCap(Ls) < maxCost && Ls < 30) Ls++;
    if (!hasAcad) {
      [['main', 20], ['smith', 20], ['market', 10]].forEach(([b, to]) => {
        const cur = lv(b); if (cur >= to) { rows.push([`${bName(b)} ${to}`, `<span class="ok">${T('feito')}</span>`]); return; }
        const c = [0, 0, 0]; for (let L = cur + 1; L <= to; L++) cost(b, L).forEach((x, k) => { c[k] += x; }); addCost(c);
        rows.push([`${bName(b)} ${cur} → ${to}`, c.map((x, k) => rIco(k) + fmt(x)).join(' ')]);
      });
      addCost(B.snob ? cost('snob', 1) : [15000, 25000, 10000]);
      rows.push([`${B.snob ? bName('snob') : T('Academia')} 1`, (B.snob ? cost('snob', 1) : [15000, 25000, 10000]).map((x, k) => rIco(k) + fmt(x)).join(' ')]);
    }
    if (lv('storage') < Ls) { const c = [0, 0, 0]; for (let L = lv('storage') + 1; L <= Ls; L++) cost('storage', L).forEach((x, k) => { c[k] += x; }); addCost(c); rows.push([`${bName('storage')} ${lv('storage')} → ${Ls} <span class="mut">${T('o nobre paga {0} de uma vez', fmt(maxCost))}</span>`, c.map((x, k) => rIco(k) + fmt(x)).join(' ')]); }
    addCost(WORLD.coin); rows.push([WORLD.gold === 0 ? `${T('Pacote de recursos')} <span class="mut">${T('confirma o custo no jogo')}</span>` : T('Moeda de ouro'), WORLD.coin.map((x, k) => rIco(k) + fmt(x)).join(' ')]);
    addCost(NOBLE_COST); rows.push([`${T('Nobre')} <span class="mut">${T('{0} de população', fmt(100))}</span>`, NOBLE_COST.map((x, k) => rIco(k) + fmt(x)).join(' ')]);
    const rem = need.map((x, k) => Math.max(0, x - have[k])), etaK = rem.map((x, k) => p[k] ? x / p[k] : Infinity), slow = etaK.indexOf(Math.max(...etaK)), eta = Math.max(...etaK);
    let h = `<table class="vis"><tr><th colspan="2">${hasAcad ? T('Nobre') : T('Caminho até ao 1.º nobre')}</th></tr>${rows.map(([a, b]) => `<tr><td>${a}</td><td style="text-align:right;white-space:nowrap">${b}</td></tr>`).join('')}`;
    h += `<tr><td colspan="2">${T('<b>{0}</b> só com as minas · falta {1} · trava: <b>{2}</b>', isFinite(eta) ? T('{0} dias', LANG === 'en' ? (eta / 24).toFixed(1) : (eta / 24).toFixed(1).replace('.', ',')) : '?', rem.map((x, k) => rIco(k) + fmt(x)).join(' '), RN[slow])}${!hasAcad ? ` <span class="mut">${T('(requisitos clássicos; confirma no jogo)')}</span>` : ''}</td></tr></table>`;
    // Alvos
    const m = get('map', null), t = m && Array.isArray(m.targets) ? m.targets : null;
    if (!t) h += `<p class="mut">${T('Alvos de conquista: analisa a vizinhança em <a data-nav="mapa">Vizinhos</a>.')}</p>`;
    else if (!t.length) h += `<p class="mut">${T('Sem alvos bons no raio de {0} campos.', m.R)}</p>`;
    else h += `<table class="vis"><tr><th colspan="2">${T('Alvos de conquista')}</th></tr>${t.slice(0, 6).map(v => `<tr><td><a href="${link('info_village')}&id=${v.id}">${v.x}|${v.y}</a> <b>${fmt(v.p)}</b> ${T('pts')}<div class="mut">${v.kind === 'barb' ? T('bárbara') : T('inativo: {0}', esc(v.owner))}${v.b ? ' · ' + (BN[v.b] || T('bónus')) : ''}</div></td><td style="text-align:right;white-space:nowrap">${T('{0} campos', v.d.toFixed(1))}<div class="mut">${T('nobre {0}', hm(v.h * 3600))}</div></td></tr>`).join('')}<tr><td colspan="2" class="mut">${t.some(v => v.kind === 'inativo') ? T('Inativos: espia antes, podem ter tropas.') + ' ' : ''}${T('Bárbaras: limpa com leves antes do comboio.')}</td></tr></table>`;
    return h;
  }

