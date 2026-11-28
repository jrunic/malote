---
id: 202608240950
projeto: malote
tipo: referencia
descricao: "Linguagem universal do malote — termos do arquivo multi-inquilino de conversas, com sinônimos a evitar"
status: aprovado
aprovado-em: 2026-10-06
escopo: repo:malote
plataforma: "*"
tags: [glossario, malote, linguagem-universal, ddd]
---

# Malote

Arquivo das conversas de uma pessoa, reunidas de plataformas diferentes num formato que humano e agente consultam. Uma instalação serve vários Inquilinos isolados. Este glossário fixa os termos do núcleo — nenhum deles nomeia uma plataforma.

## Vocabulário

### Isolamento

**Inquilino**:
Um mundo isolado dentro da instalação — normalmente uma pessoa, possivelmente uma organização — dono de exatamente um Acervo.
*Evitar*: tenant, mundo, conta, workspace, organização, perfil.

**Titular**:
A Pessoa a quem o Acervo de um Inquilino pertence. **Sempre do Inquilino** — nunca de uma
Fonte, nunca de um material.
*Evitar*: dono, owner, usuário principal, e **usar "titular" sozinho para o nome que a Fonte
dá ao Titular dentro do material** — esse é o *Nome do Titular na Fonte*, abaixo.

**Nome do Titular na Fonte**:
O nome pelo qual uma Fonte chama o Titular **dentro do material exportado** — no Instagram, o
nome de exibição que aparece na lista de participantes de cada conversa. É o que permite ao
Adaptador saber qual dos participantes é "eu". Vive na Configuração de Adaptador, porque
varia por conta: a mesma pessoa tem *Nome Civil* numa conta e *Apelido Público* em
outra. **Não é o Titular, não é o apelido da Configuração e não é o handle da plataforma** —
medido em 11/09/2026, o apelido da conta passado onde se espera este valor recusa
todas as conversas.
*Evitar*: titular, self, eu, me, dono da conta, handle.

**Configuração de Adaptador**:
Uma conta de plataforma que alimenta o Acervo de um Inquilino. Identificada por
`(Inquilino, Fonte, apelido)`, e **o apelido é informado por quem instala, nunca capturado do
material** — é ele que distingue duas contas da mesma Fonte (`contatos/google` e
`contatos/icloud`). Carrega também, quando a Fonte exige, o *Nome do Titular na Fonte*, a
*Pasta de Entrada* e a *Natureza do Material* — e, numa Configuração de WhatsApp, os
*Endereços da Conta*.
*Evitar*: conta, account, instância, credencial, e **handle** — que é exatamente o apelido, e
ter dois nomes para o mesmo campo foi o que gerou a dúvida de 11/09/2026.

**Endereços da Conta**:
Os endereços da própria conta que uma Configuração de Adaptador representa: o telefone, que o
humano **declara** ao cadastrá-la, e as duas formas que a Fonte entrega para ele — no WhatsApp, o
endereço do telefone e o endereço opaco que a plataforma usa em alguns eventos —, que o vínculo
**mostra** e que o produto grava sem o sufixo de dispositivo. O telefone declarado e o endereço que
a Fonte entrega podem diferir pelo nono dígito do celular brasileiro; são a mesma conta.
*Evitar*: número da conta, identidade da conta (é vocabulário do vínculo, não do produto).

**Correspondência de endereço**:
O par que diz que duas formas de endereço da mesma Fonte são um endereço só: a **forma alternativa**
aponta para a **forma canônica**, e o produto grava, consulta e filtra pela canônica. No WhatsApp há
duas espécies: o **par da forma opaca** (o endereço opaco que a plataforma usa em alguns eventos
aponta para o endereço do número) e o **par do celular brasileiro** (as duas formas do número, com e
sem o nono dígito). O par só se aprende do que a Fonte declara (o campo que a plataforma manda junto
do evento, a forma do número que o Acervo já guarda), nunca de nome, horário ou ordem; o canônico é
sempre a forma já resolvida, nunca uma forma que é ela mesma alternativa de outro par. Vale para o
**Inquilino inteiro**, em todas as Configurações. O primeiro par gravado vence: um segundo canônico
para a mesma forma alternativa é conflito e nunca é gravado (a recepção o conta na Conversa direta).
O par não une Conversas por si: a Conversa que nasceu na forma alternativa fica com o que já tinha,
e o que chega depois do par vai para a da forma canônica; a Conversa da forma alternativa que deixa
de receber é a **Conversa partida**, que só uma Operação própria une. Não decide quem é a
**Pessoa**: liga formas de endereço, não Identificadores a Pessoas.
*Evitar*: mapeamento, alias, de-para, sinônimo, lid-jid, "o telefone do LID".

**Família de formas** (de um Identificador):
As formas do mesmo endereço que a **Correspondência de endereço** liga a um Identificador gravado:
ele mesmo, a forma canônica e as alternativas dela, gravadas como Identificador ou só como
correspondência. É o que a leitura usa para reconhecer quem fala sob qualquer forma (o autor da
Mensagem, `participantes`, os totais de `identificar`). Sem par, a família é só o próprio endereço.
Não é a família de **Pessoas** da mesclagem, que reúne Pessoas mescladas; a família de formas não
liga Identificador a Pessoa nem os funde.

