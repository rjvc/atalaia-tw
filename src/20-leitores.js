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
        const m = el.textContent.match(/(\d+)\s*\/\s*(\d+)/); if (m) { tot[i.name] = +m[2]; break; }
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
  const QN = [['marcher', /arqueiros? a cavalo/], ['heavy', /cavalaria pesada/], ['light', /cavalaria leve/], ['spear', /lanceiro/], ['sword', /espadach/],
    ['axe', /viking|b[áa]rbaro/], ['archer', /arqueiro/], ['spy', /batedor/], ['ram', /ar[íi]ete/], ['catapult', /catapulta/], ['knight', /paladino/], ['snob', /nobre/]];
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
    return { barracks: pick('barracks'), stable: pick('stable') };
  }
  // Fila de obras. No computador cada obra é uma linha com a classe buildorder_X; na versão móvel a estrutura pode
  // ser outra, por isso também se reconhece o edifício pelo nome. Sem contentor da fila não se devolve nada
  // (assim uma página diferente nunca apaga uma fila que já se conhecia).
  const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const BNAME = () => Object.keys(B).map(k => [k, norm(B[k][0])]).sort((a, b) => b[1].length - a[1].length);
  function parseMain(doc) {
    let qBox = doc.querySelector('#buildqueue, #build_queue, [id*="buildqueue"], [id*="build_queue"], .buildqueue, [class*="build-queue"], [class*="buildqueue"]');
    if (!qBox) {
      // versão móvel: caixa com o título "Fila de construção"
      const h = [...doc.querySelectorAll('h1, h2, h3, h4, h5, .head, [class*="header"], [class*="title"], th')].find(x => /^\s*Fila de constru/i.test(x.textContent) && x.textContent.length < 60);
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
      BNAME().forEach(([k, nm]) => { for (const m of txt.matchAll(new RegExp(nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\(?\\s*nivel\\s+(\\d+)', 'g'))) { n++; q[k] = Math.max(q[k] || 0, +m[1]); } });
      const raw = qBox.textContent.replace(/\s+/g, ' ');
      for (const m of raw.matchAll(/(hoje|amanh[ãa]|\d{1,2}\.\d{1,2}\.?)\s*(?:às|as)\s*\d{1,2}:\d{2}(?::\d{2})?/gi)) { const e = parseWhen(m[0]); if (e) qEnd = Math.max(qEnd, e); }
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
    const rows = [...doc.querySelectorAll('tr')].filter(r => !r.querySelector('tr') && /Cancelar/.test(r.textContent) && parseWhen(r.textContent));
    return { t: Date.now(), lv, qEnd: rows.length ? parseWhen(rows[rows.length - 1].textContent) : 0 };
  }
  // ecrã atual
  if (screen === 'smith') { const s = parseSmith(document.documentElement.innerHTML, document); if (s) set('d_smith', s); }
  if (screen === 'place' && mode === 'scavenge') { const s = parseScav(document.documentElement.innerHTML); if (s) set('d_scav', s); }
  if (screen === 'barracks' || screen === 'stable') { const s = parseTrain(document); if (s) set('d_' + screen, s); }
  if (screen === 'main') { const s = parseMain(document); if (s) { set('d_main', s); set('queue', s.q); } }
  if (screen === 'overview') set('d_cmds', parseCmds(document));

