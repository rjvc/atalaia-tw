# Atalaia

Centro de controlo para o Tribos (userscript para Tampermonkey). Lê e calcula; cada ação no jogo é um clique do jogador.

## Usar

Com o Tampermonkey instalado, abrir este link e carregar em Instalar:

https://raw.githubusercontent.com/rjvc/atalaia-tw/main/atalaia.user.js

O Tampermonkey verifica atualizações sozinho (ou em Painel > Utilitários > Verificar atualizações).
Os dados guardados mantêm-se entre versões.

Só funciona em mundos .com.pt: os leitores dependem do texto em português.

## Publicar uma versão

1. Subir `@version` em `src/00-cabecalho.js` (e em `package.json`). Sem subir a versão, o Tampermonkey ignora a atualização.
2. `npm test` (monta `atalaia.user.js` e testa).
3. Commit e push para `main`, com `atalaia.user.js` incluído.

## Desenvolver

    npm install        # só para os testes (jsdom)
    npm run build      # junta src/*.js em atalaia.user.js
    npm test           # monta e corre os testes
    npm run fuzz       # teste de stress: todos os ecrãs x telemóvel/computador x dados vazios, normais e estragados (cerca de 8 min)

O userscript é um único ficheiro. `build.js` junta os módulos de `src/` pela ordem do nome; todos partilham o mesmo âmbito.

| Módulo | Conteúdo |
|---|---|
| 00-cabecalho, 01-arranque | Cabeçalho do userscript, arranque e mensagem de erro visível |
| 10-mundo, 12-config-do-mundo | Valores de recurso (PT119) e leitura das configurações reais do mundo |
| 11-utilitarios | Armazenamento por aldeia, formatos, registo das aldeias |
| 20-leitores | Leitura das páginas do jogo (busca, recrutar, obras, comandos, ataques, ferreiro) |
| 21-sincronizacao | Quando ler: ecrã atual, ações do jogador, horas previstas |
| 30-plano, 31-busca, 32-mapa | Plano, noite, recrutamento recomendado, divisão ótima da busca, vizinhança |
| 40-interface | Estilos, painel, navegação, arrastar e redimensionar |
| 50 a 55 | Ecrãs do painel: Resumo, Evolução, Tropas, Vizinhos, Plano, Envio |
| 60-ecras-do-jogo | Ferramentas por página do jogo (Saque, Recrutar, Busca, Principal) |
| 70-montagem, 80-tempo-real, 99-inicio | Desenho, eventos, contagens, arranque |

## Testes

`test/run.js` carrega o script montado numa página simulada com os fragmentos de `test/fixtures/`.
Os fragmentos vêm do jogo, reduzidos, sem tokens e anonimizados (nomes, ids e coordenadas trocados).
Os sintéticos estão marcados em `test/fixtures/LEIA-ME.md`.

## Regras

- Sem automatismos: um gesto do jogador, uma ação no jogo.
- Pedidos ao servidor só com motivo, um de cada vez.
- Sem travessões nem emojis no código e na interface.

## 5.6.0
- Resumo: bloco "Antes de dormir" (busca até acordar, fila noturna, recompensas, hora a que o armazém enche).
- Resumo: conselho de mercado quando antecipa a próxima obra; alerta de batedores fora de casa.
- Ataques: comboio de nobres detetado; atalho "snipe" que preenche a hora de regresso.
- Evolução: caminho até ao 1.º nobre com custos, prazo, recurso que trava e alvos de conquista.
- Assistente de Saque: histórico das cargas (esgotada / sempre cheia) e ordenação por rendimento.

## 6.0.0
- Qualquer mundo PT: dados guardados por mundo (o PT119 continua a ler o que já tinha); unidades, edifícios, níveis máximos, arqueiros, paladino, igreja, vigia, busca e nobres por moedas ou pacotes lidos da configuração do mundo.
- Separador Conta (Conta Premium, 2+ aldeias): aldeias que precisam de ti por urgência com botão Seguinte; apoio a enviar para ataques prováveis; recursos entre aldeias (o mercado preenche); operação com hora de saída de cada aldeia (a praça preenche o alvo); função de cada aldeia com plano-modelo.
- Assistente de Saque: "só as desta aldeia" esconde bárbaras mais perto de outra aldeia tua.
- Leitores das Visualizações testados com páginas sintéticas: confirmar com as reais.
- Ações diretas: Recrutar (preenche e submete), Construir (botão do jogo), Enviar no mercado, alvo e todas as tropas na praça.
- Envio rápido A/B continua pelas "Bárbaras por atacar" quando a lista do assistente acaba.
- 1.º botão da navegação: menu com os ecrãs do jogo, abertos diretamente.
- Nunca usa pontos Premium: cliques do Atalaia recusam botões Premium (construção mais barata, conclusões pagas, troca premium) e, se o jogo perguntar por pontos Premium, cancela e desmarca "não voltar a perguntar".

