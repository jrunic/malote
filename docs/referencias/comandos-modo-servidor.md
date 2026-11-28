---
id: 202610050310
projeto: malote
tipo: referencia
escopo: repo:malote
plataforma: "*"
status: ativo
dominios: [tecnologia]
descricao: "Referência — os comandos do malote no modo servidor (local, no host): ambiente, autenticação, administração, importação, ouvinte, mídia, transcrição, identidade e o próprio servidor de consulta"
tags: [referencia, servidor, local, comandos, cli]
---

# Referência: comandos do `malote` no modo servidor (local, no host)

O **modo servidor** é o `malote` rodando **na máquina que tem o dado**: ele abre o Registro e os Acervos
direto no disco. É onde se administra, se importa, se ouve o WhatsApp e se sobe o servidor de consulta.
A consulta por rede, de outra máquina, é o [modo cliente](comandos-modo-cliente.md). Instalação, unidades de
serviço e saúde: [guia do host](../guias/host-continuo-ouvinte-e-api.md); onde cada coisa mora no disco:
[guia de armazenamento](../guias/instalacao-e-armazenamento.md).

`malote --ajuda` imprime a lista completa e é a fonte da verdade; esta referência a agrupa e explica.
`malote --versao` imprime a versão sem exigir instalação.

## Como o modo é escolhido, e onde estão os dados

- **Sem `MALOTE_SERVIDOR` no ambiente, o comando roda local.** Com ela, só os comandos de consulta e de
  Envio vão por rede, e o resto é recusado (veja o modo cliente, que lista as exceções de hoje).
- **Onde ficam os dados:** dado irrecuperável (Registro, Acervos, mídia, material) em `XDG_DATA_HOME/malote`;
  estado do ouvinte (vínculo de sessão, derrame, guarda de descartes, último evento) em
  `XDG_STATE_HOME/malote`; parte se refaz e parte não (veja o guia de armazenamento).
  **`MALOTE_HOME`** move a instalação inteira para uma pasta só, e vale para todos os serviços.
- **Quase todo comando pede `--inquilino <id>`**: o Acervo é um por Inquilino.

### Autenticação

- **Comandos administrativos** (`operador`, `inquilino`, `acesso` e `operacao`) exigem **`--chave <Chave de Operador>`**.
  A **primeira** Chave de Operador dispensa credencial: a raiz de confiança é o acesso à máquina. A partir
  dela, toda administração exige `--chave`, inclusive criar outra Chave.
- **Os demais comandos locais** (importar, ouvir, consultar, pessoa...) não pedem chave: quem roda no
  host já tem o dado.
- **Gravam a trilha.** Toda decisão que escreve registra uma **Operação** com o efeito linha a linha, e
  `malote operacao desfazer` a reverte quando o desenho permite.

### Ensaio por padrão

Comando que altera muito, ou que não tem volta, **não faz nada por padrão: mostra o que faria**. Para
valer, `--com-efeito` e `--confirmo` juntos. Vale para `pessoa propostas aplicar`,
`pessoa remover-nomes-invalidos`, `pessoa promover-identificadores-nomeados`, `identidade resolver-enderecos`,
`identidade aprender-formas-do-celular`,
`identidade aprender-pares-da-conversa-direta`,
`identidade unir-conversas-do-contato`,
`identidade reapontar-identificadores-serializados`,
`contato-compartilhado extrair`, `citacao extrair`, `legenda extrair`, `midia extrair-imagem-de-modelo`, `retencao aplicar` e `operacao desfazer`.
`--com-efeito` sem `--confirmo` não executa, mas o código de saída varia: a maioria lança o erro e sai 1,
`retencao aplicar` sai 2 e `operacao desfazer` cai no ensaio e sai 0.
`acervo recriar` exige `--confirmo` e **apaga o Acervo e os arquivos do Inquilino**. Com Anexos que já têm Localização no Destino Remoto ele **recusa**: a mídia que só existe no remoto ficaria órfã. Só com `--descartar-localizacao` ele segue, descarta a base da Localização junto (os arquivos no remoto **não** são apagados pelo malote) e deixa na Operação o que foi descartado. A base da Localização é descartada sempre que existe, ainda que sem envios, e o comando recusa com o Serviço de Armazenamento no ar.

## Administração

| comando | o que faz |
|---|---|
| `operador chave criar [--chave <valor>]` | Cria uma Chave de Operador. O valor impresso **não é recuperável** |
| `operador chave listar --chave <valor>` | Lista as Chaves de Operador |
| `operador chave revogar --chave <valor> --id <id>` | Revoga uma Chave de Operador |
| `operador espaco --chave <valor>` | O espaço que o Acervo de cada Inquilino ocupa em disco |
| `inquilino criar --chave <valor> --titular <nome>` | Cria um Inquilino |
| `inquilino listar --chave <valor> [--json]` | Lista os Inquilinos |
| `inquilino destino --chave <valor> --inquilino <id> --endereco <caminho>` | Declara o **Destino de Mídia**: a pasta onde os arquivos do Inquilino ficam |
| `inquilino destino-remoto --chave <valor> --inquilino <id> [--remoto <nome>] [--pasta <pasta-base>] [--janela-dias <n>] [--apagar-local sim\|nao [--confirmo]] [--fuso <zona>] [--transferencias <n>] [--chamadas-por-segundo <n>]` | Declara o **Destino Remoto**: o nome do remoto do rclone, a pasta-base, a **Janela de Cópia Local** (padrão 7 dias), o fuso do rótulo (padrão `America/Cuiaba`) e o ritmo do envio. `--remoto` só é exigido na primeira declaração; as outras flags omitidas mantêm o que já estava gravado. Nasce com o apagamento local **travado**; liberá-lo (`--apagar-local sim`) exige `--confirmo`. **Trocar o remoto ou a pasta-base religa a trava** (a autorização era para o alvo antigo) |
| `acesso chave emitir --chave <valor> --inquilino <id>` | Emite uma **Chave de Acesso** para um consumidor (o valor não é recuperável) |
| `acesso chave listar --chave <valor> --inquilino <id>` | Lista as Chaves de Acesso do Inquilino |
| `acesso chave revogar --chave <valor> --id <id>` | Revoga uma Chave de Acesso (vale na requisição seguinte) |

