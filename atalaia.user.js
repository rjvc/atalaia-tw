// ==UserScript==
// @name         Atalaia (Tribos)
// @name:en      Atalaia (Tribal Wars)
// @namespace    atalaia-tribos
// @version      6.9.0
// @description:en  Control centre for Tribal Wars: village and whole account (premium overviews), scavenging, farming, recruitment, noblemen, defence and operations. Reads the world settings; reads and calculates, every action in the game is your click. On a private clone (localhost, local network) scheduled orders leave by themselves.
// @description  Centro de controlo para Tribos: aldeia e conta inteira (Visualizações premium), busca, farm, recrutamento, nobres, defesa e operações. Funciona em qualquer mundo PT: lê as configurações do mundo. Lê e calcula; cada ação no jogo é um clique teu. Num clone privado (localhost, rede local) as ordens marcadas saem sozinhas.
// @match        https://*.tribalwars.com.pt/game.php*
// @match        https://*.tribalwars.net/game.php*
// @match        https://*.tribalwars.co.uk/game.php*
// @match        https://*.tribalwars.us/game.php*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_notification
// @grant        unsafeWindow
// @run-at       document-idle
// @homepageURL  https://github.com/rjvc/atalaia-tw
// @updateURL    https://raw.githubusercontent.com/rjvc/atalaia-tw/main/atalaia.user.js
// @downloadURL  https://raw.githubusercontent.com/rjvc/atalaia-tw/main/atalaia.user.js
// ==/UserScript==

(function () {
  'use strict';
  // Se algo falhar ao arrancar, mostra o erro em vez de ficar invisível
  const fail = e => { const en = (() => { let l = null; try { l = GM_getValue('tbp_lang', null); } catch (x) {} return l ? l === 'en' : !/\.com\.pt$/i.test(location.hostname); })(); try { const bd = document.getElementById('tbp-body'); if (bd) { bd.innerHTML = '<p style="color:#b3261e;font-weight:bold">O Atalaia falhou: ' + String((e && e.message) || e).replace(/</g, '&lt;') + '</p>'; return; } if (document.getElementById('tbp')) return; const d = document.createElement('div'); d.id = 'tbp-err'; d.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:12001;max-width:calc(100% - 24px);background:#7a2a0a;color:#fff;font:bold 13px Verdana,Arial,sans-serif;padding:10px 14px;border-radius:12px;box-shadow:0 4px 14px rgba(0,0,0,.45)'; d.textContent = (en ? 'Atalaia did not start: ' : 'Atalaia não arrancou: ') + ((e && e.message) || e); d.onclick = () => d.remove(); document.body.appendChild(d); } catch (x) {} };
  try { main(); } catch (e) { console.error('[Atalaia]', e); fail(e); }
  function main() {
  const W = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
  const gd = W.game_data;
  if (!gd || !gd.village || document.getElementById('tbp')) return;
  const V = gd.village, vid = V.id;
  let now0 = Date.now(), base = { wood: +V.wood, stone: +V.stone, iron: +V.iron };
  const qs = new URLSearchParams(location.search);
  const screen = gd.screen, mode = qs.get('mode') || '';
  const IMG = W.image_base || '/graphic/';
  // Firefox: os pedidos têm de sair da página (com as cookies do jogo) e as funções entregues à página têm de ser exportadas
  const pfetch = (u, o) => { try { if (W.fetch && W !== window) return W.fetch(new URL(u, location.href).href, o); } catch (e) {} try { return fetch(u, o); } catch (e) { return Promise.reject(e); } };
  const toPage = fn => { try { return typeof exportFunction === 'function' ? exportFunction(fn, W) : fn; } catch (e) { return fn; } };
  const MOB = () => !!(window.matchMedia && window.matchMedia('(max-width: 700px)').matches);

  // ================= Língua =================
  // Duas línguas diferentes: a do JOGO (para ler as páginas; vem do domínio do servidor) e a do PAINEL (escolhida nas
  // Opções; por omissão a do jogo). Os textos do painel escrevem-se em português dentro de T('...'); cada módulo junta
  // as suas traduções a EN. Valores variáveis entram como {0}, {1}... e passam como argumentos: T('faltam {0}', x).
  // Clone privado (localhost, rede local...): páginas em português, e o motor automático (85) pode trabalhar
  const PRIV = /^(localhost|127\.0\.0\.1|10(\.\d{1,3}){3}|192\.168(\.\d{1,3}){2}|172\.(1[6-9]|2\d|3[01])(\.\d{1,3}){2}|([a-z0-9-]+\.)+(localhost|test|local|lan|internal|home\.arpa))$/i.test(location.hostname);
  const GLANG = PRIV || /\.com\.pt$/i.test(location.hostname) ? 'pt' : 'en';
  const LANG = (() => { try { const v = GM_getValue('tbp_lang', null); if (v === 'pt' || v === 'en') return v; } catch (e) {} return GLANG; })();
  const LOC = LANG === 'en' ? 'en-GB' : 'pt-PT';
  const EN = {};
  const TMISS = new Set(); // textos sem tradução (os testes verificam que fica vazio)
  const T = (s, ...a) => {
    let r = s;
    if (LANG !== 'pt') { if (EN[s] != null) r = EN[s]; else TMISS.add(s); }
    return a.length ? r.replace(/\{(\d+)\}/g, (m, i) => a[+i] != null ? a[+i] : '') : r;
  };
  // Nomes no painel (os nomes portugueses ficam em B e U, em 10-mundo.js)
  const BN_EN = { main: 'Headquarters', barracks: 'Barracks', stable: 'Stable', garage: 'Workshop', watchtower: 'Watchtower', snob: 'Academy', smith: 'Smithy', statue: 'Statue', market: 'Market', wood: 'Timber camp', stone: 'Clay pit', iron: 'Iron mine', farm: 'Farm', storage: 'Warehouse', hide: 'Hiding place', church: 'Church', church_f: 'First church', place: 'Rally point', wall: 'Wall' };
  const UN_EN = { spear: 'Spear fighters', sword: 'Swordsmen', axe: 'Axemen', archer: 'Archers', spy: 'Scouts', light: 'Light cavalry', marcher: 'Mounted archers', heavy: 'Heavy cavalry', ram: 'Rams', catapult: 'Catapults', knight: 'Paladin', snob: 'Noblemen', militia: 'Militia' };
  const bName = b => LANG === 'en' ? BN_EN[b] || b : (B[b] ? B[b][0] : b);
  const uName = u => LANG === 'en' ? UN_EN[u] || u : (U[u] ? U[u][0] : u);
  // Textos das páginas do jogo, por língua do jogo. Os ingleses vêm do tribalwars.net/.co.uk/.us e estão por confirmar
  // em páginas reais (usar "Copiar esta página para diagnóstico").
  const GT = {
    pt: {
      when: '(hoje|amanh[ãa]|ontem|(?:em\\s+)?(\\d{1,2})\\.(\\d{1,2})\\.?)\\s*(?:às|as)\\s*(\\d{1,2}):(\\d{2})(?::(\\d{2}))?',
      tomorrow: /amanh/i, yesterday: /ontem/i,
      level: 'nivel', buildQueue: /^\s*Fila de constru/i, cancel: /Cancelar/,
      offerHead: [/ofere[çc]o/i, /procuro/i], merchants: /(?:Comerciantes|Mercadores)[^\d]{0,30}(\d+)\s*\/\s*(\d+)/i, howMany: /quantas/i, recruit: /^\s*recrutar\s*$/i, duration: /Dura[çc][ãa]o/i,
      rewards: /Recursos recolh[íi]veis:?\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)/, rewardsBox: /Recursos recolh[íi]veis/,
      prodCols: { pts: /pontos/i, store: /armaz/i, merch: /comerc/i, farm: /fazenda|popula/i, build: /constru/i, rec: /recrut/i },
      unitRows: [['own', /tuas|suas|pr[oó]pri/i], ['inVil', /na aldeia|dentro/i], ['out', /fora/i], ['transit', /tr[aâ]nsito|caminho/i], ['total', /total/i]],
      units: [['marcher', /arqueiros? a cavalo/], ['heavy', /cavalaria pesada/], ['light', /cavalaria leve/], ['spear', /lanceiro/], ['sword', /espadach/],
        ['axe', /viking|b[áa]rbaro/], ['archer', /arqueiro/], ['spy', /batedor/], ['ram', /ar[íi]ete/], ['catapult', /catapulta/], ['knight', /paladino/], ['snob', /nobre/]],
      barb: /b[áa]rbara|b[óo]nus/i, report: { time: /^Tempo de batalha/i, from: /^Origem/i, to: /^Destino/i, def: /^Defensor/i, qty: /^Quantidade/i, loss: /^Baixas/i, haul: /^Saque/i },
      bname: b => B[b] ? B[b][0] : b
    },
    en: {
      when: '(today|tomorrow|yesterday|(?:on\\s+)?(\\d{1,2})\\.(\\d{1,2})\\.?)\\s*at\\s*(\\d{1,2}):(\\d{2})(?::(\\d{2}))?',
      tomorrow: /tomorrow/i, yesterday: /yesterday/i,
      level: 'level', buildQueue: /^\s*(Construction|Building) queue/i, cancel: /Cancel/,
      offerHead: [/\boffer/i, /\bfor\b/i], merchants: /Merchants[^\d]{0,30}(\d+)\s*\/\s*(\d+)/i, howMany: /number of offers|how many/i, recruit: /^\s*recruit\s*$/i, duration: /Duration/i,
      rewards: /(?:Collectable|Collectible) resources:?\s*([\d.,]+)\s+([\d.,]+)\s+([\d.,]+)/i, rewardsBox: /(?:Collectable|Collectible) resources/i,
      prodCols: { pts: /points/i, store: /warehouse|storage/i, merch: /merchant/i, farm: /farm|population/i, build: /construction|build/i, rec: /recruit/i },
      unitRows: [['own', /your own|own/i], ['inVil', /in the village|in village/i], ['out', /outside/i], ['transit', /in transit|on the way/i], ['total', /total/i]],
      units: [['marcher', /mounted archer/], ['heavy', /heavy cavalry/], ['light', /light cavalry/], ['spear', /spear/], ['sword', /swords/],
        ['axe', /axe/], ['archer', /archer/], ['spy', /scout/], ['ram', /\brams?\b/], ['catapult', /catapult/], ['knight', /paladin/], ['snob', /noblem[ae]n/]],
      barb: /barbarian|bonus/i, report: { time: /^Battle time/i, from: /^Origin/i, to: /^Destination/i, def: /^Defender/i, qty: /^Quantity/i, loss: /^Losses/i, haul: /^Haul/i },
      bname: b => BN_EN[b] || b
    }
  }[GLANG];
  Object.assign(EN, {
    'Madeira': 'Wood', 'Argila': 'Clay', 'Ferro': 'Iron',
    'Batedor': 'Scout', 'Cav. leve ou paladino': 'Light cav. or paladin', 'Cav. pesada': 'Heavy cav.', 'Lança, machado ou arqueiro': 'Spear, axe or archer',
    'Espadachim': 'Swordsman', 'Aríete ou catapulta': 'Ram or catapult', 'Nobre': 'Nobleman',
    'Lanceiros': 'Spear fighters', 'Espadachins': 'Swordsmen', 'Bárbaros': 'Axemen', 'Arqueiros': 'Archers', 'Batedores': 'Scouts', 'Cavalaria leve': 'Light cavalry',
    'Arqueiros a cavalo': 'Mounted archers', 'Cavalaria pesada': 'Heavy cavalry', 'Aríetes': 'Rams', 'Catapultas': 'Catapults', 'Paladino': 'Paladin', 'Nobres': 'Noblemen'
  });
  // ================= Dados do jogo =================
  // Custos base e nomes (iguais em todos os mundos). Velocidades, população, carga, defesa e fatores de custo
  // vêm depois do próprio mundo (12-config-do-mundo.js); os números abaixo só valem até essa leitura.
  const B = {
    main: ['Edifício principal', [90, 80, 70], [1.26, 1.275, 1.26]],
    barracks: ['Quartel', [200, 170, 90], [1.26, 1.28, 1.26]],
    stable: ['Estábulo', [270, 240, 260], [1.26, 1.28, 1.26]],
    garage: ['Oficina', [300, 240, 260], [1.26, 1.28, 1.26]],
    watchtower: ['Torre de vigia', [12000, 14000, 10000], [1.17, 1.17, 1.18]],
    snob: ['Academia', [15000, 25000, 10000], [2, 2, 2]],
    smith: ['Ferreiro', [220, 180, 240], [1.26, 1.275, 1.26]],
    statue: ['Estátua', [220, 220, 220], [1.26, 1.275, 1.26]],
    market: ['Mercado', [100, 100, 100], [1.26, 1.275, 1.26]],
    wood: ['Bosque', [50, 60, 40], [1.25, 1.275, 1.245]],
    stone: ['Poço de argila', [65, 50, 40], [1.27, 1.265, 1.24]],
    iron: ['Mina de ferro', [75, 65, 70], [1.252, 1.275, 1.24]],
    farm: ['Fazenda', [45, 40, 30], [1.3, 1.32, 1.29]],
    storage: ['Armazém', [60, 50, 40], [1.265, 1.27, 1.245]],
    hide: ['Esconderijo', [50, 60, 50], [1.25, 1.25, 1.25]],
    church: ['Igreja', [16000, 20000, 5000], [1.26, 1.28, 1.26]],
    church_f: ['Primeira igreja', [10, 20, 10], [1.26, 1.28, 1.26]],
    place: ['Praça de reuniões', [10, 40, 30], [1.26, 1.275, 1.26]],
    wall: ['Muralha', [50, 100, 20], [1.26, 1.275, 1.26]]
  };
  // nome, custo, população, carga, edifício
  const U = {
    spear: ['Lanceiros', [50, 30, 10], 1, 25, 'barracks'],
    sword: ['Espadachins', [30, 30, 70], 1, 15, 'barracks'],
    axe: ['Bárbaros', [60, 30, 40], 1, 10, 'barracks'],
    archer: ['Arqueiros', [100, 30, 60], 1, 10, 'barracks'],
    spy: ['Batedores', [50, 50, 20], 2, 0, 'stable'],
    light: ['Cavalaria leve', [125, 100, 250], 4, 80, 'stable'],
    marcher: ['Arqueiros a cavalo', [250, 100, 150], 5, 50, 'stable'],
    heavy: ['Cavalaria pesada', [200, 150, 600], 6, 50, 'stable'],
    ram: ['Aríetes', [300, 200, 200], 5, 0, 'garage'],
    catapult: ['Catapultas', [320, 400, 100], 8, 0, 'garage'],
    knight: ['Paladino', [0, 0, 0], 10, 100, 'statue'],
    snob: ['Nobres', [40000, 50000, 50000], 100, 0, 'snob']
  };
  const SPD = { spy: ['Batedor', 10], light: ['Cav. leve ou paladino', 11.111111], heavy: ['Cav. pesada', 12.222222], axe: ['Lança, machado ou arqueiro', 20], sword: ['Espadachim', 24.444444], ram: ['Aríete ou catapulta', 33.333333], snob: ['Nobre', 38.888889] };
  // Unidade mais rápida compatível com um ataque: R = segundos que faltavam quando foi visto pela 1.ª vez, d = campos
  const guessUnit = (R, d) => Object.entries(SPD).map(([k, [n, sp]]) => [k, n, d * sp * 60]).sort((a, b) => a[2] - b[2]).find(x => x[2] >= R - 2) || null;
  // defesa geral / contra cavalaria / contra arqueiros (valores base; o mundo substitui)
  const DEF = { spear: [15, 45, 20], sword: [50, 25, 40], axe: [10, 5, 10], archer: [50, 40, 5], spy: [2, 1, 2], light: [30, 40, 30], marcher: [40, 30, 50], heavy: [200, 80, 180], knight: [250, 400, 150] };
  const LF = [0.10, 0.25, 0.50, 0.75];
  const RN = [T('Madeira'), T('Argila'), T('Ferro')], RC = ['wood', 'stone', 'iron'];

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

  // ================= Leitura de dados (do ecrã atual ou de páginas pedidas) =================
  function parseScav(html) {
    const lock = [...html.matchAll(/"is_locked":\s*(true|false)/g)].map(m => m[1] === 'true');
    const parts = html.split('"scavenging_squad":').slice(1);
    const opts = parts.slice(0, 4).map((p, i) => {
      const o = { locked: !!lock[i], ret: null, units: null };
      if (!/^\s*null/.test(p)) {
        const r = p.match(/"return_time":\s*(\d+)/); if (r) o.ret = +r[1] * 1000;
        const u = p.match(/"unit_counts":\s*\{([^}]*)\}/); if (u) { try { o.units = JSON.parse('{' + u[1] + '}'); } catch (e) {} }
      }
      return o;
    });
    let home = null;
    const h = html.match(/"unit_counts_home":\s*\{([^}]*)\}/); if (h) { try { home = JSON.parse('{' + h[1] + '}'); } catch (e) {} }
    if (!opts.length || !home) return null;
    const unlock = [...html.matchAll(/"loot_factor":\s*([\d.]+),\s*"unlock_cost":\s*\{\s*"wood":\s*(\d+),\s*"stone":\s*(\d+),\s*"iron":\s*(\d+)\s*\},\s*"unlock_duration_seconds":\s*(\d+)/g)].slice(0, 4).map(m => ({ c: [+m[2], +m[3], +m[4]], dur: +m[5] }));
    const uT = [...html.matchAll(/"unlock_time":\s*(null|\d+)/g)].slice(0, 4).map(m => m[1] === 'null' ? null : +m[1] * 1000);
    opts.forEach((o, i) => { o.unlock = unlock[i] || null; o.unlockT = uT[i] || null; });
    return { t: Date.now(), opts, home };
  }
  function parseTrain(doc) {
    if (!doc.querySelector('#train_form')) return null;
    const tot = {};
    // "na aldeia/total" está no bloco da própria unidade: sobe a partir do campo até ao 1.º contentor com esse texto,
    // sem nunca passar para um contentor com campos de outras unidades (no telemóvel os blocos são divs, não linhas)
    const uIn = el => [...el.querySelectorAll('input[name]')].filter(x => U[x.name]).length;
    doc.querySelectorAll('#train_form input[name]').forEach(i => {
      if (!U[i.name]) return;
      for (let el = i.parentElement; el && el.id !== 'train_form'; el = el.parentElement) {
        if (uIn(el) > 1) break;
        const m = el.textContent.match(/(\d[\d.]*)\s*\/\s*(\d[\d.]*)/); if (m) { tot[i.name] = +m[2].replace(/\./g, ''); break; }
      }
    });
    const items = queueItems(doc);
    // Unidades em recrutamento ("19 Lanceiros"): somam por unidade para o plano não pedir o que já está na fila
    const q = {};
    items.forEach(it => { if (it.u && it.n) q[it.u] = (q[it.u] || 0) + it.n; });
    return { t: Date.now(), tot, qEnd: queueEnd(items), q };
  }
  // Fila de recrutamento. No computador: linhas com "hoje às 14:33" e "Cancelar". Na versão móvel pode ser em blocos,
  // só com a duração ("3:35:53") e um X. Cada item é o elemento mais interior com unidade e quantidade
  const QSEL = '[id^="trainqueue_wrap"], .trainqueue_wrap, [id*="trainqueue"], [class*="trainqueue"]';
  function queueItems(root) {
    const boxes = root.matches && root.matches(QSEL) ? [root] : [...root.querySelectorAll(QSEL)].filter((b, i, a) => !a.some(o => o !== b && o.contains(b)));
    const out = [];
    boxes.forEach(bx => {
      const cand = [...bx.querySelectorAll('tr, li, div')].filter(e => !e.querySelector('th') && queueUnit(e) && /\d/.test(e.textContent));
      cand.filter(e => !cand.some(o => o !== e && e.contains(o) && queueUnit(o))).forEach(e => {
        const t = e.textContent.replace(/\s+/g, ' '), u = queueUnit(e), m = t.match(/(?:^|\s)(\d[\d.]*)\s*[A-Za-zÀ-ÿ]/);
        const d = t.match(/(\d+):(\d{2}):(\d{2})/), at = parseWhen(t);
        out.push({ u, n: m ? parseInt(m[1].replace(/\./g, ''), 10) : 0, at: at || 0, dur: d ? (+d[1] * 3600 + +d[2] * 60 + +d[3]) * 1000 : 0 });
      });
    });
    return out;
  }
  // Fim da fila: a hora do último item se o jogo a mostrar; senão, a soma das durações (o 1.º é a contagem em curso)
  const queueEnd = items => { if (!items.length) return 0; const at = items.map(x => x.at).filter(Boolean); if (at.length) return Math.max(...at); const s = items.reduce((a, x) => a + x.dur, 0); return s ? Date.now() + s : 0; };
  // Unidade de uma linha da fila: pelo ícone (classe ou imagem com o id da unidade) ou pelo nome em português
  const QN = GT.units;
  function queueUnit(r) {
    for (const el of r.querySelectorAll('[class], img')) {
      const c = [...el.classList].find(x => U[x.replace(/^unit_/, '')]); if (c) return c.replace(/^unit_/, '');
      const s = (el.getAttribute('src') || '').match(/unit_(\w+?)(?:_\w+)?\.(?:png|webp|gif)/); if (s && U[s[1]]) return s[1];
    }
    const t = (r.cells && r.cells[0] ? r.cells[0] : r).textContent.toLowerCase();
    const f = QN.find(([, re]) => re.test(t)); return f ? f[0] : null;
  }
  // Ecrã Recrutar (screen=train): quartel e estábulo na mesma página
  function parseTrainSplit(doc) {
    const all = parseTrain(doc); if (!all) return null;
    // fim da fila de cada edifício: pelo contentor próprio ou, se não houver, pelas unidades desse edifício
    const qOf = k => { const w = doc.querySelector('#trainqueue_wrap_' + k) || doc.querySelector('[id*="trainqueue"][id*="' + k + '"]'); return queueEnd(w ? queueItems(w) : queueItems(doc).filter(x => U[x.u] && U[x.u][4] === k)); };
    const only = (o, k) => { const t = {}; Object.keys(o).forEach(u => { if (U[u] && U[u][4] === k) t[u] = o[u]; }); return t; };
    const pick = k => ({ t: Date.now(), tot: only(all.tot, k), qEnd: qOf(k), q: only(all.q, k) });
    return { barracks: pick('barracks'), stable: pick('stable'), garage: pick('garage') };
  }
  // Fila de obras. No computador cada obra é uma linha com a classe buildorder_X; na versão móvel a estrutura pode
  // ser outra, por isso também se reconhece o edifício pelo nome. Sem contentor da fila não se devolve nada
  // (assim uma página diferente nunca apaga uma fila que já se conhecia).
  const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const BNAME = () => Object.keys(B).map(k => [k, norm(GT.bname(k))]).sort((a, b) => b[1].length - a[1].length);
  function parseMain(doc) {
    let qBox = doc.querySelector('#buildqueue, #build_queue, [id*="buildqueue"], [id*="build_queue"], .buildqueue, [class*="build-queue"], [class*="buildqueue"]');
    if (!qBox) {
      // versão móvel: caixa com o título "Fila de construção"
      const h = [...doc.querySelectorAll('h1, h2, h3, h4, h5, .head, [class*="header"], [class*="title"], th')].find(x => GT.buildQueue.test(x.textContent) && x.textContent.length < 60);
      if (h) { const p = h.parentElement; qBox = p && p.textContent.length < 2500 ? p : h.nextElementSibling; }
    }
    if (!qBox) return null; // sem a fila à vista não se sabe nada: manter o que já se sabia
    const q = {}; let qEnd = 0, n = 0;
    const lvlOf = t => +((String(t).match(/n[íi]vel\s+(\d+)/i) || [])[1] || 0);
    const items = [...qBox.querySelectorAll('[class*="buildorder_"]')];
    if (items.length) {
      items.forEach(r => {
        const b = (String(r.className || '').match(/buildorder_(\w+)/) || [])[1], L = lvlOf(r.textContent);
        if (!b || !B[b] || !L) return;
        n++; q[b] = Math.max(q[b] || 0, L);
        const te = r.querySelector('[data-endtime]'), e = parseWhen(r.textContent) || (te ? +te.getAttribute('data-endtime') * 1000 : 0); if (e) qEnd = Math.max(qEnd, e);
      });
    } else {
      // outra estrutura: ler o texto da caixa ("Poço de Argila (nível 12) 0:45:22 - amanhã às 00:15:58")
      const txt = norm(qBox.textContent.replace(/\s+/g, ' '));
      BNAME().forEach(([k, nm]) => { for (const m of txt.matchAll(new RegExp(nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\(?\\s*' + GT.level + '\\s+(\\d+)', 'g'))) { n++; q[k] = Math.max(q[k] || 0, +m[1]); } });
      const raw = qBox.textContent.replace(/\s+/g, ' ');
      for (const m of raw.matchAll(new RegExp(GT.when, 'gi'))) { const e = parseWhen(m[0]); if (e) qEnd = Math.max(qEnd, e); }
      qBox.querySelectorAll('[data-endtime]').forEach(te => { const e = +te.getAttribute('data-endtime') * 1000; if (e > qEnd) qEnd = e; });
    }
    return { t: Date.now(), q, qEnd, n };
  }
  function parseCmds(doc) {
    const rows = sel => [...doc.querySelectorAll(sel)].filter(r => r.querySelector('a[href*="info_command"]'));
    const read = r => {
      const tEl = r.querySelector('[data-endtime]'), sp = r.querySelector('span.timer');
      const end = tEl ? +tEl.getAttribute('data-endtime') * 1000 : (parseHMS(sp && sp.textContent) != null ? Date.now() + parseHMS(sp.textContent) * 1000 : null);
      const src = [...r.querySelectorAll('img')].map(i => i.getAttribute('src') || '').join(' ');
      const type = /return|back/.test(src) ? 'volta' : /support/.test(src) ? 'apoio' : 'ataque';
      const cs = [...(r.textContent || '').matchAll(/(\d{1,3})\|(\d{1,3})/g)], to = cs.length ? cs[cs.length - 1][1] + '|' + cs[cs.length - 1][2] : null;
      return { end, type, to };
    };
    const out = rows('[id*="outgoing"] tr, [class*="outgoing"] tr').map(read).filter(x => x.end);
    return { t: Date.now(), out };
  }
  // Ataques a chegar (página de ataques a chegar): origem, jogador e hora
  function parseInc(doc) {
    const rows = [...doc.querySelectorAll('tr')].filter(r => r.querySelector('a[href*="info_command"]'));
    if (!doc.querySelector('#incomings_table, #incomings_form, [id*="incoming"]') && !rows.length) return null;
    const out = rows.map(r => {
      const a = r.querySelector('a[href*="info_command"]'), id = ((a.getAttribute('href') || '').match(/[?&]id=(\d+)/) || [])[1];
      const tEl = r.querySelector('[data-endtime]'), sp = r.querySelector('span.timer');
      const end = tEl ? +tEl.getAttribute('data-endtime') * 1000 : (parseHMS(sp && sp.textContent) != null ? Date.now() + parseHMS(sp.textContent) * 1000 : null);
      // colunas reais: Destino e depois Origem; se vierem trocadas, a aldeia que é nossa é o destino
      const mine = Object.values(myVillages()).map(v => [v.x, v.y]), isMine = c => mine.some(m => sameXY(m, c));
      const vl = [...r.querySelectorAll('a[href*="info_village"]')].map(a => coordsIn(a.textContent)[0]).filter(Boolean), cs = coordsIn(r.textContent);
      let to = vl[0] || cs.find(isMine) || own, from = vl[1] || cs.find(c => !sameXY(c, to)) || null;
      if (from && isMine(from) && !isMine(to)) { const x = to; to = from; from = x; }
      const pl = r.querySelector('a[href*="info_player"]');
      return { id, end, from, to, player: pl ? pl.textContent.trim() : '', label: (a.textContent || '').trim() };
    }).filter(x => x.id && x.end);
    return { t: Date.now(), out };
  }
  function parseSmith(html, doc) {
    const lv = {};
    for (const m of html.matchAll(/"(\w+)":\{"id":"\1","name":"[^"]*","level":"(\d+)","level_after":(\d+)/g)) lv[m[1]] = [+m[2], +m[3]];
    if (!Object.keys(lv).length) return null;
    const rows = [...doc.querySelectorAll('tr')].filter(r => !r.querySelector('tr') && GT.cancel.test(r.textContent) && parseWhen(r.textContent));
    return { t: Date.now(), lv, qEnd: rows.length ? parseWhen(rows[rows.length - 1].textContent) : 0 };
  }
  // ecrã atual
  if (screen === 'smith') { const s = parseSmith(document.documentElement.innerHTML, document); if (s) set('d_smith', s); }
  if (screen === 'place' && mode === 'scavenge') { const s = parseScav(document.documentElement.innerHTML); if (s) set('d_scav', s); }
  if (screen === 'barracks' || screen === 'stable') { const s = parseTrain(document); if (s) set('d_' + screen, s); }
  if (screen === 'main') { const s = parseMain(document); if (s) { set('d_main', s); set('queue', s.q); } }
  if (screen === 'overview') set('d_cmds', parseCmds(document));

  Object.assign(EN, {
    "Atualizar": "Refresh",
    "A atualizar...": "Refreshing...",
    "Não consegui ler {0} de {1} páginas. Se a sessão terminou, volta a entrar no jogo.": "Could not read {0} of {1} pages. If your session has expired, log in to the game again.",
    "Atualizado em {0} s.": "Refreshed in {0} s."
  });
  const SRC = [['inc', 'overview_villages&mode=incomings&subtype=attacks'], ['scav', 'place&mode=scavenge'], ['barracks', 'barracks'], ['stable', 'stable'], ['smith', 'smith'], ['main', 'main'], ['cmds', 'overview'], ['offers', 'market&mode=own_offer']];
  let busy = false;
  const parseAny = (k, html) => { const doc = new DOMParser().parseFromString(html, 'text/html'); return k === 'scav' ? parseScav(html) : k === 'main' ? parseMain(doc) : k === 'cmds' ? parseCmds(doc) : k === 'inc' ? parseInc(doc) : k === 'smith' ? parseSmith(html, doc) : k === 'offers' ? parseOffers(doc) : parseTrain(doc); };
  async function refresh(force) {
    if (busy) return;
    // Vários separadores do jogo abertos: só um lê de cada vez (os dados guardados são partilhados)
    const lk = 'tbp_lock_' + vid, lock = getG(lk, 0);
    if (!force && isNum(lock) && Date.now() - lock < 45000) return;
    busy = true; setG(lk, Date.now());
    try { await refreshInner(force); } catch (e) { console.error('[Atalaia]', e); }
    finally { busy = false; setG(lk, 0); const b2 = $('tbp-ref'); if (b2) { b2.disabled = false; b2.textContent = T('Atualizar'); } }
  }
  async function refreshInner(force) {
    const maxAge = force ? 0 : getG('tbp_every', 15) * 60000, t0 = Date.now(), now = Date.now();
    // Sem pedir nada ao servidor sem razão: só lê uma página se nunca foi lida, se ficou velha,
    // ou se já passou a hora de algo que lá estava a decorrer (obra, recrutamento, busca, comando)
    const passed = (d, x) => x && x > d.t && x <= now;
    const due = k => {
      if (k === 'inc') { const n = +(gd.player.incomings || 0), d = get('d_inc', null); if (!n) { if (d && d.out.length) set('d_inc', { t: now, out: [] }); return false; } return !d || d.out.filter(x => x.end > now).length !== n || now - d.t > 120000; }
      // página que não se deixou ler (sessão terminada, versão diferente): espera 10 minutos antes de tentar outra vez
      if (!force && Date.now() - (getG('tbp_fail_' + vid + '_' + k, 0) || 0) < 600000) return false;
      const d = get('d_' + k, null); if (!d) return true;
      if (now - d.t >= maxAge) return true;
      if (k === 'scav') return (d.opts || []).some(o => passed(d, o.ret));
      if (k === 'cmds') return (d.out || []).some(c => passed(d, c.end));
      return passed(d, d.qEnd);
    };
    const todo = SRC.filter(([k]) => due(k) && !(k === 'scav' && !WORLD.scav) && !(k === 'stable' && !(+V.buildings.stable > 0)) && !(k === 'smith' && !(+V.buildings.smith > 0)) && !(k === 'offers' && !(+V.buildings.market > 0)));
    const btn = $('tbp-ref'); if (btn) { btn.disabled = true; btn.textContent = T('A atualizar...'); }
    // Um pedido de cada vez, com pausa, como alguém a abrir páginas
    const res2 = [];
    for (let i = 0; i < todo.length; i++) {
      const [k, sc] = todo[i];
      if (i) await new Promise(r => setTimeout(r, force ? 350 : 1200 + Math.random() * 1500));
      try { const v = parseAny(k, await (await pfetch(link(sc))).text()); if (v) { set('d_' + k, v); if (k === 'main') set('queue', v.q); res2.push({ status: 'fulfilled' }); } else { setG('tbp_fail_' + vid + '_' + k, Date.now()); res2.push({ status: 'rejected' }); } } catch (e) { setG('tbp_fail_' + vid + '_' + k, Date.now()); res2.push({ status: 'rejected' }); }
    }
    let accOk = false; try { accOk = await refreshAcc(force); } catch (e) { console.error('[Atalaia]', e); }
    const fail = res2.filter(x => x.status === 'rejected').length;
    if (todo.length) setG('tbp_last_' + vid, Date.now());
    if (fail && force) toast(T('Não consegui ler {0} de {1} páginas. Se a sessão terminou, volta a entrar no jogo.', fail, todo.length), false); else if (force) toast(T('Atualizado em {0} s.', ((Date.now() - t0) / 1000).toFixed(1).replace('.', LANG === 'pt' ? ',' : '.')));
    if (force) render(); else if (['agora', 'evol', 'tropas'].includes(tab) || (accOk && tab === 'conta')) safeRender();
  }
  let liveFn = null;
  // Painel do ecrã atual que mostra dados da própria página (Principal: próxima obra do plano; Recrutar: o que recrutar; Mercado: ofertas sugeridas): volta a desenhar-se
  // quando a página muda. Os outros (Assistente, Busca, Recrutar) têm estado próprio e não se redesenham daqui.
  // Só redesenha quando a sugestão muda (o botão não é trocado debaixo do dedo sem razão).
  let ctxKey = null;
  const ctxAgain = () => { const rec = screen === 'train' || screen === 'barracks' || screen === 'stable', mko = screen === 'market' && mode === 'own_offer'; if (screen !== 'main' && !rec && !mko) return; let k = ''; try { k = JSON.stringify(rec ? [recommend().out, nightQueue().n] : mko ? marketAdvice() && marketAdvice().list : (nb => [nb, get('queue', {}), nb && nb.c.map((x, k) => res()[k] < x), nb && !!buildBtn(nb.b, nb.L), nb && buildWhy(nb.b, nb.L)])(nextBuildCost())); } catch (e) {} if (ctxKey === null) { ctxKey = k; return; } if (k === ctxKey) return; const a = document.activeElement, el = $('tbp-ctx'); if (!el || (a && el.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName))) return; ctxKey = k; try { renderCtx(); } catch (e) { console.error('[Atalaia]', e); } };
  if (![5, 10, 15, 30].includes(getG('tbp_every', 15))) setG('tbp_every', 15); // valores antigos (1 a 3 min) eram pedidos a mais
  // Ecrã atual: volta a ler sempre que a página muda (obras, recrutamento, busca), sem pedir nada ao servidor
  {
    const live = { market: () => { if (mode === 'own_offer') { const of = parseOffers(document); if (of) { of.mt = of.t; set('d_offers', of); } return; } const m = parseMerch(document), o0 = get('d_offers', null); if (m && (!o0 || JSON.stringify(o0.m) !== JSON.stringify(m) || Date.now() - (o0.mt || 0) > 300000)) set('d_offers', Object.assign({ t: 0, list: [] }, o0 || {}, { m, mt: Date.now() })); }, train: () => { const v = parseTrainSplit(document); if (v) { set('d_barracks', v.barracks); if (+V.buildings.stable > 0) set('d_stable', v.stable); if (+V.buildings.garage > 0) set('d_garage', v.garage); } }, main: () => { const v = parseMain(document); if (v) { set('d_main', v); set('queue', v.q); } }, barracks: () => { const v = parseTrain(document); if (v) set('d_barracks', v); }, stable: () => { const v = parseTrain(document); if (v) set('d_stable', v); }, smith: () => { const v = parseSmith(document.documentElement.innerHTML, document); if (v) set('d_smith', v); }, overview: () => set('d_cmds', parseCmds(document)) };
    // Busca: os dados vêm no código da página e mostram o estado de quando a página abriu. Lê-se só ao abrir;
    // os envios seguintes atualizam pela resposta do jogo (abaixo), senão regravava dados velhos como se fossem novos.
    // O mesmo no Ferreiro (níveis no código da página): lê-se ao abrir e, depois de uma pesquisa, uma leitura da página.
    const scavPage = screen === 'place' && mode === 'scavenge', staleHtml = scavPage || screen === 'smith';
    if (scavPage) { try { const v = parseScav(document.documentElement.innerHTML); if (v) set('d_scav', v); } catch (e) {} }
    if (screen === 'smith' && live.smith) { try { live.smith(); } catch (e) {} }
    const fn = staleHtml ? null : live[screen];
    const target = document.querySelector('#content_value');
    const keyOf = screen === 'place' && mode === 'scavenge' ? 'd_scav' : screen === 'overview' ? 'd_cmds' : screen === 'train' ? 'd_barracks' : screen === 'market' ? 'd_offers' : 'd_' + screen;
    const sig = () => { const d = get(keyOf, null); if (!d) return ''; const c = Object.assign({}, d); delete c.t; delete c.mt; return JSON.stringify(c); };
    if (fn && target) { let tm = null; new MutationObserver(() => { clearTimeout(tm); tm = setTimeout(() => { const before = sig(); fn(); if (sig() !== before) { safeRender(); ctxAgain(); } }, 700); }).observe(target, { childList: true, subtree: true }); }
    liveFn = fn || null;
    if (fn) { try { fn(); } catch (e) {} } // ler já o ecrã atual, antes de desenhar
  }

  // Cada ação feita no jogo (obra, recrutamento, busca, ataque, recompensa) chega por um pedido AJAX:
  // a seguir relemos os recursos do jogo e só as fontes afetadas por essa ação
  {
    const syncGD = () => {
      const g = W.game_data; if (!g || !g.village || +g.village.id !== +vid) return;
      const v = g.village;
      if (v !== V) ['wood_prod', 'stone_prod', 'iron_prod', 'storage_max', 'pop', 'pop_max'].forEach(k => { if (v[k] != null) V[k] = v[k]; });
      if (v !== V && v.buildings) V.buildings = Object.assign({}, v.buildings);
      const nb = { wood: +v.wood, stone: +v.stone, iron: +v.iron };
      if (['wood', 'stone', 'iron'].some(k => !isNaN(nb[k]) && nb[k] !== base[k])) { base = nb; now0 = Date.now(); }
      if (g.player && gd.player && g.player !== gd.player && g.player.incomings != null) gd.player.incomings = g.player.incomings;
    };
    const affects = u => {
      if (!/ajaxaction=|ajax=/.test(u)) return [];
      const sc = (u.match(/[?&]screen=(\w+)/) || [])[1] || '', md = (u.match(/[?&]mode=(\w+)/) || [])[1] || '';
      if (sc === 'main') return ['main'];
      if (sc === 'barracks' || sc === 'stable') return [sc];
      if (sc === 'train') return ['barracks', 'stable'];
      if (sc === 'scavenge_api' || (sc === 'place' && md === 'scavenge')) return ['scav'];
      if (sc === 'am_farm' || sc === 'place') return ['scav', 'cmds'];
      if (sc === 'smith') return ['smith'];
      return [];
    };
    const mine = (screen === 'place' && mode === 'scavenge') || screen === 'smith' ? '' : screen === 'overview' ? 'cmds' : screen; // estas duas releem-se por pedido (dados no código da página)
    let pend = new Set(), tm = null;
    const run = async () => {
      tm = null; syncGD();
      if (liveFn) { try { liveFn(); } catch (e) {} }
      const keys = [...pend].filter(k => k !== mine && !(screen === 'train' && (k === 'barracks' || k === 'stable'))); pend = new Set();
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i], sc = (SRC.find(x => x[0] === k) || [])[1]; if (!sc) continue;
        if (i) await new Promise(r => setTimeout(r, 600));
        try { const v = parseAny(k, await (await pfetch(link(sc))).text()); if (v) { set('d_' + k, v); if (k === 'main') set('queue', v.q); } } catch (e) {}
      }
      safeRender();
    };
    // Junta ações seguidas (ex.: vários envios no assistente) numa só leitura, no máximo uma a cada 8 s
    let lastRun = 0;
    const qOf = data => { let q = data; try { if (q && typeof q === 'object') q = (W.jQuery || W.$).param(q); } catch (e) { q = ''; } const o = {}; String(q || '').split('&').forEach(kv => { const [k0, v0] = kv.split('='); try { o[decodeURIComponent((k0 || '').replace(/\+/g, ' '))] = decodeURIComponent((v0 || '').replace(/\+/g, ' ')); } catch (e) {} }); return o; };
    const jsOf = xhr => { if (!xhr || xhr.status !== 200) return null; try { const js = JSON.parse(String(xhr.responseText || '')); return js && !js.error && !(js.response && js.response.error) ? js : null; } catch (e) { return null; } };
    // Envio de buscas: lê o que foi pedido e o que o jogo respondeu e atualiza logo, sem pedir nada ao servidor.
    // Se a resposta não se deixar ler, cai no caminho normal: uma só leitura da página da busca, pouco depois.
    const scavSent = (url, data, xhr) => {
      if (!/screen=scavenge_api/.test(url) || !xhr || xhr.status !== 200) return false;
      const txt = String(xhr.responseText || ''); let js = null; try { js = JSON.parse(txt); } catch (e) {}
      if (!js || js.error) return false;
      const full = parseScav(txt); if (full) { set('d_scav', full); return true; }
      const reqs = [];
      Object.entries(qOf(data)).forEach(([k, v]) => {
        const m = k.match(/^squad_requests\[(\d+)\]\[(.+)\]$/); if (!m) return;
        const r = reqs[+m[1]] = reqs[+m[1]] || { units: {} }, f = m[2];
        if (f === 'option_id') r.i = +v - 1; else if (f === 'village_id') r.v = +v;
        else { const u = f.match(/^candidate_squad\]\[unit_counts\]\[(\w+)$/); if (u && U[u[1]] && +v > 0) r.units[u[1]] = +v; }
      });
      const res3 = Array.isArray(js.squad_responses) ? js.squad_responses : null;
      const ok = reqs.filter((r, k) => r && r.i >= 0 && r.i <= 3 && (!r.v || r.v === +vid) && Object.keys(r.units).length && !(res3 && res3[k] && res3[k].success === false));
      const n = scavAfterSend(get('d_scav', null), ok, scavConst(document.documentElement.innerHTML), Date.now());
      if (n) { set('d_scav', n); return true; }
      return false;
    };
    // Assistente de Saque: envio aceite com um modelo conhecido tira logo as tropas desse modelo de casa
    const farmSent = (url, data, xhr) => {
      if (!/screen=am_farm/.test(url) || !/ajaxaction=farm\b/.test(url)) return false;
      const js = jsOf(xhr), d = get('d_scav', null); if (!js || !d || !d.home) return false;
      const cu = (js.response && js.response.current_units) || js.current_units;
      if (isObj(cu) && Object.keys(cu).some(u => U[u])) { const home = {}; Object.keys(cu).forEach(u => { if (U[u]) home[u] = Math.max(0, +cu[u] || 0); }); set('d_scav', Object.assign({}, d, { t: Date.now(), home, loc: 1 })); return true; }
      const q = Object.assign(qOf((url.split('?')[1] || '')), qOf(data)), tu = (get('fa_units', null) || {})[q.template_id]; if (!isObj(tu)) return false;
      const home = Object.assign({}, d.home); Object.keys(tu).forEach(u => { home[u] = Math.max(0, (home[u] || 0) - (+tu[u] || 0)); });
      set('d_scav', Object.assign({}, d, { t: Date.now(), home, loc: 1 })); return true;
    };
    let rtm = null; const soonRender = () => { clearTimeout(rtm); rtm = setTimeout(safeRender, 250); };
    const onAjax = (url, data, xhr) => { url = String(url || ''); let done = false, farm = false; try { done = scavSent(url, data, xhr); farm = !done && farmSent(url, data, xhr); } catch (e) { console.error('[Atalaia]', e); } if (done) { safeRender(); return; } if (farm) soonRender();
      // ação no próprio ecrã (ex.: obra adicionada no Principal): o jogo já pôs a página nova quando a resposta acaba,
      // por isso relê-se logo daqui e redesenha-se, sem esperar pela releitura agrupada nem pedir nada ao servidor
      if (liveFn && mine && affects(url).some(k => k === mine || (screen === 'train' && (k === 'barracks' || k === 'stable')))) setTimeout(() => { try { syncGD(); liveFn(); } catch (e) {} safeRender(); ctxAgain(); }, 60); affects(url).filter(k => !(farm && k === 'scav')).forEach(k => pend.add(k)); clearTimeout(tm); tm = setTimeout(() => { lastRun = Date.now(); run(); }, Math.max(1500, lastRun + 8000 - Date.now())); };
    try { const jq = W.jQuery || W.$; if (jq) jq(W.document).ajaxComplete(toPage(function (ev, xhr, o) { onAjax(o && o.url, o && o.data, xhr); })); } catch (e) {}
  }

  // ================= Conta (Visualizações da Conta Premium) =================
  // Três páginas leem todas as aldeias de uma vez: produção, edifícios e tropas. Sem Premium ou com uma só
  // aldeia não se pede nada. Os leitores procuram as colunas pelo cabeçalho (texto ou imagem), não pela posição.
  const ACC_SRC = [['prod', 'overview_villages&mode=prod&group=0&page=-1'], ['builds', 'overview_villages&mode=buildings&group=0&page=-1'], ['units', 'overview_villages&mode=units&type=complete&group=0&page=-1']];
  const premium = () => { try { const f = gd.features || {}; return !!((f.Premium && f.Premium.active) || (f.AccountManager && f.AccountManager.active)); } catch (e) { return false; } };
  const numIn = t => { const m = String(t == null ? '' : t).replace(/[.\s\u00a0]/g, '').match(/-?\d+/); return m ? +m[0] : null; };
  const pairIn = t => { const m = String(t || '').replace(/[.\s\u00a0]/g, '').match(/(\d+)\/(\d+)/); return m ? [+m[1], +m[2]] : null; };
  // Aldeia de uma linha: id pelo link ou data-id, coordenadas e nome pelo texto "Nome (x|y) K55"
  function rowVillage(tr) {
    const links = [...tr.querySelectorAll('a[href*="village="], a[href*="id="]')];
    const a = links.find(x => /\(\d{1,3}\|\d{1,3}\)/.test(x.textContent)) || tr.querySelector('.quickedit-vn, [data-id]');
    const txt = (a || tr).textContent.replace(/\s+/g, ' ');
    const c = txt.match(/\((\d{1,3})\|(\d{1,3})\)/); if (!c) return null;
    let id = a && a.dataset && a.dataset.id ? +a.dataset.id : null;
    if (!id) { const qe = tr.querySelector('[data-id]'); if (qe) id = +qe.dataset.id; }
    if (!id && a && a.getAttribute) { const h = a.getAttribute('href') || '', m = h.match(/[?&](?:village|id)=(\d+)/); if (m) id = +m[1]; }
    if (!id) return null;
    return { id, x: +c[1], y: +c[2], name: txt.slice(0, txt.indexOf('(' + c[1])).trim() || txt.trim() };
  }
  // Tabela da página: a que tem mais linhas de aldeia
  function villageTable(doc, prefer) {
    const cands = (prefer ? [doc.getElementById(prefer)] : []).concat([...doc.querySelectorAll('table')]).filter(Boolean);
    let best = null, n = 0;
    for (const t of cands) { const k = [...t.rows].filter(r => rowVillage(r)).length; if (k > n) { best = t; n = k; } if (t.id === prefer && k) return t; }
    return best;
  }
  // Índices das colunas, contando colspan, a partir da linha de cabeçalho
  function headCols(t) {
    const hr = [...t.rows].find(r => r.querySelector('th')); if (!hr) return [];
    let i = 0; return [...hr.cells].map(c => { const o = { i, n: +(c.colSpan || 1), el: c, txt: c.textContent.replace(/\s+/g, ' ').trim() }; i += o.n; return o; });
  }
  const cellAt = (tr, idx) => { let i = 0; for (const c of tr.cells) { const n = +(c.colSpan || 1); if (idx >= i && idx < i + n) return c; i += n; } return null; };
  function parseProd(doc) {
    const t = villageTable(doc, 'production_table'); if (!t) return null;
    const H = headCols(t), col = re => { const h = H.find(x => re.test(x.txt)); return h ? h.i : -1; };
    const PC = GT.prodCols, iP = col(PC.pts), iS = col(PC.store), iM = col(PC.merch), iF = col(PC.farm), iB = col(PC.build), iR = col(PC.rec);
    const out = {};
    [...t.rows].forEach(tr => {
      const v = rowVillage(tr); if (!v) return;
      const r = ['wood', 'stone', 'iron'].map(k => { const e = tr.querySelector('.res.' + k + ', span.' + k + ', .' + k); return e ? numIn(e.textContent) : null; });
      const busy = i => { if (i < 0) return null; const c = cellAt(tr, i); return c ? !!(c.querySelector('img, .icon, a') || c.textContent.trim()) : null; };
      out[v.id] = Object.assign(v, { pts: iP >= 0 ? numIn((cellAt(tr, iP) || {}).textContent) : null, r: r.every(isNum) ? r : null,
        cap: iS >= 0 ? numIn((cellAt(tr, iS) || {}).textContent) : null, mer: iM >= 0 ? pairIn((cellAt(tr, iM) || {}).textContent) : null,
        pop: iF >= 0 ? pairIn((cellAt(tr, iF) || {}).textContent) : null, qB: busy(iB), qR: busy(iR) });
    });
    return Object.keys(out).length ? out : null;
  }
  // Edifícios: a coluna diz-se pela imagem do cabeçalho (buildings/main.webp) ou pela classe/ligação de ordenação
  function parseBuilds(doc) {
    const t = villageTable(doc, 'buildings_table'); if (!t) return null;
    const keyOf = th => { const s = [...th.querySelectorAll('img, a, span')].map(e => (e.getAttribute('src') || '') + ' ' + (e.getAttribute('href') || '') + ' ' + (e.className || '') + ' ' + (e.dataset ? e.dataset.building || '' : '')).join(' ') + ' ' + (th.className || '');
      const m = s.match(/buildings\/(?:mid\/|big\/)?([a-z_]+?)\d*\.(?:png|webp)|[?&](?:order|sort)=([a-z_]+)|building-([a-z_]+)|\b([a-z_]+)\b(?= )/); const k = m && (m[1] || m[2] || m[3]); return k && B[k] ? k : null; };
    const H = headCols(t).map(h => Object.assign(h, { b: keyOf(h.el) })).filter(h => h.b);
    if (H.length < 5) return null;
    const out = {};
    [...t.rows].forEach(tr => { const v = rowVillage(tr); if (!v) return; const L = {}; H.forEach(h => { const n = numIn((cellAt(tr, h.i) || {}).textContent); if (n != null) L[h.b] = n; }); out[v.id] = Object.assign(v, { L }); });
    return Object.keys(out).length ? out : null;
  }
  // Tropas (vista completa): por aldeia, linhas "tuas", "na aldeia", "fora", "em trânsito", "total"
  function parseUnits(doc) {
    const t = villageTable(doc, 'units_table') || doc.getElementById('units_table'); if (!t) return null;
    const hr = [...t.rows].find(r => r.querySelector('th img[src*="unit_"], th [class*="unit_"]')); if (!hr) return null;
    const us = [...hr.querySelectorAll('img[src*="unit_"], [class*="unit_"]')].map(e => ((e.getAttribute('src') || '') + ' ' + (e.className || '')).match(/unit_([a-z]+)/)).filter(Boolean).map(m => m[1]).filter((u, i, a) => U[u] && a.indexOf(u) === i);
    if (!us.length) return null;
    const out = {}; let cur = null, k = 0;
    const KEYS = GT.unitRows;
    [...t.rows].forEach(tr => {
      if (tr === hr || tr.querySelector('th')) return;
      const v = rowVillage(tr); if (v) { cur = out[v.id] = Object.assign(v, {}); k = 0; }
      if (!cur) return;
      const nums = [...tr.cells].filter(c => /^\s*[\d.\s\u00a0]+\s*$/.test(c.textContent) && c.textContent.trim()).map(c => numIn(c.textContent));
      if (nums.length < us.length) return;
      const lab = [...tr.cells].map(c => c.textContent).join(' '), hit = KEYS.find(([, re]) => re.test(lab));
      const key = hit ? hit[0] : (KEYS[k] || [])[0]; k++;
      if (!key || cur[key]) return;
      const row = {}; us.forEach((u, i) => { row[u] = nums[nums.length - us.length + i] || 0; }); cur[key] = row;
    });
    Object.values(out).forEach(v => { if (!v.own && v.inVil) v.own = v.inVil; });
    return Object.values(out).some(v => v.own) ? out : null;
  }
  // Produção por hora de uma mina (fórmula do jogo; aldeias com bónus produzem mais: é uma estimativa por baixo)
  const prodH = L => (L > 0 ? 30 * 1.163118 ** (L - 1) : 5) * (WORLD.speed || 1);
  // Cada campo de cada aldeia é verificado: um valor estragado fica a null em vez de partir o separador
  const n3 = x => Array.isArray(x) && x.length === 3 && x.every(isNum) ? x : null, n2 = x => Array.isArray(x) && x.length === 2 && x.every(isNum) ? x : null, ob = x => isObj(x) ? x : null;
  function accData() {
    const a = getG('acc', null); if (!a || !isObj(a.v)) return null;
    const v = {}; Object.entries(a.v).forEach(([id, x]) => { if (!isObj(x) || !isNum(x.x) || !isNum(x.y) || !(+id > 0)) return; v[id] = { id: +id, name: typeof x.name === 'string' ? x.name : x.x + '|' + x.y, x: x.x, y: x.y, pts: isNum(x.pts) ? x.pts : null, r: n3(x.r), cap: isNum(x.cap) ? x.cap : null, mer: n2(x.mer), pop: n2(x.pop), qB: typeof x.qB === 'boolean' ? x.qB : null, qR: typeof x.qR === 'boolean' ? x.qR : null, L: ob(x.L), own: ob(x.own), out: ob(x.out), total: ob(x.total) }; });
    return Object.keys(v).length ? { t: a.t, ok: ob(a.ok), v } : null;
  }
  // Lê a conta: no máximo de tbp_every em tbp_every minutos, dentro do mesmo cadeado da sincronização
  async function refreshAcc(force) {
    if (!premium() || +(gd.player.villages || 1) < 2) return false;
    const a = getG('acc', null), maxAge = force ? 0 : getG('tbp_every', 15) * 60000;
    if (a && Date.now() - a.t < maxAge) return false;
    if (!force && Date.now() - (getG('tbp_fail_acc', 0) || 0) < 600000) return false;
    const got = {};
    for (let i = 0; i < ACC_SRC.length; i++) {
      const [k, sc] = ACC_SRC[i];
      if (i) await new Promise(r => setTimeout(r, force ? 400 : 1200 + Math.random() * 1500));
      try { const doc = new DOMParser().parseFromString(await (await pfetch(link(sc))).text(), 'text/html'); got[k] = k === 'prod' ? parseProd(doc) : k === 'builds' ? parseBuilds(doc) : parseUnits(doc); } catch (e) { got[k] = null; }
    }
    if (!got.prod) { setG('tbp_fail_acc', Date.now()); return false; }
    const v = {};
    Object.values(got.prod).forEach(p => { v[p.id] = Object.assign({}, p, (got.builds || {})[p.id] ? { L: got.builds[p.id].L } : {}, (got.units || {})[p.id] ? { own: got.units[p.id].own, out: got.units[p.id].out, total: got.units[p.id].total } : {}); });
    setG('acc', { t: Date.now(), v, ok: { builds: !!got.builds, units: !!got.units } });
    // o registo de aldeias passa a conhecer todas, mesmo as que ainda não abriste
    const reg = getG('tbp_villages', {}); Object.values(v).forEach(x => { reg[x.id] = Object.assign(reg[x.id] || {}, { name: x.name, x: x.x, y: x.y, t: (reg[x.id] || {}).t || 0 }); }); setG('tbp_villages', reg);
    return true;
  }
  // ================= Plano =================
  Object.assign(EN, {
    '{0}: ter {1}': '{0}: have {1}',
    'Nota': 'Note',
    'Não encontrei o formulário Criar ofertas. Abre esse separador do mercado.': 'Could not find the Create offers form. Open that Market tab.',
    'Não encontrei as quantidades da oferta.': 'Could not find the offer amount fields.',
    'Oferta preenchida. Carrega em Criar.': 'Offer filled in. Press Create.',
    'Abre o ecrã Recrutar.': 'Open the Recruit screen.',
    'Nada para recrutar aqui.': 'Nothing to recruit here.',
    'Campos preenchidos, mas não encontrei o botão Recrutar do jogo.': 'Fields filled in, but I could not find the game\'s Recruit button.'
  });
  let plan = get('plan', { steps: [] }), manual = get('manual', {});
  if (!plan || !Array.isArray(plan.steps)) plan = { steps: [] };
  plan.steps = plan.steps.filter(x => x && (x.t === 'build' ? B[x.b] : x.t === 'unit' ? U[x.u] : x.t === 'note'));
  // Dia e noite = bónus noturno do mundo. Horas fixas do mundo quando as tem; onde cada jogador escolhe a hora
  // (night.active 2) ou sem bónus noturno, a escolha das Opções, 23h às 8h por omissão.
  const nightPick = () => !WORLD.nightOn || WORLD.nightMode >= 2;
  const okH = h => Number.isInteger(h) && h >= 0 && h <= 23;
  const sleepWin = () => {
    if (!nightPick() && okH(WORLD.nightStart) && okH(WORLD.nightEnd) && WORLD.nightStart !== WORLD.nightEnd) return [WORLD.nightStart, WORLD.nightEnd];
    const n = getG('night', null); return n && okH(n.s) && okH(n.e) && n.s !== n.e ? [n.s, n.e] : [23, 8];
  };
  // Uma hora cai no bónus noturno? (a defesa de quem é atacado conta x nightDef)
  const inNight = ts => { if (!WORLD.nightOn) return false; const [s, e] = sleepWin(), h = new Date(ts).getHours(); return s < e ? h >= s && h < e : h >= s || h < e; };
  const unitTot = u => {
    const s = get('d_scav', null), now = Date.now();
    const known = s && s.home ? (s.home[u] || 0) + (s.opts || []).reduce((a, o) => a + (o.ret && o.ret > now && o.units ? (o.units[u] || 0) : 0), 0) : null;
    const b = get('d_' + (U[u] ? U[u][4] : 'barracks'), null), t = b && b.tot && isNum(b.tot[u]) ? b.tot[u] : null;
    if (t != null && (known == null || t >= known)) return t;
    return known; // o total lido é menor do que o que se vê em casa e na busca: leitura errada, usar o mínimo conhecido
  };
  // Em recrutamento, lido na última visita ao Recrutar. Total lido + fila lida = total quando a fila acabar,
  // mesmo que parte da fila já tenha acabado entretanto (essas unidades ainda não estão no total guardado)
  const unitQ = u => { const b = get('d_' + (U[u] ? U[u][4] : 'barracks'), null), q = b && isObj(b.q) && isNum(b.q[u]) ? b.q[u] : 0; return q > 0 ? q : 0; };
  function status(st, i) {
    if (st.t === 'build') { const cur = +(V.buildings[st.b] || 0), q = (get('queue', {})[st.b] || 0); return cur >= st.lvl ? 'feito' : Math.max(cur, q) >= st.lvl ? 'fila' : 'falta'; }
    if (st.t === 'unit') { const t = unitTot(st.u); return t == null ? (manual[i] ? 'feito' : 'falta') : t >= st.n ? 'feito' : t + unitQ(st.u) >= st.n ? 'fila' : 'falta'; }
    return manual[i] ? 'feito' : 'falta';
  }
  const label = st => st.t === 'build' ? bName(st.b) + ' ' + st.lvl : st.t === 'unit' ? T('{0}: ter {1}', uName(st.u), fmt(st.n)) : (st.txt || T('Nota'));
  function nextStep() { const s = plan.steps || []; const i = s.findIndex((x, k) => status(x, k) === 'falta'); return i < 0 ? null : { i, s: s[i] }; }
  function nextBuildStep() { const s = plan.steps || []; const i = s.findIndex((x, k) => x.t === 'build' && status(x, k) === 'falta'); return i < 0 ? null : { i, s: s[i] }; }
  function nextBuildCost() { const n = nextBuildStep(); if (!n) return null; const cur = +(V.buildings[n.s.b] || 0), q = get('queue', {})[n.s.b] || 0; const L = Math.max(cur, q) + 1; return { b: n.s.b, L, c: cost(n.s.b, L) }; }
  const etaFor = c => { const r = res(), p = prod(); return Math.max(0, ...c.map((x, k) => (x - r[k]) / (p[k] || 1e-9))); };

  // ================= Noite =================
  function wakeWindow() {
    const [s, e] = sleepWin(), now = new Date(), at = (h, add) => { const d = new Date(now); d.setHours(h, 0, 0, 0); if (add) d.setDate(d.getDate() + add); return d.getTime(); };
    const inside = s < e ? now.getHours() >= s && now.getHours() < e : now.getHours() >= s || now.getHours() < e;
    let tS, tE;
    if (inside) { tS = now.getTime(); tE = at(e, now.getHours() < e ? 0 : 1); } else { tS = at(s, 0); if (tS < now.getTime()) tS = at(s, 1); tE = at(e, 0); while (tE <= tS) tE += 86400000; }
    return { s, e, inside, tS, sec: (tE - now.getTime()) / 1000 };
  }

  // Fila noturna: lanças e espadas que gastam o que o armazém não aguenta até acordar
  function nightQueue() {
    const w = wakeWindow(), r = res(), p = prod(), cap = +V.storage_max, free = +V.pop_max - +V.pop;
    const exc = r.map((x, k) => x + p[k] * w.sec - cap);
    const pack = [0, 1, 2].map(k => 2 * U.spear[1][k] + U.sword[1][k]);
    const need = Math.max(0, ...exc.map((x, k) => x > 0 ? Math.ceil(x / pack[k]) : 0));
    const mx = Math.max(0, Math.min(...pack.map((c, k) => Math.floor(r[k] / c)), Math.floor(free / 3)));
    const fill = r.map((x, k) => p[k] ? Math.max(0, (cap - x) / p[k]) : Infinity), fk = fill.indexOf(Math.min(...fill));
    return { w, need, n: Math.min(need, mx), fillAt: Date.now() + fill[fk] * 1000, fk };
  }
  // Mercado: o que sobra pelo que falta para a próxima obra do plano (só quando acelera a obra)
  // "As suas ofertas" (separador Criar ofertas): recurso oferecido, pedido, quantidade por oferta e número de ofertas
  // Também lê os mercadores livres ("Comerciantes: 3/10"). Sem tabela mas com o formulário de criar ofertas = nenhuma
  // oferta aberta (lista vazia, para não ficar a contar ofertas antigas já aceites ou retiradas).
  // Mercadores livres/total: barra do mercado (ids do jogo, confirmados numa página real) ou o texto "Mercadores: 2/4"
  function parseMerch(doc) {
    const a = doc.querySelector('#market_merchant_available_count'), b = doc.querySelector('#market_merchant_total_count');
    const dg = e => +(e.textContent.replace(/\D/g, '') || 0); // sem numIn: isto corre antes de o módulo 22 o definir
    if (a && b && /\d/.test(a.textContent) && /\d/.test(b.textContent)) return [dg(a), dg(b)];
    const mm = (doc.body ? doc.body.textContent : '').replace(/\s+/g, ' ').match(GT.merchants); return mm ? [+mm[1], +mm[2]] : null;
  }
  function parseOffers(doc) {
    const m = parseMerch(doc);
    const resOf = c => { const s = [...c.querySelectorAll('span, img')].map(e => (e.className || '') + ' ' + (e.getAttribute('src') || '')).join(' '); const k = RC.findIndex(x => new RegExp('\\b' + x + '\\b|/' + x + '\\.').test(s)); return k; };
    // pelo cabeçalho; senão, a tabela (sem campos do formulário) com linhas de dois recursos em células seguidas e quantidades
    const rowRes = tr => { const c = [...tr.cells]; return c.some((x, i) => resOf(x) >= 0 && c[i + 1] && resOf(c[i + 1]) >= 0 && numIn(x.textContent) > 0); };
    const t = [...doc.querySelectorAll('table')].find(x => { const h = x.rows[0], th = h ? [...h.cells].filter(c => c.tagName === 'TH').map(c => c.textContent).join(' ') : ''; return th && GT.offerHead.every(re => re.test(th)); }) // a 1.ª linha da própria tabela (não a de uma tabela à volta)
      || [...doc.querySelectorAll('table')].find(x => !x.querySelector('input[type="radio"], input[name="sell"], input[name="buy"], table') && [...x.rows].some(rowRes));
    if (!t) { const form = doc.querySelector('input[name="sell"], input[name="buy"]') || [...doc.querySelectorAll('input[type="radio"]')].filter(r => RC.includes(r.value)).length >= 6; return form ? { t: Date.now(), list: [], m, tbl: 0 } : null; }
    const list = [];
    // Página real (PC e telemóvel): numa só célula, o recurso oferecido por cima do pedido ("ferro 2.000 / argila 2.000"), e o
    // número de ofertas na linha de baixo ("Quantidade: N", #offer_count_ID). Também aceita uma célula por recurso.
    const icoRes = e => { const s = (e.className || '') + ' ' + (e.getAttribute('src') || ''); return RC.findIndex(x => new RegExp('\\b' + x + '\\b|/' + x + '\\.').test(s)); };
    const rows = [...t.rows];
    rows.forEach((tr, ri) => { const c = [...tr.cells]; if (c.length < 2 || tr.querySelector('th')) return;
      const qOf = () => { const nx = rows[ri + 1], qe = nx && (nx.querySelector('[id^="offer_count_"]') || (/\d/.test(nx.textContent) && !nx.querySelector('.icon, img') ? nx : null)); return qe ? numIn(qe.textContent) || 1 : 1; };
      const two = c.find(x => [...x.querySelectorAll('span, img')].filter(e => icoRes(e) >= 0).length >= 2);
      if (two) { const ic = [...two.querySelectorAll('span, img')].filter(e => icoRes(e) >= 0), from = icoRes(ic[0]), to = icoRes(ic[1]);
        const n = numIn((ic[0].closest('.nowrap') || ic[0].parentNode).textContent); if (from >= 0 && to >= 0 && from !== to && n > 0) list.push({ from, to, n, q: qOf() }); return; }
      if (c.length < 4) return; const ci = c.findIndex(x => resOf(x) >= 0); if (ci < 0 || !c[ci + 1]) return;
      const from = resOf(c[ci]), to = resOf(c[ci + 1]), n = numIn(c[ci].textContent), q = numIn(c[ci + 2] ? c[ci + 2].textContent : '1') || 1;
      if (from >= 0 && to >= 0 && n > 0) list.push({ from, to, n, q }); });
    return { t: Date.now(), list, m, tbl: 1 };
  }
  // Mercadores por nível do Mercado (tabela do jogo) e mercadores presos nas ofertas abertas (1 por cada 1000)
  const MERCH = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14, 19, 26, 35, 46, 59, 74, 91, 110, 131, 154, 179, 206, 235];
  // Oferta criada pelo botão do Atalaia: fica pendente até se confirmar que saiu do armazém. A confirmação vem dos recursos
  // que o próprio jogo mostra depois de criar (página nova ou resposta), sem pedir nada ao servidor: o recurso oferecido
  // desceu pelo menos o que se ofereceu. Sem essa descida em 1 minuto, a criação conta como falhada e a sugestão volta.
  function mkCheck() {
    const p = get('mk_pend', null); if (!isObj(p) || !isNum(p.t)) return;
    const cur = res()[p.from], age = Date.now() - p.t;
    if (isNum(cur) && cur <= p.r - p.n * 0.95 + 5) { const mine = (get('mk_mine', []) || []).filter(x => Date.now() - x.t < 7200000); mine.push({ from: p.from, to: p.to, n: p.n, t: p.t }); set('mk_mine', mine); set('mk_pend', null); }
    else if (age > 60000 || age < 0) set('mk_pend', null);
  }
  function marketAdvice() {
    if (!(+V.buildings.market > 0)) return null;
    try { mkCheck(); } catch (e) {}
    const nb = nextBuildCost(); if (!nb) return null;
    // ofertas tuas ainda abertas: o recurso pedido conta como se já tivesse chegado (não se sugere outra igual)
    // Ofertas abertas (lidas no separador Criar ofertas e pela sincronização): o pedido conta como já recebido, para não
    // sugerir outra igual. Os mercadores livres lidos só valem se a leitura for recente (menos de 1 h).
    const of = get('d_offers', null), age = of ? Date.now() - of.t : Infinity, fresh = age < 3600000, pend = [0, 0, 0];
    let open = 0, busy = 0;
    const ol = age < 6 * 3600000 ? of.list.slice() : [];
    // Ofertas criadas pelo botão do Atalaia: contam até a página do mercado as mostrar numa tabela lida (no máximo 2 h).
    // Se a tabela não se deixar ler, a sugestão não volta a pedir a mesma oferta.
    (get('mk_mine', []) || []).forEach(x => { if (Date.now() - x.t < 7200000 && !(of && of.tbl && of.t > x.t + 2000)) ol.push({ from: x.from, to: x.to, n: x.n, q: 1 }); });
    ol.forEach(x => { pend[x.to] += x.n * x.q; open += x.q; busy += Math.ceil(x.n / 1000) * x.q; });
    const r = res().map((x, k) => x + pend[k]), p = prod(), c = nb.c;
    // mercadores livres: lidos no mercado (já descontam as ofertas); senão, os do nível menos os presos nas ofertas
    const lvl = Math.min(+V.buildings.market, MERCH.length - 1), mfresh = of && (Date.now() - (of.mt || of.t)) < 3600000, merchants = mfresh && Array.isArray(of.m) && isNum(of.m[0]) ? of.m[0] : Math.max(0, MERCH[lvl] - busy);
    const eta = arr => Math.max(0, ...c.map((x, k) => (x - arr[k]) / (p[k] || 1e-9)));
    // Equilíbrio pela proporção do próximo passo do plano: o total de recursos (com as ofertas a caminho) reparte-se como o
    // custo da obra reparte (muralha puxa argila, ferreiro puxa ferro). O que passa dessa parte vai para o que fica abaixo,
    // uma oferta por par, a maior falta primeiro. Só se oferece o que está mesmo no armazém.
    const tot = r.reduce((a, x) => a + x, 0), cs = c.reduce((a, x) => a + x, 0) || 1, tgt = c.map(x => tot * x / cs), r0 = res();
    const d2 = tgt.map((x, k) => x - r[k]), s2 = tgt.map((x, k) => Math.min(r[k] - x, r0[k])), list = []; let left = merchants * 1000;
    for (let guard = 0; guard < 4 && left >= 300; guard++) {
      const to = d2.indexOf(Math.max(...d2)), from = s2.indexOf(Math.max(...s2));
      if (d2[to] < 300 || s2[from] < 300 || to === from) break;
      let n = Math.min(d2[to], s2[from], left); n = Math.min(Math.ceil(n / 100) * 100, Math.floor(left / 100) * 100, Math.floor(s2[from] / 100) * 100 || 0);
      if (n < 300) break;
      const same = list.find(o => o.from === from && o.to === to); if (same) same.n += n; else list.push({ from, to, n });
      d2[to] -= n; s2[from] -= n; left -= n;
    }
    if (!list.length) return null;
    const after = r.slice(); list.forEach(o => { after[o.to] += o.n; after[o.from] -= o.n; });
    if (eta(r) - eta(after) < 900) return null;
    return { from: list[0].from, to: list[0].to, n: list[0].n, list, nb, saves: eta(r) - eta(after), open, merchants };
  }

  // Criar oferta no mercado (separador "Criar ofertas"): oferece n de um recurso por n de outro, 1 oferta, e carrega em Criar.
  // Os campos procuram-se pelo texto da linha ("oferecer" / "Quero") e pela ordem madeira, argila, ferro dos botões de escolha.
  function marketOffer(o) {
    // Ordem dos campos no formulário (igual no PC e no telemóvel): quantidade + 3 botões (oferecer), quantidade + 3 botões (quero),
    // depois "Quantas ofertas" e "Tempo máximo de viagem". Primeiro pelos nomes conhecidos; se não existirem, pela ordem.
    const root = document.querySelector('#content_value') || document;
    const txt = i => i.tagName === 'INPUT' && /^(text|number|)$/i.test(i.getAttribute('type') || '');
    const groups = []; root.querySelectorAll('input[type="radio"]').forEach(r => { let g = groups.find(x => x.name === r.name); if (!g) groups.push(g = { name: r.name, rs: [] }); g.rs.push(r); });
    const res3 = groups.filter(g => g.rs.length === 3);
    const gS = res3.find(g => /sell/i.test(g.name)) || res3[0], gB = res3.find(g => /buy/i.test(g.name)) || res3.find(g => g !== gS);
    if (!gS || !gB) { toast(T('Não encontrei o formulário Criar ofertas. Abre esse separador do mercado.'), false); return false; }
    const all = [...root.querySelectorAll('input')], before = r => { const k = all.indexOf(r); for (let i = k - 1; i >= 0; i--) if (txt(all[i])) return all[i]; return null; };
    const a1 = root.querySelector('input[name="sell"]') || before(gS.rs[0]), a2 = root.querySelector('input[name="buy"]') || before(gB.rs[0]);
    if (!a1 || !a2 || a1 === a2) { toast(T('Não encontrei as quantidades da oferta.'), false); return false; }
    const fire = i => ['input', 'keyup', 'change'].forEach(ev => i.dispatchEvent(new Event(ev, { bubbles: true })));
    const pick = (g, k) => { const r = g.rs.find(x => x.value === RC[k]) || g.rs[k]; r.checked = true; r.click(); fire(r); };
    a1.value = String(o.n); fire(a1); a2.value = String(o.n); fire(a2); pick(gS, o.from); pick(gB, o.to);
    const after = all.slice(all.indexOf(gB.rs[gB.rs.length - 1]) + 1).filter(txt);
    const mul = root.querySelector('input[name="multi"]') || after.find(i => GT.howMany.test((i.closest('tr, div, label') || {}).textContent || '')) || after[0];
    if (mul) { mul.value = '1'; fire(mul); }
    const form = a1.form || gS.rs[0].form, sb = (form || root).querySelector('input[type="submit"], button[type="submit"]');
    if (!sb) { toast(T('Oferta preenchida. Carrega em Criar.')); return true; }
    return gameClick(sb);
  }

  // ================= Recrutamento recomendado =================
  const researched = u => { const sm = get('d_smith', null); if (!sm || !sm.lv || !Array.isArray(sm.lv[u])) return null; return sm.lv[u][0] >= 1; };
  function recommend() {
    let cfg = getG('tbp_rec', { spy: 15, light: 25, mix: '2:1' });
    const model = modelKey();
    const nb = nextBuildCost(), r = res(), reserve = nb ? nb.c : [0, 0, 0];
    let bud = r.map((x, k) => Math.max(0, x - reserve[k])), pop = +V.pop_max - +V.pop;
    const out = [];
    const take = (u, want) => {
      if (want <= 0) return;
      const c = U[u][1], n = Math.max(0, Math.min(want, ...c.map((x, k) => x ? Math.floor(bud[k] / x) : Infinity), Math.floor(pop / U[u][2])));
      if (!n) return;
      out.push([u, n]); bud = bud.map((x, k) => x - n * c[k]); pop -= n * U[u][2];
    };
    const tot = u => (unitTot(u) || 0) + unitQ(u);
    if (model !== 'meu') {
      // Todas as unidades do modelo sobem juntas até à mesma fração do alvo, a maior que os recursos e a população pagam
      const goals = modelGoals(model), can = goals.filter(g => !g.miss), sg = goals.find(g => g.u === 'spy');
      const at = t => can.map(g => [g.u, Math.max(0, Math.floor(g.goal * t) - g.have)]);
      const fits = l => [0, 1, 2].every(k => l.reduce((a, [u, n]) => a + n * U[u][1][k], 0) <= bud[k]) && l.reduce((a, [u, n]) => a + n * U[u][2], 0) <= pop;
      let lo = 0, hi = 1; if (fits(at(1))) lo = 1; else for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (fits(at(m))) lo = m; else hi = m; }
      cfg = Object.assign({}, cfg, { spy: Math.min(cfg.spy, sg ? sg.goal : cfg.spy) });
      return { out: at(lo).filter(x => x[1] > 0), cfg, nb, model, goals, full: !can.some(g => g.goal > g.have), popFree: +V.pop_max - +V.pop };
    }
    if (+V.buildings.stable > 0) take('spy', cfg.spy - tot('spy'));
    if (+V.buildings.stable >= 3 && researched('light') !== false) take('light', cfg.light - tot('light'));
    const [a, b] = cfg.mix.split(':').map(Number);
    const pack = [0, 1, 2].map(k => a * U.spear[1][k] + b * U.sword[1][k]);
    const n = Math.max(0, Math.min(...pack.map((x, k) => x ? Math.floor(bud[k] / x) : Infinity), Math.floor(pop / (a + b || 1))));
    if (n) { if (a) out.push(['spear', a * n]); if (b) out.push(['sword', b * n]); }
    return { out, cfg, nb, model, popFree: +V.pop_max - +V.pop };
  }
  // Recrutar: um toque = uma ordem no jogo. Limpa os outros campos, põe as quantidades e carrega no botão do próprio jogo.
  function fillTrain(map) {
    const form = document.querySelector('#train_form'); if (!form) { toast(T('Abre o ecrã Recrutar.'), false); return; }
    const fire = i => ['input', 'keyup', 'change'].forEach(ev => i.dispatchEvent(new Event(ev, { bubbles: true })));
    form.querySelectorAll('input[name]').forEach(i => { if (U[i.name] && !(i.name in map) && i.value) { i.value = ''; fire(i); } });
    let any = false;
    Object.entries(map).forEach(([u, n]) => { const i = form.querySelector('input[name="' + u + '"]'); if (i && n > 0) { i.value = String(n); any = true; fire(i); } });
    if (!any) { toast(T('Nada para recrutar aqui.'), false); return; }
    // PC: botão de submeter no formulário. Telemóvel: botão fixo no fundo do ecrã, que pode estar fora do formulário e não ser "submit".
    const isRec = e => !box.contains(e) && GT.recruit.test(e.tagName === 'INPUT' ? e.value : e.textContent);
    const sb = form.querySelector('input.btn-recruit, input[type="submit"], button[type="submit"]')
      || [...form.querySelectorAll('button, input[type="button"], a, .btn, [role="button"]')].find(isRec)
      || [...document.querySelectorAll('.btn-recruit, button, input[type="button"], input[type="submit"], a.btn, a[class*="btn"], [role="button"], .btn')].find(isRec);
    if (!sb) { toast(T('Campos preenchidos, mas não encontrei o botão Recrutar do jogo.'), false); return; }
    gameClick(sb);
  }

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
  const SCAV_CFG0 = () => ({ mode: 'max', h: 8, use: { spear: 1, sword: 1, axe: 1, archer: 1, light: 0, marcher: 0, heavy: 1 } });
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

  // ================= Perfis de aldeia =================
  Object.assign(EN, {
    'Bónus noturno escolhido por cada jogador (defesa x{0}): o Atalaia usa o teu horário das Opções, {1}h às {2}h. Os alvos podem ter escolhido outro.': 'Night bonus chosen by each player (defence x{0}): Atalaia uses your hours from Options, {1}:00 to {2}:00. Targets may have chosen other hours.',
    'Início até ao 1.º nobre': 'Start to the 1st nobleman',
    'Ofensiva (full)': 'Offensive (full)',
    'Defensiva': 'Defensive',
    'Apoio rápido (pesada)': 'Quick support (heavy)',
    'Batedores': 'Scouts',
    'Saque (farm)': 'Farming',
    'Moedas (cunhagem)': 'Coins (minting)',
    'Nobres (conquista)': 'Noblemen (conquest)',
    'Speed (farm e nobres)': 'Speed (farming and noblemen)',
    'Rondas speed: leves a farmar desde cedo e sem parar (rendem mais do que subir minas), minas só o essencial, Academia e nobres o mais depressa possível para conquistar as bárbaras próximas.': 'Speed rounds: light cavalry farming from early on and non-stop (they yield more than upgrading mines), mines only as needed, Academy and noblemen as fast as possible to conquer nearby barbarian villages.',
    'Ronda speed (velocidade {0}): usa o perfil Speed. Farma com leves sem parar desde o início; as minas sobem só o essencial e o resto vai para a Academia e os nobres.': 'Speed round (speed {0}): use the Speed profile. Farm with light cavalry non-stop from the start; mines only as needed and the rest goes to the Academy and noblemen.',
    'pesquisa no Ferreiro': 'research in the Smithy', 'total por ler': 'total not read yet',
    'com arqueiros a cavalo no lugar de parte das leves': 'with mounted archers replacing part of the light cavalry', 'sem arqueiros a cavalo': 'no mounted archers',
    'com arqueiros: mais espadas e arqueiros, menos lanças': 'with archers: more swordsmen and archers, fewer spear fighters', 'sem arqueiros: lanças e espadas quase a meias': 'no archers: spear fighters and swordsmen almost half and half',
    'saque limitado: menos leves': 'limited looting: less light cavalry', 'saque sem limite: mais leves': 'unlimited looting: more light cavalry',
    'busca ativa: lanças e espadas para a busca': 'scavenging active: spear fighters and swordsmen for scavenging', 'sem busca: quase só leves': 'no scavenging: almost only light cavalry',
    'ronda speed: quase só leves': 'speed round: almost only light cavalry', 'Neste mundo: {0}.': 'In this world: {0}.',
    'Primeira aldeia: minas, defesa que também faz busca, leves para farmar, Academia e o primeiro nobre.': 'First village: mines, defence that also scavenges, light cavalry for farming, Academy and the first nobleman.',
    'Machados, leves e aríetes a encher a fazenda: limpa aldeias e abre caminho aos nobres. Fica longe da fronteira.': 'Axemen, light cavalry and rams filling the farm: clears villages and opens the way for noblemen. Stays away from the border.',
    'Lanças e espadas (e arqueiros, se o mundo os tiver) com alguma pesada: aguenta e apoia a fronteira.': 'Spear fighters and swordsmen (and archers, if the world has them) with some heavy cavalry: holds and supports the border.',
    'Cavalaria pesada com lanças e espadas: defesa que chega depressa a quem é atacado.': 'Heavy cavalry with spear fighters and swordsmen: defence that reaches those under attack quickly.',
    'Muitos batedores: espia o inimigo, mata os batedores dele e vigia a fronteira. Leva defesa para se aguentar.': 'Many scouts: spies on the enemy, kills their scouts and watches the border. Carries defence to hold out.',
    'Leves para o Assistente de Saque e lanças e espadas para a busca: recursos para as outras aldeias.': 'Light cavalry for the Farm Assistant and spear fighters and swordsmen for scavenging: resources for the other villages.',
    'Minas e Armazém no máximo, Mercado alto para receber recursos e Academia para cunhar. Pouca tropa, só defesa.': 'Mines and Warehouse maxed, high Market to receive resources and Academy to mint. Few troops, defence only.',
    'Academia e um trem de 4 nobres com escolta de machados e leves. Os nobres saem daqui depois da limpeza.': 'Academy and a train of 4 noblemen escorted by axemen and light cavalry. The noblemen leave from here after the clearing.',
    'Academia: cunhar as moedas para ter {0} {1}': 'Academy: mint the coins to have {0} {1}',
    'Academia: juntar os pacotes para ter {0} {1}': 'Academy: collect the packages to have {0} {1}',
    'nobres': 'noblemen',
    'nobre': 'nobleman',
    'Velocidade {0}, unidades {1}{2}.': 'Speed {0}, units {1}{2}.',
    'Arqueiros ativos: entram na defesa (fortes contra infantaria) e os arqueiros a cavalo no ataque.': 'Archers active: they join the defence (strong against infantry) and the mounted archers join the attack.',
    'Sem arqueiros: a defesa é lanças, espadas e pesada.': 'No archers: defence is spear fighters, swordsmen and heavy cavalry.',
    'Paladino: um por conta. Estátua e paladino na aldeia inicial; as armas e as habilidades valem mais na defesa da aldeia principal.': 'Paladin: one per account. Statue and paladin in the starting village; weapons and skills are worth more defending the main village.',
    'Paladino: um por conta. Estátua e paladino na aldeia inicial.': 'Paladin: one per account. Statue and paladin in the starting village.',
    'Igreja ativa: fora do raio de uma igreja as tropas lutam a 50%. A primeira igreja só existe na aldeia inicial; cada nível de Igreja aumenta o raio e custa muita população (nível 1: 5000).': 'Church active: outside a church\'s radius troops fight at 50%. The first church only exists in the starting village; each Church level increases the radius and costs a lot of population (level 1: 5000).',
    'Sem igreja: nenhuma aldeia perde força pela fé.': 'No church: no village loses strength through faith.',
    'Torre de vigia ativa: nas aldeias de fronteira mostra o que vem a caminho antes de chegar. Custa 500 de população no nível 1; os perfis Defensiva e Batedores incluem-na.': 'Watchtower active: in border villages it shows what is coming before it arrives. It costs 500 population at level 1; the Defensive and Scouts profiles include it.',
    'Sem torre de vigia.': 'No watchtower.',
    'Nobres com moedas (cada moeda {0}); a Academia só tem nível {1}{2}. Cada nobre a mais pede mais moedas.': 'Noblemen with coins (each coin {0}); the Academy only has level {1}{2}. Each extra nobleman needs more coins.',
    ' e há cunhagem automática': ' and there is automatic minting',
    'Nobres com pacotes: a Academia sobe de nível e cada nobre pede pacotes.': 'Noblemen with packages: the Academy goes up in level and each nobleman needs packages.',
    'Cada nobre tira {0} a {1} de lealdade: conta com {2} nobres seguidos (até {3} no pior caso).': 'Each nobleman takes {0} to {1} loyalty: plan for {2} noblemen in a row (up to {3} in the worst case).',
    'Nobre só até {0} campos.': 'Nobleman only up to {0} fields.',
    'Busca ativa: lanças e espadas defendem e trazem recursos; tropas em busca não defendem.': 'Scavenging active: spear fighters and swordsmen defend and bring resources; troops out scavenging do not defend.',
    'Saque limitado por dia (base {0}): leves a mais ficam parados. A conta está no separador Tropas.': 'Looting limited per day (base {0}): extra light cavalry sit idle. The calculation is in the Troops tab.',
    'Bárbaras crescem até {0} pontos{1}.': 'Barbarian villages grow up to {0} points{1}.',
    ': são pequenas, rendem pouco por ataque e servem de primeiros alvos de nobre': ': they are small, yield little per attack and make good first nobleman targets',
    'Bónus noturno das {0}h às {1}h (defesa x{2}): não faças chegar ataques nessa janela.': 'Night bonus from {0}:00 to {1}:00 (defence x{2}): do not land attacks in that window.',
    'Moral ativa: atacar jogadores muito mais pequenos rende menos, e os grandes atacam-te com penalização.': 'Morale active: attacking much smaller players yields less, and bigger ones attack you with a penalty.',
    'Ferreiro simples: cada unidade pesquisa-se uma vez (os requisitos de Ferreiro continuam).': 'Simple Smithy: each unit is researched once (Smithy requirements still apply).',
    'Ferreiro com 3 níveis por unidade.': 'Smithy with 3 levels per unit.',
    'Ferreiro com 10 níveis por unidade: o Ferreiro 20 é obrigatório nas aldeias militares.': 'Smithy with 10 levels per unit: Smithy 20 is mandatory in military villages.',
    'Conclusão instantânea grátis nas obras curtas: usa sempre (não gasta pontos Premium).': 'Free instant completion on short constructions: always use it (it does not spend Premium points).',
    'Apoio limitado: só se apoia dentro da tribo (e aliados, conforme o mundo). Entra cedo numa tribo próxima.': 'Limited support: you can only support within the tribe (and allies, depending on the world). Join a nearby tribe early.',
    'Proteção de principiante: {0} dias. A muralha e os batedores têm de estar prontos antes do fim.': 'Beginner protection: {0} days. The wall and scouts must be ready before it ends.'
  });
  // Cada perfil é uma sequência de fases (edifícios-alvo e tropas). O plano gera-se para o mundo onde se está:
  // só entram edifícios e unidades que o mundo tem, os níveis param no máximo do mundo, os requisitos entram antes,
  // a Fazenda sobe quando a população não chega, o Armazém sobe quando uma obra ou o nobre não cabem, e nos perfis
  // militares as tropas finais enchem a fazenda máxima pela proporção do perfil.
  const BPOP = { main: [5, 1.17], barracks: [7, 1.17], stable: [8, 1.17], garage: [8, 1.17], watchtower: [500, 1.18], snob: [80, 1.17], smith: [20, 1.17], place: [0, 1], statue: [10, 1.17], market: [20, 1.17], wood: [5, 1.155], stone: [10, 1.14], iron: [10, 1.17], farm: [0, 1], storage: [0, 1], hide: [2, 1.17], wall: [5, 1.17], church: [5000, 1.55], church_f: [5, 1.55] };
  const BMAX = { main: 30, barracks: 25, stable: 20, garage: 15, watchtower: 20, snob: 1, smith: 20, place: 1, statue: 1, market: 25, wood: 30, stone: 30, iron: 30, farm: 30, storage: 30, hide: 10, wall: 20, church: 3, church_f: 1 };
  // Requisitos clássicos (iguais nos mundos portugueses conhecidos)
  const REQB = { barracks: { main: 3 }, stable: { main: 10, barracks: 5, smith: 5 }, garage: { main: 10, smith: 10 }, watchtower: { main: 5, farm: 5 }, snob: { main: 20, smith: 20, market: 10 }, smith: { main: 5, barracks: 1 }, market: { main: 3, storage: 2 }, church: { main: 5, farm: 5 }, wall: { barracks: 1 } };
  const REQU = { spear: { barracks: 1 }, sword: { barracks: 1, smith: 1 }, axe: { barracks: 2, smith: 2 }, archer: { barracks: 5, smith: 5 }, spy: { stable: 1 }, light: { stable: 3 }, marcher: { stable: 5 }, heavy: { stable: 10, smith: 15 }, ram: { garage: 1 }, catapult: { garage: 2, smith: 12 }, knight: { statue: 1 }, snob: { snob: 1 } };
  const bMax = b => B[b] ? (B[b][3] || BMAX[b] || 30) : 0;
  const bPopAt = (b, L) => { if (!(L > 0)) return 0; const p = B[b] && B[b][4] != null ? [B[b][4], B[b][5]] : BPOP[b] || [0, 1]; return Math.round(p[0] * p[1] ** (L - 1)); };
  const farmCap = L => Math.round(240 * 1.172103 ** ((L || 1) - 1));
  const storCap = L => Math.round(1000 * 1.2294934 ** ((L || 1) - 1));
  const bOk = b => !!B[b] && (/^church/.test(b) ? !!WORLD.church && (!WORLD.builds || WORLD.builds.includes(b)) : HASB(b)) && (b !== 'watchtower' || !!WORLD.watchtower) && (b !== 'statue' || HAS('knight'));
  const R3 = L => [['wood', L], ['stone', L], ['iron', L]];
  // As proporções vêm de composições publicadas por jogadores (ofensiva: cerca de 6000 machados, 3000 leves, 220 a 300
  // aríetes, com 750 arqueiros a cavalo no lugar de leves onde existem; defesa com arqueiros: 1 lança, 2 espadas, 2 arqueiros).
  // Sem arqueiros, lanças e espadas defendem o mesmo por população contra essa ofensiva e as lanças custam menos.
  // m, fm: proporção e fixas do modelo de tropas do Recrutar nos perfis sem w (os outros usam w e fx).
  // w: proporção da população das tropas finais (só as unidades que o mundo tem, normalizadas), conforme o mundo; s: parte das tropas
  // finais a ter no fim de cada fase; u: quantidades fixas; fx: fixas, pedidas na 2.ª fase; tw: torre de vigia por omissão
  const PROF = {
    inicio: { n: 'Início até ao 1.º nobre', d: 'Primeira aldeia: minas, defesa que também faz busca, leves para farmar, Academia e o primeiro nobre.', m: () => ({ spear: 0.5, sword: 0.3, archer: 0.15, light: WORLD.hauls ? 0.12 : 0.25 }), fm: { spy: 100 }, ph: [
      { b: [...R3(10), ['farm', 8], ['storage', 10], ['main', 10], ['barracks', 5], ['wall', 10], ['smith', 5], ['market', 3], ['stable', 3]], u: { spear: 100, sword: 50, spy: 10, light: 25 } },
      { b: [...R3(16), ['farm', 15], ['storage', 15], ['main', 15], ['barracks', 10], ['wall', 15], ['stable', 5]], u: { spear: 250, sword: 150, spy: 20, light: 50 } },
      { b: [...R3(20), ['main', 20], ['smith', 20], ['market', 10], ['farm', 20], ['storage', 20], ['wall', 20]], u: { spear: 400, sword: 250, archer: 200 } },
      { b: [['snob', 1]], u: { snob: 1 } }] },
    off: { n: 'Ofensiva (full)', d: 'Machados, leves e aríetes a encher a fazenda: limpa aldeias e abre caminho aos nobres. Fica longe da fronteira.', w: () => HAS('marcher') ? { axe: 0.31, light: 0.45, marcher: 0.18, ram: 0.055 } : { axe: 0.31, light: 0.63, ram: 0.055 }, fx: { spy: 100, catapult: 50 }, ph: [
      { b: [...R3(15), ['farm', 10], ['storage', 15], ['main', 10], ['barracks', 10], ['smith', 10], ['wall', 10], ['market', 5], ['stable', 5]], s: 0.1 },
      { b: [...R3(22), ['farm', 20], ['storage', 22], ['main', 20], ['barracks', 20], ['stable', 15], ['smith', 20], ['garage', 5], ['wall', 15], ['market', 10]], s: 0.4 },
      { b: [...R3(26), ['farm', 30], ['storage', 25], ['barracks', 25], ['stable', 20], ['garage', 10], ['wall', 20]], s: 1 }] },
    def: { n: 'Defensiva', d: 'Lanças e espadas (e arqueiros, se o mundo os tiver) com alguma pesada: aguenta e apoia a fronteira.', w: () => HAS('archer') ? { spear: 0.2, sword: 0.35, archer: 0.35, heavy: 0.1 } : { spear: 0.48, sword: 0.4, heavy: 0.12 }, fx: { spy: 200 }, tw: 5, ph: [
      { b: [...R3(15), ['farm', 10], ['storage', 15], ['main', 10], ['barracks', 10], ['smith', 5], ['wall', 15], ['market', 5]], s: 0.15 },
      { b: [...R3(22), ['farm', 20], ['storage', 22], ['main', 20], ['barracks', 20], ['smith', 15], ['stable', 10], ['wall', 20], ['market', 10], ['watchtower', 'T']], s: 0.5 },
      { b: [...R3(26), ['farm', 30], ['storage', 25], ['barracks', 25], ['stable', 15]], s: 1 }] },
    apoio: { n: 'Apoio rápido (pesada)', d: 'Cavalaria pesada com lanças e espadas: defesa que chega depressa a quem é atacado.', w: () => ({ heavy: 0.6, spear: 0.2, sword: 0.2, archer: 0.1 }), fx: { spy: 100 }, ph: [
      { b: [...R3(15), ['farm', 10], ['storage', 15], ['main', 10], ['barracks', 5], ['smith', 10], ['wall', 15], ['market', 5], ['stable', 5]], s: 0.1 },
      { b: [...R3(22), ['farm', 20], ['storage', 22], ['main', 20], ['stable', 15], ['smith', 20], ['barracks', 15], ['wall', 20], ['market', 10]], s: 0.45 },
      { b: [...R3(26), ['farm', 30], ['storage', 25], ['stable', 20]], s: 1 }] },
    spy: { n: 'Batedores', d: 'Muitos batedores: espia o inimigo, mata os batedores dele e vigia a fronteira. Leva defesa para se aguentar.', w: () => ({ spy: 0.55, spear: 0.25, sword: 0.2, archer: 0.1 }), tw: 10, ph: [
      { b: [...R3(15), ['farm', 10], ['storage', 15], ['main', 10], ['barracks', 5], ['smith', 5], ['wall', 15], ['market', 5], ['stable', 5]], s: 0.15 },
      { b: [...R3(22), ['farm', 20], ['storage', 22], ['main', 20], ['stable', 15], ['wall', 20], ['market', 10], ['watchtower', 'T']], s: 0.5 },
      { b: [...R3(26), ['farm', 30], ['storage', 25], ['stable', 20], ['barracks', 15]], s: 1 }] },
    farm: { n: 'Saque (farm)', d: 'Leves para o Assistente de Saque e lanças e espadas para a busca: recursos para as outras aldeias.', w: () => !WORLD.scav ? { light: 0.8, spear: 0.1, sword: 0.1 } : WORLD.hauls ? { light: 0.3, spear: 0.4, sword: 0.3 } : { light: 0.6, spear: 0.22, sword: 0.18 }, fx: { spy: 50 }, ph: [
      { b: [...R3(12), ['farm', 8], ['storage', 12], ['main', 10], ['barracks', 5], ['smith', 5], ['stable', 5], ['wall', 10], ['market', 3]], s: 0.15 },
      { b: [...R3(20), ['farm', 20], ['storage', 20], ['main', 15], ['stable', 15], ['barracks', 15], ['wall', 20], ['market', 10]], s: 0.5 },
      { b: [...R3(25), ['farm', 30], ['storage', 25], ['stable', 20], ['main', 20]], s: 1 }] },
    coin: { n: 'Moedas (cunhagem)', d: 'Minas e Armazém no máximo, Mercado alto para receber recursos e Academia para cunhar. Pouca tropa, só defesa.', m: () => HAS('archer') ? { spear: 0.25, sword: 0.35, archer: 0.4 } : { spear: 0.55, sword: 0.45 }, fm: { spy: 100 }, ph: [
      { b: [...R3(15), ['farm', 10], ['storage', 15], ['main', 10], ['barracks', 5], ['smith', 5], ['wall', 15], ['market', 5]], u: { spear: 200, sword: 200, spy: 20 } },
      { b: [...R3(22), ['main', 20], ['smith', 20], ['market', 10], ['storage', 25], ['farm', 20], ['wall', 20], ['snob', 99]], u: { spear: 600, sword: 600, archer: 300 } },
      { b: [...R3(30), ['storage', 30], ['market', 25], ['farm', 25]], u: { spear: 1000, sword: 1000, archer: 500, spy: 50 } }] },
    nobre: { n: 'Nobres (conquista)', d: 'Academia e um trem de 4 nobres com escolta de machados e leves. Os nobres saem daqui depois da limpeza.', w: () => HAS('marcher') ? { axe: 0.35, light: 0.5, marcher: 0.15 } : { axe: 0.35, light: 0.65 }, fx: { spy: 50 }, ph: [
      { b: [...R3(15), ['farm', 10], ['storage', 15], ['main', 10], ['barracks', 10], ['smith', 10], ['wall', 10], ['market', 5], ['stable', 5]], s: 0.1 },
      { b: [...R3(22), ['farm', 20], ['storage', 22], ['main', 20], ['smith', 20], ['market', 10], ['snob', 99], ['barracks', 15], ['stable', 15], ['wall', 15]], s: 0.4, u: { snob: 1 } },
      { b: [...R3(26), ['farm', 30], ['storage', 25], ['barracks', 20], ['stable', 20], ['wall', 20]], s: 1, u: { snob: 4 } }] },
    // Rondas speed: o tempo de jogo é curto e as obras acabam depressa. O recurso vem do farm com leves (sem parar), não das
    // minas; as minas sobem pouco e cedo, o resto vai para a Academia e para nobres que conquistam as bárbaras próximas.
    speed: { n: 'Speed (farm e nobres)', d: 'Rondas speed: leves a farmar desde cedo e sem parar (rendem mais do que subir minas), minas só o essencial, Academia e nobres o mais depressa possível para conquistar as bárbaras próximas.', m: () => ({ light: 0.8, axe: 0.12, spear: 0.08 }), fm: { spy: 50 }, ph: [
      { b: [...R3(5), ['farm', 6], ['storage', 8], ['main', 10], ['barracks', 3], ['smith', 5], ['stable', 3], ['market', 2], ['wall', 3]], u: { spear: 20, spy: 5, light: 40 } },
      { b: [['farm', 12], ['storage', 15], ['stable', 10]], u: { light: 150, spy: 15 } },
      { b: [['main', 20], ['smith', 20], ['market', 10], ...R3(10), ['farm', 18], ['storage', 20], ['wall', 10]], u: { light: 250 } },
      { b: [['snob', 1]], u: { snob: 1, axe: 200 } },
      { b: [['farm', 22], ['storage', 22]], u: { light: 400, snob: 3 } }] }
  };
  const towerDef = k => PROF[k] && PROF[k].tw && bOk('watchtower') ? Math.min(PROF[k].tw, bMax('watchtower')) : 0;
  // o: { from: níveis atuais, units: tropas atuais, tower, church, first (aldeia inicial: Estátua, paladino, primeira igreja) }
  function genPlan(key, o) {
    const P = PROF[key]; if (!P) return null; o = o || {};
    const TW = Math.max(0, Math.min(o.tower == null ? towerDef(key) : +o.tower || 0, bMax('watchtower')));
    const C = WORLD.church ? Math.max(0, Math.min(+o.church || 0, bMax('church'))) : 0;
    const first = o.first == null ? key === 'inicio' || key === 'speed' : !!o.first;
    const targets = i => { const t = P.ph[i].b.map(([b, L]) => [b, L === 'T' ? TW : L]);
      if (i === 0 && first) { t.push(['statue', 1]); t.push(['church_f', 1]); }
      if (i === Math.min(1, P.ph.length - 1) && C) t.push(['church', C]);
      return t.filter(([b, L]) => L > 0 && bOk(b)).map(([b, L]) => [b, Math.min(L, bMax(b))]); };
    const CH = { wood: 3, stone: 3, iron: 3, farm: 3, storage: 3, main: 3, wall: 3, barracks: 5, stable: 5, smith: 5, market: 5 };
    const run = fin => {
      const lv = {}, army = {}, steps = []; let guard = 0;
      Object.entries(o.from || {}).forEach(([b, L]) => { if (B[b] && +L > 0) lv[b] = +L; });
      ['main', 'farm', 'storage'].forEach(b => { if (!lv[b]) lv[b] = 1; });
      Object.entries(o.units || {}).forEach(([u, n]) => { if (U[u] && +n > 0) army[u] = +n; });
      const popNow = () => Object.entries(lv).reduce((a, [b, L]) => a + bPopAt(b, L), 0) + Object.entries(army).reduce((a, [u, n]) => a + n * U[u][2], 0);
      const room = () => farmCap(lv.farm) * 0.95 - popNow();
      const push = st => { const l = steps[steps.length - 1];
        if (l && st.t === 'build' && l.t === 'build' && l.b === st.b) l.lvl = st.lvl; else if (l && st.t === 'unit' && l.t === 'unit' && l.u === st.u) l.n = st.n; else steps.push(st); };
      const farmFor = add => { while (add > room() && lv.farm < bMax('farm') && guard++ < 5000) up('farm', lv.farm + 1); };
      const storeFor = c => { const m = Math.max(...c); while (storCap(lv.storage) < m && lv.storage < bMax('storage') && guard++ < 5000) up('storage', lv.storage + 1); };
      function up(b, L) {
        if (!bOk(b)) return; L = Math.min(L, bMax(b));
        while ((lv[b] || 0) < L && guard++ < 5000) {
          const k = (lv[b] || 0) + 1;
          Object.entries(REQB[b] || {}).forEach(([r, n]) => up(r, n));
          storeFor(cost(b, k)); if (b !== 'farm') farmFor(bPopAt(b, k) - bPopAt(b, k - 1));
          lv[b] = k; push({ t: 'build', b, lvl: k });
        }
      }
      function unit(u, n) {
        n = Math.round(n); if (!U[u] || !HAS(u) || !(n > 0) || (army[u] || 0) >= n) return;
        const need = REQU[u] || {}; if (!Object.keys(need).every(bOk)) return;
        Object.entries(need).forEach(([r, L]) => up(r, L));
        if (u === 'snob') { storeFor(U.snob[1]); if (WORLD.gold) storeFor(WORLD.coin); }
        farmFor((n - (army[u] || 0)) * U[u][2]);
        const n2 = Math.min(n, (army[u] || 0) + Math.max(0, Math.floor(room() / U[u][2])));
        if (n2 <= (army[u] || 0)) return;
        if (u === 'snob') push({ t: 'note', txt: WORLD.gold ? T('Academia: cunhar as moedas para ter {0} {1}', n2, n2 > 1 ? T('nobres') : T('nobre')) : T('Academia: juntar os pacotes para ter {0} {1}', n2, n2 > 1 ? T('nobres') : T('nobre')) });
        army[u] = n2; push({ t: 'unit', u, n: n2 });
      }
      P.ph.forEach((ph, i) => {
        const tg = targets(i);
        for (let more = true; more && guard < 5000;) { more = false; tg.forEach(([b, L]) => { const c = lv[b] || 0; if (c < L) { up(b, Math.min(L, c + (CH[b] || L))); if ((lv[b] || 0) < L) more = true; } }); }
        if (i === 0 && first && HAS('knight')) unit('knight', 1);
        if (fin) Object.entries(fin).forEach(([u, n]) => unit(u, n * ph.s));
        if (P.fx && i === Math.min(1, P.ph.length - 1)) Object.entries(P.fx).forEach(([u, n]) => unit(u, n));
        Object.entries(ph.u || {}).forEach(([u, n]) => unit(u, n));
      });
      return { lv, army, steps, pop: popNow(), cap: farmCap(lv.farm) };
    };
    let fin = null;
    if (P.w) { // tropas finais: a população livre da fazenda máxima, repartida pela proporção do perfil
      const r0 = run(null), ws = Object.entries(P.w()).filter(([u]) => U[u] && HAS(u) && Object.keys(REQU[u] || {}).every(bOk)), tw = ws.reduce((a, [, x]) => a + x, 0);
      const free = farmCap(bMax('farm')) * 0.95 - r0.pop + ws.reduce((a, [u]) => a + (r0.army[u] || 0) * U[u][2], 0);
      fin = {}; ws.forEach(([u, x]) => { const n = Math.floor(free * x / tw / U[u][2] / 10) * 10; if (n > 0) fin[u] = n; });
    }
    const r = run(fin);
    return { profile: key, steps: r.steps, sum: { lv: r.lv, army: r.army, pop: r.pop, cap: r.cap, tower: TW, church: C, first } };
  }
  // ================= Modelos de tropas (Recrutar) =================
  // Um modelo por perfil: a parte de cada unidade na população livre para tropas. O alvo acompanha a Fazenda atual, por isso
  // as proporções estão certas em qualquer fase. Escolha por aldeia; 'meu' = as quantidades escritas pelo jogador.
  const modelBase = () => PROF[plan.profile] ? plan.profile : WORLD.speed >= 50 ? 'speed' : 'inicio';
  const modelKey = () => { const k = get('rec_model', null); return k === 'meu' || PROF[k] ? k : getG('tbp_rec', null) ? 'meu' : modelBase(); };
  const modelList = () => Object.keys(PROF).filter(k => k !== 'speed' || WORLD.speed >= 50 || modelKey() === 'speed' || modelBase() === 'speed');
  const modelW = k => { const P = PROF[k], w = Object.entries((P.w || P.m)()).filter(([u, x]) => x > 0 && U[u] && HAS(u)), t = w.reduce((a, [, x]) => a + x, 0); return w.map(([u, x]) => [u, x / t]); };
  // O que falta para recrutar uma unidade: edifícios, pesquisa ou a leitura do total. '' = já se pode
  function unitMiss(u) {
    const nd = Object.entries(REQU[u] || {}).filter(([b, L]) => (+V.buildings[b] || 0) < L); if (nd.length) return nd.map(([b, L]) => bName(b) + ' ' + L).join(', ');
    const d = get('d_' + U[u][4], null);
    if (researched(u) === false || (d && (U[u][4] === 'garage' || Object.keys(d.tot).length) && !isNum(d.tot[u]))) return T('pesquisa no Ferreiro');
    return !d && U[u][4] === 'garage' ? T('total por ler') : '';
  }
  const modelMax = {};
  function modelGoals(k) {
    const P = PROF[k], W0 = modelW(k), F = Object.entries((P.w ? P.fx : P.fm) || {}).filter(([u]) => U[u] && HAS(u) && !W0.some(x => x[0] === u));
    const have = u => (unitTot(u) || 0) + unitQ(u), us = [...W0.map(x => x[0]), ...F.map(x => x[0])], fc = farmCap(bMax('farm'));
    const split = (free, cap) => { const o = {}; F.forEach(([u, n]) => { o[u] = Math.max(u === 'spy' ? 15 : 0, Math.round(n * Math.min(1, cap / fc))); free -= o[u] * U[u][2]; }); W0.forEach(([u, x]) => { o[u] = Math.max(0, Math.floor(free * x / U[u][2])); }); return o; };
    // população livre para tropas: a da Fazenda menos 5% de folga e tudo o que não é tropa do modelo (edifícios, outras unidades)
    const cap = +V.pop_max, now = split(Math.max(0, cap * 0.95 - +V.pop + us.reduce((a, u) => a + have(u) * U[u][2], 0)), cap);
    if (!modelMax[k]) { const lv = genPlan(k, {}).sum.lv; modelMax[k] = split(fc * 0.95 - Object.entries(lv).reduce((a, [b, L]) => a + bPopAt(b, L), 0), fc); }
    return us.map(u => ({ u, have: have(u), goal: now[u], max: modelMax[k][u], miss: unitMiss(u) }));
  }
  // O que este mundo muda no modelo
  function modelNote(k) {
    const o = [];
    if (/^(off|nobre)$/.test(k)) o.push(HAS('marcher') ? T('com arqueiros a cavalo no lugar de parte das leves') : T('sem arqueiros a cavalo'));
    if (/^(def|coin)$/.test(k)) o.push(HAS('archer') ? T('com arqueiros: mais espadas e arqueiros, menos lanças') : T('sem arqueiros: lanças e espadas quase a meias'));
    if (/^(farm|inicio)$/.test(k)) o.push(WORLD.hauls ? T('saque limitado: menos leves') : T('saque sem limite: mais leves'));
    if (k === 'farm') o.push(WORLD.scav ? T('busca ativa: lanças e espadas para a busca') : T('sem busca: quase só leves'));
    if (k === 'speed') o.push(T('ronda speed: quase só leves'));
    return o.length ? T('Neste mundo: {0}.', o.join('; ')) : '';
  }
  // O que o mundo tem e o que isso muda no jogo. Só frases com efeito prático.
  function worldNotes() {
    const W = WORLD, out = [], yes = (k, d) => W[k] == null ? d : !!W[k];
    out.push(T('Velocidade {0}, unidades {1}{2}.', W.speed, W.unitSpeed, W.src ? ' · ' + esc(W.src) : ''));
    if (W.speed >= 50) out.push(T('Ronda speed (velocidade {0}): usa o perfil Speed. Farma com leves sem parar desde o início; as minas sobem só o essencial e o resto vai para a Academia e os nobres.', W.speed));
    out.push(HAS('archer') ? T('Arqueiros ativos: entram na defesa (fortes contra infantaria) e os arqueiros a cavalo no ataque.') : T('Sem arqueiros: a defesa é lanças, espadas e pesada.'));
    if (HAS('knight')) out.push(W.knight >= 2 ? T('Paladino: um por conta. Estátua e paladino na aldeia inicial; as armas e as habilidades valem mais na defesa da aldeia principal.') : T('Paladino: um por conta. Estátua e paladino na aldeia inicial.'));
    out.push(W.church ? T('Igreja ativa: fora do raio de uma igreja as tropas lutam a 50%. A primeira igreja só existe na aldeia inicial; cada nível de Igreja aumenta o raio e custa muita população (nível 1: 5000).') : T('Sem igreja: nenhuma aldeia perde força pela fé.'));
    out.push(W.watchtower ? T('Torre de vigia ativa: nas aldeias de fronteira mostra o que vem a caminho antes de chegar. Custa 500 de população no nível 1; os perfis Defensiva e Batedores incluem-na.') : T('Sem torre de vigia.'));
    out.push(W.gold ? T('Nobres com moedas (cada moeda {0}); a Academia só tem nível {1}{2}. Cada nobre a mais pede mais moedas.', W.coin.map(fmt).join(' / '), bMax('snob'), W.autoMint ? T(' e há cunhagem automática') : '') : T('Nobres com pacotes: a Academia sobe de nível e cada nobre pede pacotes.'));
    if (W.moodMin && W.moodMax) out.push(T('Cada nobre tira {0} a {1} de lealdade: conta com {2} nobres seguidos (até {3} no pior caso).', W.moodMin, W.moodMax, Math.ceil(100 / ((W.moodMin + W.moodMax) / 2)), Math.ceil(100 / W.moodMin)));
    out.push(T('Nobre só até {0} campos.', W.snobDist));
    if (yes('scav', true)) out.push(T('Busca ativa: lanças e espadas defendem e trazem recursos; tropas em busca não defendem.'));
    if (yes('hauls', false)) out.push(T('Saque limitado por dia (base {0}): leves a mais ficam parados. A conta está no separador Tropas.', fmt(W.haulsBase)));
    if (W.barbMax) out.push(T('Bárbaras crescem até {0} pontos{1}.', fmt(W.barbMax), W.barbMax <= 2000 ? T(': são pequenas, rendem pouco por ataque e servem de primeiros alvos de nobre') : ''));
    if (W.nightOn && nightPick()) out.push(T('Bónus noturno escolhido por cada jogador (defesa x{0}): o Atalaia usa o teu horário das Opções, {1}h às {2}h. Os alvos podem ter escolhido outro.', W.nightDef || 2, sleepWin()[0], sleepWin()[1]));
    else if (W.nightOn) out.push(T('Bónus noturno das {0}h às {1}h (defesa x{2}): não faças chegar ataques nessa janela.', W.nightStart, W.nightEnd, W.nightDef || 2));
    if (W.moral) out.push(T('Moral ativa: atacar jogadores muito mais pequenos rende menos, e os grandes atacam-te com penalização.'));
    if (W.tech != null) out.push(W.tech === 2 ? T('Ferreiro simples: cada unidade pesquisa-se uma vez (os requisitos de Ferreiro continuam).') : W.tech === 1 ? T('Ferreiro com 3 níveis por unidade.') : T('Ferreiro com 10 níveis por unidade: o Ferreiro 20 é obrigatório nas aldeias militares.'));
    if (W.freeInstant) out.push(T('Conclusão instantânea grátis nas obras curtas: usa sempre (não gasta pontos Premium).'));
    if (W.noOtherSupport) out.push(T('Apoio limitado: só se apoia dentro da tribo (e aliados, conforme o mundo). Entra cedo numa tribo próxima.'));
    if (W.newbieDays) out.push(T('Proteção de principiante: {0} dias. A muralha e os batedores têm de estar prontos antes do fim.', W.newbieDays));
    return out;
  }
  // ================= Eficiência dos saques =================
  // Relatório aberto pelo jogador: lê-se a própria página. "Ler todos os relatórios": um toque lê a lista e cada relatório de
  // saque ainda não lido, um pedido por segundo, cada relatório uma só vez. Nunca corre sozinho.
  Object.assign(EN, {
    'Eficiência dos saques': 'Loot efficiency', 'Este saque': 'This attack', 'Eficiência': 'Efficiency', 'Por leve e hora': 'Per light cavalry and hour', 'Voltaram cheios': 'Came back full',
    'Custo das baixas': 'Cost of losses', 'Saldo': 'Balance', '{0} de {1} ({2}%)': '{0} of {1} ({2}%)',
    'O jogo só guarda o último relatório de cada aldeia: faltam os saques anteriores, por isso não dá para calcular o total por dia. Lê os novos depois de cada ronda para juntar histórico.': 'The game keeps only the latest report of each village: earlier hauls are missing, so the daily total cannot be worked out. Read the new ones after each round to build up history.',
    'Ainda sem dados neste período.': 'No data for this period yet.', 'Saques lidos': 'Reports read', 'Período': 'Period', 'tudo': 'all', '24 horas': '24 hours', '{0} dias': '{0} days',
    'Ler todos os relatórios': 'Read all reports', 'Ler os relatórios novos': 'Read the new reports', 'Parar': 'Stop',
    'Um pedido por segundo; cada relatório só se lê uma vez e fica marcado como lido no jogo.': 'One request per second; each report is read only once and is marked as read in the game.',
    'A procurar relatórios: página {0}, {1} por ler': 'Looking for reports: page {0}, {1} to read', 'A ler {0} de {1}, faltam {2}': 'Reading {0} of {1}, {2} left',
    'Já está a ler noutro separador.': 'Already reading in another tab.', 'O jogo pediu uma verificação. Parei: resolve-a no jogo e volta a tentar.': 'The game asked for a verification. Stopped: solve it in the game and try again.',
    'Não encontrei a lista de relatórios. Copia essa página para diagnóstico.': 'Could not find the report list. Copy that page for diagnostics.', 'A sessão do jogo terminou: volta a entrar e toca outra vez.': 'Your game session has ended: log in again and tap once more.', 'O servidor respondeu com o erro {0}.': 'The server answered with error {0}.', 'Sem resposta do servidor.': 'No answer from the server.', 'Erro do Atalaia: {0}.': 'Atalaia error: {0}.',
    'Faltam {0}: toca outra vez para continuar.': '{0} left: tap again to continue.', 'Páginas que não abriram: {0}. Toca outra vez para as ler.': 'Pages that did not open: {0}. Tap again to read them.', 'O servidor não respondeu bem: espero um pouco e tento outra vez.': 'The server did not answer properly: waiting a little before trying again.',
    'Parado. O que já foi lido fica guardado.': 'Stopped. What was already read is saved.', 'Não há relatórios de saque novos.': 'No new loot reports.', '{0} saques lidos.': '{0} loot reports read.',
    'Total saqueado': 'Total looted', 'Por dia': 'Per day', '{0} ({1}% das minas)': '{0} ({1}% of the mines)', 'Leves em viagem': 'Light cavalry travelling', '{0}% do tempo': '{0}% of the time',
    'Onde melhorar': 'Where to improve', 'Campos': 'Fields', 'Leves': 'LC', 'Cheios': 'Full', 'mais de {0}': 'over {0}',
    'Poucos relatórios para tirar conclusões: lê todos.': 'Too few reports to draw conclusions: read them all.',
    '{0} aldeias dão prejuízo (baixas de {1}): tira-as da lista ou limpa-as primeiro.': '{0} villages lose resources (losses of {1}): take them off the list or clear them first.', '1 aldeia dá prejuízo (baixas de {0}): tira-a da lista ou limpa-a primeiro.': '1 village loses resources (losses of {0}): take it off the list or clear it first.',
    '{0}% voltaram cheios: as bárbaras têm mais do que levas. Manda mais 1 leve por ataque.': '{0}% came back full: the villages have more than you carry. Send 1 more light cavalry per attack.',
    'Só {0}% voltaram cheios: manda menos leves por ataque ou ataca mais aldeias.': 'Only {0}% came back full: send fewer light cavalry per attack or attack more villages.',
    'A mais de {0} campos cada leve rende {1} por hora, contra {2} até {0}: ataca primeiro as próximas.': 'Beyond {0} fields each light cavalry yields {1} per hour, against {2} up to {0}: attack the nearby ones first.',
    'As leves só andam em viagem {0}% do tempo: envia mais vezes por dia.': 'Your light cavalry only travel {0}% of the time: send more often per day.', 'Nada de grave: o farm está equilibrado.': 'Nothing serious: your farming is balanced.',
    'No assistente, {0}% das últimas {1} cargas voltaram cheias.': 'In the assistant, {0}% of the last {1} hauls came back full.',
    'perde mais do que traz: para de atacar ou limpa-a primeiro': 'loses more than it brings: stop attacking or clear it first', 'perde tropas: explora antes de atacar': 'losing troops: scout before attacking',
    'sempre cheia: manda mais leves': 'always full: send more light cavalry', 'quase vazia: ataca menos vezes': 'nearly empty: attack less often',
    'Aldeia': 'Village', 'Saques': 'Attacks', 'Leve/h': 'LC/h', 'Mais {0} aldeias': '{0} more villages'
  });
  const LOOT_MAX = 4000, lootMon = s => ['jan', 'f', 'mar', 'a[bp]r', 'ma[iy]', 'jun', 'jul', 'a[gu][og]?', 's', 'o', 'n', 'd'].findIndex(m => new RegExp('^' + m, 'i').test(s));
  const isMine = c => !!c && ((c[0] === own[0] && c[1] === own[1]) || Object.values(myVillages()).some(v => v.x === c[0] && v.y === c[1]));
  // "27/dez./2026 (19:15:24)" ou "Dec 27, 2026 19:15:24"
  function lootWhen(t) {
    const h = t.match(/(\d{1,2}):(\d{2}):(\d{2})/), a = t.match(/(\d{1,2})[\/. ]+([a-zç]{3,})[\/., ]+(\d{4})/i), b = t.match(/([a-z]{3,})\.? (\d{1,2}), ?(\d{4})/i);
    const d = a ? [+a[3], lootMon(a[2]), +a[1]] : b ? [+b[3], lootMon(b[1]), +b[2]] : null;
    return h && d && d[1] >= 0 ? new Date(d[0], d[1], d[2], +h[1], +h[2], +h[3]).getTime() : null;
  }
  // Relatório de um ataque meu a uma bárbara. Lê-se pelos rótulos das linhas (Origem, Quantidade, Baixas, Destino, Saque)
  function parseReport(doc, view) {
    const R = GT.report, o = { u: {}, l: {} }, us = allU(), dg = s => +String(s).replace(/\D/g, '') || 0;
    let side = '', barb = false, sent = false, haul = null;
    [...doc.querySelectorAll('tr')].filter(r => !r.querySelector('tr') && r.cells.length > 1).forEach(r => {
      const lb = r.cells[0].textContent.trim(), rest = [...r.cells].slice(1), txt = rest.map(c => c.textContent).join(' ').replace(/\s+/g, ' ').trim();
      if (R.time.test(lb)) o.t = lootWhen(txt);
      else if (R.from.test(lb)) { side = 'a'; o.o = coordsIn(txt)[0]; }
      else if (R.def.test(lb)) barb = /^-+$/.test(txt);
      else if (R.to.test(lb)) { side = 'd'; o.x = coordsIn(txt)[0]; const a = r.querySelector('a[href*="info_village"]'); o.v = a ? +((a.getAttribute('href').match(/[?&]id=(\d+)/) || [])[1] || 0) : 0; }
      else if (side === 'a' && (R.qty.test(lb) || R.loss.test(lb))) {
        const to = R.qty.test(lb) ? o.u : o.l, byC = c => (c.className.match(/unit-item-(\w+)/) || [])[1];
        if (rest.length !== us.length && !rest.some(byC)) return;
        if (to === o.u) sent = true;
        rest.forEach((c, i) => { const u = byC(c) || us[i], n = dg(c.textContent); if (U[u] && n) to[u] = n; });
      } else if (R.haul.test(lb)) { const m = txt.match(/(\d[\d.]*)\s*\/\s*(\d[\d.]*)\s*$/); if (m) haul = [dg(m[1]), dg(m[2])];
        const c = r.cells[1].cloneNode(true); c.querySelectorAll('span, img').forEach(e => { const k = RC.findIndex(x => new RegExp('\\b' + x + '\\b').test((e.className || '') + ' ' + (e.getAttribute('src') || ''))); if (k >= 0) e.replaceWith('#' + k + ':'); });
        o.r = [0, 0, 0]; [...c.textContent.replace(/\s+/g, '').matchAll(/#(\d):([\d.]+)/g)].forEach(x => { o.r[+x[1]] += dg(x[2]); }); }
    });
    if (!o.o || !o.x || !barb || !isMine(o.o) || (!sent && !haul)) return null;
    const cap = q => Object.entries(q).reduce((a, [u, n]) => a + n * U[u][3], 0), left = {}; Object.entries(o.u).forEach(([u, n]) => { left[u] = n - (o.l[u] || 0); });
    o.n = haul ? haul[0] : 0; o.c = haul ? haul[1] : Math.max(0, cap(left)); o.s = Math.max(o.c, cap(o.u));
    if (!o.s) return null; // só batedores: não é um saque
    o.t = o.t || Date.now(); o.i = view || o.t + ':' + o.x.join('|');
    return o;
  }
  const loots = () => getG('tbp_loots', []);
  function lootAdd(list) { const l = new Map(loots().map(x => [x.i, x])); list.filter(Boolean).forEach(o => l.set(o.i, o)); setG('tbp_loots', [...l.values()].sort((a, b) => a.t - b.t).slice(-LOOT_MAX)); }
  // Minutos por campo da unidade mais lenta enviada
  const lootSpd = u => (SPD[u] || SPD[{ spear: 'axe', archer: 'axe', marcher: 'light', knight: 'light', catapult: 'ram' }[u]] || SPD.light)[1];
  // Soma de vários saques. h: horas de viagem (ida e volta) de cada 80 de carga enviada, ou seja, de cada leve
  function lootSum(list) {
    const s = { k: list.length, n: 0, s: 0, full: 0, h: 0, lh: 0, cost: 0, r: [0, 0, 0] };
    list.forEach(x => { const us = Object.keys(x.u), sp = us.length ? Math.max(...us.map(lootSpd)) : lootSpd('light');
      s.n += x.n; s.s += x.s; if (x.c > 0 && x.n >= x.c) s.full++; const hh = 2 * dist(x.o, x.x) * sp / 60; s.h += x.s / (U.light[3] || 80) * hh; s.lh += (x.u.light || 0) * hh; if (x.r) x.r.forEach((v, k) => { s.r[k] += v; });
      Object.entries(x.l).forEach(([u, n]) => { s.cost += n * U[u][1].reduce((a, b) => a + b, 0); }); });
    s.eff = s.s ? Math.round(s.n / s.s * 100) : 0; s.rate = s.h ? s.n / s.h : 0; s.net = s.n - s.cost;
    s.tip = s.cost && s.net < 0 ? ['r', T('perde mais do que traz: para de atacar ou limpa-a primeiro')] : s.cost ? ['y', T('perde tropas: explora antes de atacar')] : s.k >= 2 && s.full === s.k ? ['g', T('sempre cheia: manda mais leves')] : s.k >= 2 && s.eff < 50 ? ['y', T('quase vazia: ataca menos vezes')] : null;
    return s;
  }
  function lootVillages(list) {
    const g = {}; (list || loots()).forEach(x => { const k = x.x.join('|'); (g[k] = g[k] || []).push(x); });
    // o conselho vem dos últimos 10 saques a cada aldeia; as contas, do período todo
    return Object.entries(g).map(([k, l]) => Object.assign(lootSum(l), { at: k, v: (l.find(x => x.v) || {}).v || 0, tip: lootSum(l.slice(-10)).tip })).sort((a, b) => (b.net < 0) - (a.net < 0) || b.rate - a.rate);
  }

  // ---------- Ler todos os relatórios ----------
  const lootRun = { on: false, stop: false, msg: '', wait: 1000 };
  // Lista de relatórios: os meus ataques a bárbaras (pelo título) e as outras páginas e pastas. Os endereços fazem-se só com
  // pasta e página, nunca com a ligação do jogo (podia ser a de apagar)
  function lootFind(doc, group) {
    const ids = new Map(), at = new Map(), odd = new Set(), pages = new Set(), barbs = new Set((get('barbs', null) || { list: [] }).list.map(b => b.x + '|' + b.y));
    doc.querySelectorAll('a[href*="view="]').forEach(a => { const h = a.getAttribute('href'), m = h.match(/[?&]view=(\d+)/); if (!m || !/[?&]screen=report\b/.test(h)) return;
      const t = a.textContent.replace(/\s+/g, ' '), c = coordsIn(t), 
        // título mudado ou cortado: não dá para saber pelo nome, lê-se uma vez e o próprio relatório decide
        ok = c.length >= 2 ? isMine(c[0]) && (GT.barb.test(t) || barbs.has(c[1].join('|'))) : false;
      if (c.length < 2 && t.trim() && a.closest('#report_list')) odd.add(m[1]); if (ok) at.set(m[1], c[1].join('|')); ids.set(m[1], ids.get(m[1]) || ok); });
    [...[...doc.querySelectorAll('a[href*="screen=report"]')].map(a => a.getAttribute('href')), ...[...doc.querySelectorAll('option')].map(o => o.value)].forEach(h => {
      if (/[?&](view|action)=/.test(h) || !/screen=report\b/.test(h)) return; const f = h.match(/[?&]from=(\d+)/), g = h.match(/[?&]group_id=(-?\d+)/); if (f || g) pages.add((g ? g[1] : group) + ':' + (f ? f[1] : 0)); });
    // numa pasta há relatórios de tudo: os de título desconhecido só contam se a pasta for mesmo a dos saques
    const hits = [...ids.values()].filter(Boolean).length, farm = hits > 0 && hits * 2 >= ids.size; if (!+group || farm) odd.forEach(i => ids.set(i, true));
    return { ids, at, pages: [...pages], farm };
  }
  // O jogo pode guardar só o último relatório de cada aldeia: muitas aldeias e nenhuma repetida. Nesse caso faltam saques e as
  // contas por dia dariam muito abaixo do real. Vale o que se viu na lista do jogo; sem isso, os relatórios guardados
  const lootOnce = a => a.length >= 30 && new Set(a).size === a.length;
  const lootLast = () => { const f = getG('tbp_lootlast', null); if (f !== null) return f; if (!lootOnce(loots().map(x => x.x.join('|')))) return false; setG('tbp_lootlast', true); return true; };
  const lootHost = () => box.querySelectorAll('.tbp-loot').forEach(e => { e.outerHTML = renderLoot(); restoreDet(); });
  const lootMsg = m => { lootRun.msg = m; box.querySelectorAll('.tbp-lootp').forEach(e => { e.textContent = m; }); };
  async function lootReadAll() {
    if (lootRun.on) { lootRun.stop = true; return; }
    if (Date.now() - (getG('tbp_lootlock', 0) || 0) < 15000) { toast(T('Já está a ler noutro separador.'), false); return; }
    Object.assign(lootRun, { on: true, stop: false, msg: '' }); lootHost();
    lootLast(); const seenAt = new Map(), skip = getG('tbp_lootskip', []), done = new Set([...loots().filter(x => x.r || !x.n).map(x => x.i), ...skip]), all = !!getG('tbp_lootall', false); let buf = [], end = '', good = false, n = 0, first = true;
    const flush = () => { if (buf.length) lootAdd(buf); buf = []; setG('tbp_lootskip', skip.slice(-LOOT_MAX)); };
    // um pedido de cada vez; para se o jogo pedir uma verificação
    const ask = async (q, wait) => { if (!first) await new Promise(r => setTimeout(r, wait)); first = false; if (lootRun.stop) throw 'stop'; setG('tbp_lootlock', Date.now());
      let r, html; try { r = await pfetch(link('report') + q); html = await r.text(); } catch (e) { throw T('Sem resposta do servidor.'); }
      if (r.ok === false) throw T('O servidor respondeu com o erro {0}.', r.status); const doc = new DOMParser().parseFromString(html, 'text/html');
      if (doc.querySelector('#botprotection_quest, #bot_check, .bot-protection-row, .h-captcha, .g-recaptcha, iframe[src*="captcha"]')) throw 'bot';
      if (!doc.querySelector('#content_value, #report_list, #attack_info_att')) throw T('A sessão do jogo terminou: volta a entrar e toca outra vez.'); return doc; };
    // uma falha isolada não para a leitura: espera 5 e depois 10 vezes mais e tenta outra vez; só duas páginas seguidas a falhar param
    let down = 0, lost = 0, why = '', left = 0;
    const page = async q => { for (const w of [1, 5, 10]) { try { const d = await ask(q, lootRun.wait * w); down = 0; return d; } catch (e) { if (e === 'stop' || e === 'bot') throw e; why = e; if (w < 10) lootMsg(T('O servidor não respondeu bem: espero um pouco e tento outra vez.')); } }
      lost++; if (++down >= 2) throw why; return null; };
    window.addEventListener('pagehide', flush);
    try {
      const g0 = (location.search.match(/[?&]group_id=(-?\d+)/) || [])[1], q = [...new Set([getG('tbp_lootgroup', 0), screen === 'report' && g0].filter(g => +g).map(g => g + ':0')), ':0'], seen = new Set(q), todo = new Set(), old = new Set(); let k = 0, any = false, farm = false;
      while (q.length && k < 400) {
        const [g, f] = q.shift().split(':'); if (old.has(g) && f !== '0') continue;
        const doc = await page((+g ? '&mode=all' : '&mode=attack') + (g ? '&group_id=' + g : '') + (+f ? '&from=' + f : '')); k++; if (!doc) continue;
        const L = lootFind(doc, g); if (L.farm && +g) farm = true; L.at.forEach((v, i) => seenAt.set(i, v));
        if (L.ids.size) any = true;
        const fresh = [...L.ids].filter(([i]) => !done.has(i)); fresh.forEach(([i, ok]) => { if (ok) todo.add(i); });
        // já se leu tudo uma vez: quando uma página não traz saques novos, as seguintes dessa pasta são mais antigas
        if (all && L.ids.size && !fresh.some(x => x[1])) old.add(g);
        // com a pasta dos saques encontrada, chegam ela e a lista de ataques: as outras pastas não se abrem
        L.pages.forEach(p => { if (!seen.has(p) && (!farm || !/:0$/.test(p))) { seen.add(p); q.push(p); } });
        lootMsg(T('A procurar relatórios: página {0}, {1} por ler', k, todo.size));
      }
      { const a = [...seenAt.values()]; if (lootOnce(a)) setG('tbp_lootlast', true); else if (a.length - new Set(a).size >= 3) setG('tbp_lootlast', false); }
      if (!any) end = why || T('Não encontrei a lista de relatórios. Copia essa página para diagnóstico.');
      else {
        const ids = [...todo].sort((a, b) => b - a); const t0 = Date.now(); // os mais recentes primeiro
        for (let i = 0; i < ids.length; i++) {
          left = ids.length - i; const secs = left * (i > 2 ? (Date.now() - t0) / i : lootRun.wait + 400); lootMsg(T('A ler {0} de {1}, faltam {2}', i + 1, ids.length, hm(secs / 1000)));
          const doc = await page('&mode=all&view=' + ids[i]), o = doc && parseReport(doc, ids[i]);
          if (o) { buf.push(o); n++; } else if (doc) skip.push(ids[i]); // página do jogo que não é um saque meu: não volta a pedi-la
          if (i % 10 === 9) { flush(); lootHost(); }
        }
        left = 0; if (!lost) { good = true; setG('tbp_lootall', true); }
        end = ids.length ? T('{0} saques lidos.', n) : T('Não há relatórios de saque novos.'); if (lost) end += ' ' + T('Páginas que não abriram: {0}. Toca outra vez para as ler.', lost);
      }
    } catch (e) { end = e === 'stop' ? T('Parado. O que já foi lido fica guardado.') : e === 'bot' ? T('O jogo pediu uma verificação. Parei: resolve-a no jogo e volta a tentar.') : typeof e === 'string' ? e : T('Erro do Atalaia: {0}.', String(e && e.message || e).slice(0, 80));
      if (left && e !== 'bot') end += ' ' + T('Faltam {0}: toca outra vez para continuar.', left); if (typeof e !== 'string') console.error('[Atalaia]', e); }
    window.removeEventListener('pagehide', flush); flush(); setG('tbp_lootlock', 0);
    Object.assign(lootRun, { on: false, stop: false, msg: end }); toast(end, good); lootHost();
  }

  // ---------- Análise geral ----------
  const lootUI = { per: 0 }; // período em dias; 0 = tudo
  const lootBands = [[0, 5], [5, 10], [10, 15], [15, Infinity]];
  // Médias por dia e uso das leves: só com os saques desta aldeia, do primeiro lido no período até agora
  function lootDaily(l) {
    const m = l.filter(x => x.o[0] === own[0] && x.o[1] === own[1]); if (!m.length || !getG('tbp_lootall', false) || lootLast()) return null;
    const span = (Date.now() - Math.min(...m.map(x => x.t))) / 3600000; if (span < 6) return null;
    const s = lootSum(m), mines = prod().reduce((a, b) => a + b, 0) * 86400, day = s.n / span * 24, lc = unitTot('light');
    return { day, pct: mines > 0 ? Math.round(day / mines * 100) : null, use: lc > 0 && s.lh ? Math.min(100, Math.round(s.lh / (lc * span) * 100)) : null };
  }
  function lootTips(l) {
    const S = lootSum(l), out = [], D = lootDaily(l); if (S.k < 10) return [['b', T('Poucos relatórios para tirar conclusões: lê todos.')]];
    const bad = lootVillages(l).filter(v => v.net < 0), full = Math.round(S.full / S.k * 100);
    if (bad.length) { const c = fmt(bad.reduce((a, v) => a + v.cost, 0)); out.push(['r', bad.length > 1 ? T('{0} aldeias dão prejuízo (baixas de {1}): tira-as da lista ou limpa-as primeiro.', bad.length, c) : T('1 aldeia dá prejuízo (baixas de {0}): tira-a da lista ou limpa-a primeiro.', c)]); }
    if (full >= 80) out.push(['y', T('{0}% voltaram cheios: as bárbaras têm mais do que levas. Manda mais 1 leve por ataque.', full)]); else if (full < 40) out.push(['y', T('Só {0}% voltaram cheios: manda menos leves por ataque ou ataca mais aldeias.', full)]);
    const cut = [5, 10, 15].map(c => [c, lootSum(l.filter(x => dist(x.o, x.x) <= c)), lootSum(l.filter(x => dist(x.o, x.x) > c))]).find(([, a, b]) => a.k >= 5 && b.k >= 5 && b.rate < a.rate / 2);
    if (cut) out.push(['y', T('A mais de {0} campos cada leve rende {1} por hora, contra {2} até {0}: ataca primeiro as próximas.', cut[0], fmt(cut[2].rate), fmt(cut[1].rate))]);
    if (D && D.use != null && D.use < 50) out.push(['y', T('As leves só andam em viagem {0}% do tempo: envia mais vezes por dia.', D.use)]);
    return out.length ? out : [['g', T('Nada de grave: o farm está equilibrado.')]];
  }
  const lootOpen = () => screen === 'report' ? loots().find(x => x.i === (location.search.match(/[?&]view=(\d+)/) || [])[1]) : null;
  function renderLoot() {
    const l0 = loots(), l = lootUI.per ? l0.filter(x => Date.now() - x.t < lootUI.per * 86400000) : l0, cur = lootOpen(), S = lootSum(l), tr = (a, b) => `<tr><td>${a}</td><td style="text-align:right"><b>${b}</b></td></tr>`, money = s => tr(T('Custo das baixas'), `<span class="warn">${fmt(s.cost)}</span>`) + tr(T('Saldo'), `<span class="${s.net < 0 ? 'warn' : 'ok'}">${fmt(s.net)}</span>`);
    let h = '<div class="tbp-loot">';
    if (cur) { const c = lootSum([cur]); h += `<table class="vis"><tr><th colspan="2">${T('Este saque')}</th></tr>${tr(T('Eficiência'), T('{0} de {1} ({2}%)', fmt(c.n), fmt(c.s), c.eff))}${tr(T('Por leve e hora'), fmt(c.rate))}${c.cost ? money(c) : ''}</table>`; }
    h += `<table class="vis"><tr><th colspan="2">${T('Eficiência dos saques')}</th></tr><tr><td colspan="2"><button class="btn${lootRun.on ? '' : ' btn-confirm-yes'} tbp-lootall" type="button">${lootRun.on ? T('Parar') : getG('tbp_lootall', false) ? T('Ler os relatórios novos') : T('Ler todos os relatórios')}</button> <b class="tbp-lootp">${esc(lootRun.msg)}</b><div class="mut">${T('Um pedido por segundo; cada relatório só se lê uma vez e fica marcado como lido no jogo.')}</div></td></tr>`;
    h += `<tr><td>${T('Período')}</td><td style="text-align:right"><select class="tbp-lootper">${[[0, T('tudo')], [1, T('24 horas')], [3, T('{0} dias', 3)], [7, T('{0} dias', 7)]].map(([v, n]) => `<option value="${v}"${v === lootUI.per ? ' selected' : ''}>${n}</option>`).join('')}</select></td></tr>`;
    const bits = Object.values(get('fa_hist', {})).map(x => String(x.b || '')).join(''), as = bits.length >= 5 ? `<div class="mut">${T('No assistente, {0}% das últimas {1} cargas voltaram cheias.', Math.round((bits.split('1').length - 1) / bits.length * 100), bits.length)}</div>` : '';
    if (!l.length) return h + `<tr><td colspan="2" class="mut">${T('Ainda sem dados neste período.')}${as}</td></tr></table></div>`;
    const D = lootDaily(l), pc = s => Math.round(s.full / s.k * 100) + '%';
    h += tr(T('Saques lidos'), fmt(S.k)) + tr(T('Total saqueado'), fmt(S.n) + (S.r.some(Boolean) ? `<div style="font-weight:normal">${S.r.map((x, k) => rIco(k) + fmt(x)).join(' ')}</div>` : ''));
    if (D) h += tr(T('Por dia'), D.pct == null ? fmt(D.day) : T('{0} ({1}% das minas)', fmt(D.day), D.pct));
    h += tr(T('Eficiência'), T('{0} de {1} ({2}%)', fmt(S.n), fmt(S.s), S.eff)) + tr(T('Voltaram cheios'), T('{0} de {1} ({2}%)', fmt(S.full), fmt(S.k), Math.round(S.full / S.k * 100))) + tr(T('Por leve e hora'), fmt(S.rate));
    if (D && D.use != null) h += tr(T('Leves em viagem'), T('{0}% do tempo', D.use));
    if (S.cost) h += money(S);
    if (lootLast()) h += `<tr><td colspan="2" class="mut">${T('O jogo só guarda o último relatório de cada aldeia: faltam os saques anteriores, por isso não dá para calcular o total por dia. Lê os novos depois de cada ronda para juntar histórico.')}</td></tr>`;
    h += `</table><table class="vis"><tr><th>${T('Onde melhorar')}</th></tr>${lootTips(l).map(([c, t]) => `<tr><td>${dot(c)}${t}</td></tr>`).join('')}${as ? `<tr><td>${as}</td></tr>` : ''}</table>`;
    const tab4 = (title, rows) => rows.length ? `<table class="vis"><tr><th>${title}</th><th>${T('Saques')}</th><th>${T('Cheios')}</th><th>${T('Leve/h')}</th></tr>${rows.map(([n, s]) => `<tr><td>${n}</td><td>${fmt(s.k)}</td><td>${pc(s)}</td><td>${fmt(s.rate)}</td></tr>`).join('')}</table>` : '';
    const grp = (defs, f) => defs.map(([n, t]) => [n, lootSum(l.filter(x => t(f(x))))]).filter(x => x[1].k);
    h += tab4(T('Campos'), grp(lootBands.map(([a, b]) => [b === Infinity ? T('mais de {0}', a) : a + ' - ' + b, d => d > a && d <= b]), x => dist(x.o, x.x)));
    h += tab4(T('Leves'), grp([[1, 1], [2, 2], [3, 3], [4, 5], [6, 10], [11, Infinity]].map(([a, b]) => [b === Infinity ? T('mais de {0}', a - 1) : a === b ? a : a + ' - ' + b, n => n >= a && n <= b]), x => x.u.light || 0));
    const vs = lootVillages(l), top = Math.max(10, vs.filter(v => v.net < 0).length), row = v => `<tr><td>${v.tip ? dot(v.tip[0]) : ''}${v.v ? `<a href="${link('info_village')}&id=${v.v}">${v.at}</a>` : v.at}${v.tip ? `<div class="mut">${v.tip[1]}</div>` : ''}</td><td>${v.k}</td><td>${v.eff}%</td><td>${fmt(v.rate)}</td></tr>`;
    const hd = `<tr><th>${T('Aldeia')}</th><th>${T('Saques')}</th><th>${T('Eficiência')}</th><th>${T('Leve/h')}</th></tr>`;
    h += `<table class="vis">${hd}${vs.slice(0, top).map(row).join('')}</table>`;
    if (vs.length > top) h += `<details><summary class="mut">${T('Mais {0} aldeias', vs.length - top)}</summary><table class="vis">${hd}${vs.slice(top).map(row).join('')}</table></details>`;
    return h + '</div>';
  }
  if (screen === 'report') { try { const m = location.search.match(/[?&]view=(\d+)/); const o = m && parseReport(document, m[1]); if (o) lootAdd([o]);
    // a pasta onde o jogador guarda os saques: fica só no browser dele e é a primeira a ler
    const g = +(location.search.match(/[?&]group_id=(-?\d+)/) || [])[1]; if (g && (m ? o : lootFind(document, g).farm)) setG('tbp_lootgroup', g); } catch (e) { console.error('[Atalaia]', e); } }
  Object.assign(EN, {
    "Arrasta para mover. Duplo clique repõe a posição.": "Drag to move. Double-click resets the position.",
    "Minimizar (Esc)": "Minimise (Esc)",
    "Minimizar ou abrir": "Minimise or open",
    "Resumo": "Home",
    "Tropas": "Troops",
    "Vizinhos": "Map",
    "Evolução": "Progress",
    "Plano": "Plan",
    "Envio": "Send",
    "O jogo pediu pontos Premium: cancelei. O Atalaia nunca os usa.": "The game asked for Premium points: I cancelled it. Atalaia never uses them.",
    "Bloqueado: esta ação usaria pontos Premium.": "Blocked: this action would use Premium points.",
    "Confirmar?": "Confirm?",
    "Aldeia": "Village",
    "Edifício principal": "Headquarters",
    "Recrutar": "Recruit",
    "Assistente de Saque": "Farm Assistant",
    "Busca": "Scavenge",
    "Praça de reuniões": "Rally point",
    "Mercado": "Market",
    "Ferreiro": "Smithy",
    "Ataques a chegar": "Incoming attacks",
    "Mapa": "Map",
    "Relatórios": "Reports",
    "Com ferramentas do Atalaia": "Has Atalaia tools",
    "Saque": "Farming",
    "Quartel": "Barracks",
    "Estábulo": "Stable",
    "Principal": "HQ",
    "Praça": "Rally point",
    "Este ecrã": "This screen"
  });
  // ================= Interface =================
  const css = `
#tbp{position:fixed;right:8px;bottom:8px;z-index:12000;width:min(440px,calc(100vw - 16px));height:min(560px,calc(100vh - 16px));min-width:280px;min-height:140px;max-width:calc(100vw - 8px);max-height:calc(100vh - 8px);display:flex;flex-direction:column;margin:0;background:#f4e4bc;border:1px solid #7d510f;box-shadow:0 6px 22px rgba(0,0,0,.45);font:12px Verdana,Arial,sans-serif;resize:both;overflow:hidden}
#tbp.min{height:auto!important;min-height:0;width:auto!important;min-width:0;resize:none}
#tbp.min>h4.head .sp{flex:none;margin-right:4px}
#tbp.drag{opacity:.85;box-shadow:0 10px 30px rgba(0,0,0,.55)}
#tbp>h4.head{display:flex;align-items:center;gap:6px;cursor:move;margin:0;user-select:none;touch-action:none;flex:none}
#tbp .tbp-btn{cursor:pointer;display:inline-flex;align-items:center;justify-content:center;width:22px;height:20px;border-radius:3px}
#tbp .tbp-btn:hover{background:rgba(255,255,255,.35)}
#tbp .tbp-grip{opacity:.55;display:inline-flex}
#tbp .tbp-taps{display:inline-flex;gap:4px;flex-wrap:wrap}#tbp .tbp-taps .btn{margin:0;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}#tbp .tbp-taps .btn.holding{outline:2px solid #c0392b;outline-offset:1px}
#tbp .tbp-key{width:22px;text-align:center}
#tbp .tbp-cnt{display:inline-block;min-width:16px;padding:0 4px;margin-left:4px;border-radius:8px;background:#c0392b;color:#fff;font-size:10px;font-weight:bold;text-align:center;line-height:15px}
#tbp>h4.head .sp{flex:1}
#tbp>h4.head svg{width:14px;height:14px;flex:none}
#tbp .widget_content{overflow:auto;padding:0 4px 4px;display:block;flex:1;min-height:0;margin:0}
#tbp #tbp-ctx:empty{display:none}
#tbp tr.tbp-cur>td{font-weight:bold;background:rgba(255,255,255,.35)}#tbp .tbp-next{font-weight:normal;margin:4px 0 2px 16px;color:#2b1d0e}
#tbp table.vis th{background:#dec393!important;color:#3b2a14!important;text-shadow:none!important;font-weight:bold}
#tbp table.vis th a,#tbp table.vis th a:visited{color:#603000!important;text-decoration:none}
#tbp a,#tbp a:visited{color:#603000}#tbp a.btn,#tbp a.btn:visited,#tbp a.btn:hover{color:#fff!important;display:inline-block;width:auto;text-decoration:none;min-height:0;padding:3px 10px;font-size:12px;line-height:16px;vertical-align:middle;margin:0 0 0 6px}#tbp td,#tbp p,#tbp label,#tbp summary{color:#2b1d0e}#tbp .mut{color:#6b5a3e}#tbp .warn{color:#b3261e}#tbp .ok{color:#2c6e1c}
#tbp .tbp-nav{display:flex;flex-wrap:nowrap;gap:2px;padding:3px 4px;background:#e8d5a8;border-bottom:1px solid #c1a264;flex:none}
#tbp .tbp-nb{position:relative;display:inline-flex;flex-direction:column;align-items:center;gap:1px;flex:1 1 0;min-width:0;justify-content:center;padding:3px 0;border:0;border-radius:3px;background:none;color:#603000;font:bold 10px Verdana,Arial,sans-serif;cursor:pointer}
#tbp .tbp-nb span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#tbp .tbp-nb svg{width:16px;height:16px;flex:none}
#tbp .tbp-nb .tbp-cnt{position:absolute;top:0;left:calc(50% + 4px);margin:0}
#tbp .tbp-nb:hover{background:rgba(255,255,255,.45)}
#tbp .tbp-nb.selected{background:#f4e4bc;color:#000;box-shadow:inset 0 -2px 0 #9a3a12}
#tbp .tbp-caret{width:10px!important;height:10px!important;vertical-align:-1px;margin-left:1px}
#tbp-go{box-sizing:border-box;position:fixed;z-index:2147483000;font:bold 12px Verdana,Arial,sans-serif;min-width:190px;max-height:60vh;overflow:auto;background:#f4e4bc;border:1px solid #7d510f;border-radius:4px;box-shadow:0 4px 14px rgba(0,0,0,.3);padding:3px 0}
#tbp-go[hidden]{display:none}
.tbp-buildhl{outline:3px solid #2e7d32!important;outline-offset:-3px}.tbp-buildhl>td,.tbp-buildhl>div{background:#d4ecc4!important}
.tbp-buildhl .tbp-rec{display:inline-block;margin-left:4px;padding:1px 6px;border-radius:8px;background:#2e7d32;color:#fff;font:bold 11px Verdana,Arial,sans-serif;white-space:nowrap}
a.tbp-buildbtn{box-shadow:0 0 0 2px #fff,0 0 0 4px #2e7d32,0 0 10px 3px rgba(46,125,50,.6)!important;animation:tbp-pulse 1.6s ease-in-out infinite}
@keyframes tbp-pulse{50%{box-shadow:0 0 0 2px #fff,0 0 0 4px #2e7d32,0 0 2px 0 rgba(46,125,50,.2)}}
@media (prefers-reduced-motion:reduce){a.tbp-buildbtn{animation:none}}
#tbp-go a{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 12px;color:#603000;font-weight:bold;text-decoration:none;white-space:nowrap}
#tbp-go a:hover,#tbp-go a:focus{background:#e3c98e;outline:none}
#tbp-go a.cur{color:#000;background:#ecd7a5}
#tbp-go .tbp-dotm{width:6px;height:6px;border-radius:50%;background:#9a3a12;flex:none}
#tbp .tbp-nb .tbp-cnt{font-style:normal;margin-left:2px}
#tbp.min .tbp-nav{display:none}
#tbp .tbp-state{display:flex;align-items:center;gap:6px;margin:4px 0 6px;padding:6px 8px;border-radius:4px;font-size:12px;line-height:1.3}
#tbp .tbp-state svg{width:18px;height:18px;flex:none}
#tbp .tbp-state span{color:inherit;opacity:.9}
#tbp .tbp-state.s0{background:#dfe9cf;color:#2c5a14}
#tbp .tbp-state.s1{background:#f6e1a6;color:#6b4a00}
#tbp .tbp-state.s2{background:#f3c7c0;color:#8a1c12}
#tbp .tbp-inc{text-align:right;white-space:nowrap}
#tbp .tbp-lv{display:inline-block;padding:1px 6px;border-radius:9px;font-size:10px;font-weight:bold;color:#fff;background:#6b5a3e}
#tbp .tbp-lv.l0{background:#2f6b8a}#tbp .tbp-lv.l1{background:#8a7a5c}#tbp .tbp-lv.l2{background:#d35400}#tbp .tbp-lv.l3{background:#c0392b}
#tbp button.tbp-lv{border:0;cursor:pointer;font-family:inherit;padding:3px 9px}#tbp .tbp-lv.on{outline:2px solid #3b2a14;outline-offset:1px}
#tbp:not(.min) #tbp-badge{display:none}
#tbp summary::-webkit-details-marker{display:none}
#tbp summary:before{content:'+ ';font-weight:bold}
#tbp details[open]>summary:before{content:'- '}
#tbp.min .widget_content{display:none}
#tbp table.vis{width:100%;margin:0 0 6px}
#tbp table.vis td,#tbp table.vis th{padding:3px 4px;vertical-align:middle}
#tbp .modemenu{width:100%;margin:0 0 6px;position:sticky;top:0;z-index:2}
#tbp .tbp-grp th{font-size:11px}
#tbp .tbp-grp td{line-height:1.5}
#tbp .modemenu td{text-align:center;cursor:pointer;white-space:nowrap}
#tbp .modemenu,#tbp .modemenu tbody{display:block}#tbp .modemenu tr{display:flex;flex-wrap:wrap}#tbp .modemenu td{flex:1 0 auto;padding:3px 6px}
#tbp .modemenu td.tbp-here a{font-weight:bold}
#tbp .tbp-dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px;vertical-align:middle;border:1px solid rgba(0,0,0,.35)}
#tbp .r{background:#c0392b}#tbp .y{background:#e0a800}#tbp .g{background:#3a7d22}#tbp .b{background:#2f6b8a}
#tbp .mut{color:#6b5a3e;font-size:11px}
#tbp .warn{color:#b3261e;font-weight:bold}
#tbp .ok{color:#2c6e1c;font-weight:bold}
#tbp .big{font-size:15px;font-weight:bold}
#tbp input[type=number],#tbp input[type=text],#tbp input[type=date],#tbp input[type=time],#tbp select{font:12px Verdana,Arial;padding:2px;max-width:100%}
#tbp details>summary{padding:2px 0}
#tbp textarea{width:100%;min-height:120px;font:11px monospace;box-sizing:border-box}
#tbp .btn{margin:2px 2px 2px 0;padding:2px 8px;font-size:11px;line-height:16px}
:where(#tbp .btn){background:#6c4824 linear-gradient(#947a62,#7b5c3d 22%,#6c4824 30%,#6c4824);color:#fff;border:1px solid #000;border-radius:5px;cursor:pointer}
#tbp .bar{height:6px;background:#d6c39a;margin-top:2px}#tbp .bar i{display:block;height:100%;background:#7d510f}
#tbp .icon.header{vertical-align:middle}
#tbp a{cursor:pointer}
#tbp :focus-visible{outline:2px solid #c0392b;outline-offset:1px}
#tbp .tbp-fab{white-space:nowrap;text-align:right}
#tbp .tbp-fab .btn{min-width:26px;padding:1px 6px;margin:0 4px 0 0}
#tbp .tbp-fab a{margin-left:2px}
#tbp .tbp-onway{color:#b3261e;font-size:11px;font-weight:bold}
#tbp .tbp-att{width:14px;height:14px;vertical-align:-2px}
#tbp .tbp-thchk{float:right;font-weight:normal;font-size:11px;cursor:pointer}#tbp .tbp-thchk input{vertical-align:middle;margin:0 2px 0 0}
#tbp summary{list-style:none}#tbp summary::marker{content:''}
#tbp .tbp-ev td:first-child{width:auto}#tbp .tbp-ev td:last-child{white-space:nowrap;padding-left:8px}
@media (max-width:700px){
#tbp{box-sizing:border-box;left:0!important;right:0!important;top:auto!important;bottom:0!important;width:100%!important;max-width:100%;min-width:0;height:70vh!important;max-height:70vh!important;resize:none;border-radius:12px 12px 0 0;font-size:13px;box-shadow:0 -6px 24px rgba(0,0,0,.45)}
#tbp.min{left:12px!important;right:auto!important;bottom:12px!important;width:auto!important;background:transparent;border:0;box-shadow:none;border-radius:22px}
#tbp.min>h4.head{border-radius:22px;box-shadow:0 4px 14px rgba(0,0,0,.45)}
#tbp>h4.head{margin:0!important;padding:0 2px 0 14px!important;height:42px!important;min-height:42px;line-height:1!important;display:flex!important;align-items:center;gap:8px;background:#8a3210 linear-gradient(#9a3a12,#7a2a0a)!important;color:#fff!important;border:0!important;border-radius:12px 12px 0 0;font:bold 15px Verdana,Arial,sans-serif!important;font-style:normal!important;text-shadow:none!important;box-sizing:border-box;cursor:pointer}
#tbp>h4.head .sp{flex:1}
#tbp>h4.head .tbp-cnt{font-size:11px;line-height:18px;min-width:18px;margin:0}
#tbp .tbp-btn,#tbp .tbp-btn:hover{background:none!important}
#tbp .widget_content{background:#f4e4bc;padding:0 6px 8px;-webkit-overflow-scrolling:touch}
#tbp.min>h4.head{height:40px!important;min-height:40px;padding:0 2px 0 14px!important}
#tbp.min>h4.head .sp{flex:none}
#tbp textarea{font-size:16px;min-height:150px}
#tbp .btn.tbp-bnow{display:block;width:100%;min-height:44px;font-size:15px!important;box-sizing:border-box}
#tbp details summary{list-style:none;cursor:pointer;padding:5px 0}
#tbp .tbp-grip{display:none}
#tbp .tbp-btn{width:40px;height:40px}
#tbp .tbp-btn svg{width:18px;height:18px}
#tbp .tbp-nav{order:3;flex-wrap:nowrap;gap:0;padding:2px 0 calc(2px + env(safe-area-inset-bottom));border-top:1px solid #c1a264;border-bottom:0;background:#ecdcb3;box-shadow:0 -2px 6px rgba(0,0,0,.12)}
#tbp .tbp-nb{flex:1 1 0;min-width:0;flex-direction:column;gap:2px;padding:6px 0 5px;font-size:10px;font-weight:normal;border-radius:0}
#tbp .tbp-nb span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#tbp .tbp-nb svg{width:20px;height:20px}
#tbp .tbp-nb.selected{background:none;color:#9a3a12;font-weight:bold;box-shadow:inset 0 3px 0 #9a3a12}
#tbp .tbp-nb .tbp-cnt{position:absolute;top:2px;left:calc(50% + 4px);margin:0}
#tbp-go a{padding:12px 16px;font-size:15px}
#tbp .tbp-state{font-size:13px}
#tbp button.tbp-lv{min-height:32px;padding:4px 12px;font-size:12px;border-radius:16px}
#tbp .modemenu,#tbp .modemenu tbody{display:block}
#tbp .modemenu tr{display:flex;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}
#tbp .modemenu td{flex:none;padding:8px 11px;font-size:13px}
#tbp table.vis td,#tbp table.vis th{padding:5px 5px;font-size:13px}
#tbp .mut{font-size:12px}
#tbp .btn{min-height:32px;padding:4px 10px;font-size:13px}
#tbp .tbp-fab .btn{min-width:42px;min-height:38px;padding:4px 0;font-size:14px}
#tbp .tbp-fab a{display:inline-block;padding:10px 2px 10px 6px}
#tbp .tbp-onway{font-size:12px}
#tbp .tbp-taps{display:flex;width:100%}#tbp .tbp-taps .btn{flex:1;min-height:38px}
#tbp .widget_content{padding-bottom:8px}
#tbp .modemenu{box-shadow:0 2px 4px rgba(0,0,0,.12)}
#tbp .modemenu td.selected{box-shadow:inset 0 -3px 0 #9a3a12}
#tbp-body td>a:only-child:not(.btn){display:block;padding:3px 0}
#tbp .tbp-thchk{font-size:12px}
#tbp input[type=number],#tbp input[type=text],#tbp input[type=date],#tbp input[type=time],#tbp select{font-size:16px;min-height:30px;padding:1px 4px;box-sizing:border-box}
#tbp .tbp-key{width:30px}
#tbp input[type=checkbox]{width:18px;height:18px;vertical-align:middle}
}
`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const box = document.createElement('div'); box.id = 'tbp'; box.className = 'vis widget';
  if (getG('tbp_min', false)) box.classList.add('min');
  const chev = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg>';
  box.innerHTML = `<h4 class="head" title="${T('Arrasta para mover. Duplo clique repõe a posição.')}"><span class="tbp-grip"><svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><circle cx="8" cy="6" r="1.6"/><circle cx="16" cy="6" r="1.6"/><circle cx="8" cy="12" r="1.6"/><circle cx="16" cy="12" r="1.6"/><circle cx="8" cy="18" r="1.6"/><circle cx="16" cy="18" r="1.6"/></svg></span><span class="sp">Atalaia</span><span id="tbp-cdh"></span><span id="tbp-badge"></span><span class="tbp-btn" id="tbp-min" title="${T('Minimizar (Esc)')}" tabindex="0" role="button" aria-label="${T('Minimizar ou abrir')}">${chev}</span></h4><nav class="tbp-nav" id="tbp-tabs" role="tablist"></nav><div class="widget_content"><div id="tbp-ctx"></div><div id="tbp-body"></div></div>`;
  // position:fixed só fica preso ao ecrã se nenhum antepassado criar um bloco de contenção (transform, filter, contain...).
  // Se o body do jogo o fizer, o painel vai para o <html>
  const trapsFixed = el => { try { const s = getComputedStyle(el); return s.transform !== 'none' || s.filter !== 'none' || s.perspective !== 'none' || /paint|layout|strict|content/.test(s.contain || '') || /transform|filter|perspective/.test(s.willChange || ''); } catch (e) { return false; } };
  (trapsFixed(document.body) || trapsFixed(document.documentElement) ? document.documentElement : document.body).appendChild(box);
  // Telemóvel: com zoom ou com a barra do browser a esconder-se, o fixo segue a área de layout e não a parte visível
  // (o balão acabava no fundo da página). Acompanha a área visível (visualViewport) e anula o zoom
  const vv = window.visualViewport;
  const pin = () => {
    if (!vv || !MOB() || box.classList.contains('drag')) { if (box.style.transform) box.style.transform = ''; return; }
    box.style.transform = '';
    // A área do fixo mede-se com uma sonda: documentElement.clientHeight dá a altura da página inteira quando a
    // página não tem <!doctype> (modo quirks, como a versão móvel do jogo), e empurrava o painel para fora do ecrã
    const f = fixedArea(); if (!f) return;
    const s = vv.scale || 1;
    if (Math.abs(s - 1) < 0.01 && Math.abs(vv.offsetLeft - f.left) < 1 && Math.abs(vv.offsetTop - f.top) < 1 && Math.abs(vv.height - f.height) < 2) return;
    const r = box.getBoundingClientRect(), gapB = Math.max(0, f.bottom - r.bottom), gapL = Math.max(0, r.left - f.left);
    // escala que anula o zoom, mas nunca maior do que a parte visível (com a página afastada, s < 1, o painel crescia
    // para lá do ecrã)
    const k = Math.min(1 / s, (vv.width - gapL / s) / r.width, (vv.height - gapB / s) / r.height);
    let tx = vv.offsetLeft + gapL / s - r.left, ty = vv.offsetTop + vv.height - gapB / s - r.bottom;
    // nunca deixar o topo do painel acima da parte visível
    const topAfter = r.bottom + ty - r.height * k; if (topAfter < vv.offsetTop) ty += vv.offsetTop - topAfter;
    if (!isFinite(tx) || !isFinite(ty) || !isFinite(k) || k <= 0) return;
    box.style.transformOrigin = '0 100%'; box.style.transform = `translate(${tx}px,${ty}px) scale(${k})`;
  };
  let probe = null;
  const fixedArea = () => {
    if (!probe || !probe.isConnected) { probe = document.createElement('div'); probe.setAttribute('aria-hidden', 'true'); probe.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;visibility:hidden;pointer-events:none;z-index:-1'; box.parentElement.appendChild(probe); }
    const p = probe.getBoundingClientRect(); return p.width > 0 && p.height > 0 ? p : null;
  };
  // Computador (e telemóvel deitado): o painel inteiro fica sempre dentro da janela. Mais largo ou mais alto do que a
  // janela encolhe; fora dela volta para dentro. Corre depois de qualquer mudança de tamanho, conteúdo ou posição
  const keepIn = () => {
    if (MOB() || box.classList.contains('drag')) return;
    const f = fixedArea(); if (!f) return;
    const m = 4, W = f.width - 2 * m, H = f.height - 2 * m;
    let r = box.getBoundingClientRect();
    if (r.width > W + 1) box.style.width = Math.max(200, W) + 'px';
    if (r.height > H + 1) { box.style.height = 'auto'; box.style.maxHeight = Math.max(60, H) + 'px'; }
    r = box.getBoundingClientRect();
    let x = r.left, y = r.top;
    if (r.right > f.right - m) x = f.right - m - r.width;
    if (x < f.left + m) x = f.left + m;
    if (r.bottom > f.bottom - m) y = f.bottom - m - r.height;
    if (y < f.top + m) y = f.top + m;
    if (Math.abs(x - r.left) > 0.5 || Math.abs(y - r.top) > 0.5) Object.assign(box.style, { left: Math.round(x - f.left) + 'px', top: Math.round(y - f.top) + 'px', right: 'auto', bottom: 'auto' });
  };
  // Telemóvel: o jogo tem ícones fixos no fundo do ecrã (baú, relatórios, correio) por cima de tudo e tapavam os separadores.
  // Os separadores sobem o que for preciso e os ícones do jogo continuam a poder tocar-se
  const liftNav = () => {
    const nav = document.getElementById('tbp-tabs'); if (!nav || !document.elementsFromPoint) return;
    let need = 0;
    if (MOB() && !box.classList.contains('min')) {
      const r = box.getBoundingClientRect(), k = r.height / (box.offsetHeight || 1) || 1;
      for (const dy of [3, 14, 28]) for (let x = r.left + 4; x < r.right; x += 18) {
        for (const e of document.elementsFromPoint(x, r.bottom - dy)) {
          if (e === box || box.contains(e)) break;
          let f = e; while (f && f !== document.body && getComputedStyle(f).position !== 'fixed') f = f.parentElement;
          if (!f || f === document.body || f.id === 'tbp-go') continue;
          const q = f.getBoundingClientRect(); if (q.height > 0 && q.height <= 90) need = Math.max(need, (r.bottom - q.top) / k);
        }
      }
    }
    const v = need > 0 ? `max(calc(2px + env(safe-area-inset-bottom)), ${Math.min(90, Math.ceil(need) + 2)}px)` : '';
    if (nav.dataset.lift !== v) { nav.dataset.lift = v; nav.style.paddingBottom = v; }
  };
  [700, 2500].forEach(t => setTimeout(() => pinSoon(), t)); // os ícones do jogo podem chegar depois do painel
  let pinQ = 0; const raf = window.requestAnimationFrame ? f => window.requestAnimationFrame(f) : f => setTimeout(f, 16);
  const pinSoon = () => { if (!pinQ) pinQ = raf(() => { pinQ = 0; pin(); keepIn(); liftNav(); }); };
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(pinSoon).observe(box);
  if (vv) { vv.addEventListener('resize', pinSoon); vv.addEventListener('scroll', pinSoon); }
  addEventListener('scroll', pinSoon, { passive: true }); addEventListener('resize', pinSoon);
  if (typeof MutationObserver !== 'undefined') new MutationObserver(pinSoon).observe(box, { attributes: true, attributeFilter: ['class'] });
  setTimeout(pinSoon, 0);
  const $ = id => box.querySelector('#' + id);
  // Secções que abrem e fecham: a versão móvel do jogo bloqueia o comportamento normal, por isso abrimos nós
  const openDet = new Set();
  box.addEventListener('click', e => {
    const sm = e.target.closest('summary'); if (!sm || !box.contains(sm)) return;
    const d = sm.parentElement; if (!d || d.tagName !== 'DETAILS') return;
    e.preventDefault(); d.open = !d.open;
    const key = sm.textContent.trim(); if (d.open) openDet.add(key); else openDet.delete(key);
  });
  box.addEventListener('keydown', e => {
    const t = e.target;
    if ((e.key === 'Enter' || e.key === ' ') && t.matches && t.matches('[data-tab], #tbp-min, summary')) { e.preventDefault(); t.click(); return; }
    if (e.key === 'Escape' && !box.classList.contains('min')) { box.classList.add('min'); setG('tbp_min', true); }
  });
  const restoreDet = () => box.querySelectorAll('details').forEach(d => { const sm = d.querySelector('summary'); if (sm && openDet.has(sm.textContent.trim())) d.open = true; });
  // Eficiência dos saques: o quadro aparece em três sítios e redesenha-se sozinho
  box.addEventListener('click', e => { if (e.target.closest('.tbp-lootall')) lootReadAll(); });
  box.addEventListener('change', e => { if (e.target.matches('.tbp-lootper')) { lootUI.per = +e.target.value || 0; lootHost(); } });
  $('tbp-min').addEventListener('click', e => { e.stopPropagation(); box.classList.toggle('min'); setG('tbp_min', box.classList.contains('min')); });
  // Mover livremente (rato e toque) e lembrar posição e tamanho
  {
    const head = box.querySelector('h4');
    const place = (x, y) => { Object.assign(box.style, { left: Math.round(x) + 'px', top: Math.round(y) + 'px', right: 'auto', bottom: 'auto' }); keepIn(); };
    const fitH = h => { box.style.height = 'auto'; box.style.maxHeight = h + 'px'; keepIn(); };
    const sz = getG('tbp_size', null); if (sz) { box.style.width = sz.w + 'px'; fitH(sz.h); }
    // ao pegar no canto para redimensionar, volta a altura fixa para o arrasto funcionar
    box.addEventListener('pointerdown', e => { if (e.target !== box || MOB()) return; const r = box.getBoundingClientRect(), mh = parseFloat(box.style.maxHeight) || r.height; box.style.maxHeight = ''; box.style.height = Math.max(r.height, Math.min(mh, r.height)) + 'px'; });
    const pos = getG('tbp_pos', null); if (pos) place(pos.x, pos.y);
    // Tamanho e lugar por defeito: na margem livre ao lado do jogo, sem tapar a página
    let autoSz = null;
    const autoFit = () => {
      if (MOB() || getG('tbp_pos', null) || getG('tbp_size', null)) return;
      const c = ['#contentContainer', '#main_layout', '#content_value'].map(q => document.querySelector(q)).find(x => x && x.getBoundingClientRect().width > 300);
      const tb = document.querySelector('#topContainer'), top = Math.max(8, tb ? Math.round(tb.getBoundingClientRect().bottom) + 8 : 8);
      // O canto só depende do tamanho da janela, nunca da página: as Visualizações têm tabelas mais largas e o painel
      // saltava para a esquerda. A página só decide a largura, conforme o espaço livre à direita
      const wide = innerWidth >= 1600, gapR = c ? Math.floor(innerWidth - c.getBoundingClientRect().right - 12) : 360;
      const w = Math.min(innerWidth - 16, Math.max(290, Math.min(wide ? 440 : 360, gapR)));
      const st = { left: 'auto', right: '6px', top: wide ? top + 'px' : 'auto', bottom: wide ? 'auto' : '8px', width: w + 'px', height: 'auto', maxHeight: (wide ? Math.min(900, innerHeight - top - 8) : Math.min(520, Math.round(innerHeight * 0.65))) + 'px' };
      Object.assign(box.style, st);
      autoSz = { w: parseInt(st.width, 10) }; keepIn();
    };
    autoFit(); setTimeout(autoFit, 600);
    head.addEventListener('click', e => { if (MOB() && !e.target.closest('.tbp-btn')) { box.classList.toggle('min'); setG('tbp_min', box.classList.contains('min')); } });
    head.addEventListener('pointerdown', e => {
      if (MOB() || e.button !== 0 || e.target.closest('.tbp-btn')) return;
      const r = box.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top; let moved = false;
      head.setPointerCapture(e.pointerId);
      const mv = ev => { if (!moved && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 4) return; moved = true; box.classList.add('drag'); place(ev.clientX - ox, ev.clientY - oy); };
      const up = () => { head.removeEventListener('pointermove', mv); head.removeEventListener('pointerup', up); head.removeEventListener('pointercancel', up); box.classList.remove('drag'); if (moved) { const r2 = box.getBoundingClientRect(); setG('tbp_pos', { x: Math.round(r2.left), y: Math.round(r2.top) }); } };
      head.addEventListener('pointermove', mv); head.addEventListener('pointerup', up); head.addEventListener('pointercancel', up);
    });
    head.addEventListener('dblclick', e => { if (MOB() || e.target.closest('.tbp-btn')) return; setG('tbp_pos', null); setG('tbp_size', null); ['left', 'top', 'right', 'bottom', 'width', 'height', 'maxHeight'].forEach(k => box.style[k] = ''); autoFit(); });
    let rz = null; addEventListener('resize', () => { if (getG('tbp_pos', null)) { const r = box.getBoundingClientRect(); place(r.left, r.top); } else { clearTimeout(rz); rz = setTimeout(autoFit, 200); } });
    let rt = null; if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => {
      if (MOB() || box.classList.contains('min') || box.classList.contains('drag')) return;
      if (!box.style.height || box.style.height === 'auto') return; // só interessa quando foi o utilizador a redimensionar
      clearTimeout(rt); rt = setTimeout(() => { const r = box.getBoundingClientRect(); autoSz = null; setG('tbp_size', { w: Math.round(r.width), h: Math.round(r.height) }); box.style.width = Math.round(r.width) + 'px'; fitH(Math.round(r.height)); }, 600);
    }).observe(box);
  }
  const TABS = [['agora', T('Resumo')], ['tropas', T('Tropas')], ['mapa', T('Vizinhos')], ['evol', T('Evolução')], ['plano', T('Plano')], ['envio', T('Envio')]];
  const ICO = {
    agora: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
    aqui: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/>',
    tropas: '<path d="M14.5 17.5 4 7V4h3l10.5 10.5M13 19l6-6M16 16l4 4"/>',
    mapa: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14"/>',
    evol: '<path d="M4 20V11M10 20V5M16 20v-8M21 20H3"/>',
    plano: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
    envio: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M10 2h4"/>',
    ecras: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    conta: '<path d="M3 21h18M5 21V10l4-3 4 3v11M13 21V6l3-3 3 3v15"/>'
  };
  // ===== Nunca gastar pontos Premium =====
  // Qualquer clique do Atalaia num elemento do jogo passa por aqui. Recusa tudo o que cheire a Premium
  // (construção mais barata, conclusão paga, troca premium, PP). Se mesmo assim o jogo abrir uma pergunta
  // sobre pontos Premium nos 4 s seguintes, o Atalaia carrega em Cancelar.
  const PP_RE = /premium|\bpp\b|btn-bcr|\bbcr\b|cheap|mais barat|instant|conclus[aã]o|finish|complete now|immediately|buy_|premium_exchange/i;
  const isPremiumEl = el => { if (!el) return false; const s = [el.className, el.getAttribute && el.getAttribute('href'), el.getAttribute && el.getAttribute('onclick'), el.value, el.title, el.id, el.dataset && JSON.stringify(el.dataset), (el.textContent || '').slice(0, 80)].map(x => String(x || '')).join(' '); return PP_RE.test(s); };
  let ppWatch = null;
  const cancelPremiumAsk = () => {
    clearTimeout(ppWatch && ppWatch.t); if (ppWatch && ppWatch.o) ppWatch.o.disconnect();
    const check = () => { try { return check0(); } catch (e) { return false; } };
    const check0 = () => {
      // só caixas de diálogo pequenas que perguntam por pontos Premium (nunca a página inteira, que tem "Cancelar" de obras)
      const box2 = [...document.querySelectorAll('.popup_box, [id^="popup_box"], .confirmation-box, .ui-dialog')].filter(b => !box.contains(b) && b.textContent.length < 600 && /pontos premium|premium points/i.test(b.textContent) && b.querySelector('button, .btn')).sort((x, y) => x.textContent.length - y.textContent.length)[0];
      if (!box2) return false;
      const keep = box2.querySelector('input[type="checkbox"]'); if (keep && keep.checked) { keep.checked = false; keep.dispatchEvent(new Event('change', { bubbles: true })); }
      const cancel = [...box2.querySelectorAll('button, .btn, a')].find(b => /cancelar|cancel|n[aã]o\b|^\s*no\b/i.test(b.textContent));
      if (cancel) { cancel.click(); toast(T('O jogo pediu pontos Premium: cancelei. O Atalaia nunca os usa.'), false); return true; }
      return false;
    };
    const o = new MutationObserver(() => { if (check()) { o.disconnect(); } });
    o.observe(document.body, { childList: true, subtree: true });
    ppWatch = { o, t: setTimeout(() => o.disconnect(), 4000) };
    setTimeout(check, 50);
  };
  const gameClick = el => {
    if (!el) return false;
    if (isPremiumEl(el) || (el.form && isPremiumEl(el.form))) { toast(T('Bloqueado: esta ação usaria pontos Premium.'), false); return false; }
    cancelPremiumAsk(); el.click(); return true;
  };
  // Ações que apagam algo: o 1.º toque pede confirmação, o 2.º (até 4 s depois) faz
  const confirmTwice = b => { if (b.dataset.armed && Date.now() - +b.dataset.armed < 4000) return true; b.dataset.armed = Date.now(); b.dataset.txt = b.dataset.txt || b.textContent; b.textContent = T('Confirmar?'); setTimeout(() => { if (b.isConnected) { b.textContent = b.dataset.txt; delete b.dataset.armed; } }, 4000); return false; };
  const CARET = '<svg viewBox="0 0 24 24" class="tbp-caret" aria-hidden="true"><path d="m7 10 5 5 5-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // Menu do 1.º botão: ecrãs do jogo, abertos diretamente (o ponto marca os que têm ferramentas do Atalaia)
  const GO = () => [['overview', T('Aldeia'), 'overview', 0], ['main', T('Edifício principal'), 'main', 1], ['train', T('Recrutar'), 'train', 1], ['am_farm', T('Assistente de Saque'), 'am_farm', 1],
    WORLD.scav ? ['scav', T('Busca'), 'place&mode=scavenge', 1] : null, ['place', T('Praça de reuniões'), 'place', 0], +V.buildings.market > 0 ? ['market', T('Mercado'), 'market&mode=send', 1] : null,
    +V.buildings.smith > 0 ? ['smith', T('Ferreiro'), 'smith', 0] : null, ['inc', T('Ataques a chegar'), 'overview_villages&mode=incomings&subtype=attacks', 0], ['map', T('Mapa'), 'map', 0], ['report', T('Relatórios'), 'report', 0]].filter(Boolean);
  const hereKey = () => screen === 'place' && mode === 'scavenge' ? 'scav' : screen === 'overview_villages' && mode === 'incomings' ? 'inc' : screen;
  const goEl = () => document.getElementById('tbp-go');
  function goMenu(force) {
    let m = goEl();
    const open = force === false ? false : force === true ? true : !(m && !m.hidden);
    if (!open) { if (m) m.hidden = true; return; }
    if (!m) { m = document.createElement('div'); m.id = 'tbp-go'; m.className = 'tbp-go'; m.setAttribute('role', 'menu'); }
    if (m.parentElement !== box.parentElement) box.parentElement.appendChild(m); // mesmo sítio do painel (fixo a sério)
    m.innerHTML = GO().map(([k, n, sc, tools]) => `<a role="menuitem" href="${link(sc)}"${k === hereKey() ? ' class="cur" aria-current="page"' : ''}>${esc(n)}${tools ? '<i class="tbp-dotm" title="' + T('Com ferramentas do Atalaia') + '"></i>' : ''}</a>`).join('');
    // fora do painel e por cima de tudo: alinhado ao 1.º botão, abre para onde houver espaço
    // Contas na parte visível (com zoom no telemóvel, o menu anula o zoom como o painel); nunca sai do ecrã
    const btn = box.querySelector('[data-tab="aqui"]') || $('tbp-tabs'), r = btn.getBoundingClientRect(), f = fixedArea() || { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    const s = vv && MOB() ? vv.scale || 1 : 1, vis = vv && MOB() ? { l: vv.offsetLeft, t: vv.offsetTop, r: vv.offsetLeft + vv.width, b: vv.offsetTop + vv.height } : { l: f.left, t: f.top, r: f.right, b: f.bottom };
    m.hidden = false; Object.assign(m.style, { maxHeight: 'none', top: '0px', left: '0px', bottom: '', transformOrigin: '0 0', transform: s !== 1 ? `scale(${1 / s})` : '' });
    const g = 4 / s, h0 = m.offsetHeight / s, w0 = Math.min(m.offsetWidth / s, vis.r - vis.l - 2 * g);
    const below = vis.b - r.bottom - g, above = r.top - vis.t - g;
    const up = MOB() ? above >= Math.min(h0, 120 / s) || above > below : below < Math.min(h0, 300 / s) && above > below;
    const room = Math.max(40 / s, up ? above : below), h = Math.min(h0, room);
    const top = up ? r.top - g / 2 - h : r.bottom + g / 2;
    const left = Math.max(vis.l + g, Math.min(r.left, vis.r - g - w0));
    Object.assign(m.style, { maxHeight: Math.floor(room * s) + 'px', top: Math.round(top - f.top) + 'px', left: Math.round(left - f.left) + 'px' });
    const first = m.querySelector('a'); if (first && document.activeElement && document.activeElement.closest && document.activeElement.closest('#tbp-tabs')) first.focus();
  }
  document.addEventListener('click', e => { const m = goEl(); if (m && !m.hidden && !m.contains(e.target) && !(e.target.closest && e.target.closest('#tbp [data-tab="aqui"]'))) m.hidden = true; }, true);
  ['resize', 'scroll'].forEach(ev => window.addEventListener(ev, () => { const m = goEl(); if (m && !m.hidden && !(ev === 'scroll' && m.matches(':hover'))) m.hidden = true; }, true));
  document.addEventListener('keydown', e => { const m = goEl(); if (e.key === 'Escape' && m && !m.hidden) { m.hidden = true; e.stopPropagation(); } }, true);
  const navIco = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k] || ICO.aqui}</svg>`;
  let tab = getG('tbp_tab', 'agora'), view = null;
  // Ferramentas do ecrã atual ficam num separador próprio; os outros separadores estão sempre à mão
  const ctxName = () => ({ am_farm: T('Saque'), train: T('Recrutar'), barracks: T('Quartel'), stable: T('Estábulo'), main: T('Principal'), smith: T('Ferreiro'), overview: T('Aldeia'), market: T('Mercado') })[screen] || (screen === 'place' ? (mode === 'scavenge' ? T('Busca') : T('Praça')) : T('Este ecrã'));

  Object.assign(EN, {
    'Noite: {0}h às {1}h (bónus noturno do mundo)': 'Night: {0}:00 to {1}:00 (world night bonus)', 'Noite': 'Night', 'das {0} às {1}': 'from {0} to {1}', 'o bónus noturno que escolheste no jogo': 'the night bonus you chose in the game', 'o mundo não tem bónus noturno': 'this world has no night bonus', ' · bónus noturno: a tua defesa conta x{0}': ' · night bonus: your defence counts x{0}',
    '(já conta {0} ofertas abertas)': '(already counts {0} open offers)',
    '{0} ataques reais às {1}': '{0} real attacks at {1}', '{0} ataque real às {1}': '{0} real attack at {1}', 'defesa em busca até às {0}': 'defence out scavenging until {0}',
    '{0} por analisar': '{0} to analyse', '{0} ataques a outras aldeias': '{0} attacks on other villages', '{0} ataque a outras aldeias': '{0} attack on other villages',
    'cavalaria a chegar': 'cavalry incoming', '{0} conquistou a {1} campos': '{0} conquered a village {1} fields away', '{0} ({1} pts) a {2} campos': '{0} ({1} pts) {2} fields away', 'sem tribo': 'no tribe',
    '<b>{0} ataques reais</b>: o primeiro chega às {1}': '<b>{0} real attacks</b>: the first arrives at {1}', '<b>{0} ataque real</b>: o primeiro chega às {1}': '<b>{0} real attack</b>: arrives at {1}',
    '<b>{0} ataque(s) a chegar</b>: abre para o Atalaia os analisar': '<b>{0} incoming attack(s)</b>: open the list so Atalaia can analyse them',
    'Gasta recursos: {0} enche em {1}': 'Spend resources: {0} fills in {1}', 'Armazém quase cheio': 'Warehouse almost full', '{0} enche dentro de 10 minutos em {1}.': '{0} fills within 10 minutes in {1}.',
    'Obras': 'Construction', 'Fila de obras vazia': 'Build queue empty', 'A fila de obras de {0} terminou.': 'The build queue in {0} has finished.',
    'Construir <b>{0} {1}</b>': 'Build <b>{0} {1}</b>', 'Construir <b>{0} {1}</b> (recolhe recompensas)': 'Build <b>{0} {1}</b> (collect rewards)',
    '{0} {1}: recursos': '{0} {1}: resources', 'Recursos prontos': 'Resources ready', '{0} {1} já se pode construir.': '{0} {1} can be built now.',
    'Subir a <b>Fazenda</b> (população {0}/{1})': 'Upgrade <b>Farm</b> (population {0}/{1})',
    'Subir a <b>Muralha</b> para {0} <span class="mut">está no {1}</span>': 'Upgrade <b>Wall</b> to {0} <span class="mut">now at {1}</span>',
    'Proteção': 'Protection', 'Subir a <b>Muralha</b> para 10 antes do fim da proteção': 'Upgrade <b>Wall</b> to 10 before protection ends',
    '{0} parado': '{0} idle', 'O recrutamento no {0} terminou.': 'Recruitment in the {0} has finished.', 'Recrutar: {0}': 'Recruit: {0}',
    'Pesquisa': 'Research', 'Pesquisa concluída': 'Research complete', 'Pesquisa pronta em {0}.': 'Research ready in {0}.', 'Pesquisar <b>Cavalaria leve</b>': 'Research <b>Light cavalry</b>',
    'Busca até às {0}h: {1}': 'Scavenging until {0}:00: {1}', 'Lançar busca: {0} parados': 'Start scavenging: {0} idle', 'Só busca curta: tem de voltar antes das {0} ({1} parados)': 'Short scavenging only: must return before {0} ({1} idle)',
    'Busca': 'Scavenge', 'Busca de volta': 'Scavenging back', 'Tropas da busca voltaram a {0}.': 'Scavenging troops are back in {0}.',
    'Tira os leves antes das {0}: {1} em casa (manda-os farmar)': 'Move the light cavalry out before {0}: {1} at home (send them farming)',
    'Noite: {0} leve parado: manda-o na busca longa até às {1}h': 'Night: {0} light cavalry idle: send it on long scavenging until {1}:00',
    'Noite: {0} leves parados: manda-os na busca longa até às {1}h': 'Night: {0} light cavalry idle: send them on long scavenging until {1}:00',
    'Farmar: {0} leve parado': 'Farm: {0} light cavalry idle', 'Farmar: {0} leves parados': 'Farm: {0} light cavalry idle',
    'Desbloqueio da busca': 'Scavenging unlock', 'Desbloquear a opção {0} da busca (paga-se em {1} h)': 'Unlock scavenging option {0} (pays back in {1} h)', '{0} comando(s)': '{0} command(s)',
    'Fila noturna: {0} <span class="mut">{1} enche às {2}</span>': 'Night queue: {0} <span class="mut">{1} fills at {2}</span>', 'não chega': 'not enough',
    'Recompensas: deixa para depois de acordar, não cabem no armazém': 'Rewards: leave until you wake up, they do not fit in the warehouse',
    'O armazém aguenta até às {0}h.': 'The warehouse holds until {0}:00.', 'Antes de dormir, gasta {0}': 'Before sleeping, spend {0}',
    'Mercado: oferece {0} <span class="mut">{1} {2} {3} mais cedo</span>': 'Market: offer {0} <span class="mut">{1} {2} {3} sooner</span>', '{0} {1} por {2} {3}': '{0} {1} for {2} {3}', ' e ': ' and ',
    'Batedores em casa: {0} de {1} <span class="mut">os outros estão fora</span>': 'Scouts at home: {0} of {1} <span class="mut">the rest are away</span>',
    'obras paradas': 'construction idle', 'busca livre': 'scavenging free',
    'Segura': 'Safe', 'Atenção': 'Caution', 'Em risco': 'At risk', 'sem ataques nem vizinhos perigosos à vista': 'no attacks or dangerous neighbours in sight',
    '{0} pts': '{0} pts', 'Fake': 'Fake', 'Cavalaria': 'Cavalry', 'Provável real': 'Likely real', 'Real': 'Real', '{0} campos': '{0} fields', 'comboio de {0}': 'train of {0}', 'snipe': 'snipe',
    'Toca para corrigir: Real, Fake ou automático': 'Tap to correct: Real, Fake or automatic',
    '{0} ataques a outras aldeias tuas': '{0} attacks on your other villages', '{0} ataque a outras aldeias tuas': '{0} attack on your other villages',
    '{0} ataque(s) ainda por ler: abre a lista': '{0} attack(s) not yet read: open the list',
    'Em busca até às {0}, depois do ataque das {1}: {2} não defendem.': 'Out scavenging until {0}, after the attack at {1}: {2} will not defend.',
    '{0} <span class="mut">{1} pts</span> conquistou {2} a {3} campos, há {4} h': '{0} <span class="mut">{1} pts</span> conquered {2}, {3} fields away, {4} h ago',
    '(+{0} num dia)': '(+{0} in a day)', 'a {0} campos': '{0} fields away',
    'Sem tribo: procura uma tribo ativa perto': 'No tribe: look for an active tribe nearby', 'Ameaças': 'Threats', 'Outras aldeias': 'Other villages', 'em ordem': 'in order', 'sem dados': 'no data',
    'Conta': 'Account', '<b>{0}</b> aldeia precisa de ti': '<b>{0}</b> village needs you', '<b>{0}</b> aldeias precisam de ti': '<b>{0}</b> villages need you', 'seguinte:': 'next:', 'ver': 'view',
    'Todas as aldeias em ordem.': 'All villages in order.', 'Vizinhança ainda não analisada.': 'Neighbourhood not yet analysed.', 'Analisar': 'Scan',
    'Antes de dormir': 'Before sleeping', '{0}h às {1}h': '{0}:00 to {1}:00', 'Fazer agora': 'Do now',
    'Sem dados ainda: carrega em Atualizar.': 'No data yet: tap Refresh.', 'Nada por fazer.': 'Nothing to do.', 'A decorrer': 'In progress',
    'Atualizado': 'Updated', 'nunca': 'never', 'Atualizar': 'Refresh', 'Opções': 'Options', 'ler as páginas sozinho; no máximo a cada': 'read pages automatically; at most every',
    '{0} min': '{0} min', 'Copiar esta página para diagnóstico': 'Copy this page for diagnostics', 'sem dados de sessão': 'no session data', 'Língua': 'Language',
    'bloqueada': 'locked', 'bloqueada (desbloqueia antes a anterior)': 'locked (unlock the previous one first)', '{0} · demora {1}': '{0} · takes {1}',
    'bloqueada · ganho +{0}/h, paga-se em {1}': 'locked · gain +{0}/h, pays back in {1}', '{0} dias': '{0} days', 'bloqueada · ainda não compensa': 'locked · not worth it yet'
  });
  // Opções: horário da noite (escolhido só onde o mundo deixa escolher ou não tem bónus noturno)
  function nightOpt() {
    const [s0, e0] = sleepWin();
    if (!nightPick()) return T('Noite: {0}h às {1}h (bónus noturno do mundo)', s0, e0);
    const hs = (id, v) => `<select id="${id}">${[...Array(24).keys()].map(h => `<option value="${h}"${h === v ? ' selected' : ''}>${h}h</option>`).join('')}</select>`;
    return `${T('Noite')}: ${T('das {0} às {1}', hs('tbp-ns', s0), hs('tbp-ne', e0))} <span class="mut">${WORLD.nightOn ? T('o bónus noturno que escolheste no jogo') : T('o mundo não tem bónus noturno')}</span>`;
  }
  // ---------- Situação: ataques a chegar, vizinhança e nível de risco ----------
  const INC_URL = () => link('overview_villages') + '&mode=incomings&subtype=attacks';
  function situation() {
    const now = Date.now(), ic = get('d_inc', null), marks = getG('tbp_incmark', {}), seen = getG('tbp_seen', {});
    let dirty = false;
    const incN = +(gd.player.incomings || 0);
    const all = (ic ? ic.out : []).filter(x => x.end > now).map(x => {
      if (!seen[x.id]) { seen[x.id] = { R: (x.end - now) / 1000, t: now }; dirty = true; }
      const d = x.from ? dist(x.from, x.to || own) : null, g = d != null ? guessUnit(seen[x.id].R, d) : null, k = g ? g[0] : null, mk = marks[x.id];
      // 3: nobre ou aríete (ou marcado real) · 2: infantaria · 1: cavalaria (limpeza ou fake) · 0: batedor ou marcado fake
      const lvl = mk === 'fake' ? 0 : mk === 'real' ? 3 : !k ? 2 : (k === 'snob' || k === 'ram') ? 3 : (k === 'sword' || k === 'axe') ? 2 : k === 'spy' ? 0 : 1;
      return Object.assign({}, x, { d, g, lvl, mk });
    }).sort((a, b) => a.end - b.end);
    if (dirty) setG('tbp_seen', seen);
    // só os ataques a esta aldeia contam para a defesa daqui; os outros aparecem à parte
    const list = all.filter(x => !x.to || sameXY(x.to, own)), away = all.length - list.length;
    // comboio: vários ataques do mesmo sítio a chegar com menos de 1 s entre eles (típico de nobres)
    list.forEach(x => { x.train = list.filter(y => y !== x && x.from && y.from && sameXY(x.from, y.from) && Math.abs(y.end - x.end) <= 1000).length + 1; });
    const real = list.filter(x => x.lvl >= 2), unread = Math.max(0, incN - all.length);
    const first = real[0] || null;
    const sc = get('d_scav', null), late = first && sc ? sc.opts.filter(o => o.ret && o.ret > first.end && o.units) : [];
    const lateU = {}; late.forEach(o => Object.keys(o.units).forEach(u => { lateU[u] = (lateU[u] || 0) + (o.units[u] || 0); }));
    const m = get('map', null), myP = +gd.player.points || 0, threats = (m && m.threats ? m.threats : []).filter(t => t.pts >= Math.max(3 * myP, 3000)), conq = m && m.conq ? m.conq.filter(c => now - c.t < 72 * 3600000 && c.d <= 12) : [];
    const near = threats.filter(t => t.d <= 10), noTribe = !gd.player.ally || gd.player.ally === '0';
    const reasons = []; let level = 0;
    if (real.length) { level = 2; reasons.push(real.length > 1 ? T('{0} ataques reais às {1}', real.length, clock(first.end)) : T('{0} ataque real às {1}', real.length, clock(first.end))); }
    if (late.length) reasons.push(T('defesa em busca até às {0}', clock(Math.max(...late.map(o => o.ret)))));
    if (unread) { level = Math.max(level, 1); reasons.push(T('{0} por analisar', unread)); }
    if (away) { level = Math.max(level, 1); reasons.push(away > 1 ? T('{0} ataques a outras aldeias', away) : T('{0} ataque a outras aldeias', away)); }
    if (list.some(x => x.lvl === 1)) { level = Math.max(level, 1); reasons.push(T('cavalaria a chegar')); }
    if (conq.length) { level = Math.max(level, 1); reasons.push(T('{0} conquistou a {1} campos', conq[0].by, conq[0].d.toFixed(0))); }
    if (near.length) { level = Math.max(level, 1); reasons.push(T('{0} ({1} pts) a {2} campos', near[0].name, fmt(near[0].pts), near[0].d.toFixed(0))); }
    if (noTribe && (near.length || conq.length)) reasons.push(T('sem tribo'));
    const wallTarget = level === 2 ? 20 : (near.length || conq.length) ? 15 : 0;
    return { all, level, reasons, list, real, first, unread, away, late, lateU, threats, conq, wallTarget, noTribe, map: m };
  }

  // ---------- Separador Agora ----------
  // Agora: só ações concretas (sev 0 urgente, 1 ação) e uma lista curta do que está a decorrer (sev 4)
  function rowsAgora() {
    const rows = [], now = Date.now(), r = res(), p = prod(), cap = +V.storage_max;
    const act = (sev, html, href, attrs) => rows.push({ sev, html: href ? `<a href="${href}"${attrs || ''}>${html}</a>` : html });
    const run = (label, end, href) => rows.push({ sev: 4, label, end, href });
    // Última hora e meia antes de dormir: tudo o que é da noite junta-se num só bloco
    const W8 = wakeWindow(), preSleep = !W8.inside && W8.tS - now < 90 * 60000;
    const night = (html, href, attrs) => rows.push({ sev: 2, html: href ? `<a href="${href}"${attrs || ''}>${html}</a>` : html });
    const q = get('queue', {}), lvl = b => Math.max(+(V.buildings[b] || 0), q[b] || 0);
    const sit = situation(), first = sit.first;
    if (sit.real.length) act(0, dot('r') + (sit.real.length > 1 ? T('<b>{0} ataques reais</b>: o primeiro chega às {1}', sit.real.length, clock(first.end)) : T('<b>{0} ataque real</b>: o primeiro chega às {1}', sit.real.length, clock(first.end))) + (inNight(first.end) ? T(' · bónus noturno: a tua defesa conta x{0}', WORLD.nightDef || 2) : ''), INC_URL());
    else if (sit.unread) act(0, dot('r') + T('<b>{0} ataque(s) a chegar</b>: abre para o Atalaia os analisar', sit.unread), INC_URL());
    const full = r.map((x, k) => p[k] ? Math.max(0, (cap - x) / p[k]) : Infinity), fm = Math.min(...full), fk = full.indexOf(fm);
    if (fm < 1800) act(0, dot('r') + T('Gasta recursos: {0} enche em {1}', RN[fk].toLowerCase(), cd(now + fm * 1000)), link('main'));
    if (fm < 7200) schedule('storage', now + Math.max(0, fm - 600) * 1000, T('Armazém quase cheio'), T('{0} enche dentro de 10 minutos em {1}.', RN[fk], V.name));
    // Obras
    const m = get('d_main', null), nb = nextBuildCost(), busyB = m && m.qEnd > now;
    if (busyB) { run(T('Obras'), m.qEnd, link('main')); schedule('build', m.qEnd, T('Fila de obras vazia'), T('A fila de obras de {0} terminou.', V.name)); }
    if (nb && (!m || !busyB || m.qEnd - now < 600000)) {
      const e = etaFor(nb.c), rw = get('rewards', null), rr = rw ? rw.r : [0, 0, 0], e2 = Math.max(0, ...nb.c.map((x, k) => (x - r[k] - rr[k]) / (p[k] || 1e-9)));
      if (e <= 0) act(1, dot('y') + T('Construir <b>{0} {1}</b>', esc(bName(nb.b)), nb.L), link('main'));
      else if (e2 <= 0) act(1, dot('y') + T('Construir <b>{0} {1}</b> (recolhe recompensas)', esc(bName(nb.b)), nb.L), link('main'));
      else { run(T('{0} {1}: recursos', bName(nb.b), nb.L), now + e * 1000, link('main')); schedule('plan_' + nb.b + nb.L, now + e * 1000, T('Recursos prontos'), T('{0} {1} já se pode construir.', bName(nb.b), nb.L)); }
    } else if (!nb && m && !busyB) act(1, dot('y') + T('Fila de obras vazia'), link('main'));
    if (+V.pop_max > 0 && +V.pop / +V.pop_max > 0.95 && lvl('farm') <= +(V.buildings.farm || 0) && !(nb && nb.b === 'farm')) act(1, dot('y') + T('Subir a <b>Fazenda</b> (população {0}/{1})', fmt(V.pop), fmt(V.pop_max)), link('main'));
    if (sit.wallTarget && lvl('wall') < sit.wallTarget && !(nb && nb.b === 'wall')) act(sit.level === 2 ? 0 : 1, dot(sit.level === 2 ? 'r' : 'y') + T('Subir a <b>Muralha</b> para {0} <span class="mut">está no {1}</span>', sit.wallTarget, lvl('wall')), link('main'));
    // Fim da proteção
    const start = +(gd.player.date_started || 0) * 1000, protEnd = start + WORLD.newbieDays * 86400000;
    if (start && protEnd > now) {
      run(T('Proteção'), protEnd);
      if (protEnd - now < 6 * 3600000 && lvl('wall') < 10 && !(nb && nb.b === 'wall')) act(1, dot('y') + T('Subir a <b>Muralha</b> para 10 antes do fim da proteção'), link('main'));
    }
    // Recrutamento
    const rc = recommend();
    const recr = [];
    [['barracks', bName('barracks')], ['stable', bName('stable')]].forEach(([k, n]) => {
      if (k === 'stable' && !(+V.buildings.stable > 0)) return;
      const d = get('d_' + k, null);
      if (d && d.qEnd > now) { run(n, d.qEnd, link('train')); schedule(k, d.qEnd, T('{0} parado', n), T('O recrutamento no {0} terminou.', n)); return; }
      recr.push(...rc.out.filter(([u]) => U[u][4] === k));
    });
    if (recr.length) act(1, dot('y') + T('Recrutar: {0}', recr.map(([u, x]) => uImg(u) + ' ' + fmt(x)).join(' ')), link('train'));
    // Pesquisa
    const sm = get('d_smith', null);
    if (sm) {
      if (sm.qEnd > now) { run(T('Pesquisa'), sm.qEnd, link('smith')); schedule('smith', sm.qEnd, T('Pesquisa concluída'), T('Pesquisa pronta em {0}.', V.name)); }
      else if (+V.buildings.stable >= 3 && sm.lv.light && sm.lv.light[1] < 1) act(1, dot('y') + T('Pesquisar <b>Cavalaria leve</b>'), link('smith'));
    }
    // Busca e leves
    const s0 = get('d_scav', null), s = s0 ? Object.assign({}, s0, { home: Object.assign({}, s0.home) }) : null;
    if (s) s.opts.forEach(o => { if (o.ret && o.ret <= now && o.units) Object.keys(o.units).forEach(u => { s.home[u] = (s.home[u] || 0) + (o.units[u] || 0); }); });
    if (s) {
      const running = s.opts.filter(o => o.ret && o.ret > now), free = s.opts.map((o, i) => (!o.locked && !(o.ret && o.ret > now)) ? i : -1).filter(i => i >= 0);
      // Só as tropas que iriam mesmo na busca (as marcadas na calculadora) e só se o jogo aceita (10 ou mais de população)
      const lst = h => Object.keys(h).map(u => uImg(u) + ' ' + h[u]).join(' ');
      const day = scavReady(s.home, free, false), nightR = scavReady(s.home, free, true), lcH = s.home.light || 0;
      const capOf = h => Object.keys(h).reduce((a, u) => a + h[u] * U[u][3], 0), homeCap = capOf(day.units), parados = lst(day.units);
      if (preSleep && nightR.ok && (capOf(nightR.units) >= 100 || lcH)) {
        const hh = Math.max(1, Math.round(W8.sec / 1800) / 2);
        night(T('Busca até às {0}h: {1}', W8.e, lst(nightR.units)), link('place') + '&mode=scavenge', ` data-scavh="${hh}"`);
      } else if (day.ok && homeCap >= 250) {
        if (!first) act(1, dot('y') + T('Lançar busca: {0} parados', parados), link('place') + '&mode=scavenge');
        else if (first.end - now > 45 * 60000) act(1, dot('y') + T('Só busca curta: tem de voltar antes das {0} ({1} parados)', clock(first.end - 10 * 60000), parados), link('place') + '&mode=scavenge');
      }
      if (running.length) { run(T('Busca'), Math.min(...running.map(o => o.ret)), link('place') + '&mode=scavenge'); running.forEach(o => schedule('scav', o.ret, T('Busca de volta'), T('Tropas da busca voltaram a {0}.', V.name))); }
      const lcMin = Math.max(1, +((get('fa_lc', null) || {}).a || 1)), wn = wakeWindow();
      if (s.home.light && first) act(0, dot('r') + T('Tira os leves antes das {0}: {1} em casa (manda-os farmar)', clock(first.end), uImg('light') + ' ' + s.home.light), link('am_farm'));
      else if (preSleep) { /* leves vão na busca da noite */ }
      else if (s.home.light >= lcMin && wn.inside && nightR.ok) act(1, dot('b') + (s.home.light === 1 ? T('Noite: {0} leve parado: manda-o na busca longa até às {1}h', uImg('light') + ' ' + s.home.light, wn.e) : T('Noite: {0} leves parados: manda-os na busca longa até às {1}h', uImg('light') + ' ' + s.home.light, wn.e)), link('place') + '&mode=scavenge');
      else if (s.home.light >= lcMin) act(1, dot('y') + (s.home.light === 1 ? T('Farmar: {0} leve parado', uImg('light') + ' ' + s.home.light) : T('Farmar: {0} leves parados', uImg('light') + ' ' + s.home.light)), link('am_farm'));
      const li = s.opts.findIndex(o => o.locked);
      if (li >= 0 && s.opts[li].unlockT > now) run(T('Desbloqueio da busca'), s.opts[li].unlockT, link('place') + '&mode=scavenge');
      else if (li >= 0 && s.opts[li].unlock && Array.isArray(s.opts[li].unlock.c) && s.opts[li].unlock.c.every((x, k) => r[k] >= x)) { const uc = unlockCalc(s, li), ph = uc && uc.gain > 0 && uc.pay < 48 ? Math.floor(Math.round(uc.pay * 3600) / 3600) : null; if (ph != null && ph < 48) act(1, dot('b') + T('Desbloquear a opção {0} da busca (paga-se em {1} h)', li + 1, ph), link('place') + '&mode=scavenge'); }
    }
    const c = get('d_cmds', null);
    if (c) { const out = c.out.filter(x => x.end > now); if (out.length) run(T('{0} comando(s)', out.length), Math.min(...out.map(x => x.end)), link('overview')); }
    // Noite
    const w = W8, nq = nightQueue();
    if (preSleep) {
      if (nq.need) night(T('Fila noturna: {0} <span class="mut">{1} enche às {2}</span>', `${uImg('spear')} ${2 * nq.n} ${uImg('sword')} ${nq.n}${nq.n < nq.need ? ' <span class="warn">' + T('não chega') + '</span>' : ''}`, RN[nq.fk].toLowerCase(), clock(nq.fillAt)), link('train'));
      const rwN = get('rewards', null); if (rwN && rwN.r.some(x => x > 0) && nq.need) night(T('Recompensas: deixa para depois de acordar, não cabem no armazém'));
      if (!nq.need) night(`<span class="ok">${T('O armazém aguenta até às {0}h.', w.e)}</span>`);
    } else if (!w.inside && w.tS - now < 3 * 3600000) { const exc = r.map((x, k) => Math.round(x + p[k] * w.sec - cap)); if (exc.some(x => x > 0)) act(1, dot('b') + T('Antes de dormir, gasta {0}', exc.map((x, k) => x > 0 ? rIco(k) + fmt(x) : '').join(' ')), link('train')); }
    // Mercado
    const mk = marketAdvice();
    if (mk) act(1, dot('y') + T('Mercado: oferece {0} <span class="mut">{1} {2} {3} mais cedo</span>', mk.list.map(o => T('{0} {1} por {2} {3}', rIco(o.from), fmt(o.n), rIco(o.to), fmt(o.n))).join(T(' e ')), bName(mk.nb.b), mk.nb.L, hm(mk.saves)) + (mk.open ? ' <span class="mut">' + T('(já conta {0} ofertas abertas)', mk.open) + '</span>' : ''), link('market') + '&mode=own_offer');
    // Batedores em casa
    if (s && s.home) { const rcf = recommend().cfg, spH = s.home.spy || 0, spT = unitTot('spy') || 0; if (rcf.spy && spT >= rcf.spy && spH < rcf.spy) act(1, dot('y') + T('Batedores em casa: {0} de {1} <span class="mut">os outros estão fora</span>', spH, rcf.spy), link('place') + '&mode=units'); }
    return rows.sort((a, b) => a.sev - b.sev);
  }
  // Outras aldeias: o que se sabe da última vez que lá estiveste (sem pedir nada ao servidor)
  function otherVillages() {
    const now = Date.now();
    return Object.entries(myVillages()).filter(([id]) => +id !== +vid).map(([id, v]) => {
      const m = getOf(id, 'd_main', null), s = getOf(id, 'd_scav', null), todo = [];
      if (m && !(m.qEnd > now)) todo.push(T('obras paradas'));
      if (s && s.opts && s.opts.some(o => !o.locked && !(o.ret && o.ret > now))) todo.push(T('busca livre'));
      return { id, name: v.name, x: v.x, y: v.y, todo, known: !!(m || s) };
    }).sort((a, b) => b.todo.length - a.todo.length);
  }
  function renderAgora() {
    const rows = rowsAgora(), acts = rows.filter(r => r.sev <= 1), runs = rows.filter(r => r.sev === 4).sort((a, b) => a.end - b.end), last = getG('tbp_last_' + vid, 0);
    const noData = !get('d_main', null) && !get('d_scav', null), sit = situation(), now = Date.now();
    const ST = [T('Segura'), T('Atenção'), T('Em risco')], SI = ['<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>', '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>', '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="M12 8v5M12 16h.01"/>'];
    const state = `<div class="tbp-state s${sit.level}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${SI[sit.level]}</svg><b>${ST[sit.level]}</b><span>${esc(sit.reasons.slice(0, 2).join(' · ') || T('sem ataques nem vizinhos perigosos à vista'))}</span></div>`;
    const LV = [T('Fake'), T('Cavalaria'), T('Provável real'), T('Real')];
    let thr = '';
    sit.list.forEach(x => { thr += `<tr><td><b>${clock(x.end)}</b> <span class="mut">${cd(x.end)}</span><div class="mut">${[x.player ? esc(x.player) : '', x.d != null ? T('{0} campos', x.d.toFixed(1)) : '', x.g ? esc(T(x.g[1])) : '', x.train > 1 ? `<b class="warn">${T('comboio de {0}', x.train)}</b>` : ''].filter(Boolean).join(' · ')}${x.lvl >= 2 ? ` · <a data-snipe="${x.end}">${T('snipe')}</a>` : ''}</div></td><td class="tbp-inc"><button type="button" class="tbp-lv l${x.lvl}${x.mk ? ' on' : ''}" data-mark="${x.id}" title="${T('Toca para corrigir: Real, Fake ou automático')}">${LV[x.lvl]}</button></td></tr>`; });
    if (sit.away) thr += `<tr><td colspan="2"><a href="${INC_URL()}">${sit.away > 1 ? T('{0} ataques a outras aldeias tuas', sit.away) : T('{0} ataque a outras aldeias tuas', sit.away)}</a></td></tr>`;
    if (sit.unread) thr += `<tr><td colspan="2"><a href="${INC_URL()}">${T('{0} ataque(s) ainda por ler: abre a lista', sit.unread)}</a></td></tr>`;
    if (sit.late.length) thr += `<tr><td colspan="2" class="warn">${T('Em busca até às {0}, depois do ataque das {1}: {2} não defendem.', clock(Math.max(...sit.late.map(o => o.ret))), clock(sit.first.end), Object.entries(sit.lateU).filter(([, n]) => n).map(([u, n]) => uImg(u) + ' ' + n).join(' '))}</td></tr>`;
    sit.conq.forEach(c => { thr += `<tr><td colspan="2">${T('{0} <span class="mut">{1} pts</span> conquistou {2} a {3} campos, há {4} h', `<a href="${link('info_player')}&id=${c.byId}">${esc(c.by)}</a>`, fmt(c.byPts), `<a href="${link('info_village')}&id=${c.id}">${c.x}|${c.y}</a>`, c.d.toFixed(1), Math.max(1, Math.round((now - c.t) / 3600000)))}</td></tr>`; });
    sit.threats.filter(t => !sit.conq.some(c => c.byId === t.id)).forEach(t => { thr += `<tr><td colspan="2"><a href="${link('info_player')}&id=${t.id}">${esc(t.name)}</a>${t.tag ? ' <span class="mut">[' + esc(t.tag) + ']</span>' : ''} · ${T('{0} pts', fmt(t.pts))}${t.grow ? ' <span class="mut">' + T('(+{0} num dia)', fmt(t.grow)) + '</span>' : ''} · ${T('a {0} campos', t.d.toFixed(1))}</td></tr>`; });
    if ((sit.conq.length || sit.threats.length) && sit.noTribe) thr += `<tr><td colspan="2" class="warn"><a href="${link('ally')}">${T('Sem tribo: procura uma tribo ativa perto')}</a></td></tr>`;
    const threats = thr ? `<table class="vis"><tr><th colspan="2">${T('Ameaças')}</th></tr>${thr}</table>` : '';
    const tri = accData() ? triage() : null, nxt = tri ? nextVillage(tri) : null;
    const ov = tri ? [] : otherVillages();
    const others = ov.length ? `<table class="vis"><tr><th colspan="2">${T('Outras aldeias')}</th></tr>${ov.map(o => `<tr><td><a href="game.php?village=${o.id}&screen=overview">${esc(o.name)}</a> <span class="mut">${o.x}|${o.y}</span></td><td style="text-align:right" class="${o.todo.length ? 'warn' : 'mut'}">${o.todo.length ? o.todo.join(' · ') : o.known ? T('em ordem') : T('sem dados')}</td></tr>`).join('')}</table>` : '';
    const accLine = tri ? `<table class="vis"><tr><th>${T('Conta')}</th></tr><tr><td>${tri.length ? `${tri.length === 1 ? T('<b>{0}</b> aldeia precisa de ti', tri.length) : T('<b>{0}</b> aldeias precisam de ti', tri.length)}${nxt ? ` · ${T('seguinte:')} <a href="${nxt.href}">${esc(nxt.v.name)}</a> <span class="mut">${nxt.why[0].txt}</span>` : ''} <a data-nav="conta">${T('ver')}</a>` : '<span class="ok">' + T('Todas as aldeias em ordem.') + '</span>'}</td></tr></table>` : '';
    const mapNote = sit.map ? '' : `<p class="mut">${T('Vizinhança ainda não analisada.')} <a data-nav="mapa">${T('Analisar')}</a></p>`;
    const nights = rows.filter(r => r.sev === 2), W9 = wakeWindow();
    const nightT = nights.length ? `<table class="vis"><tr><th>${T('Antes de dormir')} <span class="mut">${T('{0}h às {1}h', W9.s, W9.e)}</span></th></tr>${nights.map(r => `<tr><td>${dot('b')}${r.html}</td></tr>`).join('')}</table>` : '';
    return state + threats + nightT + `<table class="vis"><tr><th>${T('Fazer agora')}</th></tr>${acts.length ? acts.map(r => `<tr><td>${r.html}</td></tr>`).join('') : `<tr><td class="ok">${noData ? T('Sem dados ainda: carrega em Atualizar.') : T('Nada por fazer.')}</td></tr>`}</table>
${runs.length ? `<table class="vis"><tr><th colspan="2">${T('A decorrer')}</th></tr>${runs.map(r => `<tr><td>${r.href ? `<a href="${r.href}">${esc(r.label)}</a>` : esc(r.label)}</td><td style="text-align:right;white-space:nowrap">${cd(r.end)} <span class="mut">${clock(r.end)}</span></td></tr>`).join('')}</table>` : ''}
${accLine}${others}
<div class="mut" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">${T('Atualizado')} ${last ? clock(last) : T('nunca')} <button class="btn" id="tbp-ref" style="padding:1px 6px">${T('Atualizar')}</button>
<details style="display:inline"><summary>${T('Opções')}</summary><label><input type="checkbox" id="tbp-auto" ${getG('tbp_auto', true) ? 'checked' : ''}> ${T('ler as páginas sozinho; no máximo a cada')}</label> <select id="tbp-every">${[5, 10, 15, 30].map(x => `<option value="${x}" ${x === getG('tbp_every', 15) ? 'selected' : ''}>${T('{0} min', x)}</option>`).join('')}</select><div style="margin-top:6px"><button class="btn" id="tbp-diag" type="button">${T('Copiar esta página para diagnóstico')}</button> <span class="mut">${T('sem dados de sessão')}</span></div><div style="margin-top:6px">${nightOpt()}</div><div style="margin-top:6px"><label>${T('Língua')} <select id="tbp-lang"><option value="pt"${LANG === 'pt' ? ' selected' : ''}>Português</option><option value="en"${LANG === 'en' ? ' selected' : ''}>English</option></select></label></div></details></div>${mapNote}`;
  }

  // Desbloquear opção de busca: custo, ganho e retorno
  function unlockCalc(s, i) {
    const o = s.opts[i]; if (!o.unlock) return null;
    if (s.opts.slice(0, i).some(x => x.locked)) return { prev: true };
    const now = Date.now(), all = {};
    only(['spear', 'sword', 'axe', 'archer', 'heavy', 'knight']).forEach(u => { all[u] = (s.home[u] || 0) + s.opts.reduce((a, x) => a + (x.ret && x.ret > now && x.units ? (x.units[u] || 0) : 0), 0); });
    const cur = s.opts.map((x, k) => x.locked ? -1 : k).filter(k => k >= 0), c = { d1: 0.45, d2: 1800, d3: 0.8001 };
    const p1 = scavPlan(all, cur, c, 'max', 0), p2 = scavPlan(all, [...cur, i], c, 'max', 0);
    const gain = (p2 ? p2.perH : 0) - (p1 ? p1.perH : 0), tot = o.unlock.c.reduce((a, b) => a + b, 0), pay = gain > 0 ? tot / gain : Infinity;
    return { gain, pay, o };
  }
  function unlockInfo(s, i) {
    const o = s.opts[i]; if (!o.unlock) return `<span class="mut">${T('bloqueada')}</span>`;
    const uc = unlockCalc(s, i);
    if (uc.prev) return `<span class="mut">${T('bloqueada (desbloqueia antes a anterior)')}</span>`;
    const { gain, pay } = uc;
    const cost = T('{0} · demora {1}', o.unlock.c.map((x, k) => RN[k] + ' ' + fmt(x)).join(', '), hm(o.unlock.dur));
    const dd = (pay / 24).toFixed(1);
    return `<span title="${esc(cost)}">${gain > 0 ? T('bloqueada · ganho +{0}/h, paga-se em {1}', fmt(gain), pay < 48 ? hm(pay * 3600) : T('{0} dias', LANG === 'pt' ? dd.replace('.', ',') : dd)) : T('bloqueada · ainda não compensa')}</span>`;
  }
  Object.assign(EN, {
    'Rendimento por hora': 'Income per hour', 'minas {0} + busca {1}': 'mines {0} + scavenging {1}',
    'Recurso que trava': 'Limiting resource', '{0}/h; o mais forte {1}/h': '{0}/h; strongest {1}/h',
    'População usada': 'Population used', '{0} livres': '{0} free',
    'Defesa em casa (geral / cavalaria)': 'Defence at home (general / cavalry)', 'muralha {0} · sem as tropas em busca': 'wall {0} · without troops out scavenging',
    'vizinhos{0}: mediana {1}{2}': 'neighbours{0}: median {1}{2}', ' ({0} no raio)': ' ({0} in radius)', ' · mais fortes {0}': ' · strongest {0}',
    'Pontos': 'Points', ' (+{0}/dia)': ' (+{0}/day)', 'Indicador': 'Indicator', 'Valor': 'Value'
  });
  // ---------- Separador Evolução (indicadores) ----------
  function scavPotential() {
    const s = get('d_scav', null); if (!s) return null;
    const now = Date.now(), all = {};
    only(['spear', 'sword', 'axe', 'archer', 'heavy', 'knight']).forEach(u => { all[u] = (s.home[u] || 0) + s.opts.reduce((a, o) => a + (o.ret && o.ret > now && o.units ? (o.units[u] || 0) : 0), 0); });
    const free = s.opts.map((o, i) => o.locked ? -1 : i).filter(i => i >= 0);
    const p = scavPlan(all, free, { d1: 0.45, d2: 1800, d3: 0.8001 }, 'max', 0);
    return p ? p.perH : 0;
  }
  function renderEvol() {
    const r = res(), p = prod().map(x => x * 3600), mines = p.reduce((a, b) => a + b, 0), sp = scavPotential(), now = Date.now();
    const s = get('d_scav', null), rw = get('rewards', null), rr = rw ? rw.r : [0, 0, 0];
    const rows = [];
    const add = (name, val, sev, tip, href) => rows.push(`<tr><td>${dot(sev)}${href ? `<a href="${href}">${name}</a>` : name}${tip ? `<br><span class="mut">${tip}</span>` : ''}</td><td style="text-align:right"><b>${val}</b></td></tr>`);
    // Economia
    const inc = mines + (sp || 0);
    add(T('Rendimento por hora'), fmt(inc), 'b', T('minas {0} + busca {1}', fmt(mines), sp == null ? '?' : fmt(sp)), link('overview'));

    const pk = p.indexOf(Math.min(...p)); add(T('Recurso que trava'), RN[pk], 'b', T('{0}/h; o mais forte {1}/h', fmt(p[pk]), fmt(Math.max(...p))), link('main'));
    const popPct = +V.pop_max > 0 ? +V.pop / +V.pop_max * 100 : 0; add(T('População usada'), Math.round(popPct) + '%', popPct > 95 ? 'r' : popPct > 85 ? 'y' : 'g', T('{0} livres', fmt(+V.pop_max - +V.pop)), link('farm'));
    // Defesa (tropas em casa)
    if (s) {
      const h = s.home, dg = Object.keys(DEF).reduce((a, u) => a + (h[u] || 0) * DEF[u][0], 0), dc = Object.keys(DEF).reduce((a, u) => a + (h[u] || 0) * DEF[u][1], 0);
      add(T('Defesa em casa (geral / cavalaria)'), fmt(dg) + ' / ' + fmt(dc), dg < 2000 ? 'r' : dg < 10000 ? 'y' : 'g', T('muralha {0} · sem as tropas em busca', +V.buildings.wall || 0), link('wall'));
      
      
    }
    // Pontos
    const pid = gd.player.id, hist = getG('tbp_pts_' + pid, []), pts = +gd.player.points;
    if (!hist.length || now - hist[hist.length - 1][0] > 3 * 3600000) { hist.push([now, pts]); while (hist.length > 40) hist.shift(); setG('tbp_pts_' + pid, hist); }
    const old = hist.find(x => now - x[0] >= 20 * 3600000 && now - x[0] <= 72 * 3600000);
    const day = old ? (pts - old[1]) / ((now - old[0]) / 86400000) : null;
    // Vizinhos: só jogadores (as bárbaras não entram). A média engana (muitos pequenos, poucos grandes):
    // mediana de todos no raio e os mais fortes. Mapas guardados por versões antigas só têm os 15 mais próximos
    const mp = get('map', null), ps = mp && isObj(mp.ptsStats) && isNum(mp.ptsStats.med) ? mp.ptsStats : null;
    const near15 = mp && Array.isArray(mp.players) ? mp.players.filter(x => isObj(x) && isNum(x.pts)) : [];
    const med = ps ? ps.med : near15.length ? (s => s[Math.floor((s.length - 1) / 2)])(near15.map(x => x.pts).sort((a, b) => a - b)) : null;
    const top = (ps && Array.isArray(ps.top) ? ps.top : [...near15].sort((a, b) => b.pts - a.pts).slice(0, 3)).filter(x => isObj(x) && isNum(x.pts));
    const vizTxt = med == null ? '' : T('vizinhos{0}: mediana {1}{2}', ps ? T(' ({0} no raio)', fmt(ps.n)) : '', fmt(Math.round(med)), top.length ? T(' · mais fortes {0}', top.map(x => esc(String(x.name || '?')) + ' ' + fmt(x.pts)).join(', ')) : '');
    add(T('Pontos'), fmt(pts) + (day != null ? T(' (+{0}/dia)', fmt(day)) : ''), med && pts < med * 0.5 ? 'y' : top.length && top[0].pts > pts * 5 ? 'y' : 'g', vizTxt, link('ranking'));
    return `<table class="vis tbp-ev"><tr><th>${T('Indicador')}</th><th style="text-align:right">${T('Valor')}</th></tr>${rows.join('')}</table>` + renderLoot() + renderNobre();
  }

  Object.assign(EN, {
    'Unidade': 'Unit', 'Em casa': 'At home', 'Busca': 'Scavenge', 'Fora': 'Away', 'Total': 'Total', 'Busca minuciosa': 'Scavenging',
    'a desbloquear, pronta em {0}': 'unlocking, ready in {0}', 'volta em {0} <span class="mut">({1})</span>': 'back in {0} <span class="mut">({1})</span>', 'livre': 'free'
  });
  // ---------- Separador Tropas ----------
  function renderTropas() {
    const s = get('d_scav', null), now = Date.now();
    const units = only(['spear', 'sword', 'axe', 'archer', 'spy', 'light', 'marcher', 'heavy', 'knight']);
    const inScav = u => s ? s.opts.reduce((a, o) => a + (o.ret && o.ret > now && o.units ? (o.units[u] || 0) : 0), 0) : 0;
    let h = `<table class="vis"><tr><th><a href="${link('place')}&mode=units">${T('Unidade')}</a></th><th>${T('Em casa')}</th><th>${T('Busca')}</th><th>${T('Fora')}</th><th>${T('Total')}</th></tr>`;
    units.forEach(u => { const home = s ? s.home[u] || 0 : null, tot = unitTot(u), b = inScav(u); if (!tot && !home && !b) return; const fora = tot != null && home != null ? Math.max(0, tot - home - b) : null; h += `<tr><td><a href="${link(U[u][4])}">${uImg(u)} ${uName(u)}</a></td><td>${home == null ? '?' : fmt(home)}</td><td>${fmt(b)}</td><td>${fora == null ? '?' : fmt(fora)}</td><td>${tot == null ? '?' : fmt(tot)}</td></tr>`; });
    h += '</table>';
    if (s) h += `<table class="vis"><tr><th colspan="2"><a href="${link('place')}&mode=scavenge">${T('Busca minuciosa')}</a></th></tr>` + s.opts.map((o, i) => `<tr><td><b>${i + 1}</b> <span class="mut">${LF[i] * 100}%</span></td><td>${o.locked ? (o.unlockT && o.unlockT > now ? T('a desbloquear, pronta em {0}', cd(o.unlockT)) : unlockInfo(s, i)) : o.ret && o.ret > now ? T('volta em {0} <span class="mut">({1})</span>', cd(o.ret), clock(o.ret)) : '<span class="warn">' + T('livre') + '</span>'}</td></tr>`).join('') + '</table>';
    return h;
  }

  Object.assign(EN, {
    'Raio': 'Radius', 'campos': 'fields', 'Reanalisar': 'Rescan', 'Analisar': 'Scan', 'Ainda sem análise.': 'No scan yet.',
    'Bárbaras': 'Barbarians', 'Quantas': 'How many', 'Pontos médios': 'Average points', 'até {0} campos': 'up to {0} fields',
    'Jogador': 'Player', 'Pontos': 'Points', 'Dist.': 'Dist.', 'Estado': 'Status', 'Inativo?': 'Inactive?', 'Ameaça': 'Threat', 'Mais fraco': 'Weaker',
    'Tribos ({0} jogadores no raio)': 'Tribes ({0} players in radius)', '{0} jogadores': '{0} players', '{0} pts': '{0} pts', 'Nenhuma tribo no raio.': 'No tribe in radius.'
  });
  // ---------- Separador Mapa ----------
  function renderMapa() {
    const m = get('map', null);
    let h = `<div>${T('Raio')} <input type="number" id="tbp-mr" value="${m ? m.R : 15}" min="5" max="30" style="width:46px"> ${T('campos')} <button class="btn" id="tbp-mgo">${m ? T('Reanalisar') : T('Analisar')}</button></div>`;
    if (!m) return h + '<p class="mut">' + T('Ainda sem análise.') + '</p>';
    if (m.ring.length) h += `<table class="vis"><tr><th><a href="${link('map')}">${T('Bárbaras')}</a></th><th>${T('Quantas')}</th><th>${T('Pontos médios')}</th></tr>${m.ring.map(r => `<tr><td>${T('até {0} campos', r[0])}</td><td>${r[1]}</td><td>${fmt(r[2])}</td></tr>`).join('')}</table>`;
    if (m.players.length) h += `<table class="vis"><tr><th>${T('Jogador')}</th><th>${T('Pontos')}</th><th>${T('Dist.')}</th><th>${T('Estado')}</th></tr>${m.players.map(p => {
      const st = p.grow === 0 ? '<span class="ok">' + T('Inativo?') + '</span>' : p.pts >= Math.max(3 * m.myPts, 3000) && p.d <= 15 ? '<span class="warn">' + T('Ameaça') + '</span>' : p.pts < m.myPts / 2 ? '<span class="mut">' + T('Mais fraco') + '</span>' : '';
      return `<tr><td><a href="${link('info_player')}&id=${p.id}">${esc(p.name)}</a>${p.tag ? ' <span class="mut">[' + esc(p.tag) + ']</span>' : ''}</td><td>${fmt(p.pts)}${p.grow ? ' <span class="mut">+' + fmt(p.grow) + '</span>' : ''}</td><td><a href="${link('map')}&x=${p.x}&y=${p.y}">${p.d.toFixed(1)}</a></td><td>${st}</td></tr>`;
    }).join('')}</table>`;
    if (m.tribes.length) h += `<table class="vis"><tr><th colspan="3">${T('Tribos ({0} jogadores no raio)', m.nPlayers)}</th></tr>${m.tribes.length ? m.tribes.map(t => `<tr><td><a href="${link('info_ally')}&id=${esc(t.id)}">[${esc(t.tag)}]</a></td><td>${T('{0} jogadores', t.n)}</td><td>${T('{0} pts', fmt(t.pts))}</td></tr>`).join('') : '<tr><td class="mut">' + T('Nenhuma tribo no raio.') + '</td></tr>'}</table>`;
    return h;
  }

  // ---------- Separador Plano ----------
  Object.assign(EN, {
    'recursos prontos': 'resources ready',
    'dá já com recompensas': 'possible now with rewards',
    'faltam {0}': '{0} to go',
    'Agora o nível {0}: ': 'Now level {0}: ',
    '(maior do que o armazém)': '(larger than the warehouse)',
    'Principal': 'HQ',
    'tens {0}': 'you have {0}',
    ' + {0} em recrutamento': ' + {0} in recruitment',
    'Recrutar': 'Recruit',
    'Marcar como feito': 'Mark as done',
    'na fila': 'queued',
    'Plano · {0} de {1} feitos': 'Plan · {0} of {1} done',
    'Plano cumprido. Pede o próximo.': 'Plan complete. Ask for the next one.',
    'Sem plano. Cola o JSON abaixo.': 'No plan. Paste the JSON below.',
    'Seguintes ({0})': 'Next ({0})',
    'Feitos ({0})': 'Done ({0})',
    'Plano em JSON': 'Plan as JSON',
    'Guardar plano': 'Save plan',
    'Limpar marcas': 'Clear marks',
    'Perfis de aldeia': 'Village profiles',
    '(o teu plano atual)': '(your current plan)',
    'Torre de vigia': 'Watchtower',
    'nível {0}': 'level {0}',
    'não': 'no',
    'Igreja': 'Church',
    'Aldeia inicial ({0})': 'Starting village ({0})',
    'Estátua e paladino': 'Statue and paladin',
    'primeira igreja': 'first church',
    '<b>{0} passos</b> a partir do que a aldeia já tem.': '<b>{0} steps</b> from what the village already has.',
    'No fim: {0}.': 'At the end: {0}.',
    'nenhuma': 'none',
    'Tropas: {0} · população {1} de {2}.': 'Troops: {0} · population {1} of {2}.',
    'Substituir o plano por este': 'Replace the plan with this one',
    'Usar este plano': 'Use this plan',
    'O que este mundo tem': 'What this world has'
  });
  // Uma só lista: o passo seguinte aparece destacado com o que falta e o botão para o fazer
  function renderPlano() {
    const steps = plan.steps || [], stats = steps.map(status), ni = stats.findIndex(x => x === 'falta');
    let detail = '';
    if (ni >= 0) {
      const s0 = steps[ni];
      if (s0.t === 'build') {
        const nb = nextBuildCost();
        if (nb) {
          const r = res(), e = etaFor(nb.c), rw = get('rewards', null), rr = rw ? rw.r : [0, 0, 0];
          const e2 = Math.max(0, ...nb.c.map((x, k) => (x - r[k] - rr[k]) / (prod()[k] || 1e-9)));
          const st = e <= 0 ? `<span class="ok">${T('recursos prontos')}</span>` : e2 <= 0 ? `<span class="ok">${T('dá já com recompensas')}</span>` : T('faltam {0}', cd(Date.now() + e * 1000));
          detail = `<div class="tbp-next">${nb.L < s0.lvl ? T('Agora o nível {0}: ', nb.L) : ''}${nb.c.map((x, k) => rIco(k) + fmt(x)).join(' ')} · ${st}${nb.c.some(x => x > +V.storage_max) ? ` <span class="warn">${T('(maior do que o armazém)')}</span>` : ''} <a class="btn" href="${link('main')}">${T('Principal')}</a></div>`;
          if (screen === 'main') { const row = document.getElementById('main_buildrow_' + s0.b); if (row) row.classList.add('tbp-buildhl'); }
        }
      } else if (s0.t === 'unit') detail = `<div class="tbp-next">${T('tens {0}', fmt(unitTot(s0.u) || 0))}${unitQ(s0.u) ? T(' + {0} em recrutamento', fmt(unitQ(s0.u))) : ''} <a class="btn" href="${link('train')}">${T('Recrutar')}</a></div>`;
      else detail = `<div class="tbp-next"><button class="btn" id="tbp-done">${T('Marcar como feito')}</button></div>`;
    }
    const stepRow = (s, i) => `<tr data-i="${i}"${i === ni ? ' class="tbp-cur"' : ''}><td>${dot(stats[i] === 'feito' ? 'g' : stats[i] === 'fila' ? 'y' : 'b')}<span style="${stats[i] === 'feito' ? 'text-decoration:line-through;color:#8a7a5c' : ''}">${esc(label(s))}</span>${stats[i] === 'fila' ? ` <span class="mut">${T('na fila')}</span>` : ''}${i === ni ? detail : ''}</td></tr>`;
    const doneI = steps.map((s, i) => i).filter(i => stats[i] === 'feito'), todoI = steps.map((s, i) => i).filter(i => stats[i] !== 'feito');
    let h = `<table class="vis"><tr><th>${T('Plano · {0} de {1} feitos', doneI.length, steps.length)}</th></tr>${todoI.slice(0, 15).map(i => stepRow(steps[i], i)).join('') || `<tr><td class="${steps.length ? 'ok' : 'mut'}">${steps.length ? T('Plano cumprido. Pede o próximo.') : T('Sem plano. Cola o JSON abaixo.')}</td></tr>`}</table>`;
    if (todoI.length > 15) h += `<details><summary class="mut">${T('Seguintes ({0})', todoI.length - 15)}</summary><table class="vis">${todoI.slice(15).map(i => stepRow(steps[i], i)).join('')}</table></details>`;
    if (doneI.length) h += `<details><summary class="mut">${T('Feitos ({0})', doneI.length)}</summary><table class="vis">${doneI.map(i => stepRow(steps[i], i)).join('')}</table></details>`;
    h += renderPerfis();
    h += `<details><summary class="mut">${T('Plano em JSON')}</summary><textarea id="tbp-json">${esc(JSON.stringify(plan, null, 1))}</textarea><button class="btn" id="tbp-save">${T('Guardar plano')}</button><button class="btn" id="tbp-reset">${T('Limpar marcas')}</button></details>`;
    return h;
  }


  // ---------- Perfis: gerar o plano desta aldeia para o mundo onde está ----------
  const profUI = { k: null, t: null, c: 0, f: null };
  const curUnits = () => { const o = {}; allU().forEach(u => { const t = unitTot(u); if (t != null || unitQ(u)) o[u] = (t || 0) + unitQ(u); }); return o; };
  function profOpts() {
    if (!profUI.k) profUI.k = PROF[plan.profile] ? plan.profile : +V.buildings.snob > 0 ? 'nobre' : WORLD.speed >= 50 ? 'speed' : 'inicio'; // ronda speed: o perfil Speed por omissão
    return { from: V.buildings, units: curUnits(), tower: profUI.t, church: profUI.c, first: profUI.f };
  }
  function renderPerfis() {
    const o = profOpts(), k = profUI.k, P = PROF[k], g = genPlan(k, o), S = g.sum;
    const sel = (id, opts, v) => `<select id="${id}">${opts.map(([x, n]) => `<option value="${x}"${String(x) === String(v) ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
    const bl = ['main', 'barracks', 'stable', 'garage', 'smith', 'market', 'wall', 'watchtower', 'church', 'snob', 'wood', 'stone', 'iron', 'farm', 'storage'].filter(b => S.lv[b] > 0 && bOk(b)).map(b => bName(b) + ' ' + S.lv[b]).join(', ');
    const ar = Object.entries(S.army).filter(([u, n]) => n > 0 && U[u]).map(([u, n]) => fmt(n) + ' ' + uName(u).toLowerCase()).join(', ');
    let h = `<details><summary><b>${T('Perfis de aldeia')}</b></summary><table class="vis"><tr><td>`;
    h += `<div>${sel('tbp-pk', Object.entries(PROF).map(([x, p]) => [x, T(p.n)]), k)}${plan.profile === k ? ` <span class="mut">${T('(o teu plano atual)')}</span>` : ''}</div><p class="mut">${esc(T(P.d))}</p>`;
    if (bOk('watchtower')) h += `<div>${T('Torre de vigia')} ${sel('tbp-pt', [0, 1, 3, 5, 10, 15, 20].filter(x => x <= bMax('watchtower')).map(x => [x, x ? T('nível {0}', x) : T('não')]), S.tower)}</div>`;
    if (WORLD.church) h += `<div>${T('Igreja')} ${sel('tbp-pc', [0, 1, 2, 3].filter(x => x <= bMax('church')).map(x => [x, x ? T('nível {0}', x) : T('não')]), S.church)}</div>`;
    if (HAS('knight') || WORLD.church) h += `<div><label><input type="checkbox" id="tbp-pf"${S.first ? ' checked' : ''}> ${T('Aldeia inicial ({0})', [HAS('knight') ? T('Estátua e paladino') : '', WORLD.church ? T('primeira igreja') : ''].filter(Boolean).join(', '))}</label></div>`;
    h += `<div style="margin-top:4px">${T('<b>{0} passos</b> a partir do que a aldeia já tem.', g.steps.length)}</div>`;
    h += `<div class="mut">${T('No fim: {0}.', esc(bl))}</div><div class="mut">${T('Tropas: {0} · população {1} de {2}.', esc(ar || T('nenhuma')), fmt(S.pop), fmt(S.cap))}</div>`;
    h += `<button class="btn" id="tbp-puse" type="button">${(plan.steps || []).length ? T('Substituir o plano por este') : T('Usar este plano')}</button></td></tr></table>`;
    h += `<details><summary class="mut">${T('O que este mundo tem')}</summary><ul style="margin:4px 0;padding-left:16px">${worldNotes().map(x => `<li>${x}</li>`).join('')}</ul></details></details>`;
    return h;
  }
  Object.assign(EN, {
    'último toque: {0} ms depois': 'last tap: {0} ms late', 'último toque: {0} ms antes': 'last tap: {0} ms early', 'Botão abre antes (ms)': 'Button opens early (ms)', 'para dar tempo a tocares': 'to give you time to tap',
    'Na página de confirmação (ou de cancelar) aparece um botão com a contagem: fica verde quando é para tocar.': 'On the confirmation (or cancel) page there is a button with the countdown: it turns green when it is time to tap.',
    'Tropas': 'Troops', 'Abrir a Praça preenchida': 'Open the rally point filled in', 'Abrir os meus comandos': 'Open my commands', 'Avisa 2 minutos e 30 segundos antes, com o jogo aberto. O último clique é sempre teu.': 'Warns 2 minutes and 30 seconds before, with the game open. The last click is always yours.',
    'Para o comando que vais cancelar, usa o destino e as tropas de cima.': 'For the command you are going to cancel, use the target and troops above.',
    'Hora de envio': 'Send time', 'Origem': 'Origin', 'Destino': 'Target', 'Unidade mais lenta': 'Slowest unit', 'Chegada': 'Arrival', 'Ajuste (ms)': 'Offset (ms)',
    'o teu atraso': 'your latency', 'Calcular e contar': 'Calculate and count down', 'Parar': 'Stop', 'Destino no mapa': 'Target on map',
    'Snipe por cancelamento': 'Snipe by cancelling', 'Voltar a casa às': 'Back home at', 'ex.: logo antes do nobre': 'e.g. just before the nobleman',
    'Saída do teu comando': 'Your command departure', 'da página do comando': 'from the command page', 'Calcular e contar até cancelar': 'Calculate and count down to cancel',
    'Lealdade': 'Loyalty', 'Lealdade atual': 'Current loyalty', 'daqui a': 'in'
  });
  // ---------- Separador Envio ----------
  function renderEnvio() {
    const sv = Object.assign({ from: own.join('|'), to: '', unit: 'light', lat: 0 }, getG('tbp_sendcfg', {})); if (!sv.from) sv.from = own.join('|'); if (!sv.to) sv.to = '';
    const t = new Date(), dstr = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
    return `<table class="vis"><tr><th colspan="2">${T('Hora de envio')}</th></tr>
<tr><td>${T('Origem')}</td><td><input type="text" id="tbp-sf" value="${esc(sv.from)}" style="width:80px"></td></tr>
<tr><td>${T('Destino')}</td><td><input type="text" id="tbp-st" value="${esc(sv.to)}" placeholder="123|456" style="width:80px"></td></tr>
<tr><td>${T('Unidade mais lenta')}</td><td><select id="tbp-su">${Object.entries(SPD).map(([k, v]) => `<option value="${k}" ${k === sv.unit ? 'selected' : ''}>${T(v[0])}</option>`).join('')}</select></td></tr>
<tr><td>${T('Tropas')}</td><td>${allU().map(u => `<label style="display:inline-block;margin:1px 4px 1px 0;white-space:nowrap"><img src="/graphic/unit/unit_${u}.webp" alt="${uName(u)}" title="${uName(u)}" style="width:18px;height:18px;vertical-align:middle"> <input type="number" min="0" class="tbp-stu" data-u="${u}" value="${+(sv.tr || {})[u] || ''}" style="width:48px"></label>`).join('')}</td></tr>
<tr><td>${T('Chegada')}</td><td><input type="date" id="tbp-sd" value="${dstr}"> <input type="text" id="tbp-sh" placeholder="hh:mm:ss.mmm" autocomplete="off" value="${esc(sv.time || '')}" style="width:110px"></td></tr>
<tr><td>${T('Ajuste (ms)')}</td><td><input type="number" id="tbp-sl" value="${+sv.lat || 0}" style="width:60px"> <span class="mut">${T('o teu atraso')}${getG('tbp_late', null) ? ' · ' + T(getG('tbp_late', null).ms < 0 ? 'último toque: {0} ms antes' : 'último toque: {0} ms depois', Math.abs(getG('tbp_late', null).ms)) : ''}</span></td></tr>
<tr><td>${T('Botão abre antes (ms)')}</td><td><input type="number" id="tbp-sadv" min="0" max="2000" step="50" value="${isNum(sv.adv) ? sv.adv : 250}" style="width:60px"> <span class="mut">${T('para dar tempo a tocares')}</span></td></tr>
<tr><td colspan="2"><button class="btn" id="tbp-sgo">${T('Calcular e contar')}</button><button class="btn" id="tbp-sx">${T('Parar')}</button>${coordsIn(sv.to)[0] ? ` <a href="${link('map')}&x=${coordsIn(sv.to)[0][0]}&y=${coordsIn(sv.to)[0][1]}">${T('Destino no mapa')}</a>` : ''} <a class="btn" id="tbp-sfill" href="${link('place')}">${T('Abrir a Praça preenchida')}</a><div class="mut">${T('Avisa 2 minutos e 30 segundos antes, com o jogo aberto. O último clique é sempre teu.')} ${T('Na página de confirmação (ou de cancelar) aparece um botão com a contagem: fica verde quando é para tocar.')}</div></td></tr></table>
<details><summary><b>${T('Snipe por cancelamento')}</b></summary><table class="vis">
<tr><td>${T('Voltar a casa às')}</td><td><input type="text" id="tbp-cr" placeholder="hh:mm:ss.mmm" autocomplete="off" value="${esc(sv.cr || '')}" style="width:110px"> <span class="mut">${T('ex.: logo antes do nobre')}</span></td></tr>
<tr><td>${T('Saída do teu comando')}</td><td><input type="text" id="tbp-c0" placeholder="hh:mm:ss.mmm" autocomplete="off" value="${esc(sv.c0 || '')}" style="width:110px"> <span class="mut">${T('da página do comando')}</span></td></tr>
<tr><td colspan="2" id="tbp-cout" class="mut"></td></tr>
<tr><td colspan="2"><button class="btn" id="tbp-cgo">${T('Calcular e contar até cancelar')}</button> <a class="btn" href="${link('place')}">${T('Abrir os meus comandos')}</a><div class="mut">${T('Para o comando que vais cancelar, usa o destino e as tropas de cima.')}</div></td></tr></table></details>
<details><summary><b>${T('Lealdade')}</b></summary><table class="vis">
<tr><td>${T('Lealdade atual')}</td><td><input type="number" id="tbp-ll" min="0" max="100" value="${+sv.ll || 100}" style="width:50px"> ${T('daqui a')} <input type="number" id="tbp-lh" min="0" step="0.5" value="${+sv.lh || 0}" style="width:50px"> h</td></tr>
<tr><td colspan="2" id="tbp-lout"></td></tr></table></details>
`;
  }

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

  // ================= Separador Conta (várias aldeias) =================
  Object.assign(EN, {
    'Chega no bónus noturno: a defesa de um jogador conta x{0}. Muda a hora se puderes.': 'Lands in the night bonus: a player\'s defence counts x{0}. Change the time if you can.',
    'ataques': 'attacks',
    '1.º às {0}': '1st at {0}',
    'comboio': 'train',
    'População cheia': 'Farm full',
    'Armazém cheio': 'Warehouse full',
    'Armazém enche às {0}': 'Warehouse fills at {0}',
    'Enche de noite, às {0}': 'Fills overnight, at {0}',
    'Obras paradas': 'Construction stopped',
    'Recrutamento parado': 'Recruitment stopped',
    'Ataque com aríetes': 'Attack with rams',
    'Nobres': 'Noblemen',
    'Cavalaria': 'Cavalry',
    'Apoio': 'Support',
    'A vista da conta usa as Visualizações da Conta Premium, que não está ativa.': 'The account view uses the Premium Account overviews, which are not active.',
    'Com uma só aldeia, tudo o que interessa está no Resumo. Esta vista enche-se quando tiveres a segunda.': 'With a single village, everything that matters is in the Summary. This view fills up once you have a second one.',
    'Ainda não li as Visualizações. Carrega em Atualizar.': 'I have not read the overviews yet. Press Refresh.',
    '{0} aldeias · lido há {1}': '{0} villages · read {1} ago',
    '{0} não lidos': '{0} not read',
    'edifícios': 'buildings',
    'tropas': 'troops',
    ' e ': ' and ',
    'Precisam de ti': 'Need you',
    'Seguinte': 'Next',
    'Nenhuma aldeia precisa de ti agora.': 'No village needs you right now.',
    'Apoio a enviar': 'Support to send',
    '{0} ataque(s), 1.º às {1}': '{0} attack(s), 1st at {1}',
    'sai até {0}': 'leave by {0}',
    'Nenhuma aldeia tua chega a tempo com defesa.': 'None of your villages can arrive in time with defence.',
    'Recursos entre aldeias': 'Resources between villages',
    '{0} campos': '{0} fields',
    'No mercado da aldeia de origem, o Atalaia preenche as quantidades.': 'In the source village\'s market, Atalaia fills in the amounts.',
    'Nada a enviar: nenhuma aldeia tem excedente para as que precisam.': 'Nothing to send: no village has a surplus for those that need it.',
    'Operação': 'Operation',
    'Alvo': 'Target',
    'chega': 'arrives',
    'Calcular': 'Calculate',
    'Limpar': 'Clear',
    'sai às <b>{0}</b>': 'leaves at <b>{0}</b>',
    'faltam ': 'in ',
    'já passou': 'already passed',
    'Nenhuma aldeia tem estas tropas em casa.': 'No village has these troops at home.',
    'Funções das aldeias': 'Village roles',
    'pts': 'pts',
    '(sugerida)': '(suggested)',
    'Substituir plano': 'Replace plan',
    'Criar plano': 'Create plan',
    'Sugestão: a de mais pontos cunha, as mais afastadas do centro defendem, as outras atacam.': 'Suggestion: the one with most points mints, those furthest from the centre defend, the rest attack.'
  });
  // Funções das aldeias = perfis (33-perfis.js). As chaves antigas (off, def, coin, apoio) continuam válidas.
  const ROLES = Object.fromEntries(Object.entries(PROF).map(([k, p]) => [k, T(p.n)]));
  function roleTemplate(role, v) {
    const p = genPlan(role, v ? { from: isObj(v.L) ? v.L : {}, units: isObj(v.total) ? v.total : isObj(v.own) ? v.own : {} } : {});
    return p ? { profile: role, steps: p.steps } : null;
  }
  // Função sugerida: a aldeia com mais pontos cunha; as mais afastadas do centro da conta são fronteira (defesa); o resto ataca
  function suggestRoles(vs) {
    const out = {}; if (vs.length < 2) return out;
    const cx = vs.reduce((a, v) => a + v.x, 0) / vs.length, cy = vs.reduce((a, v) => a + v.y, 0) / vs.length;
    const byD = vs.slice().sort((a, b) => dist([b.x, b.y], [cx, cy]) - dist([a.x, a.y], [cx, cy])), top = vs.slice().sort((a, b) => (b.pts || 0) - (a.pts || 0))[0];
    const nDef = Math.max(1, Math.round(vs.length / 3));
    const coinSet = Object.values(getG('tbp_roles', {})).includes('coin');
    vs.forEach(v => { out[v.id] = v === top && !coinSet ? 'coin' : byD.indexOf(v) < nDef ? 'def' : 'off'; });
    return out;
  }
  const accList = () => { const a = accData(); return a ? Object.values(a.v) : []; };
  function roleOf(id) { const r = getG('tbp_roles', {}); if (r[id] && ROLES[r[id]]) return r[id]; return suggestRoles(accList())[id] || ''; }
  // Estado estimado de uma aldeia agora: recursos lidos + produção das minas desde a leitura
  function accNow(v, t) {
    const p = v.L ? ['wood', 'stone', 'iron'].map(k => prodH(v.L[k] || 0) / 3600) : null, age = (Date.now() - t) / 1000;
    const r = v.r ? v.r.map((x, k) => Math.min(v.cap || Infinity, x + (p ? p[k] * age : 0))) : null;
    return { p, r };
  }
  // Triagem: uma linha por aldeia que precisa de ti, pela ordem de urgência
  function triage() {
    const a = accData(); if (!a) return null;
    const now = Date.now(), sit = situation(), inc = sit.all || [], w = wakeWindow(), out = [];
    Object.values(a.v).forEach(v => {
      const { p, r } = accNow(v, a.t), why = [];
      const add = (sev, txt, sc, end) => why.push({ sev, txt, sc, end: end || Infinity });
      const iv = inc.filter(x => x.to && sameXY(x.to, [v.x, v.y]));
      if (iv.length) { const real = iv.filter(x => x.lvl >= 2), tr = Math.max(0, ...iv.map(x => iv.filter(y => x.from && y.from && sameXY(x.from, y.from) && Math.abs(y.end - x.end) <= 1000).length)); add(real.length ? 0 : 1, `${iv.length} <img src="${IMG}unit/att.png" alt="${T('ataques')}" class="tbp-att"> ${T('1.º às {0}', clock(iv[0].end))}${tr > 1 ? ` · <b class="warn">${T('comboio')}</b>` : ''}`, 'overview_villages&mode=incomings&subtype=attacks', iv[0].end); }
      if (v.pop && v.pop[1] && v.pop[0] >= v.pop[1] * 0.97 && (!v.L || (v.L.farm || 0) < (B.farm[3] || 30))) add(1, T('População cheia'), 'main');
      if (r && v.cap && p) {
        const fill = Math.min(...r.map((x, k) => (v.cap - x) / (p[k] || 1e-9)));
        if (fill <= 60) add(1, T('Armazém cheio'), 'main');
        else if (fill < 7200) add(1, T('Armazém enche às {0}', clock(now + fill * 1000)), 'main', now + fill * 1000);
        else if (!w.inside && w.tS - now < 90 * 60000 && fill < w.sec) add(2, T('Enche de noite, às {0}', clock(now + fill * 1000)), 'main', now + fill * 1000);
      }
      if (v.qB === false) add(1, T('Obras paradas'), 'main');
      if (v.qR === false && /^(off|def)$/.test(roleOf(v.id))) add(2, T('Recrutamento parado'), 'train');
      if (!why.length) return;
      why.sort((x, y) => x.sev - y.sev || x.end - y.end);
      out.push({ v, sev: why[0].sev, end: why[0].end, why, href: 'game.php?village=' + v.id + '&screen=' + why[0].sc });
    });
    return out.sort((x, y) => x.sev - y.sev || x.end - y.end);
  }
  // A seguinte da lista, sem contar com a aldeia onde estás
  const nextVillage = rows => (rows || []).find(r => +r.v.id !== +vid) || null;
  // Envios de recursos entre aldeias tuas: das que sobram (acima de 60% do armazém) para a cunhagem e para as pequenas
  function transfers() {
    const a = accData(); if (!a) return [];
    const vs = Object.values(a.v).map(v => Object.assign({}, v, accNow(v, a.t))).filter(v => v.r && v.cap);
    if (vs.length < 2) return [];
    const pts = vs.map(v => v.pts || 0).sort((x, y) => x - y), med = pts[Math.floor(pts.length / 2)];
    const recv = vs.filter(v => roleOf(v.id) === 'coin' || (v.pts || 0) < med * 0.6).map(v => ({ v, need: v.r.map(x => Math.max(0, Math.round(v.cap * (roleOf(v.id) === 'coin' ? 0.9 : 0.6) - x))) }))
      .filter(x => x.need.some(n => n >= 1000)).sort((x, y) => (roleOf(y.v.id) === 'coin') - (roleOf(x.v.id) === 'coin') || y.need.reduce((s, n) => s + n, 0) - x.need.reduce((s, n) => s + n, 0));
    const don = vs.filter(v => roleOf(v.id) !== 'coin').map(v => ({ v, sur: v.r.map(x => Math.max(0, Math.floor(x - v.cap * 0.6))), cap: v.mer ? v.mer[0] * 1000 : 0 }));
    const plan = [];
    recv.forEach(rc => {
      don.filter(d => d.v.id !== rc.v.id && d.cap >= 1000).sort((x, y) => dist([x.v.x, x.v.y], [rc.v.x, rc.v.y]) - dist([y.v.x, y.v.y], [rc.v.x, rc.v.y])).forEach(d => {
        if (!rc.need.some(n => n >= 500)) return;
        const amt = [0, 0, 0]; let room = d.cap;
        [0, 1, 2].sort((i, j) => rc.need[j] - rc.need[i]).forEach(k => { const n = Math.floor(Math.min(rc.need[k], d.sur[k], room) / 100) * 100; if (n > 0) { amt[k] = n; room -= n; } });
        const tot = amt.reduce((s, x) => s + x, 0); if (tot < 1000) return;
        amt.forEach((n, k) => { rc.need[k] -= n; d.sur[k] -= n; }); d.cap -= Math.ceil(tot / 1000) * 1000;
        plan.push({ from: d.v.id, to: rc.v.id, fromN: d.v.name, toN: rc.v.name, tx: rc.v.x, ty: rc.v.y, a: amt, d: +dist([d.v.x, d.v.y], [rc.v.x, rc.v.y]).toFixed(1) });
      });
    });
    return plan;
  }
  // Apoio: para cada ataque provável, que aldeias tuas chegam a tempo com defesa (pela unidade mais lenta que levam)
  function supportPlan(sit) {
    const a = accData(); if (!a) return [];
    const now = Date.now(), byT = {};
    (sit.all || []).filter(x => x.lvl >= 2 && x.to && x.end > now).forEach(x => { const k = x.to.join('|'); (byT[k] = byT[k] || []).push(x); });
    return Object.entries(byT).map(([k, xs]) => {
      const to = k.split('|').map(Number), tv = Object.values(a.v).find(v => sameXY([v.x, v.y], to)), first = Math.min(...xs.map(x => x.end));
      const helpers = Object.values(a.v).filter(v => v !== tv && v.own).map(v => {
        const us = defU().filter(u => (v.own[u] || 0) > 0 && u !== 'knight'); if (!us.length) return null;
        const spd = Math.max(...us.map(u => (SPD[u] || SPD.sword)[1])), t = dist([v.x, v.y], to) * spd * 60000, leave = first - t;
        return leave > now + 20000 ? { v, us, leave, t } : null;
      }).filter(Boolean).sort((x, y) => y.leave - x.leave).slice(0, 4);
      return { to, tv, n: xs.length, first, helpers };
    }).sort((x, y) => x.first - y.first);
  }
  const OPK = { ataque: [T('Ataque com aríetes'), 'ram', u => (u.ram || 0) > 0 || (u.axe || 0) >= 500], nobre: [T('Nobres'), 'snob', u => (u.snob || 0) > 0], rapido: [T('Cavalaria'), 'light', u => (u.light || 0) >= 100], apoio: [T('Apoio'), 'sword', u => defU().some(x => (u[x] || 0) >= 100)] };
  // Operação: hora de saída de cada aldeia para chegar ao alvo à hora marcada, pela unidade mais lenta do tipo
  function opPlan(op) {
    const a = accData(), list = a ? Object.values(a.v) : [];
    const k = OPK[op.kind] || OPK.ataque, sp = (SPD[k[1]] || SPD.ram)[1];
    return list.filter(v => v.own && k[2](v.own)).map(v => { const t = dist([v.x, v.y], [op.x, op.y]) * sp * 60000; return { v, t, leave: op.arr - t }; }).filter(x => x.t > 0).sort((x, y) => x.leave - y.leave);
  }
  const vlink = (id, sc) => 'game.php?village=' + id + '&screen=' + sc;
  function renderConta() {
    const a = accData();
    if (!a) {
      const n = +(gd.player.villages || 1);
      return `<p class="mut">${!premium() ? T('A vista da conta usa as Visualizações da Conta Premium, que não está ativa.') : n < 2 ? T('Com uma só aldeia, tudo o que interessa está no Resumo. Esta vista enche-se quando tiveres a segunda.') : T('Ainda não li as Visualizações. Carrega em Atualizar.')}</p>`;
    }
    const now = Date.now(), vs = Object.values(a.v), rows = triage() || [], nx = nextVillage(rows), sit = situation();
    let h = `<p class="mut">${T('{0} aldeias · lido há {1}', vs.length, hm((now - a.t) / 1000).replace(/:\d\d$/, ''))}${a.ok && (!a.ok.builds || !a.ok.units) ? ' · <span class="warn">' + T('{0} não lidos', [!a.ok.builds && T('edifícios'), !a.ok.units && T('tropas')].filter(Boolean).join(T(' e '))) + '</span>' : ''}</p>`;
    // 1. Triagem
    h += `<table class="vis"><tr><th>${T('Precisam de ti')}${nx ? ` <a class="btn" href="${nx.href}">${T('Seguinte')}</a>` : ''}</th></tr>${rows.length ? rows.slice(0, 25).map(r => `<tr${+r.v.id === +vid ? ' class="tbp-cur"' : ''}><td><a href="${r.href}">${dot(r.sev === 0 ? 'r' : r.sev === 1 ? 'y' : 'b')}<b>${esc(r.v.name)}</b> ${r.v.x}|${r.v.y}</a><div class="mut">${r.why.map(x => x.txt).join(' · ')}</div></td></tr>`).join('') : `<tr><td class="ok">${T('Nenhuma aldeia precisa de ti agora.')}</td></tr>`}</table>`;
    // 2. Apoio
    const sp = supportPlan(sit);
    if (sp.length) h += `<table class="vis"><tr><th>${T('Apoio a enviar')}</th></tr>${sp.map(s => `<tr><td><b>${s.tv ? esc(s.tv.name) : ''} ${s.to.join('|')}</b> <span class="mut">${T('{0} ataque(s), 1.º às {1}', s.n, clock(s.first))}</span>${s.helpers.length ? s.helpers.map(x => `<div><a href="${vlink(x.v.id, 'place')}${s.tv ? '&target=' + s.tv.id : ''}">${esc(x.v.name)}</a> ${x.us.map(u => uImg(u) + ' ' + fmt(x.v.own[u])).join(' ')} <span class="mut">${T('sai até {0}', clock(x.leave))}</span></div>`).join('') : `<div class="warn">${T('Nenhuma aldeia tua chega a tempo com defesa.')}</div>`}</td></tr>`).join('')}</table>`;
    // 3. Recursos
    const tr = transfers(); setG('acc_tr', tr);
    h += `<details><summary><b>${T('Recursos entre aldeias')}</b></summary>${tr.length ? `<table class="vis">${tr.map(t => `<tr><td><a href="${vlink(t.from, 'market')}&mode=send&target=${t.to}">${esc(t.fromN)} → ${esc(t.toN)}</a> <span class="mut">${T('{0} campos', t.d)}</span><div>${t.a.map((n, k) => n ? rIco(k) + fmt(n) : '').join(' ')}</div></td></tr>`).join('')}</table><p class="mut">${T('No mercado da aldeia de origem, o Atalaia preenche as quantidades.')}</p>` : `<p class="mut">${T('Nada a enviar: nenhuma aldeia tem excedente para as que precisam.')}</p>`}</details>`;
    // 4. Operação
    const op = (getG('tbp_ops', []) || [])[0] || null, opR = op ? opPlan(op) : [];
    const opNight = op && op.kind !== 'apoio' && inNight(op.arr) ? `<tr><td class="warn">${T('Chega no bónus noturno: a defesa de um jogador conta x{0}. Muda a hora se puderes.', WORLD.nightDef || 2)}</td></tr>` : '';
    h += `<details${op ? ' open' : ''}><summary><b>${T('Operação')}</b></summary><table class="vis"><tr><td>${T('Alvo')} <input id="tbp-ox" size="7" placeholder="500|500" value="${op ? op.x + '|' + op.y : ''}"> ${T('chega')} <input id="tbp-ot" size="8" placeholder="08:00:00" value="${op ? new Date(op.arr).toLocaleTimeString(LOC) : ''}"> <select id="tbp-ok">${Object.entries(OPK).map(([k, v]) => `<option value="${k}"${op && op.kind === k ? ' selected' : ''}>${v[0]}</option>`).join('')}</select> <button class="btn" id="tbp-og" type="button">${T('Calcular')}</button>${op ? ` <button class="btn" id="tbp-oc" type="button">${T('Limpar')}</button>` : ''}</td></tr>
      ${opNight}${op ? (opR.length ? opR.map(x => `<tr${x.leave < now ? ' style="opacity:.5"' : ''}><td><a href="${vlink(x.v.id, 'place')}">${esc(x.v.name)}</a> <span class="mut">${T('{0} campos', (x.t / 60000 / (SPD[(OPK[op.kind] || OPK.ataque)[1]] || SPD.ram)[1]).toFixed(1))}</span><div>${T('sai às <b>{0}</b>', fullClock(x.leave).slice(0, 8))} ${x.leave > now ? cd(x.leave, T('faltam ')) : `<span class="warn">${T('já passou')}</span>`}</div></td></tr>`).join('') : `<tr><td class="mut">${T('Nenhuma aldeia tem estas tropas em casa.')}</td></tr>`) : ''}</table></details>`;
    // 5. Funções
    const sug = suggestRoles(vs), rl = getG('tbp_roles', {});
    h += `<details><summary><b>${T('Funções das aldeias')}</b></summary><table class="vis">${vs.sort((x, y) => (y.pts || 0) - (x.pts || 0)).map(v => { const r = roleOf(v.id), hasPlan = (getOf(v.id, 'plan', { steps: [] }).steps || []).length; return `<tr><td>${esc(v.name)} <span class="mut">${v.x}|${v.y} · ${fmt(v.pts)} ${T('pts')}</span><div><select data-role="${v.id}">${Object.entries(ROLES).map(([k, n]) => `<option value="${k}"${r === k ? ' selected' : ''}>${n}${!rl[v.id] && sug[v.id] === k ? ' ' + T('(sugerida)') : ''}</option>`).join('')}</select> <button class="btn" type="button" data-tpl="${v.id}">${hasPlan ? T('Substituir plano') : T('Criar plano')}</button></div></td></tr>`; }).join('')}</table><p class="mut">${T('Sugestão: a de mais pontos cunha, as mais afastadas do centro defendem, as outras atacam.')}</p></details>`;
    return h;
  }
Object.assign(EN, {
    'Não encontrei os campos da Praça. Preenche à mão.': 'Could not find the rally point fields. Fill them in by hand.', 'Preenchido, mas faltam tropas: {0}.': 'Filled in, but troops are missing: {0}.',
    'Preenchido. Carrega em Atacar e confirma à hora.': 'Filled in. Press Attack and confirm on time.', 'Tens {0} comandos: cancela o que saiu às {1}.': 'You have {0} commands: cancel the one that left at {1}.',
    'Leves em casa: abre a Busca uma vez para o Atalaia os contar.': 'Light cavalry at home: open Scavenging once so Atalaia can count them.', 'Em casa: {0} <b>{1}</b> leves': 'At home: {0} <b>{1}</b> light cavalry', 'dá para {0} envios do modelo A': 'enough for {0} sends with template A', 'não chega para o modelo A ({0})': 'not enough for template A ({0})',
    '(já conta {0} ofertas abertas)': '(already counts {0} open offers)',
    'Calculadora de busca': 'Scavenging calculator', 'Assistente de Saque': 'Farm Assistant', 'Máximo por hora': 'Maximum per hour', 'Duração alvo (h)': 'Target duration (h)', 'Recalcular': 'Recalculate',
    'Menos de {0} de população marcada em casa: o jogo não aceita a busca.': 'Less than {0} population selected at home: the game will not accept scavenging.',
    'Sem opções livres ou sem tropas marcadas em casa.': 'No free options or no troops selected at home.',
    '{0} por ronda · {1}/h · volta às {2}': '{0} per round · {1}/h · back at {2}',
    'Poucas tropas em casa: espera pelas que estão fora.': 'Few troops at home: wait for the ones that are out.',
    'Opção {0}': 'Option {0}', '{0} rec.': '{0} res.', 'Preencher': 'Fill in', 'Lançar': 'Launch', 'Lançar todas ({0})': 'Launch all ({0})',
    'Opção {0} preenchida. Carrega em Começar.': 'Option {0} filled in. Press Start.', 'A opção {0} já não está livre.': 'Option {0} is no longer free.',
    'As tropas em casa mudaram. Carrega em Recalcular.': 'The troops at home changed. Press Recalculate.',
    'Não consegui preencher os campos. Usa Preencher e Começar.': 'Could not fill in the fields. Use Fill in and Start.',
    'Opção {0} lançada.': 'Option {0} launched.', 'Lançada': 'Launched', 'Todas lançadas': 'All launched', '{0} de {1} lançadas': '{0} of {1} launched',
    'Recrutar': 'Recruit', 'todas as unidades': 'all units', 'População quase cheia.': 'Population almost full.', 'Sobe a Fazenda': 'Upgrade the Farm',
    'Nada a recrutar agora': 'Nothing to recruit now', ': reserva para {0} {1}': ': saving for {0} {1}', '; cavalaria leve em pesquisa': '; light cavalry being researched',
    'Fila noturna até às {0}h': 'Night queue until {0}:00', 'não chega: falta população ou recursos': 'not enough: lacking population or resources',
    'Modelo de tropas': 'Troop template', '(recomendado)': '(recommended)', 'As minhas quantidades': 'My own amounts', 'Tens': 'You have', 'Alvo agora': 'Target now', 'Fazenda {0}': 'Farm {0}', 'Por desbloquear: {0}.': 'To unlock: {0}.', 'Tropas no alvo do modelo para a Fazenda atual.': 'Troops at the template target for the current Farm.', 'Batedores mín.': 'Min. scouts', 'Leves alvo': 'Light cavalry target', 'Lanças:espadas': 'Spears:swords',
    ' recomendado: {0}': ' recommended: {0}', 'Pôr {0} neste campo': 'Put {0} in this field',
    'Plano': 'Plan', 'Sem obras pendentes no plano. Pede o próximo.': 'No pending builds in the plan. Ask for the next one.', 'Próxima obra do plano': 'Next build in the plan',
    'Construir {0} {1}': 'Build {0} {1}', 'O jogo ainda não deixa construir: {0}': 'The game does not allow building yet: {0}', 'Mostrar na página': 'Show on the page', 'Recursos prontos: adiciona à fila (linha marcada a verde).': 'Resources ready: add it to the queue (row marked in green).',
    'Dá já se recolheres recompensas.': 'Affordable now if you collect rewards.', 'Recursos em {0}': 'Resources in {0}', 'próximo do plano': 'next in plan',
    'O botão de construir do jogo desapareceu: a fila pode estar cheia.': 'The game build button disappeared: the queue may be full.',
    'Filtro do farm': 'Farm filter', 'Busca': 'Scavenge', 'Raio': 'Radius', 'sem muralha': 'no wall', 'sem perdas': 'no losses', 'por distância': 'by distance', 'por rendimento': 'by yield',
    'só as desta aldeia': 'only this village\'s', 'Bárbaras por atacar': 'Barbarian villages to attack', 'esconder com': 'hide with', 'ataques a caminho': 'attacks on the way', 'A carregar o mapa...': 'Loading the map...',
    'Envio rápido': 'Fast send', 'Toca para enviar um ataque com o modelo {0}; mantém premido para ir enviando': 'Tap to send one attack with template {0}; hold to keep sending',
    'Enviar {0}': 'Send {0}', 'teclas prontas': 'keys ready', 'Teclas': 'Keys', 'ativas': 'active',
    'Manter premido envia em sequência pela ordem da lista. Para se houver erro. Não uses com o FA Keypress.': 'Holding sends in sequence in list order. Stops on error. Do not use together with FA Keypress.',
    'O jogo deu erro (tropas, limite ou alvo). Parei: verifica.': 'The game gave an error (troops, limit or target). Stopped: check it.', '{0} enviados': '{0} sent',
    'Sem mais alvos para o modelo {0} (assistente e bárbaras por atacar).': 'No more targets for template {0} (assistant and barbarian villages to attack).',
    'Modelo {0} não encontrado. Abre o assistente com a lista de aldeias visível.': 'Template {0} not found. Open the assistant with the village list visible.',
    'O jogo recusou o envio.': 'The game refused the send.', 'ataques': 'attacks', 'Ataques a caminho': 'Attacks on the way', 'chega {0}': 'arrives {0}',
    '{0} campos · {1} pts': '{0} fields · {1} pts', 'Enviar com o modelo A': 'Send with template A', 'Enviar com o modelo B': 'Send with template B', 'Abrir na praça de reuniões': 'Open in the rally point', 'Praça': 'Rally point',
    'Mais {0} no raio.': '{0} more in the radius.', '{0} escondidas com ataques a caminho.': '{0} hidden with attacks on the way.', '{0} escondida com ataques a caminho.': '{0} hidden with attacks on the way.',
    'Todas as restantes têm ataques a caminho ({0}).': 'All the others have attacks on the way ({0}).', 'Todas as bárbaras do raio já estão no assistente.': 'All barbarian villages in the radius are already in the assistant.',
    'Lista do assistente não encontrada.': 'Assistant list not found.', 'esgotada': 'depleted', 'sempre cheia': 'always full',
    '{0}% voltaram cheias: podes subir o modelo A para {1} leves.': '{0}% came back full: you can raise template A to {1} light cavalry.',
    'Só {0}% voltaram cheias: desce o modelo A para {1}.': 'Only {0}% came back full: lower template A to {1}.',
    '{0}% voltaram cheias: o modelo A ({1} {2}) está bem.': '{0}% came back full: template A ({1} {2}) is fine.', 'leves': 'light cavalry', 'leve': 'light cavalry',
    'A mostrar {0} de {1}. {2} voltaram cheias (marca vermelha).': 'Showing {0} of {1}. {2} came back full (red mark).', 'Não consegui ler o mapa.': 'Could not read the map.',
    'Oferta sugerida': 'Suggested offer', 'Ofertas sugeridas': 'Suggested offers', '{0} {1} por {2} {3}': '{0} {1} for {2} {3}', '{0} {1} {2} mais cedo': '{0} {1} {2} sooner', 'Criar oferta': 'Create offer',
    'Envios planeados': 'Planned shipments', 'Enviar': 'Send', 'Preenchido. Carrega em OK.': 'Filled in. Press OK.', 'Quantidades preenchidas; escreve o destino {0}.': 'Amounts filled in; type the destination {0}.',
    'Não encontrei o formulário de envio. Abre o separador Enviar do mercado.': 'Could not find the send form. Open the Send tab of the market.',
    'Operação {0}': 'Operation {0}', 'Sai às': 'Leaves at', 'faltam ': 'in ', 'já passou': 'already passed', 'Alvo e todas as tropas': 'Target and all troops', 'Preencher alvo': 'Fill in target',
    'Alvo e tropas prontos. Carrega em Atacar à hora.': 'Target and troops ready. Press the timed attack button.', 'Alvo preenchido. Escolhe as tropas e envia à hora.': 'Target filled in. Choose the troops and send on time.',
    'Não encontrei os campos do alvo.': 'Could not find the target fields.'
  });
  // ---------- Contexto do ecrã atual ----------
  // Botão de construir do próprio jogo para um edifício (só se estiver visível e ativo)
  // Só o botão normal de construir: nunca o "mais barato" (pontos Premium) nem conclusões pagas
  // Botão normal de construir do jogo para o edifício b, nível L. Procura-se na página toda (no telemóvel pode não estar
  // na linha do edifício): id main_buildlink_<b>_<nível>, data-building, ou o endereço de upgrade. Nunca o de pontos Premium
  // (isPremiumEl), nunca na Demolição (os botões são iguais) e só se for para o nível L.
  const buildCands = (b, L) => {
    if (mode === 'destroy') return [];
    const row = document.getElementById('main_buildrow_' + b), out = [];
    const add = a => { if (a && !box.contains(a) && !out.includes(a) && !isPremiumEl(a) && !/downgrade|destroy|cancel/i.test((a.getAttribute('href') || '') + ' ' + (a.getAttribute('onclick') || ''))) out.push(a); };
    document.querySelectorAll(`[id^="main_buildlink_${b}_"], .btn-build[data-building="${b}"], [data-building="${b}"][data-level-next]`).forEach(add);
    document.querySelectorAll('a[href*="upgrade_building"], a[href*="action=build"]').forEach(a => { if (new RegExp('[?&]id=' + b + '(&|$)').test(a.getAttribute('href'))) add(a); });
    if (row) row.querySelectorAll('.btn-build').forEach(add);
    const lvl = a => +(a.getAttribute('data-level-next') || (a.id.match(/_(\d+)$/) || [])[1] || (a.textContent.match(/\d+/) || [])[0] || 0);
    return out.filter(a => { const n = lvl(a); return !n || !L || n === L; });
  };
  const buildBtn = (b, L) => { const c = buildCands(b, L).filter(a => !/disabled/.test(a.className) && !a.disabled && a.style.display !== 'none'); return c.find(a => a.offsetParent !== null) || c[0] || null; };
  // Porque é que o jogo não deixa construir (fila cheia, população...): o texto que ele próprio mostra em vez do botão
  const buildWhy = (b, L) => {
    const row = document.getElementById('main_buildrow_' + b), c = buildCands(b, L)[0], w = (c && c.parentElement) || row; if (!w) return '';
    const x = [...w.querySelectorAll('.inactive')].find(e => e.style.display !== 'none' && !(c && e.contains(c)) && e.textContent.trim());
    return x ? x.textContent.replace(/\s+/g, ' ').trim().slice(0, 140) : '';
  };
  let builtAt = 0; // toque duplo: a obra seguinte aparece no mesmo sítio e não pode ir à boleia do segundo toque
  if (screen === 'main') setInterval(() => { if (!document.hidden) ctxAgain(); }, 1000); // o botão do jogo aparece e some (recursos, fila) sem mexer na lista
  // Envio rápido: um só limitador e uma só repetição para todo o script. O painel volta a desenhar-se enquanto se
  // segura o botão; com estado por desenho ficavam dois temporizadores a enviar (até 10/s) e o antigo não parava ao largar
  const FA = { recent: [], last: 0, stop: null, key: null, keyUp: null };
  ['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, () => { if (FA.stop) FA.stop(); }, true));
  addEventListener('blur', () => { if (FA.stop) FA.stop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && FA.stop) FA.stop(); });
  // um só ouvinte de teclas para todo o script; cada desenho do painel só troca a função
  document.addEventListener('keydown', e => { if (FA.key) FA.key(e); }, true);
  document.addEventListener('keyup', e => { if (FA.keyUp) FA.keyUp(e); });
  // Leves em casa no Assistente: cada envio desconta no instante em que o pedido sai (tropas do modelo, lidas dos campos
  // do próprio assistente); quando o jogo responde, o envio deixa de estar pendente e vale o que o jogo diz.
  // Se o jogo recusar, o número volta sozinho. Um só temporizador e um só par de ganchos para toda a página.
  const LC = { show: null, pend: [], dom: undefined, t0: Date.now() };
  const lcTick = () => { if (LC.show && !document.hidden) LC.show(); };
  if (screen === 'am_farm') {
    setInterval(lcTick, 1000);
    const isFarm = o => { const u = String((o && o.url) || ''); return /screen=am_farm/.test(u) && /ajaxaction=farm\b/.test(u); };
    const tidOf = o => { const d = o && o.data; let v = null; try { v = d && typeof d === 'object' ? d.template_id : (String(d || '').match(/(?:^|&)template_id=(\d+)/) || [])[1]; if (!v) v = (String((o && o.url) || '').match(/[?&]template_id=(\d+)/) || [])[1]; } catch (e) {} return +v || 0; };
    const unitsOf = tid => { const h = {}; document.querySelectorAll('input[name$="[' + tid + ']"]').forEach(i => { const m = i.name.match(/^(\w+)\[\d+\]$/); if (m && U[m[1]] && +i.value > 0) h[m[1]] = +i.value; }); return Object.keys(h).length ? h : ((get('fa_units', null) || {})[tid] || {}); };
    try {
      const jq = W.jQuery || W.$;
      if (jq) {
        jq(W.document).ajaxSend(toPage(function (ev, xhr, o) { try { if (!isFarm(o)) return; const tid = tidOf(o); LC.pend.push({ tid, units: unitsOf(tid), t: Date.now() }); lcTick(); } catch (e) {} }));
        jq(W.document).ajaxComplete(toPage(function (ev, xhr, o) { try { if (!isFarm(o)) return; const tid = tidOf(o), k = LC.pend.findIndex(p => p.tid === tid); if (k >= 0) LC.pend.splice(k, 1); setTimeout(lcTick, 0); } catch (e) {} }));
      }
    } catch (e) {}
  }
  function renderCtx() {
    // a repetição continua se o painel se redesenhar no Assistente (para no largar, em qualquer sítio); noutro ecrã para
    if (FA.stop && screen !== 'am_farm') FA.stop();
    FA.key = FA.keyUp = null;
    const el = $('tbp-ctx');
    if (screen === 'place' && mode === 'scavenge') {
      const cfg = getG('tbp_scav_cfg', SCAV_CFG0());
      el.innerHTML = `<table class="vis"><tr><th colspan="2">${T('Calculadora de busca')} · <a href="${link('am_farm')}">${T('Assistente de Saque')}</a></th></tr><tr><td><select id="tbp-m"><option value="max">${T('Máximo por hora')}</option><option value="alvo">${T('Duração alvo (h)')}</option></select> <input type="number" id="tbp-hh" min="0" step="0.5" value="${cfg.h}" style="width:46px"></td><td><button class="btn" id="tbp-calc">${T('Recalcular')}</button></td></tr><tr><td colspan="2">${scavU().map(u => `<label style="white-space:nowrap"><input type="checkbox" data-u="${u}" ${cfg.use[u] ? 'checked' : ''}>${uImg(u)}</label>`).join(' ')}</td></tr></table><div id="tbp-sout"></div>`;
      $('tbp-m').value = cfg.mode;
      let current = null;
      const calc = () => {
        cfg.mode = $('tbp-m').value; cfg.h = +$('tbp-hh').value || 0;
        el.querySelectorAll('input[data-u]').forEach(c => cfg.use[c.dataset.u] = c.checked ? 1 : 0); setG('tbp_scav_cfg', cfg);
        const home = {};
        document.querySelectorAll('.units-entry-all[data-unit]').forEach(a => { const u = a.dataset.unit; if (scavU().includes(u)) home[u] = cfg.use[u] ? +((a.textContent.match(/\d+/) || [0])[0]) : 0; });
        const free = [...document.querySelectorAll('.scavenge-option')].map((o, i) => o.querySelector('.free_send_button') ? i : -1).filter(i => i >= 0);
        const p = current = scavPlan(home, free, scavConst(document.documentElement.innerHTML), cfg.mode, cfg.h);
        const out = $('tbp-sout');
        if (!p) { out.innerHTML = `<p class="mut">${free.length && scavPop(home) < SCAV_MIN_POP ? T('Menos de {0} de população marcada em casa: o jogo não aceita a busca.', SCAV_MIN_POP) : T('Sem opções livres ou sem tropas marcadas em casa.')}</p>`; return; }
        out.innerHTML = `<table class="vis"><tr><th colspan="3">${T('{0} por ronda · {1}/h · volta às {2}', fmt(p.tot), fmt(p.perH), clock(Date.now() + p.mx * 1000))}</th></tr>${p.tot < 100 ? '<tr><td colspan="3" class="mut">' + T('Poucas tropas em casa: espera pelas que estão fora.') + '</td></tr>' : ''}` + p.out.filter(o => o.R).map(o => `<tr><td>${T('Opção {0}', o.i + 1)}<br><span class="mut">${hm(o.t)} · ${T('{0} rec.', fmt(o.R))}</span></td><td>${scavU().filter(u => o.units[u]).map(u => uImg(u) + o.units[u]).join(' ')}</td><td style="white-space:nowrap"><button class="btn" data-fill="${o.i}">${T('Preencher')}</button><button class="btn btn-confirm-yes" data-go="${o.i}">${T('Lançar')}</button></td></tr>`).join('') + `<tr><td colspan="3"><button class="btn btn-confirm-yes" id="tbp-goall">${T('Lançar todas ({0})', p.out.filter(o => o.R).length)}</button></td></tr></table>`;
        const fillOpt = o => {
          document.querySelectorAll('.candidate-squad-widget input.unitsInput, #scavenge_screen input.unitsInput').forEach(inp => { inp.value = o.units[inp.name] ? String(o.units[inp.name]) : ''; ['input', 'keyup', 'change'].forEach(ev => inp.dispatchEvent(new Event(ev, { bubbles: true }))); });
        };
        out.querySelectorAll('[data-fill]').forEach(b => b.addEventListener('click', () => {
          const o = current.out.find(x => x.i === +b.dataset.fill); if (!o) return;
          fillOpt(o);
          const opt = document.querySelectorAll('.scavenge-option')[o.i]; if (opt) { opt.style.outline = '3px solid #c0392b'; }
          toast(T('Opção {0} preenchida. Carrega em Começar.', o.i + 1));
        }));
        const homeNow = () => { const h = {}; document.querySelectorAll('.units-entry-all[data-unit]').forEach(a => { h[a.dataset.unit] = +((a.textContent.match(/\d+/) || [0])[0]); }); return h; };
        const launch = o => new Promise(res2 => {
          const opt = document.querySelectorAll('.scavenge-option')[o.i], go = opt && opt.querySelector('.free_send_button');
          if (!go) { toast(T('A opção {0} já não está livre.', o.i + 1), false); return res2(false); }
          const h = homeNow(); if (scavU().some(u => (o.units[u] || 0) > (h[u] || 0))) { toast(T('As tropas em casa mudaram. Carrega em Recalcular.'), false); return res2(false); }
          fillOpt(o);
          setTimeout(() => {
            const ok = [...document.querySelectorAll('.candidate-squad-widget input.unitsInput, #scavenge_screen input.unitsInput')].every(inp => (+inp.value || 0) === (o.units[inp.name] || 0));
            if (!ok) { toast(T('Não consegui preencher os campos. Usa Preencher e Começar.'), false); return res2(false); }
            if (gameClick(go)) toast(T('Opção {0} lançada.', o.i + 1));
            setTimeout(() => res2(true), 1200); // os dados da busca atualizam-se pela resposta do jogo ao envio
          }, 200);
        });
        out.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', async () => {
          const o = current.out.find(x => x.i === +b.dataset.go); if (!o) return;
          b.disabled = true; const ok = await launch(o); if (ok) b.textContent = T('Lançada'); else b.disabled = false;
        }));
        const all = $('tbp-goall');
        if (all) all.addEventListener('click', async () => {
          all.disabled = true; const list = current.out.filter(o => o.R).sort((a, b) => LF[b.i] - LF[a.i]); let n = 0;
          for (const o of list) { const b = out.querySelector(`[data-go="${o.i}"]`); if (b && b.textContent === T('Lançada')) continue; if (!(await launch(o))) break; n++; if (b) { b.disabled = true; b.textContent = T('Lançada'); } }
          all.textContent = n === list.length ? T('Todas lançadas') : T('{0} de {1} lançadas', n, list.length);
        });
      };
      $('tbp-calc').addEventListener('click', calc); $('tbp-m').addEventListener('change', calc);
      el.querySelectorAll('input[data-u]').forEach(c => c.addEventListener('change', calc));
      setTimeout(calc, 400);
    } else if (screen === 'barracks' || screen === 'stable' || screen === 'train') {
      document.querySelectorAll('#train_form .tbp-rec, form .tbp-rec').forEach(x => x.remove()); document.querySelectorAll('#train_form tr').forEach(r => { r.style.boxShadow = ''; });
      const rc = recommend(), tf = document.querySelector('#train_form'), here = rc.out.filter(([u]) => (screen === 'train' || U[u][4] === screen) && (!tf || tf.querySelector('input[name="' + u + '"]')));
      let h = `<table class="vis"><tr><th>${T('Recrutar')}${screen === 'train' ? '' : ` · <a href="${link('train')}">${T('todas as unidades')}</a>`}</th></tr><tr><td>`;
      if (rc.popFree < 5) h += `<span class="warn">${T('População quase cheia.')}</span> <a href="${link('main')}">${T('Sobe a Fazenda')}</a>`;
      else if (!here.length && rc.full) h += `<span class="ok">${T('Tropas no alvo do modelo para a Fazenda atual.')}</span>`;
      else if (!here.length) h += `<span class="mut">${T('Nada a recrutar agora')}${rc.nb ? T(': reserva para {0} {1}', esc(bName(rc.nb.b)), rc.nb.L) : ''}${screen === 'stable' && +V.buildings.stable >= 3 && researched('light') === false ? T('; cavalaria leve em pesquisa') : ''}.</span>`;
      else h += `${here.map(([u, n]) => uImg(u) + ' <b>' + fmt(n) + '</b>').join(' &nbsp;')} <button class="btn btn-confirm-yes" id="tbp-rf2" type="button">${T('Recrutar')}</button>`;
      h += '</td></tr></table>';
      // Fila noturna: só aparece quando o armazém enche durante a noite
      let nightN = 0;
      { const nq = nightQueue(), w = nq.w;
        if ((screen === 'barracks' || screen === 'train') && (w.inside || w.tS - Date.now() < 5 * 3600000) && nq.need) {
          nightN = nq.n;
          h += `<table class="vis"><tr><th>${T('Fila noturna até às {0}h', w.e)}</th></tr><tr><td>${uImg('spear')} <b>${2 * nightN}</b> &nbsp;${uImg('sword')} <b>${nightN}</b>${nightN < nq.need ? ` <span class="warn">${T('não chega: falta população ou recursos')}</span>` : ''}${nightN ? ` <button class="btn btn-confirm-yes" id="tbp-nf" type="button">${T('Recrutar')}</button>` : ''}</td></tr></table>`;
        } }
      const cfg = rc.cfg;
      const mk = rc.model, mb = modelBase();
      h += `<table class="vis"><tr><th colspan="4">${T('Modelo de tropas')}</th></tr><tr><td colspan="4"><select id="tbp-rk" style="max-width:100%">${modelList().map(k => `<option value="${k}"${k === mk ? ' selected' : ''}>${esc(T(PROF[k].n))}${k === mb ? ' ' + T('(recomendado)') : ''}</option>`).join('')}<option value="meu"${mk === 'meu' ? ' selected' : ''}>${T('As minhas quantidades')}</option></select>`;
      if (mk === 'meu') h += `<div style="margin-top:4px">${T('Batedores mín.')} <input type="number" id="tbp-rs" value="${cfg.spy}" style="width:46px"> ${T('Leves alvo')} <input type="number" id="tbp-rl" value="${cfg.light}" style="width:46px"> ${T('Lanças:espadas')} <select id="tbp-rm">${['2:1', '1:1', '1:0', '0:1'].map(x => `<option ${x === cfg.mix ? 'selected' : ''}>${x}</option>`).join('')}</select></div></td></tr>`;
      else {
        const nt = modelNote(mk), ms = rc.goals.filter(g => g.miss);
        h += `${nt ? `<div class="mut">${nt}</div>` : ''}</td></tr><tr><td class="mut">${T('Unidade')}</td><td class="mut">${T('Tens')}</td><td class="mut">${T('Alvo agora')}</td><td class="mut">${T('Fazenda {0}', bMax('farm'))}</td></tr>`;
        h += rc.goals.map(g => `<tr${g.miss ? ' class="mut"' : ''}><td>${uImg(g.u)} ${uName(g.u)}</td><td>${fmt(g.have)}</td><td>${g.have >= g.goal ? `<span class="ok">${fmt(g.goal)}</span>` : fmt(g.goal)}</td><td>${fmt(g.max)}</td></tr>`).join('');
        if (ms.length) h += `<tr><td colspan="4" class="mut">${T('Por desbloquear: {0}.', ms.map(g => uName(g.u) + ' (' + esc(g.miss) + ')').join('; '))}</td></tr>`;
      }
      h += '</table>';
      el.innerHTML = h;
      const f1 = $('tbp-nf'); if (f1) f1.addEventListener('click', () => fillTrain({ spear: 2 * nightN, sword: nightN }));
      const map = {}; here.forEach(([u, n]) => map[u] = n);
      const f2 = $('tbp-rf2'); if (f2) f2.addEventListener('click', () => fillTrain(map));
      const redo = () => { document.querySelectorAll('.tbp-rec').forEach(x => x.remove()); document.querySelectorAll('#train_form tr').forEach(r => { r.style.boxShadow = ''; }); renderCtx(); restoreDet(); render(); };
      const saveRec = () => { setG('tbp_rec', { spy: Math.max(0, +$('tbp-rs').value || 0), light: Math.max(0, +$('tbp-rl').value || 0), mix: $('tbp-rm').value }); set('rec_model', 'meu'); redo(); };
      if (mk === 'meu') ['tbp-rs', 'tbp-rl', 'tbp-rm'].forEach(i => $(i).addEventListener('change', saveRec));
      $('tbp-rk').addEventListener('change', e => { set('rec_model', e.target.value); redo(); });
      here.forEach(([u, n]) => { const i = document.querySelector('#train_form input[name="' + u + '"]'); if (!i || i.parentNode.querySelector('.tbp-rec')) return; const row = i.closest('tr'); if (row) row.style.boxShadow = 'inset 4px 0 0 #c0392b'; const t = document.createElement('a'); t.className = 'tbp-rec'; t.textContent = T(' recomendado: {0}', n); t.style.cssText = 'cursor:pointer;color:#c0392b;font-weight:bold;white-space:nowrap'; t.title = T('Pôr {0} neste campo', n); t.addEventListener('click', () => { i.value = String(n); ['input', 'keyup', 'change'].forEach(ev => i.dispatchEvent(new Event(ev, { bubbles: true }))); }); i.after(t); });
    } else if (screen === 'main') {
      // ao redesenhar (obra adicionada), tira a marca verde da obra anterior
      document.querySelectorAll('.tbp-buildhl').forEach(r => r.classList.remove('tbp-buildhl')); document.querySelectorAll('.tbp-buildbtn').forEach(x => x.classList.remove('tbp-buildbtn')); document.querySelectorAll('#content_value .tbp-rec').forEach(x => x.remove());
      const nb = nextBuildCost();
      let h = '';
      if (!nb) h = `<table class="vis"><tr><th>${T('Plano')}</th></tr><tr><td class="ok">${T('Sem obras pendentes no plano. Pede o próximo.')}</td></tr></table>`;
      else {
        const e = etaFor(nb.c), rw = get('rewards', null), rr = rw ? rw.r : [0, 0, 0], r = res(), e2 = Math.max(0, ...nb.c.map((x, k) => (x - r[k] - rr[k]) / (prod()[k] || 1e-9)));
        const gb = buildBtn(nb.b, nb.L), why = gb ? '' : buildWhy(nb.b, nb.L);
        h = `<table class="vis"><tr><th colspan="2">${T('Próxima obra do plano')}</th></tr><tr><td class="big">${esc(bName(nb.b))} ${nb.L}</td><td>${nb.c.map((x, k) => rIco(k) + (r[k] < x ? '<span class="warn">' + fmt(x) + '</span>' : fmt(x))).join(' ')}</td></tr><tr><td colspan="2">${e <= 0 ? (gb ? '<button class="btn btn-confirm-yes tbp-bnow" type="button" id="tbp-bnow">' + T('Construir {0} {1}', esc(bName(nb.b)), nb.L) + '</button>' : why ? '<span class="warn">' + T('O jogo ainda não deixa construir: {0}', esc(why)) + '</span>' : '<span class="ok">' + T('Recursos prontos: adiciona à fila (linha marcada a verde).') + '</span>' + (document.getElementById('main_buildrow_' + nb.b) ? ' <button class="btn" type="button" id="tbp-bsee">' + T('Mostrar na página') + '</button>' : '')) : e2 <= 0 ? '<span class="ok">' + T('Dá já se recolheres recompensas.') + '</span>' : T('Recursos em {0}', cd(Date.now() + e * 1000))}</td></tr>`;
        h += '</table>';
        const row = document.getElementById('main_buildrow_' + nb.b);
        if (row) { row.classList.add('tbp-buildhl'); const bb = gb; if (bb) bb.classList.add('tbp-buildbtn'); const lab = document.createElement('span'); lab.className = 'tbp-rec'; lab.textContent = T('próximo do plano'); const cell = (row.cells && row.cells[0]) || row.querySelector('.bmain_list_img, a, b, strong') && row.querySelector('.bmain_list_img, a, b, strong').parentElement || row; if (cell && !cell.querySelector('.tbp-rec')) cell.appendChild(lab); }
      }
      el.innerHTML = h;
      const bn = $('tbp-bnow'); if (bn) bn.addEventListener('click', () => { if (Date.now() - builtAt < 1000) return; const a = buildBtn(nb.b, nb.L); if (a) { builtAt = Date.now(); gameClick(a); } else toast(T('O botão de construir do jogo desapareceu: a fila pode estar cheia.'), false); });
      const bs = $('tbp-bsee'); if (bs) bs.addEventListener('click', () => { const r = document.getElementById('main_buildrow_' + nb.b); if (MOB()) box.classList.add('min'); if (r && r.scrollIntoView) r.scrollIntoView({ block: 'center' }); });
        } else if (screen === 'am_farm') {
      const cfg = getG('tbp_farm', { r: 5, wall: 1, loss: 1 });
      el.innerHTML = `<table class="vis"><tr><th>${T('Filtro do farm')} · <a href="${link('place')}&mode=scavenge">${T('Busca')}</a></th></tr><tr><td>${T('Raio')} <input type="number" id="tbp-fr" min="1" step="0.5" value="${cfg.r}" style="width:46px"> <label><input type="checkbox" id="tbp-fw" ${cfg.wall ? 'checked' : ''}>${T('sem muralha')}</label> <label><input type="checkbox" id="tbp-fl" ${cfg.loss ? 'checked' : ''}>${T('sem perdas')}</label> <select id="tbp-fso"><option value="d"${cfg.sort !== 'y' ? ' selected' : ''}>${T('por distância')}</option><option value="y"${cfg.sort === 'y' ? ' selected' : ''}>${T('por rendimento')}</option></select>${Object.keys(myVillages()).length > 1 ? ` <label><input type="checkbox" id="tbp-fm" ${cfg.mine ? 'checked' : ''}>${T('só as desta aldeia')}</label>` : ''}</td></tr><tr><td id="tbp-fs" class="mut"></td></tr></table><table class="vis"><tr><td id="tbp-flc"></td></tr></table><table class="vis"><tr><th colspan="2">${T('Bárbaras por atacar')} <label class="tbp-thchk"><input type="checkbox" id="tbp-fo" ${cfg.hideOw ? 'checked' : ''}> ${T('esconder com')} <img src="${IMG}unit/att.png" alt="${T('ataques a caminho')}" class="tbp-att"></label></th></tr><tbody id="tbp-fn"><tr><td class="mut">${T('A carregar o mapa...')}</td></tr></tbody></table>`;
      // Leves em casa, sempre à vista: o próprio jogo atualiza a tabela de tropas em casa (escondida em "Gerir modelos" no
      // telemóvel) a cada envio; sem ela, os dados da busca, que cada envio aceite já desconta. Nada é pedido ao servidor.
      const homeDom = () => { const t = document.querySelector('#units_home'); if (!t) return null; const h = {}; let any = false; allU().forEach(u => { const c = t.querySelector('#' + u + ', [data-unit="' + u + '"]'); if (c) { const n = +((c.textContent || '').replace(/\D/g, '') || 0); h[u] = n; any = true; } }); return any ? h : null; };
      let lcLast = '';
      const showLc = () => {
        const cell = $('tbp-flc'); if (!cell) return;
        const dom = homeDom(), d = get('d_scav', null);
        // A tabela do jogo só manda quando é mais nova: ao abrir a página (se os dados guardados forem anteriores) ou quando
        // o próprio jogo a muda. No telemóvel ela pode ficar parada depois dos envios; repô-la por cima dos descontos fazia
        // os leves enviados voltarem a aparecer "parados" no Resumo.
        const domK = dom ? JSON.stringify(dom) : '', first = LC.dom === undefined, changed = !first && domK !== LC.dom; LC.dom = domK;
        if (dom && (changed || (first && !(d && d.t > LC.t0)))) { const old = d && d.home ? d.home : {}; if (allU().some(u => dom[u] != null && dom[u] !== (old[u] || 0))) set('d_scav', Object.assign({ opts: [] }, d || {}, { t: Date.now(), home: Object.assign({}, old, dom), loc: 1 })); }
        const d2 = get('d_scav', null);
        LC.pend = LC.pend.filter(p => Date.now() - p.t < 20000);
        const out = LC.pend.reduce((s, p) => s + (+(p.units || {}).light || 0), 0);
        const base = d2 && d2.home ? d2.home.light || 0 : dom && dom.light != null ? dom.light : null, n = base == null ? null : Math.max(0, base - out), a =Math.max(1, +((get('fa_lc', null) || {}).a || 1));
        const html = n == null ? `<span class="mut">${T('Leves em casa: abre a Busca uma vez para o Atalaia os contar.')}</span>` : `${T('Em casa: {0} <b>{1}</b> leves', uImg('light'), n)} <span class="mut">${n >= a ? T('dá para {0} envios do modelo A', Math.floor(n / a)) : T('não chega para o modelo A ({0})', a)}</span>`;
        if (html !== lcLast) { lcLast = html; cell.innerHTML = html; }
      };
      LC.show = showLc; showLc();
      const faState = { pend: [], res: () => {} };
      // Cada aldeia da lista do Assistente: no computador é uma linha; na versão móvel do jogo são várias
      // (a linha com o id da aldeia e, por baixo, a linha com os botões A/B). Tratamos sempre o grupo inteiro.
      const faGroups = () => {
        const t = document.querySelector('#plunder_list'); if (!t) return [];
        const gs = []; let g = null;
        t.querySelectorAll('tr').forEach(r => {
          if (r.closest('table') !== t) return;
          if (/^village_\d+$/.test(r.id)) { g = { id: +r.id.slice(8), head: r, rows: [r] }; gs.push(g); }
          else if (g && !r.querySelector('th')) g.rows.push(r);
        });
        return gs;
      };
      const faIcon = (g, m) => { const t = (get('fa_tpl', null) || {})[m], sel = 'a.farm_icon_' + m + (t ? `, a[onclick*="sendUnits"][onclick*=", ${t})"]` : ''); for (const r of g.rows) { const a = r.querySelector(sel); if (a) return a; } return null; };
      // Teclas A/B/C: cada tecla premida (incluindo a repetição do teclado ao manter premido) envia um ataque, com intervalo mínimo
      {
        // teclas ativas por omissão (uma vez também para quem já tinha a configuração guardada de versões antigas)
        const kc = getG('tbp_farmkeys', { on: 1, a: 'a', b: 'b', c: 'c', v: 2 }); if (kc.v !== 2) { kc.on = 1; kc.v = 2; setG('tbp_farmkeys', kc); }
        el.insertAdjacentHTML('afterbegin', `<table class="vis"><tr><th>${T('Envio rápido')}</th></tr><tr><td><span class="tbp-taps">${['a', 'b', 'c'].map(x => `<button class="btn" data-tap="${x}" title="${T('Toca para enviar um ataque com o modelo {0}; mantém premido para ir enviando', x.toUpperCase())}">${T('Enviar {0}', x.toUpperCase())}</button>`).join('')}</span> <span id="tbp-kst" class="mut">${kc.on ? T('teclas prontas') : ''}</span></td></tr><tr><td><details><summary>${T('Teclas')}</summary><label><input type="checkbox" id="tbp-fk" ${kc.on ? 'checked' : ''}> ${T('ativas')}</label> &nbsp;A <input type="text" id="tbp-ka" maxlength="1" value="${esc(kc.a)}" class="tbp-key"> B <input type="text" id="tbp-kb" maxlength="1" value="${esc(kc.b)}" class="tbp-key"> C <input type="text" id="tbp-kc" maxlength="1" value="${esc(kc.c)}" class="tbp-key"><div class="mut">${T('Manter premido envia em sequência pela ordem da lista. Para se houver erro. Não uses com o FA Keypress.')}</div></details></td></tr></table>`);
        const saveK = () => { kc.on = $('tbp-fk').checked ? 1 : 0; kc.a = ($('tbp-ka').value || 'a').toLowerCase(); kc.b = ($('tbp-kb').value || 'b').toLowerCase(); kc.c = ($('tbp-kc').value || 'c').toLowerCase(); setG('tbp_farmkeys', kc); $('tbp-kst').textContent = kc.on ? T('teclas prontas') : ''; };
        ['tbp-fk', 'tbp-ka', 'tbp-kb', 'tbp-kc'].forEach(i2 => $(i2).addEventListener('change', saveK));
        // Limite do jogo no Assistente de Saque: 5 envios por segundo. Nunca mais de 5 em qualquer janela de 1 s.
        const FA_PER_SEC = 5, recent = FA.recent, quickNew = new Set();
        let blocked = false, sent = 0, gameErr = 0, own = false;
        try { const orig = W.UI.ErrorMessage; W.UI.ErrorMessage = toPage(function () { if (!own && !ownMsg) { gameErr = Date.now(); faState.res(false); } return orig.apply(this, arguments); }); const origS = W.UI.SuccessMessage; W.UI.SuccessMessage = toPage(function () { if (!own && !ownMsg) faState.res(true); return origS.apply(this, arguments); }); } catch (e) {}
        const say = (t, okk) => { own = true; toast(t, okk); own = false; };
        const sendNext = (m, tap) => {
          const now = Date.now();
          if (tap) { blocked = false; if (now - gameErr > 3000) gameErr = 0; }
          if (blocked) return;
          if (gameErr && now - gameErr < 3000) { blocked = true; say(T('O jogo deu erro (tropas, limite ou alvo). Parei: verifica.'), false); return; }
          // margem de 20 ms: o relógio do navegador e a rede não são exatos, e o 6.º envio num segundo seria recusado
          while (recent.length && now - recent[0] >= 1020) recent.shift();
          if (recent.length >= FA_PER_SEC || now - FA.last < 1020 / FA_PER_SEC) return;
          let pick = null;
          for (const g of faGroups()) {
            if (g.head.style.display === 'none' || g.head.dataset.tbpSent) continue;
            const a = faIcon(g, m); if (!a || a.classList.contains('farm_icon_disabled') || g.rows.some(x => x.style.display === 'none' || x.offsetParent === null)) continue;
            pick = { g, a }; break;
          }
          if (!pick) {
            // Lista do assistente acabou: continua pelas "Bárbaras por atacar" (uma vez cada), com o mesmo modelo
            const nb = $('tbp-fn') ? [...$('tbp-fn').querySelectorAll(`button[data-fa="${m}"]`)].find(b => !b.disabled && !quickNew.has(+b.dataset.id) && b.offsetParent !== null) : null;
            if (nb && tpl[m]) { FA.last = now; recent.push(now); quickNew.add(+nb.dataset.id); faSend(nb, +nb.dataset.id, m); sent++; const st3 = $('tbp-kst'); if (st3) st3.textContent = T('{0} enviados', sent); return; }
            blocked = true; say(T('Sem mais alvos para o modelo {0} (assistente e bárbaras por atacar).', m.toUpperCase()), false); return;
          }
          FA.last = now; recent.push(now); pick.g.head.dataset.tbpSent = '1'; if (!gameClick(pick.a)) { blocked = true; return; } sent++;
          const st2 = $('tbp-kst'); if (st2) st2.textContent = T('{0} enviados', sent);
        };
        FA.key = e => {
          if (!kc.on || e.ctrlKey || e.altKey || e.metaKey) return;
          const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
          const m = { [kc.a]: 'a', [kc.b]: 'b', [kc.c]: 'c' }[e.key.toLowerCase()]; if (!m) return;
          e.preventDefault(); sendNext(m, false);
        };
        // Tocar envia um ataque. Manter o dedo (ou o rato) no botão vai enviando, ao mesmo ritmo das teclas,
        // e para ao largar, ao sair do botão, se o jogo der erro ou se a lista acabar.
        el.querySelectorAll('[data-tap]').forEach(b2 => {
          const m = b2.dataset.tap; let hold = null, wait = null, byPointer = 0;
          const stop = () => { clearTimeout(wait); clearInterval(hold); wait = hold = null; b2.classList.remove('holding'); if (FA.stop === stop) FA.stop = null; };
          b2.addEventListener('pointerdown', e => {
            if (e.button) return;
            byPointer = Date.now(); if (FA.stop) FA.stop(); stop(); FA.stop = stop; sendNext(m, true);
            try { b2.setPointerCapture(e.pointerId); } catch (x) {}
            wait = setTimeout(() => { b2.classList.add('holding'); hold = setInterval(() => { if (blocked || document.hidden || FA.stop !== stop) { stop(); return; } sendNext(m, false); if (blocked) stop(); }, 10); }, 450);
          });
          ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b2.addEventListener(ev, () => { byPointer = Date.now(); stop(); })); // o clique que se segue ao largar não conta como novo envio
          b2.addEventListener('pointermove', e => { if (!wait && !hold) return; const r = b2.getBoundingClientRect(); if (e.clientX < r.left - 12 || e.clientX > r.right + 12 || e.clientY < r.top - 12 || e.clientY > r.bottom + 12) stop(); });
          b2.addEventListener('contextmenu', e => e.preventDefault());
          // teclado (Enter ou Espaço no botão): um envio por ativação
          b2.addEventListener('click', () => { if (Date.now() - byPointer < 1000 || hold || wait) return; sendNext(m, true); });
        });
        FA.keyUp = () => { blocked = false; gameErr = 0; };
      }
      const tbl = document.querySelector('#plunder_list'), head = tbl ? [...tbl.querySelectorAll('tr')[0].cells] : [];
      const colOf = re => head.findIndex(c => [...c.querySelectorAll('img')].some(i => re.test(i.getAttribute('src') || '')));
      const wI = colOf(/wall\./), dI = colOf(/rechts\./), known = new Set(get('fa_ids', []));
      let barbs = null;
      // Modelos A e B: lidos dos botões do próprio assistente (e guardados para quando a lista estiver vazia)
      const tpl = (() => { const o = Object.assign({}, get('fa_tpl', {})); let found = false; ['a', 'b'].forEach(m => { const a = document.querySelector('#plunder_list a.farm_icon_' + m + '[onclick]'); const mm = a && (a.getAttribute('onclick') || '').match(/sendUnits\(\s*this\s*,\s*\d+\s*,\s*(\d+)/); if (mm) { o[m] = +mm[1]; found = true; } }); if (found) set('fa_tpl', o); return o; })();
      (() => { const lc = {}; const ins = [...document.querySelectorAll('input[name^="light["]')]; ins.forEach((i, n) => { const id = +((i.name.match(/\[(\d+)\]/) || [])[1] || 0); const v = +i.value || 0; if (id && id === tpl.a) lc.a = v; else if (id && id === tpl.b) lc.b = v; else if (n === 0 && lc.a == null) lc.a = v; else if (n === 1 && lc.b == null) lc.b = v; }); if (lc.a != null) set('fa_lc', lc); })();
      // Tropas de cada modelo (por id): cada envio aceite tira-as logo de casa, sem reler a página da busca
      (() => { const fu = {}; document.querySelectorAll('input[name*="["]').forEach(i => { const m = i.name.match(/^(\w+)\[(\d+)\]$/); if (!m || !U[m[1]]) return; const n = +i.value || 0; if (n > 0) (fu[m[2]] = fu[m[2]] || {})[m[1]] = n; }); if (Object.keys(fu).length) set('fa_units', fu); })();
      const sentNow = new Map(); // id -> [{ t, m }] enviados daqui nesta página
      const faSend = (btn, id, m) => {
        const AM = W.Accountmanager, t = tpl[m];
        if (!t || !AM || !AM.farm || typeof AM.farm.sendUnits !== 'function') { toast(T('Modelo {0} não encontrado. Abre o assistente com a lista de aldeias visível.', m.toUpperCase()), false); return; }
        const cell = btn.closest('td'), bs = [...cell.querySelectorAll('button')];
        bs.forEach(x => { x.disabled = true; });
        const job = { id, m, done: false }; faState.pend.push(job);
        try { AM.farm.sendUnits(btn, id, t); } catch (e) { faState.pend = faState.pend.filter(j => j !== job); job.done = true; if (cfg.hideOw) listNew(); else bs.forEach(x => { x.disabled = false; }); toast(T('O jogo recusou o envio.'), false); return; }
        if (cfg.hideOw) listNew(); // some logo; volta a aparecer se o jogo der erro
        setTimeout(() => { if (!job.done) { faState.pend = faState.pend.filter(j => j !== job); faMark(job, null); } }, 5000);
      };
      // A resposta do jogo (sucesso ou erro) chega pela ordem dos envios
      const faMark = (job, ok) => {
        job.done = true;
        const x = $('tbp-fn') && $('tbp-fn').querySelector(`[data-id="${job.id}"]`), c = x && x.closest('td');
        if (ok) { const l = sentNow.get(job.id) || []; l.push({ t: Date.now(), m: job.m }); sentNow.set(job.id, l); if (cfg.hideOw) { listNew(); return; } if (c) c.querySelectorAll('button').forEach(x => { x.disabled = false; }); const tr = c && c.closest('tr'); const ow = tr && tr.querySelector('.tbp-onway'); if (ow) ow.innerHTML = onWay(barbs.find(x => x.id === job.id) || {}).txt; else if (tr) tr.cells[0].insertAdjacentHTML('beforeend', `<div class="tbp-onway">${onWay(barbs.find(x => x.id === job.id) || {}).txt}</div>`); }
        else if (cfg.hideOw) listNew();
        else if (c) c.querySelectorAll('button').forEach(b => { b.disabled = false; });
      };
      faState.res = ok => { const j = faState.pend.shift(); if (j) faMark(j, ok); };
      // Ataques teus a caminho de cada aldeia: comandos lidos da vista geral + envios feitos daqui que ainda lá não aparecem
      const onWay = b => {
        const now = Date.now(), c = get('d_cmds', null), key = b.x + '|' + b.y;
        const ends = c ? (c.out || []).filter(x => x.to === key && x.type === 'ataque' && x.end > now).map(x => x.end) : [];
        const extra = (sentNow.get(b.id) || []).filter(x => !c || x.t > c.t).length + faState.pend.filter(j => j.id === b.id && !j.done).length;
        const n = ends.length + extra, first = ends.length ? Math.min(...ends) : 0;
        return { n, txt: n ? n + ` <img src="${IMG}unit/att.png" alt="${T('ataques')}" title="${T('Ataques a caminho')}" class="tbp-att">` + (first ? ' · ' + T('chega {0}', new Date(first).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit', second: '2-digit' })) : '') : '' };
      };
      const listNew = () => {
        if (!barbs) return;
        const inR = barbs.filter(b => !known.has(b.id) && !(cfg.mine && otherOwner([b.x, b.y]))).map(b => ({ ...b, d: dist([b.x, b.y], own) })).filter(b => b.d <= cfg.r).sort((a, b) => a.d - b.d);
        const near = cfg.hideOw ? inR.filter(b => !onWay(b).n) : inR, hid = inR.length - near.length;
        $('tbp-fn').innerHTML = near.length ? near.slice(0, 15).map(b => { const w = onWay(b); return `<tr><td><b>${b.x}|${b.y}</b><div class="mut">${T('{0} campos · {1} pts', b.d.toFixed(1), fmt(b.p))}</div>${w.n ? `<div class="tbp-onway">${w.txt}</div>` : ''}</td><td class="tbp-fab"><button class="btn" data-fa="a" data-id="${b.id}" title="${T('Enviar com o modelo A')}">A</button><button class="btn" data-fa="b" data-id="${b.id}" title="${T('Enviar com o modelo B')}">B</button><a href="${link('place')}&target=${b.id}" title="${T('Abrir na praça de reuniões')}">${T('Praça')}</a></td></tr>`; }).join('') + `${(t => t ? `<tr><td colspan="2" class="mut">${t}</td></tr>` : '')([near.length > 15 ? T('Mais {0} no raio.', near.length - 15) : '', hid ? (hid > 1 ? T('{0} escondidas com ataques a caminho.', hid) : T('{0} escondida com ataques a caminho.', hid)) : ''].filter(Boolean).join(' '))}` : `<tr><td colspan="2" class="mut">${hid ? T('Todas as restantes têm ataques a caminho ({0}).', hid) : T('Todas as bárbaras do raio já estão no assistente.')}</td></tr>`;
        $('tbp-fn').querySelectorAll('[data-fa]').forEach(b2 => b2.addEventListener('click', () => faSend(b2, +b2.dataset.id, b2.dataset.fa)));
      };
      const apply = () => {
        cfg.r = +$('tbp-fr').value || 5; cfg.wall = $('tbp-fw').checked ? 1 : 0; cfg.loss = $('tbp-fl').checked ? 1 : 0; cfg.sort = $('tbp-fso').value; cfg.mine = $('tbp-fm') && $('tbp-fm').checked ? 1 : 0; setG('tbp_farm', cfg);
        const hist = get('fa_hist', {}), cut = Date.now() - 4 * 86400000; Object.keys(hist).forEach(k => { if (!(hist[k].t > cut)) delete hist[k]; });
        if (!tbl) { $('tbp-fs').textContent = T('Lista do assistente não encontrada.'); return; }
        const groups = faGroups(), rows = groups; let shown = 0, full = 0, info = 0, fullAll = 0;
        groups.forEach(g => {
          const r = g.head; known.add(g.id);
          const cell = i => (i >= 0 && r.cells[i]) ? r.cells[i].textContent : '';
          const d = dI >= 0 && cell(dI) ? parseFloat(cell(dI).replace(',', '.')) : 0, wl = wI >= 0 && cell(wI) ? parseInt(cell(wI), 10) : NaN;
          const imgs = g.rows.flatMap(x => [...x.querySelectorAll('img')]).map(i => i.getAttribute('src') || ''), loss = imgs.some(x => /\/(yellow|red)[^/]*\.(webp|png)/.test(x)), isFull = imgs.some(x => /max_loot\/1[@.]/.test(x));
          const oo = cfg.mine ? otherOwner(coordsIn(r.textContent)[0]) : null;
          const hide = d > cfg.r || (cfg.wall && wl > 0) || (cfg.loss && loss) || !!oo;
          g.rows.forEach(x => { x.style.display = hide ? 'none' : ''; }); r.style.boxShadow = isFull && !hide ? 'inset 4px 0 0 #c0392b' : '';
          if (!hide) { shown++; if (isFull) full++; } if (imgs.some(x => /max_loot\/[01][@.]/.test(x))) { info++; if (isFull) fullAll++; } g.d = isNaN(d) ? 999 : d;
          // histórico das cargas: uma marca por relatório novo (cheia ou não), guardado 4 dias
          if (imgs.some(x => /max_loot\/[01][@.]/.test(x))) {
            const dm = r.textContent.replace(/\s+/g, ' ').match(new RegExp(GT.when, 'i')), when = dm ? (parseWhen(dm[0]) || dm[0]) : 0, hv = hist[g.id] || { t: 0, w: 0, b: '' };
            if (when && when !== hv.w) { hv.b = (hv.b + (isFull ? '1' : '0')).slice(-6); hv.w = when; } hv.t = Date.now(); hist[g.id] = hv;
            const bits = hv.b; g.rate = bits.length >= 2 ? bits.split('').filter(c => c === '1').length / bits.length : null;
            const tag = bits.length >= 3 && /000$/.test(bits) ? 'esgotada' : bits.length >= 3 && /^1+$/.test(bits) ? 'sempre cheia' : '', tagTxt = tag === 'esgotada' ? T('esgotada') : tag ? T('sempre cheia') : '';
            let lb = r.querySelector('.tbp-yl'); if (!lb && tag) { lb = document.createElement('span'); lb.className = 'tbp-yl'; lb.style.cssText = 'margin-left:4px;font-size:10px;font-weight:bold;white-space:nowrap'; (r.cells[3] || r.cells[0] || r).appendChild(lb); }
            if (lb) { lb.textContent = tag ? ' ' + tagTxt : ''; lb.style.color = tag === 'esgotada' ? '#8a7a5c' : '#2c6e1c'; }
            g.rows.forEach(x => { x.style.opacity = tag === 'esgotada' ? '.55' : ''; });
          }
        });
        // ordenar por distância só quando a coluna existe (na versão móvel o jogo já ordena); mover o grupo inteiro
        set('fa_hist', hist);
        // por rendimento: cargas cheias por campo de viagem (sem histórico conta como 3 em 4 cheias)
        const yieldOf = g => (g.rate == null ? 0.75 : g.rate) / Math.max(1, g.d || 1);
        if (cfg.sort === 'y') [...groups].sort((a, b) => yieldOf(b) - yieldOf(a)).forEach(g => g.rows.forEach(x => x.parentNode.appendChild(x)));
        else if (dI >= 0) [...groups].sort((a, b) => a.d - b.d).forEach(g => g.rows.forEach(x => x.parentNode.appendChild(x)));
        set('fa_ids', [...known]);
        // Tamanho do modelo A pelas cargas do último saque de cada aldeia
        const nA = Math.max(1, +((get('fa_lc', null) || {}).a || 1)), pf = info >= 5 ? Math.round(fullAll / info * 100) : null;
        const tip = pf == null ? '' : pf >= 80 ? ' ' + T('{0}% voltaram cheias: podes subir o modelo A para {1} leves.', pf, nA + 1) : pf < 40 && nA > 1 ? ' ' + T('Só {0}% voltaram cheias: desce o modelo A para {1}.', pf, nA - 1) : ' ' + T('{0}% voltaram cheias: o modelo A ({1} {2}) está bem.', pf, nA, nA > 1 ? T('leves') : T('leve'));
        $('tbp-fs').textContent = T('A mostrar {0} de {1}. {2} voltaram cheias (marca vermelha).', shown, rows.length, full) + tip;
        listNew();
      };
      el.insertAdjacentHTML('beforeend', `<details><summary class="mut">${T('Eficiência dos saques')}</summary>${renderLoot()}</details>`);
      ['tbp-fr', 'tbp-fw', 'tbp-fl', 'tbp-fso', 'tbp-fm'].forEach(i => { if ($(i)) $(i).addEventListener('change', apply); });
      $('tbp-fo').addEventListener('change', () => { cfg.hideOw = $('tbp-fo').checked ? 1 : 0; setG('tbp_farm', cfg); listNew(); });
      // ataques que já chegaram deixam de contar: a lista volta a mostrar essas aldeias
      setInterval(() => { if (barbs && !document.hidden && !(document.activeElement && box.contains(document.activeElement) && document.activeElement.tagName === 'INPUT')) listNew(); }, 30000);
      const cache = get('barbs', null);
      if (cache && Date.now() - cache.t < 3600000) { barbs = cache.list; apply(); }
      else { apply(); pfetch('/map/village.txt').then(r => r.text()).then(t => { const list = []; t.split('\n').forEach(l => { const a = l.split(','); if (a.length > 5 && a[4] === '0') { const x = +a[2], y = +a[3]; if (dist([x, y], own) <= 15) list.push({ id: +a[0], x, y, p: +a[5] }); } }); barbs = list; set('barbs', { t: Date.now(), list }); listNew(); }).catch(() => { $('tbp-fn').innerHTML = '<tr><td class="mut">' + T('Não consegui ler o mapa.') + '</td></tr>'; }); }
    } else if (screen === 'market' && mode === 'own_offer') {
      { const of = parseOffers(document); if (of) set('d_offers', of); }
      setG('tbp_mkoffer', null); // limpa pedidos automáticos de versões anteriores: só o botão cria ofertas
      const mk = marketAdvice();
      if (mk) {
        // uma linha e um botão por oferta (1 toque = 1 oferta); depois de criar, a página recarrega e a lista é refeita
        el.innerHTML = `<table class="vis"><tr><th>${mk.list.length > 1 ? T('Ofertas sugeridas') : T('Oferta sugerida')} <span class="mut">${T('{0} {1} {2} mais cedo', esc(bName(mk.nb.b)), mk.nb.L, hm(mk.saves))}${mk.open ? ' ' + T('(já conta {0} ofertas abertas)', mk.open) : ''}</span></th></tr>${mk.list.map((o, k) => `<tr><td>${T('{0} {1} por {2} {3}', rIco(o.from), fmt(o.n), rIco(o.to), fmt(o.n))} <button class="btn btn-confirm-yes" type="button" data-mko="${k}"${k ? '' : ' id="tbp-mko"'}>${T('Criar oferta')}</button></td></tr>`).join('')}</table>`;
        el.querySelectorAll('[data-mko]').forEach(b2 => b2.addEventListener('click', () => { const o = mk.list[+b2.dataset.mko]; set('mk_pend', { from: o.from, to: o.to, n: o.n, t: Date.now(), r: res()[o.from] }); if (!marketOffer(o)) set('mk_pend', null); }));
      }
    } else if (screen === 'market' && (mode === 'send' || !mode)) {
      // Envio planeado no separador Conta a partir desta aldeia: preenche quantidades e destino (tu carregas em OK)
      const tr = (getG('acc_tr', []) || []).filter(t => +t.from === +vid);
      if (tr.length) {
        el.innerHTML = `<table class="vis"><tr><th colspan="2">${T('Envios planeados')}</th></tr>${tr.map((t, i) => `<tr><td><b>${esc(t.toN)}</b> ${t.tx}|${t.ty}<div>${t.a.map((n, k) => n ? rIco(k) + fmt(n) : '').join(' ')}</div></td><td style="text-align:right"><button class="btn" type="button" data-mt="${i}">${T('Enviar')}</button></td></tr>`).join('')}</table>`;
        el.querySelectorAll('[data-mt]').forEach(b => b.addEventListener('click', () => {
          const t = tr[+b.dataset.mt], set1 = (sel, v) => { const e = document.querySelector(sel); if (e) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; } return false; };
          const okR = ['wood', 'stone', 'iron'].map((k, j) => set1(`#content_value input[name="${k}"]`, t.a[j] || '')).some(Boolean);
          const okT = (set1('#content_value input[name="x"]', t.tx) && set1('#content_value input[name="y"]', t.ty)) || set1('#content_value input[name="input"]', t.tx + '|' + t.ty);
          if (okR && okT) { const f = (document.querySelector('#content_value input[name="wood"]') || {}).form, sb = f && f.querySelector('input[type="submit"], button[type="submit"]'); if (sb) { gameClick(sb); return; } }
          toast(okR && okT ? T('Preenchido. Carrega em OK.') : okR ? T('Quantidades preenchidas; escreve o destino {0}.', t.tx + '|' + t.ty) : T('Não encontrei o formulário de envio. Abre o separador Enviar do mercado.'), okR);
        }));
      }
    } else if (screen === 'report') {
      el.innerHTML = renderLoot();
    } else if (screen === 'place' && !/try=confirm/.test(location.search) && (!mode || mode === 'command')) {
      // Operação marcada no separador Conta: esta aldeia faz parte? mostra a hora de saída e preenche o alvo
      const op = (getG('tbp_ops', []) || [])[0], mine = op && accData() ? opPlan(op).find(x => +x.v.id === +vid) : null;
      if (mine) {
        el.innerHTML = `<table class="vis"><tr><th>${T('Operação {0}', op.x + '|' + op.y)}</th></tr><tr><td>${T('Sai às')} <b>${fullClock(mine.leave).slice(0, 8)}</b> ${mine.leave > Date.now() ? cd(mine.leave, T('faltam ')) : '<span class="warn">' + T('já passou') + '</span>'} <button class="btn btn-confirm-yes" type="button" id="tbp-opf">${/^(ataque|rapido)$/.test(op.kind) ? T('Alvo e todas as tropas') : T('Preencher alvo')}</button></td></tr></table>`;
        $('tbp-opf').addEventListener('click', () => { const x = document.querySelector('#inputx, #content_value input[name="x"]'), y = document.querySelector('#inputy, #content_value input[name="y"]'); if (x && y) { x.value = op.x; y.value = op.y; const all = /^(ataque|rapido)$/.test(op.kind) ? document.querySelector('#selectAllUnits, a[id*="selectAll"]') : null; if (all) gameClick(all); toast(all ? T('Alvo e tropas prontos. Carrega em Atacar à hora.') : T('Alvo preenchido. Escolhe as tropas e envia à hora.')); } else toast(T('Não encontrei os campos do alvo.'), false); });
      }
      // Atalho do Envio: o jogador acabou de pedir a Praça preenchida. Só se escreve nos campos, uma vez; Atacar é com ele
      const fl = getG('tbp_fill', null), q = s => document.querySelector('#content_value ' + s);
      if (fl && fl.v === +vid && Date.now() - fl.t < 60000) {
        setG('tbp_fill', null); const put = (i, v) => { i.value = String(v); ['input', 'change'].forEach(t => i.dispatchEvent(new W.Event(t, { bubbles: true }))); };
        const x = q('input[name="x"]'), y = q('input[name="y"]'), tx = q('.target-input-field'), lack = []; let n = 0;
        Object.entries(fl.tr).forEach(([u, k]) => { const i = q('#unit_input_' + u) || q('input[name="' + u + '"]'); if (!i) { lack.push(uName(u)); return; } const a = i.getAttribute('data-all-count'), v = a == null ? k : Math.min(k, +a); if (v < k) lack.push(uName(u)); put(i, v || ''); n++; });
        if (tx) put(tx, fl.x + '|' + fl.y); if (x && y) { x.value = fl.x; y.value = fl.y; }
        if (!n || (!tx && !(x && y))) toast(T('Não encontrei os campos da Praça. Preenche à mão.'), false); else if (lack.length) toast(T('Preenchido, mas faltam tropas: {0}.', lack.join(', ')), false); else toast(T('Preenchido. Carrega em Atacar e confirma à hora.'));
      }
      // Snipe: realça o botão de cancelar do comando
      const sc = getG('tbp_send', null);
      if (sc && sc.kind === 'cancel' && sc.arr > Date.now() - 30000) {
        const cs = [...new Set([...document.querySelectorAll('#content_value a[href*="action=cancel"], #content_value .command-cancel')])], c0 = getG('tbp_sendcfg', {}).c0;
        if (cs.length === 1) { cs[0].style.outline = '3px solid #c0392b'; cs[0].style.outlineOffset = '2px'; }
        else if (cs.length) el.insertAdjacentHTML('beforeend', '<div class="warn">' + T('Tens {0} comandos: cancela o que saiu às {1}.', cs.length, esc(c0 || '?')) + '</div>');
      }
    } else if (screen === 'place' && /try=confirm/.test(location.search)) {
      const row = [...document.querySelectorAll('#content_value tr')].find(r => GT.duration.test(r.textContent));
      const d = row && parseHMS(row.textContent), stc = getG('tbp_send', null);
      if (d && stc && stc.kind !== 'cancel' && sendHere(stc)) { stc.dur = d; setG('tbp_send', stc); }
      const btn = sendBtn();
      if (btn) { btn.style.outline = '3px solid #c0392b'; btn.style.outlineOffset = '2px'; }
    }
  }

  Object.assign(EN, {
    'A noite tem de começar e acabar a horas diferentes.': 'The night must start and end at different hours.',
    'Escreve primeiro as tropas a enviar.': 'Enter the troops to send first.', 'A origem não é esta aldeia: muda primeiro de aldeia no jogo.': 'The origin is not this village: switch village in the game first.',
    "Snipe por cancelamento": "Snipe by cancelling",
    "Hora de regresso: 1 s antes do ataque. Indica a saída do teu comando.": "Return time: 1 s before the attack. Enter the departure time of your command.",
    "Plano de {0} criado: {1} passos.": "{0} plan created: {1} steps.",
    "Indica o alvo (x|y) e a hora de chegada (hh:mm:ss).": "Enter the target (x|y) and the arrival time (hh:mm:ss).",
    "Copiado ({0} mil caracteres). Cola na conversa.": "Copied ({0} thousand characters). Paste it in the chat.",
    "Seleciona o texto e copia.": "Select the text and copy it.",
    "A ler o mapa...": "Reading the map...",
    "Não consegui ler o mapa.": "Could not read the map.",
    "falta \"steps\"": "missing \"steps\"",
    "passo {0} inválido": "step {0} is invalid",
    "Plano guardado: {0} passos.": "Plan saved: {0} steps.",
    "JSON inválido: {0}": "Invalid JSON: {0}",
    "Plano {0}: {1} passos.": "{0} plan: {1} steps.",
    "Hora de chegada inválida. Usa hh:mm:ss.mmm": "Invalid arrival time. Use hh:mm:ss.mmm",
    "Falta a origem ou o destino (formato 123|456).": "Missing origin or target (format 123|456).",
    "{0} para {1} ({2})": "{0} to {1} ({2})",
    "Batedor": "Scout",
    "Cav. leve ou paladino": "Light cav. or paladin",
    "Cav. pesada": "Heavy cav.",
    "Lança, machado ou arqueiro": "Spear, axe or archer",
    "Espadachim": "Swordsman",
    "Aríete ou catapulta": "Ram or catapult",
    "Nobre": "Nobleman",
    "Contagem iniciada.": "Countdown started.",
    "Hora inválida. Usa hh:mm:ss.mmm": "Invalid time. Use hh:mm:ss.mmm",
    "Envia entre <b>{0}</b> e <b>{1}</b> para um alvo cuja viagem dure mais do que metade do tempo até ao regresso. Depois indica a hora de saída real.": "Send between <b>{0}</b> and <b>{1}</b> to a target whose travel takes more than half the time until the return. Then enter the real departure time.",
    "Hora de saída inválida. Usa hh:mm:ss.mmm": "Invalid departure time. Use hh:mm:ss.mmm",
    "Saída cedo demais: só podes cancelar até {0} minutos depois de enviar. Envia depois das {1}.": "Departure too early: you can only cancel up to {0} minutes after sending. Send after {1}.",
    "A hora de cancelar já passou.": "The cancel time has already passed.",
    "Cancela às <b>{0}</b>. As tropas voltam às {1}. Tens {2} de folga até fechar a janela de cancelamento.": "Cancel at <b>{0}</b>. The troops return at {1}. You have {2} to spare before the cancel window closes.",
    "Falta a hora de regresso ou a de saída.": "Missing the return time or the departure time.",
    "Cancelar comando (snipe)": "Cancel command (snipe)",
    "Lealdade nessa altura: <b>{0}</b>. Nobres precisos: <b>{1}</b> com sorte, <b>{2}</b> em média, <b>{3}</b> no pior caso.": "Loyalty by then: <b>{0}</b>. Noblemen needed: <b>{1}</b> if lucky, <b>{2}</b> on average, <b>{3}</b> in the worst case.",
    "Ecrãs": "Pages",
    "Conta": "Account",
    "{0}: toca outra vez para ver os ecrãs do jogo": "{0}: tap again to see the game screens",
    "Este separador falhou: {0}. Carrega em Atualizar; se continuar, manda-me esta mensagem.": "This tab failed: {0}. Press Refresh; if it keeps happening, send me this message."
  });
  // ---------- Montagem ----------
  function bind() {
    const on = (id, ev, fn) => { const e = $(id); if (e) e.addEventListener(ev, fn); };
    box.querySelectorAll('#tbp-body [data-mark]').forEach(b => b.addEventListener('click', () => { const id = b.dataset.mark, mk = getG('tbp_incmark', {}); if (!mk[id]) mk[id] = 'real'; else if (mk[id] === 'real') mk[id] = 'fake'; else delete mk[id]; setG('tbp_incmark', mk); render(); }));
    // Busca da noite: abre a calculadora já em "duração alvo" até à hora de acordar
    box.querySelectorAll('#tbp-body [data-scavh]').forEach(a => a.addEventListener('click', () => { const c = Object.assign(SCAV_CFG0(), getG('tbp_scav_cfg', {})); c.mode = 'alvo'; c.h = +a.dataset.scavh; c.use = Object.assign({}, c.use, { light: 1 }); setG('tbp_scav_cfg', c); }));
    // Snipe a partir de um ataque: hora de regresso 1 s antes da chegada, e abre o separador Envio
    box.querySelectorAll('#tbp-body [data-snipe]').forEach(a => a.addEventListener('click', () => { const t = new Date(+a.dataset.snipe - 1000); const sv = getG('tbp_sendcfg', {}); sv.cr = t.toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + '.000'; setG('tbp_sendcfg', sv); openDet.add(T('Snipe por cancelamento')); view = tab = 'envio'; setG('tbp_tab', tab); render(); toast(T('Hora de regresso: 1 s antes do ataque. Indica a saída do teu comando.')); }));
    // Conta: função de cada aldeia, plano-modelo e operação
    box.querySelectorAll('#tbp-body [data-role]').forEach(s => s.addEventListener('change', () => { const r = getG('tbp_roles', {}); r[s.dataset.role] = s.value; setG('tbp_roles', r); render(); }));
    box.querySelectorAll('#tbp-body [data-tpl]').forEach(b => b.addEventListener('click', () => {
      const id = +b.dataset.tpl, p = roleTemplate(roleOf(id), accList().find(x => +x.id === id)); if (!p) return;
      const old = getOf(id, 'plan', { steps: [] }); if ((old.steps || []).length && !confirmTwice(b)) return;
      p.sleep = old.sleep || plan.sleep; setOf(id, 'plan', p); if (+id === +vid) { plan = p; }
      toast(T('Plano de {0} criado: {1} passos.', ROLES[roleOf(id)].toLowerCase(), p.steps.length)); render();
    }));
    on('tbp-og', 'click', () => {
      const c = coordsIn($('tbp-ox').value)[0], t = parseHMS($('tbp-ot').value); if (!c || t == null) { toast(T('Indica o alvo (x|y) e a hora de chegada (hh:mm:ss).'), false); return; }
      const d = new Date(); d.setHours(0, 0, 0, 0); let arr = d.getTime() + t * 1000; if (arr < Date.now()) arr += 86400000;
      setG('tbp_ops', [{ x: c[0], y: c[1], arr, kind: $('tbp-ok').value }]); render();
    });
    on('tbp-oc', 'click', () => { setG('tbp_ops', []); render(); });
    box.querySelectorAll('#tbp-body [data-nav]').forEach(a => a.addEventListener('click', () => { view = tab = a.dataset.nav; setG('tbp_tab', tab); render(); }));
    on('tbp-ref', 'click', () => refresh(true));
    // Diagnóstico: copia a estrutura da página atual do jogo (sem tokens, sem scripts de sessão) para colar na conversa
    on('tbp-diag', 'click', async () => {
      const cv = document.querySelector('#content_value') || document.body, c = cv.cloneNode(true);
      c.querySelectorAll('script, style, iframe, noscript, input[type=hidden], #tbp').forEach(x => x.remove());
      c.querySelectorAll('*').forEach(e => [...e.attributes].forEach(a => {
        if (a.name === 'href') { const sc = (a.value.match(/[?&]screen=(\w+)/) || [])[1], id = (a.value.match(/[?&]id=(\d+)/) || [])[1]; e.setAttribute('href', '#' + (sc || '') + (id ? '-' + id : '')); }
        else if (a.name === 'src') e.setAttribute('src', (a.value.match(/\/graphic\/[^?"]*/) || [''])[0]);
        else if (a.name === 'onclick') { const m = a.value.match(/sendUnits\([^)]*\)/); if (m) e.setAttribute('onclick', m[0]); else e.removeAttribute('onclick'); }
        else if (!/^(id|class|name|value|type|colspan|data-endtime|data-unit|data-id)$/.test(a.name)) e.removeAttribute(a.name);
      }));
      const html = c.outerHTML.replace(/\s+/g, ' ').replace(/> </g, '><').replace(/[?&](h|hash|csrf|token)=[0-9a-f]+/gi, '');
      let ver = ''; try { ver = GM_info.script.version; } catch (e) {}
      const txt = `Atalaia ${ver} · ${screen}${mode ? '&' + mode : ''} · ${gd.device || ''}\n` + html.slice(0, 30000);
      try { await navigator.clipboard.writeText(txt); toast(T('Copiado ({0} mil caracteres). Cola na conversa.', Math.round(txt.length / 1000))); }
      catch (e) { const ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'width:100%;height:160px'; { const d0 = $('tbp-diag'); if (d0) d0.after(ta); else ($('tbp-body') || document.body).appendChild(ta); } ta.select(); toast(T('Seleciona o texto e copia.'), false); }
    });
    on('tbp-auto', 'change', e => setG('tbp_auto', e.target.checked));
    on('tbp-every', 'change', e => setG('tbp_every', +e.target.value));
    const setNight = () => { const s = +$('tbp-ns').value, e = +$('tbp-ne').value; if (s === e) { toast(T('A noite tem de começar e acabar a horas diferentes.'), false); return; } setG('night', { s, e }); render(); };
    on('tbp-ns', 'change', setNight); on('tbp-ne', 'change', setNight);
    on('tbp-lang', 'change', e => { setG('tbp_lang', e.target.value); location.reload(); });
    on('tbp-mgo', 'click', async () => { const R = Math.min(30, Math.max(5, +$('tbp-mr').value || 15)); $('tbp-mgo').disabled = true; toast(T('A ler o mapa...')); try { await analyseMap(R); } catch (e) { toast(T('Não consegui ler o mapa.'), false); } render(); });
    on('tbp-save', 'click', () => { try { const p = JSON.parse($('tbp-json').value); if (!Array.isArray(p.steps)) throw new Error(T('falta "steps"'));
      const bad = p.steps.findIndex(x => !x || (x.t === 'build' ? !(B[x.b] && +x.lvl > 0) : x.t === 'unit' ? !(U[x.u] && +x.n > 0) : x.t !== 'note'));
      if (bad >= 0) throw new Error(T('passo {0} inválido', bad + 1)); plan = p; manual = {}; set('plan', plan); set('manual', manual); toast(T('Plano guardado: {0} passos.', plan.steps.length)); render(); } catch (e) { toast(T('JSON inválido: {0}', e.message), false); } });
    on('tbp-pk', 'change', e => { profUI.k = e.target.value; profUI.t = null; profUI.f = null; render(); });
    on('tbp-pt', 'change', e => { profUI.t = +e.target.value; render(); });
    on('tbp-pc', 'change', e => { profUI.c = +e.target.value; render(); });
    on('tbp-pf', 'change', e => { profUI.f = e.target.checked; render(); });
    on('tbp-puse', 'click', e => { if ((plan.steps || []).length && !confirmTwice(e.target)) return;
      const g = genPlan(profUI.k, profOpts()); if (!g) return; plan = { sleep: plan.sleep, profile: g.profile, steps: g.steps }; manual = {}; set('plan', plan); set('manual', manual);
      toast(T('Plano {0}: {1} passos.', PROF[g.profile].n, g.steps.length)); render(); });
    on('tbp-reset', 'click', () => { manual = {}; set('manual', manual); render(); });
    on('tbp-done', 'click', () => { const n = nextStep(); if (n) { manual[n.i] = true; set('manual', manual); render(); } });
    box.querySelectorAll('#tbp-body tr[data-i]').forEach(tr => tr.addEventListener('click', e => { if (e.target.closest('a, button')) return; const i = +tr.dataset.i, s = (plan.steps || [])[i]; if (s && (s.t === 'note' || (s.t === 'unit' && unitTot(s.u) == null))) { manual[i] = !manual[i]; set('manual', manual); render(); } }));
    // Tropas do Envio: guardadas para o atalho; a mais lenta escolhe-se sozinha
    const sendTr = () => { const tr = {}; box.querySelectorAll('.tbp-stu').forEach(i => { const n = Math.floor(+i.value); if (n > 0) tr[i.dataset.u] = n; }); return tr; };
    const sendSave = () => setG('tbp_sendcfg', Object.assign({}, getG('tbp_sendcfg', {}), { from: $('tbp-sf').value, to: $('tbp-st').value, unit: $('tbp-su').value, lat: +$('tbp-sl').value || 0, time: $('tbp-sh').value, tr: sendTr() }));
    box.querySelectorAll('.tbp-stu').forEach(i => i.addEventListener('change', () => { const us = Object.keys(sendTr()); if (us.length) { const k = Object.keys(SPD).filter(x => us.some(u => Math.abs(lootSpd(u) - SPD[x][1]) < 0.01)).sort((a, b) => SPD[b][1] - SPD[a][1])[0]; if (k) $('tbp-su').value = k; } sendSave(); }));
    on('tbp-sfill', 'click', e => {
      const from = coordsIn($('tbp-sf').value)[0], to = coordsIn($('tbp-st').value)[0], tr = sendTr(); sendSave();
      const no = m => { e.preventDefault(); toast(m, false); };
      if (!to) return no(T('Falta a origem ou o destino (formato 123|456).')); if (!Object.keys(tr).length) return no(T('Escreve primeiro as tropas a enviar.'));
      if (from && (from[0] !== own[0] || from[1] !== own[1])) return no(T('A origem não é esta aldeia: muda primeiro de aldeia no jogo.'));
      setG('tbp_fill', { t: Date.now(), v: +vid, x: to[0], y: to[1], tr });
    });
    on('tbp-sadv', 'change', e => setG('tbp_sendcfg', Object.assign({}, getG('tbp_sendcfg', {}), { adv: Math.max(0, Math.min(2000, Math.round(+e.target.value) || 0)) })));
    on('tbp-sgo', 'click', () => {
      const from = coordsIn($('tbp-sf').value)[0], to = coordsIn($('tbp-st').value)[0], u = $('tbp-su').value, tm = $('tbp-sh').value.trim().replace(',', '.'), okT = /^\d{1,2}:\d{2}(:\d{2}(\.\d{1,3})?)?$/.test(tm), arr = okT ? new Date($('tbp-sd').value + 'T' + tm.replace(/^(\d):/, '0$1:')).getTime() : NaN;
      sendSave();
      if (!okT || isNaN(arr)) { toast(T('Hora de chegada inválida. Usa hh:mm:ss.mmm'), false); return; }
      if (!from || !to) { toast(T('Falta a origem ou o destino (formato 123|456).'), false); return; }
      sendC = { arr, to: to.join('|'), dur: Math.round(dist(from, to) * SPD[u][1] * 60), lat: +$('tbp-sl').value || 0, label: T('{0} para {1} ({2})', $('tbp-sf').value, $('tbp-st').value, (LANG === 'pt' || EN[SPD[u][0]] != null) ? T(SPD[u][0]) : uName(u)) };
      setG('tbp_send', sendC); beep(660); toast(T('Contagem iniciada.'));
    });
    const tday = t => { t = String(t).trim().replace(',', '.'); if (!/^\d{1,2}:\d{2}(:\d{2}(\.\d{1,3})?)?$/.test(t)) return NaN; const d = new Date(); const [h, mi, se] = t.split(':'); d.setHours(+h, +mi, Math.floor(+se || 0), Math.round(((+se || 0) % 1) * 1000)); return d.getTime(); };
    const snipe = () => {
      const cr = $('tbp-cr'), c0 = $('tbp-c0'), out = $('tbp-cout'); if (!cr) return null;
      const sv2 = getG('tbp_sendcfg', {}); sv2.cr = cr.value; sv2.c0 = c0.value; setG('tbp_sendcfg', sv2);
      if (!cr.value) return null;
      let Rt = tday(cr.value); if (isNaN(Rt)) { out.innerHTML = '<span class="warn">' + T('Hora inválida. Usa hh:mm:ss.mmm') + '</span>'; return null; } if (Rt < Date.now()) Rt += 86400000;
      const win = WORLD.cancelSec * 1000;
      if (!c0.value) { out.innerHTML = T('Envia entre <b>{0}</b> e <b>{1}</b> para um alvo cuja viagem dure mais do que metade do tempo até ao regresso. Depois indica a hora de saída real.', fullClock(Rt - 2 * win), fullClock(Rt)); return null; }
      let T0 = tday(c0.value); if (isNaN(T0)) { out.innerHTML = '<span class="warn">' + T('Hora de saída inválida. Usa hh:mm:ss.mmm') + '</span>'; return null; } if (T0 > Rt) T0 -= 86400000;
      const Tc = (Rt + T0) / 2;
      if (Tc - T0 > win) { out.innerHTML = '<span class="warn">' + T('Saída cedo demais: só podes cancelar até {0} minutos depois de enviar. Envia depois das {1}.', Math.round(WORLD.cancelSec / 60), fullClock(Rt - 2 * win)) + '</span>'; return null; }
      if (Tc < srvNow()) { out.innerHTML = '<span class="warn">' + T('A hora de cancelar já passou.') + '</span>'; return null; }
      out.innerHTML = T('Cancela às <b>{0}</b>. As tropas voltam às {1}. Tens {2} de folga até fechar a janela de cancelamento.', fullClock(Tc), fullClock(Rt), hm((T0 + win - Tc) / 1000));
      return Tc;
    };
    ['tbp-cr', 'tbp-c0'].forEach(i => on(i, 'change', snipe)); snipe();
    on('tbp-cgo', 'click', () => { const Tc = snipe(); if (!Tc) { toast(T('Falta a hora de regresso ou a de saída.'), false); return; } sendC = { arr: Tc, dur: 0, lat: 0, kind: 'cancel', label: T('Cancelar comando (snipe)') }; setG('tbp_send', sendC); beep(660); render(); });
    const loyal = () => {
      const l = $('tbp-ll'), hh = $('tbp-lh'), out = $('tbp-lout'); if (!l) return;
      const sv2 = getG('tbp_sendcfg', {}); sv2.ll = l.value; sv2.lh = hh.value; setG('tbp_sendcfg', sv2);
      const L = Math.min(100, (+l.value || 0) + 1.5 * (+hh.value || 0));
      out.innerHTML = T('Lealdade nessa altura: <b>{0}</b>. Nobres precisos: <b>{1}</b> com sorte, <b>{2}</b> em média, <b>{3}</b> no pior caso.', Math.floor(L), Math.ceil(L / 35), Math.ceil(L / 27.5), Math.ceil(L / 20));
    };
    ['tbp-ll', 'tbp-lh'].forEach(i => on(i, 'input', loyal)); loyal();
    on('tbp-sx', 'click', () => { sendC = null; setG('tbp_send', null); $('tbp-cdh').textContent = ''; render(); });
  }
  // Redesenho automático: nunca enquanto estás a escrever num campo do painel
  function safeRender() { const a = document.activeElement; if (a && box.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) return; render(); }
  function render() {
    let urg = 0; try { urg = rowsAgora().filter(r => r.sev <= 1).length; } catch (e) { console.error('[Atalaia]', e); }
    const hasCtx = !!$('tbp-ctx').innerHTML.trim();
    if (view === null) view = hasCtx ? 'aqui' : tab;
    if (view === 'aqui' && !hasCtx) view = tab;
    const multi = +(gd.player.villages || 1) >= 2 || !!accData();
    if (tab === 'conta' && !multi) tab = 'agora';
    const tabs = [['aqui', hasCtx ? ctxName() : T('Ecrãs')]].concat(multi ? [TABS[0], ['conta', T('Conta')]].concat(TABS.slice(1)) : TABS);
    $('tbp-tabs').innerHTML = tabs.map(([k, n]) => `<button type="button" class="tbp-nb${k === view ? ' selected' : ''}${k === 'aqui' ? ' tbp-here' : ''}" data-tab="${k}" role="tab" aria-selected="${k === view}" title="${k === 'aqui' ? esc(T('{0}: toca outra vez para ver os ecrãs do jogo', n)) : esc(n)}"${k === 'aqui' ? ' aria-haspopup="menu"' : ''}>${k === 'aqui' && !hasCtx ? navIco('ecras') : navIco(k)}<span>${esc(n)}${k === 'aqui' ? CARET : ''}</span>${k === 'agora' && urg ? `<i class="tbp-cnt">${urg}</i>` : ''}</button>`).join('');
    $('tbp-tabs').querySelectorAll('button').forEach(td => td.addEventListener('click', e => { if (td.dataset.tab === 'aqui' && (!hasCtx || view === 'aqui')) { e.stopPropagation(); goMenu(); return; } goMenu(false); const kb = document.activeElement === td; view = td.dataset.tab; if (view !== 'aqui') { tab = view; setG('tbp_tab', tab); } render(); const wc = box.querySelector('.widget_content'); if (wc) wc.scrollTop = 0; if (kb) { const n = box.querySelector(`[data-tab="${view}"]`); if (n) n.focus(); } }));
    $('tbp-ctx').style.display = view === 'aqui' ? '' : 'none';
    $('tbp-body').style.display = view === 'aqui' ? 'none' : '';
    const send = sendC && sendC.arr - sendC.dur * 1000 - (sendC.lat || 0) - srvNow() > -30000 ? `<table class="vis" style="margin-bottom:6px"><tr><th id="tbp-cdlab"></th></tr><tr><td class="big" id="tbp-cdbig"></td></tr><tr><td class="mut" id="tbp-cdsub"></td></tr></table>` : '';
    const body = { agora: renderAgora, evol: renderEvol, tropas: renderTropas, mapa: renderMapa, plano: renderPlano, envio: renderEnvio, conta: renderConta }[tab] || renderAgora;
    let html; try { html = body(); } catch (e) { console.error('[Atalaia]', e); html = '<p class="warn">' + T('Este separador falhou: {0}. Carrega em Atualizar; se continuar, manda-me esta mensagem.', esc(e.message)) + '</p>'; }
    $('tbp-body').innerHTML = send + html;
    restoreDet();
    $('tbp-badge').innerHTML = urg ? `<span class="tbp-cnt">${urg}</span>` : '';
    bind();
    ctxAgain(); // Principal: a próxima obra do plano acompanha a fila (também no Atualizar)
  }

  Object.assign(EN, {
    ' · no bónus noturno (defesa x{0} se o alvo for um jogador)': ' · in the night bonus (defence x{0} if the target is a player)',
    " · duração {0}": " · duration {0}",
    'Desbloquear já': 'Unlock now', 'ENVIAR AGORA': 'SEND NOW', 'CANCELAR AGORA': 'CANCEL NOW', 'O teu toque foi {0} ms antes da hora.': 'Your tap was {0} ms before the time.', 'O teu toque foi {0} ms depois da hora.': 'Your tap was {0} ms after the time.',
    'Enviar daqui a {0}': 'Send in {0}', 'Cancelar daqui a {0}': 'Cancel in {0}',
    "Cancela em {0}": "Cancel in {0}",
    "Envia em {0}": "Send in {0}",
    "Passou há {0}": "Passed {0} ago",
    "Cancela às {0}": "Cancel at {0}",
    "Clica às {0} · chega às {1}": "Click at {0} · arrives at {1}",
    "agora": "now",
    "Ataque a chegar": "Incoming attack",
    "{0} ataque(s) a caminho de {1}.": "{0} attack(s) heading to {1}.",
    "Provável: {0} (ou mais lento)": "Likely: {0} (or slower)",
    "Mais lento que um nobre?": "Slower than a nobleman?",
    "Estimativa pela distância e pelo tempo restante quando o ataque foi visto pela primeira vez.": "Estimate from the distance and the time left when the attack was first seen."
  });
  // ---------- Hora de envio: contagem ----------
  let sendC = getG('tbp_send', null), actx = null, lastBeep = 0;
  function beep(f) { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = f; g.gain.value = 0.15; o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.12); } catch (e) {} }
  // outro separador pode ter iniciado ou parado uma contagem
  setInterval(() => { const n = getG('tbp_send', null); if (!n) sendC = null; else if (!sendC || n.arr !== sendC.arr || n.kind !== sendC.kind) sendC = n; }, 500);
  setInterval(() => {
    if (!sendC) return;
    const send = sendC.arr - sendC.dur * 1000 - (sendC.lat || 0), left = send - srvNow();
    if (!isFinite(left) || left < -30000) { sendC = null; setG('tbp_send', null); $('tbp-cdh').textContent = ''; render(); return; }
    // Avisos em qualquer página do jogo, com o painel aberto ou não
    for (const s of [120, 30]) if (left > 5000 && left <= s * 1000 && left > (s === 120 ? 30000 : 0) && sendC['_n' + s] !== sendC.arr) {
      sendC['_n' + s] = sendC.arr; const w = hm(Math.round(left / 1000)), t = sendC.kind === 'cancel' ? T('Cancelar daqui a {0}', w) : T('Enviar daqui a {0}', w);
      notify('env_' + (sendC.kind || '') + sendC.arr + '_' + s, t, sendC.label + ' · ' + fullClock(send)); beep(520); toast(t);
    }
    if (!$('tbp-cdbig')) { if (Date.now() - (sendC._r || 0) > 2000) { sendC._r = Date.now(); render(); } if (!$('tbp-cdbig')) return; }
    $('tbp-cdlab').textContent = sendC.label + (sendC.dur ? T(' · duração {0}', hm(sendC.dur)) : '');
    $('tbp-cdbig').textContent = left >= 0 ? (sendC.kind === 'cancel' ? T('Cancela em {0}', hms(left, true)) : T('Envia em {0}', hms(left, true))) : T('Passou há {0}', hms(-left, true));
    $('tbp-cdbig').style.color = left < 10000 ? '#c0392b' : '';
    $('tbp-cdsub').textContent = sendC.kind === 'cancel' ? T('Cancela às {0}', fullClock(send)) : T('Clica às {0} · chega às {1}', fullClock(send), fullClock(sendC.arr)) + (inNight(sendC.arr) ? T(' · no bónus noturno (defesa x{0} se o alvo for um jogador)', WORLD.nightDef || 2) : '');
    $('tbp-cdh').textContent = left >= 0 && left < 3600000 ? hms(left, false) + ' ' : '';
    const sec = Math.ceil(left / 1000); if (left > 0 && sec <= 3 && sec !== lastBeep) { lastBeep = sec; beep(sec === 1 ? 990 : 660); }
  }, 47);

  // ---------- Travão: o botão do jogo só aceita o toque do jogador a partir da hora ----------
  // Nunca carrega em nada. Antes da hora os toques não passam; depois passa um, e os seguintes não contam durante 3 s
  const guard = { key: '', free: false, shot: 0, el: null, bar: null };
  // Abre um pouco antes da hora, para dar tempo à reação do jogador
  const guardAdv = () => { const a = getG('tbp_sendcfg', {}).adv; return isNum(a) ? Math.max(0, Math.min(2000, a)) : 250; };
  const guardLeft = () => sendC.arr - sendC.dur * 1000 - (sendC.lat || 0) - srvNow();
  function guardEl() {
    if (!sendC || guardLeft() < -30000) return null;
    if (sendC.kind === 'cancel') { if (!(screen === 'info_command' || (screen === 'place' && !/try=confirm/.test(location.search) && (!mode || mode === 'command')))) return null;
      const c = [...document.querySelectorAll('#content_value a[href*="action=cancel"], #content_value .command-cancel')]; return c.length === 1 ? c[0] : null; }
    return screen === 'place' && /try=confirm/.test(location.search) && sendHere(sendC) ? sendBtn() : null;
  }
  const guardClear = () => { if (guard.el) { guard.el.style.outline = ''; guard.el.style.opacity = ''; } if (guard.bar) guard.bar.remove(); guard.el = guard.bar = null; };
  function guardTick() {
    const el = guardEl(); if (el !== guard.el) guardClear(); if (!el) return;
    const key = sendC.arr + (sendC.kind || ''); if (key !== guard.key) { guard.key = key; guard.free = false; }
    if (!guard.bar) { guard.el = el; guard.bar = document.createElement('div'); guard.bar.id = 'tbp-guard'; guard.bar.style.cssText = 'margin:8px 0;max-width:420px';
      guard.bar.innerHTML = '<button type="button" style="display:block;width:100%;min-height:56px;padding:8px;border:2px solid #3b1f05;border-radius:6px;color:#fff;font-size:20px;font-weight:bold;touch-action:manipulation"></button><button type="button" class="btn" style="margin-top:6px"></button>';
      // o contador é o botão: um toque do jogador carrega uma vez no botão do jogo
      guard.bar.firstChild.addEventListener('click', e => { e.preventDefault(); if (guard.el && (guard.free || guardLeft() <= guardAdv())) gameClick(guard.el); });
      guard.bar.lastChild.textContent = T('Desbloquear já'); guard.bar.lastChild.addEventListener('click', e => { e.preventDefault(); guard.free = true; guardTick(); });
      el.insertAdjacentElement('afterend', guard.bar); }
    const left = guardLeft(), open = guard.free || left <= guardAdv(), can = sendC.kind === 'cancel', b = guard.bar.firstChild;
    el.style.outline = '4px solid ' + (open ? '#2e7d32' : '#c0392b'); el.style.outlineOffset = '2px'; el.style.opacity = open ? '' : '0.55';
    b.textContent = (open ? (can ? T('CANCELAR AGORA') : T('ENVIAR AGORA')) + ' ' : '') + (left >= 0 ? hms(left, true) : '+' + hms(-left, true)); b.style.background = open ? '#2e7d32' : '#6b5a45'; b.style.cursor = open ? 'pointer' : 'not-allowed'; b.setAttribute('aria-disabled', String(!open)); guard.bar.lastChild.style.display = open ? 'none' : '';
  }
  document.addEventListener('click', e => {
    const el = guardEl(); if (!el || !el.contains(e.target)) return;
    const late = -guardLeft(), again = Date.now() - guard.shot < 3000;
    if (again || (late < -guardAdv() && !guard.free)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    guard.shot = Date.now(); if (late >= -guardAdv()) { setG('tbp_late', { t: Date.now(), ms: Math.round(late) }); setTimeout(lateTell, 700); }
  }, true);
  // Quanto se atrasou o toque: diz-se uma vez, nesta página ou na que abrir a seguir
  function lateTell() { const l = getG('tbp_late', null); if (!l || l.told || Date.now() - l.t > 20000) return; l.told = true; setG('tbp_late', l); toast(l.ms < 0 ? T('O teu toque foi {0} ms antes da hora.', -l.ms) : T('O teu toque foi {0} ms depois da hora.', l.ms)); }
  lateTell(); setInterval(guardTick, 40);

  // ---------- Contagens a cada segundo ----------
  setInterval(() => { box.querySelectorAll('.tbp-t').forEach(e => { const l = +e.dataset.end - Date.now(); e.textContent = (e.dataset.pre || '') + (l > 0 ? hms(l) : T('agora')); }); }, 1000);

  // ---------- Ataques a chegar: notificação e unidade provável ----------
  {
    const pid = gd.player.id, incN = +(gd.player.incomings || 0), last = getG('tbp_inc_' + pid, 0);
    if (incN > last) notify('inc_' + incN + '_' + Math.floor(Date.now() / 600000), T('Ataque a chegar'), T('{0} ataque(s) a caminho de {1}.', incN, V.name));
    setG('tbp_inc_' + pid, incN);
    const tagAll = () => {
      let changed = false; const seen = getG('tbp_seen', {});
      document.querySelectorAll('[id*="incoming"] tr, [class*="incoming"] tr').forEach(r => {
        if (r.querySelector('.tbp-tag') || r.closest('#tbp')) return;
        const a = r.querySelector('a[href*="info_command"]'); if (!a || !r.closest('[id*="incoming"],[class*="incoming"]')) return;
        const id = (a.getAttribute('href').match(/[?&]id=(\d+)/) || [])[1], tEl = r.querySelector('[data-endtime]'), sp = r.querySelector('span.timer');
        const R = tEl ? +tEl.getAttribute('data-endtime') - srvNow() / 1000 : parseHMS(sp && sp.textContent);
        const cs = coordsIn(r.textContent).filter(c => !(c[0] === own[0] && c[1] === own[1]));
        if (!id || R == null || !cs.length) return;
        if (!seen[id]) { seen[id] = { R, t: Date.now() }; changed = true; }
        const g = guessUnit(seen[id].R, dist(cs[0], own));
        const tag = document.createElement('span'); tag.className = 'tbp-tag';
        tag.style.cssText = 'display:inline-block;margin-left:6px;padding:0 5px;color:#fff;font-weight:bold;font-size:11px;background:' + (!g ? '#6b5a3e' : g[0] === 'snob' ? '#c0392b' : g[0] === 'ram' ? '#d35400' : g[0] === 'spy' ? '#2f6b8a' : '#6b5a3e');
        tag.textContent = g ? T('Provável: {0} (ou mais lento)', g[1]) : T('Mais lento que um nobre?');
        tag.title = T('Estimativa pela distância e pelo tempo restante quando o ataque foi visto pela primeira vez.');
        a.after(tag);
      });
      const cut = Date.now() - 3 * 86400000; Object.keys(seen).forEach(k => { if (!(seen[k].t >= cut)) { delete seen[k]; changed = true; } });
      const mk = getG('tbp_incmark', {}); let mch = false; Object.keys(mk).forEach(k => { if (!seen[k]) { delete mk[k]; mch = true; } }); if (mch) setG('tbp_incmark', mk);
      if (changed) setG('tbp_seen', seen);
    };
    tagAll(); setInterval(tagAll, 5000);
  }

  // ---------- Recompensas por recolher ----------
  {
    const badge = () => +(((document.querySelector('#reward-system-badge') || {}).textContent || '').replace(/\D/g, '') || 0);
    let tmr = null;
    const read = () => {
      const bx = [...document.querySelectorAll('.popup_box_content')].find(b => GT.rewardsBox.test(b.textContent)); if (!bx) return;
      const m = bx.textContent.replace(/\s+/g, ' ').match(GT.rewards); if (!m) return;
      const r = [m[1], m[2], m[3]].map(x => +x.replace(/[.,]/g, '')), old = get('rewards', null);
      if (r.some(x => !isFinite(x))) return; if (!old || old.r.join() !== r.join() || old.b !== badge()) { set('rewards', { r, t: Date.now(), b: badge() }); safeRender(); }
    };
    new MutationObserver(ms => { if (ms.every(m => box.contains(m.target))) return; clearTimeout(tmr); tmr = setTimeout(read, 400); }).observe(document.body, { childList: true, subtree: true });
  }

  // ================= Motor automático (só no clone privado) =================
  // Cumpre sozinho as ordens que o jogador marcou no Envio: ataque, apoio e snipe por cancelamento (envia e cancela).
  // Trabalha por pedidos, sem mudar de página, por isso várias ordens podem sair ao mesmo tempo e de aldeias diferentes.
  // Nos servidores oficiais fica desligado e sem botões: lá o último toque é sempre do jogador
  const ROB_OK = PRIV, ROB_REAL = /(^|\.)tribalwars\.[a-z.]+$/i.test(location.hostname);
  Object.assign(EN, {
    'Ordens automáticas': 'Automatic orders', 'Automático ligado': 'Automation on', 'Ataque automático': 'Automatic attack', 'Apoio automático': 'Automatic support', 'Snipe automático': 'Automatic snipe',
    'Usa a origem, o destino, as tropas e a hora de cima. Deixa um separador do jogo aberto.': 'Uses the origin, target, troops and time above. Keep one game tab open.',
    'Snipe: envia as tropas ao destino e cancela para voltarem à hora de "Voltar a casa às". A saída é opcional.': 'Snipe: sends the troops to the target and cancels so they return at the "Back home at" time. The departure is optional.',
    'O automático só liga em endereços privados (localhost, rede local, .test, .local). Este é {0}.': 'Automation only runs on private addresses (localhost, local network, .test, .local). This one is {0}.',
    'Sem ordens marcadas.': 'No orders scheduled.', 'Apagar': 'Delete', 'Limpar terminadas': 'Clear finished', 'Ordem marcada: sai às {0}.': 'Order scheduled: leaves at {0}.',
    'Ataque': 'Attack', 'Apoio': 'Support', 'Snipe': 'Snipe', 'sai às {0}, chega às {1}': 'leaves at {0}, arrives at {1}', 'sai às {0}, volta às {1}': 'leaves at {0}, returns at {1}', 'cancela às {0}, volta às {1}': 'cancels at {0}, returns at {1}',
    'À espera': 'Waiting', 'A enviar': 'Sending', 'A caminho': 'On the way', 'A cancelar': 'Cancelling', 'Feito': 'Done', 'Falhou': 'Failed',
    'Falta a origem ou o destino (formato 123|456).': 'Origin or target missing (format 123|456).', 'Escreve primeiro as tropas a enviar.': 'Enter the troops to send first.', 'A origem não é esta aldeia: muda primeiro de aldeia no jogo.': 'The origin is not this village: switch village in the game first.',
    'Hora de chegada inválida. Usa hh:mm:ss.mmm': 'Invalid arrival time. Use hh:mm:ss.mmm', 'Hora inválida. Usa hh:mm:ss.mmm': 'Invalid time. Use hh:mm:ss.mmm',
    'Já não dá tempo: teria de sair às {0}.': 'Too late: it would have to leave at {0}.', 'Falta pouco tempo para o regresso: são precisos pelo menos {0} s.': 'The return is too soon: at least {0} s are needed.',
    'Saída cedo demais: só podes cancelar até {0} minutos depois de enviar.': 'Departure too early: you can only cancel up to {0} minutes after sending.',
    'Destino perto demais: as tropas chegavam antes de cancelar. Escolhe um a mais de {0} de viagem.': 'Target too close: the troops would arrive before the cancel. Choose one more than {0} away.',
    'O jogo respondeu com o erro {0}.': 'The game answered with error {0}.', 'A página do jogo não é a esperada. A sessão pode ter terminado.': 'Not the expected game page. The session may have expired.',
    'O jogo pediu uma verificação. Parei: resolve-a no jogo e volta a tentar.': 'The game asked for a verification. I stopped: solve it in the game and try again.', 'O jogo recusou: {0}': 'The game refused: {0}',
    'Não encontrei o formulário da Praça.': 'Rally point form not found.', 'Não há tropas que cheguem: {0}.': 'Not enough troops: {0}.', 'Não encontrei a confirmação do envio.': 'Send confirmation not found.', 'A confirmação é para outro alvo.': 'The confirmation is for another target.', 'Não li a duração da viagem.': 'Could not read the travel time.',
    'Passou a hora: não enviei.': 'The time passed: not sent.', 'O comando não apareceu depois do envio. Vê na Praça.': 'The command did not show up after sending. Check the rally point.', 'Não encontrei o botão de cancelar deste comando. Cancela à mão.': 'Cancel button for this command not found. Cancel by hand.', 'O comando continua ativo depois de cancelar. Cancela à mão.': 'The command is still active after cancelling. Cancel by hand.',
    'chegada real {0} ({1} ms)': 'actual arrival {0} ({1} ms)', 'regresso real {0} ({1} ms)': 'actual return {0} ({1} ms)', 'hora real por confirmar': 'actual time not confirmed', 'cancelado tarde ({0} ms)': 'cancelled late ({0} ms)',
    'Ordem automática falhou': 'Automatic order failed', 'Ordem automática feita': 'Automatic order done', 'As ordens saem sozinhas à hora marcada.': 'Orders leave by themselves at the set time.'
  });
  const ROB_LEAD = 40000, ROB_CAN = 12000, ROB_END = /^(done|fail)$/;
  SHAPE.tbp_rob_q = arrOf(o => isObj(o) && typeof o.id === 'string' && /^(attack|support|snipe)$/.test(o.kind) && isNum(o.v) && isNum(o.leave) && isObj(o.tr) && typeof o.to === 'string');
  SHAPE.tbp_rob_own = d => d === null || (isObj(d) && isNum(d.t)); SHAPE.tbp_rob_corr = isNum; SHAPE.tbp_rob_on = x => typeof x === 'boolean';
  const robQ = () => getG('tbp_rob_q', []), robOn = () => ROB_OK && getG('tbp_rob_on', true), robGet = id => robQ().find(o => o.id === id);
  const robSet = (id, p) => { setG('tbp_rob_q', robQ().map(o => o.id === id ? Object.assign({}, o, p) : o)); if (tab === 'envio') safeRender(); };

  // Espera certa mesmo com o separador escondido: os browsers atrasam o setTimeout da página, mas não o de um Worker
  let robW = null; const robWait = {}; let robWn = 0;
  try { if (ROB_OK && typeof Worker !== 'undefined') { robW = new Worker(URL.createObjectURL(new Blob(['onmessage=e=>setTimeout(()=>postMessage(e.data[0]),e.data[1])'], { type: 'text/javascript' }))); robW.onmessage = e => { const f = robWait[e.data]; if (f) f(); }; } } catch (e) { robW = null; }
  const robSleep = ms => new Promise(r => { const n = ++robWn, end = () => { delete robWait[n]; r(); }; robWait[n] = end; if (robW) robW.postMessage([n, ms]); setTimeout(end, ms); });
  // Até à hora do servidor: dorme quase tudo e acerta os últimos milissegundos
  async function robUntil(ts) { for (let l; (l = ts - srvNow()) > 25;) await robSleep(Math.min(l - 20, 5000)); while (srvNow() < ts); }

  // ---------- Pedidos ----------
  const rtts = [];
  const robLag = () => rtts.length ? [...rtts].sort((a, b) => a - b)[rtts.length >> 1] / 2 : 0; // metade da ida e volta
  async function robPage(u, body) {
    const url = new URL(u, location.href); if (url.origin !== location.origin) throw T('A página do jogo não é a esperada. A sessão pode ter terminado.');
    const t = performance.now(), r = await pfetch(url.href, body ? { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body } : { credentials: 'same-origin' });
    rtts.push(performance.now() - t); if (rtts.length > 7) rtts.shift();
    if (r.ok === false) throw T('O jogo respondeu com o erro {0}.', r.status);
    const d = new DOMParser().parseFromString(await r.text(), 'text/html');
    if (d.querySelector('#bot_check, .bot-protection-row, #botprotection_quest, .g-recaptcha, .h-captcha')) throw T('O jogo pediu uma verificação. Parei: resolve-a no jogo e volta a tentar.');
    if (!d.getElementById('content_value')) throw T('A página do jogo não é a esperada. A sessão pode ter terminado.');
    const er = d.querySelector('#content_value .error_box, #error, .error_box'); if (er && er.textContent.trim()) throw T('O jogo recusou: {0}', er.textContent.replace(/\s+/g, ' ').trim().slice(0, 160));
    return d;
  }
  const robPlace = v => robPage('game.php?village=' + v + '&screen=place');
  // Campos de um formulário, sem os botões: o botão certo junta-se à parte
  const robForm = f => { const p = new URLSearchParams(); f.querySelectorAll('input[name], select[name], textarea[name]').forEach(i => { if (/^(submit|button|image)$/i.test(i.type) || (/^(checkbox|radio)$/i.test(i.type) && !i.checked)) return; p.set(i.name, i.value); }); return p; };
  const robBtn = (p, b, n, v) => p.set((b && b.getAttribute('name')) || n, (b && b.getAttribute('value')) || v);
  // Comandos da Praça: id -> linha
  const robCmds = d => { const m = {}; d.querySelectorAll('#content_value a[href*="info_command"], #content_value a[href*="action=cancel"]').forEach(a => { const id = (a.getAttribute('href').match(/[?&]id=(\d+)/) || [])[1]; if (id && !m[id]) m[id] = a.closest('tr') || a; }); return m; };
  const robCancel = (d, id) => [...d.querySelectorAll('#content_value a[href*="action=cancel"]')].map(a => a.getAttribute('href')).find(h => (h.match(/[?&]id=(\d+)/) || [])[1] === String(id));
  // Hora com milissegundos na página do comando ("hoje às 12:00:00:123"); sem eles não serve para medir
  const robMs = d => { for (const r of d.querySelectorAll('#content_value tr')) { if (r.querySelector('tr') || !/chegada|regresso|retorno|arriv|return/i.test(r.textContent)) continue; const s = r.textContent.replace(/\s+/g, ' '), m = s.match(new RegExp('(?:' + GT.when + ')[:.](\\d{3})', 'i')), t = m && parseWhen(m[0]); if (t) return t + +m[m.length - 1]; } return null; };
  const robInfo = async o => { try { return robMs(await robPage('game.php?village=' + o.v + '&screen=info_command&id=' + o.cmd + '&type=own')); } catch (e) { return null; } };

  // ---------- Um separador só ----------
  const robMe = Math.random().toString(36).slice(2);
  const robMine = () => { const l = getG('tbp_rob_own', null); return !!l && l.id === robMe; };
  function robLead() { const l = getG('tbp_rob_own', null), was = !!l && l.id === robMe; if (was || !l || Math.abs(Date.now() - l.t) > 6000) setG('tbp_rob_own', { id: robMe, t: Date.now() }); return was; }
  window.addEventListener('pagehide', () => { if (robMine()) setG('tbp_rob_own', null); });
  const robAlive = o => robOn() && robMine() && !!robGet(o.id);

  // ---------- Cumprir uma ordem ----------
  async function robPrep(o) {
    const d = await robPlace(o.v), f = d.querySelector('#command-data-form') || (d.querySelector('#content_value input[name="x"]') || {}).form;
    if (!f) throw T('Não encontrei o formulário da Praça.');
    const p = robForm(f), [x, y] = o.to.split('|'), lack = [];
    Object.keys(U).forEach(u => { if (p.has(u)) p.set(u, ''); });
    Object.entries(o.tr).forEach(([u, n]) => { const i = f.querySelector('input[name="' + u + '"]'), a = i && i.getAttribute('data-all-count'); if (!i || (a != null && +a < n)) lack.push(uName(u)); p.set(u, String(n)); });
    if (lack.length) throw T('Não há tropas que cheguem: {0}.', lack.join(', '));
    p.set('x', x); p.set('y', y); const k = o.kind === 'support' ? 'support' : 'attack'; robBtn(p, f.querySelector('#target_' + k + ', [type=submit][name="' + k + '"]'), k, 'l');
    const c = await robPage(f.getAttribute('action') || 'game.php?village=' + o.v + '&screen=place&try=confirm', p.toString());
    const b = c.querySelector('#troop_confirm_submit, #troop_confirm_go, #command-data-form [type=submit]'), cf = b && b.form;
    if (!cf || !/screen=place/.test(cf.getAttribute('action') || '') || /try=confirm/.test(cf.getAttribute('action'))) throw T('Não encontrei a confirmação do envio.');
    if (!coordsIn(c.getElementById('content_value').textContent).some(q => q.join('|') === o.to)) throw T('A confirmação é para outro alvo.');
    const row = [...c.querySelectorAll('#content_value tr')].find(r => !r.querySelector('tr') && GT.duration.test(r.textContent)), dur = row && parseHMS(row.textContent);
    if (!dur) throw T('Não li a duração da viagem.');
    const cp = robForm(cf); robBtn(cp, b, 'submit_confirm', 'l');
    return { url: cf.getAttribute('action'), body: cp.toString(), dur, before: Object.keys(robCmds(d)) };
  }
  // O comando novo desta ordem: não estava lá antes e vai para o alvo
  async function robFind(o, d) {
    for (let i = 0; i < 3; i++) {
      const m = robCmds(d || await robPlace(o.v)), nw = Object.keys(m).filter(id => !(o.before || []).includes(id) && !robQ().some(q => q.id !== o.id && q.cmd === id)), hit = nw.filter(id => coordsIn(m[id].textContent).some(c => c.join('|') === o.to)), ids = hit.length ? hit : nw.length === 1 ? nw : [];
      if (ids.length) return ids.sort((a, b) => b - a)[0]; d = null; await robSleep(400);
    }
    return null;
  }
  async function robSend(o) {
    const h = await robPrep(o), snipe = o.kind === 'snipe';
    const leave = snipe ? o.leave : o.arr - h.dur * 1000; if (!snipe) robSet(o.id, { leave });
    const at = leave - robLag() - (snipe ? 0 : getG('tbp_rob_corr', 0));
    if (!snipe && at < srvNow() - 300) throw T('Passou a hora: não enviei.');
    if (snipe && o.arr - srvNow() < 10000) throw T('Passou a hora: não enviei.'); // esteve parado e já não dá para cancelar a tempo
    if (snipe && h.dur * 1000 < (o.arr - Math.max(leave, srvNow())) / 2 + 3000) throw T('Destino perto demais: as tropas chegavam antes de cancelar. Escolhe um a mais de {0} de viagem.', hm((o.arr - leave) / 2000));
    await robUntil(at - 60); if (!robAlive(o)) return;
    robSet(o.id, { st: 'sending', before: h.before, dur: h.dur }); await robUntil(at);
    if (!snipe && srvNow() - at > 1000) throw T('Passou a hora: não enviei.'); // o computador esteve suspenso
    const t = srvNow(), d = await robPage(h.url, h.body);
    robSet(o.id, { dep: t + robLag() }); await robSent(robGet(o.id), d);
  }
  async function robSent(o, d) {
    if (!o) return;
    const cmd = await robFind(o, d); if (!cmd) throw T('O comando não apareceu depois do envio. Vê na Praça.');
    o = Object.assign({}, o, { cmd }); robSet(o.id, { cmd });
    const real = await robInfo(o), dep = real ? real - o.dur * 1000 : o.dep || o.leave;
    if (o.kind !== 'snipe') {
      const err = real ? Math.round(real - o.arr) : null;
      // acerto: metade do erro medido passa para a próxima ordem
      if (err != null && Math.abs(err) < 2000) setG('tbp_rob_corr', Math.max(-1000, Math.min(1000, getG('tbp_rob_corr', 0) + err / 2)));
      return robDone(o, err == null ? T('hora real por confirmar') : T('chegada real {0} ({1} ms)', fullClock(real), (err > 0 ? '+' : '') + err));
    }
    robSet(o.id, { st: 'out', dep, tc: (o.arr + dep) / 2 });
  }
  async function robBack(o) {
    const late0 = srvNow() - o.tc; let url = robCancel(await robPlace(o.v), o.cmd);
    if (!url) url = robCancel(await robPage('game.php?village=' + o.v + '&screen=info_command&id=' + o.cmd + '&type=own'), o.cmd);
    if (!url) throw T('Não encontrei o botão de cancelar deste comando. Cancela à mão.');
    await robUntil(o.tc - robLag() - 60); if (!robAlive(o)) return;
    robSet(o.id, { st: 'canceling' }); await robUntil(o.tc - robLag());
    await robPage(url);
    if (robCancel(await robPlace(o.v), o.cmd)) throw T('O comando continua ativo depois de cancelar. Cancela à mão.');
    const real = await robInfo(o), err = real ? Math.round(real - o.arr) : null;
    robDone(o, (err == null ? T('hora real por confirmar') : T('regresso real {0} ({1} ms)', fullClock(real), (err > 0 ? '+' : '') + err)) + (late0 > 0 ? ' · ' + T('cancelado tarde ({0} ms)', Math.round(late0)) : ''));
  }
  const robName = o => T({ attack: 'Ataque', support: 'Apoio', snipe: 'Snipe' }[o.kind]) + ' ' + o.from + ' > ' + o.to;
  function robDone(o, msg) { robSet(o.id, { st: 'done', msg }); notify('rob_' + o.id, T('Ordem automática feita'), robName(o) + ' · ' + msg); toast(robName(o) + ': ' + msg); }
  const robRun = {};
  async function robGo(o) {
    if (robRun[o.id]) return; robRun[o.id] = true;
    try {
      if (o.st === 'wait') await robSend(o);
      else if (o.st === 'sending') await robSent(o); // a página fechou a meio: nunca se envia outra vez, só se procura o comando
      else await robBack(o);
    } catch (e) {
      const msg = typeof e === 'string' ? e : String((e && e.message) || e); if (typeof e !== 'string') console.error('[Atalaia]', e);
      robSet(o.id, { st: 'fail', msg }); notify('rob_' + o.id, T('Ordem automática falhou'), robName(o) + ' · ' + msg); toast(robName(o) + ': ' + msg, false);
    } finally { delete robRun[o.id]; }
  }
  function robTick() {
    if (!robOn() || !robQ().some(o => !ROB_END.test(o.st)) || !robLead()) return;
    const now = srvNow(); robQ().forEach(o => { if (!ROB_END.test(o.st) && (o.st === 'wait' ? o.leave - now < ROB_LEAD : o.st === 'out' ? o.tc - now < ROB_CAN : true)) robGo(o); });
  }
  if (ROB_OK) (async () => { for (;;) { try { robTick(); } catch (e) { console.error('[Atalaia]', e); } await robSleep(500); } })();

  // ---------- Marcar ordens ----------
  // Devolve o texto do erro, ou null se a ordem ficou marcada
  function robAdd(kind, c) {
    const from = coordsIn(c.from)[0], to = coordsIn(c.to)[0], now = srvNow(), win = WORLD.cancelSec * 1000;
    if (!from || !to) return T('Falta a origem ou o destino (formato 123|456).'); if (!Object.keys(c.tr).length) return T('Escreve primeiro as tropas a enviar.');
    if (!sameXY(from, own)) return T('A origem não é esta aldeia: muda primeiro de aldeia no jogo.');
    const dur = Math.round(dist(from, to) * Math.max(...Object.keys(c.tr).map(lootSpd)) * 60) * 1000; let leave;
    if (kind === 'snipe') {
      if (!isNum(c.arr) || (c.leave != null && !isNum(c.leave))) return T('Hora inválida. Usa hh:mm:ss.mmm');
      if (c.arr - now < 20000) return T('Falta pouco tempo para o regresso: são precisos pelo menos {0} s.', 20);
      leave = c.leave != null ? Math.max(c.leave, now) : Math.max(now, c.arr - 2 * win + 10000);
      if (c.arr - leave > 2 * win) return T('Saída cedo demais: só podes cancelar até {0} minutos depois de enviar.', Math.round(win / 60000));
      if (c.arr - leave < 15000) return T('Falta pouco tempo para o regresso: são precisos pelo menos {0} s.', 20);
      if (dur < (c.arr - leave) / 2 + 3000) return T('Destino perto demais: as tropas chegavam antes de cancelar. Escolhe um a mais de {0} de viagem.', hm((c.arr - leave) / 2000));
    } else {
      if (!isNum(c.arr)) return T('Hora de chegada inválida. Usa hh:mm:ss.mmm');
      leave = c.arr - dur; if (leave < now + 3000) return T('Já não dá tempo: teria de sair às {0}.', fullClock(leave));
    }
    setG('tbp_rob_q', [...robQ(), { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), kind, v: +vid, from: from.join('|'), to: to.join('|'), tr: c.tr, arr: c.arr, leave, st: 'wait' }]);
    toast(T('Ordem marcada: sai às {0}.', fullClock(leave))); return null;
  }
  const robTime = (s, day) => { s = String(s).trim().replace(',', '.'); const m = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/); if (!m) return NaN; const d = day ? new Date(day + 'T00:00:00') : new Date(); d.setHours(+m[1], +m[2], +(m[3] || 0), +((m[4] || '0').padEnd(3, '0'))); return d.getTime(); };
  function robForm2(kind) {
    const tr = {}; box.querySelectorAll('.tbp-stu').forEach(i => { const n = Math.floor(+i.value); if (n > 0) tr[i.dataset.u] = n; });
    const g = i => $(i).value, c = { from: g('tbp-sf'), to: g('tbp-st'), tr };
    setG('tbp_sendcfg', Object.assign({}, getG('tbp_sendcfg', {}), { from: c.from, to: c.to, tr, time: g('tbp-sh'), cr: g('tbp-cr'), c0: g('tbp-c0') }));
    if (kind === 'snipe') { c.arr = robTime(g('tbp-cr')); if (c.arr < srvNow()) c.arr += 864e5; if (g('tbp-c0').trim()) { c.leave = robTime(g('tbp-c0')); if (c.leave > c.arr) c.leave -= 864e5; } } else c.arr = robTime(g('tbp-sh'), g('tbp-sd'));
    const e = robAdd(kind, c); if (e) toast(e, false); else render();
  }
  const robEnvio = renderEnvio;
  if (ROB_OK) renderEnvio = () => {
    const ST = { wait: 'À espera', sending: 'A enviar', out: 'A caminho', canceling: 'A cancelar', done: 'Feito', fail: 'Falhou' };
    const rows = robQ().map(o => { const next = o.st === 'wait' ? o.leave : o.st === 'out' ? o.tc : 0;
      return `<tr><td><b>${esc(robName(o))}</b><div>${Object.entries(o.tr).map(([u, n]) => uImg(u) + ' ' + fmt(n)).join(' ')}</div><div class="mut">${o.kind === 'snipe' ? (o.tc ? T('cancela às {0}, volta às {1}', fullClock(o.tc), fullClock(o.arr)) : T('sai às {0}, volta às {1}', fullClock(o.leave), fullClock(o.arr))) : T('sai às {0}, chega às {1}', fullClock(o.leave), fullClock(o.arr))}</div></td><td><span${o.st === 'fail' ? ' class="warn"' : ''}>${T(ST[o.st] || 'À espera')}</span> ${next ? cd(next) : ''}${o.msg ? `<div class="mut">${esc(o.msg)}</div>` : ''}</td><td><button class="btn" type="button" data-rob="del" data-id="${esc(o.id)}">${T('Apagar')}</button></td></tr>`; }).join('');
    return robEnvio().replace(T('Avisa 2 minutos e 30 segundos antes, com o jogo aberto. O último clique é sempre teu.'), T('As ordens saem sozinhas à hora marcada.')) + `<table class="vis"><tr><th colspan="3">${T('Ordens automáticas')}</th></tr>
<tr><td colspan="3"><label><input type="checkbox" data-rob="on" ${robOn() ? 'checked' : ''}> ${T('Automático ligado')}</label></td></tr>
<tr><td colspan="3"><button class="btn" type="button" data-rob="attack">${T('Ataque automático')}</button> <button class="btn" type="button" data-rob="support">${T('Apoio automático')}</button> <button class="btn" type="button" data-rob="snipe">${T('Snipe automático')}</button><div class="mut">${T('Usa a origem, o destino, as tropas e a hora de cima. Deixa um separador do jogo aberto.')} ${T('Snipe: envia as tropas ao destino e cancela para voltarem à hora de "Voltar a casa às". A saída é opcional.')}</div></td></tr>
${rows || `<tr><td colspan="3" class="mut">${T('Sem ordens marcadas.')}</td></tr>`}${robQ().some(o => ROB_END.test(o.st)) ? `<tr><td colspan="3"><button class="btn" type="button" data-rob="clear">${T('Limpar terminadas')}</button></td></tr>` : ''}</table>`;
  };
  else if (!ROB_REAL) renderEnvio = () => robEnvio() + `<p class="mut">${T('O automático só liga em endereços privados (localhost, rede local, .test, .local). Este é {0}.', esc(location.hostname))}</p>`;
  if (ROB_OK) box.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-rob]'); if (!b) return; const k = b.dataset.rob;
    if (k === 'on') setG('tbp_rob_on', b.checked);
    else if (k === 'clear') { setG('tbp_rob_q', robQ().filter(o => !ROB_END.test(o.st))); render(); }
    else if (k === 'del') { const o = robGet(b.dataset.id); if (o && !ROB_END.test(o.st) && !confirmTwice(b)) return; setG('tbp_rob_q', robQ().filter(x => x.id !== b.dataset.id)); render(); }
    else robForm2(k);
  });
  try { if (W.__ATALAIA_TEST__) Object.assign(W.__ATALAIA_TEST__, { robAdd, robQ, robMs, robOk: ROB_OK }); } catch (e) {}

  Object.assign(EN, {
    "As ferramentas desta página falharam: {0}. O resto do painel funciona; manda-me esta mensagem.": "The tools for this page failed: {0}. The rest of the panel works; send me this message.",
    "Erro: {0}": "Error: {0}"
  });
  // Um erro nas ferramentas de uma página do jogo não pode deixar o painel vazio
  try { renderCtx(); } catch (e) { console.error('[Atalaia]', e); try { $('tbp-ctx').innerHTML = '<p class="warn">' + T('As ferramentas desta página falharam: {0}. O resto do painel funciona; manda-me esta mensagem.', esc(e.message)) + '</p>'; } catch (x) {} }
  try { render(); } catch (e) { console.error('[Atalaia]', e); try { $('tbp-body').innerHTML = '<p class="warn">' + T('Erro: {0}', esc(e.message)) + '</p>'; } catch (x) {} }
  // Configurações do mundo: 3 ficheiros públicos, relidos uma vez por semana
  // num mundo novo (sem nada guardado) lê-se já: até lá os números são os do mundo clássico
  setTimeout(() => { loadWorld(false).then(ch => { if (ch) { safeRender(); try { renderCtx(); } catch (e) {} } }).catch(() => {}); }, getG(WKEY, null) ? 6000 : 200);
  // Vizinhança: relida sozinha no máximo de 6 em 6 horas (ficheiros públicos do mundo)
  setTimeout(() => { const m = get('map', null); if (getG('tbp_auto', true) && !document.hidden && (!m || Date.now() - m.t > 6 * 3600000)) analyseMap(m ? m.R : 15).then(() => safeRender()).catch(() => {}); }, 4000);
  if (getG('tbp_auto', true)) setTimeout(() => refresh(false), 300);
  // enquanto a página está aberta: volta a verificar ao ritmo escolhido e redesenha os estados que dependem do tempo
  setInterval(() => { if (document.hidden) return; if (getG('tbp_auto', true)) refresh(false); else if (tab === 'agora' || tab === 'evol') safeRender(); }, 30000);
  try { if (W.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {}
  // Gancho para os testes automáticos (não é usado no jogo)
  try { if (W.__ATALAIA_TEST__) Object.assign(W.__ATALAIA_TEST__, { scavAfterSend, scavDur, sleepWin, inNight, wakeWindow, refresh, parseOffers, TMISS, T, LANG, GLANG, genPlan, worldNotes, PROF, bPopAt, farmCap, storCap, parseScav, parseTrain, parseTrainSplit, parseMain, parseCmds, parseInc, parseSmith, parseWorldXml, applyWorld, scavConst, scavPlan, parseReport, lootWhen, lootSum, lootVillages, loots, lootFind, lootReadAll, lootTips, lootRun, recommend, modelGoals, modelKey, modelList, modelW, situation, rowsAgora, parseProd, parseBuilds, parseUnits, refreshAcc, accData, triage, transfers, supportPlan, opPlan, roleTemplate, suggestRoles, renderConta, HAS, otherOwner, nightQueue, marketAdvice, renderNobre, renderPlano, renderEvol, status, nextStep, renderAgora, ctxAgain, otherVillages, guessUnit, parseWhen, cost, WORLD, U, B, SPD, DEF }); } catch (e) {}
  }
})();