**Conversa partida**:
A Conversa direta da forma alternativa que deixou de receber quando o par da
**Correspondência de endereço** foi aprendido: o histórico de quem fala fica em duas Conversas da
mesma Configuração, a antiga e a da forma canônica. Só uma Operação própria a une, na mesma
Configuração e com o par já gravado. Se a Conversa da forma canônica existe, as Mensagens passam a
ela e a Conversa partida fica, vazia, com as Participações que tinha. Se não existe, a Conversa
partida **é promovida**: o endereço dela passa a ser a forma canônica, e o id, as Mensagens e as
Participações ficam. Mais de uma Conversa da forma canônica na mesma Configuração, ou duas Conversas
partidas da mesma forma canônica, é conflito, e nada se une. A união não reescreve Chegada, Envio
nem Conteúdo Bruto, e o `desfazer` dela não devolve o que chegou depois.
*Evitar*: Conversa duplicada, Conversa órfã, mesclagem de Conversas, merge.

**Destino de Mídia**:
Onde os arquivos de Anexo de um Inquilino ficam — um caminho de sistema de arquivos, configurado por Inquilino. Caminho montado por rede é atendido como qualquer outro. O transporte remoto não é um Destino de Mídia: é o **Destino Remoto**, que se acrescenta a ele.
*Evitar*: storage, bucket, pasta de mídia, backend, volume.

**Destino Remoto**:
Para onde o Serviço de Armazenamento sobe os arquivos de Anexo de um Inquilino: o nome de um remoto que o rclone do host resolve, a pasta-base, a Janela de Cópia Local, a trava de apagar a cópia local e o ritmo do envio. No máximo um por Inquilino; acréscimo ao Destino de Mídia, não substituto.
*Evitar*: nuvem, storage, bucket, backend, espelho.

**Serviço de Armazenamento**:
O processo à parte que sobe a mídia de um Inquilino para o Destino Remoto, verifica pelo hash de conteúdo e só então deixa a cópia local sair do disco. Só ele fala com o remoto e só ele escreve na Localização do Anexo.
*Evitar*: sincronizador, backup, uploader.

**Índice de Mídia**:
O HTML que lista as mídias de uma Conversa, com um link por mídia para o arquivo no Destino Remoto, rotulada `AAAAMMDD-NN-<conversa>`. Substitui o nome legível no arquivo, que o produto nunca usa. Tem dado pessoal (o nome da Conversa e os links) e só se monta no cliente.
*Evitar*: galeria, catálogo de arquivos.

**Janela de Cópia Local**:
Os dias que a cópia local de um Anexo fica no Destino de Mídia depois de verificada no Destino Remoto. Conta do instante da verificação. Distinta da **Política de Retenção**, que apaga Anexo por critério.
*Evitar*: retenção local, TTL, cache.

**Localização do Anexo**:
Onde o arquivo de um Anexo está no Destino Remoto e o que prova que está lá inteiro (caminho remoto, identificador no remoto, tamanho, Impressão de Anexo verificada, instante da verificação). Base própria do Serviço de Armazenamento, fora do Acervo, refazível por listagem.
*Evitar*: URL, link, endereço do arquivo, índice de arquivos.

**Chave de Acesso**:
Credencial que identifica e autoriza acesso por rede a exatamente um Inquilino.
*Evitar*: token, API key, senha, credencial.

**Chave de Operador**:
Credencial de quem administra a instalação, sem vínculo com Inquilino nenhum e sem alcance ao conteúdo dos Acervos.
*Evitar*: chave mestra, chave root, superchave, admin key.

**Operador**:
Quem administra a instalação — cria Inquilino, emite e revoga Chave de Acesso — autenticado por Chave de Operador.
*Evitar*: admin, root, sysadmin.

### Núcleo

**Acervo**:
O conjunto completo do que um Inquilino guarda — Conversas, Mensagens, Pessoas e Anexos.
*Evitar*: banco, base, brain, arquivo (no sentido de coleção).

**Conversa**:
Fio de Mensagens entre um conjunto de Pessoas.
*Evitar*: chat, thread, sala, grupo (grupo é uma Conversa com mais de duas Participações).

**Mensagem**:
Unidade de conteúdo enviada por uma Pessoa dentro de uma Conversa, num instante conhecido.
*Evitar*: msg, registro, evento.

**Direção da Mensagem**:
Se a Mensagem foi enviada pelo Titular ou recebida de outra Pessoa —
independente do autor estar resolvido. Gravada por cada Adaptador no momento
da escrita, nunca inferida depois pela ausência de autor.
*Evitar*: fromMe, direction, sentido, isFromMe.

**Legenda**:
O texto que a pessoa escreve junto de uma foto, de um vídeo ou de um documento. É o **texto da Mensagem** de mídia (o mesmo que a conversa e o texto estendido são para as outras), não um campo à parte: o texto nulo continua querendo dizer que a Mensagem não tem texto. A legenda de uma mensagem **citada** é da citada, nunca da Mensagem que a cita.
*Evitar*: caption, descrição da mídia.

**Participação**:
A presença de uma Pessoa numa Conversa, com início e fim quando a Fonte os informa, e com o instante em que o malote a observou.
*Evitar*: membro, participante (é o papel, não o vínculo), roster.

**Transição de Participação**:
Um evento datado, declarado pela Fonte, que afirma que alguém entrou ou saiu de uma Conversa. Nunca nasce da comparação entre dois retratos de participantes.
*Evitar*: evento de grupo, entrada/saída, movimentação, log de membros.

