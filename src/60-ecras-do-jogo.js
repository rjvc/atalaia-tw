  // ---------- Contexto do ecrã atual ----------
  // Botão de construir do próprio jogo para um edifício (só se estiver visível e ativo)
  // Só o botão normal de construir: nunca o "mais barato" (pontos Premium) nem conclusões pagas
  const buildBtn = b => { const row = document.getElementById('main_buildrow_' + b); if (!row) return null; const ok = a => !isPremiumEl(a) && !/disabled/.test(a.className) && a.style.display !== 'none'; const c = [...row.querySelectorAll('a.btn-build')].filter(ok); return c.find(a => a.offsetParent !== null) || c[0] || null; };
  // Envio rápido: um só limitador e uma só repetição para todo o script. O painel volta a desenhar-se enquanto se
  // segura o botão; com estado por desenho ficavam dois temporizadores a enviar (até 10/s) e o antigo não parava ao largar
  const FA = { recent: [], last: 0, stop: null, key: null, keyUp: null };
  ['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, () => { if (FA.stop) FA.stop(); }, true));
  addEventListener('blur', () => { if (FA.stop) FA.stop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && FA.stop) FA.stop(); });
  // um só ouvinte de teclas para todo o script; cada desenho do painel só troca a função
  document.addEventListener('keydown', e => { if (FA.key) FA.key(e); }, true);
  document.addEventListener('keyup', e => { if (FA.keyUp) FA.keyUp(e); });
  function renderCtx() {
    // a repetição continua se o painel se redesenhar no Assistente (para no largar, em qualquer sítio); noutro ecrã para
    if (FA.stop && screen !== 'am_farm') FA.stop();
    FA.key = FA.keyUp = null;
    const el = $('tbp-ctx');
    if (screen === 'place' && mode === 'scavenge') {
      const cfg = getG('tbp_scav_cfg', { mode: 'max', h: 8, use: { spear: 1, sword: 1, axe: 1, archer: 1, light: 0, marcher: 0, heavy: 1, knight: 1 } });
      el.innerHTML = `<table class="vis"><tr><th colspan="2">Calculadora de busca · <a href="${link('am_farm')}">Assistente de Saque</a></th></tr><tr><td><select id="tbp-m"><option value="max">Máximo por hora</option><option value="alvo">Duração alvo (h)</option></select> <input type="number" id="tbp-hh" min="0" step="0.5" value="${cfg.h}" style="width:46px"></td><td><button class="btn" id="tbp-calc">Recalcular</button></td></tr><tr><td colspan="2">${scavU().map(u => `<label style="white-space:nowrap"><input type="checkbox" data-u="${u}" ${cfg.use[u] ? 'checked' : ''}>${uImg(u)}</label>`).join(' ')}</td></tr></table><div id="tbp-sout"></div>`;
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
        if (!p) { out.innerHTML = `<p class="mut">${free.length && scavPop(home) < SCAV_MIN_POP ? 'Menos de ' + SCAV_MIN_POP + ' de população marcada em casa: o jogo não aceita a busca.' : 'Sem opções livres ou sem tropas marcadas em casa.'}</p>`; return; }
        out.innerHTML = `<table class="vis"><tr><th colspan="3">${fmt(p.tot)} por ronda · ${fmt(p.perH)}/h · volta às ${clock(Date.now() + p.mx * 1000)}</th></tr>${p.tot < 100 ? '<tr><td colspan="3" class="mut">Poucas tropas em casa: espera pelas que estão fora.</td></tr>' : ''}` + p.out.filter(o => o.R).map(o => `<tr><td>Opção ${o.i + 1}<br><span class="mut">${hm(o.t)} · ${fmt(o.R)} rec.</span></td><td>${scavU().filter(u => o.units[u]).map(u => uImg(u) + o.units[u]).join(' ')}</td><td style="white-space:nowrap"><button class="btn" data-fill="${o.i}">Preencher</button><button class="btn btn-confirm-yes" data-go="${o.i}">Lançar</button></td></tr>`).join('') + `<tr><td colspan="3"><button class="btn btn-confirm-yes" id="tbp-goall">Lançar todas (${p.out.filter(o => o.R).length})</button></td></tr></table>`;
        const fillOpt = o => {
          document.querySelectorAll('.candidate-squad-widget input.unitsInput, #scavenge_screen input.unitsInput').forEach(inp => { inp.value = o.units[inp.name] ? String(o.units[inp.name]) : ''; ['input', 'keyup', 'change'].forEach(ev => inp.dispatchEvent(new Event(ev, { bubbles: true }))); });
        };
        out.querySelectorAll('[data-fill]').forEach(b => b.addEventListener('click', () => {
          const o = current.out.find(x => x.i === +b.dataset.fill); if (!o) return;
          fillOpt(o);
          const opt = document.querySelectorAll('.scavenge-option')[o.i]; if (opt) { opt.style.outline = '3px solid #c0392b'; }
          toast('Opção ' + (o.i + 1) + ' preenchida. Carrega em Começar.');
        }));
        const homeNow = () => { const h = {}; document.querySelectorAll('.units-entry-all[data-unit]').forEach(a => { h[a.dataset.unit] = +((a.textContent.match(/\d+/) || [0])[0]); }); return h; };
        const launch = o => new Promise(res2 => {
          const opt = document.querySelectorAll('.scavenge-option')[o.i], go = opt && opt.querySelector('.free_send_button');
          if (!go) { toast('A opção ' + (o.i + 1) + ' já não está livre.', false); return res2(false); }
          const h = homeNow(); if (scavU().some(u => (o.units[u] || 0) > (h[u] || 0))) { toast('As tropas em casa mudaram. Carrega em Recalcular.', false); return res2(false); }
          fillOpt(o);
          setTimeout(() => {
            const ok = [...document.querySelectorAll('.candidate-squad-widget input.unitsInput, #scavenge_screen input.unitsInput')].every(inp => (+inp.value || 0) === (o.units[inp.name] || 0));
            if (!ok) { toast('Não consegui preencher os campos. Usa Preencher e Começar.', false); return res2(false); }
            if (gameClick(go)) toast('Opção ' + (o.i + 1) + ' lançada.');
            setTimeout(() => { const d = parseScav(document.documentElement.innerHTML); if (d) set('d_scav', d); res2(true); }, 1200);
          }, 200);
        });
        out.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', async () => {
          const o = current.out.find(x => x.i === +b.dataset.go); if (!o) return;
          b.disabled = true; const ok = await launch(o); if (ok) b.textContent = 'Lançada'; else b.disabled = false;
        }));
        const all = $('tbp-goall');
        if (all) all.addEventListener('click', async () => {
          all.disabled = true; const list = current.out.filter(o => o.R).sort((a, b) => LF[b.i] - LF[a.i]); let n = 0;
          for (const o of list) { const b = out.querySelector(`[data-go="${o.i}"]`); if (b && b.textContent === 'Lançada') continue; if (!(await launch(o))) break; n++; if (b) { b.disabled = true; b.textContent = 'Lançada'; } }
          all.textContent = n === list.length ? 'Todas lançadas' : n + ' de ' + list.length + ' lançadas';
        });
      };
      $('tbp-calc').addEventListener('click', calc); $('tbp-m').addEventListener('change', calc);
      el.querySelectorAll('input[data-u]').forEach(c => c.addEventListener('change', calc));
      setTimeout(calc, 400);
    } else if (screen === 'barracks' || screen === 'stable' || screen === 'train') {
      const rc = recommend(), here = rc.out.filter(([u]) => screen === 'train' || U[u][4] === screen);
      let h = `<table class="vis"><tr><th>Recrutar${screen === 'train' ? '' : ` · <a href="${link('train')}">todas as unidades</a>`}</th></tr><tr><td>`;
      if (rc.popFree < 5) h += `<span class="warn">População quase cheia.</span> <a href="${link('main')}">Sobe a Fazenda</a>`;
      else if (!here.length) h += `<span class="mut">Nada a recrutar agora${rc.nb ? ': reserva para ' + esc(B[rc.nb.b][0]) + ' ' + rc.nb.L : ''}${screen === 'stable' && +V.buildings.stable >= 3 && researched('light') === false ? '; cavalaria leve em pesquisa' : ''}.</span>`;
      else h += `${here.map(([u, n]) => uImg(u) + ' <b>' + fmt(n) + '</b>').join(' &nbsp;')} <button class="btn btn-confirm-yes" id="tbp-rf2" type="button">Recrutar</button>`;
      h += '</td></tr></table>';
      // Fila noturna: só aparece quando o armazém enche durante a noite
      let nightN = 0;
      { const nq = nightQueue(), w = nq.w;
        if ((screen === 'barracks' || screen === 'train') && (w.inside || w.tS - Date.now() < 5 * 3600000) && nq.need) {
          nightN = nq.n;
          h += `<table class="vis"><tr><th>Fila noturna até às ${w.e}h</th></tr><tr><td>${uImg('spear')} <b>${2 * nightN}</b> &nbsp;${uImg('sword')} <b>${nightN}</b>${nightN < nq.need ? ' <span class="warn">não chega: falta população ou recursos</span>' : ''}${nightN ? ' <button class="btn btn-confirm-yes" id="tbp-nf" type="button">Recrutar</button>' : ''}</td></tr></table>`;
        } }
      const cfg = rc.cfg;
      h += `<details><summary class="mut">Opções do recrutamento</summary>Batedores mín. <input type="number" id="tbp-rs" value="${cfg.spy}" style="width:46px"> Leves alvo <input type="number" id="tbp-rl" value="${cfg.light}" style="width:46px"> Lanças:espadas <select id="tbp-rm">${['2:1', '1:1', '1:0', '0:1'].map(x => `<option ${x === cfg.mix ? 'selected' : ''}>${x}</option>`).join('')}</select></details>`;
      el.innerHTML = h;
      const f1 = $('tbp-nf'); if (f1) f1.addEventListener('click', () => fillTrain({ spear: 2 * nightN, sword: nightN }));
      const map = {}; here.forEach(([u, n]) => map[u] = n);
      const f2 = $('tbp-rf2'); if (f2) f2.addEventListener('click', () => fillTrain(map));
      const saveRec = () => { const c = { spy: Math.max(0, +$('tbp-rs').value || 0), light: Math.max(0, +$('tbp-rl').value || 0), mix: $('tbp-rm').value }; setG('tbp_rec', c); document.querySelectorAll('.tbp-rec').forEach(x => x.remove()); document.querySelectorAll('#train_form tr').forEach(r => { r.style.boxShadow = ''; }); renderCtx(); restoreDet(); render(); };
      ['tbp-rs', 'tbp-rl', 'tbp-rm'].forEach(i => $(i).addEventListener('change', saveRec));
      here.forEach(([u, n]) => { const i = document.querySelector('#train_form input[name="' + u + '"]'); if (!i || i.parentNode.querySelector('.tbp-rec')) return; const row = i.closest('tr'); if (row) row.style.boxShadow = 'inset 4px 0 0 #c0392b'; const t = document.createElement('a'); t.className = 'tbp-rec'; t.textContent = ' recomendado: ' + n; t.style.cssText = 'cursor:pointer;color:#c0392b;font-weight:bold;white-space:nowrap'; t.title = 'Pôr ' + n + ' neste campo'; t.addEventListener('click', () => { i.value = String(n); ['input', 'keyup', 'change'].forEach(ev => i.dispatchEvent(new Event(ev, { bubbles: true }))); }); i.after(t); });
    } else if (screen === 'main') {
      const nb = nextBuildCost();
      let h = '';
      if (!nb) h = '<table class="vis"><tr><th>Plano</th></tr><tr><td class="ok">Sem obras pendentes no plano. Pede o próximo.</td></tr></table>';
      else {
        const e = etaFor(nb.c), rw = get('rewards', null), rr = rw ? rw.r : [0, 0, 0], r = res(), e2 = Math.max(0, ...nb.c.map((x, k) => (x - r[k] - rr[k]) / (prod()[k] || 1e-9)));
        h = `<table class="vis"><tr><th colspan="2">Próxima obra do plano</th></tr><tr><td class="big">${esc(B[nb.b][0])} ${nb.L}</td><td>${nb.c.map((x, k) => rIco(k) + fmt(x)).join(' ')}</td></tr><tr><td colspan="2">${e <= 0 ? (buildBtn(nb.b) ? '<button class="btn btn-confirm-yes" type="button" id="tbp-bnow">Construir ' + esc(B[nb.b][0]) + ' ' + nb.L + '</button>' : '<span class="ok">Recursos prontos: adiciona à fila (linha marcada a verde).</span>') : e2 <= 0 ? '<span class="ok">Dá já se recolheres recompensas.</span>' : 'Recursos em ' + cd(Date.now() + e * 1000)}</td></tr>`;
        h += '</table>';
        const row = document.getElementById('main_buildrow_' + nb.b);
        if (row) { row.classList.add('tbp-buildhl'); const bb = buildBtn(nb.b); if (bb) bb.classList.add('tbp-buildbtn'); const lab = document.createElement('span'); lab.className = 'tbp-rec'; lab.textContent = 'próximo do plano'; const cell = (row.cells && row.cells[0]) || row.querySelector('.bmain_list_img, a, b, strong') && row.querySelector('.bmain_list_img, a, b, strong').parentElement || row; if (cell && !cell.querySelector('.tbp-rec')) cell.appendChild(lab); }
      }
      el.innerHTML = h;
      const bn = $('tbp-bnow'); if (bn) bn.addEventListener('click', () => { const a = buildBtn(nb.b); if (a) gameClick(a); else toast('O botão de construir do jogo desapareceu: a fila pode estar cheia.', false); });
        } else if (screen === 'am_farm') {
      const cfg = getG('tbp_farm', { r: 5, wall: 1, loss: 1 });
      el.innerHTML = `<table class="vis"><tr><th>Filtro do farm · <a href="${link('place')}&mode=scavenge">Busca</a></th></tr><tr><td>Raio <input type="number" id="tbp-fr" min="1" step="0.5" value="${cfg.r}" style="width:46px"> <label><input type="checkbox" id="tbp-fw" ${cfg.wall ? 'checked' : ''}>sem muralha</label> <label><input type="checkbox" id="tbp-fl" ${cfg.loss ? 'checked' : ''}>sem perdas</label> <select id="tbp-fso"><option value="d"${cfg.sort !== 'y' ? ' selected' : ''}>por distância</option><option value="y"${cfg.sort === 'y' ? ' selected' : ''}>por rendimento</option></select>${Object.keys(myVillages()).length > 1 ? ` <label><input type="checkbox" id="tbp-fm" ${cfg.mine ? 'checked' : ''}>só as desta aldeia</label>` : ''}</td></tr><tr><td id="tbp-fs" class="mut"></td></tr></table><table class="vis"><tr><th colspan="2">Bárbaras por atacar <label class="tbp-thchk"><input type="checkbox" id="tbp-fo" ${cfg.hideOw ? 'checked' : ''}> esconder com <img src="${IMG}unit/att.png" alt="ataques a caminho" class="tbp-att"></label></th></tr><tbody id="tbp-fn"><tr><td class="mut">A carregar o mapa...</td></tr></tbody></table>`;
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
        const kc = getG('tbp_farmkeys', { on: 0, a: 'a', b: 'b', c: 'c' });
        el.insertAdjacentHTML('afterbegin', `<table class="vis"><tr><th>Envio rápido</th></tr><tr><td><span class="tbp-taps">${['a', 'b', 'c'].map(x => `<button class="btn" data-tap="${x}" title="Toca para enviar um ataque com o modelo ${x.toUpperCase()}; mantém premido para ir enviando">Enviar ${x.toUpperCase()}</button>`).join('')}</span> <span id="tbp-kst" class="mut">${kc.on ? 'teclas prontas' : ''}</span></td></tr><tr><td><details><summary>Teclas</summary><label><input type="checkbox" id="tbp-fk" ${kc.on ? 'checked' : ''}> ativas</label> &nbsp;A <input type="text" id="tbp-ka" maxlength="1" value="${esc(kc.a)}" class="tbp-key"> B <input type="text" id="tbp-kb" maxlength="1" value="${esc(kc.b)}" class="tbp-key"> C <input type="text" id="tbp-kc" maxlength="1" value="${esc(kc.c)}" class="tbp-key"><div class="mut">Manter premido envia em sequência pela ordem da lista. Para se houver erro. Não uses com o FA Keypress.</div></details></td></tr></table>`);
        const saveK = () => { kc.on = $('tbp-fk').checked ? 1 : 0; kc.a = ($('tbp-ka').value || 'a').toLowerCase(); kc.b = ($('tbp-kb').value || 'b').toLowerCase(); kc.c = ($('tbp-kc').value || 'c').toLowerCase(); setG('tbp_farmkeys', kc); $('tbp-kst').textContent = kc.on ? 'teclas prontas' : ''; };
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
          if (gameErr && now - gameErr < 3000) { blocked = true; say('O jogo deu erro (tropas, limite ou alvo). Parei: verifica.', false); return; }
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
            if (nb && tpl[m]) { FA.last = now; recent.push(now); quickNew.add(+nb.dataset.id); faSend(nb, +nb.dataset.id, m); sent++; const st3 = $('tbp-kst'); if (st3) st3.textContent = sent + ' enviados'; return; }
            blocked = true; say('Sem mais alvos para o modelo ' + m.toUpperCase() + ' (assistente e bárbaras por atacar).', false); return;
          }
          FA.last = now; recent.push(now); pick.g.head.dataset.tbpSent = '1'; if (!gameClick(pick.a)) { blocked = true; return; } sent++;
          const st2 = $('tbp-kst'); if (st2) st2.textContent = sent + ' enviados';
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
      const sentNow = new Map(); // id -> [{ t, m }] enviados daqui nesta página
      const faSend = (btn, id, m) => {
        const AM = W.Accountmanager, t = tpl[m];
        if (!t || !AM || !AM.farm || typeof AM.farm.sendUnits !== 'function') { toast('Modelo ' + m.toUpperCase() + ' não encontrado. Abre o assistente com a lista de aldeias visível.', false); return; }
        const cell = btn.closest('td'), bs = [...cell.querySelectorAll('button')];
        bs.forEach(x => { x.disabled = true; });
        const job = { id, m, done: false }; faState.pend.push(job);
        try { AM.farm.sendUnits(btn, id, t); } catch (e) { faState.pend = faState.pend.filter(j => j !== job); job.done = true; if (cfg.hideOw) listNew(); else bs.forEach(x => { x.disabled = false; }); toast('O jogo recusou o envio.', false); return; }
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
        return { n, txt: n ? n + ` <img src="${IMG}unit/att.png" alt="ataques" title="Ataques a caminho" class="tbp-att">` + (first ? ' · chega ' + new Date(first).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '') : '' };
      };
      const listNew = () => {
        if (!barbs) return;
        const inR = barbs.filter(b => !known.has(b.id) && !(cfg.mine && otherOwner([b.x, b.y]))).map(b => ({ ...b, d: dist([b.x, b.y], own) })).filter(b => b.d <= cfg.r).sort((a, b) => a.d - b.d);
        const near = cfg.hideOw ? inR.filter(b => !onWay(b).n) : inR, hid = inR.length - near.length;
        $('tbp-fn').innerHTML = near.length ? near.slice(0, 15).map(b => { const w = onWay(b); return `<tr><td><b>${b.x}|${b.y}</b><div class="mut">${b.d.toFixed(1)} campos · ${fmt(b.p)} pts</div>${w.n ? `<div class="tbp-onway">${w.txt}</div>` : ''}</td><td class="tbp-fab"><button class="btn" data-fa="a" data-id="${b.id}" title="Enviar com o modelo A">A</button><button class="btn" data-fa="b" data-id="${b.id}" title="Enviar com o modelo B">B</button><a href="${link('place')}&target=${b.id}" title="Abrir na praça de reuniões">Praça</a></td></tr>`; }).join('') + `${(t => t ? `<tr><td colspan="2" class="mut">${t}</td></tr>` : '')([near.length > 15 ? 'Mais ' + (near.length - 15) + ' no raio.' : '', hid ? hid + ' escondida' + (hid > 1 ? 's' : '') + ' com ataques a caminho.' : ''].filter(Boolean).join(' '))}` : `<tr><td colspan="2" class="mut">${hid ? 'Todas as restantes têm ataques a caminho (' + hid + ').' : 'Todas as bárbaras do raio já estão no assistente.'}</td></tr>`;
        $('tbp-fn').querySelectorAll('[data-fa]').forEach(b2 => b2.addEventListener('click', () => faSend(b2, +b2.dataset.id, b2.dataset.fa)));
      };
      const apply = () => {
        cfg.r = +$('tbp-fr').value || 5; cfg.wall = $('tbp-fw').checked ? 1 : 0; cfg.loss = $('tbp-fl').checked ? 1 : 0; cfg.sort = $('tbp-fso').value; cfg.mine = $('tbp-fm') && $('tbp-fm').checked ? 1 : 0; setG('tbp_farm', cfg);
        const hist = get('fa_hist', {}), cut = Date.now() - 4 * 86400000; Object.keys(hist).forEach(k => { if (!(hist[k].t > cut)) delete hist[k]; });
        if (!tbl) { $('tbp-fs').textContent = 'Lista do assistente não encontrada.'; return; }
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
            const dm = r.textContent.replace(/\s+/g, ' ').match(/(hoje|ontem|amanhã|em [\d.\/]+) às \d\d:\d\d(:\d\d)?/), when = dm ? (parseWhen(dm[0]) || dm[0]) : 0, hv = hist[g.id] || { t: 0, w: 0, b: '' };
            if (when && when !== hv.w) { hv.b = (hv.b + (isFull ? '1' : '0')).slice(-6); hv.w = when; } hv.t = Date.now(); hist[g.id] = hv;
            const bits = hv.b; g.rate = bits.length >= 2 ? bits.split('').filter(c => c === '1').length / bits.length : null;
            const tag = bits.length >= 3 && /000$/.test(bits) ? 'esgotada' : bits.length >= 3 && /^1+$/.test(bits) ? 'sempre cheia' : '';
            let lb = r.querySelector('.tbp-yl'); if (!lb && tag) { lb = document.createElement('span'); lb.className = 'tbp-yl'; lb.style.cssText = 'margin-left:4px;font-size:10px;font-weight:bold;white-space:nowrap'; (r.cells[3] || r.cells[0] || r).appendChild(lb); }
            if (lb) { lb.textContent = tag ? ' ' + tag : ''; lb.style.color = tag === 'esgotada' ? '#8a7a5c' : '#2c6e1c'; }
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
        const tip = pf == null ? '' : pf >= 80 ? ` ${pf}% voltaram cheias: podes subir o modelo A para ${nA + 1} leves.` : pf < 40 && nA > 1 ? ` Só ${pf}% voltaram cheias: desce o modelo A para ${nA - 1}.` : ` ${pf}% voltaram cheias: o modelo A (${nA} ${nA > 1 ? 'leves' : 'leve'}) está bem.`;
        $('tbp-fs').textContent = `A mostrar ${shown} de ${rows.length}. ${full} voltaram cheias (marca vermelha).${tip}`;
        listNew();
      };
      ['tbp-fr', 'tbp-fw', 'tbp-fl', 'tbp-fso', 'tbp-fm'].forEach(i => { if ($(i)) $(i).addEventListener('change', apply); });
      $('tbp-fo').addEventListener('change', () => { cfg.hideOw = $('tbp-fo').checked ? 1 : 0; setG('tbp_farm', cfg); listNew(); });
      // ataques que já chegaram deixam de contar: a lista volta a mostrar essas aldeias
      setInterval(() => { if (barbs && !document.hidden && !(document.activeElement && box.contains(document.activeElement) && document.activeElement.tagName === 'INPUT')) listNew(); }, 30000);
      const cache = get('barbs', null);
      if (cache && Date.now() - cache.t < 3600000) { barbs = cache.list; apply(); }
      else { apply(); pfetch('/map/village.txt').then(r => r.text()).then(t => { const list = []; t.split('\n').forEach(l => { const a = l.split(','); if (a.length > 5 && a[4] === '0') { const x = +a[2], y = +a[3]; if (dist([x, y], own) <= 15) list.push({ id: +a[0], x, y, p: +a[5] }); } }); barbs = list; set('barbs', { t: Date.now(), list }); listNew(); }).catch(() => { $('tbp-fn').innerHTML = '<tr><td class="mut">Não consegui ler o mapa.</td></tr>'; }); }
    } else if (screen === 'market' && mode === 'own_offer') {
      { const of = parseOffers(document); if (of) set('d_offers', of); }
      setG('tbp_mkoffer', null); // limpa pedidos automáticos de versões anteriores: só o botão cria ofertas
      const mk = marketAdvice();
      if (mk) {
        el.innerHTML = `<table class="vis"><tr><th>Oferta sugerida</th></tr><tr><td>${rIco(mk.from)} ${fmt(mk.n)} por ${rIco(mk.to)} ${fmt(mk.n)} <span class="mut">${esc(B[mk.nb.b][0])} ${mk.nb.L} ${hm(mk.saves)} mais cedo</span> <button class="btn btn-confirm-yes" type="button" id="tbp-mko">Criar oferta</button></td></tr></table>`;
        $('tbp-mko').addEventListener('click', () => marketOffer(mk));
      }
    } else if (screen === 'market' && (mode === 'send' || !mode)) {
      // Envio planeado no separador Conta a partir desta aldeia: preenche quantidades e destino (tu carregas em OK)
      const tr = (getG('acc_tr', []) || []).filter(t => +t.from === +vid);
      if (tr.length) {
        el.innerHTML = `<table class="vis"><tr><th colspan="2">Envios planeados</th></tr>${tr.map((t, i) => `<tr><td><b>${esc(t.toN)}</b> ${t.tx}|${t.ty}<div>${t.a.map((n, k) => n ? rIco(k) + fmt(n) : '').join(' ')}</div></td><td style="text-align:right"><button class="btn" type="button" data-mt="${i}">Enviar</button></td></tr>`).join('')}</table>`;
        el.querySelectorAll('[data-mt]').forEach(b => b.addEventListener('click', () => {
          const t = tr[+b.dataset.mt], set1 = (sel, v) => { const e = document.querySelector(sel); if (e) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; } return false; };
          const okR = ['wood', 'stone', 'iron'].map((k, j) => set1(`#content_value input[name="${k}"]`, t.a[j] || '')).some(Boolean);
          const okT = (set1('#content_value input[name="x"]', t.tx) && set1('#content_value input[name="y"]', t.ty)) || set1('#content_value input[name="input"]', t.tx + '|' + t.ty);
          if (okR && okT) { const f = (document.querySelector('#content_value input[name="wood"]') || {}).form, sb = f && f.querySelector('input[type="submit"], button[type="submit"]'); if (sb) { gameClick(sb); return; } }
          toast(okR && okT ? 'Preenchido. Carrega em OK.' : okR ? 'Quantidades preenchidas; escreve o destino ' + t.tx + '|' + t.ty + '.' : 'Não encontrei o formulário de envio. Abre o separador Enviar do mercado.', okR);
        }));
      }
    } else if (screen === 'place' && !/try=confirm/.test(location.search) && (!mode || mode === 'command')) {
      // Operação marcada no separador Conta: esta aldeia faz parte? mostra a hora de saída e preenche o alvo
      const op = (getG('tbp_ops', []) || [])[0], mine = op && accData() ? opPlan(op).find(x => +x.v.id === +vid) : null;
      if (mine) {
        el.innerHTML = `<table class="vis"><tr><th>Operação ${op.x}|${op.y}</th></tr><tr><td>Sai às <b>${fullClock(mine.leave).slice(0, 8)}</b> ${mine.leave > Date.now() ? cd(mine.leave, 'faltam ') : '<span class="warn">já passou</span>'} <button class="btn btn-confirm-yes" type="button" id="tbp-opf">${/^(ataque|rapido)$/.test(op.kind) ? 'Alvo e todas as tropas' : 'Preencher alvo'}</button></td></tr></table>`;
        $('tbp-opf').addEventListener('click', () => { const x = document.querySelector('#inputx, #content_value input[name="x"]'), y = document.querySelector('#inputy, #content_value input[name="y"]'); if (x && y) { x.value = op.x; y.value = op.y; const all = /^(ataque|rapido)$/.test(op.kind) ? document.querySelector('#selectAllUnits, a[id*="selectAll"]') : null; if (all) gameClick(all); toast(all ? 'Alvo e tropas prontos. Carrega em Atacar à hora.' : 'Alvo preenchido. Escolhe as tropas e envia à hora.'); } else toast('Não encontrei os campos do alvo.', false); });
      }
    } else if (screen === 'place' && /try=confirm/.test(location.search)) {
      const row = [...document.querySelectorAll('#content_value tr')].find(r => /Dura[çc][ãa]o/i.test(r.textContent));
      const d = row && parseHMS(row.textContent), stc = getG('tbp_send', null);
      if (d && stc) { stc.dur = d; setG('tbp_send', stc); }
      const btn = document.querySelector('#troop_confirm_submit, #troop_confirm_go, #command-data-form input[type=submit], #command-data-form button[type=submit]');
      if (btn) { btn.style.outline = '3px solid #c0392b'; btn.style.outlineOffset = '2px'; }
    }
  }

