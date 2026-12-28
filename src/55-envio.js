  Object.assign(EN, {
    'último toque: {0} ms depois': 'last tap: {0} ms late', 'último toque: {0} ms antes': 'last tap: {0} ms early', 'Botão abre antes (ms)': 'Button opens early (ms)', 'para dar tempo a tocares': 'to give you time to tap',
    'Na página de confirmação (ou de cancelar) aparece um botão com a contagem: fica verde quando é para tocar.': 'On the confirmation (or cancel) page there is a button with the countdown: it turns green when it is time to tap.',
    'Tropas': 'Troops', 'Abrir a Praça preenchida': 'Open the rally point filled in', 'Abrir os meus comandos': 'Open my commands', 'Avisa 2 minutos e 30 segundos antes, com o jogo aberto. O último clique é sempre teu.': 'Warns 2 minutes and 30 seconds before, with the game open. The last click is always yours.',
    'Para o comando que vais cancelar, usa o destino e as tropas de cima.': 'For the command you are going to cancel, use the target and troops above.',
    'Hora de envio': 'Send time', 'Origem': 'Origin', 'Destino': 'Target', 'Unidade mais lenta': 'Slowest unit', 'Chegada': 'Arrival', 'Ajuste (ms)': 'Offset (ms)',
    'o teu atraso': 'your latency', 'Calcular e contar': 'Calculate and count down', 'Parar': 'Stop', 'Destino no mapa': 'Target on map',
    'Snipe por cancelamento': 'Snipe by cancelling', 'Voltar a casa às': 'Back home at', 'ex.: logo antes do nobre': 'e.g. just before the nobleman',
    'Saída do teu comando': 'Your command departure', 'da página do comando': 'from the command page', 'Calcular e contar até cancelar': 'Calculate and count down to cancel',
    'Lealdade': 'Loyalty', 'Lealdade atual': 'Current loyalty', 'daqui a': 'in'
  });
  // ---------- Separador Envio ----------
  function renderEnvio() {
    const sv = Object.assign({ from: own.join('|'), to: '', unit: 'light', lat: 0 }, getG('tbp_sendcfg', {})); if (!sv.from) sv.from = own.join('|'); if (!sv.to) sv.to = '';
    const t = new Date(), dstr = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
    return `<table class="vis"><tr><th colspan="2">${T('Hora de envio')}</th></tr>
<tr><td>${T('Origem')}</td><td><input type="text" id="tbp-sf" value="${esc(sv.from)}" style="width:80px"></td></tr>
<tr><td>${T('Destino')}</td><td><input type="text" id="tbp-st" value="${esc(sv.to)}" placeholder="123|456" style="width:80px"></td></tr>
<tr><td>${T('Unidade mais lenta')}</td><td><select id="tbp-su">${Object.entries(SPD).map(([k, v]) => `<option value="${k}" ${k === sv.unit ? 'selected' : ''}>${T(v[0])}</option>`).join('')}</select></td></tr>
<tr><td>${T('Tropas')}</td><td>${allU().map(u => `<label style="display:inline-block;margin:1px 4px 1px 0;white-space:nowrap"><img src="/graphic/unit/unit_${u}.webp" alt="${uName(u)}" title="${uName(u)}" style="width:18px;height:18px;vertical-align:middle"> <input type="number" min="0" class="tbp-stu" data-u="${u}" value="${+(sv.tr || {})[u] || ''}" style="width:48px"></label>`).join('')}</td></tr>
<tr><td>${T('Chegada')}</td><td><input type="date" id="tbp-sd" value="${dstr}"> <input type="text" id="tbp-sh" placeholder="hh:mm:ss.mmm" autocomplete="off" value="${esc(sv.time || '')}" style="width:110px"></td></tr>
<tr><td>${T('Ajuste (ms)')}</td><td><input type="number" id="tbp-sl" value="${+sv.lat || 0}" style="width:60px"> <span class="mut">${T('o teu atraso')}${getG('tbp_late', null) ? ' · ' + T(getG('tbp_late', null).ms < 0 ? 'último toque: {0} ms antes' : 'último toque: {0} ms depois', Math.abs(getG('tbp_late', null).ms)) : ''}</span></td></tr>
<tr><td>${T('Botão abre antes (ms)')}</td><td><input type="number" id="tbp-sadv" min="0" max="2000" step="50" value="${isNum(sv.adv) ? sv.adv : 250}" style="width:60px"> <span class="mut">${T('para dar tempo a tocares')}</span></td></tr>
<tr><td colspan="2"><button class="btn" id="tbp-sgo">${T('Calcular e contar')}</button><button class="btn" id="tbp-sx">${T('Parar')}</button>${coordsIn(sv.to)[0] ? ` <a href="${link('map')}&x=${coordsIn(sv.to)[0][0]}&y=${coordsIn(sv.to)[0][1]}">${T('Destino no mapa')}</a>` : ''} <a class="btn" id="tbp-sfill" href="${link('place')}">${T('Abrir a Praça preenchida')}</a><div class="mut">${T('Avisa 2 minutos e 30 segundos antes, com o jogo aberto. O último clique é sempre teu.')} ${T('Na página de confirmação (ou de cancelar) aparece um botão com a contagem: fica verde quando é para tocar.')}</div></td></tr></table>
<details><summary><b>${T('Snipe por cancelamento')}</b></summary><table class="vis">
<tr><td>${T('Voltar a casa às')}</td><td><input type="text" id="tbp-cr" placeholder="hh:mm:ss.mmm" autocomplete="off" value="${esc(sv.cr || '')}" style="width:110px"> <span class="mut">${T('ex.: logo antes do nobre')}</span></td></tr>
<tr><td>${T('Saída do teu comando')}</td><td><input type="text" id="tbp-c0" placeholder="hh:mm:ss.mmm" autocomplete="off" value="${esc(sv.c0 || '')}" style="width:110px"> <span class="mut">${T('da página do comando')}</span></td></tr>
<tr><td colspan="2" id="tbp-cout" class="mut"></td></tr>
<tr><td colspan="2"><button class="btn" id="tbp-cgo">${T('Calcular e contar até cancelar')}</button> <a class="btn" href="${link('place')}">${T('Abrir os meus comandos')}</a><div class="mut">${T('Para o comando que vais cancelar, usa o destino e as tropas de cima.')}</div></td></tr></table></details>
<details><summary><b>${T('Lealdade')}</b></summary><table class="vis">
<tr><td>${T('Lealdade atual')}</td><td><input type="number" id="tbp-ll" min="0" max="100" value="${+sv.ll || 100}" style="width:50px"> ${T('daqui a')} <input type="number" id="tbp-lh" min="0" step="0.5" value="${+sv.lh || 0}" style="width:50px"> h</td></tr>
<tr><td colspan="2" id="tbp-lout"></td></tr></table></details>
`;
  }