## 6.0.1
- Atualizações automáticas pelo Tampermonkey a partir do GitHub.
- Testes e fragmentos anonimizados.


## 6.0.2
- Edifício principal: a obra seguinte do plano fica marcada a verde (linha, etiqueta e botão Construir).

## 6.0.3
- Plano: as unidades em recrutamento contam para "ter N" (o passo fica amarelo e o seguinte avança); o recrutamento recomendado também as desconta.
- Evolução: pontos dos vizinhos pela mediana de todos os jogadores no raio e pelos mais fortes, em vez da média dos 15 mais próximos.

## 6.0.4
- Telemóvel: o balão minimizado e o painel ficam presos à parte visível do ecrã (com zoom, com a barra do browser a esconder-se e quando a página do jogo tem transformações).

## 6.0.5
- Telemóvel: corrige o painel deslocado para cima na 6.0.4 (a versão móvel do jogo não tem doctype e a altura do ecrã vinha errada).

## 6.0.6
- Envio rápido: nunca mais de 5 envios por segundo e nada depois de largar (o painel redesenhava-se durante a repetição e ficavam dois temporizadores a enviar). A repetição continua enquanto se segura.
- Recrutar: a fila também é lida em blocos só com duração (versão móvel), para o plano contar as unidades em recrutamento.

## 6.0.7
- Interface blindada: no computador o painel inteiro fica sempre dentro da janela (posição e tamanho guardados noutro ecrã voltam para dentro); no telemóvel nunca cresce para lá do ecrã quando a página está afastada; o menu "Ecrãs" abre sempre dentro da parte visível, com zoom e sem doctype.
- Estilos de reserva para os botões e o título do painel quando o estilo do jogo falta.
- Testes: `npm run browser` corre todas as verificações em Chrome real; `ui` cobre 84 combinações de ecrã.

## 6.1.0
- Perfis de aldeia (Plano > Perfis de aldeia e separador Conta): início até ao 1.º nobre, ofensiva, defensiva, apoio rápido, batedores, saque, moedas e nobres. O plano gera-se para o mundo onde se está: só edifícios e unidades que existem (arqueiros, paladino, igreja, torre de vigia), níveis máximos e moedas ou pacotes do próprio mundo, requisitos antes de cada edifício e unidade, Fazenda e Armazém quando a população ou o custo o exigem, e tropas finais a encher a fazenda pela proporção do perfil. Começa nos níveis que a aldeia já tem.
- "O que este mundo tem": resumo prático das definições do mundo (velocidade, paladino, igreja, torre, nobres, lealdade, busca, saque limitado, bónus noturno, moral, ferreiro, apoio).
- Plano: mostra os 15 passos seguintes e o resto recolhido.

## 6.2.0
- Multilingue: painel em português e em inglês (Opções > Língua; por omissão a língua do servidor). Nomes de edifícios e unidades, perfis, notas do mundo, datas e números na língua escolhida.
- Servidores ingleses (tribalwars.net, .co.uk, .us): o script passa a correr lá, com os textos do jogo em inglês (datas "today at", filas, mercado, recompensas, Visualizações). Leitores por confirmar em páginas reais: enviar cópias de diagnóstico.
- Testes: 305, incluindo todos os separadores de todos os ecrãs em inglês sem nenhum texto por traduzir; verificação de interface em Chrome também em inglês (108 combinações).

## 6.2.1
- Mercado: as ofertas abertas passam a ser lidas também pela sincronização (separador Criar ofertas), e uma página sem ofertas limpa as antigas, em vez de continuar a contar ofertas já aceites ou retiradas durante 6 horas.
- Mercado: a sugestão respeita os mercadores livres (lidos no mercado, ou os do nível do Mercado menos os presos nas ofertas abertas). Antes usava o nível do Mercado até 10.
- A sugestão diz quantas ofertas abertas já está a contar.

## 6.2.2
- Dia e noite passam a ser o bónus noturno do mundo (PT119: 23h às 8h), em vez do sono 01h às 10h gravado no plano: de manhã já não aparecem a busca da noite, a fila noturna nem os avisos "antes de dormir".
- Mundos em que cada jogador escolhe a hora do bónus noturno, ou sem bónus: horário escolhido em Opções > Noite, 23h às 8h por omissão.
- Avisos de bónus noturno: na contagem do Envio, na Operação (separador Conta) e nos ataques reais a chegar (a tua defesa conta x2).

