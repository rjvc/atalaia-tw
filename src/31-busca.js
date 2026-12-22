  // ================= Busca: divisão ótima =================
  function scavConst(html) {
    const f = k => { const m = html.match(new RegExp('"' + k + '"\\s*:\\s*([\\d.]+)')); return m ? +m[1] : null; };
    return { d1: f('duration_exponent') || 0.45, d2: f('duration_initial_seconds') ?? 1800, d3: f('duration_factor') || 0.8 };
  }
  // O jogo só aceita uma busca com 10 ou mais de população: opções abaixo disso saem do plano (as tropas vão para as outras)
  const SCAV_MIN_POP = 10;
  // Duração (s) de uma busca com estas tropas na opção i (0 a 3), pela fórmula do jogo
  const scavDur = (units, i, c) => { const ci = scavU().reduce((a, u) => a + (units[u] || 0) * U[u][3], 0), R = Math.floor(ci * LF[i]); return ci ? ((R * R * 100) ** c.d1 + c.d2) * c.d3 : 0; };
  // Depois de um envio aceite pelo jogo: as tropas saem de casa e a opção fica ocupada, sem pedir a página outra vez.
  // reqs: [{ i: opção 0 a 3, units }]. Devolve os dados novos da busca, ou null.
  function scavAfterSend(d, reqs, c, now) {
    if (!d || !Array.isArray(d.opts) || !d.home || !reqs.length) return null;
    const n = { t: now, opts: d.opts.map(o => Object.assign({}, o)), home: Object.assign({}, d.home), loc: 1 };
    reqs.forEach(({ i, units }) => {
      const o = n.opts[i]; if (!o) return;
      o.units = Object.assign({}, units); o.ret = now + Math.round(scavDur(units, i, c)) * 1000;
      Object.keys(units).forEach(u => { n.home[u] = Math.max(0, (n.home[u] || 0) - (units[u] || 0)); });
    });
    return n;
  }
  // Configuração da calculadora (que tropas vão na busca), a mesma no Resumo e na página da busca
  const SCAV_CFG0 = () => ({ mode: 'max', h: 8, use: { spear: 1, sword: 1, axe: 1, archer: 1, light: 0, marcher: 0, heavy: 1, knight: 1 } });
  // Tropas em casa que iriam mesmo numa busca (as marcadas na calculadora; leves só se withLc) e se o jogo aceita:
  // pelo menos uma opção livre com 10 ou mais de população. É isto que o Resumo mostra, nada mais.
  function scavReady(home, free, withLc) {
    const use = getG('tbp_scav_cfg', SCAV_CFG0()).use || {}, h = {};
    scavU().forEach(u => { if ((home[u] || 0) > 0 && (u === 'light' ? withLc || use.light : use[u] !== 0)) h[u] = home[u]; });
    const p = free.length ? scavPlan(h, free, { d1: 0.45, d2: 1800, d3: 0.8 }, 'max', 8) : null;
    return { units: h, pop: scavPop(h), ok: !!(p && p.out.some(o => o.R > 0 && scavPop(o.units) >= SCAV_MIN_POP)) };
  }
  const scavPop = units => scavU().reduce((a, u) => a + (units[u] || 0) * U[u][2], 0);
  function scavPlan(home, free, c, modeS, targetH) {
    if (scavPop(home) < SCAV_MIN_POP) return null;
    for (let f = free.slice(); f.length; ) {
      const p = scavPlan0(home, f, c, modeS, targetH); if (!p) return null;
      const bad = p.out.filter(o => o.R > 0 && scavPop(o.units) < SCAV_MIN_POP);
      if (!bad.length) { p.out.forEach(o => { if (o.R > 0 && scavPop(o.units) < SCAV_MIN_POP) { o.R = 0; o.t = 0; } }); return p; }
      // tira a opção com menos população e volta a dividir pelas restantes
      const worst = bad.sort((a, b) => scavPop(a.units) - scavPop(b.units))[0].i; f = f.filter(i => i !== worst);
    }
    return null;
  }
  function scavPlan0(home, free, c, modeS, targetH) {
    const { d1, d2, d3 } = c, dur = R => ((R * R * 100) ** d1 + d2) * d3, Rof = T => Math.sqrt(Math.max(0, T / d3 - d2) ** (1 / d1) / 100);
    const C = scavU().reduce((a, u) => a + (home[u] || 0) * U[u][3], 0);
    if (!C || !free.length) return null;
    const desc = [...free].sort((a, b) => LF[b] - LF[a]);
    const fill = T => { const R = Rof(T); let rem = C; const cap = {}; desc.forEach(i => { cap[i] = Math.min(rem, R / LF[i]); rem -= cap[i]; }); return cap; };
    const tMin = Math.ceil(d2 * d3) + 60; let cap;
    if (modeS === 'alvo') cap = fill(Math.max(tMin, targetH * 3600));
    else { let best = -1; for (let T = tMin; T <= 43200; T += 30) { const cc = fill(T); let loot = 0, mx = 0; free.forEach(i => { if (cc[i] > 0) { loot += cc[i] * LF[i]; mx = Math.max(mx, dur(cc[i] * LF[i])); } }); if (mx && loot / mx > best) { best = loot / mx; cap = cc; } } }
    const all = free.reduce((a, i) => a + cap[i] * LF[i], 0); free.forEach(i => { if (cap[i] * LF[i] < 0.05 * all) cap[i] = 0; });
    const al = {}; free.forEach(i => { al[i] = {}; scavU().forEach(u => al[i][u] = Math.floor((home[u] || 0) * cap[i] / C)); });
    if (modeS !== 'alvo') { const last = desc.filter(i => cap[i] > 0).pop(); scavU().forEach(u => { const used = free.reduce((a, i) => a + al[i][u], 0); al[last][u] += (home[u] || 0) - used; }); }
    let tot = 0, mx = 0;
    const out = free.map(i => { const ci = scavU().reduce((a, u) => a + al[i][u] * U[u][3], 0), R = Math.floor(ci * LF[i]), t = ci ? dur(R) : 0; tot += R; mx = Math.max(mx, t); return { i, units: al[i], R, t }; });
    return { out, tot, mx, perH: mx ? tot / mx * 3600 : 0 };
  }

