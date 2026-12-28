  // ================= Utilitários =================
  // Tudo o que é lido do armazenamento passa por uma verificação de forma: um valor estragado (versão antiga,
  // edição manual, gravação interrompida) é ignorado e usa-se o valor por defeito, em vez de partir o painel.
  const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x), isNum = x => typeof x === 'number' && isFinite(x);
  const arrOf = f => x => Array.isArray(x) && x.every(f);
  const SHAPE = {
    d_scav: d => isObj(d) && isObj(d.home) && arrOf(isObj)(d.opts),
    d_main: d => isObj(d) && isObj(d.q),
    d_barracks: d => isObj(d) && isObj(d.tot), d_stable: d => isObj(d) && isObj(d.tot),
    d_smith: d => isObj(d) && isObj(d.lv),
    d_cmds: d => isObj(d) && arrOf(isObj)(d.out), d_inc: d => isObj(d) && arrOf(isObj)(d.out),
    queue: isObj, manual: isObj, fa_hist: d => isObj(d) && Object.values(d).every(isObj), fa_tpl: isObj, fa_lc: isObj, fa_units: d => isObj(d) && Object.values(d).every(isObj), mk_mine: Array.isArray, mk_pend: d => d === null || isObj(d), fa_ids: Array.isArray, barbs: Array.isArray,
    plan: d => isObj(d) && Array.isArray(d.steps),
    rewards: d => isObj(d) && Array.isArray(d.r) && d.r.length === 3 && d.r.every(isNum),
    map: d => isObj(d) && isNum(d.t) && ['ring', 'big', 'players', 'tribes'].every(k => Array.isArray(d[k])),
    tbp_fill: d => d === null || (isObj(d) && isNum(d.t) && isNum(d.x) && isNum(d.y) && isObj(d.tr)),
    tbp_late: d => isObj(d) && isNum(d.t) && isNum(d.ms),
    tbp_send: d => isObj(d) && isNum(d.arr) && isNum(d.dur),
    tbp_sendcfg: isObj, tbp_farm: isObj, tbp_farmkeys: isObj, tbp_incmark: isObj,
    tbp_seen: d => isObj(d) && Object.values(d).every(x => isObj(x) && isNum(x.R) && isNum(x.t)),
    tbp_villages: d => isObj(d) && Object.values(d).every(x => isObj(x) && isNum(x.x) && isNum(x.y)),
    tbp_pos: d => isObj(d) && isNum(d.x) && isNum(d.y), tbp_size: d => isObj(d) && isNum(d.w) && isNum(d.h) && d.w > 100 && d.h > 60,
    tbp_rec: d => isObj(d) && isNum(d.spy) && isNum(d.light) && /^\d+:\d+$/.test(d.mix),
    tbp_loots: arrOf(x => isObj(x) && [x.t, x.n, x.c, x.s].every(isNum) && isObj(x.u) && isObj(x.l) && [...Object.keys(x.u), ...Object.keys(x.l)].every(u => U[u]) && [x.o, x.x].every(c => Array.isArray(c) && c.length === 2 && c.every(isNum))),
    tbp_lootskip: Array.isArray, tbp_lootgroup: isNum, tbp_lootlast: v => typeof v === 'boolean',
    rec_model: x => typeof x === 'string', d_garage: d => isObj(d) && isObj(d.tot),
    tbp_scav_cfg: d => isObj(d) && isObj(d.use) && /^(max|alvo)$/.test(d.mode), tbp_every: isNum, tbp_lang: x => x === 'pt' || x === 'en', night: d => isObj(d) && isNum(d.s) && isNum(d.e),
    tbp_auto: x => typeof x === 'boolean', tbp_min: x => typeof x === 'boolean', tbp_tab: x => typeof x === 'string',
    acc: d => isObj(d) && isNum(d.t) && isObj(d.v) && Object.values(d.v).every(x => isObj(x) && isNum(x.x) && isNum(x.y)),
    tbp_roles: isObj, d_offers: d => isObj(d) && isNum(d.t) && arrOf(x => isObj(x) && [x.from, x.to, x.n, x.q].every(isNum) && x.from >= 0 && x.from < 3 && x.to >= 0 && x.to < 3)(d.list), tbp_mkoffer: d => d === null || (isObj(d) && isNum(d.n) && isNum(d.t)), tbp_ops: d => Array.isArray(d) && d.every(o => isObj(o) && isNum(o.x) && isNum(o.y) && isNum(o.arr)), acc_tr: arrOf(t => isObj(t) && isNum(t.from) && isNum(t.to) && isNum(t.tx) && isNum(t.ty) && Array.isArray(t.a) && t.a.length === 3 && t.a.every(isNum)),
    tbp_snap: d => isObj(d) && isObj(d.pts), tbp_snap_old: d => isObj(d) && isObj(d.pts)
  };
  const shapeOk = (k, v) => { const f = SHAPE[k] || (/^tbp_world_/.test(k) ? (d => isObj(d) && isNum(d.t) && isObj(d.d)) : null); try { return !f || f(v); } catch (e) { return false; } };
  // Cada mundo tem o seu armazenamento (os ids das aldeias repetem-se entre mundos). Preferências do painel são comuns.
  // O PT119 era o único mundo antes da 6.0: as chaves antigas sem prefixo continuam a ser lidas lá.
  const WID = location.host.split('.')[0].toLowerCase(), MISS = '\u0000';
  const nk = key => /^tbp_(pos|size|min|tab|every|auto|world_|lang$)/.test(key) ? key : WID + ':' + key;
  const read = (key, k, d) => { try { let v = GM_getValue(nk(key), MISS); if (v === MISS && WID === 'pt119') v = GM_getValue(key, MISS); if (v === MISS) return d; return v == null || !shapeOk(k, v) ? d : v; } catch (e) { return d; } };
  const get = (k, d) => read(k + '_' + vid, k, d);
  const set = (k, v) => { try { GM_setValue(nk(k + '_' + vid), v); } catch (e) {} };
  const getOf = (id, k, d) => read(k + '_' + id, k, d);
  const getG = (k, d) => read(k, k, d);
  const setG = (k, v) => { try { GM_setValue(nk(k), v); } catch (e) {} };
  const setOf = (id, k, v) => { try { GM_setValue(nk(k + '_' + id), v); } catch (e) {} };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = x => isFinite(+x) ? Math.round(+x).toLocaleString(LOC) : '?';
  const hm = s => { if (!isFinite(+s)) return '?'; s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return h + ':' + String(m).padStart(2, '0') + ':' + String(ss).padStart(2, '0'); };
  const hms = (ms, withMs) => { const neg = ms < 0; ms = Math.abs(ms); return (neg ? '-' : '') + hm(Math.floor(ms / 1000)) + (withMs ? '.' + String(Math.floor(ms % 1000)).padStart(3, '0') : ''); };
  const clock = ts => new Date(ts).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' });
  const fullClock = ts => { const d = new Date(ts); return d.toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + '.' + String(d.getMilliseconds()).padStart(3, '0'); };
  const parseHMS = t => { const m = String(t || '').match(/(\d+):(\d{2}):(\d{2})/); return m ? (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) : null; };
  const parseWhen = t => {
    const s = String(t || '').replace(/\s+/g, ' ');
    const m = s.match(new RegExp(GT.when, 'i'));
    if (!m) return null;
    const d = new Date(); d.setHours(+m[4], +m[5], +(m[6] || 0), 0);
    if (GT.tomorrow.test(m[1])) d.setDate(d.getDate() + 1);
    else if (GT.yesterday.test(m[1])) d.setDate(d.getDate() - 1);
    else if (m[2]) { d.setMonth(+m[3] - 1, +m[2]); if (d.getTime() < Date.now() - 86400000) d.setFullYear(d.getFullYear() + 1); }
    return d.getTime();
  };
  const cost = (b, L) => B[b][1].map((x, r) => Math.round(x * B[b][2][r] ** (L - 1)));
  const link = s => 'game.php?village=' + vid + '&screen=' + s;
  const res = () => { const t = (Date.now() - now0) / 1000, cap = +V.storage_max; return [['wood', 'wood_prod'], ['stone', 'stone_prod'], ['iron', 'iron_prod']].map(([a, p]) => Math.min(cap, +base[a] + (+V[p]) * t)); };
  const prod = () => [+V.wood_prod, +V.stone_prod, +V.iron_prod];
  const srvNow = () => { try { return W.Timing && W.Timing.getCurrentServerTime ? W.Timing.getCurrentServerTime() : Date.now(); } catch (e) { return Date.now(); } };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const coordsIn = t => [...String(t).matchAll(/(\d{1,3})\|(\d{1,3})/g)].map(m => [+m[1], +m[2]]);
  const own = [+V.x, +V.y];
  const uImg = u => `<img src="${IMG}unit/unit_${u}.webp" alt="" style="vertical-align:middle;width:16px;height:16px">`;
  const rIco = k => `<span class="icon header ${RC[k]}"></span>`;
  const dot = c => `<span class="tbp-dot ${c}"></span>`;
  const cd = (end, pre) => `<span class="tbp-t" data-end="${end}" data-pre="${esc(pre || '')}">${(pre || '') + hms(end - Date.now())}</span>`;
  let ownMsg = false; // mensagens do próprio Atalaia não contam como resposta do jogo
  const toast = (t, ok) => { ownMsg = true; try { (ok === false ? W.UI.ErrorMessage : W.UI.SuccessMessage)(t, 2500); } catch (e) {} ownMsg = false; };

  // Página de confirmação de um comando: o botão de enviar, e se o alvo é o da contagem
  const sendBtn = () => document.querySelector('#troop_confirm_submit, #troop_confirm_go, #command-data-form input[type=submit], #command-data-form button[type=submit]');
  const sendHere = s => { const c = document.getElementById('content_value'); return !s.to || (!!c && coordsIn(c.textContent).some(x => x.join('|') === s.to)); };
  function notify(tag, title, text) {
    const k = 'ntf_' + vid + '_' + tag;
    if (getG(k, 0)) return; setG(k, Date.now());
    try { GM_notification({ title, text, timeout: 20000 }); } catch (e) { try { new Notification(title, { body: text }); } catch (e2) {} }
  }
  const timers = {};
  function schedule(tag, ts, title, text) {
    const d = ts - Date.now(), key = tag + '_' + Math.round(ts / 60000);
    if (timers[key] || d <= 0 || d > 86400000) return;
    timers[key] = setTimeout(() => notify(key, title, text), d);
  }
  // Registo das aldeias por onde o jogador passa (base para o resumo das outras aldeias)
  const sameXY = (a, b) => !!a && !!b && +a[0] === +b[0] && +a[1] === +b[1];
  { const vs = getG('tbp_villages', {}), cut = Date.now() - 30 * 86400000; Object.keys(vs).forEach(k => { if (!(vs[k].t >= cut)) delete vs[k]; }); vs[vid] = { name: V.name, x: +V.x, y: +V.y, t: Date.now() }; setG('tbp_villages', vs); }
  const myVillages = () => getG('tbp_villages', {});
  // Bárbara "de outra aldeia tua": a tua aldeia mais perto dela não é esta (com 1 campo de folga)
  const otherOwner = c => { if (!c) return null; const vs = Object.entries(myVillages()).filter(([id]) => +id !== +vid); if (!vs.length) return null; const dMe = dist(c, own); let best = null; vs.forEach(([id, v]) => { const d = dist(c, [v.x, v.y]); if (d < dMe - 1 && (!best || d < best.d)) best = { id: +id, name: v.name, d }; }); return best; };

