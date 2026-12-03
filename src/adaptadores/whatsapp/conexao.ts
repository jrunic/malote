import { existsSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import type { MensagemRecebida } from './ao-vivo.js';
import type { FalhaCapturada } from './falha-de-decifra.js';
import type { Decodificador } from './edicao.js';
import type { IdentidadeBrutaDoVinculo } from './identidade-da-conta.js';
import { leituraDoModelo } from './imagem-de-modelo.js';
import { criarMemoriaDoEnvio, type MemoriaDoEnvio } from './memoria-do-envio.js';
import type { NoDoTransporte } from './pendentes.js';
import {
  ligarPendentes,
  observarLogger,
  type EventoDePendentes,
  type PendentesLigados,
} from './pendentes-na-conexao.js';
import {
  causaSemConteudo,
  criarRespostaAoPedido,
  type ChaveDoPedidoDeReenvio,
  type EventoDeReenvio,
  type GanchoDoReenvio,
} from './reenvio.js';
import { criarResolvedorDeVersao, type BuscaDaVersao, type ResolvedorDeVersao } from './versao-do-cliente.js';

export type { EventoDeReenvio, GanchoDoReenvio } from './reenvio.js';

/**
 * A conexao ao vivo do WhatsApp.
 *
 * Este e o UNICO arquivo do repositorio que importa a biblioteca de recepcao, e
 * o import e DINAMICO. Estatico carregaria os 120 pacotes da arvore em todo
 * comando — `malote conversas` incluso — e faria o produto inteiro parar de
 * subir no dia em que ela quebrar, contra o criterio 19 da spec, que exige que
 * importar e consultar nao dependam do ouvinte.
 *
 * Ele nao decide identidade, nao abre banco e nao interpreta conteudo: entrega
 * o que chega ao adaptador puro, que e quem sabe traduzir.
 */

interface ConexaoAtualizada {
  connection?: string;
  lastDisconnect?: { error?: { output?: { statusCode?: number } } };
}

interface Socket {
  ev: {
    on: (fluxo: string, ouvinte: (dado: never) => void) => void;
    /** O buffer inicial da biblioteca esta ativo? OPCIONAL: os Pendentes (#1151) so se ligam se existir. */
    isBuffering?: () => boolean;
    /** Libera o buffer inicial. OPCIONAL, como acima. */
    flush?: () => boolean;
  };
  requestPairingCode: (numero: string) => Promise<string>;
  /** A identidade da PROPRIA conta, que a biblioteca preenche quando o socket abre. */
  user?: IdentidadeBrutaDoVinculo;
  /** Pede URL nova para midia cuja referencia expirou. Usado so no reupload. */
  updateMediaMessage: (mensagem: unknown) => Promise<unknown>;
  /**
   * O emissor de TRANSPORTE da biblioteca (`WebSocketClient`). OPCIONAL no tipo: as
   * bibliotecas falsas dos testes nao o tem, e uma versao futura pode nao o expor.
   * Distinto de `ev`, o emissor de dominio, que e bufferizado enquanto a Conexao sincroniza.
   */
  ws?: { on?: (evento: string, ouvinte: (no: NoDoTransporte) => void) => unknown };
  /** Envia um no cru pelo transporte. OPCIONAL: so o recolhimento dos Pendentes (#1151) o usa. */
  sendNode?: (frame: unknown) => unknown;
  /** Envia conteudo pelo socket corrente. Tipado largo porque o conteudo
   *  (texto, imagem, documento) e vocabulario da biblioteca, nao do nucleo. */
  sendMessage: (
    jid: string,
    content: unknown,
  ) => Promise<{ key?: { id?: string }; message?: unknown } | undefined>;
}

interface Biblioteca {
  default: (config: {
    auth: unknown;
    /** Anunciar a conta como disponivel a cada Conexao; o ouvinte passa sempre `false` (#1422). */
    markOnlineOnConnect: boolean;
    /** A apresentacao do dispositivo (o nome que o celular lista), pelo ajudante da PROPRIA biblioteca (#1641). */
    browser: readonly string[];
    /** O historico completo no pareamento: o ouvinte passa sempre `false` (decisao de 06/11/2026, #1641). */
    syncFullHistory: boolean;
    /** A versao do cliente do WhatsApp Web que o login anuncia. Sem ela a biblioteca anuncia a constante embutida (#1636). */
    version?: readonly number[];
    logger?: unknown;
    /** A pergunta da biblioteca pela mensagem original de um pedido de reenvio (#1420). So com o gancho. */
    getMessage?: (chave: ChaveDoPedidoDeReenvio | undefined) => Promise<unknown>;
  }) => Socket;
  /**
   * A versao VIVA do cliente do WhatsApp Web (#1636). OPCIONAL: biblioteca que nao a expoe fica com a constante embutida.
   * Atencao ao que ela devolve quando a busca falha: a constante, com `isLatest: false` (ver `versao-do-cliente.ts`).
   */
  fetchLatestWaWebVersion?: BuscaDaVersao;
  /** A configuracao padrao da biblioteca; so o logger dela interessa, para contar as falhas de decifra (#1151). */
  DEFAULT_CONNECTION_CONFIG?: { logger?: unknown };
  /** O ajudante da apresentacao do dispositivo. Sem ele o ouvinte NAO sobe (`BibliotecaSemApresentacaoError`, #1641). */
  Browsers?: { ubuntu?: (navegador: string) => readonly string[] };
  useMultiFileAuthState: (pasta: string) => Promise<{ state: unknown; saveCreds: () => void }>;
  DisconnectReason: { loggedOut: number; connectionClosed: number; connectionLost: number };
  /**
   * Baixa e decifra o Anexo de UMA mensagem. Recebe a mensagem CRUA — com
   * `mediaKey` como `Uint8Array` de verdade — nunca a normalizada por
   * round-trip de JSON, que o `aoReceber` entrega: ver `MidiaAoVivo`.
   */
  downloadMediaMessage: (
    mensagem: unknown,
    tipo: 'buffer',
    opcoes: Record<string, never>,
  ) => Promise<Buffer>;
  /**
   * O protobuf das mensagens: a leitura do texto claro da edicao cifrada (#1246) e a reconstituicao do eco local na
   * resposta ao pedido de reenvio (#1420), pelo inverso da serializacao (`fromObject`).
   */
  proto: {
    Message: {
      decode: (bytes: Uint8Array) => unknown;
      toObject: (mensagem: unknown, opcoes: { longs: NumberConstructor; bytes: StringConstructor; enums: StringConstructor }) => Record<string, unknown>;
      fromObject: (objeto: Record<string, unknown>) => unknown;
      encode: (mensagem: unknown) => { finish: () => Uint8Array };
    };
  };
}

/**
 * Baixa os bytes de um Anexo cujo indice, no LOTE CRU que gerou o evento
 * `aoReceber`, e este — ver `RelatoDeRecepcao.anexosNuncaObtidos` em
 * `ao-vivo.ts`. A #1068: o adaptador puro nao pode chamar a biblioteca, e o
 * modulo de conexao e o unico que pode — entao ele expoe o poder de baixar
 * sem expor a biblioteca em si.
 */
export interface MidiaAoVivo {
  baixar: (indice: number) => Promise<Buffer>;
}

export interface OpcoesDeConexao {
  /** Pasta do vinculo do dispositivo. E CREDENCIAL: quem a tem fala pela conta. */
  pastaDoVinculo: string;
  /**
   * Quem decide a versao do cliente que o login anuncia (#1636). Por padrao, o resolvedor sobre a busca da propria
   * biblioteca (uma requisicao ao WhatsApp Web na subida e a cada queda). So os testes o injetam, para nao sairem para a rede.
   */
  versaoDoCliente?: ResolvedorDeVersao;
  /** So digitos, com codigo do pais. Necessario apenas no primeiro pareamento. */
  numero?: string | undefined;
  aoReceber: (mensagens: MensagemRecebida[], midia: MidiaAoVivo) => void;
  registrar: (linha: string) => void;
  /**
   * Chamado quando a conexao termina para NAO voltar — hoje, so no caso de
   * vinculo invalidado. E a terceira ponta da interface, e sem ela o processo
   * fica pendurado: o modulo nao pode chamar `process.exit`, entao precisa
   * dizer a quem o chamou que acabou.
   */
  aoTerminar: (motivo: string) => void;
  /** O registro estreito de cada falha de decifra que a biblioteca loga (#1537). Nunca lanca para quem a emite. */
  aoFalhaDeDecifra?: (falha: FalhaCapturada) => void;
  /** Injetavel para teste. Por padrao, o import dinamico da biblioteca. */
  carregarBiblioteca?: () => Promise<unknown>;
  /**
   * Gancho de captura DIAGNOSTICA, com valor. Ausente em producao — e o
   * default, e e o que roda. Ver `src/cli/captura-de-retrato.ts`.
   *
   * Existe porque a Autoridade do nome que chega no Retrato nao se decide por
   * forma: o evento que traz `name` nao traz `notify`, entao o resumo do log
   * compara com um campo ausente e devolve zero por vacuidade.
   */
  capturar?: (fluxo: string, dado: unknown) => void;
  /**
   * O aviso de metadados de grupo (`groups.upsert` e `groups.update`), entregue como veio (#1160, fatia C). Quem
   * recebe grava, e a conexao so entrega: excecao aqui nunca custa Mensagem nem derruba o processo.
   */
  aoAvisoDeGrupo?: (fluxo: string, dado: unknown) => void;
  /**
   * Resumo ESTRUTURADO de cada evento de app-state observado — forma, nunca
   * valor. Diferente de `capturar`, este fica LIGADO em producao: e por ele
   * que o instante do ultimo Retrato de Estado e anotado.
   */
  aoObservar?: (fluxo: string, resumo: ResumoDeAppState) => void;
  /**
   * Dado CRU do evento de app-state, para gravar no Acervo. Try proprio:
   * estourar aqui nao pode custar Mensagem.
   */
  aoEstado?: (fluxo: string, dado: unknown, resumo: ResumoDeAppState) => void;
  /**
   * Chamado a cada FRAME que o transporte recebe do WhatsApp (#1162): o sinal de vida da
   * Conexao, que anda mesmo em conta sem Mensagem. A biblioteca manda um `ping` a cada 30 s
   * e encerra a Conexao se passam 35 s sem frame. Excecao daqui e engolida: o frame e
   * processado DENTRO da biblioteca, e o que o gancho lancar pode custar o frame.
   */
  aoFrame?: () => void;
  /**
   * Gancho de identidade da PROPRIA conta (spec #1149). Chamado com a identidade
   * BRUTA do vinculo — ids com sufixo de dispositivo —, em dois momentos: antes
   * de abrir o socket, quando o vinculo ja pareado traz a identidade salva, e
   * quando o socket abre (primeiro pareamento e religacoes). `'recusar'` nao
   * abre o socket (ou para de ouvir) e chama `aoTerminar`. Excecao do gancho nao
   * derruba a conexao: vira linha de log, e so a divergencia CONFIRMADA recusa.
   * Este modulo entrega valores brutos; quem normaliza e compara e o Adaptador.
   */
  aoIdentificar?: (identidade: IdentidadeBrutaDoVinculo) => 'seguir' | 'recusar';
  /**
   * O estado dos Pendentes da Plataforma de cada Conexao (#1151): abertura, anuncio, progresso e final. Presente
   * liga o recolhimento (liberar o buffer inicial e pedir mais Pendentes ate a plataforma declarar o fim); ausente,
   * a Conexao e a de sempre. Excecao daqui e engolida: o estado e observacao, e nunca custa Mensagem.
   */
  aoPendentes?: (evento: EventoDePendentes) => void;
  /** O relogio do recolhimento dos Pendentes (#1151) e da memoria do envio (#1420), em ms. Por padrao, o do sistema. */
  agora?: () => number;
  /**
   * O pedido de reenvio (#1420). Presente, o socket ganha a resposta a pergunta da biblioteca pela mensagem original
   * (memoria do envio primeiro, depois `lerDoAcervo`), `enviar` guarda a mensagem montada na memoria, e o logger e
   * embrulhado para contar a falha de reenvio por recibo e as recusas. Ausente, o socket nasce como sempre nasceu.
   */
  aoPedidoDeReenvio?: GanchoDoReenvio;
}

export interface Conexao {
  /** Encerra sem religar. Idempotente. */
  parar: () => void;
  /**
   * Envia conteudo pelo socket CORRENTE — nunca um socket capturado no
   * momento da abertura, porque a conexao religa (#1112). Devolve o
   * `keyId` quando a biblioteca confirma relay. Devolve `undefined`
   * (INDETERMINADO, nunca excecao) quando: o retorno da biblioteca e
   * `undefined`; ou a excecao e de TRANSPORTE (Boom 428 connectionClosed,
   * 408 connectionLost — conexao caida, rotina, nao falha de dado).
   * Qualquer outra excecao PROPAGA — e falha definitiva (destinatario
   * invalido etc.), e quem chama (`processarEnvios`) marca `falhou`.
   */
  enviar: (jid: string, conteudo: unknown) => Promise<{ keyId: string } | undefined>;
}

/**
 * Fluxos de app-state que o ouvinte OBSERVA sem escrever.
 *
 * Sao os que carregam favorito, fixacao, arquivado e o nome de agenda. Ficam
 * numa constante e nao espalhados pelo codigo porque a guarda os confere um a
 * um: assinatura que sai da lista sem sair da guarda e assinatura que ninguem
 * percebe que sumiu.
 */
const FLUXOS_DE_APP_STATE = [
  'contacts.upsert',
  'contacts.update',
  'chats.upsert',
  'chats.update',
  'messages.update',
  // A SEGUNDA fonte possivel de Retrato de Estado, e ate 13/09/2026 ela nunca
  // foi assinada — entao "nao chega" nunca foi medido, so nao observado. A
  // biblioteca a usa para entregar `chats`, `contacts` e `messages` de uma vez
  // na sincronizacao inicial.
  'messaging-history.set',
] as const;

/**
 * FORMA, nunca valor. O log de um servico e um arquivo em disco, e nome,
 * telefone e texto de conversa nao entram nele. O que interessa para decidir e
 * quais chaves chegam — e, no caso do nome, se `name` difere de `notify`, que
 * foi o oraculo que separou nome de agenda de pushName no material.
 */
export interface ResumoDeAppState {
  itens: number;
  chaves: string[];
  comNome: number;
  nomeDifereDoPush: number;
}

function resumoDeAppState(dado: unknown): ResumoDeAppState {
  const lista = Array.isArray(dado) ? dado : [dado];
  const chaves = new Set<string>();
  let comNome = 0;
  let nomeDifereDoPush = 0;
  for (const item of lista) {
    if (item === null || typeof item !== 'object') continue;
    const registro = item as Record<string, unknown>;
    for (const k of Object.keys(registro)) chaves.add(k);
    const nome = registro['name'];
    const push = registro['notify'];
    if (typeof nome === 'string' && nome.length > 0) {
      comNome += 1;
      if (typeof push === 'string' && nome !== push) nomeDifereDoPush += 1;
    }
    const atualizacao = registro['update'];
    if (atualizacao !== null && typeof atualizacao === 'object') {
      for (const k of Object.keys(atualizacao)) chaves.add(`update.${k}`);
    }
  }
  return {
    itens: lista.length,
    chaves: [...chaves].sort(),
    comNome,
    nomeDifereDoPush,
  };
}

/** Primeira espera da religacao, em milissegundos. */
const ESPERA_INICIAL = 5_000;
/**
 * A biblioteca nao abre o envelope de midia associada (`associatedChildMessage`, #1190): entregar
 * o evento fechado a `downloadMediaMessage` falha com "nao e uma mensagem de midia". Aqui a
 * conexao entrega o conteudo de DENTRO, com a chave do evento junto. O interior NAO e copiado: o
 * `mediaKey` binario tem de chegar como veio, e e isso que o teste da fronteira guarda.
 */
function abrirEnvelopeDeMidia(mensagem: unknown): unknown {
  const m = mensagem as { message?: Record<string, unknown> | null } | null | undefined;
  const filho = m?.message?.['associatedChildMessage'];
  if (filho === null || filho === undefined || typeof filho !== 'object') return abrirModeloDeMidia(mensagem);
  const interior = (filho as Record<string, unknown>)['message'];
  if (interior === null || interior === undefined || typeof interior !== 'object') return mensagem;
  return { ...(mensagem as object), message: interior };
}

/**
 * A biblioteca tambem nao abre a mensagem de modelo (#1242): a imagem do cabecalho mora dentro do modelo, e entregar o evento
 * fechado falha. A conexao entrega SO a imagem, na raiz, com a chave do evento junto e sem copiar o conteudo: o `mediaKey`
 * binario tem de chegar como veio. O reconhecedor e puro; quem fala com a biblioteca continua sendo este modulo.
 */
function abrirModeloDeMidia(mensagem: unknown): unknown {
  const m = mensagem as { message?: unknown } | null | undefined;
  const modelo = leituraDoModelo(m?.message);
  if (modelo.tipo !== 'imagem') return mensagem;
  return { ...(mensagem as object), message: { imageMessage: modelo.conteudo } };
}

/**
 * A biblioteca instalada nao oferece o ajudante da apresentacao do dispositivo (#1641). O malote fixa a apresentacao (Chrome em
 * Ubuntu) em vez de herdar o padrao da biblioteca, que a linha 7.x mudou para macOS (o mesmo nome do sistema antigo no celular);
 * sem o ajudante ele nao inventa o nome (o pareamento recusa nome inventado) e NAO sobe: anunciar o nome herdado em silencio
 * e o defeito que isto fecha. `ouvir` o traduz no codigo de saida de configuracao errada, que o supervisor nao reinicia.
 */
export class BibliotecaSemApresentacaoError extends Error {
  constructor() {
    super('a biblioteca instalada nao oferece o ajudante da apresentacao do dispositivo (Browsers.ubuntu)');
    this.name = 'BibliotecaSemApresentacaoError';
  }
}

/** Teto da espera. Acima disso, insistir mais rapido nao ajuda e chama atencao. */
const ESPERA_MAXIMA = 300_000;

export async function conectar(opcoes: OpcoesDeConexao): Promise<Conexao> {
  const carregar = opcoes.carregarBiblioteca ?? ((): Promise<unknown> => import('baileys'));
  const lib = (await carregar()) as Biblioteca;
  // ANTES de abrir o vinculo: recusar nao pode ter escrito nada.
  const ajudanteDaApresentacao = lib.Browsers?.ubuntu;
  if (typeof ajudanteDaApresentacao !== 'function') throw new BibliotecaSemApresentacaoError();
  const apresentacao = ajudanteDaApresentacao('Chrome');
  const versaoDoCliente =
    opcoes.versaoDoCliente ?? criarResolvedorDeVersao({ buscar: lib.fetchLatestWaWebVersion, registrar: opcoes.registrar });

  const { state, saveCreds } = await lib.useMultiFileAuthState(opcoes.pastaDoVinculo);
  const jaVinculado = existsSync(join(opcoes.pastaDoVinculo, 'creds.json'));

  let parado = false;
  let espera = ESPERA_INICIAL;
  let codigoPedido = false;
  let agendado: NodeJS.Timeout | undefined;
  // O socket CORRENTE. Reatribuido a cada `abrir()` — a conexao religa, e
  // `enviar` nunca pode falar com um socket fechado por acreditar que o
  // primeiro continua valendo.
  let sockAtual: Socket | undefined;
  // Os Pendentes do socket CORRENTE (#1151): um por socket, encerrado quando a Conexao religa ou para.
  let pendentesAtual: PendentesLigados | undefined;

  // A MEMORIA DO ENVIO (#1420) vive AQUI, no escopo da Conexao, e nao em `abrir`: o socket e recriado a cada
  // religacao, e um pedido de reenvio que chega depois dela ainda tem de achar a mensagem. So existe com o gancho.
  const agora = opcoes.agora ?? Date.now;
  const reenvio = opcoes.aoPedidoDeReenvio;
  const memoriaDoEnvio: MemoriaDoEnvio | undefined = reenvio === undefined ? undefined : criarMemoriaDoEnvio({ agora });
  const responderAoPedido =
    reenvio === undefined || memoriaDoEnvio === undefined
      ? undefined
      : criarRespostaAoPedido({
          memoria: memoriaDoEnvio,
          proto: lib.proto,
          gancho: reenvio,
          agora,
          registrar: opcoes.registrar,
        });
  // Depois de `parar`, o Acervo ja pode estar fechado: o pedido que um socket antigo ainda fizer fica sem resposta,
  // sem ler e sem contar.
  const getMessage =
    responderAoPedido === undefined
      ? undefined
      : (chave: ChaveDoPedidoDeReenvio | undefined): Promise<unknown> =>
          parado ? Promise.resolve(undefined) : responderAoPedido(chave);
  // O logger de um socket antigo ainda pode escrever depois de `parar`, com o gravador de quem chamou ja fechado.
  const emitirReenvio = (evento: EventoDeReenvio): void => {
    if (parado) return;
    try {
      reenvio?.aoEvento(evento);
    } catch {
      // Contar e observacao: nunca custa o log nem a Conexao.
    }
  };
  // Guardar e contabilidade da memoria, nunca do envio: nada daqui lanca, nem o registro da falha. Uma excecao que
  // escapasse faria `enviar` rejeitar DEPOIS de a mensagem sair, e o Envio entregue seria marcado `falhou`.
  const guardarNaMemoria = (keyId: string, mensagem: unknown, jid: string): void => {
    if (memoriaDoEnvio === undefined || mensagem === undefined || mensagem === null) return;
    try {
      memoriaDoEnvio.guardar(keyId, mensagem, jid);
    } catch (erro) {
      try {
        opcoes.registrar(`[reenvio] falhou ao guardar na memoria do envio (${causaSemConteudo(erro)})`);
      } catch {
        // Registrar tambem e observacao.
      }
    }
  };

  const CODIGOS_DE_TRANSPORTE = new Set<number>([
    lib.DisconnectReason.connectionClosed,
    lib.DisconnectReason.connectionLost,
  ]);

  // Chama o gancho de identidade do dono. Observacao nunca custa Mensagem: a
  // excecao vira log e o ouvinte segue; so a divergencia CONFIRMADA recusa.
  const conferirIdentidade = (bruta: IdentidadeBrutaDoVinculo | undefined): boolean => {
    if (opcoes.aoIdentificar === undefined || bruta?.id === undefined) return true;
    let veredito: 'seguir' | 'recusar';
    try {
      veredito = opcoes.aoIdentificar(bruta);
    } catch {
      opcoes.registrar('[identidade] falhou ao conferir a conta; sigo.');
      return true;
    }
    if (veredito === 'recusar') {
      parado = true;
      if (agendado !== undefined) clearTimeout(agendado);
      opcoes.aoTerminar('o vinculo e de outra conta que a da Configuracao');
      return false;
    }
    return true;
  };
  // Vinculo JA pareado: a identidade esta no estado de autenticacao, e conferir
  // aqui evita ate abrir o socket de uma conta que nao e a da Configuracao.
  const meSalvo = (state as { creds?: { me?: IdentidadeBrutaDoVinculo } } | undefined)?.creds?.me;
  const recusadaCedo = !conferirIdentidade(meSalvo);

  const abrir = (): void => {
    if (parado) return;
    pendentesAtual?.encerrar();
    pendentesAtual = undefined;
    // So com o gancho dos Pendentes ou o do pedido de reenvio o logger da biblioteca e embrulhado (para contar as
    // falhas de decifra, a falha de reenvio por recibo e as recusas); sem nenhum dos dois, ou sem logger para
    // embrulhar, o socket nasce exatamente como sempre nasceu.
    const aoPendentes = opcoes.aoPendentes;
    // Os Pendentes DESTE socket: o logger conta no recolhedor do socket que o recebeu, e nao no corrente, porque o
    // socket antigo ainda pode logar uma falha depois da religacao.
    let pendentesDoSocket: PendentesLigados | undefined;
    const logger =
      aoPendentes === undefined && reenvio === undefined && opcoes.aoFalhaDeDecifra === undefined
        ? undefined
        : observarLogger(lib.DEFAULT_CONNECTION_CONFIG?.logger, {
            ...(aoPendentes !== undefined ? { aoFalhaDeDecifra: () => pendentesDoSocket?.falhaDeDecifra() } : {}),
            ...(opcoes.aoFalhaDeDecifra !== undefined ? { aoFalhaDeDecifraDetalhada: opcoes.aoFalhaDeDecifra } : {}),
            ...(reenvio !== undefined
              ? {
                  aoReciboFalhou: () => emitirReenvio({ tipo: 'recibo-falhou' }),
                  aoRecusa: (motivo: 'limite' | 'nao-propria') => emitirReenvio({ tipo: 'recusa', motivo }),
                }
              : {}),
          });
    // A versao viva do cliente (#1636), lida SINCRONAMENTE aqui: a busca e da subida e de cada queda, nunca de `abrir`.
    // Sem versao viva boa o campo nem entra, e a biblioteca anuncia a constante dela, como sempre anunciou.
    const versao = versaoDoCliente.atual();
    const sock = lib.default({
      auth: state,
      ...(versao !== undefined ? { version: versao } : {}),
      // O ouvinte NUNCA se anuncia online (#1422). A biblioteca anuncia "disponivel" a cada Conexao quando isto esta ligado (o
      // padrao dela), e o ouvinte conecta dezenas de vezes por dia: o contato via a conta sempre online. Desligado, ela anuncia
      // "indisponivel" e envia os recibos de entrega como os de dispositivo inativo.
      markOnlineOnConnect: false,
      // A apresentacao e o historico sao FIXOS, nunca o padrao da biblioteca (#1641): a 7.0.0 os muda em silencio.
      browser: apresentacao,
      syncFullHistory: false,
      ...(logger !== undefined ? { logger } : {}),
      ...(getMessage !== undefined ? { getMessage } : {}),
    });
    sockAtual = sock;
    // Assinado de forma SINCRONA na criacao do socket: o anuncio e o fim costumam chegar antes do `open`.
    if (aoPendentes !== undefined) {
      pendentesDoSocket = ligarPendentes(sock, {
        agora: opcoes.agora ?? Date.now,
        aoPendentes,
        contaFalhasDeDecifra: logger !== undefined,
      });
      pendentesAtual = pendentesDoSocket;
    }
    sock.ev.on('creds.update', saveCreds as (dado: never) => void);

    // O SINAL DE VIDA (#1162). Assina no TRANSPORTE (`ws`), e nao em `ev`: `ev` e bufferizado enquanto a
    // Conexao sincroniza, e o sinal tem de contar frame mesmo assim. Assinado de forma SINCRONA aqui, a
    // cada `abrir`: o socket e recriado a cada religacao, e o `ws` tambem. So assina se o emissor existir
    // e tiver `on` — versao da biblioteca que nao o expoe deixa o sinal ausente, nunca derruba a subida.
    const aoFrame = opcoes.aoFrame;
    const ws = sock.ws;
    if (aoFrame !== undefined && typeof ws?.on === 'function') {
      ws.on('frame', () => {
        try {
          aoFrame();
        } catch {
          // Estourar aqui nao pode custar frame nem Mensagem.
        }
      });
    }

    // O aviso de metadados de grupo e a COBERTURA do evento de grupo da mensagem: a espiga de 13 e 14/10/2026 mediu
    // que os dois chegam no mesmo instante, e que so o aviso existe quando a Mensagem do evento e recusada.
    for (const fluxo of ['groups.upsert', 'groups.update'] as const) {
      sock.ev.on(fluxo, ((dado: unknown) => {
        // Parada pedida ou conta recusada: o Acervo ja pode estar fechado.
        if (parado) return;
        try {
          opcoes.aoAvisoDeGrupo?.(fluxo, dado);
        } catch {
          opcoes.registrar(`[grupos] ${fluxo} (falhou ao processar)`);
        }
      }) as (dado: never) => void);
    }

    sock.ev.on('messages.upsert', ((dado: { messages?: unknown[] }) => {
      // Parada pedida ou conta recusada: o Acervo ja pode estar fechado.
      if (parado) return;
      // NORMALIZACAO POR IDA E VOLTA DE JSON, e ela nao e cosmetica.
      //
      // Tudo que validou o adaptador puro passou por serializacao: a captura
      // virou JSONL e voltou. O objeto CRU da biblioteca traz numero longo como
      // objeto e binario como vetor de bytes — `messageTimestamp * 1000` daria
      // NaN, e o Conteudo Bruto sairia com outra cara. Passar pela mesma forma
      // contra a qual a convergencia foi medida e o que faz a medicao valer
      // para o que roda de verdade.
      const brutas = dado.messages ?? [];
      const normalizadas = JSON.parse(JSON.stringify(brutas)) as MensagemRecebida[];
      if (normalizadas.length === 0) return;
      const midia: MidiaAoVivo = {
        // A mensagem CRUA, nunca `normalizadas[indice]`: o round-trip acima
        // troca `mediaKey` (Uint8Array) por `{type:'Buffer',data:[...]}`, e o
        // decrypt da biblioteca exige o binario de verdade. `tests/conexao.test.ts`
        // guarda essa fronteira.
        baixar: (indice: number): Promise<Buffer> => {
          const mensagemCrua = brutas[indice];
          if (mensagemCrua === undefined) {
            return Promise.reject(new Error(`indice de mensagem invalido: ${indice}`));
          }
          return lib.downloadMediaMessage(abrirEnvelopeDeMidia(mensagemCrua), 'buffer', {});
        },
      };
      opcoes.aoReceber(normalizadas, midia);
    }) as (dado: never) => void);

    if (!jaVinculado && !codigoPedido && opcoes.numero !== undefined) {
      const numero = opcoes.numero;
      codigoPedido = true;
      void (async (): Promise<void> => {
        try {
          // O codigo e pedido UMA VEZ na vida do processo, e a trava vive FORA
          // de `abrir`: dentro, ela nasceria nova a cada religacao, e pedir de
          // novo num socket que esta fechando estoura 428 e mata o processo —
          // foi o que aconteceu no primeiro pareamento real, em 01/09/2026,
          // com o codigo ja impresso na tela.
          await new Promise((r) => setTimeout(r, 3_000));
          const codigo = await sock.requestPairingCode(numero);
          opcoes.registrar(`codigo de pareamento: ${codigo.slice(0, 4)} ${codigo.slice(4)}`);
          opcoes.registrar('no aparelho: Dispositivos vinculados > Vincular com numero.');
          opcoes.registrar('a conexao vai cair e religar sozinha — e esperado.');
        } catch (erro) {
          // Sem este catch a rejeicao nao tratada derruba o processo.
          codigoPedido = false;
          opcoes.registrar(`falhou ao pedir o codigo: ${String(erro)}`);
          opcoes.registrar('a religacao seguinte tenta de novo.');
        }
      })();
    }

    // === APP-STATE: so observa, nao escreve ===
    //
    // Favorito, fixacao, arquivado e o NOME QUE O DONO DA CONTA CADASTROU nao
    // viajam na Mensagem — medido em 07/09/2026: `pushName` aparece em 415.171
    // payloads capturados, nome de agenda em NENHUM. Eles vem pela camada de
    // app-state, e ate aqui o ouvinte assinava tres fluxos, nenhum deles dela.
    //
    // Nada disto entra no Acervo. Primeiro se descobre O QUE chega neste
    // vinculo, depois se decide o que vale modelar — e a decisao muda com o
    // dado: um vinculo recem-pareado chegou a 251 chaves de app-state em
    // minutos, enquanto outro, criado para medir, ficou em UMA por tres horas.
    for (const fluxo of FLUXOS_DE_APP_STATE) {
      sock.ev.on(fluxo, ((dado: unknown) => {
        // O emissor NAO protege: excecao dentro do handler derruba o processo,
        // e o processo aqui e a captura. Observacao nunca pode custar Mensagem.
        try {
          const resumo = resumoDeAppState(dado);
          opcoes.registrar(`[app-state] ${fluxo} ${JSON.stringify(resumo)}`);
          // O resumo sai ESTRUTURADO para quem quiser decidir sobre ele. Sem
          // isto, quem precisasse classificar o evento teria de reparsear a
          // linha do log — que e formato de leitura humana, nao contrato.
          opcoes.aoObservar?.(fluxo, resumo);
          try {
            opcoes.aoEstado?.(fluxo, dado, resumo);
          } catch {
            opcoes.registrar(`[app-state] ${fluxo} (falhou ao processar estado)`);
          }
        } catch {
          opcoes.registrar(`[app-state] ${fluxo} (falhou ao resumir)`);
        }
        // A captura vem DEPOIS do resumo e num try PROPRIO: no mesmo try, uma
        // falha ao resumir pularia a captura, e e ela que carrega o valor que
        // a medicao precisa. Estourar aqui tambem nao pode custar Mensagem.
        try {
          opcoes.capturar?.(fluxo, dado);
        } catch {
          opcoes.registrar(`[app-state] ${fluxo} (falhou ao capturar)`);
        }
      }) as (dado: never) => void);
    }

    sock.ev.on('connection.update', ((u: ConexaoAtualizada) => {
      if (u.connection === 'open') {
        // A espera se reseta AQUI, e nao a cada tentativa: religacao que
        // conecta e cai em seguida nao pode voltar a insistir de 5 em 5s.
        espera = ESPERA_INICIAL;
        if (!conferirIdentidade(sock.user)) return;
        opcoes.registrar('conectado.');
        return;
      }
      if (u.connection !== 'close' || parado) return;

      const codigo = u.lastDisconnect?.error?.output?.statusCode;
      if (codigo === lib.DisconnectReason.loggedOut) {
        // O vinculo obsoleto sai da frente por MOVIMENTO, nunca por remocao:
        // se algum dia esta deteccao estiver errada, o que foi movido volta.
        // Medido em 01/09/2026: `creds.registered` fica true com o servidor
        // dizendo deslogado, e quem confia nesse campo nunca mais pede codigo.
        const obsoleto = `${opcoes.pastaDoVinculo}-obsoleto-${new Date().toISOString()}`;
        try {
          renameSync(opcoes.pastaDoVinculo, obsoleto);
          opcoes.registrar(`DESLOGADO. O vinculo foi movido para ${obsoleto}`);
        } catch {
          opcoes.registrar('DESLOGADO, e nao consegui mover o vinculo.');
        }
        parado = true;
        opcoes.registrar('pareie de novo para voltar a receber.');
        // Avisa quem chamou. Sem isto, quem chamou fica preso esperando um
        // sinal que nao vem, e o supervisor ve "no ar" um processo com o socket
        // morto — o pior dos desfechos, porque o verificador de fora demora um
        // ciclo inteiro para notar o que o processo ja sabe.
        opcoes.aoTerminar('vinculo invalidado pela plataforma');
        return;
      }

      opcoes.registrar(`conexao caiu (${codigo ?? '—'}); religando em ${espera / 1000}s`);
      // Renova a versao do cliente NA HORA da queda, e nao entre o timer e `abrir` (que e sincrono): a espera minima de 5 s
      // esconde a busca, e a religacao anuncia a versao que ela trouxe. A plataforma recusa versao aposentada com 405
      // (#1636), mas a primeira queda daquele dia foi 503: renova em toda queda, sem escolher codigo.
      void versaoDoCliente.renovar();
      agendado = setTimeout(abrir, espera);
      espera = Math.min(espera * 2, ESPERA_MAXIMA);
    }) as (dado: never) => void);
  };

  // Redundante de proposito com o `if (parado) return` de `abrir` (a recusa ja marcou `parado`): tirar esta
  // guarda nao muda nada observavel — mutante EQUIVALENTE, medido em 05/10/2026 —, e ela diz a intencao.
  if (!recusadaCedo) {
    // A versao viva e ESPERADA antes do primeiro socket (no maximo o prazo do resolvedor): sem ela o primeiro login anunciaria
    // a constante da biblioteca, que a plataforma pode ter aposentado. Conta recusada nao busca nada.
    await versaoDoCliente.renovar();
    abrir();
  }

  return {
    parar: (): void => {
      parado = true;
      if (agendado !== undefined) clearTimeout(agendado);
      pendentesAtual?.encerrar();
      // O conteudo em claro nao sobrevive a Conexao (#1420).
      memoriaDoEnvio?.limpar();
    },
    enviar: async (jid: string, conteudo: unknown): Promise<{ keyId: string } | undefined> => {
      if (sockAtual === undefined) return undefined;
      let resultado: Awaited<ReturnType<Socket['sendMessage']>>;
      try {
        resultado = await sockAtual.sendMessage(jid, conteudo);
      } catch (erro) {
        const codigo = (erro as { output?: { statusCode?: number } })?.output?.statusCode;
        if (codigo !== undefined && CODIGOS_DE_TRANSPORTE.has(codigo)) {
          return undefined;
        }
        throw erro;
      }
      const keyId = resultado?.key?.id;
      if (keyId === undefined) return undefined;
      // A mensagem MONTADA pela biblioteca, como ela a devolveu (#1420): e ela que o pedido de reenvio repete. Fora do
      // `try` do envio, de proposito: falhar ao guardar nunca desfaz o envio, que ja saiu; o pedido dela cai para o Acervo.
      guardarNaMemoria(keyId, resultado?.message, jid);
      return { keyId };
    },
  };
}

export interface OpcoesDeRetryDeMidia {
  /** Injetavel para teste. Por padrao, o import dinamico da biblioteca. */
  carregarBiblioteca?: () => Promise<unknown>;
}

/**
 * Baixa os bytes de uma Mensagem RECONSTITUIDA (por `reconstituirMensagemParaRetry`,
 * em `retry-de-midia.ts`, com `mediaKey` ja em `Buffer` de verdade) — o retry
 * de mídia ao vivo que falhou (#1084).
 *
 * NAO abre socket nenhum: medido em 29/09/2026, contra dois Anexos reais de
 * producao que tinham falhado no dia anterior, que `downloadMediaMessage` da
 * biblioteca baixa e decifra so com a mensagem e a referencia CDN (`url`/
 * `directPath`) que ela carrega — sem depender de conexao viva com a
 * plataforma. A URL declara cerca de 30 dias (medido decodificando o parametro
 * `oe`, epoch em hex), mas o servidor responde antes e o prazo real depende do
 * TIPO (medido em 18/10/2026): figurinha e audio ~15 dias, video e documento
 * menos de 21, imagem ~28. O retry tem uma janela de dias, nao uma corrida
 * contra minutos, e a janela util e a do tipo mais curto.
 *
 * Import DINAMICO, como em `conectar`: este caminho roda como comando de CLI
 * avulso (`malote midia reprocessar`), fora do processo do ouvinte, e importar
 * a biblioteca estaticamente carregaria a arvore inteira em todo comando.
 */
export async function baixarMidiaReconstituida(
  mensagem: unknown,
  opcoes: OpcoesDeRetryDeMidia = {},
): Promise<Buffer> {
  const carregar = opcoes.carregarBiblioteca ?? ((): Promise<unknown> => import('baileys'));
  const lib = (await carregar()) as Biblioteca;
  return lib.downloadMediaMessage(mensagem, 'buffer', {});
}

export interface OpcoesDeDecodificador {
  /** Injetavel para teste. Por padrao, o import dinamico da biblioteca. */
  carregarBiblioteca?: () => Promise<unknown>;
}

/**
 * O decodificador do texto claro de uma edicao cifrada (#1246): bytes de protobuf para um objeto simples.
 *
 * NAO depende de socket, no molde de `baixarMidiaReconstituida`: o receptor ao vivo e o `reprocessar-descartados`, que roda
 * com o ouvinte parado e sem Conexao, o recebem do mesmo jeito. O import e DINAMICO e acontece AQUI, na chamada, nunca na
 * carga do modulo: a biblioteca e a arvore inteira dela so entram em quem pede. O resultado e sincrono porque
 * `receberEvento` e: quem chama espera esta funcao ANTES de receber o primeiro evento.
 *
 * Os enums saem pelo NOME e os inteiros longos por numero, que e a forma do evento normalizado que o receptor ja le (o
 * tipo da edicao chega como `MESSAGE_EDIT`).
 */
export async function carregarDecodificador(opcoes: OpcoesDeDecodificador = {}): Promise<Decodificador> {
  const carregar = opcoes.carregarBiblioteca ?? ((): Promise<unknown> => import('baileys'));
  const lib = (await carregar()) as Biblioteca;
  const Mensagem = lib.proto.Message;
  return (bytes) => Mensagem.toObject(Mensagem.decode(bytes), { longs: Number, bytes: String, enums: String });
}
