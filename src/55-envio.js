  // ---------- Separador Envio ----------
  function renderEnvio() {
    const sv = Object.assign({ from: own.join('|'), to: '', unit: 'light', lat: 0 }, getG('tbp_sendcfg', {})); if (!sv.from) sv.from = own.join('|'); if (!sv.to) sv.to = '';
    const t = new Date(), dstr = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
    return `<table class="vis"><tr><th colspan="2">Hora de envio</th></tr>
<tr><td>Origem</td><td><input type="text" id="tbp-sf" value="${esc(sv.from)}" style="width:80px"></td></tr>
<tr><td>Destino</td><td><input type="text" id="tbp-st" value="${esc(sv.to)}" placeholder="123|456" style="width:80px"></td></tr>
<tr><td>Unidade mais lenta</td><td><select id="tbp-su">${Object.entries(SPD).map(([k, v]) => `<option value="${k}" ${k === sv.unit ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></td></tr>
<tr><td>Chegada</td><td><input type="date" id="tbp-sd" value="${dstr}"> <input type="text" id="tbp-sh" placeholder="hh:mm:ss.mmm" autocomplete="off" value="${esc(sv.time || '')}" style="width:110px"></td></tr>
<tr><td>Ajuste (ms)</td><td><input type="number" id="tbp-sl" value="${+sv.lat || 0}" style="width:60px"> <span class="mut">o teu atraso</span></td></tr>
<tr><td colspan="2"><button class="btn" id="tbp-sgo">Calcular e contar</button><button class="btn" id="tbp-sx">Parar</button>${coordsIn(sv.to)[0] ? ` <a href="${link('map')}&x=${coordsIn(sv.to)[0][0]}&y=${coordsIn(sv.to)[0][1]}">Destino no mapa</a>` : ''} · <a href="${link('place')}">Praça de reuniões</a></td></tr></table>
<details><summary><b>Snipe por cancelamento</b></summary><table class="vis">
<tr><td>Voltar a casa às</td><td><input type="text" id="tbp-cr" placeholder="hh:mm:ss.mmm" autocomplete="off" value="${esc(sv.cr || '')}" style="width:110px"> <span class="mut">ex.: logo antes do nobre</span></td></tr>
<tr><td>Saída do teu comando</td><td><input type="text" id="tbp-c0" placeholder="hh:mm:ss.mmm" autocomplete="off" value="${esc(sv.c0 || '')}" style="width:110px"> <span class="mut">da página do comando</span></td></tr>
<tr><td colspan="2" id="tbp-cout" class="mut"></td></tr>
<tr><td colspan="2"><button class="btn" id="tbp-cgo">Calcular e contar até cancelar</button></td></tr></table></details>
<details><summary><b>Lealdade</b></summary><table class="vis">
<tr><td>Lealdade atual</td><td><input type="number" id="tbp-ll" min="0" max="100" value="${+sv.ll || 100}" style="width:50px"> daqui a <input type="number" id="tbp-lh" min="0" step="0.5" value="${+sv.lh || 0}" style="width:50px"> h</td></tr>
<tr><td colspan="2" id="tbp-lout"></td></tr></table></details>
`;
  }

