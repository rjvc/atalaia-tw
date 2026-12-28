  // ================= Motor automático =================
  // Cumpre sozinho as ordens que o jogador marcou no Envio: ataque, apoio e snipe por cancelamento (envia e cancela).
  // Trabalha por pedidos, sem mudar de página, por isso várias ordens podem sair ao mesmo tempo e de aldeias diferentes.
  const ROB_OK = true, ROB_REAL = /(^|\.)tribalwars\.[a-z.]+$/i.test(location.hostname);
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
  const robForm = f => { const p = new URLSearchParams(); f.querySelectorAll('input[name], select[name], textarea[name]').forEach(i => { if (/^(submit|button|image)$/i.test(i.type) \vert{}\vert{} (/^(checkbox\vert{}radio)$/i.test(i.type) && !i.checked)) return; p.set(i.name, i.value); }); return p; };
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
  async function
