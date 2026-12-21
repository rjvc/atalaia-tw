  // ---------- Hora de envio: contagem ----------
  let sendC = getG('tbp_send', null), actx = null, lastBeep = 0;
  function beep(f) { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = f; g.gain.value = 0.15; o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.12); } catch (e) {} }
  // outro separador pode ter iniciado ou parado uma contagem
  setInterval(() => { const n = getG('tbp_send', null); if (!n) sendC = null; else if (!sendC || n.arr !== sendC.arr || n.kind !== sendC.kind) sendC = n; }, 500);
  setInterval(() => {
    if (!sendC) return;
    const send = sendC.arr - sendC.dur * 1000 - (sendC.lat || 0), left = send - srvNow();
    if (!isFinite(left) || left < -30000) { sendC = null; setG('tbp_send', null); $('tbp-cdh').textContent = ''; render(); return; }
    if (!$('tbp-cdbig')) { if (Date.now() - (sendC._r || 0) > 2000) { sendC._r = Date.now(); render(); } if (!$('tbp-cdbig')) return; }
    $('tbp-cdlab').textContent = sendC.label + (sendC.dur ? ' · duração ' + hm(sendC.dur) : '');
    $('tbp-cdbig').textContent = left >= 0 ? (sendC.kind === 'cancel' ? 'Cancela em ' : 'Envia em ') + hms(left, true) : 'Passou há ' + hms(-left, true);
    $('tbp-cdbig').style.color = left < 10000 ? '#c0392b' : '';
    $('tbp-cdsub').textContent = sendC.kind === 'cancel' ? 'Cancela às ' + fullClock(send) : 'Clica às ' + fullClock(send) + ' · chega às ' + fullClock(sendC.arr);
    $('tbp-cdh').textContent = left >= 0 && left < 3600000 ? hms(left, false) + ' ' : '';
    const sec = Math.ceil(left / 1000); if (left > 0 && sec <= 3 && sec !== lastBeep) { lastBeep = sec; beep(sec === 1 ? 990 : 660); }
  }, 47);

  // ---------- Contagens a cada segundo ----------
  setInterval(() => { box.querySelectorAll('.tbp-t').forEach(e => { const l = +e.dataset.end - Date.now(); e.textContent = (e.dataset.pre || '') + (l > 0 ? hms(l) : 'agora'); }); }, 1000);

  // ---------- Ataques a chegar: notificação e unidade provável ----------
  {
    const pid = gd.player.id, incN = +(gd.player.incomings || 0), last = getG('tbp_inc_' + pid, 0);
    if (incN > last) notify('inc_' + incN + '_' + Math.floor(Date.now() / 600000), 'Ataque a chegar', incN + ' ataque(s) a caminho de ' + V.name + '.');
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
        tag.textContent = g ? 'Provável: ' + g[1] + ' (ou mais lento)' : 'Mais lento que um nobre?';
        tag.title = 'Estimativa pela distância e pelo tempo restante quando o ataque foi visto pela primeira vez.';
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
      const bx = [...document.querySelectorAll('.popup_box_content')].find(b => /Recursos recolh[íi]veis/.test(b.textContent)); if (!bx) return;
      const m = bx.textContent.replace(/\s+/g, ' ').match(/Recursos recolh[íi]veis:?\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)/); if (!m) return;
      const r = [m[1], m[2], m[3]].map(x => +x.replace(/\./g, '')), old = get('rewards', null);
      if (r.some(x => !isFinite(x))) return; if (!old || old.r.join() !== r.join() || old.b !== badge()) { set('rewards', { r, t: Date.now(), b: badge() }); safeRender(); }
    };
    new MutationObserver(ms => { if (ms.every(m => box.contains(m.target))) return; clearTimeout(tmr); tmr = setTimeout(read, 400); }).observe(document.body, { childList: true, subtree: true });
  }

