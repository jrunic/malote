import {
  ehOpaco,
  leituraDaColetiva,
  leituraDaDireta,
  presencaDoCampoDaColetiva,
  presencaDoCampoDaDireta,
} from './par-do-outro-lado.js';
import type { Acervo } from '../../nucleo/acervo.js';
import { emOperacao } from '../../nucleo/trilha.js';
import { ehBancoOcupado } from '../../nucleo/erro-de-banco.js';
import {
  aprenderCorrespondencia,
  resolverEndereco,
  CorrespondenciaEmConflitoError,
} from '../../nucleo/correspondencia.js';
import { resolverEnderecoDeWhatsapp } from './resolver-celular.js';
import { enderecoDoParametro, registrarIdentificadorDeWhatsapp } from './endereco-de-whatsapp.js';
import { outraFormaDoCelular } from './celular-br.js';
import {
  anexoJaExiste,
  idDeMensagemPorExterno,
  registrarAnexo,
  registrarConversa,
  registrarMensagem,
  registrarParticipacao,
  registrarTransicao,
  registrarEtiqueta,
} from '../../nucleo/escrita.js';
import { lerMudancaDeEtiqueta, type MudancaDeEtiqueta } from './etiqueta-ao-vivo.js';
import { TOLERANCIA_DE_RELOGIO_AO_VIVO_MS } from '../../nucleo/instante.js';
import {
  gravarMetadadosDoEvento,
  lerMudancaDeMetadados,
  type MudancaDeMetadados,
} from './metadados-de-coletiva-ao-vivo.js';
import { nomeRepeteONumeroBrasileiro } from './nome-repete-numero-br.js';
import { registrarNome } from '../../nucleo/identidade.js';
import { registrarContatosCompartilhados } from '../../nucleo/contato-compartilhado.js';
import { lerCartaoAoVivo, lerCartaoMultiploAoVivo, type LeituraDeCartoes } from './contato-compartilhado.js';
import { leituraDoModelo } from './imagem-de-modelo.js';
import { EdicaoImplausivelError, registrarEdicao } from '../../nucleo/edicao.js';
import { decidirEdicao, lerEdicaoRecebida, type CausaDeEdicaoNaoGravada, type Decodificador } from './edicao.js';
import { ehCifrada, naturezaDoStub, textoDoStub } from './stubs-ao-vivo.js';
import { desembrulhar, VIRAM_MENSAGEM } from './conteudo-de-mensagem.js';
import { citacaoParaGravar } from './citacao.js';
import type { OrigemDaChegada } from '../../nucleo/chegada.js';
import { legendaDeImagemOuVideo } from './legenda.js';

/**
 * Recepcao ao vivo do WhatsApp: o evento vira escrita pelas portas do nucleo.
 *
 * O adaptador NAO abre banco, NAO decide identidade e NAO importa a biblioteca
 * de recepcao — ele recebe a mensagem ja decodificada. E o que permite testa-lo
 * sem socket, e o que mantem a biblioteca confinada ao processo que a usa.
 *
 * Ele traduz endereco, monta a entrada e chama a porta — a MESMA que a
 * importacao usa. E isso que faz os dois caminhos convergirem sem codigo de
 * convergencia.
 *
 * Toda decisao aqui cita a medicao de 02/09/2026, sobre 11h23 de captura contra
 * conta real.
 */

/** A forma da chave, medida na captura. */
export interface ChaveRecebida {
  remoteJid: string;
  id: string;
  fromMe: boolean;
  /** Endereco do autor numa Conversa coletiva, na forma que a Fonte escolher. */
  participant?: string;
  /** O MESMO autor na forma canonica. Presente em 364 de 370 casos. Nome da 6.7.24. */
  participantPn?: string;
  /** A OUTRA forma do autor (nome da linha 7.x): telefone quando `participant` e opaco, opaca quando e telefone. */
  participantAlt?: string;
  /**
   * O companheiro da Conversa DIRETA: o canonico de quem `remoteJid` nomeia em
   * forma opaca. Campo distinto de `participantPn`, e a #775 nomeava so aquele.
   */
  senderPn?: string;
  /** A OUTRA forma do endereco da Conversa direta (nome da linha 7.x): so vale na direcao certa (`par-do-outro-lado.ts`). */
  remoteJidAlt?: string;
  /** O modo de enderecamento que a linha 7.x declara na chave (`lid` ou `pn`); so descreve, a regra decide pela forma. */
  addressingMode?: string;
}

export interface MensagemRecebida {
  key: ChaveRecebida;
  messageTimestamp: number;
  pushName?: string;
  /**
   * O conteudo. Pode vir AUSENTE ou explicitamente NULO — a Fonte manda as
   * duas coisas, e elas nao sao a mesma. Medido em 04/09/2026 contra acervo
   * real de captura ao vivo: 99 eventos com conteudo nulo em 410.710, cerca de
   * 1 em 4.000. Declarar so `?` fazia o tipo mentir sobre o fio, e a guarda que
   * so testava `undefined` derrubava a recepcao.
   */
  message?: Record<string, unknown> | null;
  /** Tipo de evento administrativo. Chega como nome OU como numero. */
  messageStubType?: string | number;
  /** Os alvos do evento — enderecos, na forma que a Fonte escolher. */
  messageStubParameters?: string[] | null;
}

/**
 * Um evento que a recepcao NAO gravou como Mensagem, com o porque.
 *
 * `motivo` e o mesmo rotulo que `ignorados` usa (o tipo do conteudo, `cifrada`,
 * `status`, os rotulos das Etiquetas), mais `recusado`; `protocolMessage` leva o
 * tipo do protocolo. `ruido` marca o que a recepcao sabe ser protocolo sem dado:
 * e CONTADO, nunca guardado.
 */
export interface EventoDescartado {
  motivo: string;
  /** A causa da recusa (`recusado`) ou de a edicao nao ter sido gravada (#1246). So rotulo, nunca texto de conversa. */
  causa?: string;
  ruido: boolean;
  evento: MensagemRecebida;
}

/**
 * O ruido de protocolo conhecido, num so lugar. Cifrada e reenviada decifrada pela
 * biblioteca (90 de 4.167 eventos, 02/09/2026); status e decisao do Titular (#1094);
 * distribuicao de chave SOZINHA nao tem dado (6.231 no Acervo real). Atencao: a
 * distribuicao de chave que ACOMPANHA conteudo nao chega aqui, e `tipoDeConteudo`.
 *
 * Os cinco rotulos de protocolo da #1234 foram medidos na guarda do evento cru em
 * 17/10/2026 (12 a 17/10, so estrutura, nenhum texto lido): o compartilhamento de chave de
 * estado traz o MATERIAL da chave e nada mais (5 de 512 eventos); o aviso de mídia traz so
 * endereco e resumo do arquivo, sem a chave de decifracao (5); a resposta de sincronizacao
 * de mensagens temporarias (2) e o pedido de boas-vindas (1) sao protocolo puro; o aviso
 * de historico traz so contagens (15). Todos continuam CONTADOS por dia. Fica de fora, por
 * decisao: `protocolMessage:REVOKE` (unica fonte para um dia modelar a Mensagem apagada). O pai
 * de album (`albumMessage`, #1190) entrou depois: so diz quantos itens o album tem, e os filhos chegam
 * como imagem e video normais, cada um ligado ao pai (28 de 32 albuns completos por essa ligacao e mais 1
 * sem ela, medido em 17/10/2026). Continua CONTADO.
 */
