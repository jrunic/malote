---
id: 202608241253
projeto: malote
tipo: index
escopo: repo:malote
plataforma: "*"
status: ativo
descricao: Padrões técnicos canônicos e restrições do repo malote — carga default da sessão.
tags: [contexto, dev-skills, Node]
---

# CONTEXTO.md — malote

## Propósito

Arquivo local das conversas de uma pessoa — de plataformas diferentes — num formato que humano e agente consultam. Lê, guarda e cruza; não envia mensagem.

## Onde o trabalho acontece

**O trabalho de desenvolvimento acontece fora deste repositório**, nos documentos internos do autor.

| Artefato | Lar canônico |
|---|---|
| Roadmap de ciclos, spec, plano | fora deste repositório |
| Arquivo de apoio de tarefa, diário de sessão | fora deste repositório |
| Discussão de negócio | fora deste repositório |
| **Código, testes, migrations** | **este repositório** |
| **Documentação do produto** (Diátaxis) | **este repositório**, `docs/` |
| **ADR de contrato** | **este repositório**, `docs/decisoes/` |
| **Modelo de domínio** | **este repositório**, `docs/dominio/` |
| **README, CHANGELOG, GLOSSARIO, CONTEXTO** | **este repositório**, raiz |

**As skills leem esta seção** em vez de inferir por visibilidade. Repositório que não declara deixa a skill sem
informação, e sem informação ela erra.

## Agente padrão

**Tech** — agente responsável por este repositório. Outros agentes podem ler e contribuir;
mudança estrutural passa por ele.

## Stack

- **Linguagem:** TypeScript sobre Node, ESM, `strict: true`
- **Versão de Node:** piso declarado em `engines` (`>=22`). **Este repo não pina versão** — ver Decisões Locais Divergentes
- **Banco:** SQLite (um Acervo por Inquilino)
- **Deploy:** host próprio, 24/7 — ouvinte e API. Instalável por terceiros

## Padrões Técnicos

### Naming

Estilo pela convenção da comunidade TypeScript/Node; **vocabulário pelo `GLOSSARIO.md`**:

- **Arquivos:** kebab-case
- **Funções e variáveis:** camelCase
- **Tipos, classes e interfaces:** PascalCase
- **Constantes:** UPPER_SNAKE

**Termo de domínio no código é o termo do glossário, em pt-BR** — `Inquilino`, `Conversa`, `Mensagem`, `Anexo`, `Presenca`, `Acervo`. Não existe `Tenant`, `Conversation`, `Message` nem `Attachment` neste código: são sinônimos, e sinônimo é exatamente o que o glossário existe para impedir. A linguagem ubíqua vale no documento e no identificador, ou não é ubíqua.

Fora do domínio — verbos técnicos, utilitários, tipos de infraestrutura, nomes vindos de biblioteca — vale o inglês da comunidade. A fronteira é o glossário: se o termo está lá, é pt-BR.

Acento não entra em identificador: `Presenca`, `Participacao`, `Referencia`. A prosa mantém o acento.

### Linguagem

- **Nome do repo e do binário:** `malote` — ver Decisões Locais Divergentes
- **Identificadores no código:** termo de domínio em pt-BR pelo glossário; o resto em inglês — ver Naming
- **Comentários inline:** pt-BR
- **Documentação:** pt-BR
- **Commits:** tipo conventional em inglês (`feat:`, `fix:`...), descrição em pt-BR

### Segredos

- **Onde:** `.env` local, nunca commitado, com `.env.example` versionado.
- **Por quê não um cofre externo:** este é um produto instalado por terceiros. Quem instala não tem a infraestrutura de quem escreveu — o produto não pode depender dela.

### Bibliotecas

- **Política:** **requer ADR.** Repo público é superfície de supply chain; dependência nova entra com justificativa registrada em `docs/decisoes/`.
- **Atuais:** `baileys` (recepção ao vivo, só pelo portão de `conexao.ts`), `better-sqlite3` (SQLite) e `tsx` (runtime; ver Restrições). Desenvolvimento: eslint, prettier e TypeScript.

### Estrutura

```
CONTEXTO.md GLOSSARIO.md — contratos vivos (raiz)
docs/decisoes/  — ADRs locais
docs/dominio/   — modelo de domínio
docs/{tutoriais,guias,referencias,explicacoes}/ — quadrantes Diátaxis (ADR 20260620)
docs/explicacoes/invariantes-*.md — regras por subsistema, com motivo e medição

src/         — nucleo (agregados e portas), registro (instalação), adaptadores (Fontes), rede (servidor), cli (comandos)
tests/       — suíte (`node --test`); `ajuda/` guarda as fixtures
```

