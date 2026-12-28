// Testes automáticos: carregam o userscript montado numa página simulada (jsdom) com fragmentos reais do jogo.
const fs = require('fs'), path = require('path');
const { JSDOM } = require('jsdom');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'atalaia.user.js'), 'utf8');
// As ligações das fixtures foram guardadas como "#ecra-id" (sem tokens); aqui voltam à forma que o jogo usa
const fx = n => fs.readFileSync(path.join(__dirname, 'fixtures', n), 'utf8').replace(/href="#(\w+)(?:-(\d+))?"/g, (m, sc, id) => `href="/game.php?village=50001&screen=${sc}${id ? '&id=' + id : ''}"`);
const NOW = Date.now(), S = Math.floor(NOW / 1000);
let pass = 0, fail = 0; const wins = [];
const ok = (cond, name, extra) => { if (cond) pass++; else { fail++; console.log('  FALHOU: ' + name + (extra !== undefined ? ' -> ' + JSON.stringify(extra) : '')); } };
const eq = (a, b, name) => ok(JSON.stringify(a) === JSON.stringify(b), name, a);

function load({ screen = 'overview', mode = '', body = '', store = {}, player = {}, village = {}, host = 'pt119', domain = 'tribalwars.com.pt', features = {}, pages = {} } = {}) {
  const dom = new JSDOM(`<!doctype html><html><head><meta charset="utf-8"></head><body>${body}</body></html>`, { url: `https://${host}.${domain}/game.php?village=50001&screen=${screen}${mode ? '&mode=' + mode : ''}`, runScripts: 'outside-only' });
  const w = dom.window; wins.push(w);
  w.game_data = { device: 'desktop', screen, features, player: Object.assign({ id: 9, ally: '0', points: '437', incomings: '0', villages: '1', date_started: String(S - 6 * 86400) }, player),
    village: Object.assign({ id: 50001, name: 'Aldeia Exemplo', x: 355, y: 612, wood: 2494, stone: 1841, iron: 366, wood_prod: 0.077, stone_prod: 0.086, iron_prod: 0.075, storage_max: 6420, pop: 575, pop_max: 854, buildings: { main: '10', farm: '11', storage: '10', wall: '10', stable: '3', smith: '5', barracks: '5', place: '1', wood: '11', stone: '11', iron: '11', market: '4' } }, village) };
  w.UI = { SuccessMessage() {}, ErrorMessage() {} };
  w.Timing = { getCurrentServerTime: () => Date.now() };
  w.fetch = async u => { const k = Object.keys(pages).find(p => String(u).includes(p)); return { text: async () => (k ? pages[k] : '') }; };
  w.GM_getValue = (k, d) => (k in store ? store[k] : d); w.GM_setValue = (k, v) => { store[k] = v; }; w.GM_notification = () => {};
  w.unsafeWindow = w; w.scrollTo = () => {};
  if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  const errs = []; const ce = console.error; console.error = (...a) => errs.push(a.map(String).join(' '));
  w.__ATALAIA_TEST__ = {};
  try { w.eval(SRC.replace(/typeof unsafeWindow/g, 'typeof window.unsafeWindow')); } finally { console.error = ce; }
  return { w, d: w.document, api: w.__ATALAIA_TEST__, store, errs };
}
const pending = [], U_KEYS = ['spear', 'sword', 'axe', 'archer', 'spy', 'light', 'marcher', 'heavy', 'ram', 'catapult', 'knight', 'snob'];
const sv = (st, k) => st['pt119:' + k] !== undefined ? st['pt119:' + k] : st[k];
const today = (h, m, s, plusDays = 0) => { const d = new Date(); d.setHours(h, m, s, 0); d.setDate(d.getDate() + plusDays); return d.getTime(); };

console.log('Leitores (fragmentos reais do jogo)');
{ // Recrutar
  const { api, d, store, errs } = load({ screen: 'train', body: fx('train.html') });
  eq(errs, [], 'recrutar: arranca sem erros');
  eq(api.parseTrain(d).tot, { spear: 94, sword: 53, spy: 30, light: 23 }, 'recrutar: totais por unidade');
  const sp = api.parseTrainSplit(d);
  eq(sp.barracks.tot, { spear: 94, sword: 53 }, 'recrutar: quartel'); eq(sp.stable.tot, { spy: 30, light: 23 }, 'recrutar: estábulo');
  eq([sp.barracks.qEnd, sp.stable.qEnd], [0, 0], 'recrutar: sem fila');
  eq(sv(store, 'd_barracks_50001') && sv(store, 'd_barracks_50001').tot, { spear: 94, sword: 53 }, 'recrutar: guardado ao abrir o ecrã');
  ok(/Recrutar/.test(d.querySelector('#tbp-tabs').textContent), 'recrutar: botão do ecrã na navegação');
}
{ // Recrutar com fila (sintético)
  const { api, d } = load({ screen: 'train', body: fx('train-fila.html') });
  const sp = api.parseTrainSplit(d);
  eq(sp.barracks.qEnd, today(23, 50, 0), 'fila: quartel acaba hoje às 23:50'); eq(sp.stable.qEnd, today(0, 15, 30, 1), 'fila: estábulo acaba amanhã às 00:15:30');
  eq([sp.barracks.q, sp.stable.q], [{ spear: 10, sword: 26 }, { light: 2 }], 'fila: unidades em recrutamento (pelo nome e pelo ícone)');
}
{ // Evolução: pontos dos vizinhos por mediana e mais fortes, não pela média
  const base = { t: NOW, R: 15, myPts: 505, ring: [], big: [], bonus: [], tribes: [], conq: [], threats: [], targets: [] };
  const players = [40, 60, 90, 120, 177, 300, 4800].map((p, i) => ({ id: i + 1, name: 'J' + (i + 1), pts: p, d: i + 1 }));
  const { api, errs } = load({ store: { map_50001: Object.assign({ players, nPlayers: 7, ptsStats: { n: 30, med: 95, top: [{ name: 'Grande', pts: 9100, d: 6 }, { name: 'Medio', pts: 4800, d: 7 }] } }, base) } });
  const t = api.renderEvol().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  eq(errs, [], 'evolução: sem erros');
  ok(/30 no raio\): mediana 95 · mais fortes Grande 9 ?100, Medio 4 ?800/.test(t) && !/média/.test(t), 'evolução: mediana e mais fortes', t.slice(0, 400));
  const o = load({ store: { map_50001: Object.assign({ players, nPlayers: 7 }, base) } });
  ok(/vizinhos: mediana 120 · mais fortes J7/.test(o.api.renderEvol().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')), 'evolução: mapa antigo usa os 15 mais próximos');
}
{ // Recrutar no telemóvel (sintético): fila em blocos, só com duração e um X, sem "Cancelar" nem "hoje às"
  const { api, d } = load({ screen: 'train', body: fx('train-fila-movel.html'), device: 'mobile' });
  const sp = api.parseTrainSplit(d), t0 = Date.now();
  eq([sp.barracks.tot, sp.barracks.q], [{ spear: 135, sword: 57 }, { spear: 19, sword: 26 }], 'fila móvel: totais e unidades em recrutamento');
  ok(Math.abs(sp.barracks.qEnd - (t0 + (1 * 3600 + 45 * 60 + 52 + 3 * 3600 + 35 * 60 + 53) * 1000)) < 5000, 'fila móvel: fim pela soma das durações');
}
{ // Plano: unidades em recrutamento contam (57 espadachins + 26 na fila chegam para "ter 60")
  const plan = { steps: [{ t: 'unit', u: 'sword', n: 60 }, { t: 'unit', u: 'spear', n: 200 }] };
  const { api, errs } = load({ store: { plan_50001: plan, d_barracks_50001: { t: NOW, tot: { spear: 135, sword: 57 }, qEnd: NOW + 3600000, q: { spear: 19, sword: 26 } } } });
  eq(errs, [], 'plano com fila: sem erros');
  eq([api.status(plan.steps[0], 0), api.status(plan.steps[1], 1)], ['fila', 'falta'], 'plano: espadachins na fila chegam, lanceiros não');
  eq(api.nextStep() && api.nextStep().i, 1, 'plano: passo seguinte salta o que já está na fila');
  ok(/135 \+ 19 em recrutamento/.test(api.renderPlano().replace(/<[^>]+>/g, ' ')), 'plano: mostra as unidades em recrutamento');
  const old = load({ store: { plan_50001: plan, d_barracks_50001: { t: NOW, tot: { sword: 57 }, qEnd: 0 } } });
  eq(old.api.status(plan.steps[0], 0), 'falta', 'plano: dados antigos sem fila continuam a funcionar');
}
{ // Edifício principal
  const { api, d } = load({ screen: 'main', body: fx('main.html') });
  const m = api.parseMain(d);
  eq(m.q, { iron: 12, wood: 12 }, 'principal: níveis em fila'); eq(m.qEnd, today(23, 13, 8), 'principal: fim da fila');
}
{ // Vista geral: comandos
  const body = fx('overview.html').replace('ENDTIME1', S + 34).replace('ENDTIME2', S + 125).replace('ENDTIME3', S + 480);
  const { api, d } = load({ screen: 'overview', body });
  const c = api.parseCmds(d);
  eq(c.out.map(x => x.type), ['volta', 'volta', 'ataque'], 'comandos: tipos'); eq(c.out[2].to, '349|610', 'comandos: destino do ataque');
  eq(c.out[0].end, (S + 34) * 1000, 'comandos: hora de chegada');
}
{ // Busca
  const html = fx('scavenge.html').replace('RET2', S + 600).replace('RET3', S + 500);
  const { api } = load({ screen: 'place', mode: 'scavenge', body: html });
  const s = api.parseScav(html);
  eq(s.opts.map(o => o.locked), [false, false, false, true], 'busca: opções bloqueadas'); eq(s.opts[0].ret, null, 'busca: opção 1 livre');
  eq([s.opts[1].ret, s.opts[1].units.spear, s.opts[2].units.sword], [(S + 600) * 1000, 61, 16], 'busca: esquadrões fora');
  eq([s.home.spear, s.home.light, s.home.spy], [4, 1, 27], 'busca: tropas em casa'); eq(s.opts[3].unlock, { c: [10000, 12000, 10000], dur: 21600 }, 'busca: custo de desbloqueio');
  const c = api.scavConst(html); eq([c.d1, c.d2, Math.round(c.d3 * 1e4)], [0.45, 1800, 8001], 'busca: constantes da duração');
}
{ // Ferreiro
  const html = fx('smith.html'); const { api, d } = load({ screen: 'smith', body: html });
  const s = api.parseSmith(html, d); eq([s.lv.light, s.lv.axe], [[1, 1], [0, 0]], 'ferreiro: níveis de pesquisa');
}
{ // Ataques a chegar (sintético)
  const body = fx('incomings.html').replace('INC1', '0:40:00').replace('INC2', '1:10:00');
  const { api, d } = load({ screen: 'overview_villages', mode: 'incomings', body, player: { incomings: '2' } });
  const i = api.parseInc(d);
  eq(i.out.length, 2, 'ataques: duas linhas'); eq([i.out[0].from, i.out[0].to, i.out[0].player], [[362, 615], [355, 612], 'Vizinho Mau'], 'ataques: origem, destino e jogador');
  ok(Math.abs(i.out[0].end - (Date.now() + 2400000)) < 5000, 'ataques: hora de chegada pelo contador');
}
{ // Assistente de Saque
  const { d, store, errs } = load({ screen: 'am_farm', body: fx('am_farm.html') });
  eq(errs, [], 'saque: arranca sem erros'); eq(sv(store, 'fa_tpl_50001'), { a: 1201, b: 1202 }, 'saque: modelos A e B'); eq(sv(store, 'fa_lc_50001'), { a: 1, b: 0 }, 'saque: leves por modelo');
  ok(/A mostrar 2 de 2\. 2 voltaram cheias/.test(d.querySelector('#tbp-fs').textContent), 'saque: cargas cheias (max_loot/1@2x)', d.querySelector('#tbp-fs').textContent);
}

{ // Assistente de Saque na versão móvel (aldeia em duas linhas): Enviar A tem de encontrar o botão na linha de baixo
  const { w, d, errs } = load({ screen: 'am_farm', body: fx('am_farm-movel.html'), store: { fa_tpl_50001: { a: 1201, b: 1202 } } });
  const sent = []; w.Accountmanager = { farm: { sendUnits(l, t, tp) { sent.push([t, tp]); return false; } } };
  d.querySelectorAll('a.farm_icon').forEach(a => a.addEventListener('click', () => { const m = a.getAttribute('onclick').match(/(\d+), (\d+)\)/); sent.push([+m[1], +m[2]]); }));
  Object.defineProperty(w.HTMLElement.prototype, 'offsetParent', { get() { return this.style.display === 'none' ? null : this.parentNode; } });
  eq(errs, [], 'saque móvel: arranca sem erros');
  const btn = d.querySelector('[data-tap="a"]');
  btn.dispatchEvent(new w.Event('click', { bubbles: true }));
  eq(sent, [[60232, 1201]], 'saque móvel: Enviar A encontra o botão na linha de baixo');
  ok(/A mostrar 2 de 2\. 2 voltaram cheias/.test(d.querySelector('#tbp-fs').textContent), 'saque móvel: grupos contados', d.querySelector('#tbp-fs').textContent);
}

{ // Edifício principal com blocos em vez de linhas (versão móvel): o painel não pode ficar vazio
  const plan = { steps: [{ t: 'build', b: 'wood', lvl: 12 }] };
  const { d, errs } = load({ screen: 'main', body: fx('main-movel.html'), store: { plan_50001: plan } });
  eq(errs, [], 'principal móvel: sem erros');
  ok(/Próxima obra do plano/.test(d.querySelector('#tbp-ctx').textContent) && d.querySelectorAll('#tbp-tabs button').length > 3, 'principal móvel: ferramentas e navegação desenhadas', d.querySelector('#tbp').textContent.slice(0, 120));
  ok(/próximo do plano/.test(d.getElementById('main_buildrow_wood').textContent), 'principal móvel: Bosque marcado');
  ok(d.getElementById('main_buildrow_wood').classList.contains('tbp-buildhl'), 'principal móvel: linha marcada a verde');
}

