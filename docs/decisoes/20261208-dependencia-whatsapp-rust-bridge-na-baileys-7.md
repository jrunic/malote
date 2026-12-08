---
id: 202612081514
projeto: malote
tipo: decisao
status: aprovado
data: 2026-12-08
escopo: repo:malote
plataforma: "*"
dominios: [tecnologia]
descricao: ADR — o malote aceita o whatsapp-rust-bridge, dependência transitiva da Baileys 7, com versão exata, auditoria do pacote e a prova de equivalência como condições da troca de biblioteca
tags: [adr, decisao, dependencia, baileys]
---

# ADR — Dependência `whatsapp-rust-bridge` na Baileys 7

## Status

Aprovado — 2026-12-08. A decisão de aceitar o pacote foi tomada pelo Titular em 02/12/2026; esta ADR a registra com a auditoria que a sustenta.

## Contexto

O malote recebe do WhatsApp pela Baileys, `6.7.24`, a versão que a biblioteca marca como `legacy`. A `latest` é a `7.0.0`, e a linha 6.x não recebe mais evolução. A `7.0.0` troca três coisas que o malote lê: o nome do campo do par entre o endereço opaco e o telefone, o padrão do socket (apresentação do dispositivo e histórico completo) e a implementação de quatro funções criptográficas, que deixam de ser JavaScript e passam a vir de um pacote novo, o `whatsapp-rust-bridge`.

A política do repositório é que dependência nova entra com ADR. Este pacote não é dependência direta: chega por `baileys@7.0.0`. Mesmo assim ele entra na árvore instalada do produto, e o produto é instalado por terceiros.

O que o pacote é, medido na versão `0.5.4` (a que a `7.0.0` fixa):

- **Origem.** Rust compilado para WebAssembly, embutido em `dist/index.js` (2.040.511 bytes no total, 5 arquivos em `dist`). O repositório público do pacote é `github.com/jlucaso1/whatsapp-rust-bridge`; licença MIT; um único mantenedor.
- **Procedência.** O `npm audit signatures` valida a assinatura do registro (71 pacotes, nenhuma inválida), mas **não há atestação de proveniência** (SLSA) para este pacote, ao contrário da própria Baileys, da `libsignal` e da `lru-cache`. O build usa `bun` na máquina de quem publica, e nada prova que o `dist` publicado vem do código-fonte do repositório.
- **Versões.** `0.5.4` publicada em 08/05/2026; a `latest` do registro é `0.5.5` (14/05/2026); existe uma `0.6.0-alpha.44` (06/08/2026).
- **Instalação.** Sem `dependencies` e sem script de instalação (`install`, `postinstall`): só `build` e `prepublishOnly`, que não rodam em quem instala.
- **O que o WASM pode fazer.** Extraído do `dist/index.js` (721.354 bytes, formato válido), importa 99 funções, **todas** do arquivo de cola gerado pelo `wasm-bindgen`. A lista é de manipulação de objetos JavaScript, `Promise`, `queueMicrotask`, `console` (nível de log), `getRandomValues` e acessos a `globalThis`. **Nenhuma importação de arquivo, rede, processo ou módulo.** O arquivo de cola (JavaScript) não tem `fetch`, `require`, `child_process`, `eval` nem `import()` dinâmico; lê uma única variável de ambiente, `WHATSAPP_RUST_BRIDGE_FORCE_NOSIMD`, para escolher a variante sem SIMD.
- **O que a Baileys 7 usa dele.** Exporta 116 funções (sessão de ruído, cifra de grupo, codificação de nó, entre outras), mas a `7.0.0` usa **quatro**: `md5`, `hkdf`, `expandAppStateKeys` e `LTHashAntiTampering` (em `crypto.js`, `chat-utils.js` e `lt-hash.js`). O `hkdf` entra também no handshake de ruído e na chave de relatório; as sessões Signal e as cifras de grupo seguem no pacote `libsignal`, em JavaScript. O resto do que o pacote exporta existe e não é chamado.
- **Equivalência com o que sai.** Teste diferencial com vetores aleatórios, sem rede e sem conta: 2.000 `md5` contra o `node:crypto`; 1.000 `hkdf` (tamanho de 1 a 255 bytes, com e sem sal) contra o `node:crypto` e contra o JavaScript da 6.7.24; 500 `expandAppStateKeys` (as cinco chaves) contra a expansão HKDF de 160 bytes; 300 `LTHash` (`subtractThenAdd`, listas de 0 a 11 itens) contra a classe JavaScript da 6.7.24. **6.800 comparações, 0 divergência.** A ordem dos argumentos do `LTHash` é a inversa da antiga (subtrai e depois soma); a Baileys 7 já chama na ordem nova. Script e resultado ficam no diário da pasta de trabalho.

O que isso **não** prova: que o `dist` publicado vem do repositório (sem proveniência), que o WASM não muda de comportamento fora dos vetores medidos, nem que o mantenedor segue publicando sem incidente.

## Decisão

