---
id: 202612020949
projeto: malote
tipo: decisao
status: aprovado
data: 2026-12-02
escopo: repo:malote
plataforma: "*"
dominios: [tecnologia]
descricao: "ADR — o ouvinte anuncia no login a versão viva do cliente do WhatsApp Web, buscada na subida e a cada queda da Conexão, e não a constante embutida na biblioteca de recepção; o que isso usa do contrato público da biblioteca, o que não usa, o custo de uma requisição a mais e o que a decisão não resolve"
tags: [adr, decisao, adaptador, recepcao-ao-vivo, whatsapp, baileys, versao-do-cliente, risco]
---

# ADR — O ouvinte anuncia a versão viva do cliente do WhatsApp Web

## Status

Aprovado — 2026-12-02. Complementa a ADR `20260824-adocao-de-biblioteca-nao-oficial-para-recepcao-ao-vivo`, que aceita o risco de usar a biblioteca; esta aceita uma requisição a mais ao serviço da plataforma, dentro daquele risco.

## Contexto

No login, a biblioteca de recepção anuncia à plataforma a **versão do cliente do WhatsApp Web** que ela imita. Por padrão, é uma constante embutida no pacote (`2.3000.1043857760` na versão 6.7.24 em uso), e o malote não definia outra.

A plataforma aposenta versões antigas do cliente e **recusa o login delas com o código 405** (`Connection Failure`), vínculo já pareado incluído. Em 01/12/2026 ela passou a recusar a constante que o malote anunciava.

Medido em 01 e 02/12/2026:

