// Monta o userscript: junta os módulos de src/ pela ordem do nome e escreve atalaia.user.js
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, 'src');
const parts = fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort();
const out = parts.map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('');
if (out.includes('\u2014')) { console.error('Travessão encontrado no código: proibido.'); process.exit(1); }
fs.writeFileSync(path.join(__dirname, 'atalaia.user.js'), out);
console.log('atalaia.user.js: ' + parts.length + ' módulos, ' + out.length + ' bytes, versão ' + (out.match(/@version\s+(\S+)/) || [])[1]);