const MOTIVOS_DE_RUIDO: ReadonlySet<string> = new Set([
  'cifrada',
  'status',
  'senderKeyDistributionMessage',
  'protocolMessage:APP_STATE_SYNC_KEY_SHARE',
  'protocolMessage:REQUEST_WELCOME_MESSAGE',
  'protocolMessage:EPHEMERAL_SYNC_RESPONSE',
  'protocolMessage:MEDIA_NOTIFY_MESSAGE',
  'messageHistoryNotice',
  'albumMessage',
]);

/**
 * O motivo de um tipo ignorado. `protocolMessage` esconde varias coisas
 * (revogacao, material de chave de estado, historico), e um balde so nao mede
 * nada: leva o `type` do protocolo, a mesma leitura que a Etiqueta ja faz. Os
 * demais tipos seguem pelo nome.
 */
function motivoDoTipo(tipo: string, message: Record<string, unknown> | null | undefined): string {
  if (tipo !== 'protocolMessage') return tipo;
  const protocolo = message?.['protocolMessage'];
  if (protocolo === null || typeof protocolo !== 'object') return tipo;
  const subtipo = (protocolo as Record<string, unknown>)['type'];
  return typeof subtipo === 'string' || typeof subtipo === 'number' ? `${tipo}:${String(subtipo)}` : tipo;
}

function descartar(
  relato: RelatoDeRecepcao,
  evento: MensagemRecebida,
  motivo: string,
  causa?: string,
): void {
  relato.descartados.push({
    motivo,
    ruido: MOTIVOS_DE_RUIDO.has(motivo),
    evento,
    ...(causa !== undefined ? { causa } : {}),
  });
}

export interface OpcoesDeRecepcao {
  agora: number;
  /**
   * De onde vem este lote, para o Diario de Chegadas. OBRIGATORIA: esta funcao serve a recepcao ao vivo, a drenagem do
   * derrame pelo proprio ouvinte (`ao-vivo`) e os reprocessamentos de lote derramado e de descartados (`reprocesso`),
   * e so quem chama sabe qual dos dois e. Chamador que a esquecesse nao compila.
   */
  origemDaChegada: OrigemDaChegada;
  /**
   * A Configuracao da conta que este processo escuta. OBRIGATORIA: um ouvinte
   * escuta UMA conta, e sem ela a Conversa direta nao sabe de qual fio e.
   */
  configuracao: { id: string; fonte: 'whatsapp' };
  /**
   * O decodificador do texto claro da edicao cifrada (#1246). Vem do portao da biblioteca, que e o unico que a importa;
   * sem ele a edicao cifrada nao se grava (causa `sem-decodificador`) e segue descartada e guardada. A edicao aberta nao o usa.
   */
  decodificar?: Decodificador;
  /**
   * O endereco CANONICO da propria conta (#1334). Com ele a Citacao diz se a citada foi enviada pela conta (sem autor,
   * direcao `enviada`) ou recebida; sem ele a direcao da citada que o Acervo nao tem fica nula.
   */
  enderecoDaConta?: string;
}

export interface RelatoDeRecepcao {
  gravados: number;
  /** O que nao entrou, com a causa. Nunca silencio. */
  recusados: { idExterno: string; causa: string }[];
  /** Correspondencias que a Fonte contradisse. Achado, nao erro. */
  conflitos: { alternativo: string; gravado: string; novo: string }[];
  /**
   * Conflitos do par da Conversa DIRETA (#1439): EVENTOS cujo campo do companheiro contradiz o par do opaco (outro numero).
   * Conta eventos, nao pares: o contato que troca de numero conta um por Mensagem recebida, para sempre. So contagem,
   * nunca o endereco (o ouvinte o escreve numa linha de registro): o primeiro par fica e a Mensagem entra assim mesmo.
   */
  conflitosDaDireta: number;
  /** Tipos ignorados por nao serem Mensagem, contados por tipo. */
  ignorados: Record<string, number>;
  /**
   * Cada evento que NAO virou Mensagem (descartado ou recusado), com o motivo.
   * Nao inclui `parametro-sem-endereco`: la o evento ja e Mensagem.
   */
  descartados: EventoDescartado[];
  /** Transicoes de Participacao que NASCERAM nesta recepcao. */
  transicoes: number;
  /**
   * Mensagens GRAVADAS so por causa da tolerancia de relogio (#1204): o instante delas esta a frente do relogio local, e
   * sem a janela teriam sido recusadas. A reentrega nao conta (a Mensagem ja existia). So numero: e a medicao de campo
   * que diz se a janela esta larga ou estreita, e o Acervo nao guarda a hora de chegada.
   */
  mensagensPelaJanela: number;
  /** Metadados de Coletiva que MUDARAM nesta recepcao pelo evento de grupo (nunca o texto: assunto e descricao sao texto de conversa). */
  metadadosDeColetiva: number;
  /** Eventos de grupo cujo texto ja era o gravado. */
  metadadosRepetidos: number;
  /** Eventos de grupo que NAO gravaram metadados, por motivo: `fora-de-grupo`, `forma-vazia`. So contagem. */
  metadadosIgnorados: Record<string, number>;
  /** Etiquetas de Participacao que NASCERAM nesta recepcao (nunca o texto delas). */
  etiquetas: number;
  /** Destas, as que sao REMOCAO (texto vazio). */
  etiquetasRemovidas: number;
  /** Contatos Compartilhados que nasceram nesta passada. So contagem: o texto do cartao nunca vai a relatorio. */
  contatosCompartilhados: number;
  /** Cartoes ilegiveis ou sem nome, recusados. */
  contatosCompartilhadosRecusados: number;
  /** Edicoes de Mensagem que NASCERAM nesta passada (#1246). So contagem: o texto da edicao nunca vai a relatorio. */
  edicoes: number;
  /** Edicoes cujo evento ja estava gravado (reentrega). */
  edicoesRepetidas: number;
  /** Edicoes que NAO foram gravadas, por causa. So rotulo e contagem; o evento segue descartado e guardado cru. */
  edicoesNaoGravadas: Partial<Record<CausaDeEdicaoNaoGravada, number>>;
  /**
   * Etiquetas da PROPRIA conta cujo endereco a Configuracao ainda nao conferiu:
   * contadas e NAO gravadas. O autor proprio chega em LID, e sem o Endereco da
   * Conta o LID nao resolve para o JID; gravar sob o LID criaria uma identidade
   * a parte para a propria conta.
   */
  etiquetasDaContaSemEndereco: number;
  /**
   * Nomes recusados por apenas repetirem o PROPRIO endereco.
   *
   * Contado aqui, e nao no relatorio de importacao, porque ao vivo nao ha
   * relatorio: sem este campo a recusa seria silenciosa no caminho continuo.
   */
  nomesQueRepetemOEndereco: number;
  /**
   * Vigilancia da fonte de correspondencia de endereco — a #775.
   *
   * O produto aprende a correspondencia entre as duas formas de endereco a
   * partir do campo que a Fonte manda JUNTO do evento. Se ela parar de mandar,
   * o aprendizado para e NADA acusa: o ouvinte nao trava, nao reinicia, nao
   * some do watchdog de silencio. So empobrece — e cada endereco novo visto so
   * na forma opaca vira uma identidade que nunca sera ligada a pessoa certa.
   *
   * SAO DUAS POPULACOES, e nao uma: `participantPn` acompanha a Conversa
   * coletiva e `senderPn` a direta. Medido em 12/09/2026 no Acervo de producao,
   * em setembro: 95,2% de par na coletiva contra 28,6% na direta. Somar as duas
   * diluiria a menor na maior e reproduziria a cegueira que esta contagem
   * existe para acabar.
   *
   * Contagem crua, sem juizo: quem compara com a linha de base e alarma e a
   * frota. Mesma fronteira do timer da varredura e do watchdog de silencio.
   */
  correspondencia: ContagemDeCorrespondencia;
  /** A contagem de par utilizavel do mesmo lote (#1641). */
  parUtilizavel: ContagemDeParUtilizavel;
  /**
   * Anexos que nasceram `nunca-obtido` NESTA passada, com o INDICE da
   * Mensagem de origem no lote de entrada (`mensagens`, no parametro desta
   * funcao) — nao um id externo.
   *
   * A #1068: quem baixa os bytes e o modulo de conexao, unico autorizado a
   * falar com a biblioteca — e ele so tem o lote CRU, por posicao, porque o
   * round-trip de JSON que normaliza a mensagem destroi o `mediaKey` binario
   * que o decrypt exige. O indice e o que liga as duas pontas sem o adaptador
   * conhecer a biblioteca.
   */
  anexosNuncaObtidos: { indice: number; anexoId: string; tipo: string }[];
}