## Configurações, importação e material

A **Configuração de Adaptador** (`--configuracao <apelido>`) é a conta de uma Fonte. **`importar` e `ouvir`
exigem o apelido, sem padrão.**

| comando | o que faz |
|---|---|
| `configuracao criar --inquilino <id> --fonte <nome> --configuracao <apelido> [--conta <nome>] [--telefone <dígitos>]` | Declara a conta, sem exigir material. Para WhatsApp o `--telefone` (só dígitos, com código do país, de 10 a 15) é **obrigatório**; sem ele, ou com valor inválido, sai 2 |
| `configuracao definir-telefone --inquilino <id> --configuracao <apelido> --telefone <dígitos>` | Declara o telefone de uma Configuração de WhatsApp que ainda não o tem (a que nasceu pela importação, ou a que não tem vínculo vivo). Recusa trocar o telefone de uma conta que o vínculo já conferiu |
| `configuracao trocar-telefone --inquilino <id> --configuracao <apelido> --telefone <dígitos> [--com-efeito --mesma-conta]` | Troca o telefone declarado de uma Configuração de WhatsApp que **já o tem**, quando a conta é a **mesma** com outro número (a plataforma devolveu a conta e o histórico). **Ensaio por padrão**; efetivar exige `--com-efeito` **e** `--mesma-conta`. Recusa, com saída 2 e nada gravado, telefone inválido, Configuração desconhecida ou sem telefone, e telefone de outra Configuração do Inquilino (contando o nono dígito); o mesmo telefone sai 0 sem escrever. Mexe só no telefone: o vínculo, as Conversas e o Acervo não mudam, e o vínculo novo regrava os endereços da conta. Sem `desfazer`: volta-se rodando de novo com o número anterior. Local, o modo rede recusa |
| `configuracao listar --inquilino <id>` | Lista as Configurações; as de WhatsApp mostram `telefone`, `jid` e `lid` (`(nao declarado)` / `(nao conferido)` até existirem) |
| `identidade preencher-push-name --inquilino <id> --material <caminho> --configuracao <apelido> [--conta pessoal\|business] [--instante-do-material <data>, obrigatório com efeito] [--com-efeito --confirmo --copia-feita] [--json]` | Grava o nome que a pessoa escolheu para si, lido do backup do iPhone, nos Identificadores que o Acervo já conhece. Ensaio por padrão: conta, mostra a proporção de endereços do Material que o Acervo conhece e como tirar a cópia. Operação irreversível (nome não se apaga): a volta é restaurar a cópia consistente do Acervo feita antes |
| `importar --inquilino <id> --fonte whatsapp --material <caminho> --configuracao <apelido> [--conta pessoal\|business] [--reprocessar]` | Importa o backup do WhatsApp (grava também os nomes de perfil do backup, com o instante dele) |
| `importar --inquilino <id> --fonte instagram --material <caminho> --titular <nome> --configuracao <apelido>` | Importa o export do Instagram |
| `importar --inquilino <id> --fonte contatos --material <arquivo.vcf> [--configuracao <apelido>] [--reprocessar]` | Importa o catálogo de contatos (vCard) |
| `entrada declarar --inquilino <id> --fonte <nome> --configuracao <apelido> --pasta <caminho> --natureza completo\|parcial [--titular-na-fonte <nome>]` | Declara uma **Pasta de Entrada** (só Fontes que a varredura lê) |
| `entrada listar --inquilino <id>` | Lista as Pastas de Entrada |
| `material listar --inquilino <id>` | Lista os Materiais já importados |
| `material varrer --inquilino <id> [--configuracao <apelido>]` | Varre as Pastas de Entrada e importa o que chegou. **Nada o chama sozinho**: o gatilho (um timer) é de quem instala |
| `material intervalo --inquilino <id> [--configuracao <apelido>] [--fonte <nome>] --dias <n>` | Declara de quantos em quantos dias se espera um Material novo. **Sem `--fonte` assume `whatsapp`** e, se o apelido não existe nessa Fonte, cria a Configuração (#1287): passe `--fonte` para Instagram e contatos |
| `material atraso --inquilino <id>` | Mostra o atraso do Material em relação ao intervalo declarado |

O mesmo telefone não pode pertencer a duas Configurações de WhatsApp do mesmo Inquilino, e o celular
brasileiro com e sem o nono dígito conta como o mesmo telefone.

## Ouvinte (WhatsApp ao vivo)

| comando | o que faz |
|---|---|
| `ouvir --inquilino <id> --conta <nome> --configuracao <apelido> [--numero <so digitos>]` | O ouvinte: recebe do WhatsApp e grava. **Um processo por conta**; roda como serviço (`malote-ouvinte@<conta>`). Sem `--configuracao` sai 2. No **primeiro pareamento**, `--numero` (só dígitos, com o código do país) é obrigatório para receber o código. Saídas: `0` parada pedida, `1` vínculo invalidado ou falha local de subida (Inquilino desconhecido, não consegui conectar), `2` configuração errada ou vínculo de outra conta, `70` exceção que a biblioteca deixou escapar (o unit reinicia) |
| `ouvinte estado --conta <nome> [--json]` | O instante do último evento recebido, lido de um arquivo, **sem abrir o Acervo**. Conta sem evento registrado sai 1, também com `--json`. É o que a vigilância de silêncio lê; a saída padrão é contrato com ela. O `--json` traz `conta`, `ultimoEvento`, `derramados`, `lotes`, `correspondencia`, `ultimoRetrato` e `pulos`, e também `descartes`: a série diária, por tipo, do que a recepção não gravou como Mensagem (últimos 30 dias, só tipos e números, nunca conteúdo) e `guarda`: quantos eventos (`eventos`) e quantos bytes (`bytes`) a guarda do evento cru ocupa; e `instantesAdiantados`: a série diária, só em números, das Mensagens gravadas apenas por causa da tolerância de relógio da recepção (até 5 s à frente do relógio local; últimos 30 dias); e `ultimoSinalDaConexao`: o instante do último frame que a Conexão recebeu do WhatsApp (ISO), ou `null` quando o sinal está indisponível. Anda mesmo em conta sem Mensagem; é gravado no máximo a cada 15 s; e `pendentes`: o estado dos Pendentes da Plataforma da última Conexão (#1151), só tipos e números: `socketCriadoEm` (que identifica a Conexão: as linhas de resumo do registro levam o mesmo valor em `conexao=`), `abertoEm`, `atualizadoEm` (instantes em milissegundos), `anunciados` (total e por tipo, ou `null` se a Conexão não teve anúncio), `recebidos` por tipo, `falhasDeDecifra` (`null` se a biblioteca não deixou observar), `pedidos`, `nosPorPedido`, `liberadoEm`, `fimDeclaradoEm` e `desfecho` (`em-andamento`, `fim-natural`, `recolheu`, `sem-resposta`, `teto`, `prazo`, `falha-de-envio` ou `encerrou-antes`). `null` é indisponível (arquivo ausente, ilegível ou fora do contrato), nunca "sem pendentes". `em-andamento` com `atualizadoEm` velho e `ultimoSinalDaConexao` parado é processo morto, não Pendentes presos; `teto`, `prazo` e `sem-resposta` não provam entrega, e o aviso de fim que chega depois deles corrige o desfecho para `recolheu`. Não reusa `lotes`, que é do Derrame; e `reenvios` (#1420): os Pedidos de reenvio que a plataforma fez ao ouvinte, como série por dia UTC acumulada entre Conexões e reinícios (últimos 30 dias), só tipos e números. Traz `desde` (o instante ISO em que o malote começou a contar) e `dias`, e em cada dia: `pedidos` (um por identificador pedido), `achadosNaMemoria`, `achadosNoAcervo`, `naoAchados`, `erros`, `enderecoDiferente` (o endereço do recibo difere do do envio; só a contagem), `reciboFalhou` (recibos cujo reenvio a biblioteca registrou como falho, também sem achado) e `recusadosPorLimite` e `recusadosNaoPropria` (recibos que a biblioteca recusou). "Achado" não é "reenviado". `null` é indisponível (arquivo ausente, ilegível, sem `desde` ou fora do contrato), nunca "nenhum pedido": `desde` presente e dia ausente é "nenhum pedido". A gravação é estrangulada (uma a cada 5 s) e feita ao parar, então um `kill` perde no máximo 5 s de contagem; e `decifra` (#1537): as falhas de decifra por dia UTC da primeira falha, só números e tipos. Traz `desde`, `falhasDeRegistro`, `linhasInvalidas`, `vencidasSemReconferencia`, `textosDaCausaOutra` (os 10 textos mais frequentes da causa `outra`) e `dias`; cada dia tem `total`, `porDirecao` (`recebida`, `enviada`), `porTipo` (`grupo`, `direta-opaca`, `direta-telefone`, `status-e-outros`) e `porCausa`, todos em contagens por situação (`jaGravada`, `recuperada`, `perdida`, `incerta`, `aberta`), mais `perdaRecebida` e `perdaEnviadaPorOutroAparelho`. Lido só dos arquivos, sem abrir o Acervo. `null` é indisponível, com o motivo em `decifraIndisponivel`, nunca "nenhuma falha" |
| `ouvinte reprocessar --inquilino <id> --conta <nome> --configuracao <apelido>` | Grava o que caiu no derrame (Acervo ocupado), edição de Mensagem incluída (a saída diz quantas edições entraram). **Recusa com o ouvinte no ar** |
| `ouvinte reprocessar-descartados --inquilino <id> --conta <nome> --configuracao <apelido>` | Reprocessa o evento cru que a recepção guardou por não gravá-lo como Mensagem. **Recusa com o ouvinte no ar.** Sai da guarda o que passou a ser gravado e o que passou a ser ruído (a saída diz quantos foram gravados, mantidos e retirados, e quantas edições de Mensagem entraram); fica o que ainda é descartado |

## Envio de mensagem

| comando | o que faz |
|---|---|
| `enviar --inquilino <id> --configuracao <apelido> (--para <endereco> \| --conversa <id>) (--texto <t> \| --imagem <caminho> \| --documento <caminho>)` | Solicita um Envio, pelo disco. `--imagem` e `--documento` aceitam `--texto` como legenda. A conta (`--configuracao`) é sempre explícita. `--conversa` envia à Conversa pelo id; na direta, a conta tem de ser a dona dela (código 2 se não), e Conversa inexistente, feed de status e lista de transmissão também saem 2. A saída diz a conta e a Conversa |
| `envio estado --inquilino <id> [--json]` | A contagem de Envios por estado |
| `envio reprocessar --inquilino <id> [--json]` | Volta Envios com falha para pendente. **Só local** |

O ouvinte processa a fila de Envios. O mesmo `enviar` e `envio estado`, sem `--inquilino` e com
`MALOTE_SERVIDOR`, pedem **por rede** (veja o modo cliente).

## Mídia, retenção e transcrição

| comando | o que faz |
|---|---|
| `midia trazer --inquilino <id> --material <caminho> [--conta pessoal\|business]` | Traz para o Destino de Mídia os arquivos de um backup do aparelho |
| `midia reprocessar --inquilino <id>` | Tenta de novo os Anexos recebidos ao vivo que falharam ao baixar, **dentro do recorte** que você dá, da Mensagem mais antiga para a mais nova. **Sem recorte e sem `--tudo` recusa** (sai 2) e diz quantos Anexos tentaria. `--ensaio` só conta (candidatos, elegíveis, por tipo e por dia em UTC), sem baixar nem escrever, e funciona sem Destino de Mídia. Recortes, que combinam por E: `--desde D` e `--ate D` (`AAAA-MM-DD` em UTC, inclusivos, sobre o instante da Mensagem), `--tipo image\|video\|audio\|document\|sticker\|other` (ou `imagem`, `documento`), `--mensagem <id>` e `--limite <n>`, que conta **tentativas** (as que falham também) e nunca é gasto por Anexo que não é de recepção ao vivo. `--tudo` só dispensa a exigência de recorte: com um recorte junto, vale o recorte, e sem ele tenta todos os elegíveis. A saída diz quantos elegíveis ficaram de fora pelo limite. O comando não registra Operação e não se desfaz: o arquivo baixado fica no Destino |
| `midia extrair-duracao --inquilino <id> [--json]` | Extrai a duração dos Anexos do Conteúdo Bruto já gravado |
| `midia extrair-imagem-de-modelo --inquilino <id> [--com-efeito --confirmo] [--json]` | Cria o Anexo `nunca-obtido` da imagem do cabeçalho das Mensagens de modelo de conta comercial já gravadas (ensaio por padrão; uma Operação por lote, que `desfazer` remove enquanto o Anexo não foi baixado). Só conta no relatório. Para baixar, `midia reprocessar --mensagem` |
| `legenda extrair --inquilino <id> [--limite <n>] [--tamanho-do-lote <n>] [--com-efeito --confirmo] [--json]` | Grava como **texto da Mensagem** a legenda de foto, de vídeo e de documento das Mensagens já gravadas, a partir do Conteúdo Bruto (ao vivo) e do registro de mídia do Anexo (backup do iPhone, só imagem e vídeo). **Ensaio por padrão**; só alcança Mensagem sem texto e nunca sobrescreve. Em lotes (padrão 500, uma transação por lote), com o ouvinte no ar. **Recusa, com saída 1 e nada gravado, quando o índice de busca por texto já está defasado**, e também quando o Acervo está ocupado (repita). Uma Operação com um efeito por Mensagem, que `operacao desfazer` reverte; falha no meio de um lote deixa a Operação aberta, e repetir cria uma segunda. Relatório só com contagens, nunca o texto. Local: o modo rede recusa |
| `citacao extrair --inquilino <id> [--desde <data>] [--ate <data>] [--limite <n>] [--com-efeito --confirmo] [--json]` | Preenche a Citação das Mensagens já gravadas que respondem a outra, a partir do Conteúdo Bruto (id da citada, autor e direção). Ensaio por padrão: conta as que citam, quantas têm a citada no Acervo e quantas ficam só pelo id externo, sem escrever nada. `--desde`, `--ate` (inclusivos) e `--limite` (inteiro maior que zero; outro valor sai com código 2) recortam a passada. A leitura roda fora da transação, em páginas por posição física; a gravação é **uma Operação só, numa transação**, com um efeito por Mensagem, e `desfazer` devolve as colunas a nulo: num Acervo grande com o ouvinte no ar, grave em fatias (`--desde`/`--ate`/`--limite`) para a transação ficar curta, e cada fatia tem o seu `desfazer`. O ensaio conta a parte, em `semContexto`, as Mensagens de WhatsApp com Conteúdo Bruto e sem o contexto de citação (importação de backup, ou que não citam), que o comando ignora. A conta própria é a da Configuração dona da Conversa direta; na coletiva só vale quando o Inquilino tem **uma** conta com endereço conhecido (com duas, a direção da citada que o Acervo não tem fica nula). O `desfazer` não remove os Identificadores que o comando criou |
| `contato-compartilhado extrair --inquilino <id> [--com-efeito --confirmo] [--json]` | Preenche os contatos enviados dentro de Mensagens já gravadas, a partir do Conteúdo Bruto. Ensaio por padrão; `desfazer` remove o que criou |
| `retencao definir --inquilino <id> [--mais-velho-que-dias <n>] [--maior-que-mb <n>] [--tipos video,audio]` | Define a Política de Retenção. Não há como removê-la, só sobrescrever |
| `retencao ver --inquilino <id>` | Mostra a Política |
| `retencao aplicar --inquilino <id> [--com-efeito --confirmo]` | Descarta os arquivos que a Política alcança. **Sem volta** |
| `transcricao estado --inquilino <id> [--json]` | Contagem por estado, e se o motor está configurado |
| `transcricao reprocessar --inquilino <id>` | Volta as falhas para pendente |
| `transcricao incluir-estoque --inquilino <id> --limite <n> [--json]` | Promove o estoque `fora-de-escopo` para a fila, **em lote controlado** |
| `transcricao solicitar --anexo <id> --inquilino <id>` | Prioriza **um** Anexo na fila |

A transcrição roda dentro do `malote servir` e usa binários de sistema declarados por variável de
ambiente: `MALOTE_WHISPER_BINARIO`, `MALOTE_WHISPER_MODELO`, `MALOTE_FFMPEG_BINARIO`; opcionais
`MALOTE_TRANSCRICAO_IDIOMA`, `MALOTE_TRANSCRICAO_THREADS` e `MALOTE_TRANSCRICAO_INTERVALO_MS`.
Sem elas, a fila fica parada e o `servir` diz isso ao subir.

## Armazenamento remoto de mídia

O **Serviço de Armazenamento** sobe a mídia de um Inquilino para o Destino Remoto, verifica pelo hash de conteúdo (SHA-256, a Impressão de Anexo) e só então deixa a cópia local sair do disco. É um processo próprio (`malote armazenamento servir`), opcional: sem o `rclone` declarado (`MALOTE_RCLONE_BINARIO`) ele não sobe e o resto do produto não muda. O Inquilino precisa de Destino Remoto declarado (`inquilino destino-remoto`), e o remoto precisa entregar SHA-256 (o Google Drive entrega; sem hash, todo envio falha e nada é apagado). São comandos **locais**: com `MALOTE_SERVIDOR` configurado eles recusam.

| Comando | O que faz |
|---|---|
| `armazenamento servir` | O processo longo: uma passada completa por Inquilino a cada intervalo (`MALOTE_ARMAZENAMENTO_INTERVALO_MS`, padrão 60 s), até SIGTERM, que termina o arquivo em andamento e não começa outro. Sobe o vídeo primeiro, apaga no remoto o Anexo que a retenção descartou, apaga a cópia local (só com a trava liberada e depois da Janela) e confere uma amostra do que só existe no remoto. Só roda um: um arquivo de trava no estado (`armazenamento/servico.pid`) recusa a segunda instância. Abre o **canal local** do servidor e da transcrição (`armazenamento/servico.sock`, soquete Unix na pasta 0700, com permissão 0600) |
| `armazenamento passada --inquilino <id> [--grupo video\|resto\|todos] [--limite <n>] [--ensaio]` | Uma passada de envio, à mão. Sem `--grupo`, o vídeo e depois o resto. `--ensaio` conta o que subiria sem falar com o remoto e sem criar a base. **Recusa com o serviço no ar**, exceto `--ensaio` |
| `armazenamento apagar-local --inquilino <id>` | Uma passada de apagamento da cópia local: relê a trava a cada arquivo, reverifica o remoto antes de cada um e **mantém** a cópia local se o remoto não tem o arquivo inteiro ou se a Impressão de Anexo do Acervo mudou depois do envio. Com a trava fechada não examina nada. Tira **só o nome do malote**: arquivo que tem outro nome no disco (hardlink) só devolve os bytes quando o outro nome também sai. **Recusa com o serviço no ar** |
| `armazenamento conferir --inquilino <id> [--amostra <n>]` | Confere por amostra (padrão 50) que os arquivos que só existem no remoto continuam lá, inteiros, e registra o instante da conferência. Sai `1` se achar divergência. **Recusa com o serviço no ar** |
| `armazenamento reconstruir --inquilino <id> [--confirmo]` | Refaz a base da Localização do Anexo pela listagem do remoto, conferida contra o Acervo. Não toca no remoto nem no Acervo. **Recusa com a listagem do remoto vazia e a base cheia** (pasta-base trocada, remoto errado, credencial sem acesso): só com `--confirmo`. **Recusa com o serviço no ar**, porque apagaria a base por baixo dele |
| `armazenamento estado --inquilino <id> [--json]` | O que foi enviado, o que falta, falhas, duplicatas, divergências, cópias locais removidas, a verificação mais antiga que ainda tem cópia local, a divergência mais antiga, o instante da última conferência e a idade do pendente mais antigo. Só lê; não sobe o `rclone`. `pendentes` é uma aproximação (presentes menos enviados) |

O pedido de ir mais devagar do remoto (limite de cota da API) **não é falha de envio**: o serviço reduz o ritmo (metade das transferências, espera que dobra até 60 s) e o Anexo sobe na passada seguinte. O armazenamento esgotado do remoto, sim, é erro comum. A cópia remota que a retenção descartou vai para a **lixeira do remoto** quando ele a tem (no Google Drive, enquanto o `rclone` do Operador não desliga `drive-use-trash`).

**Leitura do que só existe no remoto.** O servidor de consulta e a transcrição pedem ao serviço, pelo canal local, os bytes de um Anexo cuja cópia local saiu; o pedido é por Inquilino e Anexo, nunca por caminho, e o serviço só entrega o que a Localização verificou: o Anexo tem de ser o mesmo (Impressão de Anexo e tamanho do Acervo), a Localização tem de ser do Destino Remoto de agora, e os bytes que o remoto devolve têm de ter o tamanho e o SHA-256 dela. Acima de 50 MiB (`MALOTE_ARMAZENAMENTO_MAXIMO_DA_ENTREGA_MB`) o serviço recusa. Até 4 entregas em voo; a quinta é recusada e o cliente tenta de novo. Com o serviço fora do ar, o Anexo que só existe no remoto fica **inacessível** (não "inexistente") até ele voltar. As consultas do relatório (`acervo relatar`, `operador espaco`) separam o que está em disco do que só existe no remoto, e a conferência do disco não acusa como perda o Anexo que tem Localização.

Variáveis do serviço, todas por instalação: `MALOTE_RCLONE_BINARIO` (obrigatória), `MALOTE_RCLONE_PORTA` (padrão 5599, só localhost), `MALOTE_ARMAZENAMENTO_INTERVALO_MS`, `MALOTE_ARMAZENAMENTO_CHECAGEM_A_CADA_MS` (padrão 6 h) e `MALOTE_ARMAZENAMENTO_AMOSTRA` (padrão 50) e `MALOTE_ARMAZENAMENTO_MAXIMO_DA_ENTREGA_MB` (padrão 50). O acesso ao remoto é do ambiente do `rclone`, não do produto. Sai `0` na parada pedida; `1` quando o `rclone` não sobe ou há veredito (envio com falha, divergência) e também numa exceção não tratada; `2` na invocação ou configuração errada, no modo rede, com outro serviço no ar e em `--limite`/`--amostra` que não sejam inteiros maiores que zero.

## O servidor de consulta

```bash
malote servir --porta <n> [--endereco <ip>] [--exposto] [--trabalhadores <n>] [--prazo <segundos>]
```

| flag | o que faz |
|---|---|
| `--porta <n>`\* | A porta |
| `--endereco <ip>` | Onde escutar. Padrão `127.0.0.1`. Qualquer outro endereço alcançável de fora é **recusado** sem `--exposto` |
| `--exposto` | Autoriza escutar fora do loopback. O produto **não termina TLS**: a exposição é de quem opera, atrás de um proxy com certificado |
| `--trabalhadores <n>` | Workers de leitura, de 1 a 16 (padrão 4) |
| `--prazo <segundos>` | Prazo de uma leitura, de 1 a 300 (padrão 25). Passou, `504` |

Como dimensionar, o que os `504`, `503` e `500` significam, a recusa de subir com código 1 e a parada em
etapas estão na seção 4.3 do [guia do host](../guias/host-continuo-ouvinte-e-api.md). A variável
`MALOTE_ENVIO_INTERVALO_MS` (padrão 5.000 ms) é do `ouvir`: o intervalo com que ele olha a fila de Envios.

## Acervo e identidade

| comando | o que faz |
|---|---|
| `acervo relatar --inquilino <id>` | O relatório do Acervo: por Fonte, tipo, natureza e idade, com a divergência entre banco e disco |
| `acervo migrar --inquilino <id>` | Sobe a forma do Acervo por passos, e diz o que fez. **O único caminho com as duas bases**; faça backup antes |
| `acervo recriar --inquilino <id> --confirmo [--descartar-localizacao]` | **Apaga** o Acervo e os arquivos do Inquilino; com Localização no Destino Remoto exige `--descartar-localizacao` |
| `pessoa listar --inquilino <id> [--incluir-absorvidas]` | Lista as Pessoas |
| `pessoa ver --inquilino <id> --pessoa <id>` | Mostra uma Pessoa |
| `pessoa propostas --inquilino <id> [--produtor telefone\|email\|nome\|multiplos-enderecos] [--limite <n>] [--json]` | Calcula Propostas de identidade a partir do catálogo |
| `pessoa propostas aplicar --inquilino <id> [--produtor <nome>] [--com-efeito --confirmo] [--json]` | Aplica as Propostas, em **uma** Operação |
| `pessoa vincular --inquilino <id> --identificador <id> (--pessoa <id> \| --nome <nome>)` | Vincula um Identificador a uma Pessoa, existente ou nova |
| `pessoa desvincular --inquilino <id> --identificador <id>` | Desfaz o vínculo |
| `pessoa mesclar --inquilino <id> --pessoa <id> --pessoa <id> [--mestre <id>]` | Mescla duas Pessoas: a absorvida **aponta** para a mestre e mantém tudo |
| `pessoa desfazer-mesclagem --inquilino <id> --pessoa <id>` | Desfaz a mesclagem |
| `pessoa conferir --inquilino <id>` | Detector de integridade da mesclagem. Sai 1 se achar Pessoa apontando para quem não é mestre |
| `pessoa remover-nomes-invalidos --inquilino <id> [--com-efeito --confirmo]` | Remove Atribuição de nome que repete o próprio endereço ou duplica outra por marca invisível. Ensaio por padrão. **O `desfazer` desta Operação não restaura os nomes** (#1283) |
| `pessoa promover-identificadores-nomeados --inquilino <id> [--limite <n>] [--com-efeito --confirmo]` | Promove a Pessoa os Identificadores sem Pessoa que já têm nome utilizável. Ensaio por padrão; escreve no Acervo. Nunca foi medido em campo |
| `pessoa precedencia --inquilino <id> [--origem <nome> --peso <n>] [--catalogo-preferido <apelido>]` | Ajusta a precedência entre as origens de nome, e qual catálogo é o preferido |
| `identidade aprender-formas-do-celular --inquilino <id> [--limite <n>] [--tamanho-do-lote <n>] [--com-efeito --confirmo] [--json]` | Aprende o par das duas formas do celular brasileiro (com e sem o 9) dos números já gravados, para `identificar` e `--remetente` alcançarem o número pelas duas. O ensaio relata, em contagens, os pares a criar, os números que não são celular, os já resolvidos, os conflitos e os canônicos de par LID respeitados (e, entre eles, os legados, que a reconciliação `identidade resolver-enderecos` completa); o `--json` traz também os números com as duas formas gravadas (sem par, decisão do operador) e as Conversas diretas duplicadas. Com efeito, uma Operação `por-efeito` que `operacao desfazer` reverte; o ouvinte pode seguir no ar |
| `identidade aprender-pares-da-conversa-direta --inquilino <id> [--limite <n>] [--tamanho-do-lote <n>] [--com-efeito --confirmo] [--json]` | Aprende, para as Conversas diretas por endereço opaco que já estão no Acervo, o endereço do número de quem fala, lido do campo que a plataforma manda com a Mensagem **recebida** (vale o mais recente; a enviada pela conta não o traz: quem só recebeu da conta fica sem par). Cria duas espécies de par: o da forma opaca e, quando falta, o das duas formas do número do celular. O ensaio relata as Conversas examinadas, as sem Mensagem recebida, as recebidas sem o campo, os pares da forma opaca já iguais e a criar, os das duas formas do número a criar, os conflitos (o Conteúdo Bruto traz mais de um endereço do número, o opaco já aponta para outro endereço do número ou já é o canônico de outro par, ou a outra forma do número aponta para outro endereço; todos ficam sem par), os endereços do número com as duas formas gravadas (ficam sem par) e as **Conversas partidas por Configuração** (`conversasOpacasQueCongelam`: toda Conversa opaca que deixa de receber; `conversasPartidas`: as que já têm a Conversa do endereço do número na mesma Configuração): depois do par, as Mensagens novas de quem fala vão para a Conversa do endereço do número, e a opaca fica com o que já tinha, também em outra Configuração do mesmo Inquilino. Com efeito, uma Operação `por-efeito` que só cria pares; `operacao desfazer` os remove, mas **não** impede o ouvinte de reaprender o par na Mensagem recebida seguinte, as Mensagens gravadas entretanto ficam na Conversa do endereço do número, e o que `identidade resolver-enderecos` repontar depois não volta. O ouvinte pode seguir no ar |
| `identidade unir-conversas-do-contato --inquilino <id> [--limite <n>] [--com-efeito --confirmo] [--json]` | Une a **Conversa partida** que o par da forma opaca deixou: para cada Conversa direta por endereço opaco com par já gravado, procura a Conversa do endereço do número **na mesma Configuração**, pelas duas formas do número. Com uma, **move** as Mensagens para ela e leva a marca de fixada que ela não tem; a opaca fica, vazia, com as Participações. Sem nenhuma (inclusive quando ela só existe em outra Configuração), **promove** a opaca: o endereço dela passa a ser o do número, e o Identificador desse endereço é registrado sem Pessoa e sem nome. Mais de uma Conversa do número na mesma Configuração (`alvo-ambiguo`) ou duas opacas para o mesmo número (`varias-opacas-para-o-numero`) é conflito, e nenhuma é tocada. O ensaio relata, no total e por Configuração, as Conversas e Mensagens a mover e a promover, os Identificadores a registrar, as promovidas que perdem o nome que a listagem mostra hoje, as marcas a levar e os conflitos (só ids de Conversa; nenhum endereço nem texto, também no `--json`). Com efeito, uma Operação `por-efeito` com uma transação curta por Conversa (o ouvinte pode seguir no ar; a Conversa do número criada no meio faz a promoção virar movimento); `operacao desfazer` devolve cada linha só enquanto o valor é o que a Operação gravou, e **não** devolve o que chegou depois. Nenhuma Chegada, Envio ou Conteúdo Bruto muda, e a opaca nunca é apagada |
| `identidade reapontar-identificadores-serializados --inquilino <id> [--limite <n>] [--com-efeito --confirmo] [--json]` | Reaponta as Transições de Participação dos Identificadores de WhatsApp cujo valor é o **objeto do participante serializado** (começa por `{`, o parâmetro do evento de entrada e saída que a recepção gravava até a porta de gravação existir) para o Identificador do endereço do objeto, e remove o serializado vazio. O destino é o canônico do par que o endereço opaco do objeto já tem; sem par e com telefone no objeto, aprende o par do endereço opaco para o telefone (e o par do nono dígito, se houver); sem telefone, o próprio endereço opaco. A Transição que repete o evento já gravado sob o destino é **fundida** (sai), nunca duplicada. Fica intocado, como achado: o valor ilegível, o Identificador que algo além de Transição referencia (Participação, nome, Mensagem, citação, Etiqueta, cartão, desvínculo, Pessoa; o `--json` traz a tabela) e o conflito de endereço. O ensaio só lê e relata contagens (nenhum endereço nem texto, também no `--json`), mais as Chegadas que citam os serializados, que a Operação **não** toca. Com efeito, uma Operação `por-efeito` com uma transação curta por Identificador (o ouvinte pode seguir no ar); `operacao desfazer` devolve cada linha só enquanto o valor é o que a Operação gravou e recria o Identificador removido com o mesmo id; **não** devolve o que chegou depois |
| `identidade resolver-enderecos --inquilino <id> [--com-efeito --confirmo] [--json]` | Resolve, no Acervo existente, os endereços na forma alternativa para a canônica. Reversível |
| `operacao listar --inquilino <id> --chave <valor>` | Lista as 50 Operações mais recentes da trilha (do Acervo e do Registro) |
| `operacao ver <id> --inquilino <id> --chave <valor>` | O efeito linha a linha de uma Operação |
| `operacao desfazer <id> --inquilino <id> --chave <valor> [--com-efeito --confirmo]` | Desfaz uma Operação. A do Registro (configuração) **não** se desfaz: redefine-se. Só se desfaz o que tem porta de restauração (ver #1283); a linha sem porta volta como recusada, e o resto segue |

## Consulta local

As mesmas consultas do modo cliente, lendo o Acervo direto, com `--inquilino <id>`:
`conversas`, `mensagens`, `anexos`, `exportar`, `buscar`, `pessoas`, `participantes`, `etiquetas`, `chegadas`, `identificar <valor>` e `detalhar`. Flags, formatos e o
significado de `--remetente` e `--autor` estão na [referência do modo cliente](comandos-modo-cliente.md); a
diferença é o `--inquilino` e o fato de **`malote midia <id>`** (os bytes do Anexo) só existir por rede:
local, o arquivo já está em disco, e o caminho vem no campo `caminho` de `mensagens --json`. A resposta de `buscar` traz `truncado`, e `ordem` aceita `recentes` (padrão) ou `cronologica`. O `autor` da Mensagem, o `endereco` e as `formas` de `participantes` (com `--endereco`) e o bloco `totais` de `identificar` saem iguais no modo local; `participantes` local não traz nome nem Pessoa (só o modo rede os acrescenta). Nas leituras locais que mostram nome, o nome real vence o bloco codificado, como no modo rede (ver a referência do modo cliente).

Além delas, só existem locais:

| comando | o que faz |
|---|---|
| `conversas sem-endereco --inquilino <id> [--limite <n>]` | Os endereços que **ainda não têm Pessoa**, do que mais cobre Mensagens para o que menos (Mensagens, Conversas, nome, Fonte, valor e id). É a lista de trabalho de quem vincula: o endereço do próprio Titular costuma vir primeiro |
| `chegadas aparar --inquilino <id> [--dias <n>] [--limite <n>] [--com-efeito --confirmo] [--json]` | Apara o Diário de Chegadas: remove as Chegadas mais antigas que a retenção (30 dias por padrão), até o limite por passada (5.000 por padrão), e sobe o Piso; nunca remove a de maior número. **Ensaio por padrão**; `--com-efeito --confirmo` aplica e grava uma Operação irreversível (só quando removeu algo). O ouvinte já apara sozinho, depois da subida e a cada hora; este comando é para o Inquilino sem ouvinte. Só local: por rede é recusado |
| `conversa presenca --inquilino <id> --conversa <id> --em <AAAA-MM-DD> [--endereco <valor>] [--json]` | Quem estava na Conversa numa data, dentro do Alcance declarado; cada linha traz `endereco` e `formas`, e `--endereco` restringe às formas desse endereço, por qualquer delas (como em `participantes`) |

## Códigos de saída

`0` deu certo; `1` erro; `2` invocação errada. Os códigos 3 a 7 são do modo cliente. A divisão entre `1` e `2` para
**flag obrigatória faltando** não é uniforme: sai `2` em `ouvinte`, `ouvir`, `servir`, `transcricao`, `midia reprocessar`,
`midia extrair-duracao`, `configuracao criar` e `definir-telefone`, `entrada`, `envio` e `enviar`; sai `1` (o erro cai no
tratamento geral) em `importar`, `pessoa`, `acervo`, `material`, `retencao`, `inquilino`, `operacao` e nas consultas
locais. Alguns `1` são **veredito, não erro**, o que importa a quem os pendura num agendador: `material atraso`
(alguma Configuração atrasada), `material varrer` (houve falha), `ouvinte estado` (sem evento registrado),
`ouvinte reprocessar` (lote parcial), `transcricao solicitar` (recusado) e `pessoa conferir` (achou violação).