**Etiqueta de Participação**:
O texto que um Identificador passou a ter como etiqueta em uma Conversa coletiva, declarado pela Fonte como evento datado. A etiqueta corrente é a do evento de maior instante; remover é um evento de texto vazio. Não é Participação, não é Atribuição de Nome e nunca entra na precedência de nome.
*Evitar*: etiqueta de membro, rótulo, recado, label, cargo.

**Alcance**:
A janela de tempo em que uma Conversa tem evento declarado. Fora dela o produto não sabe — e Conversa sem evento algum não tem Alcance.
*Evitar*: cobertura, janela, período, range, histórico disponível.

**Pessoa**:
Quem conversa — uma só entidade, ainda que apareça em várias plataformas.
*Evitar*: contato, usuário, perfil, autor. (O **Contato Compartilhado** é outra coisa: um contato enviado numa Mensagem, que não é Pessoa.)

**Identificador**:
O endereço de uma Pessoa numa Fonte — número, apelido de perfil, e-mail, código interno da plataforma.
*Evitar*: jid, lid, handle, telefone, número. A palavra *endereço* é a do produto (`--para`, o campo `endereco` do detalhe da Conversa): o de uma Pessoa é o Identificador, e o de uma Conversa é a sua Referência Externa.

**Atribuição de Nome**:
Um nome vindo de uma origem, com data e Autoridade, pendurado num Identificador ou numa Pessoa.
Nome que apenas repete o próprio endereço não é Atribuição de Nome — a plataforma que preenche
o campo com o número de telefone não nomeou ninguém. O nome de perfil que o backup do iPhone traz (o que a pessoa
escolheu para si) entra como Atribuição de Autoridade `terceiro`, com o instante do backup, só no Identificador que
o Acervo já conhece. O preenchimento do estoque desses nomes é Operação irreversível por desenho: nome não se apaga.
*Evitar*: apelido, label, display name, alias.

**Autoridade da Atribuição**:
Quem afirmou o nome: `titular`, quando quem é dono da conta o cadastrou, e `terceiro`, quando o
dono do endereço o escolheu para si. Desempata **dentro da mesma Fonte**, como o Catálogo
Preferido, e pela mesma razão nunca atravessa Fontes. Declarada pelo Adaptador.
*Evitar*: confiança, peso, prioridade, fonte do nome.

**Marca do Titular**:
Uma afirmação do dono da conta sobre um objeto do Acervo, com tipo, procedência e data,
pendurada numa Mensagem ou numa Conversa. Tipos: `favorito` em Mensagem; `fixada`
em Conversa. É a única curadoria humana que as Fontes entregam.
*Evitar*: flag, estrela, star, pin, favorito do sistema.

**Retrato de Estado**:
O quadro completo de um estado que a plataforma reenvia de tempos em tempos na recepção
contínua — em oposição à **atualização**, que fala de um objeto só. Só o Retrato autoriza
concluir ausência; a atualização diz apenas que aquele objeto mudou. É a Natureza do Material
aplicada ao que chega ao vivo, e é o mesmo raciocínio que já separa o **retrato de
Participação** da **Transição**: quadro de um instante nunca é evento.
*Evitar*: sync, snapshot, carga inicial, full load.

**Mesclagem**:
O ato de declarar que duas Pessoas são a mesma. Não move nem copia nada: a absorvida passa a apontar para a mestre e mantém tudo que tinha.
*Evitar*: fusão, merge, unificação, deduplicação.

**Operação**:
Um ato de decisão registrado — o que se fez, quando, sobre qual Inquilino, e o efeito linha a linha. É a unidade da trilha: um comando grava uma Operação, ainda que escreva várias linhas.
*Evitar*: log, evento, transação, auditoria, ação.

**Linha de Efeito**:
O que uma Operação mudou, em uma de duas naturezas: a **diferença de valor** de um campo, ou a **referência** a uma trilha que já existe. Nunca as duas.
*Evitar*: diff, changeset, delta, patch.

**Trilha**:
O conjunto de Operações de uma base. São duas, uma por base: a do Acervo, com identidade e retenção, e a do Registro, com instalação e configuração. Nenhuma consulta atravessa Inquilino.
*Evitar*: log, histórico, auditoria, journal.

**Pessoa mestre**:
A Pessoa que representa uma família de Pessoas mescladas. Toda absorvida aponta direto para ela, em um salto; entre duas candidatas prevalece a que tem Identificador da Fonte de catálogo.
*Evitar*: sobrevivente, principal, canônica, primária.

**Absorvedor direto**:
Quem absorveu uma Pessoa **naquele ato**, gravado no momento da mesclagem e nunca reescrito — distinto da mestre, que é conclusão corrente e muda quando famílias se juntam.
*Evitar*: pai, origem, anterior.

**Procedência do Vínculo**:
Quem afirmou que um Identificador pertence a uma Pessoa — material, catálogo ou humano.
*Evitar*: origem, fonte, source (a **Fonte** é a plataforma), confiança, score.

**Anexo**:
Arquivo que acompanha uma Mensagem.
*Evitar*: mídia, attachment, blob, arquivo (isolado).

**Descritor**:
O que se sabe sobre um Anexo — tipo, tamanho, nome original, duração, impressão de conteúdo — independente de o arquivo estar em disco.
*Evitar*: metadados, header.

**Presença**:
O estado de um Anexo no Destino de Mídia: presente (no disco ou, depois de verificado, só no Destino Remoto), nunca obtido ou descartado.
*Evitar*: status, disponibilidade, existe.