/**
 * A contagem de par UTILIZAVEL (#1641), irma da contagem crua: quantos eventos trouxeram a outra forma na DIRECAO certa
 * (principal opaco, outra forma em telefone, Mensagem recebida). A crua mede o que a Fonte entregou; esta, o que o
 * aprendizado consegue usar. Objeto a parte para a crua manter a forma e a serie de 30 dias.
 */
export interface ContagemDeParUtilizavel {
  coletiva: number;
  direta: number;
}

export interface ContagemDeCorrespondencia {
  /** Eventos de Conversa coletiva cujo autor veio em forma opaca. */
  coletivaOpaca: number;
  /** Destes, quantos trouxeram o canonico junto. */
  coletivaComPar: number;
  /** Eventos de Conversa direta cujo endereco veio em forma opaca. */
  diretaOpaca: number;
  /** Destes, quantos trouxeram o canonico junto. */
  diretaComPar: number;
}

const FONTE = 'whatsapp';

/**
 * Os pares da Conversa DIRETA que o lote ensina (#1439): o endereco opaco da Conversa (alternativo) e o telefone do
 * companheiro que a Fonte declara junto (`senderPn`), que vira canonico depois de resolvido. So a Mensagem RECEBIDA ensina:
 * a biblioteca preenche o campo em qualquer mensagem decodificada, e na enviada ele seria o telefone da PROPRIA conta, que
 * apontaria o contato para o Titular (medido em 08/11/2026: 0 de 679 enviadas o trazem, e a regra nao se apoia nisso).
 * Sem o campo, ou com ele vazio ou fora da forma de telefone (`TELEFONE`), nao ha par.
 *
 * O evento que NAO se decifra ensina tambem, de proposito: a biblioteca monta a chave, e o campo com ela, ANTES da
 * decifra (o atributo da stanza), entao o telefone e o mesmo que o da Mensagem legivel. E a regra da coletiva.
 *
 * O PRE-FILTRO e o do aprendizado da agenda (`estado-ao-vivo.ts`): so entra o opaco que AINDA NAO resolve, e por isso a
 * Operacao de aprendizado so abre com par novo. Sem ele, toda Mensagem do contato abriria uma Operacao vazia (a coletiva,
 * que nao o tem, abriu 21.655 em 7 dias para cerca de 126 pares). O opaco que ja tem par so e COMPARADO, lendo: o mesmo
 * numero nao faz nada, outro numero e conflito, contado (por EVENTO) e nunca Operacao.
 */
function paresDaConversaDireta(
  acervo: Acervo,
  mensagens: readonly MensagemRecebida[],
): { novos: Array<{ alternativo: string; telefone: string }>; conflitos: number } {
  const novos: Array<{ alternativo: string; telefone: string }> = [];
  let conflitos = 0;
  for (const m of mensagens) {
    // A leitura decide a direcao: o opaco no endereco da Conversa (a coletiva tem endereco de grupo e o autor dela segue
    // pelo campo dele), a Mensagem recebida e a outra forma em telefone. Os dois nomes do campo divergentes sao conflito.
    const leitura = leituraDaDireta(m.key);
    if (leitura.estado === 'conflito') {
      conflitos += 1;
      continue;
    }
    if (leitura.estado !== 'par') continue;
    const remoteJid = m.key.remoteJid;
    const gravado = resolverEndereco(acervo, FONTE, remoteJid);
    if (gravado === remoteJid) novos.push({ alternativo: remoteJid, telefone: leitura.telefone });
    else if (!mesmoNumero(gravado, leitura.telefone)) conflitos += 1;
  }
  return { novos, conflitos };
}

/**
 * O telefone do campo e o numero que o par ja guarda? Le, sem resolver por `resolverEnderecoDeWhatsapp`: ele grava o par
 * do celular quando falta, e abriria uma Operacao para um opaco que ja tem par. As formas com e sem o nono digito do
 * mesmo celular contam como o mesmo numero; o par do opaco nunca aponta para uma forma alternativa (nenhuma cadeia nos
 * quatro Acervos medidos em 08/11/2026), entao as duas formas do numero sao o que o resolvedor devolveria.
 */
function mesmoNumero(gravado: string, telefone: string): boolean {
  return telefone === gravado || outraFormaDoCelular(telefone) === gravado;
}


/**
 * Tipos de conta comercial que viram Mensagem SO quando a leitura do texto devolve um corpo nao
 * vazio (#1235): a mensagem interativa (texto e um botao de link) e a mensagem de modelo (corpo,
 * as vezes cabecalho com imagem, rodape e botoes). Medidos em 17/10/2026 na guarda do evento cru
 * (104 eventos, so estrutura): chegam sozinhos no evento e todos tinham corpo.
 *
 * Nao estao em `VIRAM_MENSAGEM` de proposito: gravar uma Mensagem vazia trava o identificador do
 * evento (a idempotencia por fonte e id externo) contra um reprocessar futuro que leia o corpo
 * direito. Figurinha e localizacao nao tem corpo a ler; estes dois tem. Sem corpo, seguem
 * ignorados e guardados cru, com o rotulo do tipo.
 */
const VIRAM_MENSAGEM_COM_CORPO = new Set(['interactiveMessage', 'templateMessage']);

/** Tipos de conteudo que carregam Anexo, medidos na captura. */
const COM_ANEXO = [
  'imageMessage',
  'videoMessage',
  'audioMessage',
  'stickerMessage',
  'documentMessage',
];

/** O tipo principal do evento, ou `null` quando nao ha conteudo. */
/**
 * Chaves que ACOMPANHAM o conteudo e nunca sao o tipo principal.
 *
 * `senderKeyDistributionMessage` entrou em 04/09/2026, medido contra acervo
 * real de captura ao vivo numa janela de 4,5 meses: ela aparece em 174.490
 * eventos e **168.259 deles tem conteudo real junto** — 59.623 textos, 24.727
 * imagens, 14.602 videos. Ela vem PRIMEIRA no objeto em 165.096 dos casos, e a
 * classificacao devolvia a primeira chave: a Mensagem inteira era descartada em
 * silencio, no caminho ao vivo tambem.
 *
 * O criterio que separa decoracao de tipo e a razao entre acompanhando e
 * sozinha — 27 para 1 aqui. Chave que quase sempre viaja junto de outra nao e
 * o assunto da Mensagem.
 */
const ACOMPANHAM = new Set(['messageContextInfo', 'senderKeyDistributionMessage']);


function tipoDeConteudo(rotulada: Record<string, unknown> | undefined | null): string | null {
  // `== null` de proposito: apanha ausente E nulo de uma vez. A Fonte entrega
  // os dois, e tratar so um foi o defeito.
  const message = desembrulhar(rotulada);
  if (message == null) return null;
  const chaves = Object.keys(message);
  const principal = chaves.find((k) => !ACOMPANHAM.has(k));
  if (principal !== undefined) return principal;
  // So acompanhantes. Distribuicao de chave SOZINHA e evento de protocolo, nao
  // Mensagem — devolve-la faz a classificacao ignora-la, como ja fazia. Sao
  // 6.231 no mesmo acervo, e trata-los como conteudo vazio criaria seis mil
  // Mensagens sem nada dentro.
  if (chaves.includes('senderKeyDistributionMessage')) return 'senderKeyDistributionMessage';
  // `messageContextInfo` sozinho segue devolvendo nulo, exatamente como antes:
  // corrigir um defeito nao e hora de mudar o que ja estava decidido.
  return null;
}