1. **Aceitar o `whatsapp-rust-bridge` como dependência transitiva da `baileys@7.0.0`**, e só ela. Nenhum código do malote o importa; quem o chama é a biblioteca, e o malote continua falando com a biblioteca só pelo portão `conexao.ts`.
2. **Fixar versão exata.** Quando o malote trocar a biblioteca, o `package.json` fixa a `baileys` em `7.0.0` (sem `^`), e o `package-lock.json` fixa o `whatsapp-rust-bridge` em `0.5.4` com o hash de integridade do registro. Subir qualquer das duas é mudança deliberada, com a medição abaixo repetida. A `0.5.5` e a `0.6.0-alpha.*` não entram por serem as mais novas.
3. **A troca só acontece com a prova de equivalência repetida contra a versão fixada.** O teste diferencial da seção Contexto passa a ser um script do repositório de desenvolvimento do malote, rodado antes da troca e a cada subida de versão do pacote ou da Baileys; falha, não troca.
4. **A instalação confere a integridade.** O host que instala usa `npm ci` com o lockfile; a verificação de assinatura do registro (`npm audit signatures`) entra no roteiro da troca, e a ausência de proveniência deste pacote fica **declarada**, não escondida.
5. **O WASM não recebe permissão que não tem.** A auditoria da importação (nenhuma função de arquivo, rede ou processo) é repetida a cada versão nova do pacote, antes de o lockfile mudar.
6. **A troca de biblioteca é gradual**: espiga na conta de teste, depois um canário de produção por 72 h, depois o resto da frota (ciclo 55, passos 2 a 4). Esta ADR autoriza a dependência, não a troca; o passo 3 do ciclo é quem a executa.

## Consequências

### Positivas

- O malote sai da linha `legacy` da Baileys e acompanha a biblioteca que a plataforma testa.
- A superfície realmente usada do pacote é pequena (quatro funções) e coberta por teste diferencial, e a importação do WASM é só cola de objetos JavaScript.
- O campo do par (`remoteJidAlt`/`participantAlt`) e o padrão do socket já estão tratados no código (v0.56.0), de modo que a troca não depende de mais mudança de leitura.

### Negativas

- **Mantenedor único e sem proveniência.** Um comprometimento da conta de publicação, ou um `dist` que não corresponda ao código-fonte, colocaria código arbitrário no ouvinte, que tem acesso ao vínculo do WhatsApp, que é credencial. A mitigação é a pinagem exata e a conferência da importação, não a prova de origem. **Isso é risco aceito, não risco eliminado.**
- **Criptografia de estado de aplicativo e HKDF do handshake em binário opaco.** A verificação por equivalência cobre as quatro funções com entradas aleatórias; não é auditoria do código Rust.
- **Dependência de build fora do alcance do malote** (`bun`, na máquina do mantenedor). Se o pacote deixar de ser publicado, a Baileys 7 não instala sem ele; a saída é voltar à 6.7.24, que segue instalável.
- **O peso da árvore instalada sobe** (~2 MB de `dist`) e a subida do processo carrega um WASM de 721 KB.

### Implementação

- Script do teste diferencial no repositório (Tech), junto da troca de biblioteca (ciclo 55, passo 3).
- Pinagem exata da `baileys` e do pacote no `package.json` e no lockfile, no mesmo commit da troca.
- Guarda de teste que reprova versão da `baileys` com `^`/`~` e versão do pacote que o lockfile não fixa.
- O roteiro da troca inclui a cópia do vínculo antes e a volta à 6.7.24 como caminho de reversão.

## Escopo

Aplica-se ao `whatsapp-rust-bridge` enquanto dependência transitiva da `baileys@7.x` no malote. Não se aplica a:

- outras dependências de `baileys` 7 (`libsignal`, `p-queue`, `lru-cache`), que seguem a regra geral do repositório;
- uso direto do pacote pelo malote (proibido: o portão é `conexao.ts`);
- versões do pacote diferentes da fixada: cada uma pede a auditoria e a prova de novo.

## Alternativas Consideradas

### Ficar na Baileys 6.7.24 (`legacy`)

Rejeitado como destino, mantido como reversão: a linha deixa de evoluir, e a plataforma já recusou uma vez, com 405, a constante que a biblioteca embutia (#1636). Ficar parado troca o risco de um pacote novo pelo de uma biblioteca sem manutenção.

### Aceitar a versão mais nova do pacote (`0.5.5`, ou a `0.6.0-alpha`)

Rejeitado: a `7.0.0` foi publicada e testada contra a `0.5.4`; a `0.5.5` é patch sem prova nesta árvore e a `0.6.0-alpha` é pré-lançamento. Subir é decisão futura, com a medição repetida.

### Vendorizar o pacote (copiar o `dist` para dentro do repositório)

Rejeitado por ora: o repositório é público e o lockfile já fixa a versão com hash; vendorizar tiraria o `npm audit signatures` e a atualização conferível, e acrescentaria 2 MB binários ao histórico sem provar a origem. Reabrir se o pacote sair do registro ou se a conta do mantenedor for comprometida.

### Substituir as quatro funções por implementação JavaScript (fork da Baileys)

Rejeitado: mantém uma bifurcação de biblioteca de terceiros para evitar um pacote cuja superfície usada foi medida como equivalente a `node:crypto`. O custo de manter o fork é maior que o risco residual declarado.

### Recusar a Baileys 7 e esperar uma biblioteca com proveniência

Rejeitado: não há alternativa madura para o ouvinte, e a decisão do Titular de 02/12/2026 foi aceitar o pacote com a auditoria feita aqui.

## Referências

- ADR `20260824-adocao-de-biblioteca-nao-oficial-para-recepcao-ao-vivo` — a Baileys, confinada ao adaptador, com o risco de bloqueio declarado.
- ADR `20261108-par-da-conversa-direta-pelo-campo-do-companheiro` — o par pelos dois nomes do campo, que a troca exige.
- Invariantes da recepção e do ouvinte — o socket anuncia a versão viva do cliente; a apresentação do dispositivo e o histórico completo ficam fixos; a biblioteca sem o ajudante é recusada por 2.
- Pacote: `https://github.com/jlucaso1/whatsapp-rust-bridge` (MIT).