{ // Botão Construir no painel: encontra o do jogo mesmo fora da linha do edifício; nunca Premium, Demolição ou outro nível
  const V9 = { wood: 9000, stone: 9000, iron: 9000, storage_max: 20000 }, store = { plan_50001: { steps: [{ t: 'build', b: 'wood', lvl: 12 }] } };
  const href = x => '/game.php?village=50001&amp;screen=main&amp;action=upgrade_building&amp;id=wood&amp;type=main' + (x || '');
  const cheap = `<a id="main_buildlink_wood_cheap" class="btn btn-bcr" data-building="wood" data-level-next="12" href="${href('&amp;cheap')}">-20%</a>`;
  const go = (extra, o) => load(Object.assign({ screen: 'main', body: fx('main-movel.html').replace(/<\/div>\s*$/, extra + '</div>'), village: V9, store: JSON.parse(JSON.stringify(store)) }, o || {}));
  const hit = (d, sel) => { let n = 0; const a = d.querySelector(sel); a.addEventListener('click', e => { e.preventDefault(); n++; }); let c = 0; const ch = d.querySelector('#main_buildlink_wood_cheap'); if (ch) ch.addEventListener('click', e => { e.preventDefault(); c++; }); const b = d.getElementById('tbp-bnow'); if (b) b.click(); return [!!b, n, c]; };
  for (const [nome, html, sel] of [
    ['id', cheap + '<div><a id="main_buildlink_wood_12" class="btn" href="#">Construir</a></div>', '#main_buildlink_wood_12'],
    ['data-building', cheap + '<div><a class="btn btn-build x" data-building="wood" href="#">Nível 12</a></div>', '.x'],
    ['endereço', cheap + `<div><a class="btn x" href="${href()}">Nível 12</a></div>`, '.x']]) {
    const { d, errs } = go(html); eq([hit(d, sel), errs], [[true, 1, 0], []], 'principal móvel: botão Construir no painel (' + nome + ')');
  }
  const no = (h, o) => !go(h, o).d.getElementById('tbp-bnow');
  ok(no(cheap), 'principal móvel: só com o botão Premium não há Construir');
  ok(no('<a id="main_buildlink_wood_13" class="btn btn-build" data-building="wood" data-level-next="13" href="#">Nível 13</a>'), 'principal móvel: botão de outro nível não serve');
  ok(no('<a id="main_buildlink_wood_12" class="btn btn-build" data-building="wood" href="#">Nível 12</a>', { mode: 'destroy' }), 'principal: na Demolição nunca há Construir');
  const { d, api } = go('<div><a id="main_buildlink_wood_12" style="display:none" class="btn btn-build" data-building="wood" href="#">Nível 12</a><div class="inactive">A fila está cheia</div></div>');
  ok(!d.getElementById('tbp-bnow') && /não deixa construir: A fila está cheia/.test(d.getElementById('tbp-ctx').textContent), 'principal móvel: fila cheia mostra o motivo do jogo', d.getElementById('tbp-ctx').textContent);
  // o jogo volta a mostrar o botão (só muda o estilo): o painel acompanha sozinho
  d.getElementById('main_buildlink_wood_12').style.display = ''; d.querySelector('.inactive').style.display = 'none';
  api.ctxAgain(); ok(d.getElementById('tbp-bnow'), 'principal móvel: o botão aparece quando o jogo o liberta');
}

{ // Fila de obras noutra estrutura (sem classes buildorder_): reconhecer pelo nome; sem fila à vista, não apagar nada
  const { api, w } = load({ screen: 'main', body: fx('main.html') });
  const doc = h => new w.DOMParser().parseFromString(h, 'text/html');
  const m = api.parseMain(doc('<div id="buildqueue"><div class="q"><span>Bosque</span> Nível 12 <span>hoje às 23:13:08</span></div><div class="q"><span>Mina de Ferro</span> Nível 12 <span data-endtime="1797805567"></span></div></div>'));
  eq(Object.keys(m.q).sort().map(k => k + m.q[k]), ['iron12', 'wood12'], 'fila móvel: edifícios reconhecidos pelo nome');
  eq(api.parseMain(doc('<div id="buildings_mobile"><div id="main_buildrow_main">Edifício principal</div></div>')), null, 'fila móvel: sem fila à vista não devolve nada');
  const mob = api.parseMain(doc('<div id="content_value"><div class="box"><h2 class="head">Fila de construção</h2><div class="content"><div class="entry"><img src="x"><div><b>Poço de Argila (nível 12)</b><br>0:45:22 - amanhã às 00:15:58 <a class="btn">-50%</a> <a class="btn">Cancelar</a></div></div></div></div><div class="list"><div><b>Edifício principal (10)</b> 908 908 706 Recursos disponíveis amanhã às 00:03</div><div><b>Quartel (5)</b> <a class="btn">Expandir para o nível 6</a></div></div></div>'));
  eq([mob.q, mob.qEnd], [{ stone: 12 }, today(0, 15, 58, 1)], 'fila móvel real: Poço de Argila (nível 12), acaba amanhã às 00:15:58');
}

console.log('Configurações do mundo');
{
  const { api } = load();
  const w = api.parseWorldXml(fx('get_config.xml'), fx('get_unit_info.xml'), fx('get_building_info.xml'));
  eq([w.cfg.speed, w.cfg.unitSpeed, w.cfg.nightStart, w.cfg.nightEnd, w.cfg.newbieDays, w.cfg.snobDist, w.cfg.cancelSec], [1.5, 0.6, 23, 8, 5, 100, 600], 'mundo: configuração'); eq(w.cfg.coin, [28000, 30000, 25000], 'mundo: custo da moeda');
  eq([w.units.light.carry, w.units.light.pop, Math.round(w.units.snob.speed * 100)], [80, 4, 3889], 'mundo: unidades'); eq([w.builds.main.c, w.builds.main.f, w.builds.main.max], [[90, 80, 70], [1.26, 1.275, 1.26], 30], 'mundo: edifícios');
  w.cfg.newbieDays = 7; w.units.light.carry = 100; api.applyWorld(w);
  eq([api.WORLD.newbieDays, api.U.light[3]], [7, 100], 'mundo: valores lidos substituem os de recurso');
}

console.log('Regras');
{
  const { api } = load();
  const p = api.scavPlan({ spear: 100, sword: 50 }, [0, 1, 2], { d1: 0.45, d2: 1800, d3: 0.8001102 }, 'max', 0);
  { const used = p.out.filter(o => o.R), ts = used.map(o => o.t); ok(used.length === 2 && used.every(o => o.i > 0) && Math.max(...ts) / Math.min(...ts) < 1.05, 'busca: opções usadas acabam quase ao mesmo tempo e a opção de 10% fica de fora', p.out.map(o => [o.i, o.R, Math.round(o.t)])); } ok(p.out.reduce((a, o) => a + (o.units.spear || 0), 0) === 100, 'busca: usa todas as tropas no modo máximo');
  eq(api.guessUnit(7.6 * 10 * 60, 7.6)[0], 'spy', 'ataque: velocidade de batedor'); eq(api.guessUnit(7.6 * 38.888889 * 60, 7.6)[0], 'snob', 'ataque: velocidade de nobre');
  eq(api.cost('main', 11), [908, 908, 706], 'custos: Edifício principal 11 como no jogo');
}
{ // Situação: ataque real com defesa em busca, e ataque a outra aldeia
  const store = { tbp_villages: { 50001: { name: 'A', x: 355, y: 612, t: NOW }, 80000: { name: 'Segunda', x: 400, y: 600, t: NOW } },
    d_main_80000: { t: NOW, q: {}, qEnd: NOW - 1000 },
    d_scav_50001: { t: NOW, home: { spear: 4 }, opts: [{ locked: false, ret: NOW + 3 * 3600000, units: { spear: 90, sword: 50 } }, { locked: false }, { locked: true }, { locked: true }] },
    d_inc_50001: { t: NOW, out: [{ id: '1', end: NOW + 3600000, from: [362, 615], to: [355, 612], player: 'X' }, { id: '2', end: NOW + 7200000, from: [362, 615], to: [400, 600], player: 'X' }] },
    tbp_seen: { 1: { R: 7.6 * 38.888889 * 60, t: NOW }, 2: { R: 600, t: NOW } } };
  const { api, d, errs } = load({ store, player: { incomings: '2', villages: '2' } });
  const sit = api.situation();
  eq(errs, [], 'situação: sem erros'); eq([sit.level, sit.real.length, sit.away, sit.unread], [2, 1, 1, 0], 'situação: 1 ataque real aqui, 1 a outra aldeia');
  eq(sit.lateU, { spear: 90, sword: 50 }, 'situação: tropas em busca que voltam depois do ataque'); eq(sit.wallTarget, 20, 'situação: muralha 20 com ataque real');
  const ov = api.otherVillages(); eq([ov.length, ov[0].name, ov[0].todo], [1, 'Segunda', ['obras paradas']], 'várias aldeias: resumo da outra aldeia');
  ok(/Em risco/.test(d.querySelector('#tbp-body').textContent) && /Outras aldeias/.test(d.querySelector('#tbp-body').textContent), 'resumo: estado e bloco das outras aldeias');
}
{ // Vizinho fraco não é ameaça
  const store = { map_50001: { t: NOW, R: 15, myPts: 437, ring: [], big: [], bonus: [], players: [], tribes: [], nPlayers: 0, conq: [], threats: [{ id: 5, name: 'tozada', pts: 995, d: 9.5, grow: 186 }] } };
  const { api } = load({ store });
  const sit = api.situation(); eq([sit.level, sit.threats.length, sit.wallTarget], [0, 0, 0], 'vizinhos: 995 pontos não é ameaça para quem tem 437');
}

console.log('Busca enviada');
{ // Depois de um envio aceite: tropas saem de casa e a opção fica ocupada, pela fórmula do jogo
  const { api } = load({});
  const d = { t: NOW - 60000, home: { spear: 300, sword: 10 }, opts: [{ locked: false }, { locked: false }, { locked: true }, { locked: true }] };
  const c = { d1: 0.45, d2: 1800, d3: 0.8 }, n = api.scavAfterSend(d, [{ i: 0, units: { spear: 120 } }, { i: 1, units: { spear: 180, sword: 10 } }], c, NOW);
  eq([n.home.spear, n.home.sword, n.opts[0].units, n.opts[2].locked, d.home.spear], [0, 0, { spear: 120 }, true, 300], 'busca enviada: tropas fora, original intacto');
  const t0 = Math.round(api.scavDur({ spear: 120 }, 0, c)); ok(t0 > 1800 && n.opts[0].ret === NOW + t0 * 1000, 'busca enviada: regresso pela fórmula do jogo', [t0, n.opts[0].ret - NOW]);
  eq(api.scavAfterSend(d, [], c, NOW), null, 'busca enviada: sem pedidos não mexe');
}
{ // Ferreiro: os níveis no código da página não mudam depois de uma pesquisa: a página não os volta a gravar
  const body = '<div id="content_value"><script>var t={"spear":{"id":"spear","name":"Lanceiro","level":"1","level_after":1}};</script><table><tr><td>x</td></tr></table></div>';
  const { d, store, errs } = load({ screen: 'smith', body });
  eq(errs, [], 'ferreiro: sem erros'); const k = Object.keys(store).find(x => /d_smith_50001$/.test(x));
  ok(k && sv(store, 'd_smith_50001').lv.spear[1] === 1, 'ferreiro: lido ao abrir', k && store[k]);
  store[k] = JSON.parse(JSON.stringify(store[k])); store[k].lv.spear = [1, 2];
  d.querySelector('#content_value td').appendChild(d.createElement('span'));
  pending.push(new Promise(r => setTimeout(r, 1000)).then(() => eq(store[k].lv.spear, [1, 2], 'ferreiro: mudanças na página não regravam os níveis velhos')));
}
{ // Busca no Resumo: só sugere o que o jogo aceita (10 ou mais de população das tropas que vão)
  const sc = home => ({ d_scav_50001: { t: NOW, home, opts: [{ locked: false }, { locked: false }, { locked: true }, { locked: true }] } });
  const rows = (home, extra) => { const { api } = load({ store: Object.assign(sc(home), extra || {}) }); return api.rowsAgora().map(r => r.html || r.label || '').join(' | '); };
  ok(!/Lançar busca|Busca até|Só busca curta/.test(rows({ spear: 9 })), '9 lanceiros: sem sugestão de busca');
  ok(!/Lançar busca|Busca até/.test(rows({ spear: 9, knight: 1 }, { tbp_scav_cfg: { mode: 'max', h: 8, use: { spear: 1, knight: 1 } } })), '9 lanceiros + paladino (mesmo marcado): o paladino nunca vai à busca');
  const r2 = rows({ spear: 10, knight: 1 }); ok(/Lançar busca/.test(r2) && !/unit_knight|Paladino/.test(r2), '10 lanceiros + paladino: sugere sem o paladino', r2);
  { const { api } = load({}); const p = api.scavPlan({ spear: 100, knight: 1 }, [0, 1], { d1: 0.45, d2: 1800, d3: 0.8 }, 'max', 8); ok(p && p.out.every(o => !(o.units.knight > 0)), 'calculadora: o paladino nunca entra na busca', p && p.out); }
  ok(/Lançar busca/.test(rows({ spear: 10 })), '10 lanceiros: sugere');
}
console.log('Noite');
{ // Dia e noite pelo bónus noturno do mundo, não pelo sono gravado no plano
  const store = { plan_50001: { steps: [], sleep: [1, 10] } };
  const { api } = load({ store });
  eq(api.sleepWin(), [23, 8], 'noite: PT119 usa o bónus noturno do mundo (23h às 8h), não o sono antigo do plano');
  const at = h => { const d = new Date(); d.setHours(h, 33, 0, 0); return d.getTime(); };
  eq([api.inNight(at(9)), api.inNight(at(23)), api.inNight(at(3)), api.inNight(at(8)), api.inNight(at(22))], [false, true, true, false, false], 'noite: 9h33 é dia, 23h e 3h são noite');
  api.WORLD.nightMode = 2; eq(api.sleepWin(), [23, 8], 'noite: mundo com escolha, sem escolha guardada = 23h às 8h');
  const { api: a2 } = load({ store: { night: { s: 0, e: 7 } } }); a2.WORLD.nightMode = 2; eq(a2.sleepWin(), [0, 7], 'noite: escolha das Opções');
  a2.WORLD.nightMode = 1; eq(a2.sleepWin(), [23, 8], 'noite: mundo com horas fixas ignora a escolha');
  a2.WORLD.nightOn = false; eq([a2.sleepWin(), a2.inNight(at(3))], [[0, 7], false], 'noite: mundo sem bónus usa a escolha e não marca bónus');
  const cfg = fx('get_config.xml').replace('<active>1</active>', '<active>2</active>'), { api: a3 } = load({});
  a3.applyWorld(a3.parseWorldXml(cfg, null, null)); eq([a3.WORLD.nightOn, a3.WORLD.nightMode], [true, 2], 'noite: night.active 2 lido como escolha do jogador');
}
{ // Às 9h33, com o mundo 23h às 8h: nada de "antes de dormir" nem busca da noite
  const store = { plan_50001: { steps: [], sleep: [1, 10] }, d_scav_50001: { t: NOW, home: { spear: 40, light: 3 }, opts: [{ locked: false }, { locked: false }, { locked: true }, { locked: true }] } };
  const { api } = load({ store, village: { wood: 6000, stone: 6000, iron: 6000 } });
  const h = new Date().getHours(), w = api.wakeWindow();
  ok(w.inside === (h >= 23 || h < 8), 'noite: dentro da noite só entre as 23h e as 8h', w);
}

