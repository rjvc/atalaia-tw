  // ================= Configurações do mundo =================
  // Lidas do próprio mundo (ficheiros públicos) e guardadas 7 dias. Os valores acima (PT119) ficam só como recurso.
  const WORLD = { scav: 1, gold: 1, knight: 3, archer: 0, church: 0, watchtower: 1, tech: 2, moral: 1, moodMin: 20, moodMax: 35, barbMax: 1000, autoMint: 1, freeInstant: 1, noOtherSupport: 2, nightDef: 2, nightMode: 1, speed: 1.5, unitSpeed: 0.6, nightOn: true, nightStart: 23, nightEnd: 8, newbieDays: 5, snobDist: 100, cancelSec: 600, coin: [28000, 30000, 25000], hauls: true, haulsBase: 1000, haulsMax: 100000, src: 'PT119 (valores de recurso)' };
  const WKEY = 'tbp_world_' + location.host;
  // O que este mundo tem. Antes de ler o mundo assume-se o clássico (sem arqueiros).
  const HAS = u => WORLD.units ? WORLD.units.includes(u) : !/^(archer|marcher)$/.test(u);
  const HASB = b => WORLD.builds ? WORLD.builds.includes(b) : !/^(church|church_f)$/.test(b);
  const only = list => list.filter(HAS);
  // O paladino nunca vai à busca: fora da aldeia, os bónus dele deixam de contar
  const scavU = () => only(['spear', 'sword', 'axe', 'archer', 'light', 'marcher', 'heavy']);
  const defU = () => only(['spear', 'sword', 'archer', 'heavy', 'knight']);
  const allU = () => only(['spear', 'sword', 'axe', 'archer', 'spy', 'light', 'marcher', 'heavy', 'ram', 'catapult', 'knight', 'snob']);
  function parseWorldXml(cfgXml, unitXml, buildXml) {
    const dom = t => new DOMParser().parseFromString(t, 'text/xml');
    const num = (d, path) => { let n = d.documentElement; for (const p of path.split('.')) { n = n && [...n.children].find(c => c.tagName === p); } const v = n ? parseFloat(n.textContent) : NaN; return isNaN(v) ? null : v; };
    const out = { cfg: {}, units: {}, builds: {} };
    if (cfgXml) { const d = dom(cfgXml); out.cfg = { speed: num(d, 'speed'), unitSpeed: num(d, 'unit_speed'), nightOn: num(d, 'night.active'), nightStart: num(d, 'night.start_hour'), nightEnd: num(d, 'night.end_hour'), newbieDays: num(d, 'newbie.days'), snobDist: num(d, 'snob.max_dist'), cancelSec: num(d, 'commands.command_cancel_time'), coin: [num(d, 'snob.coin_wood'), num(d, 'snob.coin_stone'), num(d, 'snob.coin_iron')], hauls: num(d, 'game.hauls'), haulsBase: num(d, 'game.hauls_base'), haulsMax: num(d, 'game.hauls_max'), archer: num(d, 'game.archer'), knight: num(d, 'game.knight'), church: num(d, 'game.church'), watchtower: num(d, 'game.watchtower'), tech: num(d, 'game.tech'), scav: num(d, 'game.scavenging'), gold: num(d, 'snob.gold'), moral: num(d, 'moral'), nightDef: num(d, 'night.def_factor'), farmLimit: num(d, 'game.farm_limit'), barbMax: num(d, 'game.barbarian_max_points'), moodMin: num(d, 'mood.loss_min'), moodMax: num(d, 'mood.loss_max'), fakeLimit: num(d, 'game.fake_limit'), autoMint: num(d, 'snob.auto_minting'), noOtherSupport: num(d, 'ally.no_other_support'), freeInstant: num(d, 'premium.BuildInstant_free'), relics: num(d, 'game.relics_new'), winCheck: num(d, 'win.check') }; }
    if (unitXml) { const d = dom(unitXml); [...d.documentElement.children].forEach(u => { const f = k => num(d, u.tagName + '.' + k); out.units[u.tagName] = { pop: f('pop'), speed: f('speed'), carry: f('carry'), def: f('defense'), defCav: f('defense_cavalry'), defArc: f('defense_archer'), att: f('attack') }; }); }
    if (buildXml) { const d = dom(buildXml); [...d.documentElement.children].forEach(b => { const f = k => num(d, b.tagName + '.' + k); out.builds[b.tagName] = { c: [f('wood'), f('stone'), f('iron')], f: [f('wood_factor'), f('stone_factor'), f('iron_factor')], max: f('max_level'), pop: f('pop'), popF: f('pop_factor') }; }); }
    return out;
  }
  function applyWorld(w) {
    if (!w) return;
    const c = w.cfg || {};
    ['speed', 'unitSpeed', 'nightStart', 'nightEnd', 'newbieDays', 'snobDist', 'cancelSec', 'haulsBase', 'haulsMax'].forEach(k => { if (c[k] != null) WORLD[k] = c[k]; });
    if (c.nightOn != null) { WORLD.nightOn = !!c.nightOn; WORLD.nightMode = c.nightOn; }
    if (c.hauls != null) WORLD.hauls = !!c.hauls;
    if (c.coin && c.coin.every(x => x > 0)) WORLD.coin = c.coin;
    ['archer', 'knight', 'church', 'watchtower', 'tech', 'scav', 'gold', 'moral', 'nightDef', 'farmLimit', 'barbMax', 'moodMin', 'moodMax', 'fakeLimit', 'autoMint', 'noOtherSupport', 'freeInstant', 'relics', 'winCheck'].forEach(k => { if (c[k] != null) WORLD[k] = c[k]; });
    const us = Object.keys(w.units || {}).filter(u => u !== 'militia'); if (us.length) WORLD.units = us;
    const bs = Object.keys(w.builds || {}); if (bs.length) WORLD.builds = bs;
    Object.entries(w.units || {}).forEach(([u, d]) => {
      if (U[u]) { if (d.pop != null) U[u][2] = d.pop; if (d.carry != null) U[u][3] = d.carry; }
      if (U[u] && d.att != null) U[u][5] = d.att;
      if (d.def != null && d.defCav != null) DEF[u] = [d.def, d.defCav, d.defArc != null ? d.defArc : d.def];
      if (d.speed > 0) { if (SPD[u]) SPD[u][1] = d.speed; else if (U[u]) SPD[u] = [U[u][0], d.speed]; }
    });
    Object.entries(w.builds || {}).forEach(([b, d]) => { if (B[b] && d.c.every(x => x > 0) && d.f.every(x => x > 0)) { B[b][1] = d.c; B[b][2] = d.f; } if (B[b] && d.max > 0) B[b][3] = d.max; if (B[b] && d.pop != null && d.popF > 0) { B[b][4] = d.pop; B[b][5] = d.popF; } });
    WORLD.src = location.host.split('.')[0].toUpperCase();
  }
  { const wc = getG(WKEY, null); if (wc && wc.d) { try { applyWorld(wc.d); } catch (e) {} } }
  async function loadWorld(force) {
    const wc = getG(WKEY, null);
    if (!force && wc && Date.now() - wc.t < 7 * 86400000) return false;
    const txt = [];
    for (const f of ['get_config', 'get_unit_info', 'get_building_info']) { txt.push(await (await pfetch('/interface.php?func=' + f)).text()); await new Promise(r => setTimeout(r, 800)); }
    const d = parseWorldXml(txt[0], txt[1], txt[2]);
    if (!Object.keys(d.units).length || d.cfg.speed == null) return false;
    setG(WKEY, { t: Date.now(), d }); applyWorld(d); return true;
  }

