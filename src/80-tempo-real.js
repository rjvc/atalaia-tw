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