function textoDe(rotulada: Record<string, unknown> | undefined | null): string | undefined {
  const message = desembrulhar(rotulada);
  if (message == null) return undefined;
  const direto = message['conversation'];
  if (typeof direto === 'string') return direto;
  const estendido = message['extendedTextMessage'];
  if (estendido !== null && typeof estendido === 'object') {
    const t = (estendido as Record<string, unknown>)['text'];
    if (typeof t === 'string') return t;
  }
  // A legenda do documento e o texto da Mensagem (so vem embrulhada).
  const documento = message['documentMessage'];
  if (documento !== null && typeof documento === 'object') {
    const legenda = (documento as Record<string, unknown>)['caption'];
    if (typeof legenda === 'string' && legenda !== '') return legenda;
  }
  // A legenda da imagem e do video (#1530) e o texto da Mensagem, como a do documento: ela chega no objeto da propria
  // midia e a recepcao a guardava so no Conteudo Bruto. Vazia ou so de espacos nao e legenda (o texto segue nulo).
  const legendaDeMidia = legendaDeImagemOuVideo(message);
  if (legendaDeMidia !== undefined) return legendaDeMidia;
  // O CORPO da mensagem de conta comercial (#1235), nas tres posicoes medidas. Rodape, titulo, botoes, links e a
  // imagem do cabecalho ficam so no Conteudo Bruto.
  return (
    textoEm(message, ['interactiveMessage', 'body', 'text']) ??
    textoEm(message, ['templateMessage', 'interactiveMessageTemplate', 'body', 'text']) ??
    textoEm(message, ['templateMessage', 'hydratedTemplate', 'hydratedContentText'])
  );
}

/** O texto nao vazio no fim de uma sequencia de chaves, ou `undefined` se faltar qualquer elo ou se for vazio. */
function textoEm(raiz: Record<string, unknown>, chaves: readonly string[]): string | undefined {
  let atual: unknown = raiz;
  for (const chave of chaves) {
    if (atual === null || typeof atual !== 'object') return undefined;
    atual = (atual as Record<string, unknown>)[chave];
  }
  return typeof atual === 'string' && atual !== '' ? atual : undefined;
}

/**
 * Se o endereco e de Conversa COLETIVA — grupo ou lista de transmissao.
 *
 * A REGRA NASCEU DE UMA DIVERGENCIA MEDIDA, e nao de gosto. Ate 08/09/2026 a
 * recepcao ao vivo decidia so por `@g.us`, e a importacao de material por
 * `ZSESSIONTYPE != 0` (material.ts). Os dois discordavam em broadcast e
 * status. Contra o Acervo real, com 1.429.620 Mensagens:
 *
 *   1.054 Conversas de broadcast/status marcadas COLETIVA (vieram da importacao)
 *      11 marcadas DIRETA           (vieram daqui)
 *
 * Enquanto o lookup ignorava a natureza, quem chegasse segundo encontrava a
 * linha do primeiro e a divergencia era inofensiva por acidente. Com a chave
 * por natureza, o mesmo endereco vira DUAS Conversas — e a guarda que impede
 * isso passou a BLOQUEAR a importacao da segunda conta. Foi assim que apareceu.
 *
 * SUPERADO em 29/09/2026 (#1094), so para o feed de status: o criterio 11a da
 * spec do #825 dizia que ele cai do lado compartilhado (coletiva). Decisao do
 * Titular: "status nao faz sentido em malote" — o mesmo feed que a #1069 ja
 * passou a descartar por completo no caminho de importacao. `enderecoEhColetivo`
 * NAO VE MAIS status — quem descarta o evento inteiro, antes de chegar aqui, e
 * `enderecoEhFeedDeStatus` no laco principal de `receberEvento`. Lista de
 * transmissao (`@broadcast`) nao e tocada pela reversao: tem Mensagem real
 * (29.035 medidas em #825/#826) e continua coletiva.
 */
export function enderecoEhColetivo(endereco: string): boolean {
  return endereco.endsWith('@g.us') || endereco.endsWith('@broadcast');
}

/**
 * O feed de Status/Stories de um contato — nunca chat de verdade.
 *
 * Duas formas conhecidas: `<numero>@status` (a que a importacao ja traz) e
 * `<lid>@lid.status` (a variante em LID, que `@status` sozinho nao casa). A
 * #1069 ja descarta esse feed na importacao (`material.ts`); esta funcao e o
 * espelho no caminho ao vivo — decisao do Titular em 29/09/2026, revertendo o
 * criterio 11a do #825.
 */
export function enderecoEhFeedDeStatus(endereco: string): boolean {
  return endereco.endsWith('@status') || endereco.endsWith('.status');
}

