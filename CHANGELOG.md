---
id: 202609121730
projeto: malote
tipo: nota
escopo: repo:malote
plataforma: "*"
status: ativo
descricao: Changelog do malote — o que mudou em cada versão publicada, com âncora por tag.
tags: [changelog, release, Node]
---

# Changelog

Todas as mudanças relevantes deste produto, por versão publicada.

O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o
versionamento segue [SemVer](https://semver.org/lang/pt-BR/). Enquanto a versão
maior for `0`, a interface pode mudar entre versões menores.

Cada entrada tem uma tag `vX.Y.Z` no commit publicado, com uma exceção: **a `v0.31.0` não tem
tag**. A entrada vale e a release foi publicada, mas a tag nunca foi criada; o código dela é o
commit `7a96bc4` (`chore: v0.31.0`), publicado pelo merge `795f4a8` (PR #25). O histórico
público começa no commit "Initial public release": as entradas anteriores são o registro fiel
do que foi publicado antes da abertura, e as tags delas pertencem ao repositório privado de origem.

## [0.56.0] — 2026-12-03

Sem mudança na forma do Registro (v9) nem do Acervo (v33), e sem dependência nova.

### Adicionado

- `ouvinte estado --json` traz `parUtilizavel`: por dia, quantos eventos trouxeram a outra forma do endereço na
  direção certa (o endereço principal é opaco e a outra forma é o telefone). Fica ao lado de `correspondencia`, que
  segue contando a presença do campo e não muda de forma. A série fica em `par-utilizavel.json`, com 30 dias.

### Alterado

- O ouvinte lê o par do endereço opaco pelos dois nomes do campo que a biblioteca de recepção manda
  (`senderPn` e `participantPn` na versão em uso; `remoteJidAlt` e `participantAlt` na linha 7.x), na Mensagem
  recebida, na agenda (`jid` e `phoneNumber`) e no estoque guardado, com regra de direção: só aprende quando o
  endereço principal é opaco e a outra forma tem a forma inteira de telefone. A Mensagem enviada pela conta não
  ensina, e os dois nomes presentes e diferentes não aprendem. Com a biblioteca em uso nada muda; a leitura
  prepara a troca de biblioteca sem que o aprendizado pare em silêncio.
- A apresentação do dispositivo (Chrome em Ubuntu) e o histórico completo desligado passam a ser fixos no socket,
  em vez de herdados do padrão da biblioteca, que a linha 7.x muda. A biblioteca instalada que não oferece o
  ajudante da apresentação é recusada na subida, pelo código de saída 2 (configuração errada), que o supervisor
  não reinicia.

## [0.55.1] — 2026-12-01

Sem mudança na forma do Registro (v9) nem do Acervo (v33), e sem dependência nova.

### Corrigido

- **O ouvinte volta a conectar depois de a plataforma aposentar a versão do cliente que ele anunciava.** A biblioteca de
  recepção anuncia, no login, uma versão do cliente do WhatsApp Web embutida no pacote. Em 01/12/2026 a plataforma passou a
  recusar essa versão com o código 405 (`Connection Failure`), inclusive em vínculo já pareado: o ouvinte conectava, caía em
  segundos e religava a cada 5 minutos, sem receber nenhuma Mensagem, com o processo e o serviço "no ar" (o sinal da
  Conexão continuava andando, porque cada tentativa recebe frames do handshake). Medido sem conta nenhuma, na mesma rede:
  a versão embutida recebe 405 e a versão viva recebe o QR. Agora o ouvinte consulta a versão viva do cliente na subida
  (antes do primeiro socket) e a cada queda da Conexão, e a anuncia. Busca que falha, passa de 8 s ou devolve a versão
  embutida (que a biblioteca devolve quando a busca falha, com `isLatest: false`) não vira versão: a última versão viva boa
  é mantida, e sem nenhuma o socket nasce como sempre nasceu, com uma linha `[versao]` no log. Custo: uma requisição HTTPS a
  mais por Conexão. Quem já tinha o ouvinte parado por esse 405 volta com a atualização e um reinício do ouvinte; não é
  preciso parear de novo.

## [0.55.0] — 2026-11-28

Sem mudança na forma do Registro (v9) nem do Acervo (v33), e sem dependência nova.

### Adicionado

- A importação do backup do iPhone lê o nome que a pessoa escolheu para si (o *push name*) e o grava como Atribuição de
  Nome de autoridade `terceiro` no Identificador que o Acervo já conhece, com o instante do backup, sem criar Pessoa,
  Identificador, Conversa nem par. Nome vazio e nome que repete o próprio número são recusados e contados; nome de um
  caractere é gravado e contado; o relatório traz o instante usado. Backup sem a tabela importa como antes. A
  importação em modo de reprocessamento (`--reprocessar` e a varredura da Pasta de Entrada) também grava esses nomes,
  direto, sem ensaio nem cópia.
- `malote identidade preencher-push-name`: grava, a partir de um Material já importado, os nomes de perfil que a
  importação não pôde gravar. Ensaio por padrão (contagens e a proporção de endereços do Material que o Acervo conhece, sem
  nome nem endereço no relatório). Com efeito exige `--confirmo`, `--copia-feita` e `--instante-do-material` (a data do
  backup). É Operação **irreversível**: nome não se apaga, e a volta é restaurar a cópia consistente do Acervo feita antes.

## [0.54.0] — 2026-11-19

Sem mudança na forma do Registro (v9) nem do Acervo (v33), e sem dependência nova.

### Adicionado

- **A legenda de foto e de vídeo passa a ser o texto da Mensagem.** O texto que chega junto da mídia ficava só no Conteúdo Bruto: a Mensagem não tinha corpo e a busca não a achava (a do documento já era texto desde a v0.34.0). Agora a recepção ao vivo e a importação do backup do iPhone gravam a legenda de imagem e de vídeo como texto da Mensagem, e `buscar` a encontra. A gravação passa por uma porta nova do núcleo que escreve o texto de uma Mensagem existente e mantém o índice de busca.
- **`legenda extrair`: o estoque das Mensagens já gravadas.** Grava como texto a legenda de foto, de vídeo e de documento que existe no Conteúdo Bruto (ao vivo) e a de imagem e vídeo no registro de mídia do Anexo (backup do iPhone). Ensaio por padrão (`--com-efeito --confirmo` para gravar), só alcança Mensagem sem texto e nunca sobrescreve, em lotes (padrão 500, uma transação por lote) e com o ouvinte no ar. Recusa, com saída 1 e nada gravado, quando o índice de busca por texto está defasado ou o Acervo está ocupado. É uma Operação com um efeito por Mensagem, que `operacao desfazer` reverte. O relatório traz só contagens.

## [0.53.0] — 2026-11-19

Sem mudança na forma do Registro (v9) nem do Acervo (v33), e sem dependência nova.

### Adicionado

- **`configuracao trocar-telefone`: a conta que volta com outro número continua na mesma Configuração.** A regra "conta nova é Configuração nova" partiria cada Conversa direta em duas quando a plataforma devolve a conta, com o histórico, sob outro número. O comando troca só o telefone declarado de uma Configuração que já o tem, em ensaio por padrão (efetivar exige `--com-efeito --mesma-conta`), e abre uma Operação com o valor antes e depois. Não troca o vínculo, não move Conversa nem Mensagem; o ouvinte segue recusando um vínculo que não é o do telefone declarado, e o vínculo do número novo grava os endereços da conta. Não tem `desfazer`: volta-se rodando de novo com o número anterior.
- **`ouvinte estado --json` traz `decifra`: quantas mensagens falharam na decifra e o que aconteceu com cada uma.** O ouvinte registra cada falha da biblioteca num arquivo por conta, confere se a Mensagem entrou no Acervo (na hora e a cada 5 minutos) e classifica cada identificador como já gravada, recuperada, perdida (mais de 1 hora sem entrar), incerta ou aberta, por dia, direção (recebida ou enviada por outro aparelho), tipo de conversa e causa. A contagem antiga de linhas de falha não separava reentrega de perda. O bloco é lido só dos arquivos, sem abrir o Acervo, e `null` com `decifraIndisponivel` é indisponível, nunca zero. O registro não escreve Mensagem, Chegada nem Operação. O arquivo tem endereços de conversa em claro (modo 0600, teto de 5 MiB, fora do backup).

## [0.52.0] — 2026-11-16

Sem mudança na forma do Registro (v9) nem do Acervo (v33), e sem dependência nova.

### Alterado

- **O ouvinte deixa de se anunciar online.** A biblioteca de recepção anuncia a conta como "disponível" a cada conexão, e o ouvinte conecta dezenas de vezes por dia, então o contato via a conta sempre online. O socket agora nasce com o anúncio de presença ao conectar desligado: a biblioteca anuncia "indisponível" e envia os recibos de entrega como os de dispositivo inativo. Nada mais na conexão muda (o nome do aparelho, o histórico completo e a recolha dos Pendentes seguem iguais), e a mensagem continua chegando ao ouvinte. Para voltar ao comportamento anterior, reverta esta versão.

## [0.51.1] — 2026-11-16

Sem mudança na forma do Registro (v9) nem do Acervo (v33), e sem dependência nova.

### Corrigido

- **O celular que o endereço opaco aponta ganha o par do nono dígito junto do Identificador.** O resolvedor de endereço de WhatsApp saía cedo quando o endereço já era alternativa de um par (o endereço opaco que aponta para um telefone) e não aprendia o par das duas formas do celular canônico. Quando o Identificador desse telefone nascia depois, pela recepção ao vivo, ficava com uma forma só e sem par, e a consulta pela outra forma devolvia vazio. Agora o resolvedor decide pelo canônico, que resolve para si mesmo (um passo, sem cadeia), e o aprendizado entra na Operação do evento, sem abrir uma por mensagem. `identidade reapontar-identificadores-serializados` segue a mesma regra no ramo em que o endereço do objeto já resolve. As instalações com o defeito se corrigem rodando `identidade aprender-formas-do-celular` (ensaio por padrão, Operação com `desfazer`). A união das Conversas do contato não muda: o número que ela promove aprende o par na próxima Mensagem do contato.

## [0.51.0] — 2026-11-16

**A forma do Acervo sobe de v32 para v33** (só acrescenta um índice, o de `mensagens.citada_autor_id`; nenhuma linha muda; a migração roda sozinha na primeira abertura e é idempotente) e a do Registro segue v9, sem dependência nova. **A rotina automática do host de terceiros recusa a release (ela muda a forma do Acervo): a atualização é manual, com cópia consistente do Acervo antes.** Nenhum campo existente muda de forma; o valor do nome mostrado muda onde o bloco codificado vencia, e a recepção passa a recusar Identificador de WhatsApp que não é endereço (ver Corrigido). **A parte da recepção (#1519) só sai depois do campo de 7 dias do ciclo 47 e do veredito do ciclo 43**, na mesma release do comando novo.

### Adicionado

- **A subida que migra o Acervo espera o outro abridor.** Quando várias unidades abrem o mesmo Acervo ao mesmo tempo numa release que muda a forma dele, a que perdia a corrida pelo lock morria com banco ocupado depois de 5 s, contra os 13 a 16 s da migração do Acervo grande. Quem precisa migrar passa a esperar até 120 s; ao pegar o lock, vê a versão nova e segue. O uso corrente continua com 5 s.
- **Identidade nos grupos (parte 1): quem escreve é um só, seja qual for a forma do endereço.**
  - **A Mensagem traz `autor`** (`mensagens`, `buscar`, `exportar` e `chegadas` com conteúdo, local e por rede): o endereço gravado de quem escreveu, a forma canônica que a Correspondência de endereço liga a ele (nula quando o par não é conhecido; nunca se monta um número) e o nome corrente escolhido entre as formas ligadas. Nulo na Mensagem da conta e na sem autor. O `autorId` continua como estava. Os autores da página saem em lote.
  - **`participantes` liga as formas do mesmo endereço**: cada linha ganha `endereco` (a chave de agrupamento: a forma canônica, ou o próprio endereço sem par) e `formas`, a situação de cada linha é decidida pelo evento declarado sob qualquer das formas, o autor de Mensagem recebida que só existe sob outra forma entra quando há Participação ou Transição sob alguma delas (a Presença nunca se infere de ter escrito), e `--endereco <valor>` filtra pelas formas desse endereço. O mesmo em `conversa presenca`.
  - **`identificar` soma as formas do endereço** (bloco `totais`): pelo número e pelo endereço opaco, os mesmos totais de Conversas e de Mensagens que esse lado escreveu, com a Conversa contada uma vez. Os totais por Identificador seguem como eram.

- **`identidade reapontar-identificadores-serializados` (#1519).** Reaponta as Transições de Participação dos Identificadores de WhatsApp cujo valor é o objeto do participante serializado para o Identificador do endereço do objeto (o canônico do par que ele já tem; sem par, o telefone do objeto, aprendendo o par; sem telefone, o próprio endereço opaco), funde a Transição que repete o evento já gravado sob o destino e remove o serializado vazio. Ensaio por padrão (só lê; só contagens, também no `--json`), Operação `por-efeito` com uma transação curta por Identificador, e `operacao desfazer` item a item, que recria o Identificador removido com o mesmo id. Não toca nas Chegadas. **Roda com o ouvinte no ar:** o lock por Identificador é curto (o Acervo v33 tem o índice de `mensagens.citada_autor_id`, que a remoção varria) e há uma pausa de 100 ms entre os itens (medido em bancada: 0 escritas do ouvinte falham por banco ocupado, e a maior espera foi de 288 ms).

### Corrigido

- **O Identificador de WhatsApp só nasce de endereço (#1519).** O parâmetro do evento de entrada e saída às vezes chega como o objeto do participante serializado, e a guarda (presença de `@`) o deixava virar Identificador: a Transição ficava presa a um Identificador que não é endereço de ninguém. Agora todo Identificador de WhatsApp gravado pela recepção, pela importação, pela citação e pelo estado ao vivo passa por uma porta que confere a forma do endereço; o parâmetro serializado grava sob o `id` do objeto, e o que não se lê é contado (`parametro-sem-endereco`, `parametro-serializado-ilegivel` e `endereco-invalido` na série de descartes do `ouvinte estado --json`; `enderecosInvalidos` no relatório da importação, impresso como "enderecos recusados"). O autor que não é endereço grava a Mensagem sem autor, nunca a perde. O Identificador de valor vazio também passa a ser recusado. Três caminhos do núcleo (a declaração da conta, a resolução retroativa e a união das Conversas) não passam pela porta: os valores deles vêm de Configuração e de par já gravado.
- **O `desfazer` da resolução retroativa confere a Transição antes de devolvê-la.** A linha `transicoes_de_participacao.identificador_id` volta só se a Transição ainda pende do Identificador que a Operação gravou e o evento está livre na origem; antes era um UPDATE sem conferir.
- **O nome real vence o bloco codificado (#1137).** A plataforma às vezes grava, no campo de nome do contato, um bloco codificado e ilegível (metadado serializado: `+` seguido de base64 com preenchimento), com Autoridade `titular`, que vencia o nome que a pessoa escolheu. A escolha do nome corrente passa a descartá-lo quando existe outro nome, em `participantes`, `identificar`, `exportar`, no `autor` da Mensagem e em toda leitura que mostra nome, local e por rede. O bloco não é apagado (segue em `nomes` de `identificar`) e, quando é a única Atribuição, segue sendo o nome mostrado. Medido nos Acervos de produção: o nome mostrado muda em 279 Pessoas, 1.624 endereços sem Pessoa e 1.106 endereços com Pessoa na leitura por endereço.

## [0.50.1] — 2026-11-14

Sem mudança na forma do Registro (v9) nem do Acervo (v32), e sem dependência nova.

### Corrigido

- **O Envio a um telefone vai ao endereço opaco (`@lid`) quando o Acervo conhece um só.** O aparelho que já migrou para o endereço opaco não decifra a mensagem cifrada para a sessão do telefone e mostra "Aguardando mensagem"; o reenvio que ele pede, mesmo forçando a sessão opaca, reenvia a mensagem montada para o telefone. O mesmo texto enviado ao `@lid` chega legível (medido em campo). Com mais de um `@lid` conhecido para o mesmo telefone o Envio fica no telefone. A Conversa e o eco continuam os do telefone, e o aviso do pedido (`enderecoUsado`) mostra o endereço que será usado. Telefone sem `@lid` conhecido, grupo e destino já opaco saem como antes.

## [0.50.0] — 2026-11-13

**A forma do Registro sobe de v8 para v9** (só acrescenta uma tabela, a do Destino Remoto de Mídia); o Acervo não muda (segue v32). Não acrescenta dependência npm; o `rclone` é um binário que o Operador declara, opcional, como o `whisper.cpp`. **A migração do Registro não tem volta**: antes de atualizar, guarde uma cópia consistente do Registro (e dos Acervos). A recepção ao vivo não muda.

### Adicionado

- **Destino Remoto de Mídia e Serviço de Armazenamento** (`malote armazenamento servir`, `passada`, `apagar-local`, `conferir`, `reconstruir`, `estado`; `inquilino destino-remoto`). O Inquilino pode ter um remoto do `rclone` (o Google Drive é o primeiro); o serviço sobe cada arquivo, confere o SHA-256 contra a Impressão de Anexo e só então deixa a cópia local sair, depois de uma Janela de dias contada da verificação e com uma trava que nasce fechada. O arquivo que o remoto perde ou muda vira divergência visível, e o serviço nunca apaga duplicata nem divergência. O estado em JSON traz a medição crua para quem vigia. Nenhum arquivo é renomeado.
- **O servidor entrega a mídia que só existe no remoto.** `GET /midia/<id>` e `malote midia` buscam no Serviço de Armazenamento, por um canal local (soquete Unix 0600), o Anexo cuja cópia local saiu; o serviço confere o tamanho e o SHA-256 antes de entregar. Sinais novos: `413` acima de 50 MiB, `502` quando o arquivo está guardado no remoto e não veio agora, `503` com o serviço no limite. A transcrição de áudio lê pelo serviço quando o Anexo tem Localização.
- **`malote indice-de-midia` (Índice de Mídia).** Um HTML por Conversa com um link por mídia (o endereço do arquivo no Google Drive), rotulado `AAAAMMDD-NN-<conversa>` (data no fuso do Inquilino, ordem da mídia no dia). O HTML é montado no cliente, tem dado pessoal e nasce com permissão 0600; com o serviço fora do ar o comando não grava. Rota `GET /conversas/<id>/indice-de-midia`.

### Alterado

- **A conferência de disco, `operador espaco`, `acervo relatar` e a retenção olham a Localização:** a mídia que só existe no remoto não é acusada como perda, o relatório separa o que está em disco do que só existe no remoto, e a retenção só conta como liberado o que saiu do disco.
- **`acervo recriar` recusa um Inquilino com Localização no Destino Remoto**, e só segue com `--descartar-localizacao` (que descarta a base da Localização e deixa a Operação dizer o que foi descartado; os arquivos no remoto não são apagados).

## [0.49.0] — 2026-11-10

Não muda a forma do Acervo (segue v32) nem a do Registro, e não acrescenta dependência. A recepção ao vivo não muda: há um comando novo que une a Conversa partida.

### Adicionado

- **`identidade unir-conversas-do-contato` une a Conversa partida** que o par da forma opaca deixou. Para cada Conversa direta por endereço opaco com par já gravado, na mesma Configuração: com a Conversa do número, move as Mensagens para ela (e a marca de fixada que ela não tem), e a Conversa opaca fica, vazia, com as Participações; sem a Conversa do número, promove a opaca, trocando o endereço dela pelo do número e registrando o Identificador desse endereço, sem Pessoa e sem nome. Mais de uma Conversa do número na mesma Configuração, ou duas opacas para o mesmo número, é conflito e nada se toca. Ensaio por padrão, com as contagens por Configuração (inclusive quantas promovidas perdem o nome que a listagem mostra hoje) e sem endereço nem texto; com `--com-efeito --confirmo`, uma Operação `por-efeito` com uma transação curta por Conversa, e o ouvinte pode seguir no ar. Nenhuma Chegada, Envio ou Conteúdo Bruto muda. Decisão e risco: `docs/decisoes/20261109-uniao-da-conversa-partida.md`. O relatório conta, à parte, quantas dessas Conversas são a da própria conta consigo mesma.
- **`operacao desfazer` devolve a união linha a linha**, só enquanto o valor é o que a Operação gravou, e recusa o resto com a causa. Não devolve o que chegou depois na Conversa do número ou na promovida.

## [0.48.0] — 2026-11-09

Não muda a forma do Acervo (segue v32) nem a do Registro, e não acrescenta dependência. A recepção ao vivo passa a aprender um par a mais, e há um comando novo para o estoque.

### Adicionado

- **Quem fala por endereço opaco numa Conversa direta se acha pelo número.** A Mensagem **recebida** de uma Conversa direta por endereço opaco traz o endereço do número do outro lado num campo da plataforma; a recepção ao vivo grava o par (o opaco como forma alternativa, o número já resolvido pela regra do celular brasileiro como canônica) antes de escrever o evento, e só abre Operação quando o par é novo. A Mensagem enviada pela conta nunca ensina: quem a conta procura primeiro só ganha número quando responde. Depois do par, `identificar` e `mensagens --remetente` acham o outro lado pelo número (com e sem o 9) e pelo endereço opaco. Conflito (o opaco já aponta para outro número) mantém o primeiro, grava a Mensagem e vira uma linha no registro do ouvinte, só com a contagem. Decisão e risco: `docs/decisoes/20261108-par-da-conversa-direta-pelo-campo-do-companheiro.md`.
- **`identidade aprender-pares-da-conversa-direta`** aprende o mesmo par para as Conversas que já estão no Acervo, lendo as Mensagens recebidas guardadas. Ensaio por padrão, com as Conversas partidas por Configuração; com `--com-efeito --confirmo`, uma Operação `por-efeito` que só cria pares (o da forma opaca e, quando falta, o das duas formas do celular). `operacao desfazer` os remove, mas não impede o ouvinte de reaprender o par na Mensagem recebida seguinte. O ouvinte pode seguir no ar.

### Alterado

- **A Conversa direta por endereço opaco congela quando o par é aprendido.** A partir do evento que traz o campo, inclusive ele, a Mensagem desse outro lado vai para a Conversa do número (a existente ou uma nova), e a opaca fica com o que já tinha; as duas não são unidas. A reentrega de um evento antigo depois do par pode criar a Conversa do número vazia. O par vale para o Inquilino inteiro, e congela também a Conversa opaca de outra Configuração com o mesmo outro lado.
- **A edição de uma Mensagem que ficou na Conversa opaca continua valendo depois do par:** a Conversa da original e a do envelope se comparam pelo endereço resolvido dos dois lados.

## [0.47.0] — 2026-11-07

Muda a forma do Acervo (v31 para v32): o Envio ganha um campo e um índice parcial; a migração roda sozinha na primeira abertura, é idempotente e não perde linha. Não muda a forma do Registro. `ouvinte estado --json` ganha um campo; contrato aditivo, saída padrão intacta.

### Adicionado

- **O ouvinte atende o Pedido de reenvio das mensagens que o malote enviou.** Quando o aparelho de quem recebeu um Envio não o decifra, a plataforma pede ao remetente a mesma mensagem, e até aqui o ouvinte não respondia (o destinatário ficava com "Aguardando mensagem"). Agora responde pela memória do envio (a mensagem como a biblioteca a montou, 256 entradas e 1 hora, que sobrevive à religação) e, depois de um reinício, pelo Acervo, só para a Mensagem cuja Referência Externa consta num Envio da própria Configuração e só na forma do eco local. O resto é "indisponível", e nenhuma falha derruba a Conexão. Corrige a recuperação, não a causa de o aparelho não decifrar. Decisão e risco: `docs/decisoes/20261106-ouvinte-atende-o-pedido-de-reenvio.md`.
- **O Envio guarda a Referência Externa da Mensagem enviada** (Acervo v32), gravada no mesmo ato que o marca `enviado`, com índice parcial por Configuração e Referência Externa. Envios anteriores à migração ficam sem ela. A leitura do Envio (`envio estado` e a leitura por rede) não a expõe.
- **`ouvinte estado --json` traz `reenvios`**: os Pedidos de reenvio por dia UTC (últimos 30 dias), acumulados entre Conexões e reinícios, com `desde` (o início da contagem) e, por dia, os pedidos, os achados por fonte, os não achados, os erros, o endereço do recibo diferente, os recibos cujo reenvio falhou e as recusas da biblioteca por limite e por mensagem que não é própria; só tipos e números, `null` quando indisponível. A saída padrão não muda.
- **O registro do ouvinte** ganha uma linha por Pedido de reenvio (resultado, idade e se o endereço do recibo bate), sem endereço, nome, texto nem identificador.

## [0.46.0] — 2026-11-05

Muda a forma do Acervo (v30 para v31): nasce um índice por fonte e canônico na tabela de correspondências; a migração roda sozinha na primeira abertura, é idempotente e não perde linha. Não muda a forma do Registro. Contrato da API aditivo.

### Adicionado

- **O celular brasileiro vale com e sem o 9.** A recepção ao vivo, a importação, os metadados de coletiva, a citação e a identidade da conta aprendem o **par das duas formas** do mesmo celular (a forma já gravada é a canônica, a outra é a alternativa) na tabela de correspondências que já existia. `mensagens --remetente`, `identificar` e os demais filtros por remetente alcançam o número pelas duas formas; antes, o endereço com o 9 devolvia lista vazia quando o Acervo guardava o de 12 dígitos. A entrada é o endereço completo (`<dígitos>@s.whatsapp.net`). Fixo, 13 dígitos com 9 seguido de 0 a 5 e número de outro país não ganham par.
- **`malote identidade aprender-formas-do-celular`** aprende o par dos celulares já gravados. Ensaio por padrão: conta, em números, os pares a criar, os que já têm par, os que não são celular, os conflitos e os que seguem a forma canônica de um par LID existente, e lista (no `--json`) os números com as duas formas gravadas e as Conversas diretas duplicadas. `--com-efeito --confirmo` abre uma Operação `por-efeito` em lotes (`--tamanho-do-lote`, `--limite`), com o ouvinte no ar, e `operacao desfazer` a reverte. Só local.
- **`identificar` diz a forma pedida e a gravada** quando diferem (`Pedido: … O Acervo guarda: …`; `consultado.gravadas` no `--json` e em `GET /identificadores`). Um servidor anterior não manda o campo, e o cliente novo funciona do mesmo jeito.
- **O pedido de Envio avisa o endereço que será usado**: `enderecoUsado` quando o Acervo guarda o celular na outra forma, `enderecoDesconhecido` quando não o conhece em forma nenhuma, no texto, no `--json` e na resposta de `POST /envios/solicitar`.

### Alterado

- **O ouvinte envia ao endereço que o Acervo guarda.** O destino é decidido ao processar o Envio (o que cobre os pedidos pendentes de antes da versão): o celular pedido na outra forma de um número gravado sai pela gravada, e o Envio por Conversa fica ligado à Conversa da forma gravada. O número que o Acervo não conhece em nenhuma forma sai como foi pedido, sem par inventado, porque o que o operador digitou não é evidência da plataforma. Grupo e endereço opaco saem como pedidos.
- **A gravação resolve o celular antes de escrever**, em todo ponto que registra Identificador, Conversa ou participante de WhatsApp, e uma guarda de lista fechada reprova ponto novo que grave sem o resolvedor. O mesmo celular chegando nas duas formas não cria segundo Identificador, Conversa nem participante. O custo recorrente fica abaixo de 0,1 ms por Mensagem; a primeira Mensagem de um celular nunca visto custa até cerca de 0,3 ms a mais (medido: de 0,02 a 0,27 ms), uma vez por número.
- **Toda Mensagem enviada pela própria conta (`fromMe`) só aprende o par com evidência da plataforma:** o resolvedor não inventa a forma canônica quando nenhuma das duas está gravada.

### Corrigido

- **`mensagens --remetente` e `identificar` com o 9 do celular devolviam vazio em silêncio** para quase dois terços dos números, que o Acervo guarda sem o 9.

## [0.45.0] — 2026-10-27

Muda a forma do Acervo (v29 para v30): nascem o Diário de Chegadas e a linha de controle dele; a migração roda sozinha na primeira abertura, é idempotente e não gera Chegada para o que já estava gravado. Não muda a forma do Registro. Contrato da API aditivo.

### Adicionado

- **O Diário de Chegadas.** Cada fato que o Acervo grava (uma Mensagem, uma Edição, um Anexo que passou a ter o arquivo, uma entrada ou saída de participante, uma Etiqueta de Participação) vira uma **Chegada**, na mesma transação do fato, com número de sequência que nunca se reaproveita. Quem acompanha o Acervo lê **pela ordem de gravação**, e não pela ordem em que as coisas aconteceram: a entrega atrasada (o que a plataforma guardou enquanto o ouvinte esteve fora, um backup importado, uma edição) passa a aparecer. A Chegada declara a origem (`ao-vivo`, `importacao` ou `reprocesso`) e não guarda o conteúdo. O Diário começa nesta versão; as Mensagens anteriores não geram Chegada.
- **`malote chegadas` e `GET /chegadas`** leem o Diário por Marcador, no modo local e por rede: `--ponto-de-partida` devolve o Marcador de agora; `--depois <marcador>` devolve as Chegadas seguintes, com `proximo` e `ultima`. Filtros: `--conversa`, `--configuracao` (só Conversa direta), `--direcao`, `--remetente`, `--sem-remetente` (excluir o eco do próprio agente), `--tipo`, `--origem` e `--limite` (1 a 500). Verbo solto da rede, no worker de leitura.
- **A leitura com conteúdo** (`--com-conteudo`, `conteudo=1`): cada Chegada de Mensagem, Edição e Anexo traz a Mensagem na forma que `mensagens` entrega, lida na hora (o Diário não guarda texto). A página é cortada em 1,5 MB, com ao menos uma Chegada, e o `proximo` acompanha a última incluída.
- **O Marcador expirado é um erro à parte:** `410` na API e **código de saída 8** na CLI, distinto do uso errado e da falha de rede. O Marcador deixa de valer se foi aparado, se é de outra época (o Acervo foi recriado) ou se está além da última Chegada (o Acervo foi restaurado de uma cópia); quem lê pede o ponto de partida e recomeça dali.
- **`malote chegadas aparar`** remove as Chegadas mais antigas que a retenção (30 dias; `--dias`), até o limite por passada (5.000; `--limite`). Ensaio por padrão; `--com-efeito --confirmo` aplica e grava uma Operação irreversível, só quando removeu algo. Só local.
- **O ouvinte apara o Diário sozinho**, depois da subida (o primeiro passo, 10 minutos depois; nunca na subida) e a cada hora, em lotes de 5.000. Banco ocupado tenta de novo na hora seguinte.

### Alterado

- **Toda porta de escrita de fato exige a origem da Chegada** (`origemDaChegada`), e as portas abrem a própria transação em volta do fato e da Chegada. A gravação custa de 0,15 a 0,3 ms a mais por Mensagem (medido em bancada). Quem usa o núcleo como biblioteca precisa passar o campo; a CLI e a API não mudam.
- **A criação de um Acervo novo passou a ser atômica:** o schema, a versão e a semente do Diário entram numa transação só.

## [0.44.0] — 2026-10-24

Não muda a forma do Acervo nem do Registro. `ouvinte estado --json` ganha um campo; contrato aditivo, saída padrão intacta.

### Adicionado

- **O ouvinte recolhe os Pendentes da Plataforma.** Depois de uma interrupção, a plataforma guarda o que não entregou e o anuncia ao criar a Conexão; a biblioteca de recepção pede uma só parte, de 100 itens, e o buffer inicial dela pode nunca fechar, e então nenhuma Mensagem chega ao Acervo com a Conexão saudável, enquanto o que já foi confirmado se perde na queda seguinte. Agora, depois que a parte inicial assenta, o ouvinte libera o que já recebeu e, a cada pausa de 4 s, pede mais Pendentes até a plataforma declarar o fim, com teto de pedidos (2 × anunciados ÷ 100 + 10, piso de 20), prazo de 10 min e parada em 3 pedidos sem resposta. A Conexão em que o fim chega sozinho não faz nada novo. Só o aviso de fim da plataforma prova que acabou; teto, prazo e falta de resposta não provam entrega. Decisão e risco: `docs/decisoes/20261023-ouvinte-recolhe-os-pendentes-da-plataforma.md`.
- **`ouvinte estado --json` traz `pendentes`**: o estado dos Pendentes da última Conexão (anunciados e recebidos por tipo, falhas de decifra, pedidos, fim declarado e desfecho), só com tipos e números; `null` quando indisponível. A saída padrão não muda.
- **O registro do ouvinte** ganha o aviso de pendentes com as contagens por tipo e **uma linha de resumo por Conexão** (desfecho, a Conexão, anunciados, recebidos, falhas de decifra, pedidos e nós por pedido), sem identificador nem conteúdo.

## [0.43.0] — 2026-10-22

Muda a forma do Acervo (v28 para v29): três colunas novas em Mensagem e um índice parcial; a migração roda sozinha na primeira abertura. Contrato da API aditivo.

### Adicionado

- **A Citação da Mensagem.** Quando uma Mensagem responde a outra pelo recurso de citação do WhatsApp, a recepção ao vivo grava o id da Mensagem citada, o autor dela e a direção (enviada pela conta ou recebida), e o vínculo com a citada quando ela está no Acervo. A citada que chega depois completa o vínculo. O autor da citada vira Identificador se faltar, sem Participação, nome nem Pessoa. A edição, a reação, a revogação e o pai de álbum não são Citação.
- **`mensagens`, `buscar` e `exportar` (local e rede) trazem `citacao`**: `{ id, idExterno, autorId, direcao }`, ou `null` quando a Mensagem não cita outra. `id` é a Mensagem citada no Acervo (nulo se ela não está nele), `autorId` é nulo quando a citada é da própria conta, e `direcao` é `enviada`, `recebida` ou nula quando não há como saber (a citada é de fora do Acervo e a conta própria não é conhecida).
- **`malote citacao extrair`** preenche a Citação das Mensagens já gravadas, a partir do Conteúdo Bruto (ensaio por padrão; `--com-efeito --confirmo` grava uma Operação que `operacao desfazer` reverte). Aceita `--desde`, `--ate` e `--limite` (inteiro maior que zero; outro valor sai com código 2). O ensaio conta a parte as Mensagens de WhatsApp sem o contexto de citação (importação de backup, ou que não citam), que o comando ignora. A gravação é uma Operação só: rode em fatias com `--desde`/`--ate`/`--limite`, cada uma com o seu `desfazer`. Na Conversa direta vale a conta dona dela; na coletiva só há resposta quando o Inquilino tem uma conta com endereço conhecido.

## [0.42.0] — 2026-10-21

Não muda a forma do Acervo nem do Registro. Mexe na API de Envio e na consulta de Conversa; contrato aditivo.

### Adicionado

- **O detalhe de uma Conversa coletiva traz o `endereco` dela na Fonte**, o mesmo valor que `malote enviar --para` aceita (`GET /conversas/<id>/detalhe`, `malote detalhar`). A Conversa direta não tem o campo. Quem lê com uma chave pode agora enviar a um grupo, o que antes exigia o endereço de fora do malote.
- **O pedido de Envio aceita `conversa` (o id) no lugar de `para`**, por rede (`POST /envios/solicitar`, `malote enviar --conversa`) e no modo local. A conta (`--configuracao`) continua sempre obrigatória e explícita: nunca é inferida da Conversa, e a resposta e a saída dizem qual conta falou e para qual Conversa. O id é do Acervo do Inquilino da chave (o de outro Inquilino responde `404`); na Conversa direta, a conta tem de ser a dona dela. Feed de status e lista de transmissão não são destinatários (`400`). A Conversa em forma alternativa de um endereço que tem Conversa canônica é redirecionada para a canônica, e a resposta traz `redirecionadaDe`.

### Corrigido

- O processamento de um Envio cuja Conversa deixou de existir marca o Envio `falhou`, com o motivo, em vez de lançar `TypeError` até o ouvinte.

## [0.41.0] — 2026-10-18

Não muda a forma do Acervo nem do Registro. Mexe na recepção ao vivo: a mensagem de modelo de conta comercial com imagem no cabeçalho passa a gravar um Anexo.

### Adicionado

- **A imagem do cabeçalho de uma mensagem de modelo de conta comercial vira Anexo.** Até aqui ela ficava só no Conteúdo Bruto e o endereço da mídia vencia sem que ninguém tentasse baixar. A recepção ao vivo grava **um** Anexo de imagem `nunca-obtido` por Mensagem, que entra no download ao vivo; a reentrega do mesmo evento não duplica. Só a forma medida é reconhecida (a imagem em `templateMessage`, `interactiveMessageTemplate`, `header`, `imageMessage`); imagem em outro lugar do modelo, ou sem chave legível, fica no bruto e não vira Anexo. O texto da Mensagem e a classificação não mudam.
- **`malote midia extrair-imagem-de-modelo` cria o Anexo das Mensagens de modelo já gravadas.** Ensaio por padrão; `--com-efeito` exige `--confirmo`; o relatório só traz contagens. Grava uma Operação por lote, e `malote operacao desfazer` remove os Anexos criados enquanto ainda não foram baixados (o Anexo já baixado é recusado, com a causa). Rodar de novo não cria nada. Para baixar, use `malote midia reprocessar --mensagem <id>`.
- **A conexão e `malote midia reprocessar` abrem o modelo para baixar a imagem do cabeçalho.** A biblioteca não abre a mensagem de modelo; a conexão e o retry entregam só a imagem, com a chave do evento.

## [0.40.0] — 2026-10-18

Não muda a forma do Acervo nem do Registro. **Muda o comportamento padrão de um comando**: `malote midia reprocessar` sem nenhum recorte deixa de tentar todos os Anexos e passa a recusar.

### Adicionado

- **`malote midia reprocessar` aceita recorte.** `--desde` e `--ate` (`AAAA-MM-DD` em UTC, inclusivos, sobre o instante da Mensagem), `--tipo` (`image`, `video`, `audio`, `document`, `sticker`, `other`, ou os apelidos `imagem` e `documento`), `--mensagem <id>` e `--limite <n>` combinam por E. O `--limite` conta **tentativas**, as que falham também, e o que não veio de recepção ao vivo nunca ocupa uma vaga. A ordem é da Mensagem mais antiga para a mais nova, que é a que o endereço da mídia vence primeiro.
- **`malote midia reprocessar --ensaio` só conta.** Diz quantos Anexos são candidatos, quantos são elegíveis e quantos tentaria, por tipo e por dia (UTC) da Mensagem, sem baixar nada, sem escrever no Acervo e sem exigir o Destino de Mídia.

### Alterado

- **Sem recorte e sem `--tudo`, `malote midia reprocessar` recusa** (sai com 2) e diz quantos Anexos tentaria. Antes ele tentava todos os que falharam, de todas as idades, o que num Acervo grande são dezenas de milhares de downloads contra a plataforma. Quem dependia do comportamento antigo passa `--tudo`. `--tudo` junto de um recorte vale o recorte. Erro de flag sai com 2 antes de abrir qualquer base.
- **O endereço da mídia vence em menos de 30 dias.** Medido: uma imagem de 26 dias baixou e uma de 29 respondeu 403. A documentação deixa de dizer "cerca de 30 dias" e recomenda o ensaio e o recorte por faixa de datas.
- **A listagem interna dos Anexos `nunca-obtido` sai ordenada** e devolve a Mensagem e o instante de cada um.

## [0.39.0] — 2026-10-18

Muda a forma do Acervo (versão 27 para 28). O Acervo se migra sozinho na primeira abertura, e o passo só cria tabelas; ainda assim, **faça uma cópia consistente do Acervo antes de atualizar**: depois de migrado, a versão anterior do produto não o abre. Detalhe em [instalação e armazenamento](docs/guias/instalacao-e-armazenamento.md).

### Adicionado

- **A edição de uma mensagem do WhatsApp passa a ser gravada.** Quando alguém corrige o texto de uma mensagem que já enviou, a recepção ao vivo grava a **Edição** (o texto novo, o instante da edição e se chegou cifrada ou aberta), ligada à Mensagem original, e não cria Mensagem nova. O texto e o Conteúdo Bruto da Mensagem original não mudam. A edição cifrada se decifra com o segredo que a Mensagem original guarda no Conteúdo Bruto, sem dependência nova. A edição que não se consegue ler (original ausente ou sem segredo, forma sem texto, instante implausível) continua descartada, contada por causa e guardada crua. A edição aberta (sem cifra) entra pela mesma porta, mas **nunca foi capturada em campo**: o formato interno é o medido nas edições decifradas, e o envelope é premissa.
- **`mensagens`, `buscar` e `exportar` mostram a edição**, localmente e por rede. A Mensagem traz `edicoes` (o texto novo, o instante e a origem, em ordem), e **só a Mensagem editada** traz `textoAtual`, o texto da última edição; o `conteudo` é sempre o original. Em texto, aparece o texto atual com a marca `(editada)` e as versões anteriores logo abaixo, a original primeiro. Servidor anterior não devolve os campos, e o cliente trata a ausência como sem edição.
- **`buscar` acha a Mensagem pelo texto de uma edição** e segue achando pelo texto original. O que casou pela edição vem com `origemDaCorrespondencia: edicao`; quando o mesmo termo casa por mais de um caminho vale o primeiro de `conteudo`, `edicao`, `transcricao`, `contato-compartilhado`.
- **`ouvinte reprocessar-descartados` e `ouvinte reprocessar` gravam as edições** que o ouvinte guardou ou derramou, e dizem só a contagem (`N edicao(oes) de Mensagem gravada(s)`), nunca o texto. A linha de edição que entra, ou que já estava no Acervo, conta como gravada e sai da guarda.

### Alterado

- **O quinto parâmetro de `reprocessarDescartados` virou um objeto de opções** e o resultado ganhou `edicoes`. Quem usa a função como biblioteca precisa ajustar a chamada; a linha de comando não muda.
- **O Acervo sobe para a versão 28** (a Edição e a busca de texto dela).

## [0.38.0] — 2026-10-17

### Adicionado

- **As mensagens de contas comerciais deixam de ser descartadas.** A mensagem interativa (texto e um botão de link) e a mensagem de modelo (corpo, rodapé, botões e, às vezes, uma imagem no cabeçalho) passam a ser Mensagem quando têm corpo de texto. O texto da Mensagem é o corpo e entra na busca; o rodapé, os botões, os links e a imagem do cabeçalho ficam no Conteúdo Bruto, e a imagem não vira Anexo. Sem corpo, o evento segue descartado e guardado cru. Os eventos já guardados se recuperam com `ouvinte reprocessar-descartados`.
- **A versão em alta definição de um vídeo e o trecho de vídeo de uma foto em movimento deixam de ser descartados.** O WhatsApp entrega essa mídia extra num segundo evento, embrulhado em `associatedChildMessage`, ligado à Mensagem original. A recepção abre o envelope e grava o evento como uma Mensagem própria, com um Anexo de vídeo; a Mensagem original não muda e a ligação fica no Conteúdo Bruto. Os eventos já guardados se recuperam com `ouvinte reprocessar-descartados`, e `malote midia reprocessar` baixa o arquivo enquanto a referência da mídia valer. A versão em alta definição ocupa mais espaço que o vídeo original.

### Alterado

- **A guarda do evento cru deixa de guardar cinco tipos de protocolo sem conteúdo aproveitável.** O compartilhamento de chave de estado do aplicativo (que traz o material da chave), o pedido de boas-vindas, a resposta de sincronização de mensagens temporárias, o aviso de mídia e o aviso de histórico continuam **contados** por dia em `ouvinte estado --json` (`descartes`), mas o evento cru não é mais gravado em `descartados.jsonl`. A revogação e os demais tipos seguem guardados. O pai de álbum também passa a ser só contado: ele só diz quantos itens o álbum tem, e os filhos chegam como Mensagem normal.
- **`ouvinte reprocessar-descartados` passa a retirar da guarda as linhas que só são ruído** e diz quantas retirou (`lidos = gravados + mantidos + retirados`). Quem confere a saída por texto vê um termo a mais no fim da linha.

## [0.37.0] — 2026-10-16

### Adicionado

- **O assunto e a descrição de um grupo do WhatsApp passam a ser gravados ao vivo.** O ouvinte reconhece a criação do grupo e a troca de assunto e de descrição, e grava o texto novo, quem alterou e quando. A remoção da descrição também é gravada. Um grupo novo, ou renomeado, passa a ser achado por `conversas --busca` sem importar backup. O que o grupo já tinha antes do ouvinte não muda: só o que chega a partir de agora. A descrição ainda não aparece em nenhum comando de consulta.
- **`malote detalhar --conversa <id>` mostra uma Conversa por inteiro, local e por rede.** Na coletiva traz o assunto, a descrição, quem alterou e quando; na direta, o nome do outro lado; nas duas, a contagem de Mensagens e o instante da primeira e da última. O id que não existe e o de outro Inquilino respondem igual. O documento do `exportar --formato json` ganha a descrição da coletiva; o texto, a direta e a listagem `conversas` não mudam.
- **Os contatos enviados de uma vez deixam de ser descartados.** Quando alguém manda vários contatos num envio (cartão múltiplo), a recepção ao vivo grava a Mensagem e um Contato Compartilhado por contato, com o nome de cada um; `malote contato-compartilhado extrair` lê o cartão múltiplo também. O que a recepção já descartou desde que a guarda do evento cru existe se recupera por `ouvinte reprocessar-descartados`.

### Alterado

- **`malote conversas` passa a vir em páginas de 500, por cursor.** Sem `--limite`, a CLI e `GET /conversas` devolvem a primeira página; havendo mais, a resposta traz `proximo` (vai em `antes`) e a CLI avisa o corte, na saída de erro quando há `--json`. `--tudo` percorre as páginas e entrega a lista inteira como antes. A listagem sem filtro tinha 1,9 MB contra o teto de 2,0 MB e crescia a cada Conversa. Quem lia a API crua sem seguir `proximo` passa a ver só a primeira página. A ordem por criação ganha o id como desempate: dentro de um mesmo instante de criação a ordem muda.

### Corrigido

- **A Mensagem recebida ao vivo cujo instante está poucos décimos de segundo à frente do relógio deixa de ser recusada.** O instante vem do aparelho de quem enviou, e a guarda recusava qualquer instante à frente do relógio local, sem folga: na medição, 2 de 27 eventos ao vivo chegaram à frente por menos de 200 ms. A recepção ao vivo agora tolera até 5 s à frente, grava o instante declarado e conta, por dia, as Mensagens que só entraram por causa da janela (`ouvinte estado --json`, chave `instantesAdiantados`). A importação de backup continua sem tolerância. Além da janela a Mensagem segue recusada e guardada com o evento cru.

## [0.36.0] — 2026-10-13

### Adicionado

- **O contato que alguém envia dentro de uma Mensagem do WhatsApp deixa de se perder (Contato Compartilhado).** O cartão (nome, organização, telefones e e-mails) era guardado só no Conteúdo Bruto, e `mensagens`, `exportar` e `buscar` o ignoravam: no backup o Anexo `contact` ficava `nunca-obtido`, sem nome nem telefone, e ao vivo a Mensagem ficava sem conteúdo. Agora cada cartão vira uma linha derivada do bruto, pelos dois caminhos de ingestão (backup e recepção ao vivo), e a mesma Mensagem recebida pelos dois termina com um só conjunto. `mensagens` (JSON e texto), `exportar` e a API trazem `contatosCompartilhados`, e `buscar` acha pelo nome, pela organização, por trecho de telefone (6 dígitos ou mais) e por trecho de e-mail, com a origem marcada. O contato citado numa resposta a outra Mensagem não conta. A foto do cartão fica só no bruto. Nenhum Anexo `contact` existente muda.
- **`malote contato-compartilhado extrair --inquilino <id> [--com-efeito --confirmo]`** preenche os cartões das Mensagens já gravadas, a partir do bruto. Ensaio por padrão; `operacao desfazer` remove o que ele criou.

### Alterado

- **O Acervo sobe para a forma 27** (duas tabelas e a busca de texto do Contato Compartilhado). A migração só cria tabelas e não exige contexto do Registro; o estoque é preenchido pelo comando acima, não pela migração.

### Corrigido

- **Importar um backup agora atualiza o assunto e a descrição de um grupo que já está no Acervo.** Até aqui só a Conversa nova
  recebia os Metadados de Coletiva: um grupo criado pela recepção ao vivo, que não os traz, ficava sem nome para sempre, e um
  grupo renomeado ficava com o nome velho. Agora cada campo atualiza sozinho, vazio da Fonte nunca apaga o que já está gravado,
  e um retrato mais velho (instante anterior ao gravado) não sobrescreve o mais novo.

## [0.35.2] — 2026-10-12

### Adicionado

- **`ouvinte estado --json` traz `ultimoSinalDaConexao`.** O ouvinte registra, no máximo a cada 15 s, o instante do último frame
  que a Conexão recebeu do WhatsApp. O instante anda mesmo em conta sem Mensagem, então separa a conta quieta do ouvinte sem
  Conexão, coisa que o instante do último evento não faz. `null` é sinal indisponível, nunca Conexão morta. A saída default não
  muda.

## [0.35.1] — 2026-10-12

### Corrigido

- **O ouvinte não fica mais fora do ar quando a biblioteca de recepção deixa escapar uma exceção.** Uma rejeição não tratada
  (`Connection Closed` ao responder a uma retentativa sobre socket já fechado) derrubava o processo com o código 1, que o
  supervisor lê como vínculo invalidado e não reinicia. Agora o `ouvir` loga a causa, fecha o Acervo e sai por 70, que o
  supervisor reinicia. Vínculo invalidado segue saindo 1, e a queda de rotina segue religando por dentro.

## [0.35.0] — 2026-10-12

### Adicionado

- **Guarda do evento cru que a recepção não grava como Mensagem.** Cada evento descartado ou recusado que não seja ruído de
  protocolo conhecido (conteúdo cifrado, feed de status, distribuição de chave sozinha) fica guardado, com o instante e o
  motivo, em `descartados.jsonl` na pasta de estado da conta. Tipo novo e embrulho desconhecido são guardados por padrão.
  É texto de conversa em claro, fora do Acervo e fora do backup, com modo 0600, e nunca vai para log. O arquivo tem teto
  (`MALOTE_TETO_DA_GUARDA_BYTES`, padrão 50 MiB, provisório) e, ao passar dele, o atual vira o anterior e o anterior mais
  antigo é apagado. `ouvinte estado --json` traz `guarda` (`eventos` e `bytes`).
- **`malote ouvinte reprocessar-descartados`:** reprocessa a guarda depois de uma correção na classificação, um evento por
  vez e sem escrever na guarda. Sai o que passou a ser gravado; fica o que continua descartado. Recusa com o ouvinte no ar.
  O reprocessar não baixa mídia: o Anexo nasce `nunca-obtido`, e `malote midia reprocessar` traz os bytes dentro dos cerca de
  30 dias em que a referência de download vale.

## [0.34.0] — 2026-10-07

Não muda a forma do Acervo nem do Registro. Ao atualizar, o ouvinte reinicia, como em toda versão.

### Adicionado

- **`malote ouvinte estado --json` traz `descartes`:** a série diária, por tipo, do que a recepção ao vivo não gravou como
  Mensagem (últimos 30 dias). Só tipos e números, nunca conteúdo, endereço nem identificador; o arquivo da conta guarda no
  máximo 64 tipos distintos por dia e soma o excedente em `outros`. `protocolMessage` aparece pelo tipo do protocolo
  (`protocolMessage:REVOKE` e assim por diante). A saída padrão do comando não muda. O contador é alimentado pela recepção, pela
  drenagem do lote que caiu em disputa de escrita e pelo `ouvinte reprocessar`, e falhar ao gravá-lo nunca derruba o ouvinte
  nem a Mensagem do mesmo lote.

### Corrigido

- **Documento com legenda deixava de ser gravado.** O WhatsApp entrega o documento com legenda embrulhado em
  `documentWithCaptionMessage`, que a recepção descartava em silêncio. Agora ele vira Mensagem, com o Anexo e a legenda como
  texto, e o Conteúdo Bruto guarda o evento inteiro. Os demais embrulhos (mensagem temporária, visualização única, mensagem
  editada) seguem ignorados e contados até serem medidos.
- **O mesmo evento de mídia recebido duas vezes gravava dois Anexos.** A Mensagem era idempotente e o Anexo não: a reentrega
  offline, o lote drenado depois de uma disputa de escrita e o `ouvinte reprocessar` acrescentavam outro Anexo
  `nunca-obtido` e pediam outro download. A recepção passa a conferir se a Mensagem já tem Anexo, como a importação já fazia.
  Anexos duplicados que já existam não são removidos por esta versão.

## [0.33.0] — 2026-10-06

Não muda a forma do Acervo nem do Registro. **Atualize o servidor antes dos clientes:** um servidor antigo ignora `--ordem` e não devolve `truncado`, e o cliente novo funciona contra ele.

### Corrigido

- **Flag que pede valor e vem sem ele agora é erro de uso (código 2).** Antes, `malote conversas --coletiva` devolvia todas as
  Conversas, `conversas --coletiva --json` lia o `--json` como o valor de `--coletiva` e devolvia só as diretas, e
  `--coletiva banana` virava `false`; o mesmo valia para as outras flags. A validação roda antes de qualquer consulta, nos
  dois modos. `--coletiva` e `--fixada` só aceitam `true` ou `false`, e `--ordem` só `recentes` ou `cronologica`
  (em `mensagens` e `buscar`).

### Alterado

- **`buscar` devolve as mais recentes primeiro** (antes, as mais antigas do Acervo), aceita `--ordem cronologica` para o
  comportamento antigo, e diz quando o limite cortou resultados: `truncado` no JSON da rede e uma linha de aviso na saída
  de texto (no `--json` local, que é uma lista, o aviso vai para a saída de erro). `--desde`, `--ate`, `--limite` e `--ordem`
  passam a constar da ajuda e da documentação.

## [0.32.0] — 2026-10-06

**Muda a forma do Acervo (v25 para v26).** Faça cópia do Acervo antes de atualizar; o servidor e cada ouvinte
migram o Acervo ao subir. O passo só cria uma tabela e um índice e não exige o Registro.

### Adicionado

- **Etiqueta de Participação:** o texto que cada membro põe em si em cada grupo, capturado ao vivo e guardado como
  evento datado (a remoção é um evento de texto vazio). `participantes` traz `etiqueta` e `etiquetaEm` de cada membro
  (e, com `--em`, a vigente naquela data); `identificar` traz as etiquetas do Identificador; o comando novo `etiquetas`
  lista, busca e mostra o histórico, local e por rede (`GET /etiquetas`).
- `pessoa conferir` mede etiquetas do mesmo evento sob duas formas de endereço (só relata).

### Limites

- Só há etiqueta observada depois de o ouvinte entrar; o backup do aparelho não as traz.
- O texto da etiqueta é dado pessoal: aparece na saída dos comandos de consulta e nunca em log nem em relatório.

## [0.31.0] — 2026-10-06

*Sem tag: a `v0.31.0` não foi criada. O código é o commit `7a96bc4`, publicado pelo merge `795f4a8`.*

**Muda a forma do Registro (v7 para v8).** Faça cópia do `registro.db` antes de atualizar; o servidor e cada ouvinte migram o
Registro ao subir.

### Adicionado
- A Configuração de WhatsApp conhece o telefone, o endereço do telefone (JID) e o endereço opaco (LID) da própria conta.
  `configuracao criar --fonte whatsapp` passa a exigir `--telefone`; `configuracao definir-telefone` completa a de uma Configuração que
  não o tem; `configuracao listar` (local e por rede) mostra os três.
- O ouvinte confere o vínculo contra o telefone da Configuração e se recusa a subir (código 2, sem imprimir o número) quando o vínculo
  é de outra conta. A conferência aceita o celular brasileiro com e sem o nono dígito. Uma Configuração sem telefone aprende o do
  vínculo na primeira conexão.
- O ouvinte declara ao Acervo o endereço da própria conta e a correspondência entre as duas formas dele.

### Mudado
- `ouvir --numero` deixa de ser uma declaração à parte: vale o telefone da Configuração; um `--numero` diferente dele é recusado, e numa
  Configuração sem telefone ele o declara.
- `GET /configuracoes` ganha os campos `telefone`, `jid` e `lid` (aditivos).
- Mensagens que chegam depois de o ouvinte parar ou recusar a conta deixam de ser processadas.

### Corrigido
- A migração do Registro e do Acervo relê a forma gravada dentro da transação e a abre em modo imediato: dois processos que abrem a base
  de forma antiga ao mesmo tempo (o servidor e cada ouvinte reiniciam juntos) não aplicam mais o mesmo passo, e o segundo não morre com
  `table ... already exists`.

## [0.30.2] — 2026-10-05

Não muda a forma do Acervo nem do Registro. A única mudança de código é a `--ajuda`.

### Mudado

- O repositório deixa de citar caminho interno do autor, nomes de pessoas e de hosts, e nomes de produtos privados: o `CONTEXTO.md` declara que o trabalho acontece fora do repositório (sem caminho), e código, testes e documentação usam termos genéricos (apelido `principal`, agente, instalação de terceiro). Nenhum comportamento muda.
- A `--ajuda` passa a listar `pessoas`, `participantes` e `relatorio` (este só existe por rede), que existiam e não apareciam.
- Um teste amarra as referências de comandos (`docs/referencias/`) à `--ajuda`: comando novo sem linha na referência, ou linha de comando que não existe mais, reprova a suíte.

## [0.30.1] — 2026-10-05

Só documentação: não muda código, nem a forma do Acervo ou do Registro.

### Documentação

- Referência dos comandos do modo servidor e do modo cliente (`docs/referencias/`), a seção 4.3 do guia do host (dimensionar o servidor), o mapa de arquitetura preenchido e a correção do exemplo de `--coletiva` no guia do cliente (a flag leva `true` ou `false`).

## [0.30.0] — 2026-10-04

Não muda a forma do Acervo nem do Registro.

### Adicionado

- As leituras do servidor rodam em workers (4 por padrão), com prazo de 25 s desde a chegada: passou do prazo, `504`.
  Fila de 64 lugares, e `503` com `retry-after` quando enche. `malote servir --trabalhadores <n>` e `--prazo <segundos>`.
- A consulta que o cliente abandona é cancelada no servidor. Um Inquilino ocupa no máximo N−1 workers e metade da fila.

### Mudado

- O servidor para em etapas: espera as leituras em andamento por até 5 s antes de cortar as conexões.
- O Registro é aberto uma vez ao subir, e as rotas de leitura o abrem somente-leitura. O `servir` recusa subir (código 1)
  se o worker de leitura não carregar em 5 s.
- A CLI traduz `504` e `503` em mensagens que dizem o que fazer, com o mesmo código de saída 5.

### Limitação conhecida

- A verificação da Chave continua na thread principal, e o teto de requisições por segundo segue o mesmo. Nenhuma
  consulta fica mais rápida: só deixa de travar as outras.

## [0.29.1] — 2026-10-04

Não muda a forma do Acervo nem do Registro.

### Corrigido

- **`anexos --presenca` varria todos os Anexos daquela presença por Mensagem.** Na maior Conversa a consulta
  passava de um minuto e, como o servidor atende uma requisição por vez, travava todos os clientes até acabar. O
  plano agora entra em `anexos` sempre pelo índice da Mensagem.
- **`GET /buscar` com ponto, `&`, aspas, `AND` ou `*` derrubava o servidor inteiro.** O texto do usuário ia cru
  para a consulta de texto completo, e a sintaxe inválida lançava uma exceção que ninguém tratava. A busca agora
  trata o texto como literal (cada palavra entre aspas, todas por E). Muda só o que nunca foi documentado:
  `AND`, `OR`, `NOT`, `*` e `NEAR` deixam de ser operadores.
- **`limite` inválido derrubava o servidor, e `limite=-1` virava consulta sem limite.** `limite=abc` em `/conversas`,
  `/mensagens`, `/conversas/<id>/mensagens` e `/buscar` virava `LIMIT NaN`, e `limite=0` em `/mensagens` lançava
  uma exceção; as duas matavam o processo. Agora `limite` que não é inteiro maior que zero é `400`.
- **Exceção em qualquer rota vira `500` de corpo vazio, e o servidor segue.** Antes derrubava o processo para
  todos os Inquilinos; o `500` é defeito a corrigir, mas não é mais queda.

## [0.29.0] — 2026-10-04

Não muda a forma do Acervo nem do Registro. Os campos e parâmetros novos são acréscimos: os que já existiam
não mudam de nome nem de sentido.

### Adicionado

- **`malote anexos --conversa <id>`, nos dois modos.** Os Anexos de uma Conversa, em ordem cronológica, com o
  Descritor, a Presença (o Anexo sem arquivo em disco aparece) e a Mensagem de origem. Filtra por tipo,
  remetente, período e presença, e pagina por `proximo` e `--antes`. Por rede é
  `GET /conversas/<id>/anexos`, e `--inquilino` é recusado. Na CLI, `--tipo` aceita também `imagem` e
  `documento`.
- **`--remetente <valor>` em `mensagens`** (comando local, `GET /mensagens` e `GET /conversas/<id>/mensagens`).
  O valor é o do Identificador (LID ou JID), com ou sem Pessoa, e alcança a forma canônica e as alternativas
  que a correspondência de endereço conhece. Valor desconhecido devolve lista vazia.
- **`malote exportar --conversa <id>`, nos dois modos.** Grava a Conversa em `txt` ou `json`, filtrável por
  remetente e período, com o nome de quem escreveu. Com `--saida` o arquivo só vira definitivo na última
  página; uma falha no meio não deixa arquivo que pareça completo.
- **`GET /conversas/<id>/autores`.** Quem escreveu na Conversa, uma vez cada, com `valor`, `nome`,
  `origemDoNome` e `pessoaId`, participante ou não.

### Limitação conhecida

- O remetente sem nome sai pelo valor do Identificador; o de Instagram sem nome sai como
  `nome-exibicao:<Nome>`.
- `exportar` local sem `--saida` acumula a saída em memória; numa Conversa grande, use `--saida`.

## [0.28.0] — 2026-10-04

Não muda a forma do Acervo nem do Registro. Os campos novos das respostas são acréscimos: os que já
existiam não mudam de nome nem de sentido.

### Adicionado

- **`malote identificar <valor>`, nos dois modos.** O que o Acervo sabe de um Identificador, **com ou sem
  Pessoa**: os Identificadores gravados que o valor alcança, as formas que a correspondência de endereço
  conhece (a canônica e as alternativas, gravadas ou não), os nomes com a origem de cada um, o nome
  corrente pela precedência do Inquilino, a Pessoa quando há, e em quantas Conversas e Mensagens aparece.
  O valor é comparado exato; valor desconhecido devolve lista vazia. Por rede é `GET /identificadores?valor=`
  (e `--fonte`), e `--inquilino` é recusado.
- **Nome nos participantes.** `GET /conversas/<id>/participantes` traz, por participante, `valor`, `nome`,
  `origemDoNome` e `pessoaId` (`null` onde não há).
- **Nome na Conversa direta.** A listagem de Conversas traz `nome` e `origemDoNome` nas diretas de WhatsApp,
  e `conversas --busca` passa a achar a Conversa direta pelo nome de qualquer Atribuição do Identificador do
  outro lado, além do assunto das coletivas. O `conversas` local também mostra o nome.

### Limitação conhecida

- Um valor-sentinela que a plataforma grava no lugar do nome aparece como nome, porque a precedência de nome
  não o filtra.

## [0.27.1] — 2026-10-04

Não muda a forma do Acervo nem do Registro.

### Corrigido

- **A saída de mais de 64 KB não é mais cortada quando o stdout é um pipe.** O ponto de entrada
  chamava `process.exit` logo depois de escrever, e o que o pipe ainda não tinha aceitado morria com o
  processo: `malote participantes` por rede entregava 65.536 de 242.481 bytes por pipe, e `jq` ou
  `python` falhavam com JSON incompleto. Afetava o modo rede e o `--json` local, em macOS e Linux;
  redirecionar para arquivo escondia o defeito. O processo agora espera a saída ser entregue antes de
  sair (com teto de 10 s se ninguém ler o pipe).

## [0.27.0] — 2026-10-04

Não muda a forma do Acervo nem do Registro. **Ordem de release:** o servidor recebe esta versão
antes de qualquer cliente — um servidor anterior ignora o identificador novo e duplicaria numa
repetição.

### Adicionado

- **Repetição segura do `malote enviar` por rede.** O cliente gera um Identificador de Envio
  para cada pedido, o manda e o imprime. Repetir o mesmo pedido com o mesmo identificador
  (`--identificador <uuid>`) não cria um segundo Envio: o servidor responde `200` com
  `repetido`. O mesmo identificador com Configuração, destinatário ou conteúdo diferente
  responde `409`. O código de saída 7 do `enviar` passa a dizer o identificador e como
  repetir; um servidor que não confirma o identificador faz o cliente avisar que repetir pode
  duplicar.
- **Consulta do Envio por rede.** `GET /envios/<identificador ou id>` devolve o estado, as
  tentativas e o motivo da falha (sem o texto nem o arquivo), e `GET /envios/contagem` devolve
  a contagem por estado. `malote envio estado [<identificador>]` consulta por rede quando o
  servidor está no ambiente, e aceita `--chave-em <VARIÁVEL>`. `envio reprocessar` continua
  só local.

### Alterado

- `malote envio estado` (local) lista sempre os três estados, `enviado`, `falhou` e
  `pendente`, com zero quando não há.

## [0.26.1] — 2026-10-04

Não muda a forma do Acervo nem do Registro.

### Corrigido

- **`malote servir` não cai mais com Chave válida de um Inquilino sem Acervo.** Abrir o
  Acervo somente-leitura lançava dentro do manipulador e a exceção encerrava o processo,
  para todos os Inquilinos, com uma única requisição autenticada. Agora a requisição recebe
  `503` de corpo vazio e a causa vai para o stderr do servidor. Vale também para Acervo em
  forma divergente.

## [0.26.0] — 2026-10-04

Não muda a forma do Acervo nem do Registro, e não muda o servidor.

### Adicionado

- **`malote enviar` fala por rede.** Com `MALOTE_SERVIDOR` no ambiente, o comando pede o
  Envio ao servidor (`POST /envios/solicitar`) em vez de gravar no Acervo local — texto,
  imagem e documento, com o texto como legenda quando há arquivo. Sem a variável, o
  comando local é o mesmo de antes.
  - O Inquilino vem só da Chave de Acesso: `--inquilino` é **recusado** no modo rede
    (código 2), e a mensagem diz como forçar o modo local (`env -u MALOTE_SERVIDOR`).
  - `--chave-em <VARIÁVEL>` usa a Chave de Acesso guardada na variável **nomeada** (nunca o
    valor na linha de comando). Variável ausente ou vazia recusa, em vez de cair na chave
    padrão.
  - A falha sai nos códigos do cliente: 3 credencial, 4 conexão, 5 servidor, 6 uso (o `404`
    de Configuração diz "não existe neste Inquilino, ou a chave não o alcança"), 7 tempo
    esgotado. **O 7 do `enviar` não é inofensivo:** o pedido pode ter entrado, e repetir
    pode mandar a mensagem duas vezes — a mensagem indica `malote mensagens --direcao
    enviada` como conferência antes de repetir.
  - O pedido inteiro (arquivo em base64 mais o envelope) tem teto de 8 MB, o que deixa o
    arquivo perto de 6 MB; o cliente recusa antes de abrir conexão.
  - `malote --ajuda` passa a listar `enviar`, `envio estado` e `envio reprocessar`.

### Alterado

- O guia do cliente deixa de dizer que não há comando da CLI para o Envio por rede, e
  corrige três afirmações que ficavam falsas: o código 7 como "repetir é seguro" e os
  comandos como "todos somente leitura".
- `enviar` é a única escrita que o cliente despacha por rede; a restrição "comando de
  escrita recusa o modo rede antes de abrir base" continua valendo para todo o resto.

## [0.25.1] — 2026-10-04

Não muda a forma do Acervo.

### Corrigido

- **Uma falha ao gravar o resultado de um Envio, depois de a mensagem já ter
  saído, marcava o Envio como `falhou`.** `falhou` só volta a `pendente` por
  `malote envio reprocessar`, que reenviaria uma mensagem que já foi. Agora o
  Envio continua `pendente` e a próxima passada tenta de novo (ao menos uma
  vez, como já era a garantia declarada).
- `malote envio reprocessar` passa a dizer também quantos Envios continuam
  pendentes (inclui os que esperam um `ouvir` com vínculo ativo), e o `--json`
  ganha o campo `pendentes`.

## [0.25.0] — 2026-10-04

**Muda a forma do Acervo: schema v23 → v25** (tabela nova `envios` na v24;
colunas de mídia nela na v25). Os dois passos são aditivos e não exigem
contexto do Registro: qualquer serviço que abrir o Acervo os aplica sozinho.

### Adicionado

- **O malote passa a enviar mensagem de WhatsApp** — texto, imagem e
  documento — pela conexão que o `malote ouvir` da Configuração já mantém.
  Antes ele só lia, guardava e cruzava.
  - `malote enviar --inquilino <id> --configuracao <apelido> --para <endereco>`
    com `--texto`, `--imagem <caminho>` ou `--documento <caminho>` (o texto vira
    a legenda quando há arquivo). O arquivo é copiado para uma pasta de trabalho
    (`envios-pendentes/`); o original não é tocado.
  - `malote envio estado` e `malote envio reprocessar`.
  - `POST /envios/solicitar`, a segunda rota de escrita da API por rede, com o
    arquivo em base64 no corpo JSON (limite de 8 MB). A Chave de Acesso desta
    rota **fala pela conta**: exponha o servidor só atrás de TLS.
  - O pedido é gravado como um Envio pendente e processado pelo `ouvir`. A
    garantia é de **ao menos uma vez**: uma queda entre o envio e o registro
    pode repetir a mensagem. A Conversa só nasce depois que o envio sai.
  - A mensagem enviada volta pelo mesmo caminho de recepção das demais, e o
    arquivo de staging vira o arquivo do Anexo (movido para
    `envios-pendentes/processados/`, nunca apagado).

### Corrigido

- A mensagem de subida do `malote servir` dizia "Somente leitura" mesmo com a
  rota de solicitação de Transcrição, que escreve. Agora nomeia as duas rotas de
  escrita.

## [0.24.1] — 2026-10-01

### Corrigido

- **O worker de transcrição de áudio falhava sempre, em qualquer instalação
  onde `malote servir` não roda do próprio Destino de Mídia** (o caso
  normal). Ele passava o caminho do Anexo — relativo ao Destino de Mídia por
  desenho — direto para o `ffmpeg`, sem resolver o caminho absoluto antes.
  Toda Transcrição terminava `falhou`, com "No such file or directory",
  mesmo com o arquivo presente no disco.

## [0.24.0] — 2026-10-01

**Muda a forma do Acervo: schema v22 → v23** (coluna `transcricoes.solicitada_em`).

### Adicionado

- **Duração do Anexo de áudio**, extraída do Conteúdo Bruto já preservado
  (`seconds` na recepção ao vivo, `ZMOVIEDURATION` no backup) — sem abrir
  arquivo, sem `ffprobe`. Escrita nova grava automaticamente; o estoque já
  gravado ganha o comando `malote midia extrair-duracao --inquilino <id>
  [--json]`.
- `malote transcricao incluir-estoque --inquilino <id> --limite <n> [--json]`
  — promove, em lote controlado, Anexo de áudio `fora-de-escopo` para a fila
  normal de Transcrição. Só promove quem já tem o arquivo presente.
- `malote transcricao solicitar --anexo <id> --inquilino <id>` — pede a
  Transcrição de um Anexo específico, e ele passa a ser o próximo que o
  worker processa, à frente de qualquer item já pendente. Funciona sobre
  Anexo nunca visto, `fora-de-escopo` ou `falhou`.
- **`POST /transcricoes/solicitar`** — o mesmo pedido acima, pela API por
  rede. **Primeira rota de ESCRITA que a API expõe**: superou de propósito a
  decisão de "só leitura no v1" (recorte original), com autenticação pela
  mesma Chave de Acesso e isolamento por Inquilino estrutural (a conexão de
  escrita abre o Acervo do Inquilino da credencial). O cliente CLI continua
  sem aceitar `--servidor` para este comando — a exceção é só da rota HTTP.

## [0.23.0] — 2026-09-30

### Adicionado

- **Comando `pessoa promover-identificadores-nomeados`.** Promove Identificador
  sem Pessoa que já tem Atribuição de Nome (do WhatsApp ou de outra Fonte) a
  Pessoa própria — sem depender de catálogo de contatos. Ensaio por padrão.
- `malote conversas --desde <data>`, ordenado pela última Mensagem — feed de
  atividade recente.
- Retry de mídia recebida ao vivo que falhou ao baixar (`ETIMEDOUT`/rede).

### Corrigido

- `contacts.upsert` do WhatsApp não grava mais um valor-sentinela do próprio
  app como se fosse nome de contato (58% das Atribuições afetadas em Acervo
  real, antes da correção).
- Nome que repete o próprio endereço pelo nono dígito móvel brasileiro deixa
  de ser gravado como Atribuição de Nome.
- `mensagens --desde <data>` sem resultado no período devolve lista vazia em
  vez de `404`.
- Entrada de Status do WhatsApp (`ZSESSIONTYPE=3`) nunca vira Conversa
  coletiva — corrigido nos dois caminhos, importação e recepção ao vivo;
  migração remove as Conversas fantasma já gravadas em instalações antigas,
  sem perder Conversa com conteúdo real de Status/Stories.

## [0.22.0] — 2026-09-29

### Adicionado

- **Transcrição de áudio via Whisper local, opcional.** `malote servir` roda um
  worker de fundo que transcreve Anexo de áudio recebido ao vivo usando
  `whisper.cpp` (modelo `small`) e `ffmpeg` — binários de sistema, declarados
  por variável de ambiente, nunca instalados pelo produto. Busca por texto
  alcança a Transcrição, com proveniência marcada (`conteudo` ou
  `transcricao`). Comandos novos: `malote transcricao reprocessar` e
  `malote transcricao estado`. Schema do Acervo **20 → 21**; a migração marca
  todo Anexo de áudio já `presente` como `fora-de-escopo`, então não há
  backfill automático do estoque existente.

### Corrigido

- **Mídia recebida ao vivo pelo ouvinte nunca era baixada** — Anexo (áudio,
  imagem, vídeo, documento) ficava `nunca-obtido` para sempre em 94–99,8% dos
  casos, conforme o tipo. O ouvinte agora baixa em segundo plano, usando a
  referência de download que a própria mensagem já trazia.
- **Entrada de Status do WhatsApp virava Conversa coletiva fantasma** na
  importação de backup do iOS — o feed de acompanhamento de stories de um
  contato (`ZSESSIONTYPE=3`) não é um chat de verdade e nunca deveria ter
  criado Conversa. Grupo, lista de transmissão e comunidade continuam
  coletiva, como sempre.

## [0.21.2] — 2026-09-25

### Corrigido

- **`identidade resolver-enderecos` travava com `UNIQUE constraint failed` em
  `atribuicoes_de_nome`** quando o endereço alternativo (LID) e o canônico
  (JID) já tinham, cada um por conta própria, a mesma Atribuição de Nome —
  cenário comum, porque a plataforma manda o nome de perfil pelos dois
  endereços antes de a correspondência ser aprendida. Achado em produção
  real (Acervo de uma mentorada): a operação travava depois de já ter
  repontado `mensagens.autor_id` para 29 pares, deixando o Acervo em estado
  parcial (recuperável por `operacao desfazer`, que funcionou). Havendo
  colisão, a linha do endereço alternativo agora é absorvida e a do
  canônico prevalece como está — reversível por `operacao desfazer` como
  qualquer outra fusão.

## [0.21.1] — 2026-09-23

### Corrigido

- **`GET /conversas/<id>/mensagens?ordem=recentes` sem cursor** (primeira página)
  ignorava o pedido explícito de ordenação por recência e devolvia a ordem
  cronológica em silêncio — achado consultando produção real: a rota devolveu
  Mensagem de 2021 numa Conversa com Mensagem do mesmo dia. `ordem` agora é
  computado uma única vez, com ou sem cursor; valor explícito no query sempre
  vence. Default sem `ordem` nenhum continua assimétrico por desenho
  (cronológica sem cursor, recentes com cursor).

## [0.21.0] — 2026-09-23

### Adicionado

- **Direção da Mensagem** (`enviada` pelo Titular ou `recebida` de outra
  Pessoa) — conceito de domínio novo, gravado por cada Adaptador no momento
  da escrita, independente do autor estar resolvido. Coluna `direcao` em
  `mensagens`, `NULL` só em Mensagem migrada de um Acervo anterior a esta
  coluna cujo Conteúdo Bruto não trouxe o discriminante.
- **`GET /mensagens`** — últimas Mensagens através de todas as Conversas e
  Fontes do Inquilino, sem exigir uma Conversa antes. `direcao` filtra por
  quem começou a Mensagem; sem `ordem` explícito o default é `recentes`
  (oposto do default de `/conversas/<id>/mensagens`, que continua
  `cronologica`). Espelhado na CLI local (`malote mensagens` sem
  `--conversa`) e no modo rede.
- **`--direcao`** aceito em `malote mensagens` (com ou sem `--conversa`) e em
  `GET /conversas/<id>/mensagens`.
- **`--ordem`** exposto na CLI local, nos dois modos de `mensagens` — a rota
  de rede já aceitava o parâmetro; faltava a CLI repassá-lo.

### Nota de deploy — LEIA ANTES DE INSTALAR ESTA VERSÃO

**Esta release muda a forma do Acervo (schema 18 → 20)**, com um passo de
migração que **exige contexto do Registro** (Configurações do Inquilino) —
o `malote ouvir` (ouvinte) **se recusa a subir** se a migração não tiver
rodado antes, por Inquilino. A ordem de deploy é obrigatória, não
opcional:

1. Parar os serviços (`malote-ouvinte@<conta>`, `malote-servidor`).
2. Fazer backup do Acervo de cada Inquilino.
3. Rodar `malote acervo migrar --inquilino <id>` — **um comando por
   Inquilino**, antes de qualquer restart.
4. Só então reiniciar os serviços.

Instalação com Instagram e mais de uma Configuração daquela Fonte por
Inquilino: Mensagem de Conversa coletiva cujo autor não é determinável sem
ambiguidade entre Configurações recebe `direcao NULL` (não é erro, não
interrompe a migração) — Conversa direta resolve normalmente pela própria
Configuração.

## [0.20.0] — 2026-09-22

### Adicionado

- **`malote configuracao criar`** — declara uma Configuração de Adaptador
  (e, opcionalmente, a conta) sem exigir material de backup em mãos.
  Reaproveita as mesmas portas que `importar` e `entrada declarar` já usam
  (`resolverConfiguracao`, `definirContaDaConfiguracao`), é idempotente, e
  desbloqueia o `ouvir` para quem quer parear o dispositivo e começar a
  receber ao vivo antes de ter um export pronto — o `ouvir` continua sem
  criar Configuração sozinho, comportamento intocado.

### Corrigido

- **`docs/tutoriais/instalar.md`** deixou de ensinar `entrada declarar
  --fonte whatsapp` (recusado pela CLI desde que a varredura passou a ser
  restrita a Fontes varríveis) no passo de configurar o ouvinte — o passo 6
  agora apresenta dois caminhos, com material ou só para o ouvinte.

## [0.19.0] — 2026-09-19

### Adicionado

- **Filtro `--configuracao`/`?configuracao=` nas rotas de leitura**, local e por
  rede: `conversas` e `mensagens` filtram por apelido (`Fonte`+apelido, com
  recusa nomeando a ambiguidade quando o mesmo apelido existe em Fontes
  diferentes, ou quando não casa nenhuma). Conversa direta na saída de
  `conversas` passa a carregar o apelido da Configuração de que veio; Conversa
  coletiva nunca casa esse filtro (pertence ao Inquilino, não a uma
  Configuração) e sai com `configuracao: null`.
- **`GET /configuracoes`**, espelhando `malote configuracao listar` por rede —
  `apelido`+`fonte` de cada Configuração do Inquilino, sem o `id` interno.
- **Filtro `favorito` em `GET /conversas/<id>/mensagens`** (só modo rede) — Marca
  do Titular em Mensagem, resolvendo a Fonte implicitamente pela própria
  Conversa. Exige `configuracao` junto; sem casos, devolve `200` com lista
  vazia quando a Conversa existe (só `404` quando ela não existe).
- **Filtro `fixada` em `GET /conversas`/`malote conversas`**, local e rede —
  Marca do Titular em Conversa. Com `fixada=true`, `configuracao` passa a
  escopar a **Marca**, não a atribuição — é o que faz Conversa coletiva fixada
  aparecer no resultado.
- **`GET /midia/<anexoId>`**, com Chave de Acesso — devolve os bytes do Anexo
  com `content-type` do tipo. Anexo do tipo `video` é recusado com sinal
  dedicado (`415`, corpo nomeando o tipo); inexistente, de outro Inquilino ou
  sem bytes disponíveis devolvem o mesmo `404` vazio das demais rotas.
- **`malote midia <id> --saida <arquivo>`** — baixa os bytes de um Anexo. Só
  existe em modo rede (`MALOTE_SERVIDOR` setado): quem opera local já tem o
  arquivo em disco.

## [0.18.1] — 2026-09-16

### Corrigido

- **`bin/malote` roda da fonte, sem depender de `dist/`.** `package.json.bin`
  apontava para `dist/cli/index.js`, que só existe após build — e o produto
  roda da fonte, sem build, em toda instalação real. `npm link` não chegava a
  criar o symlink global, porque o alvo declarado não existia. `bin/malote`
  agora resolve o próprio diretório por `import.meta.url` (nunca por CWD —
  `node --import tsx` resolve o pacote `tsx` pelo CWD do processo, não pelo
  caminho do script) e roda o filho com `cwd` fixado na raiz do repositório.
  Guia do cliente ganhou o passo `npm link` que faltava.

## [0.18.0] — 2026-09-16

### Adicionado

- **Consulta por rede na CLI.** O mesmo binário consulta o servidor com
  `MALOTE_SERVIDOR` + `MALOTE_CHAVE_DE_ACESSO`: `conversas` (com busca, fonte,
  natureza e limite), `mensagens` (janela, autor, paginação por cursor opaco
  composto — instantes iguais não pulam nem repetem), `buscar` (com filtros),
  `pessoas` (resolução por texto), `participantes` (com a pergunta de Presença
  por data) e `relatorio` (por fonte e natureza). Códigos de saída por classe
  de falha (credencial/conexão/servidor/uso/timeout), no molde do tili.
  Somente leitura: comando de escrita com `--servidor` recusa antes de abrir
  base nenhuma.

## [0.17.0] — 2026-09-16

### Adicionado

- **Armazenamento pelo padrão XDG, por categoria.** O dado (Registro, Acervos,
  mídia, material) vive em `XDG_DATA_HOME/malote/`; o estado do ouvinte
  (vínculo, derrame, último evento, série de correspondência, retrato) em
  `XDG_STATE_HOME/malote/`. `MALOTE_HOME` é a válvula que guarda tudo numa
  pasta só. As regras do spec valem como comportamento: variável vazia conta
  como ausente, caminho relativo é ignorado, e o que o produto cria nasce 0700.
  A subida do ouvinte deixa de criar a pasta do ouvinte — é pré-condição de
  quem opera.

### Removido

- `MALOTE_RAIZ` não tem mais efeito nenhum. Quem apontava pastas por ela
  declara `MALOTE_HOME`.

## [0.16.1] — 2026-09-15

### Corrigido

- Fixação de Conversa ao vivo era lida como desmarcação. O baileys emite
  `pinned` como timestamp (número) quando fixa e `null` quando desfixa — nunca
  boolean. Atualização sem a chave `pinned` (só `archived`) também desmarcava
  fixação que o evento não veio dizer. Achado no aceite de campo do ciclo 19:
  53 mutações decodificadas, zero marcas.

## [0.16.0] — 2026-09-15

### Adicionado

- O ouvinte passa a gravar o Retrato de Estado, o nome de agenda ao vivo e o
  favorito ao vivo. Retrato substitui o conjunto de Conversas fixadas; atualização
  de um item não desmarca as outras. Endereço opaco sem par pula e conta. Nome
  que chega em `contacts.upsert` grava Autoridade `titular`. Favorito marca e
  desmarca Mensagem que já existe.

## [0.15.0] — 2026-09-13

### Adicionado

- **Marca do Titular: o que o dono da conta destacou.** Duas formas no acervo —
  mensagem favoritada e conversa fixada —, cada uma com a conta sob a qual foi
  marcada. A conta não é redundante: conversa coletiva é compartilhada entre
  contas, então marcar numa não afirma nada sobre a outra.

  São **dois verbos**, e a diferença entre eles é o tipo de material que chega:
  *marcar* acrescenta, e é o que uma atualização de um item autoriza; *reconciliar*
  substitui o conjunto, e só um retrato completo autoriza isso — porque só ele
  permite concluir ausência. Confundir os dois não custa um campo errado: custa
  desmarcar o acervo inteiro no primeiro evento de rotina.

- **O favorito que o material sempre trouxe e o produto descartava.** Medido nos
  dois materiais reais: **57** mensagens favoritas em 6 conversas no mais recente,
  90 em 7 no anterior — o número muda entre dois materiais, então o antigo é linha
  de base e nunca expectativa. Reimportar marca o favorito em mensagem que **já
  existe**, que é o caso de toda instalação em uso.

- **Filtro por favorito na consulta de mensagens**, e a contagem no relatório de
  importação.

- **O instante do último retrato de estado, na saída estruturada do ouvinte.**
  Sem ele, *"nenhuma conversa marcada"* e *"o retrato não veio"* são a mesma
  resposta — e só na segunda é que não se pode concluir nada. Ausente é nulo, e
  nunca zero.

  A saída padrão do comando de estado **não muda**: ela é contrato com quem vigia
  o serviço, que converte a saída inteira em data.

### Sobre o que NÃO entrou

A gravação do nome que a plataforma entrega ao vivo, e a fixação de conversa,
foram **recusadas por medição** — não adiadas por falta de tempo. O produto não
grava o que não sabe classificar: a origem daquele nome não pôde ser medida neste
dispositivo, porque as mutações chegam cifradas com chaves que ele não tem. O
instrumento de medição fica instalado e desligado por padrão; quando a medição for
possível, ela decide.


## [0.14.0] — 2026-09-13

### Adicionado

- **Captura diagnóstica de eventos de estado, desligada por padrão.** O ouvinte
  observa a camada de estado da plataforma desde a v0.5.0, e o que ele grava no
  log é **forma, nunca valor** — quantos itens, quais chaves, se um campo difere
  de outro. Essa propriedade não muda.

  Mas decidir de quem é o nome que a plataforma entrega ao vivo não se resolve
  por forma: medido em **21.785 eventos**, o nome só chega num fluxo, e esse
  fluxo **não traz** o campo com que o resumo o compara — o contador devolvia
  zero em 9.625 itens, por vacuidade e não por igualdade.

  Passa a existir um gancho de captura que grava o evento inteiro num arquivo
  próprio, ao lado das credenciais do vínculo, e que **só existe quando a
  variável `MALOTE_CAPTURA_DE_RETRATO` aponta um caminho**. Sem ela, nada é
  escrito. É diagnóstico com prazo, não recurso do produto.

- **O ouvinte passa a observar o fluxo de sincronização de histórico.** Ele
  entrega conversas, contatos e mensagens de uma vez, e nunca havia sido
  assinado — o que torna "não chega" uma afirmação que ninguém tinha medido.


## [0.13.0] — 2026-09-13

### Corrigido

- **Nome de membro de conversa coletiva: campo vazio conta como ausente.** A
  leitura preferia o nome completo ao primeiro nome com `??`, que só cai para o
  segundo quando o primeiro é **nulo** — e a Fonte grava **string vazia** na
  maioria das linhas da coluna do nome completo. O resultado era o membro ficar
  sem nome nenhum.

  Medido contra um acervo real logo depois de publicar a v0.12.0: dos **9.286**
  membros que têm nome no material e existem no acervo, apenas **1.071** haviam
  ganhado o nome. Eram 9.119 nomes humanos esperados — os outros 565 repetem o
  próprio endereço e são recusados por desenho.

  A fixture de teste nunca reproduziu o caso porque gravava ausente em vez de
  vazio. Agora grava vazio, e o teste falha com o código anterior.

- **A recusa de nome que repete o próprio endereço passa a aparecer no
  relatório de importação.** O contador existia desde a v0.12.0 e nunca era
  impresso — recusa que ninguém vê é recusa silenciosa.

## [0.12.0] — 2026-09-13

### Adicionado

- **Autoridade da Atribuição de Nome.** Toda Atribuição passa a declarar quem
  afirmou o nome: `titular`, quando o dono da conta o cadastrou, ou `terceiro`,
  quando o dono do endereço o escolheu para si. É o terceiro nível da
  precedência, depois do peso por Fonte e do catálogo preferido, e **nunca
  atravessa Fontes** — nome de catálogo continua vencendo nome de plataforma.

  Medido contra um acervo real de 22.948 Atribuições: em **154 endereços** o
  nome que o outro escolheu vencia o que o titular cadastrou, só por ser mais
  recente. A recência passa a ser o último critério, nunca o primeiro.

- **O nome de membro de conversa coletiva entra no acervo.** O material do
  WhatsApp traz o nome que o dono da conta cadastrou para cada membro, em dois
  campos; o adaptador lia nenhum dos dois. Passa a ler os dois, preferindo o
  nome completo ao primeiro nome — medido, o completo começa pelo primeiro em
  509 de 510 casos e é mais longo em 510 de 510.

  Alcance medido num material real: **10.168 linhas de roster** trazem nome, e
  **8.151 membros distintos não têm conversa direta nenhuma** — endereços que
  até aqui ficavam anônimos.

- **`malote pessoa remover-nomes-invalidos`**, com ensaio por padrão. Remove as
  Atribuições que não nomeiam ninguém: as que repetem o próprio endereço e as
  que duplicam outra por marca invisível. A saída separa os dois motivos, e
  `--com-efeito` exige `--confirmo`.

### Corrigido

- **Nome que repete o próprio endereço não vira mais Atribuição.** A plataforma
  preenche o campo de nome com o número quando não há contato cadastrado, e
  gravar isso fazia o endereço competir com o nome de verdade. A recusa é
  contada, no relatório de importação e na saída estruturada do receptor —
  nunca silenciosa.

- **Marca invisível deixa de duplicar nome.** Duas escritas do mesmo nome que
  diferem apenas por marca de direção, espaço não-quebrável ou hífen não-ASCII
  passam a ser reconhecidas como a mesma afirmação. O texto gravado continua
  sendo **o que a Fonte entregou** — normalizar vale para comparar, nunca para
  reescrever.

### Forma

- Acervo **v16 → v17**: coluna da Autoridade na Atribuição de Nome, por
  acréscimo de coluna. As linhas anteriores ficam indeterminadas, que é o valor
  certo para elas — quando foram gravadas não havia campo, e ninguém sabe de
  qual campo do material cada nome veio. Quem as resolve é a reimportação.

## [0.11.0] — 2026-09-12

### Adicionado

- `malote --versao` responde a versão publicada. Não exige instalação: pode ser
  a primeira coisa que se roda, antes de existir base alguma.
- Portão de integração contínua: a suíte, o compilador e o lint passam a rodar
  em Linux, em toda proposta de mudança. Até aqui os testes só tinham sido
  exercitados em macOS.
- Este arquivo, com o histórico das versões publicadas.
- `malote ouvinte estado --json` passa a expor uma série diária da fonte de
  correspondência de endereço. O produto aprende a ligar as duas formas de
  endereço a partir de um campo que a plataforma manda junto do evento; se ela
  parar de mandar, o aprendizado para **em silêncio** — nada trava, nada
  reinicia, e cada endereço novo vira uma identidade que não se liga a ninguém.
  A série torna isso observável. A saída sem `--json` não mudou.

### Corrigido

- O leitor de material descartava linha sem conversa **sem contar**. Nada some
  mais sem registro: o descarte é contado por motivo, aparece no relatório e na
  tela, e fica separado das rejeições da importação — que são coisa diferente.
  Medido contra dois acervos reais: 96 linhas num, 3 no outro.
- Linhas que o material repete pelo mesmo identificador eram reportadas como "já
  existentes", o que se lia como "já estavam no acervo". Agora são contadas à
  parte.
- Quatro reprovações de lint que estavam de pé sem ninguém ver, todas em código
  de teste.

### Interno

- O núcleo não pode importar adaptador de fonte — a convenção passou a ter teste
  que a guarda. Sem ela, um módulo do núcleo poderia passar a depender do
  formato de uma fonte específica, e o produto deixaria de ser testável sem ela.

## [0.10.0] — 2026-09-12

### Adicionado

- **Pasta de Entrada**: o produto passa a vigiar uma pasta por Configuração de
  Adaptador. Material colocado nela é reconhecido, importado e movido para
  `processados/`. O produto não busca material e não apaga nada — o transporte
  até a pasta e a limpeza são de quem instala.
- **Identidade entre bases**: o mesmo contato em catálogos diferentes passa a
  ser reconhecido por e-mail, por telefone e por nome, com a régua de fusão
  aplicada por Configuração.
- **Marca de Ausência**: material de natureza completa que deixa de trazer um
  cartão o marca como ausente, sem remover nada — e uma guarda proporcional
  aborta em vez de marcar em massa.

### Corrigido

- Marca invisível de direção no título de material de Instagram fazia o
  adaptador recusar o material inteiro por natureza ambígua.

## [0.9.0] — 2026-09-10

### Adicionado

- O que transborda quando o acervo está ocupado passa a ser visível e a se
  esvaziar sozinho, em vez de ficar esperando intervenção.

## [0.8.0] — 2026-09-09

### Corrigido

- O ouvinte sobrevive à disputa de escrita com outro processo. Antes, o
  processo morria — e, numa segunda forma do mesmo defeito, registrava a
  mensagem como recusada e a perdia em silêncio.

## [0.7.0] — 2026-09-08

### Corrigido

- Um critério que valia para Conversa coletiva estava sendo aplicado a todas.

## [0.6.0] — 2026-09-08

### Adicionado

- Conversa direta passa a ser identificada por Configuração de Adaptador: duas
  contas da mesma Fonte deixam de colidir no mesmo fio. Conversa coletiva
  continua compartilhada, que é o que o dado sustenta.

## [0.5.0] — 2026-09-07

### Adicionado

- O ouvinte observa os fluxos de estado da aplicação (contatos, conversas e
  atualizações de mensagem), registrando o que chega sem escrever no acervo.

## [0.4.0] — 2026-09-07

### Corrigido

- A porta de preparação de comandos passa a valer no repositório inteiro, o que
  elimina a recompilação por operação.

## [0.3.0] — 2026-09-07

### Corrigido

- A importação deixa de crescer em memória com o tamanho do material. Materiais
  grandes derrubavam o processo antes de terminar.

## [0.2.0] — 2026-09-04

### Corrigido

- Perda de mensagem em conversa coletiva: quando o conteúdo trazia uma chave de
  distribuição antes do conteúdo real, a mensagem inteira era descartada em
  silêncio.
- Conteúdo explicitamente nulo derrubava o ouvinte; a guarda só testava
  conteúdo ausente, que é coisa diferente.

## [0.1.0] — 2026-09-03

Primeira versão distribuída.