console.log('Novidades 5.6');
{ // Antes de dormir: bloco único, sem as linhas soltas da noite
  const h = new Date().getHours(), sl = [(h + 1) % 24, (h + 9) % 24];
  const store = { plan_50001: { steps: [] }, night: { s: sl[0], e: sl[1] }, d_scav_50001: { t: NOW, home: { spear: 40, light: 3 }, opts: [{ locked: false }, { locked: false }, { locked: true }, { locked: true }] } };
  const { api, d, errs } = load({ store, village: { wood: 6000, stone: 6000, iron: 6000 } });
  api.WORLD.nightMode = 2; // mundo em que cada jogador escolhe a hora do bónus noturno
  eq(errs, [], 'noite: sem erros');
  const nq = api.nightQueue(); ok(nq.need > 0 && nq.n > 0 && nq.n <= nq.need, 'noite: fila noturna calculada', nq);
  const rows = api.rowsAgora(), night = rows.filter(r => r.sev === 2).map(r => r.html).join(' | ');
  ok(/Busca até às/.test(night) && /Fila noturna/.test(night), 'noite: busca e fila dentro do bloco', night);
  ok(!rows.some(r => r.sev <= 1 && /Noite:|Antes de dormir, gasta/.test(r.html || r.label || '')), 'noite: sem linhas soltas repetidas');
  d.querySelector('[data-tab="agora"]').click(); ok(/Antes de dormir/.test(d.querySelector('#tbp-body').textContent), 'noite: bloco visível no resumo');
}
{ // Mercado: só aconselha quando antecipa a obra
  const store = { plan_50001: { steps: [{ t: 'build', b: 'wall', L: 11 }] } };
  const { api } = load({ store, village: { wood: 5000, stone: 100, iron: 3000, stone_prod: 0.01, buildings: { main: '10', farm: '11', storage: '10', wall: '10', stable: '3', smith: '5', barracks: '5', place: '1', wood: '11', stone: '11', iron: '11', market: '4' } } });
  const mk = api.marketAdvice(); ok(mk && mk.to === 1 && mk.n > 0 && mk.n <= 4000, 'mercado: troca madeira por argila', mk);
  const { api: a2 } = load({ store, village: { buildings: { main: '10', market: '0', wall: '10' } } });
  eq(a2.marketAdvice(), null, 'mercado: sem mercado não aconselha');
  // Falta madeira e argila, sobra ferro: duas ofertas (ferro por madeira e ferro por argila), não só a da maior falta
  const st3 = { plan_50001: { steps: [{ t: 'build', b: 'wood', lvl: 18 }] } };
  const { api: a3 } = load({ store: st3, village: { wood: 610, stone: 170, iron: 8075, wood_prod: 0.01, stone_prod: 0.01, iron_prod: 0.01, storage_max: 20000, buildings: { main: '15', farm: '16', storage: '18', wall: '10', stable: '3', smith: '5', barracks: '10', place: '1', wood: '17', stone: '16', iron: '15', market: '10' } } });
  const m3 = a3.marketAdvice(), pairs = m3 ? m3.list.map(o => o.from + '>' + o.to).sort() : [];
  eq(pairs, ['2>0', '2>1'], 'mercado: ferro a mais dividido em madeira e argila', m3);
  const c3 = m3 && m3.nb.c; ok(m3 && m3.list.every(o => o.n >= 300) && m3.list.reduce((a, o) => a + o.n, 0) <= 8075 - c3[2] + 100, 'mercado: não oferece o ferro que a obra precisa', m3);
  { const { d } = load({ store: st3, village: { wood: 610, stone: 170, iron: 8075, wood_prod: 0.01, stone_prod: 0.01, iron_prod: 0.01, storage_max: 20000, buildings: { main: '15', farm: '16', storage: '18', wall: '10', stable: '3', smith: '5', barracks: '10', place: '1', wood: '17', stone: '16', iron: '15', market: '10' } } });
    d.querySelector('[data-tab="agora"]').click(); const t = d.querySelector('#tbp-body').textContent; ok(/Mercado: oferece .* e /.test(t), 'mercado: o Resumo mostra as duas ofertas', t.slice(0, 300)); }
  // Muralha puxa argila: com os três iguais, a argila recebe de madeira e de ferro, na proporção do custo da obra
  { const { api: a4 } = load({ store: { plan_50001: { steps: [{ t: 'build', b: 'wall', lvl: 15 }] } }, village: { wood: 1500, stone: 1500, iron: 1500, wood_prod: 0.01, stone_prod: 0.01, iron_prod: 0.01, storage_max: 20000, buildings: { main: '15', farm: '16', storage: '18', wall: '14', stable: '3', smith: '5', barracks: '10', place: '1', wood: '17', stone: '16', iron: '15', market: '10' } } });
    const m4 = a4.marketAdvice(), c4 = m4 && m4.nb.c, after = [1500, 1500, 1500]; if (m4) m4.list.forEach(o => { after[o.to] += o.n; after[o.from] -= o.n; });
    const ratio = c4 ? c4.map(x => x / c4.reduce((a, y) => a + y, 0)) : [], got = after.map(x => x / 4500);
    ok(m4 && m4.list.every(o => o.to === 1) && ratio.every((x, k) => Math.abs(x - got[k]) < 0.05), 'mercado: muralha, recursos repartidos pela proporção do custo (argila)', [m4 && m4.list, ratio, got]); }
}
{ // Comboio de nobres e atalho para o snipe
  const store = { d_inc_50001: { t: NOW, out: [{ id: '1', end: NOW + 3600000, from: [362, 615], to: [355, 612], player: 'X' }, { id: '2', end: NOW + 3600400, from: [362, 615], to: [355, 612], player: 'X' }] },
    tbp_seen: { 1: { R: 35 * 38.888889 * 60, t: NOW }, 2: { R: 35 * 38.888889 * 60, t: NOW } } };
  const { d, store: st, errs } = load({ store, player: { incomings: '2' } });
  eq(errs, [], 'comboio: sem erros');
  ok(/comboio de 2/.test(d.querySelector('#tbp-body').textContent), 'comboio: dois ataques do mesmo sítio no mesmo segundo');
  const sn = d.querySelector('#tbp-body [data-snipe]'); ok(sn, 'snipe: ligação no ataque provável');
  if (sn) { sn.click(); ok(/^\d\d:\d\d:\d\d\.000$/.test((sv(st, 'tbp_sendcfg') || {}).cr || ''), 'snipe: hora de regresso preenchida', sv(st, 'tbp_sendcfg')); }
}
{ // Nobre: requisitos e alvos
  const store = { map_50001: { t: NOW, R: 15, myPts: 437, ring: [], big: [], bonus: [], players: [], tribes: [], nPlayers: 0, conq: [], threats: [], targets: [{ id: 3, x: 358, y: 615, p: 450, b: 2, d: 4.2, h: 2.1, kind: 'barb' }] } };
  const { api, errs } = load({ store });
  const html = api.renderNobre(); eq(errs, [], 'nobre: sem erros');
  ok(/Academia/.test(html) && /358\|615/.test(html) && !/NaN|undefined/.test(html), 'nobre: caminho e alvo', html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
}
{ // Farm: histórico das cargas marca bárbaras sempre cheias e esgotadas
  const body = fx('am_farm.html').replace(/max_loot\/1@2x/, 'max_loot/0@2x');
  const ids = [...body.matchAll(/id="village_(\d+)"/g)].map(m => +m[1]);
  const store = { fa_hist_50001: Object.fromEntries(ids.map(i => [i, { t: NOW, w: 1, b: '00' }])) };
  const { d, store: st, errs } = load({ screen: 'am_farm', body, store });
  eq(errs, [], 'farm histórico: sem erros');
  const h = sv(st, 'fa_hist_50001') || {}, marked = Object.values(h).filter(x => x.b.length === 3);
  ok(marked.length >= 1 && /esgotada/.test(d.querySelector('#plunder_list').textContent), 'farm histórico: 3 cargas vazias seguidas marcam "esgotada"', h);
  ok(d.querySelector('#tbp-fso'), 'farm: ordenar por rendimento disponível');
}

console.log('Mundo e conta (6.0)');
{ // Armazenamento por mundo: o PT119 lê as chaves antigas, outro mundo não
  const old = { plan_50001: { steps: [{ t: 'build', b: 'wall', lvl: 15 }] } };
  const { api: a1, store: s1 } = load({ store: Object.assign({}, old) });
  ok(s1['pt119:plan_50001'] === undefined, 'mundo: ler não copia nada');
  const { d: d2, store: s2 } = load({ host: 'pt120', store: Object.assign({}, old) });
  ok(!/Muralha 15/.test(d2.querySelector('#tbp').textContent), 'mundo: o PT120 não vê o plano do PT119');
  ok(Object.keys(s2).every(k => !/^[a-z]/.test(k) || /^(pt120:|tbp_(pos|size|min|tab|every|auto|world_))|^plan_50001$/.test(k)), 'mundo: escritas do PT120 com prefixo', Object.keys(s2));
}
{ // Mundo com arqueiros e sem busca nem paladino
  const cfg = fx('get_config.xml').replace('<archer>0</archer>', '<archer>1</archer>').replace('<knight>3</knight>', '<knight>0</knight>').replace('<scavenging>1</scavenging>', '<scavenging>0</scavenging>');
  const ui = fx('get_unit_info.xml').replace(/<knight>[\s\S]*?<\/knight>/, '').replace('</spear>', '</spear><archer><build_time>800</build_time><pop>1</pop><speed>20</speed><attack>15</attack><defense>50</defense><defense_cavalry>40</defense_cavalry><defense_archer>5</defense_archer><carry>10</carry></archer>');
  const { api, errs } = load({});
  const w = api.parseWorldXml(cfg, ui, fx('get_building_info.xml')); api.applyWorld(w); delete api.WORLD.builds; // a fixture só traz 2 edifícios
  eq(errs, [], 'mundo arqueiros: sem erros');
  eq([api.HAS('archer'), api.HAS('knight'), api.WORLD.scav, api.WORLD.archer], [true, false, 0, 1], 'mundo arqueiros: unidades e busca lidas');
  const p = api.roleTemplate('def'); ok(p.steps.some(s => s.u === 'archer') && !p.steps.some(s => s.u === 'knight'), 'mundo arqueiros: plano defensivo com arqueiros');
}
const ACCP = { 'mode=prod': fx('acc-prod.html'), 'mode=buildings': fx('acc-builds.html'), 'mode=units': fx('acc-units.html') };
{ // Leitores das Visualizações
  const { api, w } = load({});
  const doc = h => new w.DOMParser().parseFromString(h, 'text/html');
  const p = api.parseProd(doc(ACCP['mode=prod']));
  eq(p && Object.keys(p).length, 3, 'conta: produção com 3 aldeias');
  eq(p && [p[80001].r, p[80001].cap, p[80001].mer, p[80001].pop, p[80001].qB, p[50001].qB, p[80001].pts], [[6300, 6350, 6400], 6420, [10, 10], [900, 900], false, true, 1500], 'conta: produção lida');
  const b = api.parseBuilds(doc(ACCP['mode=buildings'])); eq(b && [b[80001].L.main, b[80001].L.wood, b[50001].L.storage], [20, 25, 10], 'conta: edifícios lidos');
  const u = api.parseUnits(doc(ACCP['mode=units'])); eq(u && [u[80001].own.spear, u[80001].own.heavy, u[80002].own.snob, u[80002].own.axe], [3000, 200, 1, 2000], 'conta: tropas lidas');
}
{ // Sincronização, triagem, recursos, apoio, operação e separador
  const store = { tbp_roles: { 50001: 'coin' }, d_inc_50001: { t: NOW, out: [{ id: '9', end: NOW + 8 * 3600000, from: [350, 630], to: [362, 618], player: 'X' }] }, tbp_seen: { 9: { R: 8 * 3600, t: NOW } } };
  const { api, d, errs } = load({ store, pages: ACCP, player: { villages: '3', incomings: '1' }, features: { Premium: { active: true } } });
  pending.push(api.refreshAcc(true).then(okR => {
    ok(okR && api.accData() && Object.keys(api.accData().v).length === 3, 'conta: lida com 3 pedidos');
    const tri = api.triage(); ok(tri.length >= 2 && tri[0].v.id === 80001, 'conta: aldeia atacada e cheia primeiro', tri.map(r => r.v.name + ':' + r.why.map(x => x.txt).join(',')));
    const tr = api.transfers(); ok(tr.length && tr.every(t => t.from !== t.to && t.a.reduce((s, n) => s + n, 0) >= 1000), 'conta: envios de recursos', tr);
    const sp = api.supportPlan(api.situation()); ok(sp.length === 1 && sp[0].tv && sp[0].tv.id === 80001, 'conta: apoio para a aldeia atacada', sp);
    const op = api.opPlan({ x: 350, y: 605, arr: NOW + 10 * 3600000, kind: 'ataque' }); ok(op.length === 1 && op[0].v.id === 80002, 'conta: operação só com quem tem aríetes', op.map(x => x.v.name));
    d.querySelector('[data-tab="conta"]').click();
    const t = d.querySelector('#tbp-body').textContent; eq(errs, [], 'conta: sem erros');
    ok(/Precisam de ti/.test(t) && /Seguinte/.test(t) && !/undefined|NaN/.test(t), 'conta: separador desenhado', t.slice(0, 300));
    d.querySelector('[data-tab="agora"]').click(); ok(/aldeias precisam de ti/.test(d.querySelector('#tbp-body').textContent), 'conta: linha no Resumo');
  }).catch(e => ok(false, 'conta: exceção', String(e && e.stack))));
}
{ // Mercado: preenche o envio planeado; praça: operação; saque: bárbaras de outra aldeia escondidas
  const tr = [{ from: 50001, to: 80001, fromN: 'A', toN: 'Segunda', tx: 362, ty: 618, a: [1000, 2000, 0], d: 9.2 }];
  const body = '<div id="content_value"><form><input name="wood"><input name="stone"><input name="iron"><input name="x"><input name="y"><input type="submit" value="OK"></form></div>';
  const { d, errs } = load({ screen: 'market', mode: 'send', body, store: { acc_tr: tr } });
  eq(errs, [], 'mercado: sem erros'); const b = d.querySelector('[data-mt]'); ok(b, 'mercado: envio planeado mostrado');
  let subm = false; d.addEventListener('submit', e => { e.preventDefault(); subm = true; }, true);
  if (b) { b.click(); eq(['wood', 'stone', 'x', 'y'].map(n => d.querySelector(`input[name="${n}"]`).value), ['1000', '2000', '362', '618'], 'mercado: quantidades e destino preenchidos'); ok(subm, 'mercado: Enviar submete o formulário'); }
  const acc = { t: NOW, v: { 50001: { id: 50001, name: 'A', x: 355, y: 612, own: { ram: 10, axe: 100 } } } };
  const { d: d2, errs: e2 } = load({ screen: 'place', body: '<div id="content_value"><input id="inputx" name="x"><input id="inputy" name="y"></div>', store: { acc, tbp_ops: [{ x: 350, y: 605, arr: NOW + 5 * 3600000, kind: 'ataque' }] } });
  eq(e2, [], 'praça: sem erros'); const f = d2.getElementById('tbp-opf'); ok(f, 'praça: operação mostrada');
  if (f) { f.click(); eq([d2.getElementById('inputx').value, d2.getElementById('inputy').value], ['350', '605'], 'praça: alvo preenchido'); }
  const { d: d3, errs: e3 } = load({ screen: 'am_farm', body: fx('am_farm.html'), store: { tbp_villages: { 50001: { name: 'A', x: 355, y: 612, t: NOW }, 80001: { name: 'B', x: 359, y: 613, t: NOW } }, tbp_farm: { r: 30, mine: 1 } } });
  eq(e3, [], 'saque várias aldeias: sem erros');
  const hidden = [...d3.querySelectorAll('#plunder_list tr[id^="village_"]')].filter(r => r.style.display === 'none' && /359\|613/.test(r.textContent));
  ok(d3.getElementById('tbp-fm') && hidden.length === 1, 'saque: bárbara mais perto de outra aldeia escondida');
}
{ // Recrutar sugerido: um toque preenche e submete o formulário do jogo
  const { d, errs } = load({ screen: 'train', body: fx('train.html'), village: { wood: 6000, stone: 6000, iron: 6000 } });
  let sub = null; d.addEventListener('submit', e => { e.preventDefault(); sub = [...d.querySelectorAll('#train_form input[name]')].filter(i => i.value && U_KEYS.includes(i.name)).map(i => i.name); }, true);
  const b = d.getElementById('tbp-rf2'); eq([errs.length, b && b.textContent], [0, 'Recrutar'], 'recrutar: botão Recrutar');
  if (b) { b.click(); ok(sub && sub.length > 0, 'recrutar: formulário submetido com as quantidades', sub); }
}
{ // Custo da próxima obra: só o recurso que falta fica a vermelho, e deixa de estar quando chega
  const { d, w, api } = load({ screen: 'main', body: fx('main-movel.html'), village: { wood: 9000, stone: 10, iron: 9000, storage_max: 20000 }, store: { plan_50001: { steps: [{ t: 'build', b: 'wood', lvl: 12 }] } } });
  const td = () => d.querySelector('#tbp-ctx td.big').nextElementSibling, red = () => [...td().querySelectorAll('.icon')].map(i => !!(i.nextElementSibling && i.nextElementSibling.matches('.warn')));
  eq(red(), [false, true, false], 'principal: só o recurso em falta a vermelho');
  const dn = w.Date.now; w.Date.now = () => dn() + 9e8; api.ctxAgain(); // dez dias de produção
  eq(red(), [false, false, false], 'principal: sem vermelho quando o recurso chega');
}

{ // Menu do 1.º botão e Construir direto
  const { d, errs } = load({ screen: 'overview' });
  const b = d.querySelector('[data-tab="aqui"]'); ok(b && /Ecrãs/.test(b.textContent), 'menu: botão Ecrãs sem ferramentas nesta página');
  b.click(); const m = d.getElementById('tbp-go'); ok(m && !m.hidden && m.querySelectorAll('a').length >= 8 && /screen=am_farm/.test(m.innerHTML), 'menu: ecrãs do jogo com ligação direta');
  b.click(); ok(m.hidden, 'menu: segundo toque fecha'); eq(errs, [], 'menu: sem erros');
  const body = fx('main.html').replace('<span>Nível 11</span></td>', '<span>Nível 11</span></td><td><a class="btn btn-bcr" data-building="stone" href="#cheap" title="20% mais barato">-20%</a><a class="btn btn-build" data-building="stone" href="#">Nível 12</a></td>');
  const { d: d2 } = load({ screen: 'main', body, village: { wood: 9000, stone: 9000, iron: 9000, storage_max: 20000 }, store: { plan_50001: { steps: [{ t: 'build', b: 'stone', lvl: 30 }] } } });
  let clicked = 0; const gb = d2.querySelector('#main_buildrow_stone a.btn-build'); if (gb) gb.addEventListener('click', e => { e.preventDefault(); clicked++; });
  const bn = d2.getElementById('tbp-bnow'); ok(bn, 'principal: botão Construir com recursos prontos', d2.getElementById('tbp-ctx').textContent);
  let cheap = 0; d2.querySelector('#main_buildrow_stone a.btn-bcr').addEventListener('click', e => { e.preventDefault(); cheap++; });
  if (bn) { bn.click(); eq([clicked, cheap], [1, 0], 'principal: Construir usa o botão normal, nunca o de pontos Premium'); }
  // se o jogo perguntar por pontos Premium, o Atalaia cancela e desmarca "não voltar a perguntar"
  let cancelled = 0, ppIn = null; // como no jogo, cancelar fecha a caixa
  gb.addEventListener('click', () => { const p = d2.createElement('div'); p.className = 'popup_box'; p.innerHTML = 'Gostaria de usar 30 pontos Premium? <input type="checkbox" checked> <button class="btn">Confirmar</button><button class="btn">Cancelar</button>'; ppIn = p.querySelector('input'); p.querySelectorAll('button')[1].addEventListener('click', () => { cancelled++; p.remove(); }); d2.body.appendChild(p); });
  if (bn) { bn.click(); eq(clicked, 1, 'principal: toque duplo não constrói duas vezes'); pending.push(new Promise(r => setTimeout(r, 1100)).then(() => { bn.isConnected ? bn.click() : d2.getElementById('tbp-bnow').click(); return new Promise(r => setTimeout(r, 200)); }).then(() => eq([cancelled, ppIn.checked], [1, false], 'premium: pergunta do jogo cancelada'))); }
  const body2 = fx('main.html').replace('<span>Nível 11</span></td>', '<span>Nível 11</span></td><td><a class="btn btn-bcr" data-building="stone" href="#cheap">-20%</a></td>');
  const { d: d3 } = load({ screen: 'main', body: body2, village: { wood: 9000, stone: 9000, iron: 9000, storage_max: 20000 }, store: { plan_50001: { steps: [{ t: 'build', b: 'stone', lvl: 30 }] } } });
  ok(!d3.getElementById('tbp-bnow'), 'premium: sem botão normal não há Construir');
}
{ // Mercado: oferta sugerida criada num toque (formulário com tabela de layout à volta, como no jogo)
  const rad = n => ['wood', 'stone', 'iron'].map(v => `<input type="radio" name="${n}" value="${v}">`).join('');
  const body = `<div id="content_value"><table><tr><td>Comércio</td><td><form id="f"><table><tr><td>Estou a oferecer:</td><td><input name="sell" type="text" value="1000"></td><td>${rad('res_sell')}</td></tr><tr><td>Quero:</td><td><input name="buy" type="text" value="1000"></td><td>${rad('res_buy')}</td></tr></table><table><tr><td>Quantas ofertas:</td><td><input name="multi" type="text" value="2"></td></tr><tr><td>Tempo máximo de viagem:</td><td><input name="max_time" type="text" value="5"></td></tr></table><input type="submit" value="Criar"></form></td></tr></table></div>`;
  const store = { plan_50001: { steps: [{ t: 'build', b: 'wall', lvl: 11 }] } };
  const { d, errs, api, store: st1 } = load({ screen: 'market', mode: 'own_offer', body, store, village: { wood: 5000, stone: 100, iron: 3000, stone_prod: 0.01 } });
  let got = null; d.addEventListener('submit', e => { e.preventDefault(); const f = e.target; const q = n => f.querySelector(`[name=${n}]`).value; got = [q('sell'), q('buy'), q('multi'), [...f.querySelectorAll('input[name=res_sell]')].find(r => r.checked).value, [...f.querySelectorAll('input[name=res_buy]')].find(r => r.checked).value]; }, true);
  eq(errs, [], 'oferta: sem erros');
  const b = d.getElementById('tbp-mko'); ok(b, 'oferta: botão Criar oferta no mercado');
  if (b) { b.click(); ok(got && got[2] === '1' && got[3] === 'wood' && got[4] === 'stone' && got[0] === got[1], 'oferta: preenchida e criada', got); }
  if (b) {
    const same = m => m && m.list.some(o => o.from === 0 && o.to === 1 && o.n === +got[0]);
    ok(same(api.marketAdvice()), 'oferta: sem confirmação (madeira igual) a sugestão fica', api.marketAdvice());
    // página seguinte do jogo: a madeira desceu o que se ofereceu -> confirmada, a sugestão sai (sem tabela de ofertas lida)
    const st2 = JSON.parse(JSON.stringify(st1)); const { api: a2 } = load({ screen: 'market', mode: 'own_offer', body, store: st2, village: { wood: 5000 - +got[0], stone: 100, iron: 3000, stone_prod: 0.01 } });
    ok(!same(a2.marketAdvice()), 'oferta: confirmada pela descida do recurso, deixa de ser sugerida', a2.marketAdvice());
    // o jogo recusou (madeira igual) e passou mais de 1 minuto: a sugestão volta
    const st3 = JSON.parse(JSON.stringify(st1)); Object.keys(st3).filter(k => /mk_pend/.test(k)).forEach(k => { st3[k].t -= 120000; });
    const { api: a3 } = load({ screen: 'market', mode: 'own_offer', body, store: st3, village: { wood: 5000, stone: 100, iron: 3000, stone_prod: 0.01 } });
    ok(same(a3.marketAdvice()), 'oferta: recusada pelo jogo, a sugestão volta', a3.marketAdvice());
  }
  const a = [...d.querySelectorAll('#tbp-body a')].find(x => /Mercado: oferece/.test(x.textContent));
  ok(a && /mode=own_offer/.test(a.getAttribute('href')) && !a.dataset.mkoffer, 'oferta: o texto do Resumo só abre o mercado');
}
{ // Mercado no telemóvel: títulos e campos em blocos separados (sem linhas de tabela)
  const rad = n => ['wood', 'stone', 'iron'].map(v => `<label><input type="radio" name="${n}" value="${v}"></label>`).join('');
  const body = `<div id="content_value"><form><div class="box"><div class="head">Estou a oferecer:</div><div><input type="text" value="1000"> ${rad('a1')}</div></div><div class="box"><div class="head">Quero:</div><div><input type="text" value="1000"> ${rad('a2')}</div></div><table><tr><td>Quantas ofertas:</td><td><input type="text" value="1"></td><td>ofertas</td></tr><tr><td>Tempo máximo de viagem:</td><td><input type="text" value="5"></td></tr></table><input type="submit" value="Criar"></form></div>`;
  const { d, errs } = load({ screen: 'market', mode: 'own_offer', body, store: { plan_50001: { steps: [{ t: 'build', b: 'wall', lvl: 11 }] } }, village: { wood: 5000, stone: 100, iron: 3000, stone_prod: 0.01 } });
  let got = null; d.addEventListener('submit', e => { e.preventDefault(); const ins = [...d.querySelectorAll('#content_value input')]; got = [ins[0].value, ins[4].value, ins[8].value, ins[9].value, ins.findIndex(i => i.checked), ins.slice(4).findIndex(i => i.checked) + 4]; }, true);
  const b = d.getElementById('tbp-mko'); eq(errs, [], 'oferta móvel: sem erros');
  if (b) { b.click(); ok(got && got[0] === got[1] && got[0] !== '1000' && got[2] === '1' && got[3] === '5' && got[4] === 1 && got[5] === 6, 'oferta móvel: preenchida e criada', got); } else ok(false, 'oferta móvel: botão');
}
{ // Página real (Criar ofertas, PC): duas ofertas ferro -> argila, 2000 cada, quantidades 1 e 3 na linha de baixo
  const { api, store, errs } = load({ screen: 'market', mode: 'own_offer', body: fx('market-own_offer.html'), store: { plan_50001: { steps: [{ t: 'build', b: 'wood', lvl: 18 }] } }, village: { wood: 2880, stone: 2241, iron: 8234, wood_prod: 0.25, stone_prod: 0.22, iron_prod: 0.2, storage_max: 20000, buildings: { main: '15', farm: '16', storage: '18', wall: '14', stable: '3', smith: '5', barracks: '10', place: '1', wood: '17', stone: '16', iron: '15', market: '4' } } });
  eq(errs, [], 'ofertas reais: sem erros');
  eq(sv(store, 'd_offers_50001') && sv(store, 'd_offers_50001').list, [{ from: 2, to: 1, n: 2000, q: 1 }, { from: 2, to: 1, n: 2000, q: 3 }], 'ofertas reais: lidas (recursos na mesma célula, quantidade na linha de baixo)');
  eq(api.marketAdvice(), null, 'ofertas reais: com a argila a caminho não volta a sugerir (caso do Bosque 18)');
}
{ // Página real (separador Enviar do mercado, PC): mercadores livres pela barra do jogo; 0 livres = nenhuma oferta sugerida
  const body = fx('market-send.html');
  const { api, store, errs } = load({ screen: 'market', mode: 'send', body, store: { plan_50001: { steps: [{ t: 'build', b: 'wall', lvl: 11 }] } }, village: { wood: 5000, stone: 100, iron: 3000, stone_prod: 0.01 } });
  eq(errs, [], 'mercado real: sem erros'); eq(sv(store, 'd_offers_50001') && sv(store, 'd_offers_50001').m, [0, 4], 'mercado real: mercadores 0/4 lidos da barra');
  eq(api.marketAdvice(), null, 'mercado real: sem mercadores livres não sugere oferta');
}
{ // Ofertas abertas com cabeçalhos diferentes dos conhecidos: a tabela lê-se pelas linhas (dois recursos seguidos)
  const offers = '<table class="vis"><tr><th>Oferta</th><th>Pedido</th><th>Nº</th><th>Data</th></tr><tr><td><span class="icon header wood"></span>1.100</td><td><span class="icon header stone"></span>1.100</td><td>2</td><td>hoje às 02:52:45</td></tr></table>';
  const { store } = load({ screen: 'market', mode: 'own_offer', body: '<div id="content_value">' + offers + '</div>', store: { plan_50001: { steps: [{ t: 'build', b: 'wall', lvl: 11 }] } }, village: { wood: 5000, stone: 100, iron: 3000, stone_prod: 0.01 } });
  eq(sv(store, 'd_offers_50001') && sv(store, 'd_offers_50001').list, [{ from: 0, to: 1, n: 1100, q: 2 }], 'ofertas: tabela lida mesmo com outros cabeçalhos');
}
{ // Ofertas abertas: não volta a sugerir a mesma oferta
  const offers = '<h3>As suas ofertas</h3><table class="vis"><tr><th>Ofereço</th><th>Procuro</th><th>Quantidade</th><th>Ajustado</th><th>Tempo máximo de viagem</th><th>Tipo</th></tr><tr><td><input type="checkbox"> <span class="icon header wood"></span>1.100</td><td><img src="/graphic/holz.png"><span class="icon header stone"></span>1.100</td><td>1</td><td>hoje às 02:52:45</td><td>5 horas</td><td>Público</td></tr></table>';
  const base = { screen: 'market', mode: 'own_offer', store: { plan_50001: { steps: [{ t: 'build', b: 'wall', lvl: 11 }] } }, village: { wood: 5000, stone: 100, iron: 3000, stone_prod: 0.01 } };
  const { api: a0 } = load(Object.assign({}, base, { body: '<div id="content_value"></div>' })); ok(a0.marketAdvice(), 'ofertas: sem ofertas abertas há sugestão');
  const { api, d, store, errs } = load(Object.assign({}, base, { body: '<div id="content_value">' + offers + '</div>' }));
  eq(errs, [], 'ofertas: sem erros'); eq(sv(store, 'd_offers_50001') && sv(store, 'd_offers_50001').list, [{ from: 0, to: 1, n: 1100, q: 1 }], 'ofertas: lidas de "As suas ofertas"');
  eq([api.marketAdvice(), !!d.getElementById('tbp-mko')], [null, false], 'ofertas: a mesma oferta não é sugerida outra vez');
}
{ // Ofertas abertas: leitura vazia limpa as antigas, mercadores livres e sincronização
  const base = { screen: 'market', mode: 'own_offer', village: { wood: 5000, stone: 100, iron: 3000, stone_prod: 0.01, buildings: { main: '10', farm: '11', storage: '10', wall: '10', barracks: '5', smith: '5', market: '3', place: '1', wood: '11', stone: '11', iron: '11' } } };
  const plan = { plan_50001: { steps: [{ t: 'build', b: 'wall', lvl: 11 }] } };
  const form = '<form><input name="sell" type="text"><input type="radio" name="res_sell" value="wood"><input type="radio" name="res_sell" value="stone"><input type="radio" name="res_sell" value="iron"><input name="buy" type="text"><input type="radio" name="res_buy" value="wood"><input type="radio" name="res_buy" value="stone"><input type="radio" name="res_buy" value="iron"></form>';
  const old = { t: NOW - 600000, list: [{ from: 0, to: 1, n: 3000, q: 2 }] };
  const { store } = load(Object.assign({}, base, { body: '<div id="content_value">Comerciantes: 2/3 ' + form + '</div>', store: Object.assign({ d_offers_50001: old }, plan) }));
  eq(sv(store, 'd_offers_50001') && [sv(store, 'd_offers_50001').list, sv(store, 'd_offers_50001').m], [[], [2, 3]], 'ofertas: página sem ofertas limpa as antigas e lê os mercadores');
  const { api: a1 } = load(Object.assign({}, base, { screen: 'overview', mode: '', store: Object.assign({ d_offers_50001: { t: NOW, list: [], m: [1, 3] } }, plan) }));
  const m1 = a1.marketAdvice(); ok(m1 && m1.n <= 1000 && m1.merchants === 1, 'ofertas: limitado aos mercadores livres lidos', m1);
  // sem leitura dos mercadores: nível 3 = 3 mercadores, menos 2 presos numa oferta de 1100
  const { api: a2 } = load(Object.assign({}, base, { screen: 'overview', mode: '', store: Object.assign({ d_offers_50001: { t: NOW, list: [{ from: 2, to: 0, n: 1100, q: 1 }] } }, plan) }));
  const m2 = a2.marketAdvice(); ok(m2 && m2.merchants === 1 && m2.n <= 1000 && m2.open === 1, 'ofertas: mercadores presos nas ofertas descontados', m2);
  const { api: a3 } = load(Object.assign({}, base, { screen: 'overview', mode: '', store: Object.assign({ d_offers_50001: { t: NOW, list: [{ from: 2, to: 0, n: 3000, q: 1 }] } }, plan) }));
  eq(a3.marketAdvice(), null, 'ofertas: sem mercadores livres não sugere');
  // a sincronização lê "Criar ofertas" e substitui as ofertas antigas
  const { api: a4, store: s4 } = load(Object.assign({}, base, { screen: 'overview', mode: '', store: Object.assign({ d_offers_50001: old, tbp_auto: false }, plan), pages: { 'mode=own_offer': '<html><body><div id="content_value">Comerciantes: 3/3 ' + form + '</div></body></html>' } }));
  pending.push(a4.refresh(true).then(() => { eq(sv(s4, 'd_offers_50001') && sv(s4, 'd_offers_50001').list, [], 'ofertas: sincronização atualiza as ofertas abertas'); }));
}
{ // Recrutar no telemóvel: blocos por unidade, "na aldeia/total" por baixo da imagem (leves fora a farmar)
  const blk = (u, nm, a, b) => `<div class="unit-block"><div class="img"><img src="/graphic/unit/unit_${u}.webp"><div>${a}/${b}</div></div><div><b>${nm}</b><div>50 30 10</div><input name="${u}" type="text"> <a href="#">(5)</a></div></div>`;
  const body = `<div id="content_value"><table><tr><td><h2>Recrutamento</h2><form id="train_form">${blk('spear', 'Lanceiro', 4, 123)}${blk('sword', 'Espadachim', 0, 57)}${blk('spy', 'Batedor', 30, 30)}${blk('light', 'Cavalaria leve', 0, 28)}<input type="submit" value="Recrutar"></form></td></tr></table></div>`;
  const { api, w } = load({ screen: 'train' });
  const r = api.parseTrain(new w.DOMParser().parseFromString(body, 'text/html'));
  eq(r && r.tot, { spear: 123, sword: 57, spy: 30, light: 28 }, 'recrutar móvel: total de cada unidade (inclui as que estão fora)');
  const { d } = load({ screen: 'train', body, store: { plan_50001: { steps: [{ t: 'unit', u: 'light', n: 25 }, { t: 'build', b: 'wall', lvl: 30 }] } } });
  d.querySelector('[data-tab="plano"]').click();
  ok(!/Cavalaria leve: ter 25/.test(d.querySelector('#tbp-body .tbp-cur') ? d.querySelector('#tbp-body .tbp-cur').textContent : ''), 'recrutar móvel: 28 leves contam como feito no plano', d.querySelector('#tbp-body').textContent.slice(0, 200));
}
{ // Busca: o jogo exige 10 ou mais de população por busca
  const { api } = load({});
  const c = { d1: 0.45, d2: 1800, d3: 0.8001 };
  eq(api.scavPlan({ spear: 8 }, [0, 1, 2], c, 'max', 0), null, 'busca: 8 lanças (8 pop) não dá plano');
  const p = api.scavPlan({ spear: 25 }, [0, 1, 2, 3], c, 'max', 0), pop = o => (o.units.spear || 0);
  ok(p && p.out.filter(o => o.R > 0).every(o => pop(o) >= 10) && p.out.filter(o => o.R > 0).reduce((a, o) => a + pop(o), 0) <= 25, 'busca: cada opção lançada tem 10 ou mais de população', p && p.out.map(o => [o.i, pop(o), o.R]));
  const st = { d_scav_50001: { t: NOW, home: { spear: 8 }, opts: [{ locked: false }, { locked: false }, { locked: true }, { locked: true }] } };
  const { d } = load({ store: st });
  ok(!/Lançar busca|Busca até|busca longa/.test(d.querySelector('#tbp-body').textContent), 'busca: sem aviso para lançar 8 unidades');
}
{ // Recrutar no telemóvel: o botão do jogo é fixo no fundo, fora do formulário e sem "submit"
  const blk = (u, a, b) => `<div><div>${a}/${b}</div><input name="${u}" type="text"></div>`;
  const body = `<div id="content_value"><form id="train_form">${blk('spear', 8, 127)}${blk('sword', 0, 57)}${blk('light', 0, 28)}</form></div><div class="mobile-footer"><a class="btn" href="#"><span class="icon"></span> Recrutar </a></div>`;
  const { d, errs } = load({ screen: 'train', body, village: { wood: 6000, stone: 6000, iron: 6000 } });
  let got = null; d.querySelector('.mobile-footer a').addEventListener('click', e => { e.preventDefault(); got = ['spear', 'sword'].map(n => d.querySelector(`input[name=${n}]`).value); });
  const b = d.getElementById('tbp-rf2'); eq(errs, [], 'recrutar móvel: sem erros');
  if (b) { b.click(); ok(got && got.some(x => +x > 0), 'recrutar móvel: carrega no botão Recrutar do fundo do ecrã', got); } else ok(false, 'recrutar móvel: botão do Atalaia');
}

console.log('Perfis de aldeia');
{
  const VALID = (api, st) => st.every(x => x.t === 'note' || (x.t === 'build' ? x.lvl > 0 : x.n > 0));
  const check = (api, k, g, name) => {
    ok(g && g.steps.length > 10 && VALID(api, g.steps), name + ': passos válidos', g && g.steps.slice(0, 3));
    ok(g.sum.pop <= g.sum.cap, name + ': cabe na fazenda', [g.sum.pop, g.sum.cap]);
    const seen = {}; let mono = true; g.steps.forEach(x => { if (x.t === 'build') { if ((seen[x.b] || 0) >= x.lvl) mono = false; seen[x.b] = x.lvl; } });
    ok(mono, name + ': níveis sempre a subir');
  };
  // PT119 (valores de recurso: torre sim, igreja e arqueiros não, moedas)
  const { api, errs } = load({});
  eq(errs, [], 'perfis: arranca sem erros');
  for (const k of Object.keys(api.PROF)) check(api, k, api.genPlan(k, {}), 'perfis ' + k);
  const off = api.genPlan('off', {}), def = api.genPlan('def', {}), coin = api.genPlan('coin', {}), ini = api.genPlan('inicio', {});
  { // Speed: leves cedo (antes das minas passarem do 10), minas baixas, Academia e nobres
    const sp = api.genPlan('speed', {}), st = sp.steps, iOf2 = f => st.findIndex(f);
    const lc1 = iOf2(x => x.t === 'unit' && x.u === 'light'), mine10 = iOf2(x => x.t === 'build' && /^(wood|stone|iron)$/.test(x.b) && x.lvl > 5);
    ok(lc1 > 0 && (mine10 < 0 || lc1 < mine10), 'perfis speed: leves a farmar antes de subir as minas', [lc1, mine10]);
    ok(sp.sum.lv.wood <= 12 && sp.sum.lv.stone <= 12 && sp.sum.lv.iron <= 12 && sp.sum.lv.snob === 1 && sp.sum.army.snob >= 1 && sp.sum.army.light >= 300, 'perfis speed: minas baixas, Academia, nobres e muitos leves', [sp.sum.lv, sp.sum.army]);
    const W0 = api.WORLD.speed; api.WORLD.speed = 250; const nt = api.worldNotes().join(' '); api.WORLD.speed = W0;
    ok(/Ronda speed \(velocidade 250\)/.test(nt) && !/Ronda speed/.test(api.worldNotes().join(' ')), 'perfis speed: nota só em mundos speed', nt.slice(0, 200));
  }
  ok(off.sum.army.axe > 5000 && off.sum.army.light > 2000 && off.sum.army.ram > 0 && !off.sum.army.marcher, 'perfis: ofensiva sem arqueiros a cavalo', off.sum.army);
  ok(off.sum.pop > 0.9 * 24000 && off.sum.lv.farm === 30, 'perfis: ofensiva enche a fazenda 30', off.sum.pop);
  ok(def.sum.lv.watchtower === 5 && !def.sum.army.archer && def.sum.army.spear > def.sum.army.heavy, 'perfis: defensiva com torre e sem arqueiros', [def.sum.lv.watchtower, def.sum.army]);
  ok(!def.steps.some(x => /^church/.test(x.b)), 'perfis: sem igreja num mundo sem igreja');
  ok(coin.sum.lv.snob === 1 && coin.steps.some(x => x.t === 'note' && /moedas/.test(x.txt)) === false && coin.sum.lv.market === 25, 'perfis: cunhagem com Academia e Mercado 25', coin.sum.lv);
  const ns = ini.steps.findIndex(x => x.u === 'snob');
  ok(ns > 0 && /cunhar as moedas/.test(ini.steps[ns - 1].txt) && ini.sum.lv.storage >= 20 && ini.sum.lv.statue === 1 && ini.sum.army.knight === 1, 'perfis: início com moedas antes do nobre, Armazém 20 e paladino', ini.sum.lv);
  // requisitos antes do edifício e da unidade
  const iOf = (st, f) => st.findIndex(f);
  ok(iOf(off.steps, x => x.b === 'main' && x.lvl >= 10) < iOf(off.steps, x => x.b === 'stable'), 'perfis: Edifício principal 10 antes do Estábulo');
  ok(iOf(def.steps, x => x.b === 'smith' && x.lvl >= 15) < iOf(def.steps, x => x.u === 'heavy'), 'perfis: Ferreiro 15 antes da pesada');
  // a partir dos níveis atuais: não repete o que já existe
  const fromNow = api.genPlan('def', { from: { main: 20, wood: 22, stone: 22, iron: 22, farm: 20, storage: 22, barracks: 20, smith: 15, stable: 10, wall: 20, market: 10 } });
  ok(!fromNow.steps.some(x => x.t === 'build' && ({ main: 20, wood: 22, stone: 22, iron: 22, barracks: 20, smith: 15, wall: 20 })[x.b] >= x.lvl), 'perfis: começa no que a aldeia já tem', fromNow.steps.slice(0, 4));
  ok(api.genPlan('def', { tower: 0 }).sum.lv.watchtower === undefined && api.genPlan('off', { tower: 10 }).sum.lv.watchtower === undefined, 'perfis: torre só onde o perfil a pede e se escolhida');
  ok(api.genPlan('spy', { tower: 15 }).sum.lv.watchtower === 15, 'perfis: nível da torre escolhido');
  ok(api.worldNotes().some(x => /Torre de vigia ativa/.test(x)) && api.worldNotes().some(x => /Sem igreja/.test(x)), 'perfis: notas do mundo');
}
{ // Eficiência dos saques: relatório aberto
  const go = (body, o) => load(Object.assign({ screen: 'report', mode: 'all&view=777', body }, o || {})), F = fx('report.html');
  const { d, api, store, errs } = go(F), L = store['pt119:tbp_loots'];
  eq([errs, L && L.length], [[], 1], 'saques: relatório aberto fica guardado');
  eq([L[0].i, L[0].n, L[0].c, L[0].s, L[0].u, L[0].l, L[0].o, L[0].x, L[0].v], ['777', 80, 80, 160, { light: 2 }, { light: 1 }, [355, 612], [353, 614], 60232], 'saques: carga, capacidade enviada, tropas, baixas e destino');
  eq([new Date(L[0].t).getMonth(), new Date(L[0].t).getDate(), new Date(L[0].t).getHours()], [11, 27, 19], 'saques: hora da batalha');
  eq([api.lootWhen('Dec 27, 2026 19:15:24:038'), api.lootWhen('27/dez./2026 (19:15:24):038')].map(x => new Date(x).getMonth() * 100 + new Date(x).getDate()), [1127, 1127], 'saques: data em inglês e em português');
  const now = ago => { const s = new Date(Date.now() - ago), p = x => String(x).padStart(2, '0'); return F.replace(/27\/dez\.\/2026 \(19:15:24\)/, s.getDate() + '/' + ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][s.getMonth()] + './' + s.getFullYear() + ' (' + p(s.getHours()) + ':' + p(s.getMinutes()) + ':' + p(s.getSeconds()) + ')'); };
  { const r = go(now(3600000)), t = r.d.getElementById('tbp-ctx').textContent; ok(/80 de 160 \(50%\)/.test(t) && /Saldo-?.?395/.test(t.replace('\u2212', '-')) && /perde mais do que traz/.test(t), 'saques: painel com eficiência, baixas e aviso', t);
    const s2 = JSON.parse(JSON.stringify(r.store)); const r2 = go(now(3600000), { store: s2 }); eq(s2['pt119:tbp_loots'].length, 1, 'saques: o mesmo relatório não conta duas vezes'); r2.d.querySelector('[data-tab="evol"]').click(); ok(/Eficiência dos saques/.test(r2.d.getElementById('tbp-body').textContent), 'saques: também na Evolução'); }
  const none = (b, n, o) => ok(!(go(b, o).store['pt119:tbp_loots'] || []).length, 'saques: ' + n);
  none(F.replace('<th>---</th>', '<th><a href="#">Vizinho</a></th>'), 'ataque a um jogador não entra'); none(F, 'relatório de outro jogador não entra', { village: { x: 300, y: 300 } }); none('<div id="content_value"><table><tr><td>lista</td><td>x</td></tr></table></div>', 'página sem relatório não parte nada');
  const dead = go(now(60000).replace(/<table id="attack_results".*?<\/table>/s, '').replace(/>1<\/td>/, '>2</td>')).store['pt119:tbp_loots'][0]; eq([dead.n, dead.c, dead.s, dead.l], [0, 0, 160, { light: 2 }], 'saques: ataque perdido conta como zero');
  eq(go(now(60000).replace('80/80', '1<span class="grey">.</span>234/2.400')).store['pt119:tbp_loots'][0].n, 1234, 'saques: milhares');
  const mk = (i, x, n, c) => ({ i, t: Date.now(), o: [355, 612], x, v: 0, n, c, s: c, u: { light: c / 80 }, l: {} });
  const v = load({ screen: 'report', body: '<div id="content_value"></div>', store: { 'pt119:tbp_loots': [mk('1', [356, 612], 80, 80), mk('2', [356, 612], 80, 80), mk('3', [359, 612], 20, 80), mk('4', [359, 612], 20, 80)] } }).api.lootVillages();
  eq(v.map(x => [x.at, x.k, x.eff, x.tip[0]]), [['356|612', 2, 100, 'g'], ['359|612', 2, 25, 'y']], 'saques: aldeias por rendimento, e conselhos');
  // ler todos: lista com páginas e pastas; só os meus ataques a bárbaras; nunca segue ligações com ação
  const li = (id, t) => `<tr><td><a class="report-link" href="/game.php?village=50001&screen=report&mode=attack&group_id=0&view=${id}">${t}</a> <a href="/game.php?village=50001&screen=report&action=del_one&id=${id}&h=x">x</a></td></tr>`;
  const me = 'Jogador (Aldeia Exemplo (355|612) K63) atacou ', LIST = (rows, nav) => '<table id="report_list">' + rows.join('') + '</table>' + nav;
  const P0 = LIST([li(901, me + 'Aldeia bárbara (353|614) K63'), li(902, me + 'Casa do Vizinho (360|610) K63'), li(903, 'Vizinho (Casa (360|610) K63) atacou Aldeia Exemplo (355|612) K63')], '<a href="/game.php?village=50001&screen=report&mode=attack&group_id=0&from=12">[2]</a><a href="/game.php?village=50001&screen=report&mode=all&group_id=55">Farm</a><a href="/game.php?village=50001&screen=report&action=del_all&group_id=0&from=0&h=x">Apagar</a>');
  const P1 = LIST([li(904, me + 'Aldeia bárbara (353|614) K63')], ''), P2 = LIST([li(905, me + 'Aldeia bárbara (350|612) K63'), li(906, me + 'Aldeia bárbara (350|612) K63')], '');
  const run = async (o, tweak) => { const r = load(Object.assign({ screen: 'report', body: '<div id="content_value"></div>' }, o)); const urls = []; r.api.lootRun.wait = 0;
    r.w.fetch = async u => { u = String(u); urls.push(u); const h = tweak && tweak(u, urls.length, r); if (h && h.status) return { ok: false, status: h.status, text: async () => '' }; if (h != null) return { text: async () => h }; return { text: async () => /view=906/.test(u) ? F.replace('<th>---</th>', '<th>Alguém</th>') : /view=/.test(u) ? now(3600000 * 30) : /from=12/.test(u) ? P1 : /group_id=55/.test(u) ? P2 : P0 }; };
    await r.api.lootReadAll(); return Object.assign(r, { urls }); };
  pending.push((async () => {
    const r = await run(); const views = r.urls.filter(u => /view=/.test(u)).map(u => u.match(/view=(\d+)/)[1]);
    eq(views, ['906', '905', '904', '901'], 'ler todos: todas as páginas e pastas, só os meus ataques a bárbaras, os recentes primeiro');
    ok(!r.urls.some(u => /action=|[?&]h=/.test(u)), 'ler todos: nunca pede ligações com ação', r.urls);
    eq([r.store['pt119:tbp_loots'].map(x => x.i).sort(), r.store['pt119:tbp_lootskip'], r.store['pt119:tbp_lootall'], r.store['pt119:tbp_loots'][0].r], [['901', '904', '905'], ['906'], true, [29, 20, 31]], 'ler todos: guardados, com madeira, argila e ferro');
    const t = r.d.getElementById('tbp-ctx').textContent; ok(/3 saques lidos/.test(t) && /Ler os relatórios novos/.test(t) && /Total saqueado240/.test(t) && /Por dia/.test(t) && /Onde melhorar/.test(t), 'ler todos: análise geral no painel', t);
    const n = r.urls.length; await r.api.lootReadAll(); ok(!r.urls.slice(n).some(u => /view=/.test(u)), 'ler todos: a segunda vez não relê nenhum', r.urls.slice(n));
    const b = await run({}, (u, k) => k === 4 ? '<div id="botprotection_quest"></div>' : null); eq([b.urls.length, !!b.store['pt119:tbp_lootall'], b.api.lootRun.on], [4, false, false], 'ler todos: para logo se o jogo pedir verificação');
    const s = await run({}, (u, k, r) => { if (/view=905/.test(u)) r.d.querySelector('.tbp-lootall').click(); return null; }); eq([s.store['pt119:tbp_loots'].map(x => x.i), !!s.store['pt119:tbp_lootall']], [['905'], false], 'ler todos: Parar guarda o que já leu');
    const ren = await run({}, u => /view=/.test(u) ? null : LIST([li(907, 'farm norte'), li(906, 'outro'), li(902, me + 'Casa do Vizinho (360|610) K63')], '')); eq([ren.store['pt119:tbp_loots'].map(x => x.i), ren.store['pt119:tbp_lootskip'], ren.urls.some(u => /view=902/.test(u))], [['907'], ['906'], false], 'ler todos: título mudado lê-se uma vez e o relatório decide');
    // pasta dos saques: só responde em mode=all; lembra-se dela e lê-a mesmo a partir de outro ecrã
    const FOLD = LIST([li(911, me + 'Aldeia bárbara (353|614) K63'), li(912, '<span class="quickedit-label"> ' + me + 'Aldeia-bónus (350|612) K63. </span>'), li(913, 'renomeado')], '<a href="/game.php?village=50001&screen=report&mode=all&group_id=77&from=12">[2]</a>');
    const FOLD2 = LIST([li(914, me + 'Aldeia bárbara (353|614) K63')], ''), only = u => /view=/.test(u) ? null : /mode=all&group_id=77/.test(u) ? (/from=12/.test(u) ? FOLD2 : FOLD) : LIST([], '');
    const g1 = load({ screen: 'report', mode: 'all&group_id=77', body: FOLD }); eq([g1.store['pt119:tbp_lootgroup'], g1.store['pt119:tbp_loots']], [77, undefined], 'pasta dos saques: lembra-se dela ao abrir, sem ler nada');
    const g2 = await run({ screen: 'am_farm', store: { 'pt119:tbp_lootgroup': 77 } }, only); eq([g2.store['pt119:tbp_loots'].map(x => x.i).sort(), /group_id=77/.test(g2.urls[0])], [['911', '912', '913', '914'], true], 'pasta dos saques: lê todas as páginas, a partir do Assistente');
    const g3 = load({ screen: 'report', mode: 'all&group_id=78', body: LIST([li(921, 'Apoio a caminho'), li(922, 'Entrega no mercado')], '') }); eq([g3.store['pt119:tbp_lootgroup'], g3.api.lootFind(g3.d, '78').ids.get('921')], [undefined, false], 'pasta de outra coisa: não conta como a dos saques');
    const e = await run({}, () => '<div>login</div>'); ok(e.urls.length === 3 && /sessão do jogo terminou/.test(e.api.lootRun.msg), 'ler todos: sessão terminada, tenta 3 vezes, para e diz', [e.urls.length, e.api.lootRun.msg]);
    let k1 = 0; const f1 = await run({}, u => /view=905/.test(u) && !k1++ ? { status: 503 } : null); eq([f1.store['pt119:tbp_loots'].length, f1.store['pt119:tbp_lootall']], [3, true], 'ler todos: uma falha isolada não para a leitura');
    const f2 = await run({}, u => /view=905/.test(u) ? { status: 500 } : null); ok(f2.store['pt119:tbp_loots'].length === 2 && !f2.store['pt119:tbp_lootall'] && /não abriram: 1\./.test(f2.api.lootRun.msg), 'ler todos: a página que não abre salta-se e fica para a próxima', f2.api.lootRun.msg);
    const f3 = await run({}, u => /view=/.test(u) ? { status: 429 } : null); ok(f3.urls.filter(u => /view=/.test(u)).length === 6 && /erro 429.*Faltam 3/.test(f3.api.lootRun.msg), 'ler todos: servidor em baixo, para e diz o motivo e quantos faltam', [f3.urls.length, f3.api.lootRun.msg]);
    const f4 = await run({}, u => /view=90[456]/.test(u) ? '<div id="content_value">Apoio</div>' : null); eq([f4.store['pt119:tbp_loots'].map(x => x.i), f4.store['pt119:tbp_lootskip'], f4.store['pt119:tbp_lootall']], [['901'], ['906', '905', '904'], true], 'ler todos: relatórios que não são de batalha não param a leitura');
    const one = [...Array(40).keys()].map(i => Object.assign(mk('o' + i, [330 + i, 600], 80, 80), i < 14 ? { u: { light: 2 }, l: { light: 1 }, s: 160 } : {})), tx = r => r.d.getElementById('tbp-ctx').textContent, st = x => ({ 'pt119:tbp_loots': x, 'pt119:tbp_lootall': true });
    const h1 = load({ screen: 'report', body: '<div id="content_value"></div>', store: st(one.map(x => Object.assign({}, x, { t: x.t - 2 * 864e5 }))) }); ok(!/Por dia|Leves em viagem|andam em viagem/.test(tx(h1)) && /só guarda o último relatório/.test(tx(h1)) && h1.store['pt119:tbp_lootlast'] === true && /Mais 26 aldeias/.test(tx(h1)), 'análise: só o último relatório por aldeia, sem contas por dia; todas as que dão prejuízo à vista', tx(h1));
    const rows = n => LIST([...Array(35).keys()].map(i => li(2000 + i, me + 'Aldeia bárbara (' + (330 + i % n) + '|600) K63')), ''), only1 = n => u => /view=/.test(u) ? null : rows(n);
    const h2 = await run({}, only1(35)), h3 = await run({ store: { 'pt119:tbp_lootlast': true } }, only1(10)); eq([h2.store['pt119:tbp_lootlast'], h3.store['pt119:tbp_lootlast']], [true, false], 'análise: a lista do jogo decide se há saques em falta');
    const f5 = await run({ store: { 'pt119:tbp_lootgroup': 55 } }); ok(f5.urls.filter(u => /group_id=/.test(u) && !/view=/.test(u)).every(u => /group_id=(55|0)\b/.test(u)) && f5.store['pt119:tbp_loots'].length === 3, 'ler todos: com a pasta dos saques não abre as outras', f5.urls);
    const z = load({ screen: 'report', body: '<div id="content_value"></div>' }); eq([z.api.lootRun.on, z.store['pt119:tbp_lootlock']], [false, undefined], 'ler todos: nada corre sozinho');
  })());
  { const many = [...Array(12).keys()].map(i => mk('n' + i, [356, 612], 80, 80)).concat([...Array(6).keys()].map(i => mk('f' + i, [355, 592], 80, 80)), [Object.assign(mk('z', [357, 612], 80, 80), { u: { light: 2 }, l: { light: 1 }, s: 160 })]);
    const a = load({ screen: 'report', body: '<div id="content_value"></div>', store: { 'pt119:tbp_loots': many } }).api, tx = a.lootTips(many).map(x => x[1]).join(' ');
    ok(/1 aldeia dá prejuízo \(baixas de 475\)/.test(tx) && /Manda mais 1 leve/.test(tx) && /A mais de 5 campos/.test(tx), 'análise: prejuízo, cargas cheias e distância', tx); }
  ok(Math.abs(v[0].rate - 80 / (2 * api.SPD.light[1] / 60)) < 0.01, 'saques: rendimento por leve e hora com ida e volta', v[0].rate);
}
{ // Modelos de tropas no Recrutar
  const row = (u, a, t) => `<tr><td>${a}/${t}</td><td><input name="${u}" type="text"></td></tr>`;
  const form = o => `<div id="content_value"><form id="train_form"><table>${Object.entries(o).map(([u, t]) => row(u, t, t)).join('')}</table><input type="submit" class="btn-recruit" value="Recrutar"></form></div>`;
  const bl = { main: '20', farm: '25', storage: '25', wall: '10', stable: '15', smith: '20', barracks: '20', garage: '5', place: '1', wood: '20', stone: '20', iron: '20' };
  const big = { wood: 90000, stone: 90000, iron: 90000, storage_max: 100000, pop: 6000, pop_max: 10716, buildings: bl };
  const go = (m, tot, v, extra) => load({ screen: 'train', body: form(tot), village: Object.assign({}, big, v || {}), store: Object.assign(m ? { rec_model_50001: m } : {}, extra || {}) });
  const cost = (api, out) => [0, 1, 2].map(k => out.reduce((a, [u, n]) => a + n * api.U[u][1][k], 0));
  { const { d, api, errs } = go('', { spear: 100, sword: 50, spy: 5, light: 10 });
    eq([errs, d.getElementById('tbp-rk').value], [[], 'inicio'], 'modelos: por omissão o do início');
    ok([...d.querySelectorAll('#tbp-rk option')].some(o => /recomendado/.test(o.textContent) && o.value === 'inicio') && !d.querySelector('#tbp-rk option[value="speed"]'), 'modelos: recomendado marcado; Speed só em rondas speed');
    ok(/Neste mundo: saque limitado/.test(d.getElementById('tbp-ctx').textContent), 'modelos: diz o que o mundo muda');
    api.WORLD.hauls = false; const a = Object.fromEntries(api.modelW('farm')); api.WORLD.hauls = true; const b = Object.fromEntries(api.modelW('farm')); ok(a.light > b.light, 'modelos: saque limitado baixa as leves', [a, b]);
    for (const k of Object.keys(api.PROF)) { const w = api.modelW(k), t = w.reduce((x, [, y]) => x + y, 0); ok(w.length && Math.abs(t - 1) < 1e-9 && !w.some(([u]) => /archer/.test(u)), 'modelos: ' + k + ' soma 100% e sem arqueiros', w);
      const pop = api.modelGoals(k).reduce((x, g) => x + g.goal * api.U[g.u][2], 0); ok(pop > 0 && pop <= 10716 * 0.95, 'modelos: ' + k + ' cabe na fazenda', pop); } }
  { const { d, api, errs, store } = go('off', { spear: 0, sword: 0, axe: 500, spy: 20, light: 100, ram: 10, catapult: 0 });
    eq(errs, [], 'modelos ofensiva: sem erros'); const r = api.recommend(), o = Object.fromEntries(r.out);
    ok(o.axe > 0 && o.light > 0 && o.ram > 0 && !o.spear && !o.sword, 'modelos ofensiva: machados, leves e aríetes, sem defesa', r.out);
    ok(cost(api, r.out).every(x => x <= 90000) && r.out.reduce((a, [u, n]) => a + n * api.U[u][2], 0) <= 4716, 'modelos ofensiva: cabe nos recursos e na população', r.out);
    ok(store['pt119:d_garage_50001'] && store['pt119:d_garage_50001'].tot.ram === 10, 'modelos: total de aríetes lido no Recrutar');
    let sub = null; d.addEventListener('submit', e => { e.preventDefault(); sub = d.querySelector('input[name=axe]').value; }, true); d.getElementById('tbp-rf2').click(); eq(sub, String(o.axe), 'modelos ofensiva: um toque preenche e envia o recrutamento');
    const s = d.getElementById('tbp-rk'); s.value = 'def'; s.dispatchEvent(new d.defaultView.Event('change')); eq([store['pt119:rec_model_50001'], api.recommend().model], ['def', 'def'], 'modelos: a escolha fica guardada na aldeia');
    s.value = 'x'; const s2 = d.getElementById('tbp-rk'); s2.value = 'meu'; s2.dispatchEvent(new d.defaultView.Event('change')); ok(d.getElementById('tbp-rs') && d.getElementById('tbp-rm'), 'modelos: as minhas quantidades mostra os campos'); }
  { const { d, api } = go('def', { spear: 10, sword: 10, spy: 5, light: 0 }, { buildings: Object.assign({}, bl, { stable: '3', smith: '5' }) });
    ok(!api.recommend().out.some(([u]) => u === 'heavy') && /Por desbloquear: Cavalaria pesada \(Estábulo 10, Ferreiro 15\)/.test(d.getElementById('tbp-ctx').textContent), 'modelos: pesada só depois dos requisitos', d.getElementById('tbp-ctx').textContent); }
  { const { d, api } = go('off', { spear: 0, sword: 0, spy: 100, light: 0 }); ok(!api.recommend().out.some(([u]) => /axe|ram/.test(u)), 'modelos: sem pesquisa não sugere', api.recommend().out); ok(/pesquisa no Ferreiro/.test(d.getElementById('tbp-ctx').textContent), 'modelos: diz que falta a pesquisa'); }
  { const { d, api } = go('coin', { spear: 9900, sword: 8100, spy: 50 }, { pop: 10500 }); eq(api.recommend().out, [], 'modelos: alvo cumprido não recruta'); ok(/no alvo do modelo/.test(d.getElementById('tbp-ctx').textContent), 'modelos: diz que o alvo está cumprido'); }
  { const { d, api } = go('', { spear: 10, sword: 10, spy: 5, light: 0 }, null, { tbp_rec: { spy: 30, light: 40, mix: '1:1' } }); eq([api.modelKey(), d.getElementById('tbp-rs').value], ['meu', '30'], 'modelos: quem já tinha quantidades próprias mantém-nas'); }
  eq(go('naoexiste', { spear: 1 }).api.modelKey(), 'inicio', 'modelos: escolha estragada volta ao recomendado');
}
{ // Mundo com arqueiros, igreja, pacotes e sem torre
  const cfg = fx('get_config.xml').replace('<archer>0</archer>', '<archer>1</archer>').replace('<church>0</church>', '<church>1</church>').replace('<watchtower>1</watchtower>', '<watchtower>0</watchtower>').replace('<gold>1</gold>', '<gold>0</gold>');
  const ui = fx('get_unit_info.xml').replace('</spear>', '</spear><archer><build_time>800</build_time><pop>1</pop><speed>20</speed><attack>15</attack><defense>50</defense><defense_cavalry>40</defense_cavalry><defense_archer>5</defense_archer><carry>10</carry></archer><marcher><build_time>1500</build_time><pop>5</pop><speed>10</speed><attack>120</attack><defense>40</defense><defense_cavalry>30</defense_cavalry><defense_archer>50</defense_archer><carry>50</carry></marcher>');
  const { api, errs } = load({});
  const w = api.parseWorldXml(cfg, ui, null); w.builds = { snob: { c: [15000, 25000, 10000], f: [2, 2, 2], max: 3, pop: 80, popF: 1.17 } }; api.applyWorld(w); delete api.WORLD.builds;
  eq(errs, [], 'perfis mundo 2: sem erros');
  const def = api.genPlan('def', { church: 2 }), off = api.genPlan('off', {}), coin = api.genPlan('coin', {}), ini = api.genPlan('inicio', {});
  ok(def.sum.army.archer > 1000 && def.sum.lv.church === 2 && !def.sum.lv.watchtower, 'perfis mundo 2: defensiva com arqueiros e igreja, sem torre', [def.sum.army, def.sum.lv.church]);
  ok(def.sum.pop <= def.sum.cap && def.sum.pop > 0.9 * def.sum.cap, 'perfis mundo 2: igreja conta na população', [def.sum.pop, def.sum.cap]);
  ok(off.sum.army.marcher > 0 && !off.steps.some(x => /^church/.test(x.b)), 'perfis mundo 2: ofensiva com arqueiros a cavalo');
  const mw = k => Object.fromEntries(api.modelW(k)); ok(mw('off').marcher > 0 && mw('def').archer > mw('def').spear && mw('def').sword > mw('def').spear, 'modelos mundo 2: arqueiros a cavalo no ataque, espadas e arqueiros na defesa', [mw('off'), mw('def')]);
  ok(ini.sum.lv.church_f === 1 && !def.sum.lv.church_f, 'perfis mundo 2: primeira igreja só na aldeia inicial');
  ok(coin.sum.lv.snob === 3, 'perfis mundo 2: Academia até ao máximo com pacotes', coin.sum.lv.snob);
  const ns = ini.steps.findIndex(x => x.u === 'snob'); ok(/pacotes/.test(ini.steps[ns - 1].txt), 'perfis mundo 2: pacotes antes do nobre');
  ok(api.worldNotes().some(x => /Igreja ativa/.test(x)) && api.worldNotes().some(x => /pacotes/.test(x)), 'perfis mundo 2: notas do mundo');
}
{ // Separador Plano: escolher perfil e usar
  const store = { 'pt119:plan_50001': { steps: [{ t: 'build', b: 'wall', lvl: 15 }] } };
  const { d, errs, store: st } = load({ store });
  d.querySelector('[data-tab="plano"]').click();
  const t = d.querySelector('#tbp').textContent;
  ok(/Perfis de aldeia/.test(t) && /O que este mundo tem/.test(t) && /passos a partir do que a aldeia já tem/.test(t), 'plano: secção de perfis', t.slice(0, 200));
  const sel = d.querySelector('#tbp-pk'); sel.value = 'def'; sel.dispatchEvent(new d.defaultView.Event('change'));
  ok(/Defensiva/.test(d.querySelector('#tbp-pk').selectedOptions[0].textContent) && d.querySelector('#tbp-pt'), 'plano: perfil escolhido e torre disponível');
  d.querySelector('#tbp-puse').click(); ok(sv(st, 'plan_50001').steps.length === 1, 'plano: substituir pede confirmação');
  d.querySelector('#tbp-puse').click(); const p = sv(st, 'plan_50001');
  ok(p.profile === 'def' && p.steps.length > 20 && !p.sum, 'plano: perfil guardado', p && p.steps.length);
  eq(errs, [], 'plano: perfis sem erros');
}

