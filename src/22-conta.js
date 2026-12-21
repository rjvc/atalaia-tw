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
    const iP = col(/pontos/i), iS = col(/armaz/i), iM = col(/comerc/i), iF = col(/fazenda|popula/i), iB = col(/constru/i), iR = col(/recrut/i);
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
    const KEYS = [['own', /tuas|suas|pr[oó]pri/i], ['inVil', /na aldeia|dentro/i], ['out', /fora/i], ['transit', /tr[aâ]nsito|caminho/i], ['total', /total/i]];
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