Roadmap, specs, planos e diários vivem fora deste repositório.

### Testes

- **Framework:** `node --test` com `tsx` — runner nativo, zero dependência extra
- **Pasta:** `tests/`, mais `*.test.ts` ao lado do código quando o teste é de unidade
- **`npm test` compila antes de rodar.** Ele encadeia `npm run typecheck` (`tsc -p tsconfig.check.json`, que cobre `src/` **e** `tests/`) com a suíte. Erro de tipo ou de sintaxe para a execução ali, e a suíte não chega a rodar. Medido em 30/08/2026 com o defeito histórico da crase em template literal de SQL: **9 linhas de saída e um `error TS1005` com linha e coluna**, contra 60 testes falhos e uma parede de pilhas repetidas antes
- **São dois `tsconfig` de propósito.** `tsconfig.json` é o BUILD — `rootDir: src`, emite `dist/`, e por isso não pode incluir `tests/`. `tsconfig.check.json` é a VERIFICAÇÃO, com `noEmit` e os dois diretórios. Ao acrescentar pasta de código, acrescentar nos dois

### Build/Run

- **Setup:** `npm install`
- **Testes:** `npm test`
- **Run:** `npm run dev`
- **Build:** `npm run build`

### Lint/Format

- **Lint:** `npm run lint` (eslint)
- **Format:** `npm run format` (prettier)
- **Nota:** o repo de origem não tinha linter. Num repo público, tem.

### CI e versão publicada

- **O portão é o CI**, não uma pessoa: `.github/workflows/ci.yml` roda `npm ci`,
  `npm test` e `npm run lint` em **Node 22, no Linux**, em pull request e em push
  para `main`. Linux porque a suíte só tinha sido exercitada em macOS, e este repo
  já teve suíte macOS-only cujo desfecho não foi vermelho — foi **vacuidade**.
- **Toda release marca tag `vX.Y.Z`** no commit publicado, e a entrada
  correspondente entra no `CHANGELOG.md` **antes** do merge. A tag é o que dá
  âncora ao changelog e o que permite a quem instala de fora dizer qual versão
  roda, ler o que mudou entre duas e relatar defeito. SHA de branch não serve:
  é ruído para quem não tem o repositório.
- **`malote --versao` lê o manifesto**, nunca uma constante — número repetido em
  dois lugares diverge em silêncio. Ele é despachado **antes** de abrir o
  Registro, de propósito: quem instala roda isso antes de existir instalação, e
  despachá-lo depois criaria a base e gravaria Operação para responder um número
  que não depende de nada disso. Há teste que mede o efeito no disco, e ele morre
  se a ordem for invertida.

## Leitura obrigatória antes de spec/plano

- `docs/arquitetura.md` — mapa estrutural
- `GLOSSARIO.md` — vocabulário do domínio (usar estes termos, nunca sinônimos)
- `docs/dominio/` — modelo formal dos contextos que o trabalho toca

## Restrições

- **Operação declarada `por-efeito` só se desfaz se `desfazerLinha` tem o CASO da tabela; sem ele o `desfazer` recusa a linha ("não tem porta de restauração").** Declarar a reversibilidade e relatar o efeito não a entregam: `extrair-duracao` está assim desde a #1103. O preenchimento do Contato Compartilhado (#1135) tem o caso, mais um teste que roda o `desfazer` e confere que cartões, valores e linha de busca saem. Ao criar comando que escreve, o teste de `desfazer` vem junto, ou a Operação se declara `irreversivel`. Hoje não cumprem: `pessoa remover-nomes-invalidos` (o `desfazer` volta recusado, sem restaurar os nomes) e mais seis Operações sem o caso (#1283).

Hard limits sempre relevantes durante a sessão. O motivo e a medição de cada regra por subsistema estão em `docs/explicacoes/` (ponteiros ao fim desta seção).