console.log('Interface');
for (const [screen, mode, file] of [['overview', '', 'overview.html'], ['main', '', 'main.html'], ['train', '', 'train.html'], ['am_farm', '', 'am_farm.html'], ['place', 'scavenge', 'scavenge.html'], ['smith', '', 'smith.html']]) {
  const body = fx(file).replace(/ENDTIME\d/g, S + 300).replace(/RET\d/g, S + 300);
  const { d, errs } = load({ screen, mode, body });
  eq(errs, [], screen + ': sem erros');
  for (const b of [...d.querySelectorAll('#tbp-tabs button')]) { b.click(); const t = d.querySelector('#tbp').textContent; ok(!/Este separador falhou|undefined|NaN/.test(t), screen + ' / ' + b.textContent.trim().replace(/\d+$/, '') + ': sem "undefined" nem "NaN"', (t.match(/.{0,40}(undefined|NaN|falhou).{0,40}/) || [])[0]); }
}

console.log('Inglês');
{ // Leitores com textos ingleses (servidores tribalwars.net/.co.uk/.us)
  const { api, errs } = load({ host: 'en140', domain: 'tribalwars.net' });
  eq(errs, [], 'en: arranca sem erros');
  const at = (h, m, s, plus) => today(h, m, s, plus);
  eq([api.parseWhen('today at 13:45:12'), api.parseWhen('tomorrow at 01:02:03'), api.parseWhen('yesterday at 23:00:00')], [at(13, 45, 12), at(1, 2, 3, 1), at(23, 0, 0, -1)], 'en: hoje, amanhã e ontem');
  const d = api.parseWhen('on 24.12. at 08:30:00'), x = new Date(d); eq([x.getDate(), x.getMonth() + 1, x.getHours(), x.getMinutes()], [24, 12, 8, 30], 'en: data com dia e mês');
  ok(api.parseWhen('hoje às 13:45:12') === null, 'en: texto português não é lido num servidor inglês');
}
{ // Painel em inglês: todos os separadores de todos os ecrãs sem textos por traduzir
  const miss = new Set();
  for (const [screen, mode, file, dom] of [['overview', '', 'overview.html', 'tribalwars.net'], ['main', '', 'main.html', 'tribalwars.co.uk'], ['train', '', 'train.html', 'tribalwars.us'], ['am_farm', '', 'am_farm.html', 'tribalwars.net'], ['place', 'scavenge', 'scavenge.html', 'tribalwars.net'], ['smith', '', 'smith.html', 'tribalwars.net'], ['overview', '', 'overview.html', 'tribalwars.com.pt']]) {
    const body = fx(file).replace(/ENDTIME\d/g, S + 300).replace(/RET\d/g, S + 300);
    const store = dom === 'tribalwars.com.pt' ? { tbp_lang: 'en' } : {};
    const { d, api, errs } = load({ screen, mode, body, host: dom === 'tribalwars.com.pt' ? 'pt119' : 'en140', domain: dom, store });
    eq(errs, [], 'en ' + screen + ' ' + dom + ': sem erros');
    for (const b of [...d.querySelectorAll('#tbp-tabs button')]) {
      b.click(); d.querySelectorAll('#tbp details').forEach(x => { x.open = true; });
      const t = d.querySelector('#tbp').textContent;
      ok(!/Este separador falhou|undefined|NaN|\{\d\}/.test(t), 'en ' + screen + ' / ' + b.textContent.trim() + ': desenha', t.slice(0, 120));
    }
    ok(/Home/.test(d.querySelector('#tbp-tabs').textContent), 'en ' + screen + ': navegação em inglês', d.querySelector('#tbp-tabs').textContent);
    (api.TMISS ? [...api.TMISS] : ['(TMISS não exportado)']).forEach(x => miss.add(x));
  }
  eq([...miss].slice(0, 15), [], 'en: nenhum texto sem tradução');
  // o painel em português num servidor português (por omissão) não muda
  const { d } = load({}); ok(/Resumo/.test(d.querySelector('#tbp-tabs').textContent), 'pt: navegação em português');
}
{ // Perfis e notas do mundo em inglês
  const { api } = load({ host: 'en140', domain: 'tribalwars.net' });
  const g = api.genPlan('inicio', {}); ok(g.steps.some(x => x.t === 'note' && /coins/i.test(x.txt)), 'en: nota das moedas em inglês', g.steps.filter(x => x.t === 'note'));
  ok(api.worldNotes().every(x => !/[ãõçáéíóú]/.test(x)), 'en: notas do mundo em inglês', api.worldNotes().find(x => /[ãõçáéíóú]/.test(x)));
}

