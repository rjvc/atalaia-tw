// Teste de stress: cada ecrã x dispositivo x dados guardados (vazios, normais, corrompidos); clica em tudo e junta os erros.
const fs = require('fs'), path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'atalaia.user.js'), 'utf8').replace(/typeof unsafeWindow/g, 'typeof window.unsafeWindow');
const fx = n => fs.readFileSync(path.join(__dirname, 'fixtures', n), 'utf8').replace(/href="#(\w+)(?:-(\d+))?"/g, (m, sc, id) => `href="/game.php?village=50001&screen=${sc}${id ? '&id=' + id : ''}"`);
const NOW = Date.now(), S = Math.floor(NOW / 1000);
const fill = s => s.replace(/ENDTIME\d|RET\d/g, String(S + 600)).replace(/INC\d/g, '0:40:00');
const SCREENS = [
  ['overview', '', fx('overview.html')], ['main', '', fx('main.html')], ['main', '', fx('main-movel.html')], ['train', '', fx('train.html')], ['train', '', fx('train-fila.html')],
  ['barracks', '', fx('train.html')], ['stable', '', fx('train.html')], ['am_farm', '', fx('am_farm.html')], ['am_farm', '', fx('am_farm-movel.html')], ['place', 'scavenge', fx('scavenge.html')],
  ['report', 'all&view=777', fx('report.html')],
  ['smith', '', fx('smith.html')], ['overview_villages', 'incomings', fx('incomings.html')], ['place', '', '<div id="content_value"><form id="command-data-form"><input name="x"><input name="y"></form></div>'],
  ['place', 'confirm', '<div id="content_value"><table><tr><td>Duração:</td><td>0:12:30</td></tr></table><input type="submit" id="troop_confirm_submit"></div>'],
  ['market', 'own_offer', '<div id="content_value"><table><tr><td><form><table><tr><td>Estou a oferecer:</td><td><input name="sell"></td><td><input type="radio" name="res_sell" value="wood"></td></tr><tr><td>Quero:</td><td><input name="buy"></td><td><input type="radio" name="res_buy" value="iron"></td></tr></table><input type="submit"></form></td></tr></table></div>'], ['market', 'send', '<div id="content_value"><input name="wood"><input name="stone"><input name="iron"><input name="x"><input name="y"></div>'], ['map', '', '<div id="content_value"></div>'], ['report', '', '<div id="content_value"></div>'], ['settings', '', '<div id="content_value"></div>']
].flatMap(([s, m, b]) => [[s, m, fill(b)], [s, m, '<div id="content_value"></div>']]);
const STORES = {
  vazio: () => ({}),
  normal: () => ({ tbp_auto: false, plan_50001: { sleep: [1, 10], steps: [{ t: 'build', b: 'wood', lvl: 12 }, { t: 'unit', u: 'light', n: 25 }, { t: 'note', txt: 'nota' }, { t: 'build', b: 'wall', lvl: 20 }] },
    d_scav_50001: { t: NOW, home: { spear: 40, sword: 20, light: 3, spy: 10 }, opts: [{ locked: false, ret: NOW + 600000, units: { spear: 10 } }, { locked: false }, { locked: true, unlock: { c: [1000, 1200, 1000], dur: 10800 } }, { locked: true }] },
    d_main_50001: { t: NOW, q: { iron: 12 }, qEnd: NOW + 3600000 }, queue_50001: { iron: 12 }, d_barracks_50001: { t: NOW, tot: { spear: 94, sword: 53 }, qEnd: 0 }, d_stable_50001: { t: NOW, tot: { spy: 30, light: 23 }, qEnd: NOW + 60000 },
    d_smith_50001: { t: NOW, lv: { light: [1, 1] }, qEnd: 0 }, d_cmds_50001: { t: NOW, out: [{ end: NOW + 60000, type: 'ataque', to: '349|610' }] },
    d_inc_50001: { t: NOW, out: [{ id: '9', end: NOW + 3600000, from: [362, 615], to: [355, 612], player: 'X' }] }, tbp_seen: { 9: { R: 3000, t: NOW } }, rewards_50001: { r: [100, 100, 100], t: NOW, b: 2 },
    map_50001: { t: NOW, R: 15, myPts: 437, ring: [[5, 20, 53]], big: [{ id: 1, x: 360, y: 615, p: 174, d: 5.8 }], bonus: [{ id: 2, x: 349, y: 610, p: 39, d: 3.2, b: 6 }], players: [{ id: 5, name: 'Z', pts: 9000, d: 6, grow: 100, x: 360, y: 610, tag: 'T', ally: '1' }], nPlayers: 1, tribes: [{ id: '1', tag: 'T', n: 1, pts: 9000 }], conq: [{ id: 77, x: 359, y: 618, d: 7.2, t: NOW - 3600000, by: 'Z', byId: 5, byPts: 9000, fromBarb: true }], threats: [{ id: 5, name: 'Z', pts: 9000, d: 6, grow: 100 }] },
    tbp_villages: { 50001: { name: 'A', x: 355, y: 612, t: NOW }, 80000: { name: 'B', x: 400, y: 600, t: NOW } }, d_main_80000: { t: NOW, q: {}, qEnd: 0 },
    tbp_loots: [{ i: '1', t: NOW, n: 60, c: 80, s: 80, u: { light: 1 }, l: {}, o: [355, 612], x: [353, 614], v: 60232 }], fa_tpl_50001: { a: 1201, b: 1202 }, fa_lc_50001: { a: 1, b: 0 }, fa_ids_50001: [60232], tbp_send: { arr: NOW + 120000, dur: 60, lat: 0, label: 'x' }, tbp_sendcfg: { from: '355|612', to: '360|615', unit: 'light', lat: 0, time: '23:00:00', cr: '23:10:00', c0: '23:00:00', ll: 80, lh: 2 } }),
  corrompido: () => ({ plan_50001: 'lixo', d_scav_50001: {}, d_main_50001: { q: null }, queue_50001: null, d_barracks_50001: 5, d_stable_50001: { tot: null }, d_smith_50001: { lv: null }, d_cmds_50001: { out: null }, d_inc_50001: { out: [null, { id: 1 }] },
    tbp_loots: [{ t: NOW }], tbp_seen: [], tbp_incmark: null, rewards_50001: { r: null }, map_50001: { t: NOW, players: null, ring: null }, tbp_villages: { x: null, 80000: { name: null } }, fa_tpl_50001: 'a', fa_lc_50001: null,
    tbp_size: { w: 'x', h: null }, tbp_pos: { x: 'a' }, tbp_send: { arr: 'x' }, tbp_sendcfg: null, tbp_farm: null, tbp_rec: null, tbp_scav_cfg: null, tbp_farmkeys: null, tbp_tab: 'naoexiste', tbp_every: 'x', manual_50001: null, tbp_world_pt119: { t: 'x', d: { cfg: null, units: { light: null } } } })
};
STORES.conta = () => Object.assign(STORES.normal(), {
  acc: { t: NOW - 600000, ok: { builds: true, units: false }, v: { 50001: { id: 50001, name: 'A', x: 355, y: 612, pts: 437, r: [2494, 1841, 366], cap: 6420, mer: [3, 4], pop: [575, 854], qB: true, qR: false, L: { wood: 11, stone: 11, iron: 11, farm: 11 }, own: { spear: 94, sword: 53, ram: 5 } },
    80000: { id: 80000, name: 'B', x: 362, y: 615, pts: 1500, r: [6300, 6350, 6400], cap: 6420, mer: [10, 10], pop: [900, 900], qB: false, qR: false, L: { wood: 25 }, own: { spear: 3000, snob: 1 } }, 80001: { id: 80001, name: 'C', x: 340, y: 600, r: null, cap: null } } },
  tbp_ops: [{ x: 350, y: 605, arr: NOW + 3600000, kind: 'nobre' }], acc_tr: [{ from: 50001, to: 80000, fromN: 'A', toN: 'B', tx: 362, ty: 615, a: [1000, 0, 0], d: 7.6 }], tbp_roles: { 50001: 'coin', 80000: 'xx' },
  d_inc_50001: { t: NOW, out: [{ id: '9', end: NOW + 3600000, from: [362, 625], to: [362, 615], player: 'X' }] } });
