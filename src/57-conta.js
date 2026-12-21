  // ================= Separador Conta (várias aldeias) =================
  const ROLES = { off: 'Ofensiva', def: 'Defensiva', coin: 'Cunhagem', apoio: 'Apoio e farm' };
  // Planos-modelo por função: marcos de edifícios por ordem e, no fim, as tropas a ter. Filtrados pelo que o mundo tem.
  function roleTemplate(role) {
    const base = [['wood', 10], ['stone', 10], ['iron', 10], ['farm', 10], ['storage', 10], ['main', 10], ['barracks', 5], ['wall', 10], ['market', 5], ['smith', 5], ['stable', 3], ['church_f', 1],
      ['wood', 20], ['stone', 20], ['iron', 20], ['farm', 20], ['storage', 20], ['main', 20], ['wall', 20]];
    const T = {
      off: { b: [['barracks', 20], ['stable', 15], ['smith', 20], ['garage', 5], ['farm', 30], ['wood', 25], ['stone', 25], ['iron', 25], ['storage', 25], ['barracks', 25], ['stable', 20]], u: [['axe', 6000], ['light', 2500], ['marcher', 500], ['ram', 300], ['spy', 50]] },
      def: { b: [['barracks', 20], ['smith', 15], ['stable', 10], ['watchtower', 5], ['farm', 30], ['wood', 25], ['stone', 25], ['iron', 25], ['storage', 25], ['barracks', 25]], u: [['spear', 7000], ['sword', 6000], ['archer', 3000], ['heavy', 300], ['spy', 100]] },
      coin: { b: [['smith', 20], ['market', 10], ['snob', 1], ['storage', 25], ['wood', 30], ['stone', 30], ['iron', 30], ['storage', 30], ['market', 20], ['farm', 30]], u: [['spear', 1000], ['sword', 1000], ['spy', 50]] },
      apoio: { b: [['stable', 10], ['barracks', 15], ['wood', 25], ['stone', 25], ['iron', 25], ['farm', 25], ['storage', 25]], u: [['spear', 2000], ['sword', 2000], ['light', 1000], ['spy', 50]] }
    }[role];
    if (!T) return null;
    const ok = b => B[b] && HASB(b) && !(b === 'church_f' && !WORLD.church) && !(b === 'watchtower' && !WORLD.watchtower);
    const steps = base.concat(T.b).filter(([b]) => ok(b)).map(([b, l]) => ({ t: 'build', b, lvl: Math.min(l, B[b][3] || l) }))
      .concat(T.u.filter(([u]) => U[u] && HAS(u)).map(([u, n]) => ({ t: 'unit', u, n })));
    return { steps };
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
      if (iv.length) { const real = iv.filter(x => x.lvl >= 2), tr = Math.max(0, ...iv.map(x => iv.filter(y => x.from && y.from && sameXY(x.from, y.from) && Math.abs(y.end - x.end) <= 1000).length)); add(real.length ? 0 : 1, `${iv.length} <img src="${IMG}unit/att.png" alt="ataques" class="tbp-att"> 1.º às ${clock(iv[0].end)}${tr > 1 ? ' · <b class="warn">comboio</b>' : ''}`, 'overview_villages&mode=incomings&subtype=attacks', iv[0].end); }
      if (v.pop && v.pop[1] && v.pop[0] >= v.pop[1] * 0.97 && (!v.L || (v.L.farm || 0) < (B.farm[3] || 30))) add(1, 'População cheia', 'main');
      if (r && v.cap && p) {
        const fill = Math.min(...r.map((x, k) => (v.cap - x) / (p[k] || 1e-9)));
        if (fill <= 60) add(1, 'Armazém cheio', 'main');
        else if (fill < 7200) add(1, 'Armazém enche às ' + clock(now + fill * 1000), 'main', now + fill * 1000);
        else if (!w.inside && w.tS - now < 90 * 60000 && fill < w.sec) add(2, 'Enche de noite, às ' + clock(now + fill * 1000), 'main', now + fill * 1000);
      }
      if (v.qB === false) add(1, 'Obras paradas', 'main');
      if (v.qR === false && /^(off|def)$/.test(roleOf(v.id))) add(2, 'Recrutamento parado', 'train');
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
  const OPK = { ataque: ['Ataque com aríetes', 'ram', u => (u.ram || 0) > 0 || (u.axe || 0) >= 500], nobre: ['Nobres', 'snob', u => (u.snob || 0) > 0], rapido: ['Cavalaria', 'light', u => (u.light || 0) >= 100], apoio: ['Apoio', 'sword', u => defU().some(x => (u[x] || 0) >= 100)] };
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
      return `<p class="mut">${!premium() ? 'A vista da conta usa as Visualizações da Conta Premium, que não está ativa.' : n < 2 ? 'Com uma só aldeia, tudo o que interessa está no Resumo. Esta vista enche-se quando tiveres a segunda.' : 'Ainda não li as Visualizações. Carrega em Atualizar.'}</p>`;
    }
    const now = Date.now(), vs = Object.values(a.v), rows = triage() || [], nx = nextVillage(rows), sit = situation();
    let h = `<p class="mut">${vs.length} aldeias · lido há ${hm((now - a.t) / 1000).replace(/:\d\d$/, '')}${a.ok && (!a.ok.builds || !a.ok.units) ? ' · <span class="warn">' + [!a.ok.builds && 'edifícios', !a.ok.units && 'tropas'].filter(Boolean).join(' e ') + ' não lidos</span>' : ''}</p>`;
    // 1. Triagem
    h += `<table class="vis"><tr><th>Precisam de ti${nx ? ` <a class="btn" href="${nx.href}">Seguinte</a>` : ''}</th></tr>${rows.length ? rows.slice(0, 25).map(r => `<tr${+r.v.id === +vid ? ' class="tbp-cur"' : ''}><td><a href="${r.href}">${dot(r.sev === 0 ? 'r' : r.sev === 1 ? 'y' : 'b')}<b>${esc(r.v.name)}</b> ${r.v.x}|${r.v.y}</a><div class="mut">${r.why.map(x => x.txt).join(' · ')}</div></td></tr>`).join('') : '<tr><td class="ok">Nenhuma aldeia precisa de ti agora.</td></tr>'}</table>`;
    // 2. Apoio
    const sp = supportPlan(sit);
    if (sp.length) h += `<table class="vis"><tr><th>Apoio a enviar</th></tr>${sp.map(s => `<tr><td><b>${s.tv ? esc(s.tv.name) : ''} ${s.to.join('|')}</b> <span class="mut">${s.n} ataque(s), 1.º às ${clock(s.first)}</span>${s.helpers.length ? s.helpers.map(x => `<div><a href="${vlink(x.v.id, 'place')}${s.tv ? '&target=' + s.tv.id : ''}">${esc(x.v.name)}</a> ${x.us.map(u => uImg(u) + ' ' + fmt(x.v.own[u])).join(' ')} <span class="mut">sai até ${clock(x.leave)}</span></div>`).join('') : '<div class="warn">Nenhuma aldeia tua chega a tempo com defesa.</div>'}</td></tr>`).join('')}</table>`;
    // 3. Recursos
    const tr = transfers(); setG('acc_tr', tr);
    h += `<details><summary><b>Recursos entre aldeias</b></summary>${tr.length ? `<table class="vis">${tr.map(t => `<tr><td><a href="${vlink(t.from, 'market')}&mode=send&target=${t.to}">${esc(t.fromN)} → ${esc(t.toN)}</a> <span class="mut">${t.d} campos</span><div>${t.a.map((n, k) => n ? rIco(k) + fmt(n) : '').join(' ')}</div></td></tr>`).join('')}</table><p class="mut">No mercado da aldeia de origem, o Atalaia preenche as quantidades.</p>` : '<p class="mut">Nada a enviar: nenhuma aldeia tem excedente para as que precisam.</p>'}</details>`;
    // 4. Operação
    const op = (getG('tbp_ops', []) || [])[0] || null, opR = op ? opPlan(op) : [];
    h += `<details${op ? ' open' : ''}><summary><b>Operação</b></summary><table class="vis"><tr><td>Alvo <input id="tbp-ox" size="7" placeholder="500|500" value="${op ? op.x + '|' + op.y : ''}"> chega <input id="tbp-ot" size="8" placeholder="08:00:00" value="${op ? new Date(op.arr).toLocaleTimeString('pt-PT') : ''}"> <select id="tbp-ok">${Object.entries(OPK).map(([k, v]) => `<option value="${k}"${op && op.kind === k ? ' selected' : ''}>${v[0]}</option>`).join('')}</select> <button class="btn" id="tbp-og" type="button">Calcular</button>${op ? ' <button class="btn" id="tbp-oc" type="button">Limpar</button>' : ''}</td></tr>
      ${op ? (opR.length ? opR.map(x => `<tr${x.leave < now ? ' style="opacity:.5"' : ''}><td><a href="${vlink(x.v.id, 'place')}">${esc(x.v.name)}</a> <span class="mut">${(x.t / 60000 / (SPD[(OPK[op.kind] || OPK.ataque)[1]] || SPD.ram)[1]).toFixed(1)} campos</span><div>sai às <b>${fullClock(x.leave).slice(0, 8)}</b> ${x.leave > now ? cd(x.leave, 'faltam ') : '<span class="warn">já passou</span>'}</div></td></tr>`).join('') : '<tr><td class="mut">Nenhuma aldeia tem estas tropas em casa.</td></tr>') : ''}</table></details>`;
    // 5. Funções
    const sug = suggestRoles(vs), rl = getG('tbp_roles', {});
    h += `<details><summary><b>Funções das aldeias</b></summary><table class="vis">${vs.sort((x, y) => (y.pts || 0) - (x.pts || 0)).map(v => { const r = roleOf(v.id), hasPlan = (getOf(v.id, 'plan', { steps: [] }).steps || []).length; return `<tr><td>${esc(v.name)} <span class="mut">${v.x}|${v.y} · ${fmt(v.pts)} pts</span><div><select data-role="${v.id}">${Object.entries(ROLES).map(([k, n]) => `<option value="${k}"${r === k ? ' selected' : ''}>${n}${!rl[v.id] && sug[v.id] === k ? ' (sugerida)' : ''}</option>`).join('')}</select> <button class="btn" type="button" data-tpl="${v.id}">${hasPlan ? 'Substituir plano' : 'Criar plano'}</button></div></td></tr>`; }).join('')}</table><p class="mut">Sugestão: a de mais pontos cunha, as mais afastadas do centro defendem, as outras atacam.</p></details>`;
    return h;
  }
