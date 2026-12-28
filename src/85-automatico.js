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