export function receberEvento(
  acervo: Acervo,
  mensagens: readonly MensagemRecebida[],
  opcoes: OpcoesDeRecepcao,
): RelatoDeRecepcao {
  const relato: RelatoDeRecepcao = {
    gravados: 0,
    recusados: [],
    conflitos: [],
    conflitosDaDireta: 0,
    ignorados: {},
    descartados: [],
    transicoes: 0,
    mensagensPelaJanela: 0,
    metadadosDeColetiva: 0,
    metadadosRepetidos: 0,
    metadadosIgnorados: {},
    etiquetas: 0,
    etiquetasRemovidas: 0,
    contatosCompartilhados: 0,
    contatosCompartilhadosRecusados: 0,
    edicoes: 0,
    edicoesRepetidas: 0,
    edicoesNaoGravadas: {},
    etiquetasDaContaSemEndereco: 0,
    nomesQueRepetemOEndereco: 0,
    correspondencia: {
      coletivaOpaca: 0,
      coletivaComPar: 0,
      diretaOpaca: 0,
      diretaComPar: 0,
    },
    parUtilizavel: { coletiva: 0, direta: 0 },
    anexosNuncaObtidos: [],
  };

  // Conta ANTES de qualquer escrita, e sobre o lote INTEIRO: o que se mede aqui
  // e o que a FONTE entregou, nao o que o Acervo aceitou. Evento recusado, ou
  // derramado por Acervo ocupado, continua sendo evidencia de que a fonte da
  // correspondencia esta viva — e contar depois da gravacao faria a metrica
  // cair junto com a disponibilidade da base, medindo outra coisa.
  for (const m of mensagens) {
    if (ehOpaco(m.key.participant)) {
      relato.correspondencia.coletivaOpaca += 1;
      if (presencaDoCampoDaColetiva(m.key)) relato.correspondencia.coletivaComPar += 1;
      if (leituraDaColetiva(m.key).estado === 'par') relato.parUtilizavel.coletiva += 1;
    } else if (ehOpaco(m.key.remoteJid)) {
      relato.correspondencia.diretaOpaca += 1;
      if (presencaDoCampoDaDireta(m.key)) relato.correspondencia.diretaComPar += 1;
      if (leituraDaDireta(m.key).estado === 'par') relato.parUtilizavel.direta += 1;
    }
  }

  // PRIMEIRA PASSADA: aprende TODAS as correspondencias do lote, antes que
  // qualquer endereco seja escrito.
  //
  // A ordem nao e livre, e a Restricao do repositorio ja dizia por que: quem
  // aprende correspondencia tem de aprende-la ANTES do laco que escreve
  // endereco. A ordem do lote e da Fonte, nao nossa — o evento que move uma
  // pessoa pode chegar antes da mensagem que revela as duas formas do endereco
  // dela. Aprendendo dentro do laco, aquele evento grava a forma alternativa; e
  // ao reprocessar o mesmo lote, ele resolve para a canonica e nasce uma
  // SEGUNDA linha para o mesmo fato.
  //
  // Medido em 02/09/2026 contra a captura real, sobre 1.018.130 Mensagens: a
  // segunda passagem criou 10 Transicoes novas, e as 10 eram exatamente os
  // pares em que a mesma pessoa aparecia nas duas formas sob o mesmo evento.
  // A Mensagem nao sofria — a chave de conflito dela nao inclui o autor.
  //
  // Isto NAO resolve o caso entre lotes: evento recebido as 10h com endereco
  // ainda desconhecido continua gravado na forma alternativa quando a
  // correspondencia chega as 11h. Essa e a resolucao retroativa, que e do ciclo
  // 12, e `conferirTransicoesRepetidas` a mede.
  //
  //    UMA Operacao para o lote inteiro, e nao uma por par: aprender endereco e
  //    ingestao, como a recepcao, e um ouvinte que roda por meses geraria uma
  //    Operacao por pessoa vista de outra forma.
  //
  //    O envelope so abre se houver o que aprender. A forma do lote no aceite
  //    NAO e a forma do lote em producao: la a porta e chamada uma vez com
  //    milhares de mensagens, e ao vivo ela e chamada por evento, quase sempre
  //    com uma. Abrindo ansiosamente, cada mensagem recebida geraria DUAS
  //    Operacoes — a do evento e uma de aprendizado vazia, porque so Conversa
  //    coletiva traz o par. Num ouvinte que roda por meses, isso dobra a trilha
  //    com lixo, que e o que este envelope existe para evitar.
  //
  //    A Conversa DIRETA (#1439) entra no MESMO envelope: o par do opaco e aprendido antes do laco que escreve, e por
  //    isso o proprio evento que traz o campo ja vai para a Conversa por telefone (o corte do criterio 7).
  const comPar: Array<{ alternativo: string; telefone: string }> = [];
  for (const m of mensagens) {
    const leitura = leituraDaColetiva(m.key);
    if (leitura.estado === 'conflito') {
      // Os dois nomes do campo divergentes: nao aprende; o achado entra na lista do relato (#1641).
      relato.conflitos.push({
        alternativo: m.key.participant as string,
        gravado: leitura.antigo,
        novo: leitura.novo,
      });
    } else if (leitura.estado === 'par') {
      comPar.push({ alternativo: m.key.participant as string, telefone: leitura.telefone });
    }
  }
  const daDireta = paresDaConversaDireta(acervo, mensagens);
  relato.conflitosDaDireta += daDireta.conflitos;
  if (comPar.length > 0 || daDireta.novos.length > 0) {
    emOperacao(
      acervo,
      {
        natureza: 'aprender-endereco-ao-vivo',
        reversibilidade: 'irreversivel',
        registraEfeito: false,
      },
      () => {
        for (const p of comPar) {
          try {
            aprenderCorrespondencia(acervo, {
              fonte: FONTE,
              alternativo: p.alternativo,
              // A forma do celular ja resolvida: o par LID aponta para a canonica, nunca para a crua (cadeia).
              canonico: resolverEnderecoDeWhatsapp(acervo, p.telefone),
            });
          } catch (erro) {
            if (!(erro instanceof CorrespondenciaEmConflitoError)) throw erro;
            relato.conflitos.push({
              alternativo: erro.alternativo,
              gravado: erro.gravado,
              novo: erro.novo,
            });
          }
        }
        for (const p of daDireta.novos) {
          try {
            aprenderCorrespondencia(acervo, {
              fonte: FONTE,
              alternativo: p.alternativo,
              // O telefone ja resolvido, como na coletiva: o par do opaco nunca aponta para a forma crua (cadeia).
              canonico: resolverEnderecoDeWhatsapp(acervo, p.telefone),
            });
          } catch (erro) {
            // O mesmo opaco com OUTRO numero no mesmo lote: o primeiro fica, a Mensagem entra, e o achado e contado. O
            // resolvedor ja rodou para o segundo numero: se e celular, o par das duas formas DELE fica (e verdadeiro).
            if (!(erro instanceof CorrespondenciaEmConflitoError)) throw erro;
            relato.conflitosDaDireta += 1;
          }
        }
      },
    );
  }

  for (const [indice, m] of mensagens.entries()) {
    // Cifrada nao vira Mensagem: gravar o envelope vazio travaria o
    // identificador contra quem souber preencher depois. `registrarMensagem` e
    // primeiro escritor vence — o backup que trouxesse a MESMA mensagem
    // decifrada seria descartado como ja existente. Medido em 02/09/2026: 90
    // dos 4.167 eventos de 11h23 de captura.
    if (ehCifrada(m.messageStubType)) {
      relato.ignorados['cifrada'] = (relato.ignorados['cifrada'] ?? 0) + 1;
      descartar(relato, m, 'cifrada');
      continue;
    }

    // Feed de Status/Stories nao e chat de verdade — #1094, espelhando a
    // #1069 que ja descarta o mesmo feed na importacao. Descartado ANTES de
    // resolver endereco ou abrir Operacao: nenhuma Conversa, nenhuma
    // Mensagem, para nenhuma das duas formas conhecidas.
    if (enderecoEhFeedDeStatus(m.key.remoteJid)) {
      relato.ignorados['status'] = (relato.ignorados['status'] ?? 0) + 1;
      descartar(relato, m, 'status');
      continue;
    }

    // A EDICAO de Mensagem (#1246) e um ramo PROPRIO e vem ANTES do descarte por tipo: chega como `secretEncryptedMessage`
    // (cifrada) ou `protocolMessage` (aberta), que o descarte abaixo ignoraria. Decide LENDO e so abre a Operacao para
    // gravar. Tudo o que impede a gravacao vira uma causa, e o evento segue descartado, contado e guardado cru.
    const edicao = lerEdicaoRecebida(m);
    if (edicao !== null) {
      const tipoDoEnvelope = tipoDeConteudo(m.message) ?? 'edicao';
      const naoGravada = (causa: CausaDeEdicaoNaoGravada): void => {
        relato.edicoesNaoGravadas[causa] = (relato.edicoesNaoGravadas[causa] ?? 0) + 1;
        relato.ignorados[tipoDoEnvelope] = (relato.ignorados[tipoDoEnvelope] ?? 0) + 1;
        descartar(relato, m, motivoDoTipo(tipoDoEnvelope, m.message), causa);
      };
      if (edicao === 'envelope-incompleto') {
        naoGravada(edicao);
        continue;
      }
      try {
        const decisao = decidirEdicao(acervo, FONTE, m, edicao, opcoes.decodificar);
        if ('recusar' in decisao) {
          naoGravada(decisao.recusar);
          continue;
        }
        const r = emOperacao(
          acervo,
          { natureza: 'receber-ao-vivo', reversibilidade: 'irreversivel', registraEfeito: false },
          () =>
            registrarEdicao(acervo, {
              ...decisao.gravar,
              origemDaChegada: opcoes.origemDaChegada,
              agora: opcoes.agora,
              toleranciaDeRelogioMs: TOLERANCIA_DE_RELOGIO_AO_VIVO_MS,
            }),
        );
        if (r.gravou) relato.edicoes += 1;
        else relato.edicoesRepetidas += 1;
      } catch (erro) {
        if (ehBancoOcupado(erro)) throw erro;
        if (erro instanceof EdicaoImplausivelError) {
          naoGravada('instante-implausivel');
          continue;
        }
        relato.recusados.push({ idExterno: m.key.id, causa: String(erro) });
        descartar(relato, m, 'recusado', String(erro));
      }
      continue;
    }

    // A Etiqueta de Participacao e um ramo PROPRIO e vem ANTES do descarte por tipo:
    // ela chega como protocolMessage, que o descarte abaixo ignora e conta.
    // Decide LENDO (sem Operacao) e so abre a Operacao se for gravar, como o
    // resto da recepcao faz por evento.
    const mudanca = lerMudancaDeEtiqueta(m);
    let aGravar: EtiquetaDecidida | null = null;
    if (mudanca !== null) {
      // Dentro de try, como o resto da recepcao: falha de leitura que nao e banco ocupado vira
      // `recusado` e nao derruba o lote (banco ocupado sobe, para o derrame).
      try {
        aGravar = decidirEtiqueta(acervo, m, relato);
      } catch (erro) {
        if (ehBancoOcupado(erro)) throw erro;
        relato.recusados.push({ idExterno: m.key.id, causa: String(erro) });
        descartar(relato, m, 'recusado', String(erro));
        continue;
      }
      if (aGravar === null) continue;
    }

    // Os Metadados de Coletiva (#1160, fatia C) sao um ramo ADITIVO: o evento de grupo segue para a gravacao da
    // Mensagem sem texto (o Conteudo Bruto guarda o evento original, e o repo nunca perde o dado original), e os
    // metadados se gravam na MESMA Operacao. Decide LENDO; o que nao grava e contado por motivo.
    let metadadosAGravar: MudancaDeMetadados | null = null;
    const metadados = lerMudancaDeMetadados(m);
    if (metadados !== null) {
      if (!metadados.grupo.endsWith('@g.us')) {
        relato.metadadosIgnorados['fora-de-grupo'] = (relato.metadadosIgnorados['fora-de-grupo'] ?? 0) + 1;
      } else if (metadados.acao === 'forma-vazia') {
        relato.metadadosIgnorados['forma-vazia'] = (relato.metadadosIgnorados['forma-vazia'] ?? 0) + 1;
      } else {
        metadadosAGravar = metadados;
      }
    }

    const tipo = tipoDeConteudo(m.message);
    const viraMensagem =
      tipo !== null && (VIRAM_MENSAGEM.has(tipo) || (VIRAM_MENSAGEM_COM_CORPO.has(tipo) && textoDe(m.message) !== undefined));
    if (mudanca === null && tipo !== null && !viraMensagem) {
      relato.ignorados[tipo] = (relato.ignorados[tipo] ?? 0) + 1;
      descartar(relato, m, motivoDoTipo(tipo, m.message));
      continue;
    }

    try {
      // UMA Operacao por evento, com o efeito desligado.
      //
      // `registrarNome` abre Operacao por conta propria, INCONDICIONALMENTE —
      // medido em 01/09/2026, ele envolve ate o caso em que nao escreve nada.
      // Sem este envelope, um ouvinte que roda por meses gera uma Operacao por
      // nome visto. A reentrancia junta tudo numa so, e o efeito fica desligado
      // porque recepcao e INGESTAO, nao decisao — a classificacao do ciclo 8.
      //
      // A transacao vem junto, e e ela que cumpre "cada evento e gravado por
      // inteiro ou nao e gravado".
      emOperacao(
        acervo,
        { natureza: 'receber-ao-vivo', reversibilidade: 'irreversivel', registraEfeito: false },
        () => {
          if (mudanca !== null && aGravar !== null) {
            gravarEtiqueta(acervo, m, mudanca, aGravar, relato, opcoes.origemDaChegada);
            return;
          }
          // Os metadados entram ANTES da Mensagem e na mesma transacao: se a Mensagem for recusada, a Operacao
          // inteira se desfaz (a tolerancia de relogio da guarda de instante vale para os dois). O contador so
          // anda depois que a Mensagem entrou, para a recusa nao deixar contagem de gravacao desfeita.
          const gravou = metadadosAGravar === null ? undefined : gravarMetadadosDoEvento(acervo, m, metadadosAGravar);
          gravarUma(acervo, m, indice, opcoes, relato);
          if (gravou === true) relato.metadadosDeColetiva += 1;
          else if (gravou === false) relato.metadadosRepetidos += 1;
        },
      );
    } catch (erro) {
      // O catch e POR EVENTO, e sem ele o adaptador PERDE mensagem.
      //
      // Duas portas lancam de dentro da transacao: a correspondencia recusa
      // conflito, e a Mensagem recusa instante implausivel. Sem catch, um par
      // conflitante ou um instante torto desfaz a transacao E propaga — o
      // evento se perde e o processo cai. A recusa nas portas esta certa; o que
      // faltava era o adaptador ter politica.
      //
      // Instante implausivel se DESCARTA COM CONTAGEM: e o destino que a tarefa
      // #606 fixou para a importacao, e o mesmo vale aqui.
      //
      // DISPUTA DE ESCRITA NAO E RECUSA, E SOBE. Medido em 08/09/2026: com a
      // conversao rodando, este catch transformava `SQLITE_BUSY` numa linha de
      // `recusados` — a Mensagem se PERDIA em silencio, contada como se a
      // Fonte tivesse mandado dado ruim. Recusa e sobre DADO que o modelo nao
      // aceita; banco ocupado e infraestrutura, e a resposta certa e tentar
      // de novo depois. Quem trata e a camada de comando, que derrama o evento
      // em arquivo. Tarefa #824.
      if (ehBancoOcupado(erro)) throw erro;
      relato.recusados.push({ idExterno: m.key.id, causa: String(erro) });
      descartar(relato, m, 'recusado', String(erro));
    }
  }

  return relato;
}

