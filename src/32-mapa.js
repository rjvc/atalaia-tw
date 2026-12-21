  // ================= Mapa =================
  async function analyseMap(R) {
    const txt = async f => (await pfetch('/map/' + f)).text();
    const since = Math.floor(Date.now() / 1000) - 7 * 86400;
    const [vt, pt, at, cq] = await Promise.all([txt('village.txt'), txt('player.txt'), txt('ally.txt'), pfetch('/interface.php?func=get_conquer&since=' + since).then(r => r.text()).catch(() => '')]);
    const vxy = {}, pv = {};
    const dec = s => { try { return decodeURIComponent(String(s).replace(/\+/g, ' ')); } catch (e) { return s; } };
    const players = {}, allies = {};
    pt.split('\n').forEach(l => { const a = l.split(','); if (a.length > 4) players[a[0]] = { id: +a[0], name: dec(a[1]), ally: a[2], vil: +a[3], pts: +a[4] }; });
    at.split('\n').forEach(l => { const a = l.split(','); if (a.length > 3) allies[a[0]] = { tag: dec(a[2]), name: dec(a[1]) }; });
    const barbs = [], near = {}, bonus = [];
    vt.split('\n').forEach(l => {
      const a = l.split(','); if (a.length < 6) return;
      const x = +a[2], y = +a[3], d = dist([x, y], own); if (d > R) return;
      vxy[a[0]] = { x, y, d, p: +a[5] };
      if (a[4] === '0') { barbs.push({ id: +a[0], x, y, p: +a[5], d, b: +(a[6] || 0) }); if (a[6] && a[6] !== '0') bonus.push({ id: +a[0], x, y, p: +a[5], d, b: +a[6] }); }
      else if (+a[4] !== +gd.player.id) { (pv[a[4]] || (pv[a[4]] = [])).push({ id: +a[0], x, y, p: +a[5], d, b: +(a[6] || 0) }); const pl = near[a[4]] || (near[a[4]] = { id: +a[4], d: 99, n: 0, x, y }); pl.n++; if (d < pl.d) { pl.d = d; pl.x = x; pl.y = y; } }
    });
    // instantâneo para detetar inativos
    const snap = getG('tbp_snap', null), old = getG('tbp_snap_old', null), cur = {};
    Object.keys(near).forEach(id => { if (players[id]) cur[id] = players[id].pts; });
    if (!snap) setG('tbp_snap', { t: Date.now(), pts: cur });
    else if (Date.now() - snap.t > 20 * 3600000) { setG('tbp_snap_old', snap); setG('tbp_snap', { t: Date.now(), pts: cur }); }
    const ref = (old && Date.now() - old.t > 20 * 3600000) ? old : (snap && Date.now() - snap.t > 20 * 3600000 ? snap : null);
    const myPts = +gd.player.points;
    const pl = Object.values(near).map(n => { const p = players[n.id] || { name: '?', pts: 0, vil: 0, ally: '0' }; const was = ref && ref.pts[n.id]; return { ...n, name: p.name, pts: p.pts, vil: p.vil, tag: allies[p.ally] ? allies[p.ally].tag : '', ally: p.ally, grow: was != null ? p.pts - was : null }; }).sort((a, b) => a.d - b.d);
    const tribes = {}; pl.forEach(p => { if (p.ally === '0') return; const t = tribes[p.ally] || (tribes[p.ally] = { id: p.ally, tag: p.tag, n: 0, pts: 0 }); t.n++; t.pts += p.pts; });
    const m = {
      t: Date.now(), R, myPts, refAge: ref ? Date.now() - ref.t : null,
      ring: [5, 10, 15, 20].filter(r => r <= R).map(r => [r, barbs.filter(b => b.d <= r).length, Math.round(barbs.filter(b => b.d <= r).reduce((a, b) => a + b.p, 0) / (barbs.filter(b => b.d <= r).length || 1))]),
      big: [...barbs].sort((a, b) => b.p - a.p).slice(0, 6),
      bonus: bonus.sort((a, b) => a.d - b.d).slice(0, 8),
      players: pl.slice(0, 15), nPlayers: pl.length,
      // pontos de todos os jogadores no raio (sem bárbaras): mediana e os mais fortes, que são a ameaça real
      ptsStats: (() => { const s = pl.map(p => p.pts).sort((a, b) => a - b); if (!s.length) return null; const top = [...pl].sort((a, b) => b.pts - a.pts).slice(0, 3).map(p => ({ name: p.name, pts: p.pts, d: p.d })); return { n: s.length, med: s[Math.floor((s.length - 1) / 2)] + (s.length % 2 ? 0 : (s[s.length / 2] - s[s.length / 2 - 1]) / 2), top }; })(),
      tribes: Object.values(tribes).sort((a, b) => b.n - a.n).slice(0, 6),
      // conquistas dos últimos 7 dias dentro do raio: o melhor sinal de quem anda a fazer nobres perto
      conq: cq.split('\n').map(l => l.split(',')).filter(a => a.length >= 4 && vxy[a[0]] && a[2] !== '0' && +a[2] !== +gd.player.id).map(a => ({ id: +a[0], ...vxy[a[0]], t: +a[1] * 1000, by: (players[a[2]] || {}).name || '?', byId: +a[2], byPts: (players[a[2]] || {}).pts || 0, fromBarb: a[3] === '0' })).sort((a, b) => b.t - a.t).slice(0, 10),
      // alvos de nobre: bárbaras e aldeias de jogadores inativos, pesadas por tamanho, bónus e viagem do nobre
      targets: (() => {
        const maxD = Math.min(WORLD.snobDist || 100, R), spd = (SPD.snob && SPD.snob[1]) || 38.89;
        const inact = pl.filter(p => p.grow === 0);
        const c = barbs.filter(b => b.d <= maxD && b.p >= 60).map(b => Object.assign({ kind: 'barb' }, b))
          .concat(...inact.map(p => (pv[p.id] || []).filter(v => v.d <= maxD).map(v => Object.assign({ kind: 'inativo', owner: p.name, ownerId: p.id }, v))));
        c.forEach(t => { t.h = t.d * spd / 60; t.score = t.p * (t.b ? 1.25 : 1) / (1 + t.h / 4); });
        return c.sort((a, b) => b.score - a.score).slice(0, 8);
      })(),
      threats: pl.filter(p => p.d <= 15 && p.pts >= Math.max(3 * myPts, 3000) && p.grow !== 0).sort((a, b) => a.d - b.d).slice(0, 5)
    };
    set('map', m); return m;
  }

