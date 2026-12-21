  // ---------- Nobre: caminho até ao primeiro nobre e alvos ----------
  // Antes da Academia: o que falta construir, o armazém que aguenta o nobre e o recurso que trava.
  // Com Academia: moeda e nobre. Em ambos: as melhores aldeias a conquistar perto.
  const BN = { 1: 'madeira +100%', 2: 'argila +100%', 3: 'ferro +100%', 4: 'população +10%', 5: 'quartel rápido', 6: 'estábulo rápido', 7: 'oficina rápida', 8: 'recursos +30%', 9: 'armazém e mercadores' };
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
        const cur = lv(b); if (cur >= to) { rows.push([`${B[b][0]} ${to}`, '<span class="ok">feito</span>']); return; }
        const c = [0, 0, 0]; for (let L = cur + 1; L <= to; L++) cost(b, L).forEach((x, k) => { c[k] += x; }); addCost(c);
        rows.push([`${B[b][0]} ${cur} → ${to}`, c.map((x, k) => rIco(k) + fmt(x)).join(' ')]);
      });
      addCost(B.snob ? cost('snob', 1) : [15000, 25000, 10000]);
      rows.push([`${B.snob ? B.snob[0] : 'Academia'} 1`, (B.snob ? cost('snob', 1) : [15000, 25000, 10000]).map((x, k) => rIco(k) + fmt(x)).join(' ')]);
    }
    if (lv('storage') < Ls) { const c = [0, 0, 0]; for (let L = lv('storage') + 1; L <= Ls; L++) cost('storage', L).forEach((x, k) => { c[k] += x; }); addCost(c); rows.push([`${B.storage[0]} ${lv('storage')} → ${Ls} <span class="mut">o nobre paga ${fmt(maxCost)} de uma vez</span>`, c.map((x, k) => rIco(k) + fmt(x)).join(' ')]); }
    addCost(WORLD.coin); rows.push([WORLD.gold === 0 ? 'Pacote de recursos <span class="mut">confirma o custo no jogo</span>' : 'Moeda de ouro', WORLD.coin.map((x, k) => rIco(k) + fmt(x)).join(' ')]);
    addCost(NOBLE_COST); rows.push([`Nobre <span class="mut">${fmt(100)} de população</span>`, NOBLE_COST.map((x, k) => rIco(k) + fmt(x)).join(' ')]);
    const rem = need.map((x, k) => Math.max(0, x - have[k])), etaK = rem.map((x, k) => p[k] ? x / p[k] : Infinity), slow = etaK.indexOf(Math.max(...etaK)), eta = Math.max(...etaK);
    let h = `<table class="vis"><tr><th colspan="2">${hasAcad ? 'Nobre' : 'Caminho até ao 1.º nobre'}</th></tr>${rows.map(([a, b]) => `<tr><td>${a}</td><td style="text-align:right;white-space:nowrap">${b}</td></tr>`).join('')}`;
    h += `<tr><td colspan="2"><b>${isFinite(eta) ? (eta / 24).toFixed(1).replace('.', ',') + ' dias' : '?'}</b> só com as minas · falta ${rem.map((x, k) => rIco(k) + fmt(x)).join(' ')} · trava: <b>${RN[slow]}</b>${!hasAcad ? ' <span class="mut">(requisitos clássicos; confirma no jogo)</span>' : ''}</td></tr></table>`;
    // Alvos
    const m = get('map', null), t = m && Array.isArray(m.targets) ? m.targets : null;
    if (!t) h += `<p class="mut">Alvos de conquista: analisa a vizinhança em <a data-nav="mapa">Vizinhos</a>.</p>`;
    else if (!t.length) h += `<p class="mut">Sem alvos bons no raio de ${m.R} campos.</p>`;
    else h += `<table class="vis"><tr><th colspan="2">Alvos de conquista</th></tr>${t.slice(0, 6).map(v => `<tr><td><a href="${link('info_village')}&id=${v.id}">${v.x}|${v.y}</a> <b>${fmt(v.p)}</b> pts<div class="mut">${v.kind === 'barb' ? 'bárbara' : 'inativo: ' + esc(v.owner)}${v.b ? ' · ' + (BN[v.b] || 'bónus') : ''}</div></td><td style="text-align:right;white-space:nowrap">${v.d.toFixed(1)} campos<div class="mut">nobre ${hm(v.h * 3600)}</div></td></tr>`).join('')}<tr><td colspan="2" class="mut">${t.some(v => v.kind === 'inativo') ? 'Inativos: espia antes, podem ter tropas. ' : ''}Bárbaras: limpa com leves antes do comboio.</td></tr></table>`;
    return h;
  }