## 6.2.3
- Busca: depois de lançares, o aviso "Lançar busca" some na hora. O Atalaia lê o que foi pedido e a resposta do jogo ao envio e atualiza as tropas em casa e as opções ocupadas, sem pedir nada ao servidor.
- Corrigido: a página da busca, aberta num separador, regravava a cada segundo os dados de quando abriu, e o aviso voltava mesmo depois de Atualizar.

## 6.2.4
- Assistente de Saque: cada envio aceite tira logo de casa as tropas do modelo usado (ou as que o jogo diz que ficaram), e o aviso dos leves parados atualiza-se na hora, sem reler a página da busca.
- Ferreiro: a página, aberta num separador, já não regrava os níveis de quando abriu; depois de uma pesquisa há uma só leitura da página.

## 6.2.5
- Assistente de Saque: o painel mostra logo os leves em casa e para quantos envios do modelo A chegam, e atualiza a cada envio. Lê a tabela de tropas do próprio jogo (no telemóvel escondida em "Gerir modelos"); sem ela, usa os dados da busca. Nada é pedido ao servidor.

## 6.9.0
- Clone privado (localhost, rede local, .test, .local): o Envio ganha "Ordens automáticas". Ataque, apoio e snipe por cancelamento saem sozinhos à hora marcada; o snipe envia e cancela.
- Nos servidores oficiais nada muda: o motor automático fica desligado e o último toque é sempre do jogador.
- `npm test` passa a incluir `test/auto.js`, que cumpre ordens completas contra um servidor falso.

## 6.8.1
- Envio e snipe: na página de confirmar ou de cancelar há um botão grande que é também o contador. Fica bloqueado até à hora e verde quando é para tocar; abre 250 ms antes (ajustável). Cada toque teu envia uma vez, nada sai sem ele. "Desbloquear já" abre-o antes.
- Diz quantos milissegundos antes ou depois da hora foi o teu toque.
- A confirmação de um ataque a outro alvo já não altera a contagem.

## 6.8.0
- Envio: aviso 2 minutos e 30 segundos antes da hora de enviar ou de cancelar (snipe), em qualquer página do jogo aberta.
- Envio: escreve as tropas e "Abrir a Praça preenchida" leva o alvo e as tropas. Atacar e confirmar são sempre cliques teus.
- Snipe por cancelamento: atalho para os teus comandos, com o botão de cancelar realçado.

## 6.7.3
- Análise do farm: quando o jogo só guarda o último relatório de cada aldeia, deixa de mostrar "Por dia" e "Leves em viagem", que davam muito abaixo do real, e explica porquê.
- A tabela das aldeias mostra logo todas as que dão prejuízo.

## 6.7.2
- Ler todos os relatórios: uma falha isolada do servidor já não para a leitura (espera e tenta outra vez), e relatórios que não são de batalha já não a interrompem. Se parar, diz o motivo e quantos faltam.
- Com a pasta dos saques encontrada, lê só essa pasta e a lista de ataques: menos pedidos.

## 6.7.1
- Ler todos os relatórios: também lê os relatórios de ataque com o título mudado ou cortado (antes eram ignorados sem aviso).
- Pasta dos saques: ao abrir a pasta onde os relatórios de saque ficam guardados, o Atalaia lembra-se dela e lê-a primeiro, com todas as páginas.

## 6.7.0
- Eficiência dos saques: botão "Ler todos os relatórios". Um toque lê a lista e cada relatório de saque ainda não lido, um pedido por segundo, com progresso e botão Parar. Cada relatório só se lê uma vez; depois, "Ler os relatórios novos". Para se o jogo pedir uma verificação.
- Análise geral do farm: total saqueado por recurso, por dia face às minas, leves em viagem, rendimento por distância e por leves enviadas, e "Onde melhorar". Período: tudo, 24 horas, 3 ou 7 dias.

## 6.6.0
- Eficiência dos saques: cada relatório de saque a uma bárbara que abres é lido na própria página, sem pedidos ao servidor, e fica 14 dias na conta.
- Mostra o que voltou face à capacidade enviada, quantos voltaram cheios, o rendimento por leve e hora (ida e volta), o custo das baixas e o saldo. No ecrã dos relatórios, no Assistente de Saque e na Evolução.
- Por aldeia, com conselho: sempre cheia, quase vazia, perde tropas ou perde mais do que traz.

