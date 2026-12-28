# Fixtures

Fragmentos de páginas do jogo, reduzidos ao que os leitores usam e anonimizados:
ligações trocadas por `#ecra-id`, campos escondidos e scripts de sessão removidos,
nomes, ids, pontos e coordenadas substituídos por valores fictícios.

Uma fixture nova vinda do jogo tem de ser anonimizada da mesma forma antes do commit:
nada que permita encontrar a conta ou a aldeia no mapa.

- `train.html`, `main.html`, `overview.html`, `am_farm.html`, `scavenge.html`, `smith.html`: estrutura do jogo.
- `get_unit_info.xml`, `get_building_info.xml`, `get_config.xml`: respostas do jogo (config reduzida aos campos usados).
- `incomings.html`: SINTÉTICO. Substituir por um fragmento real assim que houver ataques a chegar.
- `market-own_offer.html`: REAL (PC, Criar ofertas): tabela "As suas ofertas" com os dois recursos na mesma célula e a quantidade na linha de baixo. Ids das ofertas trocados e gráfico de tendências cortado; a 2.ª quantidade passou a 3 para o teste.
- `market-send.html`: REAL (PC, separador Enviar do mercado): barra dos mercadores (`#market_merchant_available_count`/`_total_count`). Sem dados da conta.
- `report.html`: SINTÉTICO, relatório de saque montado à mão com os rótulos e a ordem das linhas de uma página real (PC). Todos os nomes, ids e coordenadas são fictícios.
- `train-fila.html`: SINTÉTICO (fila de recrutamento).
- `train-fila-movel.html`: SINTÉTICO, fila em blocos só com a duração e um X (como a fila de obras no telemóvel). Substituir por uma cópia real.
- `main-movel.html`: SINTÉTICO, edifícios em blocos em vez de linhas de tabela (como pode ser na versão móvel).
- `am_farm-movel.html`: SINTÉTICO, a imitar a versão móvel do jogo (linha da aldeia + linha dos botões).

## Visualizações da conta (sintéticas, 6.0)
- `acc-prod.html`, `acc-builds.html`, `acc-units.html`: três aldeias, com a estrutura que se espera das Visualizações
  (Produção, Edifícios, Tropas completa). Feitas à mão: substituir por cópias reais quando houver.
