// Corre todas as verificações em Chrome real e resume. CHROME=/caminho/chrome npm run browser
const { spawn } = require('child_process'); const fs = require('fs'); const path = require('path'); const os = require('os');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atalaia-browser-'));
// tabs, menu e conta recebem o modo (telemóvel/computador); os outros, a pasta das imagens
const tests = [['ui', dir], ['pin', dir], ['tabs', 'mobile'], ['tabs', 'desktop'], ['menu', 'mobile'], ['menu', 'desktop'], ['run'], ['contrast'], ['tr'], ['main', dir], ['fa'], ['hold', dir], ['hold2'], ['conta', 'mobile'], ['conta', 'desktop'], ['aj'],['auto'],['sc'],['trq'],['lado'],['fundo', dir]];
// As que medem tempos (envio rápido, segurar, atualização na hora) correm sozinhas; as outras, 4 de cada vez
const TIMED = ['fa', 'hold', 'hold2', 'aj', 'sc', 'trq', 'main', 'auto'];
let bad = 0;
const one = ([t, arg]) => new Promise(done => {
  const c = spawn(process.execPath, [path.join(__dirname, t + '.js')].concat(arg ? [arg] : []), { cwd: dir, timeout: 20 * 60000 });
  let outp = ''; c.stdout.on('data', d => outp += d); c.stderr.on('data', d => outp += d);
  c.on('close', code => {
    const fail = code !== 0 || /PAGEERR|FALHA|TimeoutError/.test(outp);
    if (fail) bad++;
    console.log((fail ? 'FALHOU ' : 'ok     ') + t + (arg && arg !== dir ? ' ' + arg : '') + (fail ? '\n' + outp.split('\n').filter(l => /PAGEERR|FALHA|Error/.test(l)).slice(0, 8).join('\n') : ''));
    done();
  });
});
(async () => {
  const q = tests.filter(x => !TIMED.includes(x[0]));
  await Promise.all([1, 2, 3, 4].map(async () => { while (q.length) await one(q.shift()); }));
  for (const x of tests.filter(x => TIMED.includes(x[0]))) await one(x);
  console.log(bad ? bad + ' verificações falharam' : 'todas as verificações passaram'); process.exit(bad ? 1 : 0);
})();
