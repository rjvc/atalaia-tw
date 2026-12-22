
(function () {
  'use strict';
  // Se algo falhar ao arrancar, mostra o erro em vez de ficar invisível
  const fail = e => { const en = (() => { let l = null; try { l = GM_getValue('tbp_lang', null); } catch (x) {} return l ? l === 'en' : !/\.com\.pt$/i.test(location.hostname); })(); try { const bd = document.getElementById('tbp-body'); if (bd) { bd.innerHTML = '<p style="color:#b3261e;font-weight:bold">O Atalaia falhou: ' + String((e && e.message) || e).replace(/</g, '&lt;') + '</p>'; return; } if (document.getElementById('tbp')) return; const d = document.createElement('div'); d.id = 'tbp-err'; d.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:12001;max-width:calc(100% - 24px);background:#7a2a0a;color:#fff;font:bold 13px Verdana,Arial,sans-serif;padding:10px 14px;border-radius:12px;box-shadow:0 4px 14px rgba(0,0,0,.45)'; d.textContent = (en ? 'Atalaia did not start: ' : 'Atalaia não arrancou: ') + ((e && e.message) || e); d.onclick = () => d.remove(); document.body.appendChild(d); } catch (x) {} };
  try { main(); } catch (e) { console.error('[Atalaia]', e); fail(e); }
  function main() {
  const W = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
  const gd = W.game_data;
  if (!gd || !gd.village || document.getElementById('tbp')) return;
  const V = gd.village, vid = V.id;
  let now0 = Date.now(), base = { wood: +V.wood, stone: +V.stone, iron: +V.iron };
  const qs = new URLSearchParams(location.search);
  const screen = gd.screen, mode = qs.get('mode') || '';
  const IMG = W.image_base || '/graphic/';
  // Firefox: os pedidos têm de sair da página (com as cookies do jogo) e as funções entregues à página têm de ser exportadas
  const pfetch = (u, o) => { try { if (W.fetch && W !== window) return W.fetch(new URL(u, location.href).href, o); } catch (e) {} try { return fetch(u, o); } catch (e) { return Promise.reject(e); } };
  const toPage = fn => { try { return typeof exportFunction === 'function' ? exportFunction(fn, W) : fn; } catch (e) { return fn; } };
  const MOB = () => !!(window.matchMedia && window.matchMedia('(max-width: 700px)').matches);

