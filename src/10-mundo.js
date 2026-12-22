  Object.assign(EN, {
    'Madeira': 'Wood', 'Argila': 'Clay', 'Ferro': 'Iron',
    'Batedor': 'Scout', 'Cav. leve ou paladino': 'Light cav. or paladin', 'Cav. pesada': 'Heavy cav.', 'Lança, machado ou arqueiro': 'Spear, axe or archer',
    'Espadachim': 'Swordsman', 'Aríete ou catapulta': 'Ram or catapult', 'Nobre': 'Nobleman',
    'Lanceiros': 'Spear fighters', 'Espadachins': 'Swordsmen', 'Bárbaros': 'Axemen', 'Arqueiros': 'Archers', 'Batedores': 'Scouts', 'Cavalaria leve': 'Light cavalry',
    'Arqueiros a cavalo': 'Mounted archers', 'Cavalaria pesada': 'Heavy cavalry', 'Aríetes': 'Rams', 'Catapultas': 'Catapults', 'Paladino': 'Paladin', 'Nobres': 'Noblemen'
  });
  // ================= Dados do jogo =================
  // Custos base e nomes (iguais em todos os mundos). Velocidades, população, carga, defesa e fatores de custo
  // vêm depois do próprio mundo (12-config-do-mundo.js); os números abaixo só valem até essa leitura.
  const B = {
    main: ['Edifício principal', [90, 80, 70], [1.26, 1.275, 1.26]],
    barracks: ['Quartel', [200, 170, 90], [1.26, 1.28, 1.26]],
    stable: ['Estábulo', [270, 240, 260], [1.26, 1.28, 1.26]],
    garage: ['Oficina', [300, 240, 260], [1.26, 1.28, 1.26]],
    watchtower: ['Torre de vigia', [12000, 14000, 10000], [1.17, 1.17, 1.18]],
    snob: ['Academia', [15000, 25000, 10000], [2, 2, 2]],
    smith: ['Ferreiro', [220, 180, 240], [1.26, 1.275, 1.26]],
    statue: ['Estátua', [220, 220, 220], [1.26, 1.275, 1.26]],
    market: ['Mercado', [100, 100, 100], [1.26, 1.275, 1.26]],
    wood: ['Bosque', [50, 60, 40], [1.25, 1.275, 1.245]],
    stone: ['Poço de argila', [65, 50, 40], [1.27, 1.265, 1.24]],
    iron: ['Mina de ferro', [75, 65, 70], [1.252, 1.275, 1.24]],
    farm: ['Fazenda', [45, 40, 30], [1.3, 1.32, 1.29]],
    storage: ['Armazém', [60, 50, 40], [1.265, 1.27, 1.245]],
    hide: ['Esconderijo', [50, 60, 50], [1.25, 1.25, 1.25]],
    church: ['Igreja', [16000, 20000, 5000], [1.26, 1.28, 1.26]],
    church_f: ['Primeira igreja', [10, 20, 10], [1.26, 1.28, 1.26]],
    place: ['Praça de reuniões', [10, 40, 30], [1.26, 1.275, 1.26]],
    wall: ['Muralha', [50, 100, 20], [1.26, 1.275, 1.26]]
  };
  // nome, custo, população, carga, edifício
  const U = {
    spear: ['Lanceiros', [50, 30, 10], 1, 25, 'barracks'],
    sword: ['Espadachins', [30, 30, 70], 1, 15, 'barracks'],
    axe: ['Bárbaros', [60, 30, 40], 1, 10, 'barracks'],
    archer: ['Arqueiros', [100, 30, 60], 1, 10, 'barracks'],
    spy: ['Batedores', [50, 50, 20], 2, 0, 'stable'],
    light: ['Cavalaria leve', [125, 100, 250], 4, 80, 'stable'],
    marcher: ['Arqueiros a cavalo', [250, 100, 150], 5, 50, 'stable'],
    heavy: ['Cavalaria pesada', [200, 150, 600], 6, 50, 'stable'],
    ram: ['Aríetes', [300, 200, 200], 5, 0, 'garage'],
    catapult: ['Catapultas', [320, 400, 100], 8, 0, 'garage'],
    knight: ['Paladino', [0, 0, 0], 10, 100, 'statue'],
    snob: ['Nobres', [40000, 50000, 50000], 100, 0, 'snob']
  };
  const SPD = { spy: ['Batedor', 10], light: ['Cav. leve ou paladino', 11.111111], heavy: ['Cav. pesada', 12.222222], axe: ['Lança, machado ou arqueiro', 20], sword: ['Espadachim', 24.444444], ram: ['Aríete ou catapulta', 33.333333], snob: ['Nobre', 38.888889] };
  // Unidade mais rápida compatível com um ataque: R = segundos que faltavam quando foi visto pela 1.ª vez, d = campos
  const guessUnit = (R, d) => Object.entries(SPD).map(([k, [n, sp]]) => [k, n, d * sp * 60]).sort((a, b) => a[2] - b[2]).find(x => x[2] >= R - 2) || null;
  // defesa geral / contra cavalaria / contra arqueiros (valores base; o mundo substitui)
  const DEF = { spear: [15, 45, 20], sword: [50, 25, 40], axe: [10, 5, 10], archer: [50, 40, 5], spy: [2, 1, 2], light: [30, 40, 30], marcher: [40, 30, 50], heavy: [200, 80, 180], knight: [250, 400, 150] };
  const LF = [0.10, 0.25, 0.50, 0.75];
  const RN = [T('Madeira'), T('Argila'), T('Ferro')], RC = ['wood', 'stone', 'iron'];

