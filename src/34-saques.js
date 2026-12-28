  // ================= Eficiência dos saques =================
  // Só os relatórios que o jogador abre: lê-se a página que já está aberta, sem pedir nada ao servidor.
  Object.assign(EN, {
    'Eficiência dos saques': 'Loot efficiency', 'Este saque': 'This attack', 'Eficiência': 'Efficiency', 'Por leve e hora': 'Per light cavalry and hour', 'Voltaram cheios': 'Came back full',
    'Custo das baixas': 'Cost of losses', 'Saldo': 'Balance', '{0} de {1} ({2}%)': '{0} of {1} ({2}%)',
    '{0} relatórios abertos nos últimos {1} dias. Cada relatório de saque que abres entra na conta.': '{0} reports opened in the last {1} days. Each loot report you open is counted.',
    'Ainda sem dados. Abre relatórios de saques a bárbaras: cada um entra na conta.': 'No data yet. Open loot reports from barbarian villages: each one is counted.',
    'No assistente, {0}% das últimas {1} cargas voltaram cheias.': 'In the assistant, {0}% of the last {1} hauls came back full.',
    'perde mais do que traz: para de atacar ou limpa-a primeiro': 'loses more than it brings: stop attacking or clear it first', 'perde tropas: explora antes de atacar': 'losing troops: scout before attacking',
    'sempre cheia: manda mais leves': 'always full: send more light cavalry', 'quase vazia: ataca menos vezes': 'nearly empty: attack less often',
    'Aldeia': 'Village', 'Saques': 'Attacks', 'Leve/h': 'LC/h', 'Mais {0} aldeias': '{0} more villages'
  });
  const LOOT_DAYS = 14, lootMon = s => ['jan', 'f', 'mar', 'a[bp]r', 'ma[iy]', 'jun', 'jul', 'a[gu][og]?', 's', 'o', 'n', 'd'].findIndex(m => new RegExp('^' + m, 'i').test(s));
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
      } else if (R.haul.test(lb)) { const m = txt.match(/(\d[\d.]*)\s*\/\s*(\d[\d.]*)\s*$/); if (m) haul = [dg(m[1]), dg(m[2])]; }
    });
    if (!o.o || !o.x || !barb || !isMine(o.o) || (!sent && !haul)) return null;
    const cap = q => Object.entries(q).reduce((a, [u, n]) => a + n * U[u][3], 0), left = {}; Object.entries(o.u).forEach(([u, n]) => { left[u] = n - (o.l[u] || 0); });
    o.n = haul ? haul[0] : 0; o.c = haul ? haul[1] : Math.max(0, cap(left)); o.s = Math.max(o.c, cap(o.u));
    if (!o.s) return null; // só batedores: não é um saque
    o.t = o.t || Date.now(); o.i = view || o.t + ':' + o.x.join('|');
    return o;
  }
  const loots = () => getG('tbp_loots', []).filter(x => Date.now() - x.t < LOOT_DAYS * 86400000);
  function lootAdd(o) { if (!o) return; const l = loots().filter(x => x.i !== o.i); l.push(o); l.sort((a, b) => a.t - b.t); setG('tbp_loots', l.slice(-600)); }
  // Minutos por campo da unidade mais lenta enviada
  const lootSpd = u => (SPD[u] || SPD[{ spear: 'axe', archer: 'axe', marcher: 'light', knight: 'light', catapult: 'ram' }[u]] || SPD.light)[1];
  // Soma de vários saques. h: horas de viagem (ida e volta) de cada 80 de carga enviada, ou seja, de cada leve
  function lootSum(list) {
    const s = { k: list.length, n: 0, s: 0, full: 0, h: 0, cost: 0, lost: 0 };
    list.forEach(x => { const us = Object.keys(x.u), sp = us.length ? Math.max(...us.map(lootSpd)) : lootSpd('light');
      s.n += x.n; s.s += x.s; if (x.c > 0 && x.n >= x.c) s.full++; s.h += x.s / (U.light[3] || 80) * 2 * dist(x.o, x.x) * sp / 60;
      Object.entries(x.l).forEach(([u, n]) => { s.lost += n; s.cost += n * U[u][1].reduce((a, b) => a + b, 0); }); });
    s.eff = s.s ? Math.round(s.n / s.s * 100) : 0; s.rate = s.h ? s.n / s.h : 0; s.net = s.n - s.cost;
    s.tip = s.cost && s.net < 0 ? ['r', T('perde mais do que traz: para de atacar ou limpa-a primeiro')] : s.cost ? ['y', T('perde tropas: explora antes de atacar')] : s.k >= 2 && s.full === s.k ? ['g', T('sempre cheia: manda mais leves')] : s.k >= 2 && s.eff < 50 ? ['y', T('quase vazia: ataca menos vezes')] : null;
    return s;
  }
  function lootVillages() {
    const g = {}; loots().forEach(x => { const k = x.x.join('|'); (g[k] = g[k] || []).push(x); });
    return Object.entries(g).map(([k, l]) => Object.assign(lootSum(l), { at: k, v: (l.find(x => x.v) || {}).v || 0 })).sort((a, b) => (b.net < 0) - (a.net < 0) || b.rate - a.rate);
  }
  const lootOpen = () => screen === 'report' ? loots().find(x => x.i === (location.search.match(/[?&]view=(\d+)/) || [])[1]) : null;
  function renderLoot() {
    const l = loots(), cur = lootOpen(), S = lootSum(l), tr = (a, b) => `<tr><td>${a}</td><td style="text-align:right"><b>${b}</b></td></tr>`;
    let h = '';
    if (cur) { const c = lootSum([cur]); h += `<table class="vis"><tr><th colspan="2">${T('Este saque')}</th></tr>${tr(T('Eficiência'), T('{0} de {1} ({2}%)', fmt(c.n), fmt(c.s), c.eff))}${tr(T('Por leve e hora'), fmt(c.rate))}${c.cost ? tr(T('Custo das baixas'), `<span class="warn">${fmt(c.cost)}</span>`) + tr(T('Saldo'), `<span class="${c.net < 0 ? 'warn' : 'ok'}">${fmt(c.net)}</span>`) : ''}</table>`; }
    h += `<table class="vis"><tr><th colspan="2">${T('Eficiência dos saques')}</th></tr>`;
    const bits = Object.values(get('fa_hist', {})).map(x => String(x.b || '')).join(''), as = bits.length >= 5 ? `<div class="mut">${T('No assistente, {0}% das últimas {1} cargas voltaram cheias.', Math.round((bits.split('1').length - 1) / bits.length * 100), bits.length)}</div>` : '';
    if (!l.length) return h + `<tr><td colspan="2" class="mut">${T('Ainda sem dados. Abre relatórios de saques a bárbaras: cada um entra na conta.')}${as}</td></tr></table>`;
    h += tr(T('Eficiência'), T('{0} de {1} ({2}%)', fmt(S.n), fmt(S.s), S.eff)) + tr(T('Voltaram cheios'), T('{0} de {1} ({2}%)', S.full, S.k, Math.round(S.full / S.k * 100))) + tr(T('Por leve e hora'), fmt(S.rate));
    if (S.cost) h += tr(T('Custo das baixas'), `<span class="warn">${fmt(S.cost)}</span>`) + tr(T('Saldo'), `<span class="${S.net < 0 ? 'warn' : 'ok'}">${fmt(S.net)}</span>`);
    h += `<tr><td colspan="2" class="mut">${T('{0} relatórios abertos nos últimos {1} dias. Cada relatório de saque que abres entra na conta.', l.length, LOOT_DAYS)}${as}</td></tr></table>`;
    const vs = lootVillages(), row = v => `<tr><td>${v.tip ? dot(v.tip[0]) : ''}${v.v ? `<a href="${link('info_village')}&id=${v.v}">${v.at}</a>` : v.at}${v.tip ? `<div class="mut">${v.tip[1]}</div>` : ''}</td><td>${v.k}</td><td>${v.eff}%</td><td>${fmt(v.rate)}</td></tr>`;
    const hd = `<tr><th>${T('Aldeia')}</th><th>${T('Saques')}</th><th>${T('Eficiência')}</th><th>${T('Leve/h')}</th></tr>`;
    h += `<table class="vis">${hd}${vs.slice(0, 10).map(row).join('')}</table>`;
    if (vs.length > 10) h += `<details><summary class="mut">${T('Mais {0} aldeias', vs.length - 10)}</summary><table class="vis">${hd}${vs.slice(10).map(row).join('')}</table></details>`;
    return h;
  }
  if (screen === 'report') { try { const m = location.search.match(/[?&]view=(\d+)/); if (m) lootAdd(parseReport(document, m[1])); } catch (e) { console.error('[Atalaia]', e); } }