{ // Envio 6.8: atalho preenchido, avisos e snipe
  const PL = '<div id="content_value"><form id="command-data-form"><input id="unit_input_light" name="light" data-all-count="113"><input id="unit_input_spy" name="spy" data-all-count="4"><input type="hidden" name="x"><input type="hidden" name="y"><input class="target-input-field"><input type="submit" id="target_attack"></form></div>';
  const r = load({ screen: 'overview', body: '<div id="content_value"></div>', store: { tbp_tab: 'envio' } }), q = s => r.d.querySelector('#tbp ' + s);
  r.d.querySelector('[data-tab="envio"]').click(); ok(!!q('#tbp-sfill'), 'envio: atalho para a Praça');
  if (q('#tbp-sfill')) {
    let stop = null; r.d.addEventListener('click', e => { stop = e.defaultPrevented; e.preventDefault(); });
    q('#tbp-st').value = '354|609'; q('#tbp-sfill').click(); eq([stop, r.store['pt119:tbp_fill']], [true, undefined], 'envio: sem tropas não abre');
    const li = q('.tbp-stu[data-u="light"]'); li.value = '40'; li.dispatchEvent(new r.w.Event('change')); eq(q('#tbp-su').value, 'light', 'envio: unidade mais lenta escolhida pelas tropas');
    const ra = q('.tbp-stu[data-u="ram"]'); ra.value = '2'; ra.dispatchEvent(new r.w.Event('change')); eq(q('#tbp-su').value, 'ram', 'envio: com aríetes, a mais lenta é o aríete'); ra.value = '';
    q('#tbp-sfill').click(); const f = r.store['pt119:tbp_fill']; eq([stop, f && f.x, f && f.y, f && f.tr], [false, 354, 609, { light: 40 }], 'envio: guarda alvo e tropas para a Praça');
  }
  const fill = (tr, age, body) => { const x = load({ screen: 'place', body: body || PL, store: { 'pt119:tbp_fill': { t: Date.now() - age, v: 50001, x: 354, y: 609, tr } } }); let sub = 0; x.d.addEventListener('submit', () => sub++); const v = s => (x.d.querySelector('#content_value ' + s) || {}).value; return [v('[name=light]'), v('[name=spy]'), v('[name=x]'), v('[name=y]'), v('.target-input-field'), x.store['pt119:tbp_fill'], sub, x.errs.length]; };
  eq(fill({ light: 40, spy: 10 }, 1000), ['40', '4', '354', '609', '354|609', null, 0, 0], 'praça: preenche alvo e tropas (até às que há), uma vez, sem enviar');
  eq(fill({ light: 40 }, 90000).slice(0, 5), ['', '', '', '', ''], 'praça: pedido antigo não preenche nada');
  eq(fill({ light: 40 }, 1000, '<div id="content_value"></div>').slice(5), [null, 0, 0], 'praça: sem formulário não rebenta');
  const CAN = n => '<div id="content_value">' + '<a class="command-cancel" href="/game.php?screen=place&action=cancel&id=1&h=x">x</a>'.repeat(n) + '</div>', sn = n => load({ screen: 'place', body: CAN(n), store: { 'pt119:tbp_send': { arr: Date.now() + 60000, dur: 0, lat: 0, kind: 'cancel', label: 'x' }, 'pt119:tbp_sendcfg': { c0: '12:00:00' } } });
  const s1 = sn(1), s2 = sn(2); ok(/solid/.test(s1.d.querySelector('.command-cancel').style.outline) && !s2.d.querySelector('.command-cancel').style.outline && /cancela o que saiu às 12:00:00/.test(s2.d.getElementById('tbp-ctx').textContent), 'snipe: realça o único cancelar; com vários diz qual');
  const av = kind => { const store = { 'pt119:tbp_send': { arr: Date.now() + 25000, dur: 0, lat: 0, kind, label: 'x' } }, x = load({ screen: 'overview', body: '<div id="content_value"></div>', store }), n = []; x.w.GM_notification = o => n.push(o.title); let clicks = 0; x.d.addEventListener('click', () => clicks++); return new Promise(z => setTimeout(z, 900)).then(() => [n.length, (n[0] || '').replace(/\d/g, '0'), clicks]); };
  pending.push(av(undefined).then(v => eq(v, [1, 'Enviar daqui a 0:00:00', 0], 'envio: um só aviso perto da hora, sem cliques')), av('cancel').then(v => eq(v, [1, 'Cancelar daqui a 0:00:00', 0], 'snipe: aviso para cancelar, sem cliques')));
}