function gravarUma(
  acervo: Acervo,
  m: MensagemRecebida,
  indice: number,
  opcoes: OpcoesDeRecepcao,
  relato: RelatoDeRecepcao,
): void {
  // 1. A correspondencia JA foi aprendida, na passada anterior sobre o lote
  //    inteiro. As duas formas chegam na mesma chave em 364 de 370 casos, e
  //    essa e a unica fonte que o produto tem.
  //
  //    Conflito nao aborta o evento: a primeira correspondencia permanece, o
  //    achado e relatado, e a Mensagem entra assim mesmo. Perder o que chegou
  //    seria pior que ter uma duvida registrada.

  // 2. A Conversa: o endereco e traduzido para a forma canonica ANTES de virar
  //    `id_externo`. E o que faz a Conversa recebida encontrar a que a
  //    importacao criou, em vez de nascer duplicada.
  // TODA Mensagem `fromMe` entra aqui: o produto nao separa o eco de um Envio do operador (a forma que ELE digitou, sem
  // evidencia) da Mensagem que o Titular escreveu no aparelho (a forma da plataforma). Na duvida nao inventa canonica; so
  // aproveita o que o Acervo ja sabe (#1364). Separar o eco pelo `keyId` do Envio valeria so dentro do processo.
  const enderecoDaConversa = resolverEnderecoDeWhatsapp(acervo, m.key.remoteJid, undefined, {
    soComEvidencia: m.key.fromMe,
  });
  const coletiva = enderecoEhColetivo(enderecoDaConversa);
  const conversaId = registrarConversa(acervo, {
    fonte: FONTE,
    idExterno: enderecoDaConversa,
    coletiva,
    // Condicional: a porta RECUSA coletiva com Configuracao, porque o grupo e
    // um so para todas as contas do Inquilino.
    ...(coletiva ? {} : { configuracao: opcoes.configuracao }),
    bruto: JSON.stringify(m.key),
  });

  // 3. O autor. Em coletiva vem na chave; em direta e a propria Conversa.
  //    Sempre a forma CANONICA E INTEIRA — medido em 02/09/2026, 5.027 dos
  //    5.171 Identificadores do acervo guardam o endereco completo, e 53,7% dos
  //    enderecos vistos ao vivo ja existiam la por essa forma. Cortar em
  //    digitos, ou gravar a forma nova, criaria uma segunda identidade para
  //    quem ja esta no acervo.
  //
  //    Enviada pelo Titular nao tem autor externo: o endereco da Conversa e o
  //    do OUTRO lado, e usa-lo diria que o outro escreveu o que o Titular
  //    escreveu.
  const enderecoDoAutor = m.key.fromMe
    ? undefined
    : resolverEnderecoDeWhatsapp(acervo, m.key.participant ?? m.key.remoteJid);

  let autorId: string | undefined;
  // O autor que nao e endereco (vazio, ou outra forma que a plataforma entregue) nao vira Identificador (#1519): a Mensagem
  // grava sem autor, nunca se perde, e o recusado e contado.
  const autor =
    enderecoDoAutor !== undefined && !enderecoDoAutor.endsWith('@broadcast')
      ? registrarIdentificadorDeWhatsapp(acervo, enderecoDoAutor)
      : undefined;
  if (autor === null) relato.ignorados['endereco-invalido'] = (relato.ignorados['endereco-invalido'] ?? 0) + 1;
  if (autor !== undefined && autor !== null && enderecoDoAutor !== undefined) {
    const { id } = autor;
    autorId = id;
    registrarParticipacao(acervo, {
      conversaId,
      identificadorId: id,
      observadaEm: new Date(opcoes.agora).toISOString(),
    });
    // O nome que a Fonte declara. A tarefa #734 mediu 715.946 linhas com este
    // campo no material exportado; ao vivo ele vem no mesmo lugar.
    if (m.pushName !== undefined && m.pushName !== '') {
      if (nomeRepeteONumeroBrasileiro(m.pushName, enderecoDoAutor)) {
        relato.nomesQueRepetemOEndereco += 1;
      } else {
        // `terceiro`: e o nome que o REMETENTE escolheu para si, nao o que o
        // Titular cadastrou. Medido em 12/09/2026: em 154 enderecos do Acervo
        // real este nome vencia o nome de agenda so por chegar mais tarde.
        registrarNome(acervo, {
          identificadorId: id,
          origem: FONTE,
          nome: m.pushName,
          autoridade: 'terceiro',
        });
      }
    }
  }

  // 4. A Mensagem.
  const texto = textoDe(m.message);
  // Antes da gravacao: a guarda de instante roda ANTES da checagem de idempotencia da porta, entao a reentrega de uma
  // Mensagem a frente do relogio passaria pela janela de novo e seria contada de novo. Custo: uma consulta a mais por
  // Mensagem ao vivo, pelo mesmo indice unico que `registrarMensagem` consulta logo depois (a importacao ja faz o
  // mesmo antes de gravar).
  const jaExistia = idDeMensagemPorExterno(acervo, { fonte: FONTE, idExterno: m.key.id }) !== undefined;
  // A Mensagem que ja existe nao regrava Citacao (a gravacao e idempotente), e nao cria Identificador a toa.
  const citacao = jaExistia
    ? undefined
    : citacaoParaGravar(acervo, m.message, opcoes.enderecoDaConta === undefined ? [] : [opcoes.enderecoDaConta], { conversaId });
  const mensagemId = registrarMensagem(acervo, {
    conversaId,
    fonte: FONTE,
    idExterno: m.key.id,
    ocorridaEm: m.messageTimestamp * 1000,
    agora: opcoes.agora,
    // O UNICO ponto que passa a tolerancia (#1204): o instante e o do aparelho de quem enviou, e o lote do ouvinte, a
    // drenagem do derrame e o reprocessamento dos descartados passam todos por aqui.
    toleranciaDeRelogioMs: TOLERANCIA_DE_RELOGIO_AO_VIVO_MS,
    bruto: JSON.stringify(m),
    direcao: m.key.fromMe ? 'enviada' : 'recebida',
    origemDaChegada: opcoes.origemDaChegada,
    ...(autorId !== undefined ? { autorId } : {}),
    ...(texto !== undefined ? { conteudo: texto } : {}),
    ...(citacao !== undefined ? { citacao } : {}),
  });
  relato.gravados += 1;
  if (!jaExistia && m.messageTimestamp * 1000 > opcoes.agora) relato.mensagensPelaJanela += 1;

  // 5. O Anexo nasce `nunca-obtido`, como na importacao. Ao vivo a plataforma
  //    entrega referencia de download — 54 em 288 —, e e ela que o comando de
  //    trazer midia vai usar. O bruto guarda a referencia inteira.
  //    A Mensagem e idempotente por (fonte, id_externo) e devolve o id que ja
  //    existe; o Anexo nao tem restricao de unicidade. Sem esta conferencia, o
  //    MESMO evento passando de novo (reentrega offline, lote drenado do
  //    derrame, `ouvinte reprocessar`, reprocessar a guarda) gravava mais um
  //    Anexo `nunca-obtido` e pedia outro download — medido em 07/10/2026 (#1186):
  //    1 Mensagem, 2 Anexos. A importacao ja se protege com `anexoJaExiste`.
  //    Mensagem que ja tem Anexo (inclusive o `presente` que veio por backup)
  //    nao ganha outro; a que existia sem nenhum ganha o da reentrega.
  const tiposComAnexo = anexoJaExiste(acervo, mensagemId) ? [] : COM_ANEXO;
  for (const tipo of tiposComAnexo) {
    const conteudo = desembrulhar(m.message)?.[tipo];
    if (conteudo === undefined || conteudo === null) continue;
    const tipoDoAnexo = tipo.replace('Message', '');
    // `seconds` é o campo que audioMessage/videoMessage declaram — a mesma
    // chave que o motor de Transcrição já lê do bruto gravado aqui. Extraído
    // na recepção, não depois: `bruto` grava o conteúdo normalizado por JSON
    // round-trip (ver MidiaAoVivo.baixar), e o valor já está disponível sem
    // custo extra.
    const segundos =
      typeof conteudo === 'object' &&
      conteudo !== null &&
      typeof (conteudo as Record<string, unknown>)['seconds'] === 'number'
        ? ((conteudo as Record<string, unknown>)['seconds'] as number)
        : undefined;
    const anexoId = registrarAnexo(acervo, {
      origemDaChegada: opcoes.origemDaChegada,
      mensagemId,
      tipo: tipoDoAnexo,
      presenca: 'nunca-obtido',
      bruto: JSON.stringify(conteudo),
      ...(segundos !== undefined ? { duracao: segundos } : {}),
    });
    // A #1068: quem baixa os bytes precisa saber ONDE, no lote CRU, esta esta
    // mensagem — ver o comentario de `anexosNuncaObtidos`.
    relato.anexosNuncaObtidos.push({ indice, anexoId, tipo: tipoDoAnexo });
  }

  // 5a. A imagem do cabecalho da mensagem de modelo (#1242). Ela NAO passa por `desembrulhar`: abrir o modelo ali faria o
  //     classificador devolver `imageMessage` e a leitura do texto perderia o corpo da Mensagem. Le-se do evento por um caminho
  //     proprio, depois de a Mensagem ter sido classificada como sempre; a forma nao reconhecida fica so no bruto.
  const modelo = leituraDoModelo(m.message);
  if (modelo.tipo === 'imagem' && !anexoJaExiste(acervo, mensagemId)) {
    const anexoId = registrarAnexo(acervo, {
      origemDaChegada: opcoes.origemDaChegada,
      mensagemId,
      tipo: 'image',
      presenca: 'nunca-obtido',
      bruto: JSON.stringify(modelo.conteudo),
    });
    relato.anexosNuncaObtidos.push({ indice, anexoId, tipo: 'image' });
  }

  // 5b. O Contato Compartilhado: so o `contactMessage` (um cartao) ou o `contactsArrayMessage` (varios, #1206)
  //     do TOPO do evento. O mesmo tipo dentro de `quotedMessage` e citacao de outra Mensagem (19 de 105 no
  //     Acervo real em 13/10/2026) e nunca e cartao enviado. O cartao multiplo e gravado numa chamada so: a
  //     porta SUBSTITUI o conjunto da Mensagem, entao um cartao por chamada deixaria so o ultimo.
  const topo = desembrulhar(m.message);
  const contato = topo?.['contactMessage'];
  const multiplo = topo?.['contactsArrayMessage'];
  let leituraDoCartao: LeituraDeCartoes | undefined;
  if (contato !== undefined && contato !== null && typeof contato === 'object') {
    const dado = contato as Record<string, unknown>;
    leituraDoCartao = lerCartaoAoVivo(
      typeof dado['vcard'] === 'string' ? dado['vcard'] : '',
      typeof dado['displayName'] === 'string' ? dado['displayName'] : undefined,
    );
  } else if (multiplo !== undefined && multiplo !== null && typeof multiplo === 'object') {
    leituraDoCartao = lerCartaoMultiploAoVivo((multiplo as Record<string, unknown>)['contacts']);
  }
  if (leituraDoCartao !== undefined) {
    const r = registrarContatosCompartilhados(acervo, mensagemId, leituraDoCartao.cartoes);
    relato.contatosCompartilhados += r.criados.length;
    relato.contatosCompartilhadosRecusados += leituraDoCartao.recusados;
  }

  // 6. A Transicao de Participacao, quando a Fonte declara o evento.
  //
  //    Ela entra pelo fluxo de MENSAGENS, e nao pelo fluxo de participacao de
  //    grupo. Medido em 02/09/2026: `group-participants.update` traz
  //    `{action, author, id, participants}` e NAO traz instante nem
  //    identificador de evento — os dois que `registrarTransicao` exige e se
  //    recusa a derivar. Os mesmos 34 eventos chegam aqui com `key.id` e
  //    `messageTimestamp`. Assinar os dois fluxos duplicaria.
  const natureza = naturezaDoStub(m.messageStubType);
  if (natureza === null) return;

  for (const alvo of m.messageStubParameters ?? []) {
    // Parametro nem sempre e endereco. Contar o que nao e mostra a mudanca de
    // forma no dia em que ela acontecer; descartar em silencio, nao. As vezes
    // e o objeto do participante serializado (#1519): vale o `id` dele.
    const endereco = enderecoDoParametro(alvo);
    const membro =
      endereco === null ? null : registrarIdentificadorDeWhatsapp(acervo, resolverEnderecoDeWhatsapp(acervo, endereco));
    if (membro === null) {
      relato.ignorados['parametro-sem-endereco'] =
        (relato.ignorados['parametro-sem-endereco'] ?? 0) + 1;
      // O objeto serializado que nao se le conta tambem a parte: separa a mudanca de forma do `'0'` comum dos stubs.
      if (alvo.startsWith('{')) {
        relato.ignorados['parametro-serializado-ilegivel'] =
          (relato.ignorados['parametro-serializado-ilegivel'] ?? 0) + 1;
      }
      continue;
    }
    const { id } = membro;
    const nasceu = registrarTransicao(acervo, {
      origemDaChegada: opcoes.origemDaChegada,
      conversaId,
      identificadorId: id,
      natureza,
      ocorridaEm: m.messageTimestamp * 1000,
      fonte: FONTE,
      // O identificador que a Fonte da, sem derivacao. Ele NAO coincide com o
      // que o material exportado grava para o mesmo evento — medido em
      // 02/09/2026: 10.569 de 10.569 ids de evento no material tem 20
      // caracteres maiusculos, e os 34 da captura tem 9 ou 10 minusculos. A
      // ponte que decidiria a questao nao e mensuravel (3 eventos de
      // sobreposicao), entao o produto MEDE a duplicacao em vez de prometer
      // que ela nao existe: ver `conferirTransicoes`.
      idExterno: m.key.id,
      codigoDaFonte: textoDoStub(m.messageStubType) ?? '',
    });
    if (nasceu) relato.transicoes += 1;
  }
}

