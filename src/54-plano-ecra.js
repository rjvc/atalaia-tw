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
    let h = `<table class="vis"><tr><th>Plano · ${doneI.length} de ${steps.length} feitos</th></tr>${todoI.slice(0, 15).map(i => stepRow(steps[i], i)).join('') || `<tr><td class="${steps.length ? 'ok' : 'mut'}">${steps.length ? 'Plano cumprido. Pede o próximo.' : 'Sem plano. Cola o JSON abaixo.'}</td></tr>`}</table>`;
    if (todoI.length > 15) h += `<details><summary class="mut">Seguintes (${todoI.length - 15})</summary><table class="vis">${todoI.slice(15).map(i => stepRow(steps[i], i)).join('')}</table></details>`;
    if (doneI.length) h += `<details><summary class="mut">Feitos (${doneI.length})</summary><table class="vis">${doneI.map(i => stepRow(steps[i], i)).join('')}</table></details>`;
    h += renderPerfis();
    h += `<details><summary class="mut">Plano em JSON</summary><textarea id="tbp-json">${esc(JSON.stringify(plan, null, 1))}</textarea><button class="btn" id="tbp-save">Guardar plano</button><button class="btn" id="tbp-reset">Limpar marcas</button></details>`;
    return h;
  }


  // ---------- Perfis: gerar o plano desta aldeia para o mundo onde está ----------
  const profUI = { k: null, t: null, c: 0, f: null };
  const curUnits = () => { const o = {}; allU().forEach(u => { const t = unitTot(u); if (t != null || unitQ(u)) o[u] = (t || 0) + unitQ(u); }); return o; };
  function profOpts() {
    if (!profUI.k) profUI.k = PROF[plan.profile] ? plan.profile : +V.buildings.snob > 0 ? 'nobre' : 'inicio';
    return { from: V.buildings, units: curUnits(), tower: profUI.t, church: profUI.c, first: profUI.f };
  }
  function renderPerfis() {
    const o = profOpts(), k = profUI.k, P = PROF[k], g = genPlan(k, o), S = g.sum;
    const sel = (id, opts, v) => `<select id="${id}">${opts.map(([x, n]) => `<option value="${x}"${String(x) === String(v) ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
    const bl = ['main', 'barracks', 'stable', 'garage', 'smith', 'market', 'wall', 'watchtower', 'church', 'snob', 'wood', 'stone', 'iron', 'farm', 'storage'].filter(b => S.lv[b] > 0 && bOk(b)).map(b => B[b][0] + ' ' + S.lv[b]).join(', ');
    const ar = Object.entries(S.army).filter(([u, n]) => n > 0 && U[u]).map(([u, n]) => fmt(n) + ' ' + U[u][0].toLowerCase()).join(', ');
    let h = `<details><summary><b>Perfis de aldeia</b></summary><table class="vis"><tr><td>`;
    h += `<div>${sel('tbp-pk', Object.entries(PROF).map(([x, p]) => [x, p.n]), k)}${plan.profile === k ? ' <span class="mut">(o teu plano atual)</span>' : ''}</div><p class="mut">${esc(P.d)}</p>`;
    if (bOk('watchtower')) h += `<div>Torre de vigia ${sel('tbp-pt', [0, 1, 3, 5, 10, 15, 20].filter(x => x <= bMax('watchtower')).map(x => [x, x ? 'nível ' + x : 'não']), S.tower)}</div>`;
    if (WORLD.church) h += `<div>Igreja ${sel('tbp-pc', [0, 1, 2, 3].filter(x => x <= bMax('church')).map(x => [x, x ? 'nível ' + x : 'não']), S.church)}</div>`;
    if (HAS('knight') || WORLD.church) h += `<div><label><input type="checkbox" id="tbp-pf"${S.first ? ' checked' : ''}> Aldeia inicial (${[HAS('knight') ? 'Estátua e paladino' : '', WORLD.church ? 'primeira igreja' : ''].filter(Boolean).join(', ')})</label></div>`;
    h += `<div style="margin-top:4px"><b>${g.steps.length} passos</b> a partir do que a aldeia já tem.</div>`;
    h += `<div class="mut">No fim: ${esc(bl)}.</div><div class="mut">Tropas: ${esc(ar || 'nenhuma')} · população ${fmt(S.pop)} de ${fmt(S.cap)}.</div>`;
    h += `<button class="btn" id="tbp-puse" type="button">${(plan.steps || []).length ? 'Substituir o plano por este' : 'Usar este plano'}</button></td></tr></table>`;
    h += `<details><summary class="mut">O que este mundo tem</summary><ul style="margin:4px 0;padding-left:16px">${worldNotes().map(x => `<li>${x}</li>`).join('')}</ul></details></details>`;
    return h;
  }