- **Runner de testes canônico:** `npm test`
- **Idioma da saída para humano:** pt-BR
- **Comentários inline:** pt-BR
- **Nome do repo e do binário:** `malote`, nome comercial próprio, sem prefixo de organização nem de ferramenta interna.
- **Nada neste repo nomeia pessoa real, cliente, agente, conta, host ou caminho de máquina do autor** — em código, fixture, comentário, exemplo e mensagem de commit. Dado de exemplo é sintético, e o nome do identificador de fixture descreve o **papel** (`LID_DA_CONTA`, `LID_DE_OUTRO_MEMBRO`), nunca quem é. Já passou numa revisão: um `LID_DA_<agente>` numa fixture e um comentário "na conta da <agente>", pegos antes do primeiro commit; ref empurrada é permanente
- **Nenhum caminho de arquivo do acervo contém dado pessoal** — invariante do agregado Anexo; foi defeito real no repo de origem
- **O núcleo não nomeia ferramenta.** `jid`, `lid`, `handle`, `resource_name`, `etag` são vocabulário de Adaptador e não aparecem em agregado do núcleo
- **Tudo é escopado a Inquilino.** Nenhuma consulta atravessa Inquilino — nem como opção, nem sob flag
- **Só `src/nucleo/` e `src/registro/` tocam em tabela.** Adaptador e CLI usam as portas; falta uma leitura, a porta nasce no núcleo, nunca um `db.prepare` no chamador. A dívida já voltou uma vez; a varredura que a pega atravessa quebra de linha (comando e motivo em [regras de código](docs/explicacoes/regras-de-codigo-teste-e-build.md)).
- **Adaptador preserva o registro original INTEIRO** (`bruto`: `SELECT *`, BLOB em base64, nulo omitido), sem escolher colunas. Exceção: participante de Conversa **direta**, que é derivado e nasce sem `bruto`.
- **O DDL de um passo de migração é fotografia congelada e nunca importa do schema fresco**; a base do piso também. Tabela ou coluna nova leva o passo junto: sem ele `tests/equivalencia-de-forma.test.ts` reprova, de propósito.
- **Endereço se grava na forma CANÔNICA, resolvida antes de escrever** (`resolverEndereco`, com o separador inteiro): a forma alternativa cria segunda identidade. Quem aprende correspondência aprende **antes** do laço que escreve.
- **`tsx` é dependência de RUNTIME; não mover de volta.** O produto roda da fonte (`node --import tsx`); `npm ci --omit=dev` sem ele deixa o host sem como executar (`build` sai 127). O portão do compilador é o `npm test`, que roda `tsc` antes da suíte.
- **Nenhum `process.exit(` direto em `src/`: quem encerra o processo é `cli/encerrar.ts`**, que espera stdout e stderr esvaziarem. `process.exit` logo depois de um `console.log` corta a saída em pipe (~64 KB), e só o agente, que lê por pipe, vê. Os testes que medem isso passam de ~1 MB de saída. Guarda: `tests/sem-exit-direto.test.ts`.
- **SQL se compila pela porta `preparar`, nunca por `db.prepare` direto:** statement compilado por chamada vaza memória que a coleta de lixo não alcança (~3,8 KB por compilação). `iterate`, `pluck`, `raw`, `expand` e `bind` pedem statement próprio. Guarda: `tests/sem-prepare-fora-da-porta.test.ts`.
- **Teste que abre servidor, socket ou timer fecha tudo num `finally`:** asserção que falha antes do `close` deixa o processo vivo e a suíte pendura.
- **Nenhum módulo de `src/nucleo` ou `src/registro` importa `src/adaptadores`** (quem compõe é `src/cli/`); guarda em `tests/fronteira-de-dependencia.test.ts`, inclusive para `import()` dinâmico.
- **O produto não promete confidencialidade contra o Operador da instalação** em nenhuma superfície: código, README, documentação ou mensagem de erro
- **Implementação que contradiz `docs/dominio/` ou `GLOSSARIO.md` atualiza o doc no mesmo commit;** divergência que vira decisão arquitetural ganha ADR própria em `docs/decisoes/`

**Regras por subsistema** (motivo e medição em `docs/explicacoes/`; leia antes de mexer no assunto). Entre parênteses, as mais perigosas de cada uma:

- [Recepção ao vivo, mídia e Envio](docs/explicacoes/invariantes-da-recepcao-e-do-ouvinte.md): a classificação de conteúdo é **medida, nunca deduzida**; o socket anuncia a versão **viva** do cliente do WhatsApp Web, nunca a constante embutida na biblioteca, que a plataforma aposenta e recusa com 405 (a busca que falha devolve a constante com `isLatest: false`, e isso não é versão viva; #1636); o socket fixa a apresentação do dispositivo (Chrome em Ubuntu) e o histórico completo desligado em vez de herdar o padrão da biblioteca, e a biblioteca sem o ajudante da apresentação é recusada por 2 (#1641); a saída default de `ouvinte estado` é contrato com quem vigia a instalação; trabalho de disco na subida do ouvinte pode travá-la; o código de saída do ouvinte é contrato com o supervisor (1 é vínculo invalidado ou falha local de subida e NÃO reinicia, 2 é configuração errada e NÃO reinicia, exceção que escapa da biblioteca sai por 70 e reinicia, #1173); o sinal de vida da Conexão é o frame do transporte (`ws`), estrangulado, e `null` é indisponível, nunca morta (#1162); o ouvinte atende o Pedido de reenvio só com a Mensagem de um Envio da Configuração (a Referência Externa gravada no Envio é o discriminador, nunca a direção `enviada`), em duas fontes, memória e Acervo, e conta cada pedido numa série por dia acumulada entre Conexões (#1420); o ouvinte recolhe os Pendentes da Plataforma a cada Conexão (libera o buffer e pede mais) e só o fim declarado pela plataforma prova que acabaram, com a superfície ausente deixando o módulo inerte (#1151); toda porta de escrita de fato exige `origemDaChegada` e grava a Chegada na mesma transação, com a origem de cada ponto de entrada fixada por `tests/chegada-pontos-de-entrada.test.ts`, e o ouvinte apara o Diário de Chegadas depois da subida, nunca nela (#1355); só a recepção ao vivo tolera relógio adiantado e grava o instante declarado (#1204); o aviso de metadados de grupo decide lendo e nunca reescreve o `bruto` de Conversa existente (#1160); a guarda de descartes vale em todo ponto de entrada de eventos (`tests/guarda-de-descartes-pontos-de-entrada.test.ts`); a importação recusa instante futuro, sem a tolerância de 5 s (`tests/importacao-sem-tolerancia.test.ts`); `midia reprocessar` recusa sem recorte e sem `--tudo` (#1248), e o endereço da mídia vence por tipo, não em 30 dias (figurinha e áudio ~15 dias, vídeo e documento menos de 21, imagem ~28).
- [Identidade, nome e catálogo](docs/explicacoes/invariantes-de-identidade-nome-e-catalogo.md): vazio conta como ausente (`??` não serve); o nono dígito brasileiro fica no adaptador; nome-sentinela de biblioteca não é nome; o par da forma opaca na Conversa direta só se aprende da Mensagem **recebida** (nunca `fromMe`), ao vivo só com par novo (o pré-filtro "o opaco ainda não resolve"), e o par congela a Conversa opaca; a união é uma Operação à parte, só na mesma Configuração, que move ou promove e nunca apaga a Conversa partida nem reescreve Chegada (#1439, #1440).
- [Rede e servidor](docs/explicacoes/invariantes-da-rede-e-do-servidor.md): o modo rede é fail-closed e a guarda morre antes de qualquer I/O; a leitura roda em worker, com prazo, e nunca escreve; o texto do usuário é texto, nunca sintaxe; `chegadas` é verbo solto, o Marcador expirado é 410 e saída 8 (distinto do uso errado), e a leitura com conteúdo é junção cortada em 1,5 MB (#1355); comando novo de leitura por rede é um verbo solto, porque a lista é por primeira palavra (#1203); o teto da listagem de Conversas (3 s e 2,0 MB) vale por página, de 500, e a ordem por criação desempata por id (#1202); só `src/cli/servir.ts` alcança `src/rede/` (`tests/fronteira-de-dependencia.test.ts`). O código ainda não recusa `ouvir`, `servir` e `midia reprocessar` no modo rede (#1284). A rota `midia` remota responde da thread principal (o worker é síncrono), com o prazo, a reserva de N−1 buscas por Inquilino e o abandono impostos ali, e só entrega depois de o Serviço de Armazenamento conferir tamanho e SHA-256 (`413`, `502` e `503` são distintos de `404`; ADR `20261112-rota-de-midia-remota-responde-da-thread-principal`); a trava de apagar a cópia local nasce **fechada**, a cópia só sai depois da Janela contada da **verificação** e com o remoto reverificado antes de cada apagamento, e apagar tira só o nome do malote (hardlink); só o portão (`motor-de-armazenamento.ts`) cria processo para o `rclone` e lê as variáveis dele; a senha do `rclone rcd` vai só por ambiente, nunca no `argv`.
- [Acervo, migração e trilha](docs/explicacoes/invariantes-do-acervo-migracao-e-trilha.md): passo que precisa de contexto declara `exigeContexto` e recusa sem ele; a trilha de uma migração se escreve depois dela; o Diário de Chegadas é só de acréscimo (`AUTOINCREMENT`, nunca o `rowid`), o Piso é o maior número removido, e a aparagem remove um prefixo e nunca a última Chegada (#1355); verificação contra alvo que se move usa contenção.
- [Ingestão por varredura](docs/explicacoes/invariantes-da-ingestao-por-varredura.md): a varredura invoca a importação em modo de reprocessamento; mover para `processados/` só depois do registro de conclusão.
- [Regras de código, teste e build](docs/explicacoes/regras-de-codigo-teste-e-build.md): o detalhe e as medições das regras de código acima.

## Decisões Herdadas (explícitas)

Repetidas aqui em vez de herdadas de configuração externa ao repositório — quem lê este arquivo tem o contrato inteiro:

- Kebab-case em caminhos de arquivo; comentários inline em pt-BR
- Nenhum comando git destrutivo sem confirmação explícita
- Camada genérica antes de caso específico: o núcleo nasce agnóstico de fonte, e cada Fonte entra como Adaptador
- Conhecimento destilado em `docs/`; restrições em `CONTEXTO.md`

## Decisões Locais Divergentes

- **Não pina versão de Node.** O contrato é **piso** (`engines: ">=22"`), não pinagem: produto instalado por terceiros não amarra a versão de quem o escreveu. O ambiente de desenvolvimento pode subir para 24 sem tocar neste repo.
- **Sem prefixo de organização no repo e no binário** — a audiência externa define a convenção.

## Service systemd

Repositório expõe services systemd. Convenções:

- **Ownership de .service units:** o script de serviço é mantido pelo repositório de infraestrutura de quem instala, não por este repo. Este repo declara o requisito.
- **Sudo passwordless** para `systemctl restart <unit>`: configurar em `/etc/sudoers.d/` com regra por unit.
- **Restart automático no upgrade:** se distribuído por um distribuidor automático, declarar
  `post_install: "restart:<unit1> <unit2> ..."` no entry do config.

## Estado Atual

- **Produção:** v0.56.0 (03/12/2026, tag `v0.56.0`, `production` em `a2cdc67`, PR #56, sem mudança de forma: Registro v9, Acervo v33): o ouvinte lê o par do endereço opaco pelos dois nomes do campo da biblioteca, com regra de direção, na Mensagem recebida, na agenda e no estoque, e `ouvinte estado --json` traz `parUtilizavel`; a apresentação do dispositivo e o histórico completo ficam fixos no socket, e a biblioteca sem o ajudante é recusada por 2 (#1641, ciclo 55, passo 1). Antes, v0.55.1 (01/12/2026, tag `v0.55.1`, `production` em `0039e67`, PR #55, sem mudança de forma: Registro v9, Acervo v33): o ouvinte anuncia a versão **viva** do cliente do WhatsApp Web, buscada na subida e a cada queda da Conexão (prazo de 8 s; a busca que falha não vira versão e a última versão viva boa nunca regride), porque a plataforma aposentou a constante embutida na biblioteca (`2.3000.1043857760`) e passou a recusar o login dela com 405, inclusive em vínculo já pareado: o ouvinte conectava, caía em segundos e não recebia, com o processo e o sinal da Conexão de pé (#1636, rodada 54). Antes, v0.55.0 (28/11/2026, tag `v0.55.0`, `production` em `d05f93d`, PR #54, sem mudança de forma: Registro v9, Acervo v33): a importação do backup do iPhone grava o nome de perfil (push name) como Atribuição de Nome `terceiro` com o instante do backup, e `identidade preencher-push-name` preenche o estoque dos Materiais já importados (ensaio por padrão; Operação irreversível; cópia do Acervo antes; `--instante-do-material` obrigatório com efeito) (#1628, ciclo 53). Antes, v0.52.0 (16/11/2026, tag `v0.52.0`, sem mudança de forma): o ouvinte deixa de se anunciar online (a biblioteca anuncia a conta como disponível a cada conexão; o socket nasce com o anúncio desligado). Antes, v0.51.1 (16/11/2026, tag `v0.51.1`, sem mudança de forma): o celular que o endereço opaco aponta ganha o par do nono dígito junto do Identificador (a recepção ao vivo e o reaponto deixavam o telefone com uma forma só e sem par). Antes, v0.51.0 (16/11/2026, tag `v0.51.0`, **Acervo v33**: um índice de `mensagens.citada_autor_id`): a Mensagem traz `autor`, `participantes` liga as formas do mesmo endereço (`endereco` e `formas`), `identificar` soma as formas (`totais`), o nome real vence o bloco codificado, o Identificador de WhatsApp só nasce pela porta que confere o endereço e `identidade reapontar-identificadores-serializados` limpa o estoque; o abridor que migra o Acervo espera o outro abridor até 120 s. Antes, v0.50.1 (14/11/2026, tag `v0.50.1`, sem mudança de forma): o Envio a um telefone vai ao endereço opaco (`@lid`) quando o Acervo conhece um só, porque o aparelho que migrou para o endereço opaco não decifra a mensagem cifrada para a sessão do telefone. Antes, v0.50.0 (13/11/2026, tag `v0.50.0`): o Inquilino pode guardar a mídia num remoto do `rclone` (Destino Remoto de Mídia, `inquilino destino-remoto`), o Serviço de Armazenamento (`malote armazenamento servir`, `passada`, `apagar-local`, `conferir`, `reconstruir`, `estado`) sobe e verifica a mídia, o servidor entrega o que só existe no remoto (`413`, `502`, `503`) e `malote indice-de-midia` monta um HTML por Conversa; **a forma do Registro sobe para v9 (sem volta)**, o Acervo segue v32. A v0.49.0 (10/11/2026) trouxe `identidade unir-conversas-do-contato`. As releases anteriores estão no `CHANGELOG.md`.
- **Suíte:** 2.954 testes (16/11/2026), 0 falhas e 1 pulado no CI (Linux, Node 22); lint limpo. **Numa máquina de desenvolvimento carregada, 5 testes de tempo falham** (`despachante` RESERVA e ABANDONO, `servidor-sem-bloqueio` ISOLAMENTO e EQUIDADE, `servir` HTTP com transcrição em andamento), **também numa cópia limpa da v0.49.0** (#1132): isolar e repetir, e comparar com a versão anterior antes de tratar como regressão. O teste de entrada da CLI (`cli-entrada`) descarta todo `MALOTE_*` herdado antes de lançar o filho: sem isso, a máquina com o modo rede configurado reprovava 3 testes que o CI nunca via.
- **O histórico de ciclos e releases** vive fora do repositório (documentos internos do autor); as releases estão no `CHANGELOG.md`.

## Pendências

- **Nomes de perfil do backup (#1628, v0.55.0).** A importação do backup do iPhone grava o nome de perfil como Atribuição `terceiro`, com o instante do backup. Para Material **já importado**, `identidade preencher-push-name` é Operação **irreversível** (nome não se apaga): rodar o ensaio, conferir a proporção de endereços reconhecidos (um Material de outra conta aparece baixo), tirar a cópia consistente do Acervo e passar `--instante-do-material` com a data do **backup**, não a de modificação do arquivo extraído (um pacote devolve a data da extração). O estoque dos três backups de 2026 foi preenchido em 28/11/2026. A busca por nome de Pessoa não vê nome de Identificador sem Pessoa; `identificar` vê.
- **Armazenamento remoto de mídia (#1489, v0.50.0): o estoque migra aos poucos e a trava de apagar segue fechada.** A migração de um Acervo grande é limitada pelo ritmo por arquivo (~1 arquivo/s com 4 transferências e 8 chamadas por segundo, medido), não só pelos bytes: arquivos grandes sobem a 7 a 9 MB/s e os pequenos (0,16 MB) a ~1 por segundo, então uma mídia de ~320 GB com ~250 mil arquivos leva dias. Só se libera a trava (`--apagar-local sim --confirmo`) depois de conferir uma amostra no remoto. **A CLI só aceita a Chave de Operador em `--chave <valor>`** (aparece no `argv` do processo por ~1 s). **O teste do prazo do servidor da rota remota só reprova por travamento** (falta uma asserção). Cinco testes de tempo falham fora do CI (ver Suíte).

- **Conversa partida (#1439; união pela #1440).** Quando o par da forma opaca é aprendido, a Conversa direta por endereço opaco deixa de receber e as Mensagens novas desse outro lado vão para a Conversa do número (a reentrega pode criar esta vazia); o par vale para o Inquilino inteiro. `identidade unir-conversas-do-contato` une as duas por Operação (ensaio por padrão): move as Mensagens quando a Conversa do número existe na mesma Configuração e promove a opaca quando não existe; a opaca vazia continua na listagem e as Chegadas antigas apontam para ela. O ambíguo das duas formas do número fica partido (conflito `alvo-ambiguo`). A promovida pode perder o nome mostrado até a Fonte entregar nome para o número. Quem a conta procura primeiro só ganha número quando responde. O aprendizado depende de a biblioteca seguir mandando o campo do companheiro, e o produto só o conta (`correspondencia.diretaComPar` em `ouvinte estado --json`): se o número cair a zero com Conversas diretas por endereço opaco recebendo, o aprendizado parou. **O campo é lido pelos dois nomes** (`senderPn`/`remoteJidAlt`, `participantPn`/`participantAlt`; a agenda por `jid`/`phoneNumber`) com regra de direção, e `ouvinte estado --json` traz `parUtilizavel` (par na direção certa) ao lado de `correspondencia`: a leitura certa do zero é `parUtilizavel` (#1641). **A agenda não tem contador**: se parar de aprender, nada acusa.
- **A recepção ao vivo descarta o que não está em `VIRAM_MENSAGEM` (#1159), mas conta e guarda o evento cru.** O descarte é contado por dia e por tipo (`ouvinte estado --json`, `descartes`), e o evento cru fica em `descartados.jsonl` por conta (modo 0600, teto de 50 MB, ~140 KB por dia medidos em 12 a 17/10/2026); `ouvinte reprocessar-descartados` o recupera e recusa com o ouvinte no ar, e quem o roda mede o Acervo **com o ouvinte já parado**, porque um ouvinte vivo grava Mensagens ao vivo até o stop. A lista de ruído (`MOTIVOS_DE_RUIDO`: só contado, nunca guardado) inclui o pai de álbum e deixa `REVOKE` de fora de propósito (52% dos eventos e 23% dos bytes medidos, e a única fonte para modelar a Mensagem apagada): **não mexa nela sem a medição por tipo.** A edição (cifrada e aberta) é Edição, agregado à parte, e a Mensagem não muda; a mensagem interativa e a de modelo viram Mensagem quando têm corpo de texto, e a imagem do cabeçalho do modelo é Anexo `nunca-obtido`; o envelope de mídia associada é Mensagem própria. Cópia consistente do Acervo com o serviço no ar é `VACUUM INTO` em leitura somente, nunca a API de backup (não termina com escritor vivo). Detalhe em `docs/explicacoes/invariantes-da-recepcao-e-do-ouvinte.md`.
- **Anexos duplicados (#1186): estoque limpo em 09/10/2026.** O Acervo do Titular tinha 561.606 Anexos de WhatsApp a mais em 104.098 Mensagens (65%), de uma conversão do acervo antigo repetida 6 vezes pela recepção, que não tinha idempotência de Anexo; a v0.34.0 fechou a lacuna e uma Ação Documentada removeu o estoque (870,7 mil para 310 mil Anexos). Medido depois, por fora: nenhuma Mensagem de WhatsApp com mais de um Anexo, áudio 1 para 1 (16.643), transcrições intactas (14.787, `fora-de-escopo`). **A estimativa de horas de transcrição do estoque foi feita sobre linhas duplicadas e precisa ser refeita antes de `transcricao incluir-estoque`.** Ficaram, de propósito, 53 Mensagens com cópia de arquivo idêntica em inode distinto (~183 MB). O backup pré-limpeza (5,8 GB) é a única cópia anterior e está no host de produção; recolhê-lo é decisão do Titular.
- **Metadados da coletiva (#1160, #1205).** Assunto e descrição são gravados ao vivo (`groups.upsert` e `groups.update`) e atualizados em coletiva existente; o aviso decide lendo e nunca reescreve o `bruto`. Ficam sem assunto as listas de transmissão e os grupos que a conta deixou, que a consulta ativa não alcança. A tabela de grupo do backup de iOS não tem coluna de descrição.
- **v0.33.0 (flags sem valor e `buscar`, #1136 e #1127) em produção.** Medido depois da publicação, por rede, contra o Acervo real: `buscar` de termo comum em `recentes` mediana 0,99 a 1,01 s contra 0,82 a 0,95 s em `cronologica` (7 execuções de cada, intercaladas; a diferença é de ~0,05 a 0,2 s, bem abaixo do teto de 2 vezes). Flag nova que não leva valor entra em `BANDEIRAS` (`src/cli/bandeiras.ts`): o teste de varredura reprova a que falta ali. Um teste (`varredura.test.ts`, `retencao aplicar sem Política`) é flake sob carga: não perseguir.
- **`--chave-em` só troca a chave em `enviar` e `envio estado`.** Em `conversas`, `mensagens` e as demais leituras ele é ignorado; consultar como outro Inquilino exige a variável de ambiente.
- **O sinal de silêncio do ouvinte não é o último evento de mensagem (#1162).** Conta quieta fica horas sem mensagem com o ouvinte saudável; o sinal de vida é `ultimoSinalDaConexao` em `ouvinte estado --json` (`null` é indisponível, nunca Conexão morta), e a saída default continua contrato com o watchdog.
- **Etiqueta: latência da primeira troca.** Uma troca em campo levou ~104 s entre o instante declarado e a aparição por rede; as seguintes, até ~3 s. Se voltar, comparar o `ultimo-evento` do ouvinte com o instante declarado antes de culpar o código.
- **Recepção: evento sem `remoteJid`** é lido fora do `try` por evento (`ao-vivo.ts`, contagem da correspondência). Não foi medido que a plataforma o entregue; se aparecer, a exceção sobe até o ouvinte, que sai por 70 e é reiniciado pelo unit, e a leitura deve ir para dentro do tratamento por evento. Se um erro que não é banco ocupado, no caminho ao vivo, reinicia o ouvinte em laço quando a plataforma reentrega o evento é o que a #1286 mede.
- **Sem prova de campo:** envio para **grupo**, imagem/documento **por rede** e a falha
  pós-envio (só teste, com erro injetado).
- **Staging órfão em `envios-pendentes/`** se o `ouvir` cair entre o envio e o
  eco: o mapa de bytes originados é de processo. O produto não detecta nem limpa;
  o guia de armazenamento diz que removê-lo à mão é seguro.
- **Três comandos de decisão do operador nunca rodaram contra o Acervo real:** `malote midia extrair-duracao`, `malote transcricao incluir-estoque` e `malote transcricao solicitar`. Rodar é ato explícito (escreve no Acervo); o backfill de duração do estoque (~270 h de áudio) custa ~195 h de CPU e nunca roda sem `--limite`.
- **#1089 sem medição de campo:** rodar `pessoa promover-identificadores-nomeados` em ensaio (sem `--com-efeito`) e comparar com os 11.043 brutos da spec (a maioria era lixo da #1101, que o filtro já recusa).
- **O bloco codificado no lugar do nome (#1101, #1137): a leitura o descarta quando há outro nome; o estoque fica.** O `titular` = bloco vencia o `terceiro` = nome real por rank; desde o #1137 `nomeEscolhido` recebe o predicado pela precedência (`comDescarteDeNome`, aplicado na rede e na CLI) e escolhe o nome real. Medido em 15/11/2026 nos quatro Acervos de produção: o nome mostrado muda em 279 Pessoas, 1.624 Identificadores sem Pessoa e 1.106 com Pessoa (leitura por Identificador). **Continuam mostrando o bloco** os 13.720 Identificadores sem Pessoa em que ele é a única Atribuição (nenhuma Pessoa). As Atribuições não se apagam: `removerNomesInvalidos` cobre só endereço-repetido e marca-duplicata, e limpar o estoque seria comando do lado do adaptador. 250 valores distintos com a forma levam dentro uma cadeia de texto (cara do nome do contato serializado): decodificá-la é trabalho novo.
- **Defeitos de código conhecidos, sem correção (verificação de 19/10/2026):** o contrato dos documentos vale e o código ainda não o cumpre em `desfazer` de sete Operações `por-efeito` (#1283), recusa do modo rede (#1284), código de saída 7 do cliente (#1285), `material intervalo` sem `--fonte` (#1287), retenção de `tentativas_de_chave` (#1288), modo dos arquivos do estado (#1289), fronteira do núcleo (#1291); a #1286 mede o laço do 70 e a #1292 reúne as ADRs que faltam.
- **Lote derramado (Acervo ocupado) perde a mídia:** `ouvinte reprocessar` não tem socket vivo nem `MidiaAoVivo`, e a referência pode ter expirado, então o Anexo fica `nunca-obtido`. Limite conhecido, não regressão; se aparecer, é trabalho novo.
- **`GLOSSARIO.md` e o modelo têm ~216 violações de MD013 pré-existentes** (30/08/2026). O gate é `npm run lint`, que não olha markdown: meça a linha de base antes de tratar `markdownlint-cli2` vermelho como regressão.
- **`anexos` sem restrição de unicidade:** no WhatsApp quem impede duplicata é `anexoJaExiste` (o bloco de Anexo roda antes do desvio por Mensagem existente); no Instagram, o `continue`. Ao mexer em importação, conferir os dois.
- **Participante de coletiva do Instagram sem nome na lista de sem-endereço:** o nome está em `nome-exibicao:<Nome>` e nunca virou Atribuição. Deliberado no ciclo 3; uniformizar são duas linhas no adaptador.
- **A impressão do Material do Instagram percorre a árvore inteira** (610 `stat` no material medido): barato hoje, cresce com o número de Conversas. Medir antes de aceitar material de alguns milhares.
- **O detector de integridade da mesclagem não tem chamador automático:** `malote pessoa conferir` (sai 1 ao achar Pessoa apontando para quem não é mestre) só roda à mão. Antes de assumir a estrela íntegra num Acervo antigo, rodá-lo; produtor novo de escrita em `pessoas` pede chamá-lo na abertura.
- **A Política de Retenção só se sobrescreve** (`retencao definir` faz upsert; não há `retencao remover`, e política sem critério é recusada de propósito). Remover seria comando novo, não relaxar a recusa.

## Referências

- [[docs/arquitetura.md]] — mapa estrutural do repo (mapa fino, isento — carga sob demanda)
- [[docs/explicacoes/visao-geral.md]] — o quê e por quê (quadrante explicação, carga sob demanda)
- [[docs/decisoes/]] — ADRs locais
- [[docs/explicacoes/]] — `invariantes-*.md` e `regras-de-codigo-teste-e-build.md`: regras por subsistema, com motivo e medição
- [[GLOSSARIO]] — vocabulário do domínio, `aprovado`
- [[docs/dominio/malote]] — modelo de domínio, `aprovado`