**Transcrição**:
O texto que o malote extrai de um Anexo de áudio, por reconhecimento de fala local. Não julga
o conteúdo — resgata em texto o que foi dito, sem decidir o que importa. Aproximação de
modelo, nunca fac-símile: o Anexo continua sendo a fonte de verdade.
*Evitar*: transcript, subtítulo, resumo (resumo julga; transcrição não). A *legenda* de uma foto ou de um vídeo é outra coisa: ver **Legenda**.

**Metadados de Coletiva**:
Assunto, descrição e imagem de uma Conversa coletiva, com quem alterou e quando. A recepção ao vivo
os grava na criação do grupo e a cada troca; a remoção da descrição é um evento que a anula, e
ausência ou vazio nunca apagam o que está gravado.
*Evitar*: metadados de grupo, subject, tópico, nome do grupo.

**Envio**:
Um pedido para o malote falar pela conta de uma Configuração de Adaptador — o inverso de
Mensagem recebida. Fica `pendente` até o processo com a conexão viva o processar; termina
`enviado` (a Mensagem resultante chega pela recepção) ou `falhou` (reenfileirável). Garantia **ao menos uma
vez**: resultado indeterminado nunca é descartado em silêncio.
*Evitar*: mensagem a enviar, outbox, fila de saída, post, dispatch.

**Identificador de Envio**:
Gerado e gravado antes de qualquer tentativa de envio — pelo produto, ou fornecido pelo solicitante no pedido — é o que permite decidir "já saiu"
versus "falta tentar" sob a garantia ao menos uma vez, sem reenviar às cegas (reenviar às cegas é uma **nova tentativa**, com identificador novo; não é o **Pedido de reenvio**, que repete a mesma mensagem com o mesmo identificador).
*Evitar*: message id, token de idempotência, nonce.

**Conteúdo do Envio**:
O que um Envio carrega: texto, ou um Anexo (bytes mais Descritor) a enviar.
*Evitar*: payload, corpo, body.

**Destinatário do Envio**:
A Conversa para onde o Conteúdo do Envio vai — nasce no ato, pela mesma porta que a
recepção usa, quando ainda não existe.
*Evitar*: target, para, recipient.

### Fontes e integração

**Fonte**:
A plataforma de origem de uma Conversa ou de um Identificador.
*Evitar*: origem, provider, canal, source.

**Adaptador**:
O código que traduz uma Fonte para o núcleo e é dono das suas próprias estruturas de apoio.
*Evitar*: conector, importador, plugin, driver, integração.

**Referência Externa**:
O que amarra uma Conversa ou Mensagem ao que ela é lá fora. Na Mensagem e na Conversa coletiva, é o par Fonte mais identificador na origem. Na Conversa **direta**, entra também a Configuração de Adaptador: duas contas do Titular que falam com o mesmo endereço têm dois fios, e não um.
*Evitar*: id externo, chave natural, id original. O valor da Referência Externa de uma Conversa na Fonte é o **endereço** dela: é o que `enviar --para` aceita e o que o detalhe da Conversa coletiva traz no campo `endereco`.

**Conteúdo Bruto**:
O registro original que a Fonte entregou, guardado inteiro ao lado do que o núcleo modelou — Mensagem, Conversa, Participação e Anexo o carregam.
*Evitar*: payload, raw, json cru, dump.

**Estado de Sincronização**:
O que um Adaptador precisa lembrar entre execuções para retomar de onde parou.
*Evitar*: checkpoint, sync token, sync_state. A palavra *cursor* é de outro conceito, o **Cursor** da paginação.

**Material**:
Um lote exportado por uma Fonte, processado de uma vez. É a unidade que o Estado de Sincronização registra.
*Evitar*: export, dump, arquivo, backup, batch.

**Impressão de Material**:
A cadeia que identifica um Material pelo seu conteúdo, derivada de nome e tamanho dos arquivos — nunca do caminho, que muda de máquina, e sem abrir nenhum arquivo.
*Evitar*: hash, fingerprint, digest, checksum.

**Impressão de Anexo**:
A cadeia que identifica o conteúdo de **um arquivo**, calculada quando ele entra no Destino de Mídia.
*Evitar*: hash, fingerprint, digest, checksum.

As duas respondem *"é o mesmo?"* sobre coisas de tamanhos diferentes — um lote e um arquivo — e nenhuma substitui a outra. **Impressão** sozinha é ambígua a partir do ciclo 5: qualificar sempre.

**Pasta de Entrada**:
O diretório do disco local onde uma Configuração de Adaptador espera encontrar material novo.
O produto **consulta**; não busca, não baixa, não autentica. Como o material chega até ali
(Drive, e-mail, OneDrive, cópia à mão) varia por quem instala e **fica fora do produto** —
decisão do Titular em 11/09/2026. **O que já entrou sai da Pasta de Entrada para a subpasta
`processados/`**, e é essa mudança de lugar que responde *"já processei este arquivo?"* — não
uma assinatura, não um arquivo de controle. O que está na Pasta de Entrada é, por definição, o
que falta. **O produto nunca apaga** o que moveu; limpar `processados/` é decisão de quem
instala, fora do produto.
*Evitar*: watch folder, inbox, dropbox, fila.