interface EtiquetaDecidida {
  enderecoDaConversa: string;
  enderecoDoMembro: string;
}

/**
 * Decide, SO LENDO, se a etiqueta se grava: conta o que descarta e devolve
 * `null`. Quem decide fora da Operacao evita abrir uma Operacao vazia por
 * evento descartado.
 */
function decidirEtiqueta(
  acervo: Acervo,
  m: MensagemRecebida,
  relato: RelatoDeRecepcao,
): EtiquetaDecidida | null {
  const enderecoDaConversa = resolverEndereco(acervo, FONTE, m.key.remoteJid);
  if (!enderecoEhColetivo(enderecoDaConversa)) {
    relato.ignorados['etiqueta-fora-de-coletiva'] = (relato.ignorados['etiqueta-fora-de-coletiva'] ?? 0) + 1;
    descartar(relato, m, 'etiqueta-fora-de-coletiva');
    return null;
  }
  if (m.key.participant === undefined) {
    relato.ignorados['etiqueta-sem-autor'] = (relato.ignorados['etiqueta-sem-autor'] ?? 0) + 1;
    descartar(relato, m, 'etiqueta-sem-autor');
    return null;
  }
  const enderecoDoMembro = resolverEndereco(acervo, FONTE, m.key.participant);
  // O autor PROPRIO chega em LID, sem telefone. So grava se o Acervo ja sabe
  // quem esse LID e (o Endereco da Conta, conferido pela Configuracao).
  if (m.key.fromMe && ehOpaco(enderecoDoMembro)) {
    relato.etiquetasDaContaSemEndereco += 1;
    descartar(relato, m, 'etiqueta-da-conta-sem-endereco');
    return null;
  }
  return { enderecoDaConversa, enderecoDoMembro };
}

