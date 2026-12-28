// Motor automático em Chrome real: Worker, envio à hora e tabela dentro do painel (PC e telemóvel). CHROME=/caminho/chrome node test/browser/auto.js
const fs = require('fs'), path = require('path'), http = require('http'); const { chromium } = require('playwright');
const SRC = fs.readFileSync(path.join(__dirname, '..', '..', 'atalaia.user.js'), 'utf8'), sends = [];
const pg = b => `<!doctype html><meta name="viewport" content="width=device-width"><body><div id="content_value">${b}</div></body>`;
const server = http.createServer((q, r) => { const at = Date.now(), u = q.url; let body = ''; q.on('data', c => body += c); q.on('end', () => { const f = new URLSearchParams(body); r.setHeader('Content-Type', 'text/html; charset=utf-8');
  if (/try=confirm/.test(u)) return r.end(pg(`<form action="/game.php?village=1&screen=place&action=command" method="post"><input type="hidden" name="to" value="${f.get('x')}|${f.get('y')}"><table><tr><td>Destino (${f.get('x')}|${f.get('y')})</td></tr><tr><td>Duração:</td><td>0:10:00</td></tr></table><input type="submit" id="troop_confirm_submit"></form>`));
  if (/action=command/.test(u)) sends.push([f.get('to'), at]);
  r.end(pg('<form id="command-data-form" action="/game.php?village=1&screen=place&try=confirm"><input name="light" data-all-count="50"><input name="x"><input name="y"></form><table>' + sends.map((s, i) => `<tr><td><a href="?screen=info_command&id=${i + 1}">(${s[0]})</a></td></tr>`).join('') + '</table>')); }); });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port, b = await chromium.launch({ executablePath: process.env.CHROME || undefined }); let bad = 0;
  const one = async (name, view) => {
    const to = name === 'PC' ? '360|610' : '361|611', at = Date.now() + 14000, ctx = await b.newContext({ viewport: view }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(`http://127.0.0.1:${port}/game.php?village=1&screen=overview`);
    await p.evaluate(([to, at, port]) => { const s = { tbp_auto: false, tbp_tab: 'envio', tbp_min: false }; s['127:tbp_rob_q'] = [{ id: 'a', kind: 'attack', v: 1, from: '355|612', to, tr: { light: 40 }, arr: at + 6e5, leave: at, st: 'wait' }]; window.S = s; window.GM_getValue = (k, d) => k in s ? s[k] : d; window.GM_setValue = (k, v) => { s[k] = v; }; window.GM_notification = () => {}; window.WK = 0; const O = Worker; window.Worker = function (u) { const w = new O(u); w.addEventListener('message', () => window.WK++); return w; };
      window.game_data = { screen: 'overview', features: {}, player: { id: 9, points: '1', incomings: '0', villages: '1' }, village: { id: 1, name: 'E', x: 355, y: 612, wood: 1, stone: 1, iron: 1, wood_prod: 0, stone_prod: 0, iron_prod: 0, storage_max: 9, pop: 1, pop_max: 9, buildings: { main: '1', place: '1' } } }; }, [to, at, port]);
    await p.addScriptTag({ content: SRC }); await p.waitForTimeout(800);
    const fit = await p.evaluate(() => { const t = document.querySelector('[data-rob="snipe"]').closest('table').getBoundingClientRect(), q = document.getElementById('tbp-body').getBoundingClientRect(); return [t.right <= q.right + 1, document.getElementById('tbp').getBoundingClientRect().right <= innerWidth + 1]; });
    if (process.env.SHOT) { await p.locator('[data-rob="snipe"]').scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(process.env.SHOT, 'auto-' + name + '.png') }); }
    await p.waitForTimeout(Math.max(0, at - Date.now()) + 3000);
    const s = sends.find(x => x[0] === to), wk = await p.evaluate(() => window.WK), q = await p.evaluate(() => Object.entries(window.S).filter(([k]) => /rob_q/.test(k)).map(x => x[1][0]));
    const good = fit.every(Boolean) && s && Math.abs(s[1] - at) < 60 && wk > 0 && !errs.length; if (!good) bad++; console.log((good ? '  ok: ' : '  FALHOU: ') + name, JSON.stringify({ desvio: s && s[1] - at, worker: wk, cabe: fit, errs, st: q[0] && q[0].st, msg: q[0] && q[0].msg }));
  };
  await Promise.all([one('PC', { width: 1280, height: 800 }), one('telemovel', { width: 390, height: 800 })]); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