{ // Travão do envio e do cancelar
  const CF = c => '<div id="content_value"><table><tr><td>Destino:</td><td>Aldeia (' + c + ') K63</td></tr><tr><td>Duração:</td><td>0:10:00</td></tr></table><form id="command-data-form"><input type="submit" id="troop_confirm_submit" value="Enviar"></form></div>';
  const go = (ms, o = {}) => { const store = { 'pt119:tbp_send': Object.assign({ arr: Date.now() + ms + (o.kind ? 0 : 600000), dur: o.kind ? 0 : 600, lat: 0, label: 'x', to: '354|609' }, o.kind ? { kind: o.kind } : {}) };
    const r = load({ screen: 'place', mode: o.kind ? '' : 'command&try=confirm', body: o.body || CF(o.at || '354|609'), store }); let hits = 0; const b = r.d.querySelector('#troop_confirm_submit, .command-cancel'); b.addEventListener('click', e => { hits++; e.preventDefault(); }); return Object.assign(r, { b, tap: () => { b.click(); return hits; }, hits: () => hits }); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  pending.push((async () => {
    const a = go(1000); await wait(150); eq([a.tap(), a.tap(), /^0:00:0/.test((a.d.getElementById('tbp-guard') || {}).textContent)], [0, 0, true], 'travão: antes da hora os toques não passam');
    await wait(1100); eq([a.hits(), /ENVIAR AGORA/.test(a.d.getElementById('tbp-guard').textContent)], [0, true], 'travão: à hora abre, mas nada sai sem toque'); eq([a.tap(), a.tap(), a.tap()], [1, 1, 1], 'travão: o primeiro toque passa, os seguintes não repetem');
    const l = a.store['pt119:tbp_late']; ok(l && l.ms >= 0 && l.ms < 1500, 'travão: guarda o atraso do toque', l);
    const f = go(60000); await wait(150); f.d.querySelector('#tbp-guard button:last-child').click(); eq([f.tap(), f.store['pt119:tbp_late']], [1, undefined], 'travão: Desbloquear já');
    const g = go(900), G1 = () => g.d.querySelector('#tbp-guard button'); await wait(150); G1().click(); const g0 = g.hits(); await wait(560); G1().click(); G1().click(); const gl = g.store['pt119:tbp_late']; eq([g0, g.hits(), !!gl && gl.ms < 0 && gl.ms >= -250], [0, 1, true], 'contador: bloqueado antes, abre 250 ms antes da hora e cada toque envia uma vez');
    const o = go(60000, { at: '360|610' }); await wait(150); eq([o.tap(), o.d.getElementById('tbp-guard')], [1, null], 'travão: ataque a outro alvo não fica bloqueado');
    const CA = n => '<div id="content_value">' + '<a class="command-cancel" href="#">x</a>'.repeat(n) + '</div>', c = go(700, { kind: 'cancel', body: CA(1) }); await wait(150); const c0 = c.tap(); await wait(600); eq([c0, c.hits(), c.tap(), c.tap()], [0, 0, 1, 1], 'travão: cancelar só depois da hora, uma vez');
    const c2 = go(60000, { kind: 'cancel', body: CA(2) }); await wait(150); eq(c2.tap(), 1, 'travão: com vários comandos não bloqueia nenhum');
  })());
}

Promise.all(pending).then(() => {
  wins.forEach(w => { try { w.close(); } catch (e) {} });
  console.log(`\n${pass} testes passaram, ${fail} falharam.`);
  process.exit(fail ? 1 : 0);
});