**Natureza do Material**:
Se aquele material é **completo** — retrato inteiro da origem naquele instante — ou
**parcial**, trazendo só o que mudou. Declarada por Configuração de Adaptador, porque é
propriedade da Fonte e não do arquivo: o export do Instagram é parcial (medido em 26/08/2026)
e o vCard de um catálogo é completo. **É o que decide se ausência significa alguma coisa**:
em material completo, o que não veio sumiu na origem; em material parcial, o que não veio
apenas não mudou.
*Evitar*: full, incremental, delta, snapshot.

**Catálogo Preferido**:
A Configuração de catálogo de contatos que prevalece quando duas dão nomes diferentes ao mesmo
Identificador. É **desempate dentro da Fonte**, nunca passe livre: não faz nome de catálogo
vencer nome de origem mais alta. Declarado por Inquilino; sem declaração, o desempate é por
recência.
*Evitar*: catálogo mestre, catálogo principal, fonte da verdade.

**Marca de Ausência**:
O registro de que um Cartão de Contato deixou de aparecer no material completo daquela
Configuração. **Marca, nunca remove** — o registro continua disponível e a reconciliação é
ato humano, como mesclar. Só existe para material de Natureza completa.
*Evitar*: deleção, remoção, soft delete, tombstone, expiração.

**Cartão de Contato**:
Uma entrada do catálogo de contatos: um nome e os endereços que a pessoa guardou para alguém. **Pertence a exatamente uma Configuração de Adaptador** — sem isso, "o Google não tem mais esse número" é indistinguível de "o iCloud nunca teve". É o **laço** que diz que dois telefones são da mesma pessoa — a única Fonte que sabe isso.
*Evitar*: contato, vCard, card, registro. Não confundir com o **Contato Compartilhado**, que é o contato enviado dentro de uma Mensagem.

**Contato Compartilhado**:
O contato que alguém **envia dentro de uma Mensagem** (um, ou vários de uma vez, cada um com o seu cartão): um nome, uma organização e os telefones e e-mails do cartão. Pendura na Mensagem e é derivado do Conteúdo Bruto, que segue inteiro; a foto do cartão fica só no bruto. **Não é Pessoa, nem Identificador, nem Cartão de Contato do catálogo**: compartilhar um contato não afirma identidade, então ele nunca cria Pessoa nem vincula nada sozinho. A palavra *contato* volta aqui por ser o nome que a própria Fonte dá ao gesto de enviar; o que o distingue do Cartão de Contato é de onde vem (uma Mensagem, e não o catálogo) e a quem pertence (à Mensagem, e não a uma Configuração de Adaptador).
*Evitar*: vCard, card, Cartão de Contato. *Cartão* só nomeia o cartão que vem **dentro** da Mensagem (um Contato Compartilhado por cartão, e é o termo dos identificadores `CartaoCompartilhado` no código), nunca o Cartão de Contato do catálogo.

**Edição**:
O texto novo que alguém deu a uma Mensagem que já tinha enviado. **Pendura na Mensagem e a Mensagem não muda**: o texto e o Conteúdo Bruto dela seguem como foram gravados, e cada edição é um evento datado e imutável, com o texto novo, o instante da edição e se chegou cifrada ou aberta. A cifrada só se lê com o segredo que a Mensagem original guarda no Conteúdo Bruto; sem original, sem segredo ou sem texto reconhecível, a edição não é gravada e o evento continua guardado cru. Não é Mensagem nova: gravá-la como tal duplicaria o que já existe.
*Evitar*: versão (colide com a versão do Acervo e do produto), correção, alteração, revisão.

**Citação**:
O vínculo de uma Mensagem com a Mensagem a que ela **responde pelo recurso de citação** da Fonte. **Pendura na Mensagem e a citada não muda.** Guarda o id externo da citada (sempre), o vínculo com a Mensagem citada quando ela está no Acervo, o autor dela e a direção (enviada pela conta ou recebida). Registrar o autor da citada cria o Identificador se faltar, e **nunca** cria Participação, nome nem Pessoa: ninguém foi observado na Conversa só por ter sido citado. A edição, a reação, a revogação e o pai de álbum não são Citação. Derivada do Conteúdo Bruto, que segue inteiro.
*Evitar*: resposta (é o que o leitor faz, não o dado), reply, quote, thread.

**Ator**:
Quem ordenou uma Operação. Vocabulário fechado: `operador:<id>` e `acesso:<id>`, provados por credencial; `servico:<nome>`, declarado pelo deploy; e `local`, quando nenhuma credencial foi apresentada. É da sessão, não do comando. `indeterminado` é defeito, e `NULL` só nas Operações anteriores ao ciclo 11.
*Evitar*: usuário, executor, autor (que é o autor de uma Mensagem).

**Reversibilidade**:
A classe de uma Operação quanto a desfazer: `por-efeito` (o `desfazer` reverte linha a linha, pelas portas do núcleo), `por-delegacao` (existe uma trilha semântica própria, como a da Mesclagem, e a Operação a referencia) e `irreversivel`. É uma declaração: `por-efeito` só se cumpre se o `desfazer` tem a porta de restauração da tabela.
*Evitar*: undo, rollback.

**Chegada**:
O registro de que um fato entrou no Acervo, na ordem em que entrou: uma Mensagem, uma Edição, um Anexo que passou a ter o arquivo, uma Transição de Participação ou uma Etiqueta de Participação. Carrega o tipo, a **Origem da Chegada**, o instante de gravação e o do fato, a Conversa, o autor, a direção e o id do fato; **nunca o conteúdo**. Nasce na mesma transação do fato e só quando ele nasce: a reentrega não é Chegada. A única sem Conversa e sem origem é a `inicio-do-diario`, que marca o nascimento do Diário e nunca aparece numa leitura.
*Evitar*: evento (é o que a Fonte entrega, e o que a Edição e a Etiqueta já chamam assim), log, journal, feed, notificação, fila.

