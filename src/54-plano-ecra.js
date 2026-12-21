  // ---------- Separador Plano ----------
  // Uma só lista: o passo seguinte aparece destacado com o que falta e o botão para o fazer
  function renderPlano() {
    const steps = plan.steps || [], stats = steps.map(status), ni = stats.findIndex(x => x === 'falta');
    let detail = '';
    if (ni >= 0) {
      const s0 = steps[ni];
      if (s0.t === 'build') {
        const nb = nextBuildCost();
        if (nb) {
          const r = res(), e = etaFor(nb.c), rw = get('rewards', null), rr = rw ? rw.r : [0, 0, 0];
          const e2 = Math.max(0, ...nb.c.map((x, k) => (x - r[k] - rr[k]) / (prod()[k] || 1e-9)));
          const st = e <= 0 ? '<span class="ok">recursos prontos</span>' : e2 <= 0 ? '<span class="ok">dá já com recompensas</span>' : 'faltam ' + cd(Date.now() + e * 1000);
          detail = `<div class="tbp-next">${nb.L < s0.lvl ? 'Agora o nível ' + nb.L + ': ' : ''}${nb.c.map((x, k) => rIco(k) + fmt(x)).join(' ')} · ${st}${nb.c.some(x => x > +V.storage_max) ? ' <span class="warn">(maior do que o armazém)</span>' : ''} <a class="btn" href="${link('main')}">Principal</a></div>`;
          if (screen === 'main') { const row = document.getElementById('main_buildrow_' + s0.b); if (row) row.classList.add('tbp-buildhl'); }
        }
      } else if (s0.t === 'unit') detail = `<div class="tbp-next">tens ${fmt(unitTot(s0.u) || 0)}${unitQ(s0.u) ? ' + ' + fmt(unitQ(s0.u)) + ' em recrutamento' : ''} <a class="btn" href="${link('train')}">Recrutar</a></div>`;
      else detail = '<div class="tbp-next"><button class="btn" id="tbp-done">Marcar como feito</button></div>';
    }
    const stepRow = (s, i) => `<tr data-i="${i}"${i === ni ? ' class="tbp-cur"' : ''}><td>${dot(stats[i] === 'feito' ? 'g' : stats[i] === 'fila' ? 'y' : 'b')}<span style="${stats[i] === 'feito' ? 'text-decoration:line-through;color:#8a7a5c' : ''}">${esc(label(s))}</span>${stats[i] === 'fila' ? ' <span class="mut">na fila</span>' : ''}${i === ni ? detail : ''}</td></tr>`;
    const doneI = steps.map((s, i) => i).filter(i => stats[i] === 'feito'), todoI = steps.map((s, i) => i).filter(i => stats[i] !== 'feito');
    let h = `<table class="vis"><tr><th>Plano · ${doneI.length} de ${steps.length} feitos</th></tr>${todoI.map(i => stepRow(steps[i], i)).join('') || `<tr><td class="${steps.length ? 'ok' : 'mut'}">${steps.length ? 'Plano cumprido. Pede o próximo.' : 'Sem plano. Cola o JSON abaixo.'}</td></tr>`}</table>`;
    if (doneI.length) h += `<details><summary class="mut">Feitos (${doneI.length})</summary><table class="vis">${doneI.map(i => stepRow(steps[i], i)).join('')}</table></details>`;
    h += `<details><summary class="mut">Plano em JSON</summary><textarea id="tbp-json">${esc(JSON.stringify(plan, null, 1))}</textarea><button class="btn" id="tbp-save">Guardar plano</button><button class="btn" id="tbp-reset">Limpar marcas</button></details>`;
    return h;
  }