- **O defeito não aparece onde se olha.** O ouvinte conectava, caía em 1 a 6 s e religava a cada 5 minutos, sem receber nenhuma Mensagem, com o processo vivo, a unidade `active` e o **sinal de vida da Conexão andando** (cada tentativa recebe os frames do handshake). Três ouvintes, em dois hosts, ficaram nisso; uma instalação passou mais de 20 h sem gravar Mensagem.
- **A causa é a versão, e só ela.** Sem conta nenhuma (credencial nova, em memória), da mesma rede e com a mesma biblioteca de produção: a constante recebeu 405 e a versão viva recebeu o QR, em 5 tentativas de 5. O 405 não é do IP, do vínculo nem da conta.
- **O remédio não pede novo pareamento.** Com a versão viva, os três ouvintes voltaram com a sessão que já tinham, e a plataforma entregou os Pendentes acumulados.
- **Outros usuários da biblioteca relataram o mesmo no mesmo dia** (Baileys, issue #2679), e a correção que funcionou foi resolver a versão ao vivo. O 405 por versão velha já tinha sido relatado antes, em fevereiro de 2026 (issue #2370): a constante envelhece mais de uma vez.

Uma versão fixa no código é, por construção, um defeito esperando a data em que a plataforma a aposentar.

## Decisão

**O socket é criado com a versão viva do cliente do WhatsApp Web**, e a decisão de *qual* versão usar mora num módulo do adaptador (`versao-do-cliente.ts`), sem tocar o núcleo:

1. A versão vem da função `fetchLatestWaWebVersion` da própria biblioteca: um `GET` a `web.whatsapp.com/sw.js` que lê o `client_revision` e o monta como `2.3000.<número>`.
2. **Busca-se antes do primeiro socket** (a subida espera, no máximo o prazo) **e a cada queda da Conexão**, em segundo plano. Nunca entre o temporizador e a criação do socket, que é síncrona: a espera mínima de 5 s da religação esconde a busca, e a religação usa o último valor lido.
3. **Só vale a resposta que prova ser viva:** `isLatest` verdadeiro, sem `error`, e três inteiros positivos. Quando a busca **falha**, a biblioteca não devolve erro: devolve a constante embutida com `isLatest: false`, e tratá-la como viva anunciaria de novo a versão recusada.
4. **Uma versão viva já obtida nunca regride:** a busca seguinte que falha a mantém. Sem nenhuma, o campo `version` nem entra no socket, que nasce como sempre nasceu, e o log diz por quê (`[versao] nao consegui a versao viva…`).
5. **Prazo de 8 s.** Exceção da busca ou do log nunca escapa, e duas buscas simultâneas viram uma.
6. Só `conexao.ts` importa a biblioteca. O módulo recebe a função de busca e não importa nada dela; os testes que montam a biblioteca real anulam a busca herdada, para a suíte não falar com o WhatsApp.

## O que isto usa do contrato público da biblioteca, e o que não usa

**Usa, e é superfície exportada pela biblioteca:** a função `fetchLatestWaWebVersion` e a opção `version` da criação do socket.

**Está fora do contrato, e é o risco:**

- **O formato da página** de onde o número é lido. É a expressão regular da biblioteca sobre uma página que não é API; se o WhatsApp a mudar, a busca falha e vale a regra 4.
- **A regra de aceitação da plataforma.** Nenhum documento diz qual versão ela aceita ou aposenta. O que se mediu é que a constante velha é recusada e as versões vivas, aceitas.

**Se a biblioteca não oferece a função** (versão diferente, falso de teste), o módulo fica **inerte**, não escreve nada no log, e a subida do ouvinte nunca recusa.

## Consequências e riscos

- **Uma requisição HTTPS a mais por Conexão**, a um domínio do próprio WhatsApp: cerca de 1 por hora no dia normal e 1 a cada 5 minutos num laço de falha. O pedido não leva credencial nem dado da conta, e o endereço da instalação já fala com a plataforma na própria Conexão.
- **Anuncia-se um cliente que a biblioteca em uso não implementa por inteiro.** O login com a versão nova foi aceito nas três contas, mas isso não prova compatibilidade com protocolo que a plataforma mude depois. Esta decisão é a **contenção**; a correção de fundo é uma biblioteca cuja versão acompanhe a plataforma.
- **Rede sem saída para o serviço** faz o ouvinte cair na constante, e o 405 volta quando a plataforma a aposentar. O ouvinte tenta de novo a cada queda e se corrige quando a rede voltar. A rede de um dos hosts já foi intermitente para instalar pacotes; aqui o custo é o mesmo laço de antes, e não pior.
- **A versão que um navegador ou o `curl` enxerga pode diferir por minutos da que a biblioteca lê** (medido: `…776232` contra `…795695`). Não se compara igualdade com a "viva".
- **O defeito que esta ADR trata não aparece no sinal de vida da Conexão.** O que o denuncia é o instante do último evento parado: quem vigia a instalação deve olhar esse, junto do laço de 405 no registro. O produto expõe a medição e quem vigia decide o limiar.
- **Não recupera nada que a plataforma tenha descartado.** A recolha dos Pendentes trouxe o intervalo de uma instalação inteira; o que a plataforma não guardou, ou o que falhou na decifra, só se confere pelo contador de falhas.

## Alternativas consideradas

- **Manter a constante embutida.** Foi a causa do defeito.
- **`fetchLatestBaileysVersion`.** Lê a versão que o repositório da biblioteca declara, e não a que a plataforma aceita. Segundo os relatos públicos, no próprio 01/12 ela devolveu a constante recusada até o repositório da biblioteca ser corrigido, horas depois do início das recusas.
- **Fixar a versão por configuração do operador.** Não gasta rede, mas é o mesmo defeito (envelhece) com a responsabilidade passada a quem instala, que não vê a recusa. Fica como válvula futura se a busca ao vivo se mostrar frágil.
- **Subir a biblioteca para a série 7.x.** É a correção de fundo, e não exclui esta decisão: é uma troca de API e de formato com risco próprio, que pede ciclo à parte.
- **Buscar periodicamente, e não só no login.** Sem ganho: o login é o único momento em que a versão é anunciada.
- **Não fazer nada e esperar a plataforma aceitar de volta.** Os três ouvintes estavam parados, e o aviso só vinha de quem notasse o silêncio.

## Como reverter

Uma nova versão que remove o repasse de `version` ao socket, o que devolve a constante. **Só faz sentido com uma biblioteca cuja constante a plataforma aceite**; com a atual, a reversão devolve o 405. É uma versão, não uma configuração.

## Quando se aposenta

Se a biblioteca passar a resolver a versão viva por conta própria, ou a trazer uma constante que acompanhe a plataforma, o módulo fica redundante e sai por uma ADR de aposentadoria, não em silêncio.

## Referências

- `docs/explicacoes/invariantes-da-recepcao-e-do-ouvinte.md`, a invariante da versão do cliente.
- `CHANGELOG.md`, entrada da v0.55.1.
- ADR `20260824-adocao-de-biblioteca-nao-oficial-para-recepcao-ao-vivo`.
- ADR `20261023-ouvinte-recolhe-os-pendentes-da-plataforma`: os Pendentes que a recolha trouxe de volta depois da correção.
- Baileys, issues #2679 e #2370 (versão do cliente recusada com 405).
