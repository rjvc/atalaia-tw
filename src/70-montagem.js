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