**Diário de Chegadas**:
O conjunto das Chegadas de um Acervo, só de acréscimo, com número de sequência que nunca se reaproveita, nem apagando linhas. Existe para quem acompanha o Acervo ler **por ordem de gravação**: a ordem de `ocorridaEm` deixa passar a entrega atrasada (Pendentes da Plataforma, importação, edição). Começa na migração para o Acervo v30; as Mensagens anteriores não geram Chegada. Guarda 30 dias e é aparado em lotes.
*Evitar*: Trilha (é a das Operações), histórico, journal, feed, fila.

**Marcador**:
O token opaco que a leitura do Diário devolve (`proximo`) e que o consumidor devolve em `--depois` para ler as Chegadas seguintes. Codifica a época do Diário e o número da última Chegada lida. É **válido** se for da época atual, maior ou igual ao Piso do Diário e menor ou igual à última Chegada gravada; fora disso é **expirado** (410, saída 8), e o consumidor pede o ponto de partida e recomeça dali. Malformado é erro de uso. Não é o Cursor.
*Evitar*: cursor (é a paginação de listagem, por tempo), offset, checkpoint, token de sincronização.

**Piso do Diário**:
O maior número de sequência já removido do Diário; nasce igual ao da Chegada inicial. Todo Marcador abaixo dele é expirado. A aparagem remove sempre um prefixo da ordem de gravação e nunca a Chegada de maior número, de modo que o ponto de partida sobrevive a um Diário parado.
*Evitar*: início, corte, retenção (esta é a política que decide o corte).

**Origem da Chegada**:
De onde o fato veio: `ao-vivo` (a recepção ao vivo, inclusive o que vem dos Pendentes da Plataforma e o Derrame que o próprio ouvinte drena), `importacao` (os importadores, a ingestão por varredura e o `trazer`) ou `reprocesso` (o `ouvinte reprocessar`, o reprocessamento de descartados, de mídia e de imagem de modelo). É declarada por quem chama a porta de escrita, nunca inferida. O atraso de uma Chegada se mede pelo instante de gravação menos o do fato; não existe origem "Pendentes".
*Evitar*: fonte (é a Fonte), canal.

**Cursor**:
O token opaco (`proximo`) que a resposta traz para pedir a página seguinte de uma listagem de Conversas, de Mensagens ou de Anexos: ordem fixa, com desempate por id. O consumidor o devolve em `--antes` e nunca o monta; cursor inválido é erro, nunca primeira página. Não é o **Estado de Sincronização**.
*Evitar*: offset, número de página.

**Detalhe da Conversa**:
A leitura de uma Conversa por inteiro (`detalhar`): identidade, natureza, nome do outro lado ou os Metadados de Coletiva, contagem de Mensagens e a primeira e a última. Id inexistente e id de outro Inquilino respondem igual.
*Evitar*: perfil, ficha.

**Guarda de Descartes**:
O arquivo, fora do Acervo, onde a recepção ao vivo guarda **cru** o evento que não grava como Mensagem e que não é ruído conhecido, com teto e rotação. Tem texto de conversa em claro e fica fora do backup. `ouvinte reprocessar-descartados` o lê. Não é o contador diário de descartes, que guarda só tipos e números.
*Evitar*: lixeira, dead letter, log de descartes.

**Proposta**:
A afirmação de que um conjunto de Identificadores é a mesma Pessoa, com a evidência que a sustenta. **É calculada a cada listagem, nunca armazenada** — por isso não existe Proposta obsoleta, e um par já resolvido simplesmente deixa de aparecer.
*Evitar*: sugestão, candidato, match, palpite, merge suggestion.

**Produtor de Proposta**:
A regra que gera Propostas de um tipo — por telefone, por nome ou por múltiplos endereços do mesmo Cartão de Contato. Cada Proposta declara qual a gerou, e a ordem entre eles é a força da evidência: telefone é endereço, nome é coincidência de texto.
*Evitar*: matcher, estratégia, heurística, regra.

**Aplicar**:
Transformar uma Proposta em Acervo: vincular os Identificadores soltos e mesclar as Pessoas distintas. É sempre ato explícito, e o ensaio sem efeito é o padrão.
*Evitar*: confirmar, aceitar, commitar, resolver.

**Derrame**:
Os eventos que a recepção ao vivo recebeu e **não conseguiu gravar** porque o Acervo estava ocupado, guardados crus fora dele até caberem. Não é perda nem recusa: é dívida visível, com prazo — a **Drenagem** a paga sozinha na primeira escrita bem-sucedida seguinte.
*Evitar*: fila, buffer, cache, dead letter (as três primeiras sugerem mecanismo permanente de vazão, e ele é excepcional; a última sugere que o dado não volta, e ele volta).

**Drenagem**:
O ato de gravar no Acervo o que está no Derrame, de volta pelas portas normais. Acontece sozinha depois de uma escrita que funcionou — o sucesso é o sinal de que a disputa passou —, e consome uma parte por vez, para não virar a própria disputa que causou o Derrame.
*Evitar*: flush, retry, replay, reprocessamento automático.