function gravarEtiqueta(
  acervo: Acervo,
  m: MensagemRecebida,
  mudanca: MudancaDeEtiqueta,
  alvo: EtiquetaDecidida,
  relato: RelatoDeRecepcao,
  origemDaChegada: OrigemDaChegada,
): void {
  const conversaId = registrarConversa(acervo, {
    fonte: FONTE,
    idExterno: alvo.enderecoDaConversa,
    coletiva: true,
    bruto: JSON.stringify(m.key),
  });
  // `decidirEtiqueta` decide SO LENDO (nao abre Operacao vazia por evento descartado); quem grava e quem aprende o par.
  const membro = registrarIdentificadorDeWhatsapp(acervo, resolverEnderecoDeWhatsapp(acervo, alvo.enderecoDoMembro));
  if (membro === null) {
    relato.ignorados['endereco-invalido'] = (relato.ignorados['endereco-invalido'] ?? 0) + 1;
    return;
  }
  const { id } = membro;
  const nasceu = registrarEtiqueta(acervo, {
    origemDaChegada,
    conversaId,
    identificadorId: id,
    texto: mudanca.texto,
    ocorridaEm: mudanca.instante,
    fonte: FONTE,
    // O id da Mensagem de protocolo que carrega o evento: unico por evento e
    // estavel na reentrega.
    idExterno: m.key.id,
    bruto: mudanca.bruto,
  });
  // Conta pelo RETORNO da porta, nunca por chamada.
  if (nasceu) {
    relato.etiquetas += 1;
    if (mudanca.texto === '') relato.etiquetasRemovidas += 1;
  }
}
