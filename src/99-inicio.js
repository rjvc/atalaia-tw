  Object.assign(EN, {
    "As ferramentas desta página falharam: {0}. O resto do painel funciona; manda-me esta mensagem.": "The tools for this page failed: {0}. The rest of the panel works; send me this message.",
    "Erro: {0}": "Error: {0}"
  });
  // Um erro nas ferramentas de uma página do jogo não pode deixar o painel vazio
  try { renderCtx(); } catch (e) { console.error('[Atalaia]', e); try { $('tbp-ctx').innerHTML = '<p class="warn">' + T('As ferramentas desta página falharam: {0}. O resto do painel funciona; manda-me esta mensagem.', esc(e.message)) + '</p>'; } catch (x) {} }
  try { render(); } catch (e) { console.error('[Atalaia]', e); try { $('tbp-body').innerHTML = '<p class="warn">' + T('Erro: {0}', esc(e.message)) + '</p>'; } catch (x) {} }
  // Configurações do mundo: 3 ficheiros públicos, relidos uma vez por semana
  // num mundo novo (sem nada guardado) lê-se já: até lá os números são os do mundo clássico
  setTimeout(() => { loadWorld(false).then(ch => { if (ch) { safeRender(); try { renderCtx(); } catch (e) {} } }).catch(() => {}); }, getG(WKEY, null) ? 6000 : 200);
  // Vizinhança: relida sozinha no máximo de 6 em 6 horas (ficheiros públicos do mundo)
  setTimeout(() => { const m = get('map', null); if (getG('tbp_auto', true) && !document.hidden && (!m || Date.now() - m.t > 6 * 3600000)) analyseMap(m ? m.R : 15).then(() => safeRender()).catch(() => {}); }, 4000);
  if (getG('tbp_auto', true)) setTimeout(() => refresh(false), 300);
  // enquanto a página está aberta: volta a verificar ao ritmo escolhido e redesenha os estados que dependem do tempo
  setInterval(() => { if (document.hidden) return; if (getG('tbp_auto', true)) refresh(false); else if (tab === 'agora' || tab === 'evol') safeRender(); }, 30000);
  try { if (W.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {}
  // Gancho para os testes automáticos (não é usado no jogo)
  try { if (W.__ATALAIA_TEST__) Object.assign(W.__ATALAIA_TEST__, { scavAfterSend, scavDur, sleepWin, inNight, wakeWindow, refresh, parseOffers, TMISS, T, LANG, GLANG, genPlan, worldNotes, PROF, bPopAt, farmCap, storCap, parseScav, parseTrain, parseTrainSplit, parseMain, parseCmds, parseInc, parseSmith, parseWorldXml, applyWorld, scavConst, scavPlan, parseReport, lootWhen, lootSum, lootVillages, loots, lootFind, lootReadAll, lootTips, lootRun, recommend, modelGoals, modelKey, modelList, modelW, situation, rowsAgora, parseProd, parseBuilds, parseUnits, refreshAcc, accData, triage, transfers, supportPlan, opPlan, roleTemplate, suggestRoles, renderConta, HAS, otherOwner, nightQueue, marketAdvice, renderNobre, renderPlano, renderEvol, status, nextStep, renderAgora, ctxAgain, otherVillages, guessUnit, parseWhen, cost, WORLD, U, B, SPD, DEF }); } catch (e) {}
  }
})();