## 6.5.0
- Recrutar: modelos de tropas predefinidos (início, ofensiva, defensiva, apoio, batedores, saque, moedas, nobres e, em rondas speed, Speed). Cada modelo adapta-se ao mundo: arqueiros, saque limitado, busca e velocidade.
- A tabela mostra o que tens, o alvo para a Fazenda atual e o alvo com a Fazenda no máximo, e o que falta desbloquear. A sugestão de recrutamento segue o modelo, sem gastar o reservado para a próxima obra.
- A escolha é por aldeia. "As minhas quantidades" mantém os batedores, as leves e a proporção escritos à mão; quem já os tinha alterado continua com eles.
- Os perfis Ofensiva, Defensiva, Saque e Nobres do Plano usam as mesmas proporções.
- Recrutar: lê também aríetes e catapultas.

## 6.4.1
- Edifício principal: na próxima obra do plano, o custo dos recursos que ainda faltam aparece a vermelho e volta à cor normal assim que chegam.

## 6.4.0
- Edifício principal: botão "Construir" grande no painel para a próxima obra do plano, também no telemóvel. O Atalaia encontra o botão normal do jogo mesmo fora da linha do edifício; nunca usa o de pontos Premium nem os da Demolição.
- Se o jogo não deixar construir (fila cheia, população), o painel mostra o motivo do jogo em vez de "Recursos prontos".
- Telemóvel: os ícones fixos do jogo no fundo do ecrã deixam de tapar os separadores Plano e Envio.

## 6.3.1
- Computador: o painel deixa de saltar para a esquerda nas páginas mais largas (Visualizações gerais, Produção). O canto só depende do tamanho da janela; a página só decide a largura do painel.

## 6.3.0
- Novo perfil de aldeia Speed (farm e nobres), para rondas speed: leves a farmar desde cedo e sem parar, minas só até ao 5 e depois ao 10, corrida à Academia (Edifício principal 20, Ferreiro 20, Mercado 10) e nobres para conquistar as bárbaras próximas. Num mundo com velocidade 50 ou mais, é o perfil por omissão e as informações do mundo sugerem-no.

## 6.2.13
- Mercado: as tuas ofertas abertas passam a ser lidas na página real (os dois recursos na mesma célula e a quantidade na linha de baixo); antes não eram lidas e a sugestão repetia-se. Os mercadores livres leem-se da barra do jogo em qualquer separador do mercado. Confirmado com cópias reais.

## 6.2.12
- Mercado: a oferta criada pelo botão do Atalaia deixa de ser sugerida assim que se confirma que saiu do armazém (pelos recursos que o jogo mostra a seguir, sem pedidos ao servidor). Se o jogo a recusar, a sugestão volta. A tabela das tuas ofertas lê-se mesmo com outros cabeçalhos.

## 6.2.11
- Mercado: as ofertas sugeridas equilibram os três recursos na proporção do custo do próximo passo do plano (muralha puxa argila, ferreiro puxa ferro) e podem ser várias (ex.: ferro por madeira e ferro por argila). No mercado, um botão por oferta.

## 6.2.10
- Recrutar: depois de recrutar, a sugestão do painel muda logo (antes só mudava ao recarregar a página).
- Leves parados: no telemóvel, a tabela de tropas do assistente (parada depois dos envios) já não repõe os leves enviados; o aviso do Resumo desaparece.

## 6.2.9
- Edifício principal: o painel da próxima obra acompanha a fila sempre (também no Atualizar e quando o jogo muda a fila sem pedido).

## 6.2.8
- O paladino nunca vai à busca (fora da aldeia, os bónus dele deixam de contar): sai da calculadora, do Resumo e do lançamento.
- Assistente de Saque: teclas de atalho ativas por omissão.
- Edifício principal: depois de adicionar uma obra, a próxima do plano aparece logo, sem esperar pela releitura.

## 6.2.7
- Assistente de Saque: os leves em casa descem no instante em que cada envio sai, sem esperar pela resposta do jogo. Se o jogo recusar o envio, o número volta.
- Corrigido: o painel do Assistente criava um temporizador novo a cada redesenho.

## 6.2.6
- Resumo: a sugestão de busca só conta as tropas que iriam mesmo (as marcadas na calculadora da busca) e só aparece quando o jogo a aceita: pelo menos uma opção com 10 ou mais de população. Antes somava tropas que não mostrava (paladino, vikings) e sugeria buscas com 9 lanceiros.