STORES.contaMa = () => Object.assign(STORES.corrompido(), { acc: { t: NOW, v: { 1: { x: 1, y: 2 }, 2: { x: 3, y: 4, r: 'x', L: null, own: 5, pop: 'a' } } }, tbp_ops: [{ x: 'a' }], acc_tr: [null, { a: null }], tbp_roles: 'x' });
const GD = {
  normal: {}, multi: { player: { villages: '3' }, features: { Premium: { active: true } } }, minimo: { village: { buildings: { main: '1' }, pop: 0, pop_max: 0, storage_max: 0, wood: 0, stone: 0, iron: 0, wood_prod: 0, stone_prod: 0, iron_prod: 0 }, player: { incomings: '3', ally: undefined, date_started: undefined } }
};
const errors = new Map(); let runs = 0;
const note = (msg, where) => { const k = String(msg).split('\n')[0].slice(0, 200); if (!errors.has(k)) errors.set(k, where); };
async function run(screen, mode, body, storeName, device, gdName) {
  runs++;
  const where = `${screen}${mode ? '&' + mode : ''} [${body.length > 60 ? 'página' : 'vazia'}] ${device} dados=${storeName} gd=${gdName}`;
  const vc = new VirtualConsole(); vc.on('error', (...a) => note('console: ' + a.map(x => (x && x.stack) || String(x)).join(' '), where)); vc.on('jsdomError', e => { if (!/navigation|Could not parse CSS|scrollIntoView|getComputedStyle|requestSubmit|form submission/.test(e.message)) note('jsdom: ' + e.message, where); });
  const dom = new JSDOM(`<!doctype html><html><head><meta charset="utf-8"></head><body>${body}</body></html>`, { url: `https://pt119.tribalwars.com.pt/game.php?village=50001&screen=${screen}${mode ? '&mode=' + mode : ''}`, runScripts: 'outside-only', virtualConsole: vc, pretendToBeVisual: true });
  const w = dom.window, store = STORES[storeName](), g = GD[gdName];
  const village = Object.assign({ id: 50001, name: 'Aldeia', x: 355, y: 612, wood: 2494, stone: 1841, iron: 366, wood_prod: 0.077, stone_prod: 0.086, iron_prod: 0.075, storage_max: 6420, pop: 575, pop_max: 854, buildings: { main: '10', farm: '11', storage: '10', wall: '10', stable: '3', smith: '5', barracks: '5', place: '1', wood: '11', stone: '11', iron: '11', market: '4' } }, g.village || {});
  w.game_data = { device, screen, features: g.features || {}, player: Object.assign({ id: 9, ally: '0', points: '437', incomings: '1', villages: '1', date_started: String(S - 6 * 86400) }, g.player || {}), village };
  w.UI = { SuccessMessage() {}, ErrorMessage() {} }; w.Timing = { getCurrentServerTime: () => Date.now() };
  w.Accountmanager = { farm: { sendUnits() { return false; } } };
  w.fetch = async () => ({ text: async () => '' });
  w.GM_getValue = (k, d) => (k in store ? store[k] : d); w.GM_setValue = (k, v) => { store[k] = v; }; w.GM_notification = () => {};
  w.unsafeWindow = w; w.scrollTo = () => {};
  w.matchMedia = q => ({ matches: device === 'mobile' && /max-width/.test(q), addEventListener() {}, removeEventListener() {} });
  w.HTMLElement.prototype.setPointerCapture = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
  w.addEventListener('error', e => note('não apanhado: ' + (e.error ? e.error.stack || e.error.message : e.message), where));
  w.addEventListener('unhandledrejection', e => note('promessa: ' + (e.reason && e.reason.message), where));
  const ce = console.error, cw = console.warn; console.error = (...a) => note('console: ' + a.map(x => (x && x.stack) || String(x)).join(' '), where); console.warn = () => {};
  try {
    w.eval(SRC);
    const d = w.document, box = d.getElementById('tbp');
    if (!box) { if (body.length > 60 || screen === 'overview') note('painel não apareceu', where); return; }
    const txt = () => box.textContent;
    const scan = tag => { const t = txt(); const m = t.match(/.{0,30}(undefined|NaN|\[object Object\]|Infinity|falhou|Erro:).{0,30}/); if (m) note('texto estranho: ' + m[0], where + ' / ' + tag); };
    scan('início');
    const fire = (el, type) => { try { el.dispatchEvent(new w.Event(type, { bubbles: true })); } catch (e) { note('evento: ' + e.message, where); } };
    const navs = () => [...d.querySelectorAll('#tbp-tabs button')];
    for (let i = 0; i < navs().length; i++) {
      const b = navs()[i]; const name = b.textContent.trim(); b.click(); scan(name);
      for (const sm of [...box.querySelectorAll('summary')]) sm.click();
      for (const inp of [...box.querySelectorAll('input, select, textarea')]) { if (inp.type === 'checkbox') inp.checked = !inp.checked; else if (inp.tagName === 'SELECT') { if (inp.options.length) inp.selectedIndex = inp.options.length - 1; } else if (inp.type === 'number') inp.value = '0'; else if (inp.id !== 'tbp-json') inp.value = inp.value || '1'; fire(inp, 'input'); fire(inp, 'change'); }
      scan(name + ' depois de mexer nos campos');
      const clickable = [...box.querySelectorAll('button, .btn, [data-mark], [data-nav], [data-fa], [data-fill], [data-go], [data-tap], tr[data-i]')].filter(x => !/tbp-save|tbp-reset/.test(x.id));
      for (const c of clickable.slice(0, 40)) { if (!c.isConnected) continue; try { c.click(); } catch (e) { note('clique: ' + e.message, where + ' / ' + name); } }
      scan(name + ' depois dos cliques');
    }
    const json = box.querySelector('#tbp-json'); if (json) { json.value = '{"steps":[{"t":"build","b":"wall","lvl":5}]}'; const s = box.querySelector('#tbp-save'); if (s) s.click(); json.value = 'não é json'; if (s) s.click(); }
    for (const k of ['a', 'b', 'c', 'Escape', 'Enter', ' ']) d.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true }));
    const h = box.querySelector('h4'); if (h) { h.dispatchEvent(new w.MouseEvent('dblclick', { bubbles: true })); h.click(); h.click(); }
    const cv = d.getElementById('content_value'); if (cv) cv.appendChild(d.createElement('div'));
    await new Promise(r => setTimeout(r, 600));
    scan('depois de 0,6 s');
  } catch (e) { note('arranque: ' + (e.stack || e.message), where); }
  finally { console.error = ce; console.warn = cw; try { w.close(); } catch (e) {} }
}
(async () => {
  if (!process.env.PART && !process.env.ONLY) { // 6 processos em paralelo, resultados juntos
    const N = 6, found = new Map(); let tot = 0, broke = 0;
    await Promise.all([...Array(N).keys()].map(i => new Promise(done => {
      const c = require('child_process').spawn(process.execPath, [__filename], { env: Object.assign({}, process.env, { PART: i + '/' + N }) });
      let o = '', e = ''; c.stdout.on('data', d => o += d); c.stderr.on('data', d => e += d);
      c.on('close', () => { const m = o.match(/(\d+) combinações testadas, (\d+) problemas/); if (!m) { broke++; console.log('parte ' + i + ' não acabou\n' + e.slice(-800)); } else tot += +m[1]; o.split('\n- ').slice(1).forEach(x => { const [k, v] = x.split('\n  em: '); found.set(k, (v || '').trim()); }); done(); });
    })));
    console.log(`${tot} combinações testadas, ${found.size} problemas diferentes.`);
    for (const [k, v] of found) console.log('\n- ' + k + '\n  em: ' + v);
    process.exit(found.size || broke ? 1 : 0);
  }
  // PART=i/n: só uma parte das combinações (o próprio script reparte-as por vários processos, abaixo)
  const [pi, pn] = (process.env.PART || '0/1').split('/').map(Number); let ix = 0;
  for (const [screen, mode, body] of SCREENS.filter(x => !process.env.ONLY || x[0] === process.env.ONLY)) for (const sto of Object.keys(STORES)) for (const dev of ['desktop', 'mobile']) for (const gdn of Object.keys(GD)) if (ix++ % pn === pi) await run(screen, mode, body, sto, dev, gdn);
  console.log(`${runs} combinações testadas, ${errors.size} problemas diferentes.`);
  for (const [k, v] of errors) console.log('\n- ' + k + '\n  em: ' + v);
  process.exit(errors.size ? 1 : 0);
})();
