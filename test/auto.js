// Testa o motor automático de ponta a ponta contra um servidor falso (HTTP a sério) que imita a Praça do jogo.
const fs = require('fs'), path = require('path'), http = require('http');
const { JSDOM } = require('jsdom');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'atalaia.user.js'), 'utf8').replace(/typeof unsafeWindow/g, 'typeof window.unsafeWindow');
let pass = 0, fail = 0; const wins = [];
const ok = (c, n, x) => { if (c) { pass++; console.log('  ok: ' + n); } else { fail++; console.log('  FALHOU: ' + n + (x !== undefined ? ' -> ' + JSON.stringify(x) : '')); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const p2 = (n, l = 2) => String(n).padStart(l, '0');
const when = t => { const d = new Date(t); return `${p2(d.getDate())}.${p2(d.getMonth() + 1)}. às ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}:${p2(d.getMilliseconds(), 3)}`; };

// ---------- Servidor falso ----------
const srv = { cmds: {}, next: 100, sends: [], cancels: [], delay: 15, have: { light: 500, spear: 500 }, hide: false };
const DUR = 600; // viagem em segundos, igual para todos os alvos
const page = b => `<!doctype html><html><body><div id="content_value">${b}</div></body></html>`;
const place = () => page(`<form id="command-data-form" action="/game.php?village=50001&screen=place&try=confirm" method="post"><input type="hidden" name="tok" value="abc"><input name="spear" data-all-count="${srv.have.spear}"><input name="light" data-all-count="${srv.have.light}"><input name="x"><input name="y"><input type="submit" id="target_attack" name="attack" value="Ataque"><input type="submit" id="target_support" name="support" value="Apoio"></form><table>${srv.hide ? '' : Object.entries(srv.cmds).map(([id, c]) => `<tr><td><a href="/game.php?village=50001&screen=info_command&id=${id}&type=own">Comando (${c.to})</a></td><td>${c.back ? '' : `<a class="command-cancel" href="/game.php?village=50001&screen=place&action=cancel&id=${id}&h=xyz">Cancelar</a>`}</td></tr>`).join('')}</table>`);
const server = http.createServer((q, r) => {
  const at = Date.now(), u = new URL(q.url, 'http://localhost'), g = k => u.searchParams.get(k); let body = '';
  q.on('data', c => body += c); q.on('end', () => {
    const f = new URLSearchParams(body); let out = page('');
    if (g('screen') === 'place' && g('try') === 'confirm') out = f.get('tok') !== 'abc' ? page('<div class="error_box">Sessão inválida</div>') : page(`<form action="/game.php?village=50001&screen=place&action=command&h=xyz" method="post"><input type="hidden" name="ch" value="c1"><input type="hidden" name="kind" value="${f.has('support') ? 'support' : 'attack'}"><input type="hidden" name="x" value="${f.get('x')}"><input type="hidden" name="y" value="${f.get('y')}"><input type="hidden" name="light" value="${f.get('light')}"><table><tr><td>Destino:</td><td>Aldeia (${f.get('x')}|${f.get('y')}) K63</td></tr><tr><td>Duração:</td><td>0:10:00</td></tr></table><input type="submit" id="troop_confirm_submit" name="submit_confirm" value="Enviar"></form>`);
    else if (g('action') === 'command') { const c = { to: f.get('x') + '|' + f.get('y'), dep: at, kind: f.get('kind'), light: f.get('light'), ch: f.get('ch') }; srv.cmds[++srv.next] = c; srv.sends.push(c); out = place(); }
    else if (g('action') === 'cancel') { const c = srv.cmds[g('id')]; c.back = at + (at - c.dep); srv.cancels.push({ id: g('id'), at }); out = place(); }
    else if (g('screen') === 'place') out = place();
    else if (g('screen') === 'info_command') { const c = srv.cmds[g('id')]; out = page(`<table><tr><td>Chegada:</td><td>${when(c.back || c.dep + DUR * 1000)}</td></tr></table>`); }
    setTimeout(() => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(out); }, srv.delay);
  });
});

function load(port, { store = {}, host = 'localhost' } = {}) {
  const dom = new JSDOM('<!doctype html><html><body><div id="content_value"></div></body></html>', { url: `http://${host}:${port}/game.php?village=50001&screen=overview`, runScripts: 'outside-only' });
  const w = dom.window; wins.push(w);
  w.game_data = { device: 'desktop', screen: 'overview', features: {}, player: { id: 9, ally: '0', points: '437', incomings: '0', villages: '1' },
    village: { id: 50001, name: 'Exemplo', x: 355, y: 612, wood: 1, stone: 1, iron: 1, wood_prod: 0, stone_prod: 0, iron_prod: 0, storage_max: 6420, pop: 5, pop_max: 854, buildings: { main: '10', farm: '11', storage: '10', place: '1' } } };
  w.UI = { SuccessMessage() {}, ErrorMessage() {} }; w.Timing = { getCurrentServerTime: () => Date.now() };
  w.fetch = (u, o) => fetch(u, o ? { method: o.method, headers: o.headers, body: o.body } : {});
  store.tbp_auto = false; w.GM_getValue = (k, d) => (k in store ? JSON.parse(JSON.stringify(store[k])) : d); w.GM_setValue = (k, v) => { store[k] = JSON.parse(JSON.stringify(v)); }; w.GM_notification = () => {};
  w.unsafeWindow = w; w.scrollTo = () => {}; w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  w.__ATALAIA_TEST__ = {}; w.eval(SRC);
  return { w, d: w.document, api: w.__ATALAIA_TEST__, store };
}
const until = async (f, ms) => { for (const t = Date.now(); Date.now() - t < ms; await wait(100)) if (f()) return true; return false; };

(async () => {
  await new Promise(r => server.listen(0, r)); const port = server.address().port;
  const C = (to, ms, x) => Object.assign({ from: '355|612', to, tr: { light: 40 }, arr: Date.now() + ms }, x);
  { // só arranca em endereços privados
    const a = load(port), b = load(port, { host: 'pt119.tribalwars.com.pt' });
    ok(a.api.robOk === true && b.api.robOk === false, 'fora da lista de endereços privados o motor não liga');
    b.d.querySelector('[data-tab="envio"]') && b.d.querySelector('[data-tab="envio"]').click(); ok(!b.d.querySelector('[data-rob]'), 'e não mostra os botões');
    const c = load(port, { host: 'exemplo.com' }); c.d.querySelector('[data-tab="envio"]').click(); ok(!c.api.robOk && !c.d.querySelector('[data-rob]') && /só liga|only runs/.test(c.d.getElementById('tbp-body').textContent), 'endereço público que não é do jogo: desligado e diz porquê'); c.w.close();
    a.w.close(); b.w.close();
  }
  { // validação ao marcar
    const { api, w } = load(port), e = (k, c) => api.robAdd(k, c);
    ok(/tropas/.test(e('attack', C('395|612', 1e7, { tr: {} }))), 'sem tropas não marca'); ok(/tempo/.test(e('attack', C('395|612', 5000))), 'sem tempo não marca');
    { const c0 = api.WORLD.cancelSec; api.WORLD.cancelSec = 1800; ok(/perto demais/.test(e('snipe', C('356|612', 40 * 60000))), 'snipe: alvo perto demais'); api.WORLD.cancelSec = c0; } ok(/pelo menos/.test(e('snipe', C('395|612', 9000))), 'snipe: regresso cedo demais');
    ok(/cancelar até/.test(e('snipe', C('395|612', 40 * 60000, { leave: Date.now() + 1000 }))), 'snipe: saída fora da janela de cancelar'); ok(!api.robQ().length, 'nada ficou marcado'); w.close();
  }
  { // dois ataques e um apoio quase ao mesmo tempo + snipe completo
    const x = load(port), at = Date.now() + 14000, est = d => d; est();
    // a duração estimada é diferente da do servidor: o que conta é a que ele diz (10 min)
    const add = (kind, to, arr) => x.store['localhost:' + port + ':tbp_rob_q'] = [...x.api.robQ(), { id: kind + to, kind, v: 50001, from: '355|612', to, tr: { light: 40 }, arr, leave: arr - DUR * 1000, st: 'wait' }];
    add('attack', '360|610', at + DUR * 1000); add('attack', '361|611', at + DUR * 1000 + 100); add('support', '362|612', at + DUR * 1000 + 200);
    const ret = Date.now() + 32000; ok(x.api.robAdd('snipe', C('395|612', 0, { arr: ret })) === null, 'snipe marcado');
    ok(await until(() => x.api.robQ().filter(o => o.kind !== 'snipe').every(o => /done|fail/.test(o.st)), 25000), 'ataques e apoio terminados', x.api.robQ());
    const by = to => srv.sends.find(s => s.to === to) || {}, off = [['360|610', 0], ['361|611', 100], ['362|612', 200]].map(([to, d]) => by(to).dep - at - d);
    ok(off.every(v => Math.abs(v) < 50), 'saída à hora, em ms', off); console.log('    desvios: ' + off.join(', ') + ' ms');
    ok(by('360|610').kind === 'attack' && by('362|612').kind === 'support' && by('360|610').light === '40' && by('360|610').ch === 'c1', 'tipo, tropas e campos escondidos certos');
    ok(await until(() => x.api.robQ().every(o => /done|fail/.test(o.st)), 30000), 'snipe terminado', x.api.robQ());
    const sn = Object.values(srv.cmds).find(c => c.to === '395|612'), so = x.api.robQ().find(o => o.kind === 'snipe');
    ok(srv.cancels.length === 1 && sn && sn.back && Math.abs(sn.back - ret) < 80, 'snipe: cancelou só o seu comando e volta à hora', [srv.cancels, sn && sn.back - ret]); console.log('    regresso: ' + (sn.back - ret) + ' ms');
    ok(so.st === 'done' && /regresso real/.test(so.msg), 'snipe: mostra o regresso medido', so); ok(srv.sends.length === 4, 'cada ordem enviou uma vez', srv.sends.length);
    x.d.querySelector('[data-tab="envio"]').click(); ok(x.d.querySelectorAll('[data-rob="del"]').length === 4 && /Ordens automáticas/.test(x.d.getElementById('tbp-body').textContent), 'lista no Envio');
    x.w.close();
  }
  { // página fechada a meio do envio: não repete
    const n = srv.sends.length, k = 'localhost:' + port + ':tbp_rob_q', o = { id: 'r', kind: 'attack', v: 50001, from: '355|612', to: '370|600', tr: { light: 40 }, arr: Date.now() + 6e5, leave: Date.now(), dur: DUR, before: Object.keys(srv.cmds), st: 'sending' };
    const a = load(port, { store: { [k]: [o] } }); await until(() => a.api.robQ()[0].st === 'fail', 8000);
    ok(a.api.robQ()[0].st === 'fail' && srv.sends.length === n, 'a meio do envio: não volta a enviar', a.api.robQ()[0]); a.w.close();
  }
  { // tropas a menos e dois separadores
    const k = 'localhost:' + port + ':tbp_rob_q', n = srv.sends.length, store = { [k]: [{ id: 'f', kind: 'attack', v: 50001, from: '355|612', to: '371|600', tr: { light: 900 }, arr: Date.now() + 6e5 + 8000, leave: Date.now() + 8000, st: 'wait' }, { id: 'g', kind: 'attack', v: 50001, from: '355|612', to: '372|600', tr: { light: 9 }, arr: Date.now() + 6e5 + 8000, leave: Date.now() + 8000, st: 'wait' }] };
    const a = load(port, { store }), b = load(port, { store }); await until(() => a.api.robQ().every(o => /done|fail/.test(o.st)), 15000);
    ok(/Não há tropas/.test(a.api.robQ()[0].msg), 'tropas a menos: falha e diz quais', a.api.robQ()[0]); ok(srv.sends.length === n + 1, 'dois separadores: um só envio', srv.sends.length - n); a.w.close(); b.w.close();
  }
  { // painel em inglês sem textos por traduzir
    const a = load(port, { store: { tbp_lang: 'en' } }); a.d.querySelector('[data-tab="envio"]').click(); ok(!!a.d.querySelector('[data-rob="snipe"]') && a.api.TMISS.size === 0, 'inglês: tudo traduzido', [...a.api.TMISS]); a.w.close();
    const p = load(port, { store: { tbp_lang: 'en' }, host: 'exemplo.com' }); p.d.querySelector('[data-tab="envio"]').click(); ok(p.api.TMISS.size === 0, 'inglês: aviso traduzido', [...p.api.TMISS]);
  }
  console.log(`\n${pass} testes passaram, ${fail} falharam.`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