**Pendentes da Plataforma**:
O que a plataforma guardou para entregar ao ouvinte quando ele conecta: mensagens, recibos, notificações, status e chamadas. A plataforma os **anuncia** ao criar a Conexão e os entrega em partes que o ouvinte precisa pedir; só ela declara o **fim**. Não é o Derrame (o que o ouvinte recebeu e não conseguiu gravar) nem a Guarda de Descartes.
*Evitar*: fila offline, backlog, buffer, histórico.

**Recolher os Pendentes**:
O ato do ouvinte, a cada Conexão, de **liberar** o que já recebeu para a gravação e **pedir mais** Pendentes até a plataforma declarar o fim, com teto de pedidos, prazo e parada por falta de resposta. Cada Conexão termina com um **desfecho** (`fim-natural`, `recolheu`, `sem-resposta`, `teto`, `prazo`, `falha-de-envio` ou `encerrou-antes`); o aviso de fim que chega depois do teto, do prazo, da falta de resposta ou da falha de envio corrige o desfecho para `recolheu`. Só o fim declarado pela plataforma prova que os Pendentes acabaram.
*Evitar*: drenar e Drenagem (já é o ato de gravar o Derrame), esvaziar (o modelo diz "o Derrame esvaziado"), flush, replay.

**Pedido de Pendentes**:
O pedido que o ouvinte envia à plataforma para receber mais Pendentes, de 100 itens por vez. A biblioteca envia um só; o ouvinte envia os seguintes.
*Evitar*: lote (o lote é do Derrame; a parte que a plataforma entrega por pedido se diz "parte"), batch, retry.

**Pedido de reenvio**:
O pedido que a plataforma faz ao remetente quando o aparelho do destinatário não conseguiu decifrar uma mensagem: repete **a mesma mensagem, com o mesmo identificador**. O ouvinte o atende para o que o próprio malote enviou, por duas fontes em ordem: a **memória do envio** (a mensagem exatamente como a biblioteca a montou, por até 1 hora) e, depois de um reinício, o Acervo, ligado pela Referência Externa da Mensagem enviada que o Envio guarda. O que nenhuma das duas tem, e o que outro aparelho da conta enviou, é "indisponível". "Achada" não é "reenviada", e atender o pedido corrige a recuperação, não a causa de o aparelho não decifrar. Não é a **nova tentativa de Envio** (identificador novo, garantia ao menos uma vez) nem os **Pendentes da Plataforma** (o que a plataforma entrega ao ouvinte ao conectar).
*Evitar*: retry, replay, reenvio sozinho (ambíguo: ver **Identificador de Envio**).

### Espaço e retenção

**Política de Retenção**:
O conjunto de critérios que decide quais Anexos deixam de ocupar disco.
*Evitar*: limpeza, purge, expurgo, TTL, garbage collection.

**Descarte**:
A remoção do arquivo de um Anexo do disco, preservando o Descritor.
*Evitar*: deletar, apagar, remover (sugerem que o registro some, e ele não some).

## Relações

- Uma instalação hospeda N **Inquilinos**, isolados entre si.
- Um **Inquilino** tem exatamente 1 **Acervo**, 1 **Titular**, 1 **Destino de Mídia**, 0..1 **Destino Remoto**, N **Configurações de Adaptador** e N **Chaves de Acesso**.
- Uma **Chave de Acesso** autoriza exatamente 1 **Inquilino**; uma **Chave de Operador** não autoriza **Inquilino** nenhum.
- Uma instalação tem 1..N **Chaves de Operador**, e nunca zero.
- Um **Operador** administra N **Inquilinos** e nunca lê o conteúdo do Acervo deles.
- Um **Acervo** contém N **Conversas**, N **Pessoas** e N **Anexos**.
- Uma **Conversa** tem 1 **Referência Externa** e N **Mensagens**.
- Uma **Conversa** direta tem exatamente 2 **Participações**; uma **Conversa** coletiva tem 0..N — as que a **Fonte** informar.
- Uma **Conversa** coletiva tem exatamente 1 **Metadados de Coletiva**; conversa direta não tem.
- Uma **Participação** liga exatamente 1 **Pessoa** a exatamente 1 **Conversa**.
- Uma **Mensagem** pertence a exatamente 1 **Conversa** e tem 0..N **Anexos**.
- Uma **Mensagem** tem 0..1 **Identificador** como autor.
- Uma **Mensagem** tem 0..1 **Marca do Titular**, do tipo `favorito`.
- Uma **Conversa** tem 0..N **Marcas do Titular**, do tipo `fixada`, no máximo uma.
- Uma **Pessoa** tem 0..N **Identificadores**, possivelmente de **Fontes** diferentes.
- Um **Identificador** pertence a 0..1 **Pessoa** e a exatamente 1 **Fonte**.
- Uma **Correspondência de endereço** liga exatamente 1 forma alternativa a exatamente 1 forma canônica, numa **Fonte**, e vale para o **Inquilino** inteiro; uma forma alternativa tem no máximo 1 canônico.
- Um **Anexo** tem exatamente 1 **Descritor** e exatamente 1 **Presença**.
- Uma **Operação** tem 0..N **Linhas de Efeito** e aponta para 0..1 **Operação** que ela desfaz.
- Uma **Operação** é desfeita no máximo uma vez.
- Uma **Fonte** é servida por 1..N **Adaptadores**; cada **Adaptador** tem 1 **Estado de Sincronização** por conta.
- Uma **Política de Retenção** produz N **Descartes** sobre **Anexos**.
- Um **Envio** pertence a exatamente 1 **Configuração de Adaptador** e, quando concluído, é correlacionado pelo Identificador de Envio com a **Mensagem** que a recepção traz, e **guarda a Referência Externa dessa Mensagem** (a da última tentativa), que é o que diz que o malote a enviou.
- Um **Envio** tem exatamente 1 **Destinatário do Envio** (uma **Conversa**) e exatamente 1 **Conteúdo do Envio**.

