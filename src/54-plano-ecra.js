  // ---------- Separador Plano ----------
  Object.assign(EN, {
    'recursos prontos': 'resources ready',
    'dá já com recompensas': 'possible now with rewards',
    'faltam {0}': '{0} to go',
    'Agora o nível {0}: ': 'Now level {0}: ',
    '(maior do que o armazém)': '(larger than the warehouse)',
    'Principal': 'HQ',
    'tens {0}': 'you have {0}',
    ' + {0} em recrutamento': ' + {0} in recruitment',
    'Recrutar': 'Recruit',
    'Marcar como feito': 'Mark as done',
    'na fila': 'queued',
    'Plano · {0} de {1} feitos': 'Plan · {0} of {1} done',
    'Plano cumprido. Pede o próximo.': 'Plan complete. Ask for the next one.',
    'Sem plano. Cola o JSON abaixo.': 'No plan. Paste the JSON below.',
    'Seguintes ({0})': 'Next ({0})',
    'Feitos ({0})': 'Done ({0})',
    'Plano em JSON': 'Plan as JSON',
    'Guardar plano': 'Save plan',
    'Limpar marcas': 'Clear marks',
    'Perfis de aldeia': 'Village profiles',
    '(o teu plano atual)': '(your current plan)',
    'Torre de vigia': 'Watchtower',
    'nível {0}': 'level {0}',
    'não': 'no',
    'Igreja': 'Church',
    'Aldeia inicial ({0})': 'Starting village ({0})',
    'Estátua e paladino': 'Statue and paladin',
    'primeira igreja': 'first church',
    '<b>{0} passos</b> a partir do que a aldeia já tem.': '<b>{0} steps</b> from what the village already has.',
    'No fim: {0}.': 'At the end: {0}.',
    'nenhuma': 'none',
    'Tropas: {0} · população {1} de {2}.': 'Troops: {0} · population {1} of {2}.',
    'Substituir o plano por este': 'Replace the plan with this one',
    'Usar este plano': 'Use this plan',
    'O que este mundo tem': 'What this world has'
  });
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
          const st = e <= 0 ? `<span class="ok">${T('recursos prontos')}</span>` : e2 <= 0 ? `<span class="ok">${T('dá já com recompensas')}</span>` : T('faltam {0}', cd(Date.now() + e * 1000));
          detail = `<div class="tbp-next">${nb.L < s0.lvl ? T('Agora o nível {0}: ', nb.L) : ''}${nb.c.map((x, k) => rIco(k) + fmt(x)).join(' ')} · ${st}${nb.c.some(x => x > +V.storage_max) ? ` <span class="warn">${T('(maior do que o armazém)')}</span>` : ''} <a class="btn" href="${link('main')}">${T('Principal')}</a></div>`;
          if (screen === 'main') { const row = document.getElementById('main_buildrow_' + s0.b); if (row) row.classList.add('tbp-buildhl'); }
        }
      } else if (s0.t === 'unit') detail = `<div class="tbp-next">${T('tens {0}', fmt(unitTot(s0.u) || 0))}${unitQ(s0.u) ? T(' + {0} em recrutamento', fmt(unitQ(s0.u))) : ''} <a class="btn" href="${link('train')}">${T('Recrutar')}</a></div>`;
      else detail = `<div class="tbp-next"><button class="btn" id="tbp-done">${T('Marcar como feito')}</button></div>`;
    }
    const stepRow = (s, i) => `<tr data-i="${i}"${i === ni ? ' class="tbp-cur"' : ''}><td>${dot(stats[i] === 'feito' ? 'g' : stats[i] === 'fila' ? 'y' : 'b')}<span style="${stats[i] === 'feito' ? 'text-decoration:line-through;color:#8a7a5c' : ''}">${esc(label(s))}</span>${stats[i] === 'fila' ? ` <span class="mut">${T('na fila')}</span>` : ''}${i === ni ? detail : ''}</td></tr>`;
    const doneI = steps.map((s, i) => i).filter(i => stats[i] === 'feito'), todoI = steps.map((s, i) => i).filter(i => stats[i] !== 'feito');
    let h = `<table class="vis"><tr><th>${T('Plano · {0} de {1} feitos', doneI.length, steps.length)}</th></tr>${todoI.slice(0, 15).map(i => stepRow(steps[i], i)).join('') || `<tr><td class="${steps.length ? 'ok' : 'mut'}">${steps.length ? T('Plano cumprido. Pede o próximo.') : T('Sem plano. Cola o JSON abaixo.')}</td></tr>`}</table>`;
    if (todoI.length > 15) h += `<details><summary class="mut">${T('Seguintes ({0})', todoI.length - 15)}</summary><table class="vis">${todoI.slice(15).map(i => stepRow(steps[i], i)).join('')}</table></details>`;
    if (doneI.length) h += `<details><summary class="mut">${T('Feitos ({0})', doneI.length)}</summary><table class="vis">${doneI.map(i => stepRow(steps[i], i)).join('')}</table></details>`;
    h += renderPerfis();
    h += `<details><summary class="mut">${T('Plano em JSON')}</summary><textarea id="tbp-json">${esc(JSON.stringify(plan, null, 1))}</textarea><button class="btn" id="tbp-save">${T('Guardar plano')}</button><button class="btn" id="tbp-reset">${T('Limpar marcas')}</button></details>`;
    return h;
  }


  // ---------- Perfis: gerar o plano desta aldeia para o mundo onde está ----------
  const profUI = { k: null, t: null, c: 0, f: null };
  const curUnits = () => { const o = {}; allU().forEach(u => { const t = unitTot(u); if (t != null || unitQ(u)) o[u] = (t || 0) + unitQ(u); }); return o; };
  function profOpts() {
    if (!profUI.k) profUI.k = PROF[plan.profile] ? plan.profile : +V.buildings.snob > 0 ? 'nobre' : WORLD.speed >= 50 ? 'speed' : 'inicio'; // ronda speed: o perfil Speed por omissão
    return { from: V.buildings, units: curUnits(), tower: profUI.t, church: profUI.c, first: profUI.f };
  }
  function renderPerfis() {
    const o = profOpts(), k = profUI.k, P = PROF[k], g = genPlan(k, o), S = g.sum;
    const sel = (id, opts, v) => `<select id="${id}">${opts.map(([x, n]) => `<option value="${x}"${String(x) === String(v) ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
    const bl = ['main', 'barracks', 'stable', 'garage', 'smith', 'market', 'wall', 'watchtower', 'church', 'snob', 'wood', 'stone', 'iron', 'farm', 'storage'].filter(b => S.lv[b] > 0 && bOk(b)).map(b => bName(b) + ' ' + S.lv[b]).join(', ');
    const ar = Object.entries(S.army).filter(([u, n]) => n > 0 && U[u]).map(([u, n]) => fmt(n) + ' ' + uName(u).toLowerCase()).join(', ');
    let h = `<details><summary><b>${T('Perfis de aldeia')}</b></summary><table class="vis"><tr><td>`;
    h += `<div>${sel('tbp-pk', Object.entries(PROF).map(([x, p]) => [x, T(p.n)]), k)}${plan.profile === k ? ` <span class="mut">${T('(o teu plano atual)')}</span>` : ''}</div><p class="mut">${esc(T(P.d))}</p>`;
    if (bOk('watchtower')) h += `<div>${T('Torre de vigia')} ${sel('tbp-pt', [0, 1, 3, 5, 10, 15, 20].filter(x => x <= bMax('watchtower')).map(x => [x, x ? T('nível {0}', x) : T('não')]), S.tower)}</div>`;
    if (WORLD.church) h += `<div>${T('Igreja')} ${sel('tbp-pc', [0, 1, 2, 3].filter(x => x <= bMax('church')).map(x => [x, x ? T('nível {0}', x) : T('não')]), S.church)}</div>`;
    if (HAS('knight') || WORLD.church) h += `<div><label><input type="checkbox" id="tbp-pf"${S.first ? ' checked' : ''}> ${T('Aldeia inicial ({0})', [HAS('knight') ? T('Estátua e paladino') : '', WORLD.church ? T('primeira igreja') : ''].filter(Boolean).join(', '))}</label></div>`;
    h += `<div style="margin-top:4px">${T('<b>{0} passos</b> a partir do que a aldeia já tem.', g.steps.length)}</div>`;
    h += `<div class="mut">${T('No fim: {0}.', esc(bl))}</div><div class="mut">${T('Tropas: {0} · população {1} de {2}.', esc(ar || T('nenhuma')), fmt(S.pop), fmt(S.cap))}</div>`;
    h += `<button class="btn" id="tbp-puse" type="button">${(plan.steps || []).length ? T('Substituir o plano por este') : T('Usar este plano')}</button></td></tr></table>`;
    h += `<details><summary class="mut">${T('O que este mundo tem')}</summary><ul style="margin:4px 0;padding-left:16px">${worldNotes().map(x => `<li>${x}</li>`).join('')}</ul></details></details>`;
    return h;
  }
