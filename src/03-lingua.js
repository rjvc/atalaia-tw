  // ================= Língua =================
  // Duas línguas diferentes: a do JOGO (para ler as páginas; vem do domínio do servidor) e a do PAINEL (escolhida nas
  // Opções; por omissão a do jogo). Os textos do painel escrevem-se em português dentro de T('...'); cada módulo junta
  // as suas traduções a EN. Valores variáveis entram como {0}, {1}... e passam como argumentos: T('faltam {0}', x).
  // Clone privado (localhost, rede local...): páginas em português, e o motor automático (85) pode trabalhar
  const PRIV = /^(localhost|127\.0\.0\.1|10(\.\d{1,3}){3}|192\.168(\.\d{1,3}){2}|172\.(1[6-9]|2\d|3[01])(\.\d{1,3}){2}|([a-z0-9-]+\.)+(localhost|test|local|lan|internal|home\.arpa))$/i.test(location.hostname);
  const GLANG = PRIV || /\.com\.pt$/i.test(location.hostname) ? 'pt' : 'en';
  const LANG = (() => { try { const v = GM_getValue('tbp_lang', null); if (v === 'pt' || v === 'en') return v; } catch (e) {} return GLANG; })();
  const LOC = LANG === 'en' ? 'en-GB' : 'pt-PT';
  const EN = {};
  const TMISS = new Set(); // textos sem tradução (os testes verificam que fica vazio)
  const T = (s, ...a) => {
    let r = s;
    if (LANG !== 'pt') { if (EN[s] != null) r = EN[s]; else TMISS.add(s); }
    return a.length ? r.replace(/\{(\d+)\}/g, (m, i) => a[+i] != null ? a[+i] : '') : r;
  };
  // Nomes no painel (os nomes portugueses ficam em B e U, em 10-mundo.js)
  const BN_EN = { main: 'Headquarters', barracks: 'Barracks', stable: 'Stable', garage: 'Workshop', watchtower: 'Watchtower', snob: 'Academy', smith: 'Smithy', statue: 'Statue', market: 'Market', wood: 'Timber camp', stone: 'Clay pit', iron: 'Iron mine', farm: 'Farm', storage: 'Warehouse', hide: 'Hiding place', church: 'Church', church_f: 'First church', place: 'Rally point', wall: 'Wall' };
  const UN_EN = { spear: 'Spear fighters', sword: 'Swordsmen', axe: 'Axemen', archer: 'Archers', spy: 'Scouts', light: 'Light cavalry', marcher: 'Mounted archers', heavy: 'Heavy cavalry', ram: 'Rams', catapult: 'Catapults', knight: 'Paladin', snob: 'Noblemen', militia: 'Militia' };
  const bName = b => LANG === 'en' ? BN_EN[b] || b : (B[b] ? B[b][0] : b);
  const uName = u => LANG === 'en' ? UN_EN[u] || u : (U[u] ? U[u][0] : u);
  // Textos das páginas do jogo, por língua do jogo. Os ingleses vêm do tribalwars.net/.co.uk/.us e estão por confirmar
  // em páginas reais (usar "Copiar esta página para diagnóstico").
  const GT = {
    pt: {
      when: '(hoje|amanh[ãa]|ontem|(?:em\\s+)?(\\d{1,2})\\.(\\d{1,2})\\.?)\\s*(?:às|as)\\s*(\\d{1,2}):(\\d{2})(?::(\\d{2}))?',
      tomorrow: /amanh/i, yesterday: /ontem/i,
      level: 'nivel', buildQueue: /^\s*Fila de constru/i, cancel: /Cancelar/,
      offerHead: [/ofere[çc]o/i, /procuro/i], merchants: /(?:Comerciantes|Mercadores)[^\d]{0,30}(\d+)\s*\/\s*(\d+)/i, howMany: /quantas/i, recruit: /^\s*recrutar\s*$/i, duration: /Dura[çc][ãa]o/i,
      rewards: /Recursos recolh[íi]veis:?\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)/, rewardsBox: /Recursos recolh[íi]veis/,
      prodCols: { pts: /pontos/i, store: /armaz/i, merch: /comerc/i, farm: /fazenda|popula/i, build: /constru/i, rec: /recrut/i },
      unitRows: [['own', /tuas|suas|pr[oó]pri/i], ['inVil', /na aldeia|dentro/i], ['out', /fora/i], ['transit', /tr[aâ]nsito|caminho/i], ['total', /total/i]],
      units: [['marcher', /arqueiros? a cavalo/], ['heavy', /cavalaria pesada/], ['light', /cavalaria leve/], ['spear', /lanceiro/], ['sword', /espadach/],
        ['axe', /viking|b[áa]rbaro/], ['archer', /arqueiro/], ['spy', /batedor/], ['ram', /ar[íi]ete/], ['catapult', /catapulta/], ['knight', /paladino/], ['snob', /nobre/]],
      barb: /b[áa]rbara|b[óo]nus/i, report: { time: /^Tempo de batalha/i, from: /^Origem/i, to: /^Destino/i, def: /^Defensor/i, qty: /^Quantidade/i, loss: /^Baixas/i, haul: /^Saque/i },
      bname: b => B[b] ? B[b][0] : b
    },
    en: {
      when: '(today|tomorrow|yesterday|(?:on\\s+)?(\\d{1,2})\\.(\\d{1,2})\\.?)\\s*at\\s*(\\d{1,2}):(\\d{2})(?::(\\d{2}))?',
      tomorrow: /tomorrow/i, yesterday: /yesterday/i,
      level: 'level', buildQueue: /^\s*(Construction|Building) queue/i, cancel: /Cancel/,
      offerHead: [/\boffer/i, /\bfor\b/i], merchants: /Merchants[^\d]{0,30}(\d+)\s*\/\s*(\d+)/i, howMany: /number of offers|how many/i, recruit: /^\s*recruit\s*$/i, duration: /Duration/i,
      rewards: /(?:Collectable|Collectible) resources:?\s*([\d.,]+)\s+([\d.,]+)\s+([\d.,]+)/i, rewardsBox: /(?:Collectable|Collectible) resources/i,
      prodCols: { pts: /points/i, store: /warehouse|storage/i, merch: /merchant/i, farm: /farm|population/i, build: /construction|build/i, rec: /recruit/i },
      unitRows: [['own', /your own|own/i], ['inVil', /in the village|in village/i], ['out', /outside/i], ['transit', /in transit|on the way/i], ['total', /total/i]],
      units: [['marcher', /mounted archer/], ['heavy', /heavy cavalry/], ['light', /light cavalry/], ['spear', /spear/], ['sword', /swords/],
        ['axe', /axe/], ['archer', /archer/], ['spy', /scout/], ['ram', /\brams?\b/], ['catapult', /catapult/], ['knight', /paladin/], ['snob', /noblem[ae]n/]],
      barb: /barbarian|bonus/i, report: { time: /^Battle time/i, from: /^Origin/i, to: /^Destination/i, def: /^Defender/i, qty: /^Quantity/i, loss: /^Losses/i, haul: /^Haul/i },
      bname: b => BN_EN[b] || b
    }
  }[GLANG];