## Diálogo de exemplo

> **Dev:** "Quando o usuário apaga a mídia antiga para liberar espaço, a **Mensagem** some da busca?"
>
> **Especialista de domínio:** "Não. O que sai do disco é o arquivo do **Anexo**. O **Descritor** fica, e a **Presença** passa a dizer *descartado*. A busca continua achando a **Mensagem** e mostra que ali houve um vídeo de 40 MB que não está mais guardado."
>
> **Dev:** "E se a pessoa aparece no WhatsApp e no Instagram? São duas **Pessoas**?"
>
> **Especialista:** "É uma **Pessoa** com dois **Identificadores**, um por **Fonte**. Enquanto ninguém vincula, são dois **Identificadores** sem **Pessoa** — o que é um estado válido, não um erro de importação."
>
> **Dev:** "A Leia tem duas contas de WhatsApp, uma pessoal e uma de trabalho. São dois **Inquilinos**?"
>
> **Especialista:** "Não. É um **Inquilino** com duas **Configurações de Adaptador**. A consulta dela atravessa as duas sem flag nenhuma. Dois **Inquilinos** seriam duas pessoas diferentes, e aí nada atravessa — nem com flag, nem com opção."
>
> **Dev:** "A **Chave de Operador** é uma **Chave de Acesso** com poder maior?"
>
> **Especialista:** "São coisas diferentes de propósito. **Chave de Acesso** sempre tem um **Inquilino**; **Chave de Operador** nunca tem. Se fossem a mesma coisa com um campo opcional, um defeito que apagasse esse campo viraria credencial de administração sem ninguém perceber."
>
> **Dev:** "Para entrar com o LinkedIn eu mexo em quê?"
>
> **Especialista:** "Escreve um **Adaptador**. Se você precisar alterar **Conversa**, **Mensagem** ou **Pessoa** para o LinkedIn caber, o desenho está errado."

## Ambiguidades sinalizadas

- **"grupo"** era ao mesmo tempo um tipo de **Conversa** e a coleção de participantes. Resolvido: grupo não é termo do núcleo. Existe **Conversa** — coletiva quando tem mais de duas **Participações** — e existe **Participação**.
- **"contato"** significava tanto a **Pessoa** quanto o registro vindo do catálogo externo. Resolvido: **Pessoa** é a entidade; o que o catálogo entrega é um conjunto de **Identificadores** e nomes, contribuído por um **Adaptador**.
- **"mídia"** era usado para o arquivo, para o registro do arquivo e para a pasta em disco. Resolvido: **Anexo** é a entidade, **Descritor** é o que se sabe sobre ele, e o arquivo é só o arquivo.
- **"apagar"** era usado para descarte de arquivo e para remoção de registro. Resolvido: **Descarte** afeta apenas o arquivo. Nenhuma operação do produto remove **Mensagem** ou **Conversa**.
- **"fonte"** aparecia como coluna marcando procedência e como a plataforma em si. Resolvido: **Fonte** é a plataforma; a marcação de procedência é a **Referência Externa**.
- **"procedência"** passou a ter dois usos. Resolvido: a marcação de onde veio a Conversa ou a Mensagem é a **Referência Externa**; quem afirmou o vínculo entre Identificador e Pessoa é a **Procedência do Vínculo**, sempre com o nome inteiro.
- **"nome"** era ao mesmo tempo o nome de uma pessoa e o nome que a plataforma dá a um endereço. Resolvido: os dois são **Atribuição de Nome**, e a âncora diz de quem é a afirmação — o material nomeia o **Identificador**, o humano nomeia a **Pessoa**.
- **"favorito"** era usado tanto para a Mensagem que o Titular marcou quanto para a Conversa que ele fixou no topo. São atos diferentes, em objetos diferentes: resolvidos como **Marca do Titular**, com o tipo dizendo qual — `favorito` só existe em Mensagem, `fixada` só em Conversa.
- **"o nome não veio"** era indistinguível de **"a plataforma mandou o número no lugar do nome"**. Resolvido pelo invariante que recusa nome que repete o próprio endereço: o que não nomeia ninguém não vira Atribuição.
- **"conta"** significava tanto o mundo isolado quanto a conta de plataforma. Resolvido: o mundo é **Inquilino**; a conta de plataforma é **Configuração de Adaptador**. Um **Inquilino** tem várias.
- **"local do arquivo"** confundia duas decisões distintas. Resolvido: o **Destino de Mídia** é onde a raiz fica e é do Inquilino; o layout dentro dela é do núcleo. Trocar um não mexe no outro.
- **"chave"** sozinha era ambígua entre a credencial de inquilino e a de administração. Resolvido: **Chave de Acesso** e **Chave de Operador** são agregados distintos, nunca o mesmo com um campo a mais.
- **"mundo"** e **"tenant"** foram usados na discussão para o mesmo conceito. Resolvido: o termo é **Inquilino** — escolha marcada para o gate.
