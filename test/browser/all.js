// Corre todas as verificações em Chrome real e resume. CHROME=/caminho/chrome npm run browser
const { spawnSync } = require('child_process'); const fs = require('fs'); const path = require('path'); const os = require('os');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atalaia-browser-'));
// tabs, menu e conta recebem o modo (telemóvel/computador); os outros, a pasta das imagens
const tests = [['ui', dir], ['pin', dir], ['tabs', 'mobile'], ['tabs', 'desktop'], ['menu', 'mobile'], ['menu', 'desktop'], ['run'], ['contrast'], ['tr'], ['main', dir], ['fa'], ['hold', dir], ['hold2'], ['conta', 'mobile'], ['conta', 'desktop'], ['aj'],['sc'],['trq'],['lado']];
let bad = 0;
for (const [t, arg] of tests) {
  const r = spawnSync(process.execPath, [path.join(__dirname, t + '.js')].concat(arg ? [arg] : []), { cwd: dir, encoding: 'utf8', timeout: 20 * 60000 });
  const outp = (r.stdout || '') + (r.stderr || '');
  const fail = r.status !== 0 || /PAGEERR|FALHA|TimeoutError/.test(outp);
  if (fail) bad++;
  console.log((fail ? 'FALHOU ' : 'ok     ') + t + (arg && arg !== dir ? ' ' + arg : '') + (fail ? '\n' + outp.split('\n').filter(l => /PAGEERR|FALHA|Error/.test(l)).slice(0, 8).join('\n') : ''));
}
console.log(bad ? bad + ' verificações falharam' : 'todas as verificações passaram'); process.exit(bad ? 1 : 0);
