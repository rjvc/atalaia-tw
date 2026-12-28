  Object.assign(EN, {
    "Arrasta para mover. Duplo clique repõe a posição.": "Drag to move. Double-click resets the position.",
    "Minimizar (Esc)": "Minimise (Esc)",
    "Minimizar ou abrir": "Minimise or open",
    "Resumo": "Home",
    "Tropas": "Troops",
    "Vizinhos": "Map",
    "Evolução": "Progress",
    "Plano": "Plan",
    "Envio": "Send",
    "O jogo pediu pontos Premium: cancelei. O Atalaia nunca os usa.": "The game asked for Premium points: I cancelled it. Atalaia never uses them.",
    "Bloqueado: esta ação usaria pontos Premium.": "Blocked: this action would use Premium points.",
    "Confirmar?": "Confirm?",
    "Aldeia": "Village",
    "Edifício principal": "Headquarters",
    "Recrutar": "Recruit",
    "Assistente de Saque": "Farm Assistant",
    "Busca": "Scavenge",
    "Praça de reuniões": "Rally point",
    "Mercado": "Market",
    "Ferreiro": "Smithy",
    "Ataques a chegar": "Incoming attacks",
    "Mapa": "Map",
    "Relatórios": "Reports",
    "Com ferramentas do Atalaia": "Has Atalaia tools",
    "Saque": "Farming",
    "Quartel": "Barracks",
    "Estábulo": "Stable",
    "Principal": "HQ",
    "Praça": "Rally point",
    "Este ecrã": "This screen"
  });
  // ================= Interface =================
  const css = `
#tbp{position:fixed;right:8px;bottom:8px;z-index:12000;width:min(440px,calc(100vw - 16px));height:min(560px,calc(100vh - 16px));min-width:280px;min-height:140px;max-width:calc(100vw - 8px);max-height:calc(100vh - 8px);display:flex;flex-direction:column;margin:0;background:#f4e4bc;border:1px solid #7d510f;box-shadow:0 6px 22px rgba(0,0,0,.45);font:12px Verdana,Arial,sans-serif;resize:both;overflow:hidden}
#tbp.min{height:auto!important;min-height:0;width:auto!important;min-width:0;resize:none}
#tbp.min>h4.head .sp{flex:none;margin-right:4px}
#tbp.drag{opacity:.85;box-shadow:0 10px 30px rgba(0,0,0,.55)}
#tbp>h4.head{display:flex;align-items:center;gap:6px;cursor:move;margin:0;user-select:none;touch-action:none;flex:none}
#tbp .tbp-btn{cursor:pointer;display:inline-flex;align-items:center;justify-content:center;width:22px;height:20px;border-radius:3px}
#tbp .tbp-btn:hover{background:rgba(255,255,255,.35)}
#tbp .tbp-grip{opacity:.55;display:inline-flex}
#tbp .tbp-taps{display:inline-flex;gap:4px;flex-wrap:wrap}#tbp .tbp-taps .btn{margin:0;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}#tbp .tbp-taps .btn.holding{outline:2px solid #c0392b;outline-offset:1px}
#tbp .tbp-key{width:22px;text-align:center}
#tbp .tbp-cnt{display:inline-block;min-width:16px;padding:0 4px;margin-left:4px;border-radius:8px;background:#c0392b;color:#fff;font-size:10px;font-weight:bold;text-align:center;line-height:15px}
#tbp>h4.head .sp{flex:1}
#tbp>h4.head svg{width:14px;height:14px;flex:none}
#tbp .widget_content{overflow:auto;padding:0 4px 4px;display:block;flex:1;min-height:0;margin:0}
#tbp #tbp-ctx:empty{display:none}
#tbp tr.tbp-cur>td{font-weight:bold;background:rgba(255,255,255,.35)}#tbp .tbp-next{font-weight:normal;margin:4px 0 2px 16px;color:#2b1d0e}
#tbp table.vis th{background:#dec393!important;color:#3b2a14!important;text-shadow:none!important;font-weight:bold}
#tbp table.vis th a,#tbp table.vis th a:visited{color:#603000!important;text-decoration:none}
#tbp a,#tbp a:visited{color:#603000}#tbp a.btn,#tbp a.btn:visited,#tbp a.btn:hover{color:#fff!important;display:inline-block;width:auto;text-decoration:none;min-height:0;padding:3px 10px;font-size:12px;line-height:16px;vertical-align:middle;margin:0 0 0 6px}#tbp td,#tbp p,#tbp label,#tbp summary{color:#2b1d0e}#tbp .mut{color:#6b5a3e}#tbp .warn{color:#b3261e}#tbp .ok{color:#2c6e1c}
#tbp .tbp-nav{display:flex;flex-wrap:nowrap;gap:2px;padding:3px 4px;background:#e8d5a8;border-bottom:1px solid #c1a264;flex:none}
#tbp .tbp-nb{position:relative;display:inline-flex;flex-direction:column;align-items:center;gap:1px;flex:1 1 0;min-width:0;justify-content:center;padding:3px 0;border:0;border-radius:3px;background:none;color:#603000;font:bold 10px Verdana,Arial,sans-serif;cursor:pointer}
#tbp .tbp-nb span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#tbp .tbp-nb svg{width:16px;height:16px;flex:none}
#tbp .tbp-nb .tbp-cnt{position:absolute;top:0;left:calc(50% + 4px);margin:0}
#tbp .tbp-nb:hover{background:rgba(255,255,255,.45)}
#tbp .tbp-nb.selected{background:#f4e4bc;color:#000;box-shadow:inset 0 -2px 0 #9a3a12}
#tbp .tbp-caret{width:10px!important;height:10px!important;vertical-align:-1px;margin-left:1px}
#tbp-go{box-sizing:border-box;position:fixed;z-index:2147483000;font:bold 12px Verdana,Arial,sans-serif;min-width:190px;max-height:60vh;overflow:auto;background:#f4e4bc;border:1px solid #7d510f;border-radius:4px;box-shadow:0 4px 14px rgba(0,0,0,.3);padding:3px 0}
#tbp-go[hidden]{display:none}
.tbp-buildhl{outline:3px solid #2e7d32!important;outline-offset:-3px}.tbp-buildhl>td,.tbp-buildhl>div{background:#d4ecc4!important}
.tbp-buildhl .tbp-rec{display:inline-block;margin-left:4px;padding:1px 6px;border-radius:8px;background:#2e7d32;color:#fff;font:bold 11px Verdana,Arial,sans-serif;white-space:nowrap}
a.tbp-buildbtn{box-shadow:0 0 0 2px #fff,0 0 0 4px #2e7d32,0 0 10px 3px rgba(46,125,50,.6)!important;animation:tbp-pulse 1.6s ease-in-out infinite}
@keyframes tbp-pulse{50%{box-shadow:0 0 0 2px #fff,0 0 0 4px #2e7d32,0 0 2px 0 rgba(46,125,50,.2)}}
@media (prefers-reduced-motion:reduce){a.tbp-buildbtn{animation:none}}
#tbp-go a{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 12px;color:#603000;font-weight:bold;text-decoration:none;white-space:nowrap}
#tbp-go a:hover,#tbp-go a:focus{background:#e3c98e;outline:none}
#tbp-go a.cur{color:#000;background:#ecd7a5}
#tbp-go .tbp-dotm{width:6px;height:6px;border-radius:50%;background:#9a3a12;flex:none}
#tbp .tbp-nb .tbp-cnt{font-style:normal;margin-left:2px}
#tbp.min .tbp-nav{display:none}
#tbp .tbp-state{display:flex;align-items:center;gap:6px;margin:4px 0 6px;padding:6px 8px;border-radius:4px;font-size:12px;line-height:1.3}
#tbp .tbp-state svg{width:18px;height:18px;flex:none}
#tbp .tbp-state span{color:inherit;opacity:.9}
#tbp .tbp-state.s0{background:#dfe9cf;color:#2c5a14}
#tbp .tbp-state.s1{background:#f6e1a6;color:#6b4a00}
#tbp .tbp-state.s2{background:#f3c7c0;color:#8a1c12}
#tbp .tbp-inc{text-align:right;white-space:nowrap}
#tbp .tbp-lv{display:inline-block;padding:1px 6px;border-radius:9px;font-size:10px;font-weight:bold;color:#fff;background:#6b5a3e}
#tbp .tbp-lv.l0{background:#2f6b8a}#tbp .tbp-lv.l1{background:#8a7a5c}#tbp .tbp-lv.l2{background:#d35400}#tbp .tbp-lv.l3{background:#c0392b}
#tbp button.tbp-lv{border:0;cursor:pointer;font-family:inherit;padding:3px 9px}#tbp .tbp-lv.on{outline:2px solid #3b2a14;outline-offset:1px}
#tbp:not(.min) #tbp-badge{display:none}
#tbp summary::-webkit-details-marker{display:none}
#tbp summary:before{content:'+ ';font-weight:bold}
#tbp details[open]>summary:before{content:'- '}
#tbp.min .widget_content{display:none}
#tbp table.vis{width:100%;margin:0 0 6px}
#tbp table.vis td,#tbp table.vis th{padding:3px 4px;vertical-align:middle}
#tbp .modemenu{width:100%;margin:0 0 6px;position:sticky;top:0;z-index:2}
#tbp .tbp-grp th{font-size:11px}
#tbp .tbp-grp td{line-height:1.5}
#tbp .modemenu td{text-align:center;cursor:pointer;white-space:nowrap}
#tbp .modemenu,#tbp .modemenu tbody{display:block}#tbp .modemenu tr{display:flex;flex-wrap:wrap}#tbp .modemenu td{flex:1 0 auto;padding:3px 6px}
#tbp .modemenu td.tbp-here a{font-weight:bold}
#tbp .tbp-dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px;vertical-align:middle;border:1px solid rgba(0,0,0,.35)}
#tbp .r{background:#c0392b}#tbp .y{background:#e0a800}#tbp .g{background:#3a7d22}#tbp .b{background:#2f6b8a}
#tbp .mut{color:#6b5a3e;font-size:11px}
#tbp .warn{color:#b3261e;font-weight:bold}
#tbp .ok{color:#2c6e1c;font-weight:bold}
#tbp .big{font-size:15px;font-weight:bold}
#tbp input[type=number],#tbp input[type=text],#tbp input[type=date],#tbp input[type=time],#tbp select{font:12px Verdana,Arial;padding:2px;max-width:100%}
#tbp details>summary{padding:2px 0}
#tbp textarea{width:100%;min-height:120px;font:11px monospace;box-sizing:border-box}
#tbp .btn{margin:2px 2px 2px 0;padding:2px 8px;font-size:11px;line-height:16px}
:where(#tbp .btn){background:#6c4824 linear-gradient(#947a62,#7b5c3d 22%,#6c4824 30%,#6c4824);color:#fff;border:1px solid #000;border-radius:5px;cursor:pointer}
#tbp .bar{height:6px;background:#d6c39a;margin-top:2px}#tbp .bar i{display:block;height:100%;background:#7d510f}
#tbp .icon.header{vertical-align:middle}
#tbp a{cursor:pointer}
#tbp :focus-visible{outline:2px solid #c0392b;outline-offset:1px}
#tbp .tbp-fab{white-space:nowrap;text-align:right}
#tbp .tbp-fab .btn{min-width:26px;padding:1px 6px;margin:0 4px 0 0}
#tbp .tbp-fab a{margin-left:2px}
#tbp .tbp-onway{color:#b3261e;font-size:11px;font-weight:bold}
#tbp .tbp-att{width:14px;height:14px;vertical-align:-2px}
#tbp .tbp-thchk{float:right;font-weight:normal;font-size:11px;cursor:pointer}#tbp .tbp-thchk input{vertical-align:middle;margin:0 2px 0 0}
#tbp summary{list-style:none}#tbp summary::marker{content:''}
#tbp .tbp-ev td:first-child{width:auto}#tbp .tbp-ev td:last-child{white-space:nowrap;padding-left:8px}
@media (max-width:700px){
#tbp{box-sizing:border-box;left:0!important;right:0!important;top:auto!important;bottom:0!important;width:100%!important;max-width:100%;min-width:0;height:70vh!important;max-height:70vh!important;resize:none;border-radius:12px 12px 0 0;font-size:13px;box-shadow:0 -6px 24px rgba(0,0,0,.45)}
#tbp.min{left:12px!important;right:auto!important;bottom:12px!important;width:auto!important;background:transparent;border:0;box-shadow:none;border-radius:22px}
#tbp.min>h4.head{border-radius:22px;box-shadow:0 4px 14px rgba(0,0,0,.45)}
#tbp>h4.head{margin:0!important;padding:0 2px 0 14px!important;height:42px!important;min-height:42px;line-height:1!important;display:flex!important;align-items:center;gap:8px;background:#8a3210 linear-gradient(#9a3a12,#7a2a0a)!important;color:#fff!important;border:0!important;border-radius:12px 12px 0 0;font:bold 15px Verdana,Arial,sans-serif!important;font-style:normal!important;text-shadow:none!important;box-sizing:border-box;cursor:pointer}
#tbp>h4.head .sp{flex:1}
#tbp>h4.head .tbp-cnt{font-size:11px;line-height:18px;min-width:18px;margin:0}
#tbp .tbp-btn,#tbp .tbp-btn:hover{background:none!important}
#tbp .widget_content{background:#f4e4bc;padding:0 6px 8px;-webkit-overflow-scrolling:touch}
#tbp.min>h4.head{height:40px!important;min-height:40px;padding:0 2px 0 14px!important}
#tbp.min>h4.head .sp{flex:none}
#tbp textarea{font-size:16px;min-height:150px}
#tbp .btn.tbp-bnow{display:block;width:100%;min-height:44px;font-size:15px!important;box-sizing:border-box}
#tbp details summary{list-style:none;cursor:pointer;padding:5px 0}
#tbp .tbp-grip{display:none}
#tbp .tbp-btn{width:40px;height:40px}
#tbp .tbp-btn svg{width:18px;height:18px}
#tbp .tbp-nav{order:3;flex-wrap:nowrap;gap:0;padding:2px 0 calc(2px + env(safe-area-inset-bottom));border-top:1px solid #c1a264;border-bottom:0;background:#ecdcb3;box-shadow:0 -2px 6px rgba(0,0,0,.12)}
#tbp .tbp-nb{flex:1 1 0;min-width:0;flex-direction:column;gap:2px;padding:6px 0 5px;font-size:10px;font-weight:normal;border-radius:0}
#tbp .tbp-nb span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#tbp .tbp-nb svg{width:20px;height:20px}
#tbp .tbp-nb.selected{background:none;color:#9a3a12;font-weight:bold;box-shadow:inset 0 3px 0 #9a3a12}
#tbp .tbp-nb .tbp-cnt{position:absolute;top:2px;left:calc(50% + 4px);margin:0}
#tbp-go a{padding:12px 16px;font-size:15px}
#tbp .tbp-state{font-size:13px}
#tbp button.tbp-lv{min-height:32px;padding:4px 12px;font-size:12px;border-radius:16px}
#tbp .modemenu,#tbp .modemenu tbody{display:block}
#tbp .modemenu tr{display:flex;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}
#tbp .modemenu td{flex:none;padding:8px 11px;font-size:13px}
#tbp table.vis td,#tbp table.vis th{padding:5px 5px;font-size:13px}
#tbp .mut{font-size:12px}
#tbp .btn{min-height:32px;padding:4px 10px;font-size:13px}
#tbp .tbp-fab .btn{min-width:42px;min-height:38px;padding:4px 0;font-size:14px}
#tbp .tbp-fab a{display:inline-block;padding:10px 2px 10px 6px}
#tbp .tbp-onway{font-size:12px}
#tbp .tbp-taps{display:flex;width:100%}#tbp .tbp-taps .btn{flex:1;min-height:38px}
#tbp .widget_content{padding-bottom:8px}
#tbp .modemenu{box-shadow:0 2px 4px rgba(0,0,0,.12)}
#tbp .modemenu td.selected{box-shadow:inset 0 -3px 0 #9a3a12}
#tbp-body td>a:only-child:not(.btn){display:block;padding:3px 0}
#tbp .tbp-thchk{font-size:12px}
#tbp input[type=number],#tbp input[type=text],#tbp input[type=date],#tbp input[type=time],#tbp select{font-size:16px;min-height:30px;padding:1px 4px;box-sizing:border-box}
#tbp .tbp-key{width:30px}
#tbp input[type=checkbox]{width:18px;height:18px;vertical-align:middle}
}
`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const box = document.createElement('div'); box.id = 'tbp'; box.className = 'vis widget';
  if (getG('tbp_min', false)) box.classList.add('min');
  const chev = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg>';
  box.innerHTML = `<h4 class="head" title="${T('Arrasta para mover. Duplo clique repõe a posição.')}"><span class="tbp-grip"><svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><circle cx="8" cy="6" r="1.6"/><circle cx="16" cy="6" r="1.6"/><circle cx="8" cy="12" r="1.6"/><circle cx="16" cy="12" r="1.6"/><circle cx="8" cy="18" r="1.6"/><circle cx="16" cy="18" r="1.6"/></svg></span><span class="sp">Atalaia</span><span id="tbp-cdh"></span><span id="tbp-badge"></span><span class="tbp-btn" id="tbp-min" title="${T('Minimizar (Esc)')}" tabindex="0" role="button" aria-label="${T('Minimizar ou abrir')}">${chev}</span></h4><nav class="tbp-nav" id="tbp-tabs" role="tablist"></nav><div class="widget_content"><div id="tbp-ctx"></div><div id="tbp-body"></div></div>`;
  // position:fixed só fica preso ao ecrã se nenhum antepassado criar um bloco de contenção (transform, filter, contain...).
  // Se o body do jogo o fizer, o painel vai para o <html>
  const trapsFixed = el => { try { const s = getComputedStyle(el); return s.transform !== 'none' || s.filter !== 'none' || s.perspective !== 'none' || /paint|layout|strict|content/.test(s.contain || '') || /transform|filter|perspective/.test(s.willChange || ''); } catch (e) { return false; } };
  (trapsFixed(document.body) || trapsFixed(document.documentElement) ? document.documentElement : document.body).appendChild(box);
  // Telemóvel: com zoom ou com a barra do browser a esconder-se, o fixo segue a área de layout e não a parte visível
  // (o balão acabava no fundo da página). Acompanha a área visível (visualViewport) e anula o zoom
  const vv = window.visualViewport;
  const pin = () => {
    if (!vv || !MOB() || box.classList.contains('drag')) { if (box.style.transform) box.style.transform = ''; return; }
    box.style.transform = '';
    // A área do fixo mede-se com uma sonda: documentElement.clientHeight dá a altura da página inteira quando a
    // página não tem <!doctype> (modo quirks, como a versão móvel do jogo), e empurrava o painel para fora do ecrã
    const f = fixedArea(); if (!f) return;
    const s = vv.scale || 1;
    if (Math.abs(s - 1) < 0.01 && Math.abs(vv.offsetLeft - f.left) < 1 && Math.abs(vv.offsetTop - f.top) < 1 && Math.abs(vv.height - f.height) < 2) return;
    const r = box.getBoundingClientRect(), gapB = Math.max(0, f.bottom - r.bottom), gapL = Math.max(0, r.left - f.left);
    // escala que anula o zoom, mas nunca maior do que a parte visível (com a página afastada, s < 1, o painel crescia
    // para lá do ecrã)
    const k = Math.min(1 / s, (vv.width - gapL / s) / r.width, (vv.height - gapB / s) / r.height);
    let tx = vv.offsetLeft + gapL / s - r.left, ty = vv.offsetTop + vv.height - gapB / s - r.bottom;
    // nunca deixar o topo do painel acima da parte visível
    const topAfter = r.bottom + ty - r.height * k; if (topAfter < vv.offsetTop) ty += vv.offsetTop - topAfter;
    if (!isFinite(tx) || !isFinite(ty) || !isFinite(k) || k <= 0) return;
    box.style.transformOrigin = '0 100%'; box.style.transform = `translate(${tx}px,${ty}px) scale(${k})`;
  };
  let probe = null;
  const fixedArea = () => {
    if (!probe || !probe.isConnected) { probe = document.createElement('div'); probe.setAttribute('aria-hidden', 'true'); probe.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;visibility:hidden;pointer-events:none;z-index:-1'; box.parentElement.appendChild(probe); }
    const p = probe.getBoundingClientRect(); return p.width > 0 && p.height > 0 ? p : null;
  };
  // Computador (e telemóvel deitado): o painel inteiro fica sempre dentro da janela. Mais largo ou mais alto do que a
  // janela encolhe; fora dela volta para dentro. Corre depois de qualquer mudança de tamanho, conteúdo ou posição
  const keepIn = () => {
    if (MOB() || box.classList.contains('drag')) return;
    const f = fixedArea(); if (!f) return;
    const m = 4, W = f.width - 2 * m, H = f.height - 2 * m;
    let r = box.getBoundingClientRect();
    if (r.width > W + 1) box.style.width = Math.max(200, W) + 'px';
    if (r.height > H + 1) { box.style.height = 'auto'; box.style.maxHeight = Math.max(60, H) + 'px'; }
    r = box.getBoundingClientRect();
    let x = r.left, y = r.top;
    if (r.right > f.right - m) x = f.right - m - r.width;
    if (x < f.left + m) x = f.left + m;
    if (r.bottom > f.bottom - m) y = f.bottom - m - r.height;
    if (y < f.top + m) y = f.top + m;
    if (Math.abs(x - r.left) > 0.5 || Math.abs(y - r.top) > 0.5) Object.assign(box.style, { left: Math.round(x - f.left) + 'px', top: Math.round(y - f.top) + 'px', right: 'auto', bottom: 'auto' });
  };
  // Telemóvel: o jogo tem ícones fixos no fundo do ecrã (baú, relatórios, correio) por cima de tudo e tapavam os separadores.
  // Os separadores sobem o que for preciso e os ícones do jogo continuam a poder tocar-se
  const liftNav = () => {
    const nav = document.getElementById('tbp-tabs'); if (!nav || !document.elementsFromPoint) return;
    let need = 0;
    if (MOB() && !box.classList.contains('min')) {
      const r = box.getBoundingClientRect(), k = r.height / (box.offsetHeight || 1) || 1;
      for (const dy of [3, 14, 28]) for (let x = r.left + 4; x < r.right; x += 18) {
        for (const e of document.elementsFromPoint(x, r.bottom - dy)) {
          if (e === box || box.contains(e)) break;
          let f = e; while (f && f !== document.body && getComputedStyle(f).position !== 'fixed') f = f.parentElement;
          if (!f || f === document.body || f.id === 'tbp-go') continue;
          const q = f.getBoundingClientRect(); if (q.height > 0 && q.height <= 90) need = Math.max(need, (r.bottom - q.top) / k);
        }
      }
    }
    const v = need > 0 ? `max(calc(2px + env(safe-area-inset-bottom)), ${Math.min(90, Math.ceil(need) + 2)}px)` : '';
    if (nav.dataset.lift !== v) { nav.dataset.lift = v; nav.style.paddingBottom = v; }
  };
  [700, 2500].forEach(t => setTimeout(() => pinSoon(), t)); // os ícones do jogo podem chegar depois do painel
  let pinQ = 0; const raf = window.requestAnimationFrame ? f => window.requestAnimationFrame(f) : f => setTimeout(f, 16);
  const pinSoon = () => { if (!pinQ) pinQ = raf(() => { pinQ = 0; pin(); keepIn(); liftNav(); }); };
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(pinSoon).observe(box);
  if (vv) { vv.addEventListener('resize', pinSoon); vv.addEventListener('scroll', pinSoon); }
  addEventListener('scroll', pinSoon, { passive: true }); addEventListener('resize', pinSoon);
  if (typeof MutationObserver !== 'undefined') new MutationObserver(pinSoon).observe(box, { attributes: true, attributeFilter: ['class'] });
  setTimeout(pinSoon, 0);
  const $ = id => box.querySelector('#' + id);
  // Secções que abrem e fecham: a versão móvel do jogo bloqueia o comportamento normal, por isso abrimos nós
  const openDet = new Set();
  box.addEventListener('click', e => {
    const sm = e.target.closest('summary'); if (!sm || !box.contains(sm)) return;
    const d = sm.parentElement; if (!d || d.tagName !== 'DETAILS') return;
    e.preventDefault(); d.open = !d.open;
    const key = sm.textContent.trim(); if (d.open) openDet.add(key); else openDet.delete(key);
  });
  box.addEventListener('keydown', e => {
    const t = e.target;
    if ((e.key === 'Enter' || e.key === ' ') && t.matches && t.matches('[data-tab], #tbp-min, summary')) { e.preventDefault(); t.click(); return; }
    if (e.key === 'Escape' && !box.classList.contains('min')) { box.classList.add('min'); setG('tbp_min', true); }
  });
  const restoreDet = () => box.querySelectorAll('details').forEach(d => { const sm = d.querySelector('summary'); if (sm && openDet.has(sm.textContent.trim())) d.open = true; });
  // Eficiência dos saques: o quadro aparece em três sítios e redesenha-se sozinho
  box.addEventListener('click', e => { if (e.target.closest('.tbp-lootall')) lootReadAll(); });
  box.addEventListener('change', e => { if (e.target.matches('.tbp-lootper')) { lootUI.per = +e.target.value || 0; lootHost(); } });
  $('tbp-min').addEventListener('click', e => { e.stopPropagation(); box.classList.toggle('min'); setG('tbp_min', box.classList.contains('min')); });
  // Mover livremente (rato e toque) e lembrar posição e tamanho
  {
    const head = box.querySelector('h4');
    const place = (x, y) => { Object.assign(box.style, { left: Math.round(x) + 'px', top: Math.round(y) + 'px', right: 'auto', bottom: 'auto' }); keepIn(); };
    const fitH = h => { box.style.height = 'auto'; box.style.maxHeight = h + 'px'; keepIn(); };
    const sz = getG('tbp_size', null); if (sz) { box.style.width = sz.w + 'px'; fitH(sz.h); }
    // ao pegar no canto para redimensionar, volta a altura fixa para o arrasto funcionar
    box.addEventListener('pointerdown', e => { if (e.target !== box || MOB()) return; const r = box.getBoundingClientRect(), mh = parseFloat(box.style.maxHeight) || r.height; box.style.maxHeight = ''; box.style.height = Math.max(r.height, Math.min(mh, r.height)) + 'px'; });
    const pos = getG('tbp_pos', null); if (pos) place(pos.x, pos.y);
    // Tamanho e lugar por defeito: na margem livre ao lado do jogo, sem tapar a página
    let autoSz = null;
    const autoFit = () => {
      if (MOB() || getG('tbp_pos', null) || getG('tbp_size', null)) return;
      const c = ['#contentContainer', '#main_layout', '#content_value'].map(q => document.querySelector(q)).find(x => x && x.getBoundingClientRect().width > 300);
      const tb = document.querySelector('#topContainer'), top = Math.max(8, tb ? Math.round(tb.getBoundingClientRect().bottom) + 8 : 8);
      // O canto só depende do tamanho da janela, nunca da página: as Visualizações têm tabelas mais largas e o painel
      // saltava para a esquerda. A página só decide a largura, conforme o espaço livre à direita
      const wide = innerWidth >= 1600, gapR = c ? Math.floor(innerWidth - c.getBoundingClientRect().right - 12) : 360;
      const w = Math.min(innerWidth - 16, Math.max(290, Math.min(wide ? 440 : 360, gapR)));
      const st = { left: 'auto', right: '6px', top: wide ? top + 'px' : 'auto', bottom: wide ? 'auto' : '8px', width: w + 'px', height: 'auto', maxHeight: (wide ? Math.min(900, innerHeight - top - 8) : Math.min(520, Math.round(innerHeight * 0.65))) + 'px' };
      Object.assign(box.style, st);
      autoSz = { w: parseInt(st.width, 10) }; keepIn();
    };
    autoFit(); setTimeout(autoFit, 600);
    head.addEventListener('click', e => { if (MOB() && !e.target.closest('.tbp-btn')) { box.classList.toggle('min'); setG('tbp_min', box.classList.contains('min')); } });
    head.addEventListener('pointerdown', e => {
      if (MOB() || e.button !== 0 || e.target.closest('.tbp-btn')) return;
      const r = box.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top; let moved = false;
      head.setPointerCapture(e.pointerId);
      const mv = ev => { if (!moved && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 4) return; moved = true; box.classList.add('drag'); place(ev.clientX - ox, ev.clientY - oy); };
      const up = () => { head.removeEventListener('pointermove', mv); head.removeEventListener('pointerup', up); head.removeEventListener('pointercancel', up); box.classList.remove('drag'); if (moved) { const r2 = box.getBoundingClientRect(); setG('tbp_pos', { x: Math.round(r2.left), y: Math.round(r2.top) }); } };
      head.addEventListener('pointermove', mv); head.addEventListener('pointerup', up); head.addEventListener('pointercancel', up);
    });
    head.addEventListener('dblclick', e => { if (MOB() || e.target.closest('.tbp-btn')) return; setG('tbp_pos', null); setG('tbp_size', null); ['left', 'top', 'right', 'bottom', 'width', 'height', 'maxHeight'].forEach(k => box.style[k] = ''); autoFit(); });
    let rz = null; addEventListener('resize', () => { if (getG('tbp_pos', null)) { const r = box.getBoundingClientRect(); place(r.left, r.top); } else { clearTimeout(rz); rz = setTimeout(autoFit, 200); } });
    let rt = null; if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => {
      if (MOB() || box.classList.contains('min') || box.classList.contains('drag')) return;
      if (!box.style.height || box.style.height === 'auto') return; // só interessa quando foi o utilizador a redimensionar
      clearTimeout(rt); rt = setTimeout(() => { const r = box.getBoundingClientRect(); autoSz = null; setG('tbp_size', { w: Math.round(r.width), h: Math.round(r.height) }); box.style.width = Math.round(r.width) + 'px'; fitH(Math.round(r.height)); }, 600);
    }).observe(box);
  }
  const TABS = [['agora', T('Resumo')], ['tropas', T('Tropas')], ['mapa', T('Vizinhos')], ['evol', T('Evolução')], ['plano', T('Plano')], ['envio', T('Envio')]];
  const ICO = {
    agora: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
    aqui: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/>',
    tropas: '<path d="M14.5 17.5 4 7V4h3l10.5 10.5M13 19l6-6M16 16l4 4"/>',
    mapa: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14"/>',
    evol: '<path d="M4 20V11M10 20V5M16 20v-8M21 20H3"/>',
    plano: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
    envio: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M10 2h4"/>',
    ecras: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    conta: '<path d="M3 21h18M5 21V10l4-3 4 3v11M13 21V6l3-3 3 3v15"/>'
  };
  // ===== Nunca gastar pontos Premium =====
  // Qualquer clique do Atalaia num elemento do jogo passa por aqui. Recusa tudo o que cheire a Premium
  // (construção mais barata, conclusão paga, troca premium, PP). Se mesmo assim o jogo abrir uma pergunta
  // sobre pontos Premium nos 4 s seguintes, o Atalaia carrega em Cancelar.
  const PP_RE = /premium|\bpp\b|btn-bcr|\bbcr\b|cheap|mais barat|instant|conclus[aã]o|finish|complete now|immediately|buy_|premium_exchange/i;
  const isPremiumEl = el => { if (!el) return false; const s = [el.className, el.getAttribute && el.getAttribute('href'), el.getAttribute && el.getAttribute('onclick'), el.value, el.title, el.id, el.dataset && JSON.stringify(el.dataset), (el.textContent || '').slice(0, 80)].map(x => String(x || '')).join(' '); return PP_RE.test(s); };
  let ppWatch = null;
  const cancelPremiumAsk = () => {
    clearTimeout(ppWatch && ppWatch.t); if (ppWatch && ppWatch.o) ppWatch.o.disconnect();
    const check = () => { try { return check0(); } catch (e) { return false; } };
    const check0 = () => {
      // só caixas de diálogo pequenas que perguntam por pontos Premium (nunca a página inteira, que tem "Cancelar" de obras)
      const box2 = [...document.querySelectorAll('.popup_box, [id^="popup_box"], .confirmation-box, .ui-dialog')].filter(b => !box.contains(b) && b.textContent.length < 600 && /pontos premium|premium points/i.test(b.textContent) && b.querySelector('button, .btn')).sort((x, y) => x.textContent.length - y.textContent.length)[0];
      if (!box2) return false;
      const keep = box2.querySelector('input[type="checkbox"]'); if (keep && keep.checked) { keep.checked = false; keep.dispatchEvent(new Event('change', { bubbles: true })); }
      const cancel = [...box2.querySelectorAll('button, .btn, a')].find(b => /cancelar|cancel|n[aã]o\b|^\s*no\b/i.test(b.textContent));
      if (cancel) { cancel.click(); toast(T('O jogo pediu pontos Premium: cancelei. O Atalaia nunca os usa.'), false); return true; }
      return false;
    };
    const o = new MutationObserver(() => { if (check()) { o.disconnect(); } });
    o.observe(document.body, { childList: true, subtree: true });
    ppWatch = { o, t: setTimeout(() => o.disconnect(), 4000) };
    setTimeout(check, 50);
  };
  const gameClick = el => {
    if (!el) return false;
    if (isPremiumEl(el) || (el.form && isPremiumEl(el.form))) { toast(T('Bloqueado: esta ação usaria pontos Premium.'), false); return false; }
    cancelPremiumAsk(); el.click(); return true;
  };
  // Ações que apagam algo: o 1.º toque pede confirmação, o 2.º (até 4 s depois) faz
  const confirmTwice = b => { if (b.dataset.armed && Date.now() - +b.dataset.armed < 4000) return true; b.dataset.armed = Date.now(); b.dataset.txt = b.dataset.txt || b.textContent; b.textContent = T('Confirmar?'); setTimeout(() => { if (b.isConnected) { b.textContent = b.dataset.txt; delete b.dataset.armed; } }, 4000); return false; };
  const CARET = '<svg viewBox="0 0 24 24" class="tbp-caret" aria-hidden="true"><path d="m7 10 5 5 5-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // Menu do 1.º botão: ecrãs do jogo, abertos diretamente (o ponto marca os que têm ferramentas do Atalaia)
  const GO = () => [['overview', T('Aldeia'), 'overview', 0], ['main', T('Edifício principal'), 'main', 1], ['train', T('Recrutar'), 'train', 1], ['am_farm', T('Assistente de Saque'), 'am_farm', 1],
    WORLD.scav ? ['scav', T('Busca'), 'place&mode=scavenge', 1] : null, ['place', T('Praça de reuniões'), 'place', 0], +V.buildings.market > 0 ? ['market', T('Mercado'), 'market&mode=send', 1] : null,
    +V.buildings.smith > 0 ? ['smith', T('Ferreiro'), 'smith', 0] : null, ['inc', T('Ataques a chegar'), 'overview_villages&mode=incomings&subtype=attacks', 0], ['map', T('Mapa'), 'map', 0], ['report', T('Relatórios'), 'report', 0]].filter(Boolean);
  const hereKey = () => screen === 'place' && mode === 'scavenge' ? 'scav' : screen === 'overview_villages' && mode === 'incomings' ? 'inc' : screen;
  const goEl = () => document.getElementById('tbp-go');
  function goMenu(force) {
    let m = goEl();
    const open = force === false ? false : force === true ? true : !(m && !m.hidden);
    if (!open) { if (m) m.hidden = true; return; }
    if (!m) { m = document.createElement('div'); m.id = 'tbp-go'; m.className = 'tbp-go'; m.setAttribute('role', 'menu'); }
    if (m.parentElement !== box.parentElement) box.parentElement.appendChild(m); // mesmo sítio do painel (fixo a sério)
    m.innerHTML = GO().map(([k, n, sc, tools]) => `<a role="menuitem" href="${link(sc)}"${k === hereKey() ? ' class="cur" aria-current="page"' : ''}>${esc(n)}${tools ? '<i class="tbp-dotm" title="' + T('Com ferramentas do Atalaia') + '"></i>' : ''}</a>`).join('');
    // fora do painel e por cima de tudo: alinhado ao 1.º botão, abre para onde houver espaço
    // Contas na parte visível (com zoom no telemóvel, o menu anula o zoom como o painel); nunca sai do ecrã
    const btn = box.querySelector('[data-tab="aqui"]') || $('tbp-tabs'), r = btn.getBoundingClientRect(), f = fixedArea() || { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    const s = vv && MOB() ? vv.scale || 1 : 1, vis = vv && MOB() ? { l: vv.offsetLeft, t: vv.offsetTop, r: vv.offsetLeft + vv.width, b: vv.offsetTop + vv.height } : { l: f.left, t: f.top, r: f.right, b: f.bottom };
    m.hidden = false; Object.assign(m.style, { maxHeight: 'none', top: '0px', left: '0px', bottom: '', transformOrigin: '0 0', transform: s !== 1 ? `scale(${1 / s})` : '' });
    const g = 4 / s, h0 = m.offsetHeight / s, w0 = Math.min(m.offsetWidth / s, vis.r - vis.l - 2 * g);
    const below = vis.b - r.bottom - g, above = r.top - vis.t - g;
    const up = MOB() ? above >= Math.min(h0, 120 / s) || above > below : below < Math.min(h0, 300 / s) && above > below;
    const room = Math.max(40 / s, up ? above : below), h = Math.min(h0, room);
    const top = up ? r.top - g / 2 - h : r.bottom + g / 2;
    const left = Math.max(vis.l + g, Math.min(r.left, vis.r - g - w0));
    Object.assign(m.style, { maxHeight: Math.floor(room * s) + 'px', top: Math.round(top - f.top) + 'px', left: Math.round(left - f.left) + 'px' });
    const first = m.querySelector('a'); if (first && document.activeElement && document.activeElement.closest && document.activeElement.closest('#tbp-tabs')) first.focus();
  }
  document.addEventListener('click', e => { const m = goEl(); if (m && !m.hidden && !m.contains(e.target) && !(e.target.closest && e.target.closest('#tbp [data-tab="aqui"]'))) m.hidden = true; }, true);
  ['resize', 'scroll'].forEach(ev => window.addEventListener(ev, () => { const m = goEl(); if (m && !m.hidden && !(ev === 'scroll' && m.matches(':hover'))) m.hidden = true; }, true));
  document.addEventListener('keydown', e => { const m = goEl(); if (e.key === 'Escape' && m && !m.hidden) { m.hidden = true; e.stopPropagation(); } }, true);
  const navIco = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k] || ICO.aqui}</svg>`;
  let tab = getG('tbp_tab', 'agora'), view = null;
  // Ferramentas do ecrã atual ficam num separador próprio; os outros separadores estão sempre à mão
  const ctxName = () => ({ am_farm: T('Saque'), train: T('Recrutar'), barracks: T('Quartel'), stable: T('Estábulo'), main: T('Principal'), smith: T('Ferreiro'), overview: T('Aldeia'), market: T('Mercado') })[screen] || (screen === 'place' ? (mode === 'scavenge' ? T('Busca') : T('Praça')) : T('Este ecrã'));

