#!/usr/bin/env node
import { lerPedidoDeEtiquetas, formatarEtiquetas } from './etiquetas.js';
import { lerPedidoDeChegadas, formatarChegadas } from './chegadas.js';
import { apararDiario, lerChegadas, LOTE_DA_APARAGEM, MarcadorExpiradoError, MarcadorInvalidoError, pontoDePartida, RETENCAO_PADRAO_DO_DIARIO_EM_DIAS, type FiltroDeChegadas } from '../nucleo/chegada.js';
import { lerChegadasComConteudo, TETO_DE_BYTES_COM_CONTEUDO } from '../nucleo/chegadas-com-conteudo.js';
import { acrescentarEtiquetas, listarEtiquetas } from '../nucleo/etiqueta-de-participacao.js';
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { randomUUID } from 'node:crypto';
import { raizDeDados, raizDeEstado } from './caminhos.js';
import { pedirGet, pedirGetBinario } from './cliente.js';
import { decodificarCursor } from '../nucleo/cursor.js';
import { expandirData, procurarPessoas } from '../nucleo/consulta.js';
import { ehPontoDeEntrada } from './entrada.js';
import { mimetypeDoCaminho } from './mimetype-do-caminho.js';
import { executarEnviarRede, mascararEndereco } from './enviar-rede.js';
import { linhasSobreOEndereco, type SobreOEndereco } from './aviso-do-endereco.js';
import { consultarDestinoDeWhatsapp } from '../adaptadores/whatsapp/resolver-celular.js';
import { enderecoEhDestinatarioDeEnvio } from '../adaptadores/whatsapp/destinatario-de-envio.js';
import { resolverDestinoPorConversa } from '../nucleo/destino-de-envio.js';
import { executarEnvioEstadoRede } from './envio-estado-rede.js';
import { encerrar } from './encerrar.js';
import { primeiroPosicional } from './posicional.js';
import { avisoDeCorte, avisoDeCorteDeConversas } from './aviso-de-corte.js';
import {
  CursorDeConversasInvalidoError,
  LIMITE_PADRAO_DE_CONVERSAS,
  paginarConversas,
} from '../nucleo/pagina-de-conversas.js';
import type { OrdemDaBusca } from '../nucleo/consulta.js';
import { opcao, recusarBandeiras, temBandeira, todasAsOpcoes } from './bandeiras.js';
import { formatarIdentificacao } from './identificar-texto.js';
import { formatarDetalhe } from './detalhar-texto.js';
import { detalharConversa } from '../nucleo/detalhe-da-conversa.js';
import { identificarPorValor } from '../nucleo/identificar.js';
import { basename, join } from 'node:path';
import { ehFonte, PRESENCAS, type Fonte } from '../nucleo/tipos.js';
import { MENSAGEM_SEM_INQUILINO_NA_REDE } from './sem-inquilino-na-rede.js';
import { linhasDeContatoCompartilhado } from './contatos-compartilhados-texto.js';
import { linhasDaMensagemEditada, textoParaExibir } from './edicoes-texto.js';
import { carregarDecodificador } from '../adaptadores/whatsapp/conexao.js';
import type { Decodificador } from '../adaptadores/whatsapp/edicao.js';
import { extrairContatosCompartilhados } from '../adaptadores/whatsapp/extrair-contatos-compartilhados.js';
import { aprenderFormasDoCelular, EstoqueInterrompidoError } from '../adaptadores/whatsapp/aprender-formas-do-celular.js';
import {
  aprenderParesDaConversaDireta,
  EstoqueDoParInterrompidoError,
} from '../adaptadores/whatsapp/aprender-pares-da-conversa-direta.js';
import { unirConversasDoContato, UniaoInterrompidaError } from '../adaptadores/whatsapp/unir-conversas-do-contato.js';
import {
  reapontarIdentificadoresSerializados,
  ReapontoInterrompidoError,
} from '../adaptadores/whatsapp/reapontar-identificadores-serializados.js';
import { extrairCitacoes } from '../adaptadores/whatsapp/extrair-citacoes.js';
import { ehBancoOcupado } from '../nucleo/erro-de-banco.js';
import { extrairImagensDeModelo } from '../adaptadores/whatsapp/extrair-imagem-de-modelo.js';
import {
  EstoqueDeLegendaInterrompidoError,
  extrairLegendas,
  IndiceDeBuscaDefasadoError,
} from '../adaptadores/whatsapp/extrair-legenda.js';
import { formatarAnexos, tipoGuardado } from './anexos-texto.js';
import { cursorDaProximaPagina, listarAnexosDaConversa } from '../nucleo/anexos-da-conversa.js';
import { identificadoresDoRemetente } from '../nucleo/remetente.js';
import { esperarEscoamento, executarExportarLocal, executarExportarRede, lerPedidoDeExport } from './exportar.js';
import {
  abrirRegistro,
  criarInquilino,
  listarInquilinos,
  abrirRegistroSomenteLeitura,
  type Registro,
} from '../registro/registro.js';
import { abrirAcervo } from '../nucleo/acervo.js';
import { recriarAcervo } from '../nucleo/recriar.js';
import { lerLocalizacaoParaConsumidor } from './localizacao-para-consumidores.js';
import { descartarLocalizacao } from '../registro/localizacao.js';
import { versaoDoAcervoEmDisco } from '../nucleo/acervo.js';
import { passosAplicados } from '../nucleo/migracao.js';
import {
 
  buscarMensagensComCorte,
  lerMensagens,
  listarSemEndereco,
  conversaExiste,
  fonteDaConversa,
} from '../nucleo/consulta.js';
import { conversasMarcadas } from '../nucleo/marca-do-titular.js';
import { importarMaterial } from '../adaptadores/whatsapp/importar.js';
import { importarMaterialDeInstagram } from '../adaptadores/instagram/importar.js';
import {
  criarChaveDeOperador,
  listarChavesDeOperador,
  revogarChaveDeOperador,
} from '../registro/chave-operador.js';
import {
  configurarDestinoDeMidia,
  destinoAcessivel,
  lerDestinoDeMidia,
} from '../registro/destino-midia.js';
import {
  PADROES_DO_DESTINO_REMOTO,
  configurarDestinoRemotoDeMidia,
  inteiroDaOpcao,
  lerDestinoRemotoDeMidia,
} from '../registro/destino-remoto.js';
import { trazerArquivos } from '../adaptadores/whatsapp/trazer.js';
import { extrairDuracoesDoBruto } from '../adaptadores/whatsapp/duracao-do-anexo.js';
import { reprocessarMidiaNuncaObtida } from '../adaptadores/whatsapp/reprocessar-midia.js';
import { linhasDoEnsaioDeMidia, lerRecorteDeMidia } from './recorte-de-midia.js';
import { conferirDisco, relatarAcervo } from '../nucleo/relatorio-de-acervo.js';
import { aplicarRetencao, projetarRetencao } from '../nucleo/retencao.js';
import {
  conferirMesclagem,
  conferirTransicoes,
  conferirTransicoesRepetidas,
  conferirEtiquetasRepetidas,
  conferirTransicoesEmDuasFormas,
  conferirConversasEmFormaAlternativa,
} from '../nucleo/integridade.js';
import { alcanceDaConversa, quemEstavaEm } from '../nucleo/presenca.js';
import {
  definirPoliticaDeRetencao,
  descreverPolitica,
  lerPoliticaDeRetencao,
} from '../registro/politica-de-retencao.js';
import {
  abrirAcervoSomenteLeitura,
  AcervoDeOutraVersaoError,
  type Acervo,
} from '../nucleo/acervo.js';
import { existsSync } from 'node:fs';
import {
  definirContaDaConfiguracao,
  listarConfiguracoes,
  resolverConfiguracao,
  resolverFiltroDeConfiguracao,
} from '../registro/configuracao-adaptador.js';
import { CONTA_PADRAO } from '../adaptadores/whatsapp/material.js';
import { comDescarteDeNome, pareceValorSentinela } from '../adaptadores/whatsapp/nome-sentinela-de-contato.js';
import { nomeRepeteONumeroBrasileiro } from '../adaptadores/whatsapp/nome-repete-numero-br.js';
import { preencherNomesDePerfil } from '../adaptadores/whatsapp/preencher-nomes-de-perfil.js';
import { importarCatalogo } from '../adaptadores/contatos/importar.js';
import { FONTES_VARRIVEIS, varrer } from './varredura.js';
import { definirCatalogoPreferido } from '../registro/precedencia-de-nome.js';
import {
  declararPastaDeEntrada,
  listarPastasDeEntrada,
  type NaturezaDoMaterial,
} from '../registro/pasta-de-entrada.js';
import { listarIdentificadores } from '../nucleo/inventario.js';
import { propor, PRODUTORES } from '../adaptadores/contatos/propostas.js';
import type { ProdutorDeProposta } from '../adaptadores/contatos/propostas.js';
import { aplicarLote } from '../adaptadores/contatos/lote.js';
import { listarMateriais, ultimoMaterial } from '../nucleo/sincronizacao.js';
import { definirIntervaloEsperado, lerIntervaloEsperado } from '../registro/intervalo-esperado.js';
import {
  definirPrecedenciaDeNome,
  lerPrecedenciasDeNome,
} from '../registro/precedencia-de-nome.js';
import {
  criarPessoa,
  desvincularIdentificador,
  desvinculosDaPessoa,
  IdentificadorDeOutraPessoaError,
  lerPessoa,
  listarElegiveisParaPromocao,
  listarPessoas,
  desfazerMesclagem,
  mesclarPessoas,
  nomesDoIdentificador,
  promoverIdentificadores,
  registrarNome,
  removerNomesInvalidos,
  vincularIdentificador,
} from '../nucleo/identidade.js';
import { resolverRetroativamente } from '../nucleo/resolucao-retroativa.js';
import { autorizarAdministracao, autorizarBootstrap } from './autorizacao.js';
import { atorDeOperador, atorDeServico, comAtor, LOCAL } from '../nucleo/ator.js';
import { verificarChaveDeOperador } from '../registro/chave-operador.js';
import {
  emitirChaveDeAcesso,
  listarChavesDeAcesso,
  revogarChaveDeAcesso,
} from '../registro/chave-de-acesso.js';
import { emOperacao, lerOperacao, listarOperacoes } from '../nucleo/trilha.js';
import { conferirSeDesfazivel, desfazerOperacao } from '../nucleo/desfazer.js';
import { caminhosDaConta, ouvir } from './ouvir.js';
import { enderecoRecusado, servir } from './servir.js';
import { executarIndiceDeMidia } from './indice-de-midia.js';
import { armazenamento, servicoVivo as servicoDeArmazenamentoVivo } from './armazenamento.js';
import { lerUltimoEvento } from './ultimo-evento.js';
import { lerSinalDaConexao } from './sinal-da-conexao.js';
import { lerEstadoDosPendentes } from './estado-dos-pendentes.js';
import { lerReenvios } from './reenvios.js';
import { lerBlocoDaDecifra } from './decifra.js';
import {
  reenfileirarFalhas,
  incluirEstoqueEmTranscricao,
  solicitarTranscricao,
  contarTranscricoesPorEstado,
} from '../nucleo/transcricao.js';
import {
  registrarEnvio,
  reenfileirarEnviosFalhos,
  contarEnviosPorEstado,
} from '../nucleo/envio.js';
import { configuracaoDoMotor } from './motor-de-transcricao.js';
import {
  contarDerrame,
  contarEventosDerramados,
  descartarDerrame,
  lerDerrame,
} from './derrame.js';
import { lerUltimoRetrato } from './retrato.js';
import { lerDescartes, registrarDescartes } from './descartes.js';
import { estadoDaGuarda, reprocessarDescartados } from './guarda-de-descartes.js';
import { lerPulos } from './pulos.js';
import { configuracaoPorApelido } from '../registro/configuracao-adaptador.js';
import { lerEnderecosDaConta } from '../registro/endereco-da-conta.js';
import { configuracaoComTelefoneEquivalente } from './telefone-da-conta.js';
import { mesmoTelefone } from '../adaptadores/whatsapp/identidade-da-conta.js';
import {
  declararTelefoneDaConta,
  trocarTelefoneDaConta,
  TelefoneJaConferidoError,
  telefoneValido,
} from '../registro/endereco-da-conta.js';
import { lerPastaDeEntrada } from '../registro/pasta-de-entrada.js';
import { receberEvento, type RelatoDeRecepcao } from '../adaptadores/whatsapp/ao-vivo.js';
import { lerCorrespondencia, lerParUtilizavel } from './vigilancia.js';

/**
 * Se ha alguem escutando esta conta — pelo unit OU solto.
 *
 * AS DUAS PERGUNTAS, e nao so a primeira: a fase 1 do repareamento sobe
 * `malote ouvir` em primeiro plano com o unit `inactive`, e foi estado real duas
 * vezes em 07 e 09/09/2026. Perguntar so ao supervisor responderia "ninguem"
 * com um escritor vivo no arquivo.
 *
 * O filtro por `comm` nao e zelo: `pgrep -f` casa QUALQUER processo cuja linha
 * de comando contenha a string, inclusive o shell que pergunta — aconteceu tres
 * vezes em 08 e 09/09/2026, e uma delas dentro de um script que ia matar o PID
 * encontrado.
 *
 * AUSENCIA DE FERRAMENTA NAO E ESTADO BENIGNO. Sem `systemctl` ou sem `/proc`,
 * isto devolve `true`: nao da para AFIRMAR que ninguem escreve, e recusar com a
 * instrucao de parar o servico a mao custa um comando; aprovar por engano custa
 * lote perdido. O caminho de teste e a injecao, entao o default pode ser honesto
 * sem atrapalhar a suite.
 */
function ouvinteEscrevendoNoSistema(conta: string): boolean {
  const unidade = `malote-ouvinte@${conta}.service`;
  try {
    const estado = execFileSync('systemctl', ['is-active', unidade], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (estado === 'active' || estado === 'activating') return true;
  } catch (erro) {
    // `is-active` sai != 0 quando o servico NAO esta ativo — isso e resposta,
    // nao falha. Falta do proprio `systemctl` e outra coisa, e ai nao sabemos.
    const status = (erro as { status?: unknown }).status;
    if (typeof status !== 'number') return true;
  }
  // E o processo solto, que o unit nao conhece.
  let pids: string[];
  try {
    pids = readdirSync('/proc').filter((n) => /^\d+$/.test(n));
  } catch {
    return true;
  }
  for (const pid of pids) {
    try {
      if (readFileSync(`/proc/${pid}/comm`, 'utf8').trim() !== 'node') continue;
      const linha = readFileSync(`/proc/${pid}/cmdline`, 'utf8').replace(/\0/g, ' ');
      if (linha.includes('cli/index.ts ouvir') && linha.includes(conta)) return true;
    } catch {
      // Processo que morreu entre listar e ler. Nao e resposta sobre a conta.
      continue;
    }
  }
  return false;
}

export interface Ambiente {
  /**
   * Raiz de DADO (XDG_DATA_HOME/malote): registro.db, acervos/, midia/,
   * entrada/. E o que perder doi e nao se reconstrói.
   */
  dados: string;
  /**
   * Raiz de ESTADO (XDG_STATE_HOME/malote): ouvinte/<conta>/. Estado que se
   * refaz, mais a credencial do vinculo, que se move com a pasta.
   */
  estado: string;
  /**
   * Modo REDE, quando presente: a consulta vai por HTTP para este servidor
   * com esta Chave de Acesso (a chave e a identidade — Inquilino dela, nunca
   * do chamador). Ausentes = modo local, que nada aqui muda.
   */
  servidor?: string;
  chave?: string;
  escrever: (texto: string) => void;
  /** Saida de erro e de aviso: nunca a saida de dados. Opcional (os testes nao a passam). */
  erro?: (texto: string) => void;
  /**
   * Se ha alguem escutando esta conta. Injetavel porque perguntar ao sistema e
   * fronteira, e teste nao sobe servico.
   */
  ouvinteEscrevendo?: (conta: string) => boolean;
  /**
   * O decodificador do texto claro da edicao cifrada (#1246), do portao da biblioteca. `executar` e sincrono e o portao e
   * assincrono, entao o ponto de entrada o carrega ANTES de despachar `ouvinte reprocessar` e `ouvinte reprocessar-descartados`,
   * os dois que gravam edicao. Ausente, a edicao cifrada fica guardada ou derramada.
   */
  decodificador?: Decodificador;
}

/**
 * Carrega o decodificador para os comandos de reprocessar. Falha em carregar nunca impede o comando: avisa uma vez, e a
 * edicao cifrada fica onde estava. `carregar` e costura de teste.
 */
export async function carregarDecodificadorOuAvisar(
  avisar: ((texto: string) => void) | undefined,
  carregar: () => Promise<Decodificador> = carregarDecodificador,
): Promise<Decodificador | undefined> {
  try {
    return await carregar();
  } catch (erro) {
    avisar?.(`decodificador de edicao indisponivel; edicoes cifradas ficam onde estavam: ${String(erro)}`);
    return undefined;
  }
}

/** Os comandos de reprocessar que gravam edicao (#1246) e, por isso, precisam do decodificador do portao. */
export function ehReprocessarQueGravaEdicao(argumentos: readonly string[]): boolean {
  return (
    argumentos[0] === 'ouvinte' &&
    (argumentos[1] === 'reprocessar-descartados' || argumentos[1] === 'reprocessar')
  );
}

/**
 * Despacha `ouvinte reprocessar-descartados` e `ouvinte reprocessar`: carrega o decodificador ANTES, porque `executar` e
 * sincrono, e o entrega pelo `Ambiente`. `carregar` e costura de teste.
 */
export async function executarReprocessar(
  argumentos: string[],
  ambiente: Ambiente,
  carregar?: () => Promise<Decodificador>,
): Promise<number> {
  const decodificador = await carregarDecodificadorOuAvisar(ambiente.erro, carregar);
  return executar(argumentos, { ...ambiente, ...(decodificador !== undefined ? { decodificador } : {}) });
}

const AJUDA = `malote — arquivo local das suas conversas

  malote --versao    versao publicada (nao exige instalacao)
  malote --ajuda     esta tela
  Flag que pede valor e vem sem ele (no fim da linha, ou seguida de outra flag) e erro de uso: codigo 2.

Administracao (exige --chave a partir da primeira Chave criada):
  malote operador chave criar   [--chave <valor>]
  malote operador chave listar   --chave <valor>
  malote operador chave revogar  --chave <valor> --id <id>
  malote inquilino criar         --chave <valor> --titular <nome>
  malote inquilino listar        --chave <valor> [--json]
  malote inquilino destino       --chave <valor> --inquilino <id> --endereco <caminho>
  malote inquilino destino-remoto --chave <valor> --inquilino <id> [--remoto <nome>] [--pasta <pasta-base>] [--janela-dias <n>] [--apagar-local sim|nao [--confirmo]] [--fuso <zona>] [--transferencias <n>] [--chamadas-por-segundo <n>]
  malote acesso chave emitir     --chave <valor> --inquilino <id>
  malote acesso chave listar     --chave <valor> --inquilino <id>
  malote acesso chave revogar    --chave <valor> --id <id>

Titular (nao exige chave enquanto nao houver rede):
  malote importar   --inquilino <id> --fonte whatsapp  --material <caminho> --configuracao <apelido> [--conta pessoal|business] [--reprocessar]
  malote importar   --inquilino <id> --fonte instagram --material <caminho> --titular <nome> --configuracao <apelido>
  malote importar   --inquilino <id> --fonte contatos  --material <arquivo.vcf> [--configuracao <apelido>] [--reprocessar]
  malote configuracao listar    --inquilino <id>
  malote configuracao criar     --inquilino <id> --fonte <nome> --configuracao <apelido> [--conta <nome>] [--telefone <so digitos>]
  malote configuracao definir-telefone --inquilino <id> --configuracao <apelido> --telefone <so digitos>
  malote configuracao trocar-telefone --inquilino <id> --configuracao <apelido> --telefone <so digitos> [--com-efeito --mesma-conta]  (a conta e a mesma com outro numero; ensaio por padrao)
  malote entrada declarar       --inquilino <id> --fonte <nome> --configuracao <apelido> --pasta <caminho> --natureza completo|parcial [--titular-na-fonte <nome>]
  malote entrada listar         --inquilino <id>
  malote midia trazer           --inquilino <id> --material <caminho> [--conta pessoal|business]
  malote midia extrair-imagem-de-modelo --inquilino <id> [--com-efeito --confirmo] [--json]  (cria o Anexo da imagem do cabecalho da mensagem de modelo; ensaio por padrao)
  malote midia reprocessar      --inquilino <id> [--ensaio] [--desde D] [--ate D] [--tipo T] [--mensagem <id>] [--limite <n>] [--tudo]
                                (tenta de novo Anexo ao vivo que falhou; sem recorte e sem --tudo recusa)
  malote acervo relatar         --inquilino <id>
  malote retencao definir       --inquilino <id> [--mais-velho-que-dias <n>] [--maior-que-mb <n>] [--tipos video,audio]
  malote retencao ver           --inquilino <id>
  malote retencao aplicar       --inquilino <id> [--com-efeito --confirmo]
  malote operador espaco         --chave <valor>
  malote material listar        --inquilino <id>
  malote material intervalo     --inquilino <id> [--configuracao <apelido>] --dias <n>
  malote material varrer        --inquilino <id> [--configuracao <apelido>]
  malote material atraso        --inquilino <id>
  malote ouvir      --inquilino <id> --conta <nome> --configuracao <apelido> [--numero <so digitos>]
  malote ouvinte estado --conta <nome> [--json]
  malote ouvinte reprocessar    --inquilino <id> --conta <nome> --configuracao <apelido>
  malote ouvinte reprocessar-descartados --inquilino <id> --conta <nome> --configuracao <apelido>   (recusa com o ouvinte no ar)
  malote enviar     --inquilino <id> --configuracao <apelido> (--para <endereco> | --conversa <id>) (--texto <t> | --imagem <caminho> [--texto <legenda>] | --documento <caminho> [--texto <legenda>])
  malote enviar     --configuracao <apelido> (--para <endereco> | --conversa <id>) (mesmas opcoes de conteudo) [--identificador <uuid>] [--chave-em <VARIAVEL>] [--json]
                    (a conta --configuracao e sempre explicita; --conversa vale so dentro do Inquilino da Chave e, na direta, exige a conta dona dela)
                                        (com MALOTE_SERVIDOR no ambiente: pede o Envio por REDE; o Inquilino vem da chave;
                                         o identificador torna a repeticao segura: o mesmo pedido nao cria segundo Envio)
  malote envio estado       --inquilino <id> [--json]
  malote envio estado       [<identificador>] [--chave-em <VARIAVEL>] [--json]
                                        (com MALOTE_SERVIDOR no ambiente: consulta por REDE a contagem, ou um Envio)
  malote envio reprocessar  --inquilino <id> [--json]   (so local)
  malote identificar <valor> --inquilino <id> [--fonte <fonte>] [--json]   (o que o Acervo sabe de um Identificador, com ou sem Pessoa)
  malote identificar <valor> [--fonte <fonte>] [--json]                    (com MALOTE_SERVIDOR no ambiente: por REDE; o Inquilino vem da chave)
  malote detalhar   --inquilino <id> --conversa <id> [--json]   (uma Conversa por inteiro; na coletiva, assunto e descricao)
  malote detalhar   --conversa <id> [--json]                    (com MALOTE_SERVIDOR no ambiente: por REDE; o Inquilino vem da chave)
  malote transcricao reprocessar --inquilino <id>              (volta falhas para pendente)
  malote transcricao incluir-estoque --inquilino <id> --limite <n> [--json]  (promove estoque fora-de-escopo, em lote)
  malote transcricao solicitar --anexo <id> --inquilino <id>           (prioriza UM Anexo na fila)
  malote transcricao estado      --inquilino <id> [--json]     (contagem por estado; se o motor esta configurado)
  malote midia extrair-duracao --inquilino <id> [--json]        (extrai duração do Conteúdo Bruto já gravado)
  malote contato-compartilhado extrair --inquilino <id> [--com-efeito --confirmo] [--json]  (preenche os contatos enviados em Mensagens já gravadas; ensaio por padrão)
  malote legenda extrair --inquilino <id> [--limite <n>] [--tamanho-do-lote <n>] [--com-efeito --confirmo] [--json]  (grava como texto da Mensagem a legenda de foto, video e documento ja gravados; ensaio por padrao)
  malote identidade preencher-push-name --inquilino <id> --material <caminho> --configuracao <apelido> [--conta pessoal|business] [--instante-do-material <data>, obrigatorio com efeito] [--com-efeito --confirmo --copia-feita] [--json]  (grava o nome que a pessoa escolheu para si, lido do backup do iPhone, nos Identificadores que o Acervo ja conhece; ensaio por padrao; Operacao irreversivel, com copia do Acervo antes)
  malote citacao extrair --inquilino <id> [--desde <data>] [--ate <data>] [--limite <n>] [--com-efeito --confirmo] [--json]  (preenche a Citação das Mensagens já gravadas que respondem a outra; ensaio por padrão)
  malote servir     --porta <n> [--endereco <ip>] [--exposto] [--trabalhadores <n>] [--prazo <segundos>]
                                        (leituras em workers, 4 por padrao, com prazo de 25 s; passou do prazo: 504;
                                         um Inquilino ocupa no maximo N-1 workers e metade da fila; as escritas ficam na thread principal)
  malote armazenamento servir
  malote armazenamento passada --inquilino <id> [--grupo video|resto|todos] [--limite <n>] [--ensaio]
  malote armazenamento apagar-local --inquilino <id>
  malote armazenamento conferir --inquilino <id> [--amostra <n>]
  malote armazenamento reconstruir --inquilino <id> [--confirmo]
  malote armazenamento estado --inquilino <id> [--json]
  malote conversas  --inquilino <id> [--pessoa <id>] [--configuracao <apelido>] [--fixada true] [--limite <n>] [--antes <cursor>] [--tudo] [--json]
                                        (a primeira pagina de 500; ha mais: o aviso traz o cursor para --antes, e --tudo percorre as paginas)
  malote mensagens  --inquilino <id> [--conversa <id>] [--desde D] [--ate D] [--fonte <nome>] [--direcao enviada|recebida] [--remetente <valor>] [--limite <n>] [--json]
                                        (sem --conversa: atravessa todas as Conversas e Fontes,
                                         ordenado por recencia por default — ultimas mensagens;
                                         --remetente e o valor do Identificador (LID ou JID), com ou sem Pessoa)
  malote anexos     --inquilino <id> --conversa <id> [--tipo image|video|audio|document|sticker|other|imagem|documento] [--remetente <valor>] [--desde D] [--ate D] [--presenca presente|nunca-obtido|descartado] [--limite <n>] [--antes <token>] [--json]
  malote anexos     --conversa <id> [mesmas opcoes, sem --inquilino]
                                        (com MALOTE_SERVIDOR no ambiente: por REDE; os Anexos de UMA Conversa, em ordem
                                         cronologica; o id e o que se passa a 'malote midia <id> --saida <arquivo>')
  malote exportar   --inquilino <id> --conversa <id> [--formato txt|json] [--saida <arquivo>] [--sobrescrever] [--remetente <valor>] [--desde D] [--ate D]
  malote exportar   --conversa <id> [mesmas opcoes, sem --inquilino]
                                        (com MALOTE_SERVIDOR no ambiente: por REDE; horarios em UTC; sem --saida escreve na
                                         saida padrao; --json e o mesmo que --formato json; o arquivo nasce como <saida>.parcial;
                                         Conversa grande: use --saida, o modo local sem ela acumula a saida em memoria)
  malote midia <id> --saida <arquivo>   (bytes do Anexo — SO em modo rede;
                                          local, leia 'caminho' de 'mensagens --json')
  malote indice-de-midia --conversa <id> [--de AAAAMMDD] [--ate AAAAMMDD] [--tipo <tipo>] [--saida <arquivo.html>] [--sobrescrever]
                                        (HTML com um link por midia da Conversa — SO em modo rede; o arquivo tem dado pessoal)
  malote buscar     --inquilino <id> --texto <termo> [--pessoa <id>] [--conversa <id>] [--desde <data>] [--ate <data>] [--limite <n>] [--ordem recentes|cronologica] [--json]
                    (sem --ordem, as mais recentes; diz quando o limite cortou resultados — padrao 100)
  malote pessoas        --inquilino <id> --texto <nome>        (resolve texto em Pessoa; com MALOTE_SERVIDOR: por REDE, sem --inquilino)
  malote participantes  --inquilino <id> --conversa <id> [--em <AAAA-MM-DD>] [--endereco <valor>]  (com MALOTE_SERVIDOR: por REDE, sem --inquilino; --endereco acha o contato por qualquer forma do endereco)
  malote etiquetas      --inquilino <id> [--conversa <id>] [--remetente <valor>] [--busca <texto>] [--historico] [--limite <n>] [--json]  (com MALOTE_SERVIDOR: por REDE, sem --inquilino; --historico exige --conversa e --remetente; sem filtro, so as correntes nao vazias, ate 100 por padrao e 1000 no maximo)
  malote chegadas aparar --inquilino <id> [--dias <n>] [--limite <n>] [--com-efeito --confirmo] [--json]  (apara o Diario de Chegadas: remove as mais antigas que a retencao, 30 dias por padrao, ate o limite por passada; ensaio por padrao; SO local, e o ouvinte ja apara sozinho)
  malote chegadas       --inquilino <id> (--depois <marcador> | --ponto-de-partida) [--conversa <id>] [--configuracao <apelido>] [--direcao enviada|recebida] [--remetente <valor>] [--sem-remetente <valor>] [--tipo <tipos>] [--origem <origens>] [--limite <n>] [--com-conteudo] [--json]  (o Diario de Chegadas: o que entrou no Acervo, na ordem em que entrou; com MALOTE_SERVIDOR: por REDE, sem --inquilino; --ponto-de-partida devolve o Marcador de agora e nao aceita filtros; Marcador expirado sai por 8)
  malote relatorio                                              (SO em modo rede: totais por Fonte e natureza; local, use 'malote acervo relatar')
  malote conversas sem-endereco --inquilino <id> [--limite <n>]
  malote conversa presenca      --inquilino <id> --conversa <id> --em <AAAA-MM-DD> [--endereco <valor>] [--json]
  malote acervo migrar  --inquilino <id>              (sobe a forma do Acervo, e diz o que fez)
  malote acervo recriar --inquilino <id> --confirmo [--descartar-localizacao]   (apaga o Acervo E os arquivos deste Inquilino; com Destino Remoto recusa sem --descartar-localizacao)
  malote pessoa listar      --inquilino <id> [--incluir-absorvidas]
  malote pessoa propostas   --inquilino <id> [--produtor telefone|email|nome|multiplos-enderecos] [--limite <n>] [--json]
  malote pessoa propostas aplicar --inquilino <id> [--produtor <nome>] [--com-efeito --confirmo] [--json]
  malote pessoa ver         --inquilino <id> --pessoa <id>
  malote pessoa vincular    --inquilino <id> --identificador <id> (--pessoa <id> | --nome <nome>)
  malote pessoa desvincular --inquilino <id> --identificador <id>
  malote pessoa mesclar             --inquilino <id> --pessoa <id> --pessoa <id> [--mestre <id>]
  malote pessoa desfazer-mesclagem  --inquilino <id> --pessoa <id>
  malote pessoa conferir            --inquilino <id>
  malote pessoa remover-nomes-invalidos --inquilino <id> [--com-efeito --confirmo]
                                    (remove Atribuição que repete o próprio endereço ou
                                     duplica outra por marca invisível; ensaio por padrão)
  malote pessoa promover-identificadores-nomeados --inquilino <id> [--limite <n>] [--com-efeito --confirmo]
                                    (promove a Pessoa o Identificador sem Pessoa que já tem
                                     nome utilizável; ensaio por padrão)
  malote identidade resolver-enderecos --inquilino <id> [--com-efeito --confirmo] [--json]
  malote identidade aprender-formas-do-celular --inquilino <id> [--limite <n>] [--tamanho-do-lote <n>] [--com-efeito --confirmo] [--json]
                                    (aprende o par das duas formas, com e sem o 9, dos celulares brasileiros já gravados; ensaio por padrão)
  malote identidade aprender-pares-da-conversa-direta --inquilino <id> [--limite <n>] [--tamanho-do-lote <n>] [--com-efeito --confirmo] [--json]
                                    (aprende o telefone das Conversas diretas por forma opaca, do cru das Mensagens recebidas; ensaio por padrão)
  malote identidade unir-conversas-do-contato --inquilino <id> [--limite <n>] [--com-efeito --confirmo] [--json]
  malote identidade reapontar-identificadores-serializados --inquilino <id> [--limite <n>] [--com-efeito --confirmo] [--json]
                                    (une a Conversa direta por forma opaca com par e a Conversa do número na mesma Configuração; ensaio por padrão)
  malote operacao listar   --inquilino <id> --chave <valor>
  malote operacao ver      <id> --inquilino <id> --chave <valor>
  malote operacao desfazer <id> --inquilino <id> --chave <valor> [--com-efeito --confirmo]
  malote pessoa precedencia --inquilino <id> [--origem <nome> --peso <n>] [--catalogo-preferido <apelido>]

A primeira Chave de Operador dispensa credencial: a raiz de confianca e o
acesso a maquina. A partir dela, todo comando administrativo exige --chave.`;

/**
 * Como o Ator aparece para quem le.
 *
 * Ausencia NAO vira campo em branco: em saida para humano, branco se le como
 * erro de formatacao, e a diferenca entre "nao havia campo" e "ninguem
 * declarou" e justamente o que o criterio 18 pede que seja visivel.
 */
function instanteOuNulo(instante: number | null): string | null {
  return instante === null ? null : new Date(instante).toISOString();
}

function quemOrdenou(ator: string | null): string {
  return ator ?? '(anterior ao registro de Ator)';
}

/** Abre o Acervo de um Inquilino que precisa existir no Registro. */
function acervoDoInquilino(registro: Registro, raiz: string, inquilinoId: string) {
  const existe = listarInquilinos(registro).some((i) => i.id === inquilinoId);
  if (!existe) throw new Error(`Inquilino desconhecido: ${inquilinoId}`);
  // O contexto de migracao sai DAQUI porque este e o unico ponto do produto que
  // tem o Registro aberto ao lado do Acervo. Os passos que precisam de
  // Configuracao — 13 -> 14 e 19 -> 20 — so rodam por este caminho; quem abre
  // o Acervo sem o Registro, como o ouvinte, recebe recusa com a instrucao de
  // rodar `acervo migrar`.
  const contexto = contextoDeMigracaoDoInquilino(registro, inquilinoId);
  return abrirAcervo(join(raiz, 'acervos'), inquilinoId, contexto);
}

/**
 * Monta o contexto de migracao a partir do Registro — usado tanto por
 * `acervoDoInquilino` quanto pela varredura, os dois pontos do produto que
 * abrem Registro e Acervo juntos.
 *
 * `nomeDoTitularNaFonte`: o passo 19 -> 20 (Direcao do Instagram) precisa
 * disto. Configuracao sem Pasta de Entrada declarada, ou sem o Nome do
 * Titular na Fonte nela, simplesmente nao entra no mapa — o passo trata
 * ausencia como comparador desconhecido, nunca como erro.
 */
function contextoDeMigracaoDoInquilino(registro: Registro, inquilinoId: string) {
  const configuracoesDoInquilino = listarConfiguracoes(registro, inquilinoId);
  return {
    configuracoes: configuracoesDoInquilino.map((c) => ({
      id: c.id,
      fonte: c.fonte,
    })),
    nomeDoTitularNaFonte: new Map(
      configuracoesDoInquilino
        .map((c) => {
          const entrada = lerPastaDeEntrada(registro, c.id);
          return entrada?.nomeDoTitularNaFonte != null
            ? ([c.id, entrada.nomeDoTitularNaFonte] as const)
            : undefined;
        })
        .filter((par): par is readonly [string, string] => par !== undefined),
    ),
  };
}

/**
 * Comandos que o modo REDE atende. FAIL-CLOSED: leitura declarada, todo o
 * resto e local — comando novo de leitura que deva ir por rede ENTRA AQUI,
 * e o teste cli-modo-rede cobre a recusa do resto.
 */
export const COMANDOS_DE_REDE = new Set([
  'conversas',
  'mensagens',
  'buscar',
  'pessoas',
  'participantes',
  'relatorio',
  'configuracao',
  'midia',
  'identificar',
  'detalhar',
  'anexos',
  'etiquetas',
  'chegadas',
  'indice-de-midia',
]);

/**
 * Modo REDE: executa um comando de consulta por HTTP. A resposta sai no MESMO
 * formato do modo local quando ha saida em texto; o --json devolve o corpo da
 * API. O codigo de saida e o contrato do cliente (3/4/5/6/7).
 */
export async function executarConsultaRede(
  argumentos: string[],
  rede: {
    servidor: string;
    chave: string;
    escrever: (t: string) => void;
    /** Diagnostico e aviso (#1202): nunca a saida de dados. Ausente, o aviso de corte nao sai. */
    erro?: (t: string) => void;
  },
): Promise<number> {
  const recusaDeBandeira = recusarBandeiras(argumentos, rede.escrever);
  if (recusaDeBandeira !== undefined) return recusaDeBandeira;
  const grupo = argumentos[0];
  const q = new URLSearchParams();
  for (const nome of ['busca', 'fonte', 'coletiva', 'pessoa', 'limite', 'conversa',
    'autor', 'desde', 'ate', 'antes', 'em', 'texto', 'configuracao', 'favorito', 'fixada',
    'ordem', 'direcao', 'remetente', 'endereco']) {
    const valor = opcao(argumentos, nome);
    if (valor !== undefined) q.set(nome, valor);
  }
  if (grupo === 'conversas') return consultarConversasPorRede(argumentos, rede, q);
  if (grupo === 'indice-de-midia') return executarIndiceDeMidia(argumentos, rede);
  let caminho: string;
  if (grupo === 'buscar') caminho = '/buscar';
  else if (grupo === 'pessoas') caminho = '/pessoas';
  else if (grupo === 'participantes') {
    const conversa = opcao(argumentos, 'conversa');
    if (conversa === undefined) {
      rede.escrever('Informe --conversa <id>.');
      return 2;
    }
    caminho = `/conversas/${conversa}/participantes`;
  }
  else if (grupo === 'relatorio') caminho = '/relatorio';
  else if (grupo === 'configuracao') {
    const sub = argumentos[1];
    if (sub !== 'listar') {
      rede.escrever(`"configuracao ${sub ?? ''}" ainda nao consulta por rede.`);
      return 2;
    }
    caminho = '/configuracoes';
  }
  else if (grupo === 'mensagens') {
    const conversa = opcao(argumentos, 'conversa');
    caminho = conversa === undefined ? '/mensagens' : `/conversas/${conversa}/mensagens`;
  }
  else if (grupo === 'identificar') {
    if (argumentos.includes('--inquilino')) {
      rede.escrever(MENSAGEM_SEM_INQUILINO_NA_REDE);
      return 2;
    }
    const valor = primeiroPosicional(argumentos, 1);
    if (valor === undefined) {
      rede.escrever('Uso: malote identificar <valor> [--fonte <fonte>] [--json]');
      return 2;
    }
    const qi = new URLSearchParams({ valor });
    const fonteOpcao = opcao(argumentos, 'fonte');
    if (fonteOpcao !== undefined) qi.set('fonte', fonteOpcao);
    try {
      const r = await pedirGet(rede.servidor, rede.chave, `/identificadores?${qi.toString()}`);
      if (argumentos.includes('--json')) {
        rede.escrever(JSON.stringify(JSON.parse(r.corpo), null, 2));
      } else {
        for (const l of formatarIdentificacao(JSON.parse(r.corpo))) rede.escrever(l);
      }
      return 0;
    } catch (e) {
      rede.escrever((e as Error).message);
      return (e as { codigoDeSaida?: number }).codigoDeSaida ?? 1;
    }
  }
  else if (grupo === 'detalhar') {
    if (argumentos.includes('--inquilino')) {
      rede.escrever(MENSAGEM_SEM_INQUILINO_NA_REDE);
      return 2;
    }
    const conversa = opcao(argumentos, 'conversa');
    if (conversa === undefined) {
      rede.escrever('Informe --conversa <id>.');
      return 2;
    }
    try {
      const r = await pedirGet(rede.servidor, rede.chave, `/conversas/${encodeURIComponent(conversa)}/detalhe`);
      if (argumentos.includes('--json')) {
        rede.escrever(JSON.stringify(JSON.parse(r.corpo), null, 2));
      } else {
        for (const l of formatarDetalhe(JSON.parse(r.corpo))) rede.escrever(l);
      }
      return 0;
    } catch (e) {
      // 404 e o mesmo para o id que nao existe e para o de outro Inquilino: a frase nao distingue os dois.
      if ((e as { status?: number }).status === 404) {
        rede.escrever(`Conversa nao encontrada: ${conversa}`);
        return (e as { codigoDeSaida?: number }).codigoDeSaida ?? 6;
      }
      rede.escrever((e as Error).message);
      return (e as { codigoDeSaida?: number }).codigoDeSaida ?? 1;
    }
  }
  else if (grupo === 'anexos') {
    if (argumentos.includes('--inquilino')) {
      rede.escrever(MENSAGEM_SEM_INQUILINO_NA_REDE);
      return 2;
    }
    const conversa = opcao(argumentos, 'conversa');
    if (conversa === undefined) {
      rede.escrever('Informe --conversa <id>.');
      return 2;
    }
    const qa = new URLSearchParams();
    for (const nome of ['remetente', 'desde', 'ate', 'presenca', 'limite', 'antes']) {
      const valor = opcao(argumentos, nome);
      if (valor !== undefined) qa.set(nome, valor);
    }
    const tipo = opcao(argumentos, 'tipo');
    if (tipo !== undefined) qa.set('tipo', tipoGuardado(tipo));
    const sufixo = qa.toString();
    try {
      const r = await pedirGet(rede.servidor, rede.chave, `/conversas/${conversa}/anexos${sufixo ? `?${sufixo}` : ''}`);
      if (argumentos.includes('--json')) {
        rede.escrever(JSON.stringify(JSON.parse(r.corpo), null, 2));
      } else {
        const corpo = JSON.parse(r.corpo) as { anexos: Parameters<typeof formatarAnexos>[0]; proximo?: string };
        for (const l of formatarAnexos(corpo.anexos)) rede.escrever(l);
        if (corpo.proximo !== undefined) rede.escrever(`proximo: ${corpo.proximo}  (use --antes)`);
      }
      return 0;
    } catch (e) {
      rede.escrever((e as Error).message);
      return (e as { codigoDeSaida?: number }).codigoDeSaida ?? 1;
    }
  }
  else if (grupo === 'etiquetas') {
    if (argumentos.includes('--inquilino')) {
      rede.escrever(MENSAGEM_SEM_INQUILINO_NA_REDE);
      return 2;
    }
    const leitura = lerPedidoDeEtiquetas(argumentos);
    if (!leitura.ok) {
      rede.escrever(leitura.erro);
      return 2;
    }
    const { pedido } = leitura;
    const qe = new URLSearchParams();
    if (pedido.conversa !== undefined) qe.set('conversa', pedido.conversa);
    if (pedido.remetente !== undefined) qe.set('remetente', pedido.remetente);
    if (pedido.busca !== undefined) qe.set('busca', pedido.busca);
    if (pedido.historico) qe.set('historico', '1');
    if (pedido.limite !== undefined) qe.set('limite', String(pedido.limite));
    const sufixo = qe.toString();
    try {
      const r = await pedirGet(rede.servidor, rede.chave, `/etiquetas${sufixo ? `?${sufixo}` : ''}`);
      if (argumentos.includes('--json')) {
        rede.escrever(JSON.stringify(JSON.parse(r.corpo), null, 2));
      } else {
        const corpo = JSON.parse(r.corpo) as { etiquetas: Parameters<typeof formatarEtiquetas>[0] };
        for (const l of formatarEtiquetas(corpo.etiquetas)) rede.escrever(l);
      }
      return 0;
    } catch (e) {
      rede.escrever((e as Error).message);
      return (e as { codigoDeSaida?: number }).codigoDeSaida ?? 1;
    }
  }
  else if (grupo === 'chegadas') {
    if (argumentos.includes('--inquilino')) {
      rede.escrever(MENSAGEM_SEM_INQUILINO_NA_REDE);
      return 2;
    }
    if (argumentos[1] === 'aparar') {
      rede.escrever('"chegadas aparar" escreve no Acervo e so existe local: rode com `env -u MALOTE_SERVIDOR`.');
      return 2;
    }
    const leitura = lerPedidoDeChegadas(argumentos);
    if (!leitura.ok) {
      rede.escrever(leitura.erro);
      return 2;
    }
    const { pedido } = leitura;
    const qc = new URLSearchParams();
    if (pedido.pontoDePartida) qc.set('ponto-de-partida', '1');
    if (pedido.depois !== undefined) qc.set('depois', pedido.depois);
    if (pedido.conversa !== undefined) qc.set('conversa', pedido.conversa);
    if (pedido.configuracao !== undefined) qc.set('configuracao', pedido.configuracao);
    if (pedido.direcao !== undefined) qc.set('direcao', pedido.direcao);
    if (pedido.remetente !== undefined) qc.set('remetente', pedido.remetente);
    if (pedido.semRemetente.length > 0) qc.set('sem-remetente', pedido.semRemetente.join(','));
    if (pedido.tipos.length > 0) qc.set('tipo', pedido.tipos.join(','));
    if (pedido.origens.length > 0) qc.set('origem', pedido.origens.join(','));
    if (pedido.limite !== undefined) qc.set('limite', String(pedido.limite));
    if (pedido.comConteudo) qc.set('conteudo', '1');
    try {
      const r = await pedirGet(rede.servidor, rede.chave, `/chegadas?${qc.toString()}`);
      if (argumentos.includes('--json')) {
        rede.escrever(JSON.stringify(JSON.parse(r.corpo), null, 2));
      } else {
        for (const l of formatarChegadas(JSON.parse(r.corpo) as Parameters<typeof formatarChegadas>[0])) rede.escrever(l);
      }
      return 0;
    } catch (e) {
      rede.escrever((e as Error).message);
      return (e as { codigoDeSaida?: number }).codigoDeSaida ?? 1;
    }
  }
  else if (grupo === 'midia') {
    const anexoId = argumentos[1];
    if (anexoId === undefined) {
      rede.escrever('Informe o id do Anexo: malote midia <id> --saida <arquivo>.');
      return 2;
    }
    const saida = opcao(argumentos, 'saida');
    if (saida === undefined) {
      rede.escrever('Informe --saida <arquivo>.');
      return 2;
    }
    try {
      const r = await pedirGetBinario(rede.servidor, rede.chave, `/midia/${anexoId}`);
      writeFileSync(saida, r.bytes);
      rede.escrever(`Gravado: ${saida} (${r.bytes.length} bytes, ${r.contentType ?? 'sem content-type'}).`);
      return 0;
    } catch (e) {
      rede.escrever((e as Error).message);
      return (e as { codigoDeSaida?: number }).codigoDeSaida ?? 1;
    }
  } else {
    rede.escrever(`"${grupo}" ainda nao consulta por rede.`);
    return 2;
  }
  const qs = q.toString();
  try {
    const r = await pedirGet(rede.servidor, rede.chave, `${caminho}${qs ? `?${qs}` : ''}`);
    rede.escrever(JSON.stringify(JSON.parse(r.corpo), null, 2));
    return 0;
  } catch (e) {
    rede.escrever((e as Error).message);
    return (e as { codigoDeSaida?: number }).codigoDeSaida ?? 1;
  }
}

/**
 * `conversas` por REDE (#1202): a primeira pagina com o `proximo` do corpo e o aviso de corte na saida de erro, ou, com
 * `--tudo`, o laco das paginas num corpo so (sem `proximo`). Quem monta o laco e a CLI, como no `exportar`: a API so
 * entende cursor.
 */
async function consultarConversasPorRede(
  argumentos: string[],
  rede: { servidor: string; chave: string; escrever: (t: string) => void; erro?: (t: string) => void },
  q: URLSearchParams,
): Promise<number> {
  const tudo = argumentos.includes('--tudo');
  if (tudo && q.has('antes')) {
    rede.escrever('--tudo e --antes se contradizem: --tudo ja percorre todas as paginas.');
    return 2;
  }
  try {
    const todas: unknown[] = [];
    let ultimo: { conversas: unknown[]; proximo?: string } = { conversas: [] };
    for (;;) {
      const qs = q.toString();
      const r = await pedirGet(rede.servidor, rede.chave, `/conversas${qs ? `?${qs}` : ''}`);
      ultimo = JSON.parse(r.corpo) as { conversas: unknown[]; proximo?: string };
      if (!tudo) break;
      todas.push(...ultimo.conversas);
      if (ultimo.proximo === undefined) break;
      if (ultimo.proximo === q.get('antes')) {
        throw new Error('O servidor devolveu o mesmo cursor duas vezes; parei para nao repetir para sempre.');
      }
      q.set('antes', ultimo.proximo);
    }
    if (tudo) {
      rede.escrever(JSON.stringify({ conversas: todas }, null, 2));
    } else {
      rede.escrever(JSON.stringify(ultimo, null, 2));
      if (ultimo.proximo !== undefined) rede.erro?.(avisoDeCorteDeConversas(ultimo.conversas.length, ultimo.proximo));
    }
    return 0;
  } catch (e) {
    rede.escrever((e as Error).message);
    return (e as { codigoDeSaida?: number }).codigoDeSaida ?? 1;
  }
}

/**
 * `malote midia reprocessar` — a #1084: o UNICO comando local (fora de
 * `ouvir`/`servir`/rede) que precisa de verdade ser assincrono, porque baixar
 * midia e I/O de rede. Mesmo motivo do `ouvir`: `executar()` fica sincrona
 * para todo o resto, e este comando e despachado ANTES dela, no ponto de
 * entrada — nao dentro de `executarComAtor`, que nao pode `await`.
 *
 * Replica o mesmo setup de Registro/Ator de `executar()` (abrir Registro sob
 * `LOCAL`, resolver `--chave` DEPOIS de aberto, rodar o trabalho sob o Ator
 * resultante) — o Ator sobrevive aos `await` internos porque `comAtor` roda
 * o `AsyncLocalStorage` em volta da funcao assincrona INTEIRA, nao so da
 * parte sincrona dela.
 */
export async function executarMidiaReprocessar(
  argumentos: string[],
  ambiente: Ambiente,
): Promise<number> {
  const recusaDeBandeira = recusarBandeiras(argumentos, ambiente.escrever);
  if (recusaDeBandeira !== undefined) return recusaDeBandeira;
  const { escrever } = ambiente;
  const inquilino = opcao(argumentos, 'inquilino');
  if (inquilino === undefined) {
    escrever(
      'Uso: malote midia reprocessar --inquilino <id> [--ensaio] [--desde D] [--ate D] ' +
        '[--tipo image|video|audio|document|sticker|other] [--mensagem <id>] [--limite <n>] [--tudo]',
    );
    return 2;
  }
  // Erro de flag e codigo 2 antes de abrir o Registro, o Acervo, o Destino ou a rede: a leitura e pura (#1248).
  const recorte = lerRecorteDeMidia(argumentos);
  if ('erro' in recorte) {
    escrever(recorte.erro);
    return 2;
  }
  const chave = opcao(argumentos, 'chave');
  const registro = comAtor(LOCAL, () => abrirRegistro(ambiente.dados));
  const identidade = chave === undefined ? null : verificarChaveDeOperador(registro, chave);

  return comAtor(identidade === null ? LOCAL : atorDeOperador(identidade), async () => {
    try {
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        // Sem recorte, sem --tudo e sem --ensaio o comando tentaria TODOS os Anexos: recusa e mostra o tamanho disso.
        // A contagem vem do proprio ensaio, e vem ANTES do Destino: ela nao precisa dele (#1248).
        if (!recorte.ensaio && !recorte.tudo && !recorte.temRecorte) {
          const previa = await reprocessarMidiaNuncaObtida(acervo, null, { ensaio: true });
          escrever(
            `Sem recorte este comando tentaria baixar ${previa.elegiveis} Anexo(s) (de ${previa.ensaio?.candidatos ?? 0} ` +
              'candidatos) contra a plataforma. Use --ensaio para ver por tipo e por dia, um recorte ' +
              '(--desde, --ate, --tipo, --mensagem, --limite) ou --tudo para tentar todos.',
          );
          return 2;
        }
        const opcoesDoRecorte = {
          filtro: recorte.filtro,
          ...(recorte.limite === undefined ? {} : { limite: recorte.limite }),
        };
        if (recorte.ensaio) {
          const r = await reprocessarMidiaNuncaObtida(acervo, null, { ...opcoesDoRecorte, ensaio: true });
          for (const linha of linhasDoEnsaioDeMidia(r)) escrever(linha);
          return 0;
        }
        const destino = lerDestinoDeMidia(registro, inquilino);
        if (destino === undefined) {
          escrever(
            'Destino de Midia nao configurado para este Inquilino. Rode: ' +
              'malote inquilino destino --chave <valor> --inquilino <id> --endereco <caminho>',
          );
          return 1;
        }
        const r = await reprocessarMidiaNuncaObtida(acervo, destino.endereco, opcoesDoRecorte);
        escrever(`${r.recuperados} recuperado(s) (${r.bytesRecuperados} bytes).`);
        if (r.falhas > 0) escrever(`${r.falhas} falharam.`);
        if (r.naoElegiveis > 0) escrever(`${r.naoElegiveis} nao elegivel(is) (nao veio de recepcao ao vivo).`);
        if (r.foraDoLimite > 0) escrever(`${r.foraDoLimite} elegivel(is) ficaram de fora pelo limite.`);
        return 0;
      } finally {
        acervo.fechar();
      }
    } finally {
      registro.fechar();
    }
  });
}

/**
 * Executa a CLI. Recebe o ambiente por parâmetro em vez de ler `process`,
 * para que o teste rode o caminho real sem tocar no processo nem no HOME.
 */
export function executar(argumentos: string[], ambiente: Ambiente): number {
  const recusaDeBandeira = recusarBandeiras(argumentos, ambiente.escrever);
  if (recusaDeBandeira !== undefined) return recusaDeBandeira;
  const { escrever } = ambiente;
  const chave = opcao(argumentos, 'chave');

  if (argumentos.length === 0 || temBandeira(argumentos, 'ajuda')) {
    escrever(AJUDA);
    return 0;
  }

  // ANTES de abrir o Registro, e isso e a decisao, nao um detalhe de ordem:
  // quem instala de fora roda `malote --versao` antes de existir instalacao
  // alguma. Despachado depois da abertura, ele criaria `registro.db` numa raiz
  // vazia, migraria a base e gravaria Operacao — tudo para responder um numero
  // que nao depende de nada disso.
  if (temBandeira(argumentos, 'versao')) {
    escrever(versaoDoProduto());
    return 0;
  }

  // Despacho PRECOCE do modo rede — antes de abrir Registro, Acervo ou criar
  // pasta nenhuma: invocacao errada nao produz efeito local (criterio 9 do
  // ciclo 21). FAIL-CLOSED: a rede so atende comandos de LEITURA declarados;
  // todo o resto com --servidor/MALOTE_SERVIDOR recusa como operacao local.
  const servidorRede = opcao(argumentos, 'servidor') ?? ambiente.servidor;
  if (servidorRede !== undefined) {
    // O caminho legitimo da rede e interceptado no bloco de entrada
    // (executarConsultaRede). Se chegou AQUI com servidor declarado, ou e
    // comando que a rede nao atende (escrita/operacao), ou a invocacao veio
    // direta — nos dois casos, e local.
    escrever(`"${argumentos[0] ?? ''}" e uma operacao LOCAL — o modo rede so consulta.`);
    return 2;
  }

  // Abrir o Registro pode MIGRAR, e migrar grava Operacao — entao a abertura
  // acontece dentro de um escopo de Ator, e nao antes dele.
  //
  // O Ator aqui e `local`, e nao o da chave, por um fato: neste instante
  // nenhuma credencial foi verificada, porque verificar exige a base que ainda
  // esta sendo aberta. `local` diz exatamente isso — ninguem apresentou
  // credencial ate aqui —, e e mais honesto que atribuir a migracao a uma
  // chave que so vai ser conferida na linha seguinte.
  //
  // Sem isto, a Operacao da MIGRACAO — uma das mais dignas de auditoria —
  // seria a unica a sair `indeterminado`. Medido em 03/09/2026, contra copia
  // da base real.
  const registro = comAtor(LOCAL, () => abrirRegistro(ambiente.dados));
  // A chave e conferida UMA vez por invocacao, aqui, e o resultado desce para
  // quem autoriza. Verificar de novo la dentro dobraria a derivacao e — pior —
  // duplicaria a linha em `tentativas_de_chave`, que e prova de acesso.
  const identidade = chave === undefined ? null : verificarChaveDeOperador(registro, chave);
  // O Ator vale para a invocacao inteira: a CLI e uma sessao so, sincrona do
  // comeco ao fim. `local` quando ninguem apresentou credencial — fato que o
  // sistema conhece, e nao rotulo que alguem escolheu.
  return comAtor(identidade === null ? LOCAL : atorDeOperador(identidade), () =>
    executarComAtor(argumentos, ambiente, registro, chave, identidade),
  );
}

function executarComAtor(
  argumentos: string[],
  ambiente: Ambiente,
  registro: Registro,
  chave: string | undefined,
  identidade: string | null,
): number {
  const { escrever } = ambiente;
  try {
    const [grupo, sub, acao] = argumentos;

    if (grupo === 'acesso' && sub === 'chave') {
      // Ato ADMINISTRATIVO: o modelo diz que Chave de Acesso e emitida por
      // Chave de Operador, nunca por outra Chave de Acesso. A autorizacao vem
      // antes de qualquer leitura — inclusive antes de dizer se o Inquilino
      // existe, que ja seria informacao.
      autorizarAdministracao(registro, chave, identidade);

      if (acao === 'emitir') {
        const inquilino = opcao(argumentos, 'inquilino');
        if (inquilino === undefined) {
          escrever('Uso: malote acesso chave emitir --chave <valor> --inquilino <id>');
          return 2;
        }
        const criada = emitirChaveDeAcesso(registro, inquilino);
        escrever('Chave de Acesso emitida.');
        escrever(`  id:    ${criada.id}`);
        escrever(`  valor: ${criada.valor}`);
        escrever('Guarde agora: este valor nao e recuperavel depois.');
        return 0;
      }

      if (acao === 'listar') {
        const inquilino = opcao(argumentos, 'inquilino');
        if (inquilino === undefined) {
          escrever('Uso: malote acesso chave listar --chave <valor> --inquilino <id>');
          return 2;
        }
        for (const c of listarChavesDeAcesso(registro, inquilino)) {
          const estado = c.revogadaEm === null ? 'ativa' : `revogada em ${c.revogadaEm}`;
          escrever(`${c.id}  emitida em ${c.criadaEm}  ${estado}`);
        }
        return 0;
      }

      if (acao === 'revogar') {
        const id = opcao(argumentos, 'id');
        if (id === undefined) {
          escrever('Uso: malote acesso chave revogar --chave <valor> --id <id>');
          return 2;
        }
        revogarChaveDeAcesso(registro, id);
        escrever(`Chave de Acesso ${id} revogada.`);
        return 0;
      }

      escrever('Uso: malote acesso chave emitir|listar|revogar');
      return 2;
    }

    if (grupo === 'servir') {
      // Como o ouvinte: processo longo, e esta porta e SINCRONA. A recusa de
      // endereco fica aqui tambem, para que o teste possa medi-la sem subir
      // servidor nenhum — e para que errar o endereco falhe cedo, e nao depois
      // de o socket ja estar aberto.
      const recusa = enderecoRecusado(
        opcao(argumentos, 'endereco') ?? '127.0.0.1',
        temBandeira(argumentos, 'exposto'),
      );
      if (recusa !== null) {
        escrever(recusa);
        return 2;
      }
      escrever('O servidor nao roda por esta porta. Invoque `malote servir` no terminal.');
      return 2;
    }

    if (grupo === 'armazenamento') {
      escrever('O armazenamento remoto nao roda por esta porta. Invoque `malote armazenamento` no terminal.');
      return 2;
    }

    if (grupo === 'ouvir') {
      // O ouvinte e um processo longo, e esta porta e SINCRONA — 528 testes
      // chamam `executar()` e esperam um numero de volta. O despacho dele
      // acontece no bloco de entrada, e este ramo existe para que quem chegar
      // por aqui receba uma frase, e nao "comando desconhecido".
      escrever('O ouvinte nao roda por esta porta. Invoque `malote ouvir` no terminal.');
      return 2;
    }

    if (grupo === 'ouvinte' && sub === 'estado') {
      const conta = opcao(argumentos, 'conta');
      if (conta === undefined) {
        escrever('Uso: malote ouvinte estado --conta <nome>');
        return 2;
      }
      // Ler o efeito NAO abre o Acervo: abrir para escrita MIGRA a base, e um
      // verificador que roda de minuto em minuto nao pode ter esse poder.
      // Contar o derrame le OUTRO arquivo, e preserva essa propriedade.
      const caminhosDoEstado = caminhosDaConta(ambiente.estado, conta);
      const instante = lerUltimoEvento(caminhosDoEstado.ultimoEvento);
      if (instante === null) {
        escrever(`Conta ${conta}: sem evento registrado.`);
        return 1;
      }
      // A CONTAGEM ENTRA SO NO --json, E ISSO NAO E ESTILO.
      //
      // O watchdog da frota (`jd-health-check`) passa a saida INTEIRA para
      // `date -u -d "$saida"`. Uma linha a mais e a conversao falha nos dois
      // ramos, o instante vira 0, e a idade calculada conta desde 1970 —
      // alarme de silencio em toda execucao, em todas as contas. Medido em
      // 09/09/2026, lendo o consumidor real antes de mexer na saida.
      //
      // `derramados` conta EVENTOS e `lotes` conta a unidade da drenagem: um
      // lote de cinco e UM lote e CINCO eventos, e quem pergunta "o que esta
      // parado?" quer o segundo numero.
      if (temBandeira(argumentos, 'json')) {
        escrever(
          JSON.stringify({
            conta,
            ultimoEvento: new Date(instante).toISOString(),
            derramados: contarEventosDerramados(caminhosDoEstado.derrame),
            lotes: contarDerrame(caminhosDoEstado.derrame),
            // A serie de vigilancia da fonte de correspondencia (#775), em
            // baldes diarios. SO aqui, nunca na saida default: o watchdog da
            // frota converte a saida INTEIRA com `date -u -d`, e uma linha a
            // mais faria o instante virar 0 e alarmar silencio em toda conta,
            // em toda execucao. Medido em 09/09/2026.
            //
            // Contagem crua e sem juizo: quem compara com a linha de base e
            // decide se a fonte secou e a frota. O produto conta.
            correspondencia: lerCorrespondencia(caminhosDoEstado.correspondencia),
            // A contagem de par utilizavel (#1641): a outra forma na direcao certa, irma da crua acima; so cresce a saida.
            parUtilizavel: lerParUtilizavel(caminhosDoEstado.correspondencia),
            // O ultimo Retrato de Estado recebido, ou `null`. E `null` NAO e
            // zero: sem este campo, "nenhuma Conversa marcada" e "o retrato
            // nao veio" viram a mesma resposta, e so na segunda e que nao se
            // pode concluir nada. A fixacao so chega por Retrato, e ele chegou
            // uma vez em nove dias — reiniciar o processo nao o provoca.
            ultimoRetrato: lerUltimoRetrato(caminhosDoEstado.retrato),
            pulos: lerPulos(caminhosDoEstado.pulos),
            // O que a recepcao nao gravou como Mensagem, por dia e por tipo (#1159): so tipos e numeros.
            descartes: lerDescartes(caminhosDoEstado.descartes),
            // As Mensagens GRAVADAS so por causa da janela de relogio, por dia (#1204): serie propria, no formato da dos
            // descartes. So o --json: a saida default e contrato com o watchdog.
            instantesAdiantados: lerDescartes(caminhosDoEstado.adiantadas),
            // Quanto esta guardado (eventos e bytes), nunca o conteudo. Le o arquivo para contar: o custo
            // cresce com o teto (medido: 2 x 50 MiB custam ~92 ms e ~392 MB de RSS), e so o --json paga.
            guarda: estadoDaGuarda(caminhosDoEstado.guarda),
            // O instante do ultimo frame que a Conexao recebeu (#1162), ou `null`. `null` e SINAL
            // INDISPONIVEL (arquivo ausente ou ilegivel, ou biblioteca sem o gancho), NUNCA "Conexao
            // morta": quem consome alarma por sinal PRESENTE e velho, jamais por ausencia. So o --json:
            // a saida default e contrato com o watchdog.
            ultimoSinalDaConexao: instanteOuNulo(lerSinalDaConexao(caminhosDoEstado.sinal)),
            // O estado dos Pendentes da Plataforma da ultima Conexao (#1151), ou `null`. `null` e INDISPONIVEL (arquivo ausente
            // ou ilegivel, ou biblioteca sem a superficie), NUNCA "sem pendentes". `em-andamento` com `atualizadoEm` velho e
            // `ultimoSinalDaConexao` parado e processo morto, nao Pendentes presos. So o --json: a saida default e contrato
            // com o watchdog. NAO reusa `lotes`, que e do Derrame.
            pendentes: lerEstadoDosPendentes(caminhosDoEstado.pendentes),
            // Os pedidos de reenvio que a plataforma fez ao ouvinte (#1420): serie por dia, acumulada entre Conexoes, so
            // tipos e numeros. `null` e INDISPONIVEL (arquivo ausente, ilegivel ou sem `desde`), NUNCA "nenhum pedido":
            // `desde` presente com `dias` sem o dia e que diz "nenhum pedido". So o --json: a saida default e contrato
            // com o watchdog.
            reenvios: lerReenvios(caminhosDoEstado.reenvios),
            // As falhas de decifra (#1537): por dia, direcao, tipo e causa, com a situacao de cada mensagem. Lido SO dos
            // arquivos (o ouvinte reconfere com o Acervo que ja tem aberto): este comando nunca abre o Acervo. `null` e
            // INDISPONIVEL, com o motivo ao lado, NUNCA zero. So o --json: a saida default e contrato com o watchdog.
            ...((): Record<string, unknown> => {
              const leitura = lerBlocoDaDecifra(
                { registro: caminhosDoEstado.decifra, contadores: caminhosDoEstado.decifraContador },
                Date.now(),
              );
              return { decifra: leitura.bloco, ...(leitura.bloco === null ? { decifraIndisponivel: leitura.motivo } : {}) };
            })(),
          }),
        );
        return 0;
      }
      escrever(new Date(instante).toISOString());
      return 0;
    }

    if (grupo === 'ouvinte' && sub === 'reprocessar-descartados') {
      const conta = opcao(argumentos, 'conta');
      const inquilino = opcao(argumentos, 'inquilino');
      const apelido = opcao(argumentos, 'configuracao');
      if (conta === undefined || inquilino === undefined || apelido === undefined) {
        escrever(
          'Uso: malote ouvinte reprocessar-descartados --inquilino <id> --conta <nome> --configuracao <apelido>',
        );
        return 2;
      }
      const cfgDaGuarda = configuracaoPorApelido(registro, inquilino, 'whatsapp', apelido);
      if (cfgDaGuarda === undefined) {
        throw new Error(
          `Configuracao "${apelido}" nao existe no Inquilino ${inquilino}. ` +
            'Reprocessar NAO cria: o evento guardado pertence a conta que o recebeu.',
        );
      }
      // UM DONO POR VEZ: o ouvinte tambem grava na guarda, e a reescrita entre a
      // leitura e a troca apagaria o que ele acrescentasse.
      if ((ambiente.ouvinteEscrevendo ?? ouvinteEscrevendoNoSistema)(conta)) {
        escrever(
          `Ha um ouvinte escrevendo na conta ${conta}, e ele tambem grava na guarda. ` +
            'Pare o servico antes de reprocessar: o que ele guardar entre a leitura e a troca some.',
        );
        return 2;
      }
      const caminhoDaGuarda = caminhosDaConta(ambiente.estado, conta).guarda;
      if (estadoDaGuarda(caminhoDaGuarda).eventos === 0) {
        escrever(`Conta ${conta}: nada guardado. Nada a fazer.`);
        return 0;
      }
      const acervoDaGuarda = acervoDoInquilino(registro, ambiente.dados, inquilino);
      const enderecoDaContaDaGuarda = lerEnderecosDaConta(registro, cfgDaGuarda.id)?.jid ?? undefined;
      try {
        const r = reprocessarDescartados(
          acervoDaGuarda,
          caminhoDaGuarda,
          { id: cfgDaGuarda.id, fonte: 'whatsapp' },
          Date.now(),
          {
            ...(ambiente.decodificador !== undefined ? { decodificar: ambiente.decodificador } : {}),
            ...(enderecoDaContaDaGuarda !== undefined ? { enderecoDaConta: enderecoDaContaDaGuarda } : {}),
          },
        );
        escrever(
          `Conta ${conta}: ${r.lidos} evento(s) lido(s), ${r.gravados} gravado(s), ` +
            `${r.mantidos} mantido(s) na guarda, ${r.retirados} retirado(s) por serem ruido.`,
        );
        // So a contagem: o texto da edicao nunca vai a saida.
        if (r.edicoes > 0) escrever(`  ${r.edicoes} edicao(oes) de Mensagem gravada(s).`);
      } finally {
        // MUTANTE EQUIVALENTE OBSERVAVEL (medido em 08/10/2026): tirar este `fechar` nao derruba
        // teste algum, porque o comando e o processo terminam logo em seguida. Fica por higiene,
        // como no reprocessar do derrame; nao gastar um teste tentando mata-lo.
        acervoDaGuarda.fechar();
      }
      return 0;
    }

    if (grupo === 'ouvinte' && sub === 'reprocessar') {
      const conta = opcao(argumentos, 'conta');
      const inquilino = opcao(argumentos, 'inquilino');
      const apelido = opcao(argumentos, 'configuracao');
      if (conta === undefined || inquilino === undefined || apelido === undefined) {
        escrever(
          'Uso: malote ouvinte reprocessar --inquilino <id> --conta <nome> --configuracao <apelido>',
        );
        return 2;
      }
      const cfgDoDerrame = configuracaoPorApelido(registro, inquilino, 'whatsapp', apelido);
      if (cfgDoDerrame === undefined) {
        throw new Error(
          `Configuracao "${apelido}" nao existe no Inquilino ${inquilino}. ` +
            'Reprocessar NAO cria: o evento derramado pertence a conta que o recebeu.',
        );
      }
      // UM DONO POR VEZ. Ver `ouvinteEscrevendoNoSistema`.
      if ((ambiente.ouvinteEscrevendo ?? ouvinteEscrevendoNoSistema)(conta)) {
        escrever(
          `Ha um ouvinte escrevendo na conta ${conta}, e ele tambem grava no derrame. ` +
            'Pare o servico antes de reprocessar: dois escritores no mesmo arquivo perdem lote ' +
            '— o que for derramado entre a leitura e o descarte some sem ter sido gravado.',
        );
        return 2;
      }
      const caminhoDoDerrame = caminhosDaConta(ambiente.estado, conta).derrame;
      const lotes = lerDerrame(caminhoDoDerrame);
      if (lotes.length === 0) {
        escrever(`Conta ${conta}: nada derramado. Nada a fazer.`);
        return 0;
      }
      const acervoDoDerrame = acervoDoInquilino(registro, ambiente.dados, inquilino);
      const enderecoDaContaDoDerrame = lerEnderecosDaConta(registro, cfgDoDerrame.id)?.jid ?? undefined;
      let gravados = 0;
      let edicoes = 0;
      let lotesFeitos = 0;
      const relatos: RelatoDeRecepcao[] = [];
      try {
        // Um lote de cada vez, e PARA no primeiro que nao passar. Seguir em
        // frente deixaria buraco no meio do arquivo, e o arquivo e a ordem em
        // que os eventos chegaram.
        for (const lote of lotes) {
          const r = receberEvento(acervoDoDerrame, lote as never, {
            // `ouvinte reprocessar` e comando do Operador sobre lote que ficou parado: pode ser antigo, e e reprocesso.
            origemDaChegada: 'reprocesso',
            agora: Date.now(),
            configuracao: { id: cfgDoDerrame.id, fonte: 'whatsapp' },
            ...(ambiente.decodificador !== undefined ? { decodificar: ambiente.decodificador } : {}),
            ...(enderecoDaContaDoDerrame !== undefined ? { enderecoDaConta: enderecoDaContaDoDerrame } : {}),
          });
          gravados += r.gravados;
          edicoes += r.edicoes;
          relatos.push(r);
          lotesFeitos += 1;
        }
      } finally {
        acervoDoDerrame.fechar();
      }
      // So descarta com TUDO reprocessado. Descartar parcial perderia
      // exatamente o que o derrame existe para nao perder.
      if (lotesFeitos === lotes.length) {
        // O contador so anota a rodada COMPLETA: o reprocessar e tudo-ou-nada, e se um lote
        // falhar a rodada seguinte refaz os anteriores. Anotar por lote contaria duas vezes.
        for (const r of relatos) {
          registrarDescartes(caminhosDaConta(ambiente.estado, conta), r, Date.now(), escrever);
        }
        descartarDerrame(caminhoDoDerrame);
        escrever(`Conta ${conta}: ${lotesFeitos} lote(s) reprocessado(s), ${gravados} gravada(s).`);
        if (edicoes > 0) escrever(`  ${edicoes} edicao(oes) de Mensagem gravada(s).`);
        escrever('Derrame esvaziado.');
        return 0;
      }
      escrever(
        `Conta ${conta}: ${lotesFeitos} de ${lotes.length} lote(s) reprocessado(s). ` +
          'O derrame FICA — rode de novo depois de resolver a causa.',
      );
      return 1;
    }

    if (grupo === 'transcricao' && sub === 'reprocessar') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) {
        escrever('Uso: malote transcricao reprocessar --inquilino <id>');
        return 2;
      }
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const n = reenfileirarFalhas(acervo);
        if (argumentos.includes('--json')) {
          escrever(JSON.stringify({ reenfileiradas: n }));
        } else {
          escrever(`${n} Transcricao(oes) que tinham falhado voltaram para pendente.`);
        }
        return 0;
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'transcricao' && sub === 'incluir-estoque') {
      const inquilino = opcao(argumentos, 'inquilino');
      const limiteTexto = opcao(argumentos, 'limite');
      if (inquilino === undefined || limiteTexto === undefined) {
        escrever('Uso: malote transcricao incluir-estoque --inquilino <id> --limite <n> [--json]');
        return 2;
      }
      const limite = Number(limiteTexto);
      if (!Number.isInteger(limite) || limite <= 0) {
        escrever('--limite precisa ser um inteiro maior que zero.');
        return 2;
      }
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const r = incluirEstoqueEmTranscricao(acervo, limite);
        if (argumentos.includes('--json')) {
          escrever(JSON.stringify(r));
        } else {
          escrever(`${r.promovidos} Anexo(s) de audio promovido(s) do estoque para a fila de Transcricao.`);
        }
        return 0;
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'transcricao' && sub === 'solicitar') {
      const inquilino = opcao(argumentos, 'inquilino');
      const anexo = opcao(argumentos, 'anexo');
      if (inquilino === undefined || anexo === undefined) {
        escrever('Uso: malote transcricao solicitar --anexo <id> --inquilino <id>');
        return 2;
      }
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const r = solicitarTranscricao(acervo, anexo);
        if (!r.aceita) {
          escrever(`Recusado: ${r.motivoDeRecusa}`);
          return 1;
        }
        escrever(`Anexo ${anexo} solicitado — na frente da fila de Transcricao.`);
        return 0;
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'transcricao' && sub === 'estado') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) {
        escrever('Uso: malote transcricao estado --inquilino <id> [--json]');
        return 2;
      }
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const contagens = contarTranscricoesPorEstado(acervo);
        const motorConfigurado = configuracaoDoMotor(process.env) !== undefined;
        const porEstado = Object.fromEntries(contagens.map((c) => [c.estado, c.n]));
        if (argumentos.includes('--json')) {
          escrever(JSON.stringify({ motorConfigurado, porEstado }));
        } else {
          escrever(`Motor: ${motorConfigurado ? 'configurado' : 'NAO configurado'}`);
          for (const c of contagens) escrever(`  ${c.estado}: ${c.n}`);
        }
        return 0;
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'enviar') {
      const inquilino = opcao(argumentos, 'inquilino');
      const apelido = opcao(argumentos, 'configuracao');
      const para = opcao(argumentos, 'para');
      const conversa = opcao(argumentos, 'conversa');
      const texto = opcao(argumentos, 'texto');
      const imagem = opcao(argumentos, 'imagem');
      const documento = opcao(argumentos, 'documento');
      if (inquilino === undefined || apelido === undefined || (para === undefined && conversa === undefined)) {
        escrever(
          'Uso: malote enviar --inquilino <id> --configuracao <apelido> (--para <endereco> | --conversa <id>) ' +
            '(--texto <texto> | --imagem <caminho> [--texto <legenda>] | ' +
            '--documento <caminho> [--texto <legenda>])',
        );
        return 2;
      }
      if (para !== undefined && conversa !== undefined) {
        escrever('Informe --conversa OU --para, nunca os dois. A conta (--configuracao) vai sempre explicita.');
        return 2;
      }
      if (imagem === undefined && documento === undefined && texto === undefined) {
        escrever('Informe --texto, --imagem ou --documento.');
        return 2;
      }
      if (imagem !== undefined && documento !== undefined) {
        escrever('--imagem e --documento sao mutuamente exclusivos.');
        return 2;
      }
      if (para !== undefined && !para.includes('@')) {
        escrever(
          `--para precisa de endereco completo (ex.: 5511999990000@s.whatsapp.net), recebido "${para}".`,
        );
        return 2;
      }
      // BUSCA, NUNCA CRIA — mesmo motivo de `ouvir.ts`: Configuracao errada por
      // digitacao criaria uma conta paralela, e o Envio ficaria pendente para
      // sempre numa fila que nenhum `ouvir` le, sem alarme.
      const cfg = configuracaoPorApelido(registro, inquilino, 'whatsapp', apelido);
      if (cfg === undefined) {
        escrever(`Configuracao "${apelido}" nao existe neste Inquilino para whatsapp.`);
        return 2;
      }
      const caminhoDeMidia = imagem ?? documento;
      if (caminhoDeMidia !== undefined && !existsSync(caminhoDeMidia)) {
        escrever(`Arquivo nao encontrado: ${caminhoDeMidia}`);
        return 2;
      }
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      // Staging por COPIA: o original do usuario nunca e movido nem apagado.
      let caminhoDeStaging: string | undefined;
      try {
        // O destino: o endereco cru de `--para`, ou o que `--conversa` resolve (#1323). A conta (`--configuracao`) e
        // sempre explicita: nunca vem da Conversa, so e conferida contra ela (a direta e chaveada pela Configuracao).
        let destino: Parameters<typeof registrarEnvio>[1]['destino'] = { enderecoCru: para as string };
        const sobreODestino: { conversa?: string; redirecionadaDe?: string } = {};
        const sobreOEndereco: SobreOEndereco = {};
        if (conversa !== undefined) {
          const r = resolverDestinoPorConversa(acervo, conversa as never);
          if (r.tipo === 'inexistente') {
            escrever(`Conversa "${conversa}" nao existe neste Inquilino.`);
            return 2;
          }
          if (r.dada.fonte !== 'whatsapp') {
            escrever(`A Conversa e de ${r.dada.fonte}, e so o whatsapp tem Envio.`);
            return 2;
          }
          if (!enderecoEhDestinatarioDeEnvio(r.dada.endereco)) {
            escrever('A Conversa nao e destinatario de Envio (feed de status ou lista de transmissao).');
            return 2;
          }
          if (!r.dada.coletiva && r.dada.configuracaoId !== cfg.id) {
            escrever(`A Conversa direta pertence a outra Configuracao: use --configuracao da conta dona dela, nao "${apelido}".`);
            return 2;
          }
          destino = r.tipo === 'conversa' ? { conversaId: r.usada.id } : { enderecoCru: r.endereco };
          if (r.tipo === 'conversa') sobreODestino.conversa = r.usada.id;
          if (r.tipo === 'endereco' || r.usada.id !== r.dada.id) sobreODestino.redirecionadaDe = r.dada.id;
        }
        if (conversa === undefined) {
          const consulta = consultarDestinoDeWhatsapp(acervo, para as string);
          if (consulta.situacao === 'redirecionado') sobreOEndereco.enderecoUsado = consulta.usado;
          if (consulta.situacao === 'desconhecido') sobreOEndereco.enderecoDesconhecido = true;
        }
        let conteudo: Parameters<typeof registrarEnvio>[1]['conteudo'];
        if (caminhoDeMidia === undefined) {
          conteudo = { tipo: 'texto', texto: texto as string };
        } else {
          const pastaDeStaging = join(ambiente.dados, 'envios-pendentes');
          mkdirSync(pastaDeStaging, { recursive: true });
          caminhoDeStaging = join(pastaDeStaging, randomUUID());
          copyFileSync(caminhoDeMidia, caminhoDeStaging);
          const mimetype = mimetypeDoCaminho(caminhoDeMidia);
          const legenda = texto !== undefined ? { legenda: texto } : {};
          conteudo =
            imagem !== undefined
              ? { tipo: 'imagem', caminhoArquivo: caminhoDeStaging, mimetype, ...legenda }
              : {
                  tipo: 'documento',
                  caminhoArquivo: caminhoDeStaging,
                  mimetype,
                  nomeDeArquivo: basename(caminhoDeMidia),
                  ...legenda,
                };
        }
        const r = registrarEnvio(acervo, {
          configuracaoId: cfg.id,
          destino,
          conteudo,
        });
        if (argumentos.includes('--json')) {
          escrever(
            JSON.stringify({
              envioId: r.envioId,
              identificadorDeEnvio: r.identificadorDeEnvio,
              configuracao: apelido,
              ...sobreODestino,
              ...sobreOEndereco,
            }),
          );
        } else {
          escrever(`Envio registrado: ${r.envioId} (pendente — processado pelo "malote ouvir" da conta).`);
          // A conta que fala fica explicita na saida (#1323).
          const destinoNaSaida =
            conversa === undefined
              ? mascararEndereco(para as string)
              : sobreODestino.conversa !== undefined
                ? `a Conversa ${sobreODestino.conversa}`
                : 'o endereco canonico da Conversa dada';
          escrever(`  pela Configuracao ${apelido}, para ${destinoNaSaida}.`);
          if (sobreODestino.redirecionadaDe !== undefined) {
            escrever(
              sobreODestino.conversa !== undefined
                ? `  Conversa ${sobreODestino.conversa} usada no lugar de ${sobreODestino.redirecionadaDe} (a forma canonica do mesmo endereco).`
                : `  O endereco canonico foi usado no lugar da Conversa ${sobreODestino.redirecionadaDe} (a canonica ainda nao existe; nasce quando a mensagem sai).`,
            );
          }
          for (const linha of linhasSobreOEndereco(para as string, sobreOEndereco)) escrever(linha);
        }
        return 0;
      } catch (erro) {
        // Pedido nao gravado: a copia nao tem dono. Limpeza best-effort.
        if (caminhoDeStaging !== undefined) {
          try {
            unlinkSync(caminhoDeStaging);
          } catch {
            // ja nao existe
          }
        }
        throw erro;
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'envio' && sub === 'reprocessar') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) {
        escrever('Uso: malote envio reprocessar --inquilino <id>');
        return 2;
      }
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const n = reenfileirarEnviosFalhos(acervo);
        // Inclui os que ja estavam pendentes, entre eles os orfaos de um
        // vinculo invalidado: a causa nao e do Envio e nao se resolve aqui.
        const pendentes = contarEnviosPorEstado(acervo).find((c) => c.estado === 'pendente')?.n ?? 0;
        if (argumentos.includes('--json')) {
          escrever(JSON.stringify({ reenfileirados: n, pendentes }));
        } else {
          escrever(`${n} Envio(s) que tinham falhado voltaram para pendente.`);
          escrever(`${pendentes} Envio(s) pendente(s) no total, a espera de um "malote ouvir" com vinculo ativo.`);
        }
        return 0;
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'envio' && sub === 'estado') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) {
        escrever('Uso: malote envio estado --inquilino <id> [--json]');
        return 2;
      }
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const contagens = contarEnviosPorEstado(acervo);
        const porEstado = Object.fromEntries(contagens.map((c) => [c.estado, c.n]));
        if (argumentos.includes('--json')) {
          escrever(JSON.stringify(porEstado));
        } else {
          for (const c of contagens) escrever(`  ${c.estado}: ${c.n}`);
        }
        return 0;
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'operador' && sub === 'chave' && acao === 'criar') {
      autorizarBootstrap(registro, chave, identidade);
      const criada = criarChaveDeOperador(registro);
      escrever('Chave de Operador criada.');
      escrever(`  id:    ${criada.id}`);
      escrever(`  valor: ${criada.valor}`);
      escrever('Guarde agora: este valor nao e recuperavel depois.');
      return 0;
    }

    if (grupo === 'operador' && sub === 'chave' && acao === 'listar') {
      autorizarAdministracao(registro, chave, identidade);
      for (const c of listarChavesDeOperador(registro)) {
        const estado = c.revogadaEm === null ? 'ativa' : `revogada em ${c.revogadaEm}`;
        escrever(`${c.id}  criada em ${c.criadaEm}  ${estado}`);
      }
      return 0;
    }

    if (grupo === 'operador' && sub === 'chave' && acao === 'revogar') {
      autorizarAdministracao(registro, chave, identidade);
      const id = opcao(argumentos, 'id');
      if (id === undefined) throw new Error('Informe --id da Chave a revogar.');
      revogarChaveDeOperador(registro, id);
      escrever(`Chave ${id} revogada.`);
      return 0;
    }

    if (grupo === 'inquilino' && sub === 'criar') {
      autorizarAdministracao(registro, chave, identidade);
      const titular = opcao(argumentos, 'titular');
      if (titular === undefined) throw new Error('Informe --titular.');
      const id = criarInquilino(registro, { titularNome: titular });
      escrever('Inquilino criado.');
      escrever(`  id: ${id}`);
      return 0;
    }

    if (grupo === 'inquilino' && sub === 'listar') {
      autorizarAdministracao(registro, chave, identidade);
      const todos = listarInquilinos(registro);
      if (temBandeira(argumentos, 'json')) {
        escrever(JSON.stringify(todos, null, 2));
      } else {
        for (const i of todos) escrever(`${i.id}  ${i.titularNome}  criado em ${i.criadoEm}`);
      }
      return 0;
    }

    if (grupo === 'inquilino' && sub === 'destino') {
      autorizarAdministracao(registro, chave, identidade);
      const inquilino = opcao(argumentos, 'inquilino');
      const endereco = opcao(argumentos, 'endereco');
      if (inquilino === undefined) throw new Error('Informe --inquilino.');
      if (endereco === undefined) throw new Error('Informe --endereco.');
      configurarDestinoDeMidia(registro, inquilino, { natureza: 'local', endereco });
      escrever(`Destino de Midia do Inquilino ${inquilino} apontado para ${endereco}.`);
      return 0;
    }

    if (grupo === 'inquilino' && sub === 'destino-remoto') {
      autorizarAdministracao(registro, chave, identidade);
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino.');
      const atual = lerDestinoRemotoDeMidia(registro, inquilino);
      // `--remoto` so e exigido na primeira declaracao: depois, o que nao vem fica como esta gravado.
      const remotoDado = opcao(argumentos, 'remoto');
      if (remotoDado === undefined && atual === undefined) {
        throw new Error('Informe --remoto (a primeira declaracao precisa do nome do remoto).');
      }
      const remoto = remotoDado ?? atual?.remoto ?? '';
      const pastaBase = opcao(argumentos, 'pasta') ?? atual?.pastaBase ?? PADROES_DO_DESTINO_REMOTO.pastaBase;
      const alvoMudou = atual !== undefined && (remoto !== atual.remoto || pastaBase !== atual.pastaBase);
      const apagarLocalDado = opcao(argumentos, 'apagar-local');
      // Liberar o apagamento local (de travado a liberado, ou de novo depois de trocar o alvo) exige --confirmo.
      if (apagarLocalDado === 'sim' && (atual?.apagarLocal !== true || alvoMudou) && !temBandeira(argumentos, 'confirmo')) {
        throw new Error(
          'Liberar o apagamento local faz o servico apagar a copia local depois de verificar o remoto: ' +
            'confira uma amostra no remoto e repita com --confirmo.',
        );
      }
      let apagarLocal =
        apagarLocalDado === undefined ? (atual?.apagarLocal ?? PADROES_DO_DESTINO_REMOTO.apagarLocal) : apagarLocalDado === 'sim';
      // Trocar o remoto ou a pasta-base com a trava liberada a RELIGA: a autorizacao era para o alvo antigo.
      const religou = alvoMudou && apagarLocalDado === undefined && apagarLocal;
      if (religou) apagarLocal = false;
      const destino = {
        remoto,
        pastaBase,
        janelaDias:
          inteiroDaOpcao(opcao(argumentos, 'janela-dias'), '--janela-dias') ??
          atual?.janelaDias ??
          PADROES_DO_DESTINO_REMOTO.janelaDias,
        apagarLocal,
        fuso: opcao(argumentos, 'fuso') ?? atual?.fuso ?? PADROES_DO_DESTINO_REMOTO.fuso,
        transferencias:
          inteiroDaOpcao(opcao(argumentos, 'transferencias'), '--transferencias') ??
          atual?.transferencias ??
          PADROES_DO_DESTINO_REMOTO.transferencias,
        chamadasPorSegundo:
          inteiroDaOpcao(opcao(argumentos, 'chamadas-por-segundo'), '--chamadas-por-segundo') ??
          atual?.chamadasPorSegundo ??
          PADROES_DO_DESTINO_REMOTO.chamadasPorSegundo,
      };
      configurarDestinoRemotoDeMidia(registro, inquilino, destino);
      escrever(
        `Destino Remoto do Inquilino ${inquilino}: remoto ${destino.remoto}, pasta ${destino.pastaBase === '' ? '(raiz)' : destino.pastaBase}, ` +
          `janela de copia local ${destino.janelaDias} dia(s), apagamento local: ${destino.apagarLocal ? 'LIBERADO' : 'travado'}.`,
      );
      if (religou) {
        escrever(
          'A trava foi RELIGADA porque o remoto ou a pasta-base mudou. Libere de novo com --apagar-local sim --confirmo ' +
            'depois de conferir uma amostra no remoto novo.',
        );
      }
      return 0;
    }

    if (grupo === 'material' && sub === 'listar') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        for (const cfg of listarConfiguracoes(registro, inquilino)) {
          const materiais = listarMateriais(acervo, cfg.id);
          escrever(`${cfg.fonte}/${cfg.apelido}  ${materiais.length} material(is)`);
          for (const m of materiais) {
            escrever(
              `  ${m.impressao.slice(0, 12)}  ${m.registradoEm}  ` +
                `${m.conversasCriadas} conversas, ${m.mensagensCriadas} mensagens`,
            );
          }
        }
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'material' && sub === 'varrer') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) {
        escrever('Uso: malote material varrer --inquilino <id> [--configuracao <apelido>]');
        return 2;
      }
      const apelido = opcao(argumentos, 'configuracao');
      // O ATOR e o que distingue execucao automatica de ato do Titular, e o
      // escopo e aninhado de proposito: a CLI ja declarou `local` ou
      // `operador:<id>` na invocacao, e o de dentro vence. Mesmo precedente de
      // `ouvir.ts`, que declara `servico:ouvinte-whatsapp` em tres sitios.
      //
      // NAO vem de flag. Flag e rotulo autodeclarado pelo chamador, e o
      // vocabulario do Ator e fechado POR MECANISMO: quem roda `malote
      // importar` a mao nao consegue se passar por servico.
      const r = comAtor(atorDeServico('varredura'), () =>
        varrer(registro, {
          dados: ambiente.dados,
          inquilinoId: inquilino,
          ...(apelido !== undefined ? { apenasConfiguracao: apelido } : {}),
        }),
      );

      let houveFalha = false;
      for (const c of r.configuracoes) {
        escrever(
          `${c.fonte}/${c.apelido}  ${c.processados} processado(s), ` +
            `${c.recusados} recusado(s), ${c.falhas} falha(s)`,
        );
        for (const m of c.motivos) escrever(`    ${m}`);
        if (c.falhas > 0) houveFalha = true;
      }
      if (r.configuracoes.length === 0) escrever('Nenhuma Configuracao vigiada.');
      // Recusa NAO sai 1: material errado na pasta e estado normal, e o
      // arquivo fica la para quem o pos olhar. Falha e o caminho que sumiu.
      return houveFalha ? 1 : 0;
    }

    if (grupo === 'material' && sub === 'intervalo') {
      const inquilino = opcao(argumentos, 'inquilino');
      const dias = opcao(argumentos, 'dias');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      if (dias === undefined) throw new Error('Informe --dias <n>.');
      const cfg = resolverConfiguracao(
        registro,
        inquilino,
        opcao(argumentos, 'fonte') ?? 'whatsapp',
        opcao(argumentos, 'configuracao'),
      );
      definirIntervaloEsperado(registro, cfg.id, Number(dias));
      escrever(`Intervalo de ${dias} dia(s) declarado para ${cfg.fonte}/${cfg.apelido}.`);
      return 0;
    }

    // O unico comando deste ciclo que existe para o caso em que NADA acontece.
    // Le o Estado de Sincronizacao e o relogio; nao abre material nenhum. E o
    // que o faz funcionar justamente quando material novo deixou de chegar —
    // alarme cujo produtor roda dentro do que ele vigia nao detecta a propria
    // ausencia. O contrato e o CODIGO DE SAIDA, para pendurar em agendador.
    if (grupo === 'material' && sub === 'atraso') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        let algumAtrasado = false;
        for (const cfg of listarConfiguracoes(registro, inquilino)) {
          const intervalo = lerIntervaloEsperado(registro, cfg.id);
          if (intervalo === null) {
            escrever(`${cfg.fonte}/${cfg.apelido}  sem intervalo declarado`);
            continue;
          }
          // Sem Material, a contagem corre desde a DECLARACAO: instalacao
          // configurada e ingestao que nunca rodou e o caso que mais importa,
          // e ficaria em silencio se ausencia fosse lida como nada a cobrar.
          const ultimo = ultimoMaterial(acervo, cfg.id);
          const referencia = ultimo?.registradoEm ?? intervalo.declaradoEm;
          const dias = Math.floor((Date.now() - Date.parse(referencia)) / 86_400_000);
          const desde = ultimo === null ? 'nenhum Material desde a declaracao' : 'ultimo Material';
          if (dias > intervalo.dias) {
            algumAtrasado = true;
            escrever(
              `${cfg.fonte}/${cfg.apelido}  ATRASADA: ${desde} ha ${dias} dia(s), ` +
                `esperado a cada ${intervalo.dias}`,
            );
          } else {
            escrever(`${cfg.fonte}/${cfg.apelido}  em dia (${desde} ha ${dias} dia(s))`);
          }
        }
        return algumAtrasado ? 1 : 0;
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'acervo' && sub === 'relatar') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const destino = lerDestinoDeMidia(registro, inquilino);

      // Inquilino criado e nunca importado nao tem arquivo de Acervo, e o
      // `readonly` do SQLite estoura com erro cru do driver. Reportar zero e a
      // resposta certa, e e a mesma que `operador espaco` da.
      if (!existsSync(join(ambiente.dados, 'acervos', `${inquilino}.db`))) {
        escrever('Acervo vazio: nenhum material foi importado para este Inquilino.');
        return 0;
      }

      // So leitura, e por CONSTRUCAO: o SQLite recusa gravar neste handle.
      const acervo = abrirAcervoSomenteLeitura(join(ambiente.dados, 'acervos'), inquilino);
      try {
        const r = relatarAcervo(acervo, { agora: Date.now() });
        escrever(
          `Anexos: ${r.total.anexos}  (${r.total.anexosPresentes} presentes, ` +
            `${r.total.anexosNuncaObtidos} nunca obtidos, ${r.total.anexosDescartados} descartados)`,
        );
        const localizacao = lerLocalizacaoParaConsumidor(ambiente.estado, inquilino, acervo);
        escrever(
          `Bytes: ${r.total.bytesPresentes} presentes de ${r.total.bytesDeclarados} declarados`,
        );
        if (localizacao !== undefined && !localizacao.ilegivel && localizacao.bytesSoNoRemoto > 0) {
          escrever(
            `  ${localizacao.bytesSoNoRemoto} desses bytes ja so existem no Destino Remoto (a copia local saiu)`,
          );
        }
        if (localizacao?.ilegivel === true) {
          escrever('  A base da Localizacao esta em outra forma: rode "malote armazenamento reconstruir" antes de confiar na conferencia do disco.');
        }
        if (r.total.anexosSemTamanhoDeclarado > 0) {
          escrever(
            `  ${r.total.anexosSemTamanhoDeclarado} Anexos sem tamanho declarado pelo material`,
          );
        }
        for (const [rotulo, mapa] of [
          ['Fonte', r.porFonte],
          ['Tipo', r.porTipo],
          ['Conversa', r.porNaturezaDeConversa],
          ['Idade', r.porFaixaDeIdade],
        ] as const) {
          escrever(`Por ${rotulo}:`);
          for (const [chave, v] of Object.entries(mapa)) {
            // Os DOIS numeros: com nada trazido, `bytesPresentes` e zero em
            // todo recorte, e o que informa decisao e o declarado.
            escrever(
              `  ${chave}: ${v.anexos} anexos, ${v.bytesDeclarados} declarados, ` +
                `${v.bytesPresentes} em disco`,
            );
          }
        }

        if (destino === undefined) {
          escrever('Destino de Midia nao configurado: nao ha disco a conferir.');
        } else {
          const d = conferirDisco(acervo, destino.endereco, {
            ...(localizacao !== undefined && !localizacao.ilegivel ? { comLocalizacao: localizacao.anexoIds } : {}),
          });
          if (!d.conferiu) {
            escrever('Destino inacessivel: NAO foi possivel conferir o disco.');
          } else {
            escrever(
              `Divergencia: ${d.presentesSemArquivo.length} presentes sem arquivo, ` +
                `${d.arquivosSemAnexo.length} arquivos sem Anexo, ` +
                `${d.tamanhoDivergente.length} com tamanho diferente`,
            );
            if (d.soNoRemoto.length > 0) {
              escrever(`  ${d.soNoRemoto.length} presentes sem arquivo local, mas com Localizacao no Destino Remoto (nao e perda)`);
            }
          }
        }
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'operador' && sub === 'espaco') {
      autorizarAdministracao(registro, chave, identidade);
      for (const i of listarInquilinos(registro)) {
        // Inquilino criado e nunca importado nao tem arquivo de Acervo, e o
        // `readonly` do SQLite LANCA SQLITE_CANTOPEN. Reportar zero e a
        // resposta certa: existe e nao ocupa nada, o que nao e erro.
        if (!existsSync(join(ambiente.dados, 'acervos', `${i.id}.db`))) {
          escrever(`${i.id}  0 anexos  0 bytes em disco  0 declarados`);
          continue;
        }
        // Acervo de versao divergente LANCA na abertura. Sem este catch, um
        // Inquilino desatualizado derruba o consolidado INTEIRO — e esta e a
        // ferramenta de quem administra varios. Degrada por linha.
        let acervo;
        try {
          acervo = abrirAcervoSomenteLeitura(join(ambiente.dados, 'acervos'), i.id);
        } catch (causa) {
          if (causa instanceof AcervoDeOutraVersaoError) {
            escrever(
              `${i.id}  Acervo de outra versao — rode "malote acervo migrar" antes de relatar`,
            );
            continue;
          }
          throw causa;
        }
        try {
          const r = relatarAcervo(acervo, { agora: Date.now() });
          // Com Destino Remoto, parte dos Anexos presentes ja so existe la: "em disco" e o presente MENOS o que so esta no remoto.
          const localizacao = lerLocalizacaoParaConsumidor(ambiente.estado, i.id, acervo);
          const soNoRemoto = localizacao !== undefined && !localizacao.ilegivel ? localizacao.bytesSoNoRemoto : 0;
          const emDisco = r.total.bytesPresentes - soNoRemoto;
          // Contagens e bytes. Nunca titulo de Conversa, nunca texto. Sem `Math.max`: um resultado negativo e dado
          // inconsistente (a Localizacao diz mais bytes so no remoto que os presentes) e aparece como esta.
          escrever(
            `${i.id}  ${r.total.anexos} anexos  ${emDisco} bytes em disco  ` +
              `${r.total.bytesDeclarados} declarados` +
              (soNoRemoto > 0 ? `  ${soNoRemoto} bytes so no remoto` : ''),
          );
        } finally {
          acervo.fechar();
        }
      }
      return 0;
    }

    if (grupo === 'midia' && sub === 'trazer') {
      const inquilino = opcao(argumentos, 'inquilino');
      const material = opcao(argumentos, 'material');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      if (material === undefined) throw new Error('Informe --material <caminho>.');

      // `lerDestinoDeMidia` devolve `undefined`, nao `null`. O ciclo 1 proibiu
      // raiz fixa no codigo: nao existe padrao a inventar, e gravar em lugar
      // arbitrario seria pior que recusar.
      const destino = lerDestinoDeMidia(registro, inquilino);
      if (destino === undefined) {
        throw new Error(
          'Destino de Midia nao configurado para este Inquilino. Rode: ' +
            'malote inquilino destino --chave <valor> --inquilino <id> --endereco <caminho>',
        );
      }

      const conta = opcao(argumentos, 'conta');
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const r = trazerArquivos(acervo, material, {
          destino: destino.endereco,
          ...(conta !== undefined ? { conta } : {}),
        });
        escrever('Midia trazida.');
        escrever(`  ${r.copiados} arquivos copiados (${r.bytesCopiados} bytes)`);
        escrever(`  ${r.ausentesDoMaterial} declarados pelo material e ausentes dele`);
        if (r.falhas > 0) escrever(`  ${r.falhas} falharam`);
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'contato-compartilhado' && sub === 'extrair') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const comEfeito = temBandeira(argumentos, 'com-efeito');
      if (comEfeito && !temBandeira(argumentos, 'confirmo')) {
        throw new Error('Repita o comando com --confirmo para executar.');
      }
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const r = extrairContatosCompartilhados(acervo, { comEfeito });
        if (temBandeira(argumentos, 'json')) {
          escrever(JSON.stringify(r, null, 2));
        } else {
          // So CONTAGENS: nome, telefone e e-mail de cartao nunca vao a relatorio.
          escrever(
            `${comEfeito ? 'Preenchido' : 'Ensaio'}: ${r.mensagensComCartao} Mensagem(ns) com cartao, ` +
              `${comEfeito ? r.criados : r.cartoesACriar} cartao(oes) ${comEfeito ? 'criado(s)' : 'a criar'}.`,
          );
          if (r.recusados > 0) escrever(`  ${r.recusados} cartao(oes) recusado(s) (ilegiveis ou sem nome).`);
          for (const [recurso, n] of Object.entries(r.nomesPorRecurso)) escrever(`  nome por ${recurso}: ${n}`);
          if (!comEfeito) escrever('Nada foi escrito. Repita com --com-efeito --confirmo.');
        }
        return 0;
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'citacao' && sub === 'extrair') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const comEfeito = temBandeira(argumentos, 'com-efeito');
      if (comEfeito && !temBandeira(argumentos, 'confirmo')) {
        throw new Error('Repita o comando com --confirmo para executar.');
      }
      const desde = opcao(argumentos, 'desde');
      const ate = opcao(argumentos, 'ate');
      const limiteTexto = opcao(argumentos, 'limite');
      const limite = limiteTexto === undefined ? undefined : Number(limiteTexto);
      if (limite !== undefined && (!Number.isInteger(limite) || limite <= 0)) {
        escrever('--limite precisa ser um inteiro maior que zero.');
        return 2;
      }
      // O endereco canonico da propria conta de cada Configuracao de WhatsApp do Inquilino. Na Conversa direta vale o da
      // Configuracao dona; na coletiva (sem dona) so vale quando o Inquilino tem UMA conta com endereco conhecido, porque
      // com duas nao ha como saber qual delas recebeu. Sem resposta, a direcao da citada que o Acervo nao tem fica nula.
      const jidPorConfiguracao = new Map<string, string>();
      for (const cfg of listarConfiguracoes(registro, inquilino)) {
        const jid = cfg.fonte === 'whatsapp' ? lerEnderecosDaConta(registro, cfg.id)?.jid : undefined;
        if (typeof jid === 'string') jidPorConfiguracao.set(cfg.id, jid);
      }
      const enderecosDaConta = (configuracaoId: string | null): readonly string[] => {
        if (configuracaoId !== null) {
          const jid = jidPorConfiguracao.get(configuracaoId);
          return jid === undefined ? [] : [jid];
        }
        return jidPorConfiguracao.size === 1 ? [...jidPorConfiguracao.values()] : [];
      };
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const r = extrairCitacoes(acervo, {
          comEfeito,
          enderecosDaConta,
          ...(desde === undefined ? {} : { de: expandirData(desde, 'inicio') }),
          ...(ate === undefined ? {} : { ate: expandirData(ate, 'fim') }),
          ...(limite === undefined ? {} : { limite }),
        });
        if (temBandeira(argumentos, 'json')) {
          escrever(JSON.stringify(r, null, 2));
        } else {
          // So CONTAGENS: id de Mensagem, endereco e texto nunca vao a relatorio.
          escrever(
            `${comEfeito ? 'Preenchido' : 'Ensaio'}: ${r.citam} Mensagem(ns) com Citacao ` +
              `(${r.comVinculo} com a citada no Acervo, ${r.soPeloIdExterno} so pelo id externo)` +
              `${comEfeito ? `, ${r.gravadas} gravada(s)` : ''}.`,
          );
          if (r.ilegiveis > 0) escrever(`  ${r.ilegiveis} com Conteudo Bruto ilegivel (seguem candidatas).`);
          escrever(`  ${r.semContexto} Mensagem(ns) de WhatsApp sem o contexto de citacao (importacao de backup, ou que nao citam): ignoradas.`);
          if (!comEfeito) escrever('Nada foi escrito. Repita com --com-efeito --confirmo.');
        }
        return 0;
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'identidade' && sub === 'preencher-push-name') {
      const inquilino = opcao(argumentos, 'inquilino');
      const material = opcao(argumentos, 'material');
      const apelido = opcao(argumentos, 'configuracao');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      if (material === undefined) throw new Error('Informe --material <caminho do backup>.');
      if (apelido === undefined) {
        throw new Error('Informe --configuracao <apelido>: o preenchimento nao adivinha a conta de que o Material e.');
      }
      const comEfeito = temBandeira(argumentos, 'com-efeito');
      if (comEfeito && !temBandeira(argumentos, 'confirmo')) {
        throw new Error('Repita o comando com --confirmo para executar.');
      }
      const instante = opcao(argumentos, 'instante-do-material');
      if (comEfeito && instante === undefined) {
        throw new Error(
          'Com efeito exige --instante-do-material <data do backup>: a data de modificacao do arquivo nao e a do backup quando o ' +
            'Material foi extraido de um pacote, e o nome do backup venceria o que o ouvinte viu depois dele.',
        );
      }
      if (comEfeito && !temBandeira(argumentos, 'copia-feita')) {
        throw new Error(
          'Com efeito exige --copia-feita: o preenchimento e irreversivel (nome nao se apaga) e a volta e restaurar a copia ' +
            'consistente do Acervo feita antes (VACUUM INTO, com a base aberta somente para leitura).',
        );
      }
      if (instante !== undefined && Number.isNaN(Date.parse(instante))) {
        throw new Error('--instante-do-material precisa ser uma data ISO, como 2026-09-05T10:00:00Z.');
      }
      const cfg = listarConfiguracoes(registro, inquilino).find((c) => c.fonte === 'whatsapp' && c.apelido === apelido);
      if (cfg === undefined) throw new Error(`Configuracao whatsapp/${apelido} nao existe neste Inquilino.`);
      const conta = opcao(argumentos, 'conta') ?? cfg.conta ?? CONTA_PADRAO;
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        let r;
        try {
          r = preencherNomesDePerfil(acervo, material, {
            conta,
            comEfeito,
            precedencia: comDescarteDeNome(lerPrecedenciasDeNome(registro, inquilino)),
            ...(instante === undefined ? {} : { instante: new Date(instante).toISOString() }),
          });
        } catch (erro) {
          if (ehBancoOcupado(erro)) {
            escrever('O Acervo esta ocupado (o ouvinte escrevendo): nada foi escrito. Repita o comando.');
            return 1;
          }
          throw erro;
        }
        if (temBandeira(argumentos, 'json')) {
          escrever(JSON.stringify(r, null, 2));
          return 0;
        }
        const vistos = r.conhecidos + r.enderecosDesconhecidos;
        const proporcao = vistos === 0 ? 0 : Math.round((r.conhecidos / vistos) * 100);
        // So CONTAGENS: nome de perfil e dado pessoal e nunca vai a relatorio, log nem mensagem de erro.
        escrever(
          comEfeito
            ? `Gravado: ${r.criadas} nome(s) de perfil (de ${r.candidatos} no Material).`
            : `Ensaio: ${r.criadas} nome(s) a criar (de ${r.candidatos} no Material), no instante ${r.instante}.`,
        );
        escrever(`  Configuracao alvo: whatsapp/${apelido}  conta: ${conta}  Inquilino: ${inquilino}`);
        escrever(`  Enderecos do Material que o Acervo ja conhece: ${r.conhecidos} de ${vistos} (${proporcao}%).`);
        escrever(
          `  ${r.semNomeAntes} Identificador(es) sem nome PROPRIO no endereco passam a ter (a Pessoa ligada pode ja ter nome); ${r.mudamDeNome} mudam o nome mostrado.`,
        );
        escrever(`  ${r.jaExistiam} ja existiam; ${r.enderecosDesconhecidos} de endereco desconhecido (ficam de fora).`);
        if (r.vazios + r.repetemONumero > 0) {
          escrever(`  ${r.vazios + r.repetemONumero} recusado(s): vazio ou repetindo o proprio numero.`);
        }
        if (r.curtos > 0) escrever(`  ${r.curtos} de um caractere ou so marca invisivel (gravados; a agenda os vence).`);
        if (r.operacaoId !== null) {
          escrever(`Operacao ${r.operacaoId} (irreversivel). A volta e restaurar a copia do Acervo feita antes.`);
        }
        if (!comEfeito) {
          escrever('Nada foi escrito. Confira a proporcao: um Material de OUTRA conta aparece com proporcao baixa.');
          escrever('Antes de gravar, tire a copia consistente do Acervo (base aberta SOMENTE para leitura, a partir da pasta do produto):');
          escrever(
            "  node -e \"const D=require('better-sqlite3');new D(process.argv[1],{readonly:true}).prepare('VACUUM INTO ?').run(process.argv[2])\" <acervo.db> <copia.db>",
          );
          escrever(
            'Confira integrity_check na copia e repita com --com-efeito --confirmo --copia-feita --instante-do-material <data do backup>.',
          );
        }
        return 0;
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'legenda' && sub === 'extrair') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const comEfeito = temBandeira(argumentos, 'com-efeito');
      if (comEfeito && !temBandeira(argumentos, 'confirmo')) {
        throw new Error('Repita o comando com --confirmo para executar.');
      }
      const inteiro = (nome: string): number | undefined | null => {
        const texto = opcao(argumentos, nome);
        if (texto === undefined) return undefined;
        const n = Number(texto);
        return Number.isInteger(n) && n >= 1 ? n : null;
      };
      const limite = inteiro('limite');
      const tamanhoDoLote = inteiro('tamanho-do-lote');
      if (limite === null || tamanhoDoLote === null) {
        escrever('--limite e --tamanho-do-lote precisam ser inteiros maiores que zero.');
        return 2;
      }
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        let r;
        try {
          r = extrairLegendas(acervo, {
            comEfeito,
            ...(limite === undefined ? {} : { limite }),
            ...(tamanhoDoLote === undefined ? {} : { tamanhoDoLote }),
          });
        } catch (erro) {
          if (erro instanceof IndiceDeBuscaDefasadoError) {
            escrever('O indice de busca por texto nao esta de acordo com as Mensagens: nada foi escrito (escrever por cima o corromperia).');
            return 1;
          }
          if (erro instanceof EstoqueDeLegendaInterrompidoError) {
            escrever(`Interrompido: ${erro.gravadas} Mensagem(ns) gravada(s) na Operacao ${erro.operacaoId}; repita o comando para completar (numa segunda Operacao).`);
            escrever(`Para desfazer o que entrou: malote operacao desfazer ${erro.operacaoId} --inquilino ${inquilino} --chave <valor> --com-efeito --confirmo`);
            escrever(`Causa: ${String(erro.causa)}`);
            return 1;
          }
          if (ehBancoOcupado(erro)) {
            escrever('O Acervo esta ocupado (o ouvinte escrevendo): nada foi escrito pela verificacao do indice. Repita o comando.');
            return 1;
          }
          throw erro;
        }
        if (temBandeira(argumentos, 'json')) {
          escrever(JSON.stringify(r, null, 2));
          return 0;
        }
        // So CONTAGENS: legenda e dado pessoal, e nunca vai a relatorio, log nem mensagem de erro.
        escrever(
          comEfeito
            ? `Gravado: ${r.gravadas} legenda(s) como texto da Mensagem (de ${r.aGravar} candidata(s)).`
            : `Ensaio: ${r.aGravar} legenda(s) a gravar como texto da Mensagem.`,
        );
        escrever(`  Ao vivo: ${r.aoVivo.imagem} imagem(ns), ${r.aoVivo.video} video(s), ${r.aoVivo.documento} documento(s).`);
        escrever(`  Backup do iPhone: ${r.backup.imagem} imagem(ns), ${r.backup.video} video(s).`);
        if (r.jaComTexto > 0) escrever(`  ${r.jaComTexto} ja tinha(m) texto no momento da escrita: ignorada(s).`);
        if (r.ilegiveis > 0) escrever(`  ${r.ilegiveis} com Conteudo Bruto ilegivel.`);
        if (r.indiceIntegro === false) escrever('ATENCAO: o indice de busca ficou defasado depois da escrita.');
        if (r.operacaoId !== null) {
          escrever(`Para desfazer: malote operacao desfazer ${r.operacaoId} --inquilino ${inquilino} --chave <valor> --com-efeito --confirmo`);
        }
        if (!comEfeito) escrever('Nada foi escrito. Repita com --com-efeito --confirmo.');
        return r.indiceIntegro === false ? 1 : 0;
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'midia' && sub === 'extrair-imagem-de-modelo') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const comEfeito = temBandeira(argumentos, 'com-efeito');
      if (comEfeito && !temBandeira(argumentos, 'confirmo')) {
        throw new Error('Repita o comando com --confirmo para executar.');
      }
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const r = extrairImagensDeModelo(acervo, { comEfeito });
        if (temBandeira(argumentos, 'json')) {
          escrever(JSON.stringify(r, null, 2));
        } else {
          // So CONTAGENS: texto de Mensagem, chave de midia e miniatura nunca vao a relatorio.
          escrever(
            `${comEfeito ? 'Criado' : 'Ensaio'}: ${r.comImagem} Mensagem(ns) de modelo com imagem, ` +
              `${comEfeito ? `${r.criados} Anexo(s) criado(s)` : `${r.aCriar} Anexo(s) a criar`}.`,
          );
          if (r.jaComAnexo > 0) escrever(`  ${r.jaComAnexo} Mensagem(ns) de modelo ja tem Anexo (nao entram).`);
          if (r.formaNaoReconhecida > 0) escrever(`  ${r.formaNaoReconhecida} com imagem em forma nao reconhecida (ficam no bruto).`);
          if (!comEfeito) escrever('Nada foi escrito. Repita com --com-efeito --confirmo. Depois, baixe com midia reprocessar --mensagem.');
        }
        return 0;
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'midia' && sub === 'extrair-duracao') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) {
        escrever('Uso: malote midia extrair-duracao --inquilino <id> [--json]');
        return 2;
      }
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const r = extrairDuracoesDoBruto(acervo);
        if (argumentos.includes('--json')) {
          escrever(JSON.stringify(r));
        } else {
          escrever(`${r.extraidas} Anexo(s) com duração extraída do Conteúdo Bruto.`);
          if (r.semChaveConhecida > 0) {
            escrever(`  ${r.semChaveConhecida} sem chave de duração conhecida no bruto (ignorados).`);
          }
        }
        return 0;
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'configuracao' && sub === 'listar') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const existe = listarInquilinos(registro).some((i) => i.id === inquilino);
      if (!existe) throw new Error(`Inquilino desconhecido: ${inquilino}`);
      for (const c of listarConfiguracoes(registro, inquilino)) {
        const base = `${c.fonte}/${c.apelido}  conta: ${c.conta ?? '(nao declarada)'}`;
        // So WhatsApp tem Enderecos da Conta; a linha das outras Fontes nao muda.
        escrever(
          c.fonte === 'whatsapp'
            ? `${base}  telefone: ${c.telefone ?? '(nao declarado)'}  jid: ${c.jid ?? '(nao conferido)'}  lid: ${c.lid ?? '(nao conferido)'}`
            : base,
        );
      }
      return 0;
    }

    if (grupo === 'configuracao' && sub === 'criar') {
      const inquilino = opcao(argumentos, 'inquilino');
      const fonte = opcao(argumentos, 'fonte');
      const apelido = opcao(argumentos, 'configuracao');
      if (inquilino === undefined || fonte === undefined || apelido === undefined) {
        escrever(
          'Uso: malote configuracao criar --inquilino <id> --fonte <nome> ' +
            '--configuracao <apelido> [--conta <nome>] [--telefone <so digitos, com codigo do pais>]',
        );
        return 2;
      }
      const telefone = opcao(argumentos, 'telefone');
      // O telefone e conferido ANTES de criar qualquer coisa: valor errado e
      // erro de USO (2), e nada fica gravado.
      if (fonte === 'whatsapp') {
        if (telefone === undefined || !telefoneValido(telefone)) {
          escrever(
            'Uso: malote configuracao criar --fonte whatsapp exige --telefone <so digitos, ' +
              'com codigo do pais, de 10 a 15>, por exemplo 5511900000001.',
          );
          return 2;
        }
        const outra = configuracaoComTelefoneEquivalente(registro, inquilino, telefone);
        if (outra !== undefined && outra.apelido !== apelido) {
          escrever(`Esse telefone ja pertence a Configuracao ${outra.apelido} deste Inquilino.`);
          return 2;
        }
      } else if (telefone !== undefined) {
        escrever('--telefone so existe para --fonte whatsapp.');
        return 2;
      }
      const cfg = resolverConfiguracao(registro, inquilino, fonte, apelido);
      const conta = opcao(argumentos, 'conta');
      if (conta !== undefined) definirContaDaConfiguracao(registro, cfg.id, conta);
      if (telefone !== undefined) {
        try {
          declararTelefoneDaConta(registro, cfg.id, telefone);
        } catch (erro) {
          if (erro instanceof TelefoneJaConferidoError) {
            escrever(erro.message);
            return 2;
          }
          throw erro;
        }
      }
      escrever(`${fonte}/${apelido}  conta: ${conta ?? cfg.conta ?? '(nao declarada)'}`);
      return 0;
    }

    if (grupo === 'configuracao' && sub === 'definir-telefone') {
      const inquilino = opcao(argumentos, 'inquilino');
      const apelido = opcao(argumentos, 'configuracao');
      const telefone = opcao(argumentos, 'telefone');
      if (inquilino === undefined || apelido === undefined || telefone === undefined) {
        escrever(
          'Uso: malote configuracao definir-telefone --inquilino <id> --configuracao <apelido> ' +
            '--telefone <so digitos, com codigo do pais>',
        );
        return 2;
      }
      if (!telefoneValido(telefone)) {
        escrever('Telefone invalido: use so digitos, com codigo do pais (de 10 a 15).');
        return 2;
      }
      const cfg = configuracaoPorApelido(registro, inquilino, 'whatsapp', apelido);
      if (cfg === undefined) {
        escrever(`Configuracao desconhecida: whatsapp/${apelido}`);
        return 2;
      }
      const outra = configuracaoComTelefoneEquivalente(registro, inquilino, telefone, cfg.id);
      if (outra !== undefined) {
        escrever(`Esse telefone ja pertence a Configuracao ${outra.apelido} deste Inquilino.`);
        return 2;
      }
      try {
        declararTelefoneDaConta(registro, cfg.id, telefone);
      } catch (erro) {
        if (erro instanceof TelefoneJaConferidoError) {
          escrever(erro.message);
          return 2;
        }
        throw erro;
      }
      escrever(`whatsapp/${apelido}  telefone: ${telefone}`);
      return 0;
    }

    if (grupo === 'configuracao' && sub === 'trocar-telefone') {
      const inquilino = opcao(argumentos, 'inquilino');
      const apelido = opcao(argumentos, 'configuracao');
      const telefone = opcao(argumentos, 'telefone');
      if (inquilino === undefined || apelido === undefined || telefone === undefined) {
        escrever(
          'Uso: malote configuracao trocar-telefone --inquilino <id> --configuracao <apelido> ' +
            '--telefone <so digitos, com codigo do pais> [--com-efeito --mesma-conta]',
        );
        return 2;
      }
      if (!telefoneValido(telefone)) {
        escrever('Telefone invalido: use so digitos, com codigo do pais (de 10 a 15).');
        return 2;
      }
      const cfg = configuracaoPorApelido(registro, inquilino, 'whatsapp', apelido);
      if (cfg === undefined) {
        escrever(`Configuracao desconhecida: whatsapp/${apelido}`);
        return 2;
      }
      if (cfg.telefone === null) {
        escrever('A Configuracao nao tem telefone declarado: use configuracao definir-telefone.');
        return 2;
      }
      if (mesmoTelefone(cfg.telefone, telefone)) {
        escrever('Esse ja e o telefone desta Configuracao. Nada foi feito.');
        return 0;
      }
      const outra = configuracaoComTelefoneEquivalente(registro, inquilino, telefone, cfg.id);
      if (outra !== undefined) {
        escrever(`Esse telefone ja pertence a Configuracao ${outra.apelido} deste Inquilino.`);
        return 2;
      }
      if (!temBandeira(argumentos, 'com-efeito')) {
        escrever(`ENSAIO  whatsapp/${apelido}  telefone: ${cfg.telefone} -> ${telefone}`);
        escrever('Nao troca o vinculo, nao move Conversa, nao apaga nada: so o telefone declarado.');
        escrever('O jid e o lid da conta ficam como o vinculo os mostrou, ate o vinculo novo os regravar.');
        escrever('Para efetivar: --com-efeito --mesma-conta (afirma que a conta e a MESMA, com outro numero).');
        return 0;
      }
      if (!temBandeira(argumentos, 'mesma-conta')) {
        escrever('Falta --mesma-conta: efetivar afirma que a conta e a mesma, com outro numero. Nada foi feito.');
        return 2;
      }
      trocarTelefoneDaConta(registro, cfg.id, telefone);
      escrever(`whatsapp/${apelido}  telefone: ${cfg.telefone} -> ${telefone}`);
      escrever('Para voltar: rode o mesmo comando com o numero anterior.');
      return 0;
    }

    if (grupo === 'entrada' && sub === 'declarar') {
      const inquilino = opcao(argumentos, 'inquilino');
      const fonte = opcao(argumentos, 'fonte');
      const apelido = opcao(argumentos, 'configuracao');
      const pasta = opcao(argumentos, 'pasta');
      const natureza = opcao(argumentos, 'natureza');
      const titularNaFonte = opcao(argumentos, 'titular-na-fonte');
      if (
        inquilino === undefined || fonte === undefined || apelido === undefined ||
        pasta === undefined || natureza === undefined
      ) {
        escrever(
          'Uso: malote entrada declarar --inquilino <id> --fonte <nome> ' +
            '--configuracao <apelido> --pasta <caminho> --natureza completo|parcial ' +
            '[--titular-na-fonte <nome>]',
        );
        return 2;
      }
      // A natureza e conferida AQUI, e nao so na porta, por causa do codigo de
      // saida: valor errado na linha de comando e erro de USO, e o envelope de
      // erro desta funcao devolve 1, que significa falha de execucao. A porta
      // continua validando para quem a chama por codigo.
      if (natureza !== 'completo' && natureza !== 'parcial') {
        escrever(`--natureza precisa ser completo ou parcial; veio: ${natureza}`);
        return 2;
      }
      // A Fonte tambem. `resolverConfiguracao` CRIA quando nao acha, entao
      // aceitar aqui deixaria uma Configuracao cuja varredura recusa TODO
      // arquivo para sempre — e, com a pasta vazia, sem recusa nenhuma a
      // imprimir: `material varrer` sairia 0 e nada acusaria. Recusa perpetua
      // impressa a cada execucao agendada treina quem le a ignorar a saida.
      if (!FONTES_VARRIVEIS.includes(fonte)) {
        escrever(
          `--fonte ${fonte} nao e varrivel. A varredura processa: ` +
            `${FONTES_VARRIVEIS.join(', ')}. whatsapp chega pelo ouvinte e por ` +
            '"malote importar", nunca por pasta vigiada.',
        );
        return 2;
      }
      // `resolverConfiguracao` CRIA quando nao acha, e aqui isso e o desejado:
      // declarar a pasta de uma conta nova e o primeiro ato dela. O apelido
      // continua EXPLICITO, pela mesma razao do `importar` — adivinhar cria
      // Configuracao paralela em silencio.
      const cfg = resolverConfiguracao(registro, inquilino, fonte, apelido);
      declararPastaDeEntrada(registro, cfg.id, {
        pasta,
        natureza: natureza as NaturezaDoMaterial,
        ...(titularNaFonte !== undefined ? { nomeDoTitularNaFonte: titularNaFonte } : {}),
      });
      escrever(`${fonte}/${apelido}  ${pasta}  (${natureza})`);
      return 0;
    }

    if (grupo === 'entrada' && sub === 'listar') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) {
        escrever('Uso: malote entrada listar --inquilino <id>');
        return 2;
      }
      const existe = listarInquilinos(registro).some((i) => i.id === inquilino);
      if (!existe) throw new Error(`Inquilino desconhecido: ${inquilino}`);
      const porId = new Map(
        listarConfiguracoes(registro, inquilino).map((c) => [c.id, c] as const),
      );
      for (const e of listarPastasDeEntrada(registro, inquilino)) {
        const cfg = porId.get(e.configuracaoId);
        if (cfg === undefined) continue;
        const titular =
          e.nomeDoTitularNaFonte === null ? '' : `  titular: ${e.nomeDoTitularNaFonte}`;
        escrever(`${cfg.fonte}/${cfg.apelido}  ${e.pasta}  (${e.natureza})${titular}`);
      }
      return 0;
    }

    if (grupo === 'importar') {
      const inquilino = opcao(argumentos, 'inquilino');
      const fonte = opcao(argumentos, 'fonte');
      const material = opcao(argumentos, 'material');
      if (inquilino === undefined) throw new Error('Informe --inquilino.');
      if (material === undefined) throw new Error('Informe --material.');
      const titular = opcao(argumentos, 'titular');
      if (fonte !== 'whatsapp' && fonte !== 'instagram' && fonte !== 'contatos') {
        throw new Error('Fontes suportadas: whatsapp, instagram, contatos.');
      }
      if (fonte === 'instagram' && titular === undefined) {
        throw new Error('Informe --titular: o nome de exibicao do Titular nesta Fonte.');
      }

      // O apelido e EXPLICITO desde 08/09/2026, e nao ha mais default.
      //
      // `resolverConfiguracao` CRIA quando nao acha. Enquanto o default era
      // `padrao` e a Configuracao de producao tambem se chamava assim,
      // adivinhar acertava por coincidencia. Com o apelido de producao
      // renomeado para `pessoal`, um `importar` sem a flag criaria uma
      // Configuracao `padrao` PARALELA, em silencio, e as Conversas diretas
      // dela nasceriam num fio a parte.
      const apelidoDaConfiguracao = opcao(argumentos, 'configuracao');
      if (apelidoDaConfiguracao === undefined) {
        throw new Error(
          'Informe --configuracao <apelido>. Nao ha apelido padrao: adivinhar cria ' +
            'Configuracao nova em silencio, e as Conversas diretas dela nascem num fio a parte.',
        );
      }

      const cfg = resolverConfiguracao(
        registro,
        inquilino,
        fonte,
        apelidoDaConfiguracao,
      );
      const conta = opcao(argumentos, 'conta');
      if (conta !== undefined) definirContaDaConfiguracao(registro, cfg.id, conta);

      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);

      // O catalogo tem ramo proprio: nao tem conta nem titular, e o relatorio
      // dele nao e o compartilhado — ele nao produz Conversa nem Mensagem.
      if (fonte === 'contatos') {
        try {
          const r = importarCatalogo(acervo, material, {
            agora: Date.now(),
            configuracaoId: cfg.id,
            reprocessar: temBandeira(argumentos, 'reprocessar'),
          });
          if (r.jaRegistrado) {
            const anterior = ultimoMaterial(acervo, cfg.id);
            escrever(`Material ja entrou em ${anterior?.registradoEm ?? '(data desconhecida)'}.`);
            escrever('Nada a fazer. Use --reprocessar para percorrer assim mesmo.');
            return 0;
          }
          escrever('Importacao de catalogo concluida.');
          escrever(`  ${r.cartoesLidos} cartoes lidos`);
          escrever(
            `  ${r.identificadoresCriados} identificadores novos, ${r.identificadoresJaExistentes} ja existentes`,
          );
          escrever(`  ${r.nomesCriados} nomes novos, ${r.nomesJaExistentes} ja existentes`);
          if (r.cartoesSemTelefone > 0) {
            escrever(
              `  ${r.cartoesSemTelefone} cartoes sem telefone (${r.cartoesSemContatoAlgum} sem contato algum)`,
            );
          }
        } finally {
          acervo.fechar();
        }
        return 0;
      }

      try {
        const r =
          fonte === 'whatsapp'
            ? importarMaterial(acervo, material, {
                agora: Date.now(),
                conta: conta ?? cfg.conta ?? CONTA_PADRAO,
                configuracao: { id: cfg.id, fonte: 'whatsapp' },
                reprocessar: temBandeira(argumentos, 'reprocessar'),
              })
            : importarMaterialDeInstagram(acervo, material, {
                agora: Date.now(),
                titular: titular ?? '',
                configuracao: { id: cfg.id, fonte: 'instagram' },
                reprocessar: temBandeira(argumentos, 'reprocessar'),
              });

        // Rodada sem efeito e rodada sem material sao coisas diferentes, e o
        // comando precisa dizer qual foi.
        if (r.jaRegistrado) {
          const anterior = ultimoMaterial(acervo, cfg.id);
          escrever(`Material ja entrou em ${anterior?.registradoEm ?? '(data desconhecida)'}.`);
          escrever('Nada a fazer. Use --reprocessar para percorrer assim mesmo.');
          return 0;
        }
        escrever('Importacao concluida.');
        escrever(
          `  ${r.conversasCriadas} conversas novas, ${r.conversasJaExistentes} ja existentes`,
        );
        escrever(
          `  ${r.mensagensCriadas} mensagens novas, ${r.mensagensJaExistentes} ja existentes`,
        );
        escrever(`  ${r.anexosCriados} anexos novos, ${r.anexosJaExistentes} ja existentes`);
        if (r.contatosCompartilhadosCriados > 0 || r.contatosCompartilhadosRecusados > 0) {
          // So CONTAGENS: nome, telefone e e-mail de cartao nunca vao a relatorio.
          escrever(
            `  ${r.contatosCompartilhadosCriados} contatos compartilhados novos` +
              (r.contatosCompartilhadosRecusados > 0
                ? `, ${r.contatosCompartilhadosRecusados} cartoes recusados (ilegiveis ou sem nome)`
                : ''),
          );
        }
        if (r.transicoesCriadas > 0) {
          escrever(`  ${r.transicoesCriadas} transicoes de participacao novas`);
        }
        if (r.enderecosInvalidos > 0) {
          escrever(`  ${r.enderecosInvalidos} enderecos recusados (nao sao enderecos de WhatsApp)`);
        }
        if (r.participantesAtivos > 0 || r.participantesInativos > 0) {
          escrever(
            `  ${r.participantesAtivos} ativos, ${r.participantesInativos} inativos ` +
              '(conforme a Fonte declara, em Conversa coletiva)',
          );
        }
        const desconhecidos = Object.entries(r.eventosDesconhecidos);
        if (desconhecidos.length > 0) {
          const total = desconhecidos.reduce((soma, [, quantas]) => soma + quantas, 0);
          escrever(`  ${total} eventos de grupo NAO classificados, por codigo da Fonte:`);
          // Ordenado por volume, e NUNCA truncado: omitir codigo raro
          // esconderia justamente o evento novo que a Fonte passou a emitir.
          for (const [codigo, quantas] of desconhecidos.sort((a, b) => b[1] - a[1])) {
            escrever(`    ${quantas}  codigo ${codigo}`);
          }
          escrever('  Codigo nao classificado nunca vira Transicao — ele fica contado aqui.');
        }
        for (const [caixa, quantas] of Object.entries(r.conversasPorCaixa)) {
          escrever(`  ${quantas} conversas na caixa ${caixa}`);
        }
        if (r.conversasSemArquivo > 0) escrever(`  ${r.conversasSemArquivo} conversas sem arquivo`);
        if (r.colisoesDesempatadas > 0) {
          escrever(`  ${r.colisoesDesempatadas} colisoes desempatadas`);
        }
        if (r.mensagensRejeitadas > 0) {
          escrever(`  ${r.mensagensRejeitadas} rejeitada(s):`);
          for (const [motivo, quantas] of Object.entries(r.rejeicoesPorMotivo)) {
            escrever(`    ${quantas}  ${motivo}`);
          }
        }
        // Numero que fica no relatorio e nao chega a tela e o mesmo silencio,
        // uma camada acima. Rotulo PROPRIO — "descartada na leitura" — porque
        // quem opera precisa distinguir material contraditorio de decisao da
        // importacao.
        // MARCA DO TITULAR: o que o dono da conta destacou no material.
        if (r.favoritos > 0) {
          escrever(`  ${r.favoritos} Mensagem(ns) favoritada(s) pelo Titular`);
        }
        // RECUSA CONTADA, e visivel. O contador existia desde o ciclo 18 e nao
        // era impresso — e recusa que ninguem ve e recusa silenciosa, que e
        // exatamente o defeito que o ciclo 17 fechou em outro lugar.
        if (r.nomesQueRepetemOEndereco > 0) {
          escrever(
            `  ${r.nomesQueRepetemOEndereco} nome(s) recusado(s) por repetirem o proprio endereco`,
          );
        }
        if (r.nomesDePerfilGravados > 0 || r.nomesDePerfilRecusados > 0 || r.nomesDePerfilDeEnderecoDesconhecido > 0) {
          // So CONTAGENS: nome de perfil e dado pessoal e nunca vai a relatorio.
          escrever(
            `  ${r.nomesDePerfilGravados} nome(s) de perfil gravado(s), ${r.nomesDePerfilJaExistentes} ja existente(s), no instante ${r.instanteDosNomesDePerfil}`,
          );
          if (r.nomesDePerfilRecusados > 0) {
            escrever(`  ${r.nomesDePerfilRecusados} nome(s) de perfil recusado(s): vazio ou repetindo o proprio numero`);
          }
          if (r.nomesDePerfilCurtos > 0) {
            escrever(`  ${r.nomesDePerfilCurtos} nome(s) de perfil de um caractere (gravados, a agenda os vence)`);
          }
          if (r.nomesDePerfilDeEnderecoDesconhecido > 0) {
            escrever(`  ${r.nomesDePerfilDeEnderecoDesconhecido} nome(s) de perfil de endereco que o Acervo nao conhece (ficam de fora)`);
          }
        }
        if (r.linhasRepetidasNoMaterial > 0) {
          escrever(
            `  ${r.linhasRepetidasNoMaterial} linha(s) repetida(s) NO MATERIAL — contam como ja existentes, e nao estavam no acervo`,
          );
        }
        const descartes = Object.entries(r.descartesDoLeitor);
        if (descartes.length > 0) {
          const total = descartes.reduce((a, [, q]) => a + q, 0);
          escrever(`  ${total} descartada(s) na leitura — o material se contradiz:`);
          for (const [motivo, quantas] of descartes) escrever(`    ${quantas}  ${motivo}`);
        }
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'conversa' && sub === 'presenca') {
      const inquilino = opcao(argumentos, 'inquilino');
      const conversa = opcao(argumentos, 'conversa');
      const em = opcao(argumentos, 'em');
      if (inquilino === undefined) throw new Error('Informe --inquilino.');
      if (conversa === undefined) throw new Error('Informe --conversa <id>.');
      if (em === undefined) throw new Error('Informe --em <AAAA-MM-DD>.');
      // Data sem hora e um DIA, nao um instante. `Date.parse` a resolve como
      // meia-noite UTC, e comparar meia-noite com o instante do primeiro
      // evento faz uma data DENTRO do alcance ser reportada como fora —
      // medido em 30/08/2026 contra material real, numa Conversa cujo alcance
      // comeca e termina no mesmo dia. O dia inteiro se representa pelo seu
      // FIM: "quem estava, ao final deste dia".
      const soData = /^\d{4}-\d{2}-\d{2}$/.test(em);
      const base = Date.parse(em);
      if (Number.isNaN(base)) throw new Error(`Data invalida em --em: ${em}`);
      const fimDoDia = base + 86_399_999;

      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        if (!conversaExiste(acervo, conversa)) {
          escrever(`Conversa desconhecida: ${conversa}`);
          return 2;
        }

        // O fim do dia e CAPADO ao fim do Alcance. Sem isso, perguntar pelo
        // ULTIMO dia do Alcance responde "fora dele" — o ultimo evento daquele
        // dia e de manha, e 23h59 vem depois. O caso e o comum, nao a borda:
        // e a data que o proprio comando imprime como fim do Alcance.
        const janela = alcanceDaConversa(acervo, conversa);
        let quando = soData ? fimDoDia : base;
        if (soData && janela !== null && quando > janela.ate && base <= janela.ate) {
          quando = janela.ate;
        }

        const endereco = opcao(argumentos, 'endereco');
        const r = quemEstavaEm(acervo, {
          conversaId: conversa,
          em: quando,
          ...(endereco === undefined ? {} : { endereco }),
        });
        if (temBandeira(argumentos, 'json')) {
          escrever(JSON.stringify(r, null, 2));
          return 0;
        }

        if (r.alcance === null) {
          escrever(`Conversa ${conversa} nao tem alcance: a Fonte nao declarou evento algum.`);
          escrever('Sem alcance, o quadro de hoje NAO responde por uma data passada.');
        } else {
          const de = new Date(r.alcance.de).toISOString().slice(0, 10);
          const ate = new Date(r.alcance.ate).toISOString().slice(0, 10);
          escrever(`Conversa ${conversa} — em ${em}${soData ? ' (ao final do dia)' : ''}`);
          escrever(
            `alcance: ${de} a ${ate}${r.dentroDoAlcance ? '' : '  (a data esta FORA dele)'}`,
          );
        }
        escrever('');
        escrever(`  presente ............. ${r.presentes.length}`);
        escrever(`  saiu antes ........... ${r.sairamAntes.length}`);
        escrever(`  ainda nao entrou ..... ${r.aindaNaoEntraram.length}`);
        escrever(`  sem informacao ....... ${r.semInformacao.length}`);
        escrever('');
        escrever(`  ${r.ressalva.soDentroDoAlcance}`);
        escrever(`  ${r.ressalva.semInformacaoNaoEAusencia}`);
        return 0;
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'conversas' && sub === 'sem-endereco') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const limite = opcao(argumentos, 'limite');
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const precedencia = comDescarteDeNome(lerPrecedenciasDeNome(registro, inquilino));
        const filtro = limite === undefined ? {} : { limite: Number(limite) };
        for (const l of listarSemEndereco(acervo, precedencia, filtro)) {
          escrever(
            `${l.mensagens}\t${l.conversas}\t${l.nome ?? '(sem nome)'}\t${l.fonte}\t` +
              `${l.valor}\t${l.identificadorId}`,
          );
        }
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'pessoas') {
      const texto = opcao(argumentos, 'texto');
      if (texto === undefined) throw new Error('Informe --texto.');
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino.');
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const achadas = procurarPessoas(acervo, { texto });
        escrever(JSON.stringify({ pessoas: achadas }, null, 2));
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'participantes') {
      const conversa = opcao(argumentos, 'conversa');
      if (conversa === undefined) throw new Error('Informe --conversa <id>.');
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino.');
      const emParam = opcao(argumentos, 'em');
      const endereco = opcao(argumentos, 'endereco');
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        // Sem --em: agora. Com --em: fim do dia capado ao Alcance, a regra
        // medida que o CONTEXTO registra.
        const em = emParam === undefined ? Date.now() : expandirData(emParam, 'fim');
        escrever(
          JSON.stringify(
            acrescentarEtiquetas(
              acervo,
              quemEstavaEm(acervo, { conversaId: conversa, em, ...(endereco === undefined ? {} : { endereco }) }),
            ),
            null,
            2,
          ),
        );
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'mensagens') {
      const conversa = opcao(argumentos, 'conversa');
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino.');
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const desde = opcao(argumentos, 'desde');
        const ate = opcao(argumentos, 'ate');
        const autor = opcao(argumentos, 'autor');
        const fonte = opcao(argumentos, 'fonte');
        const remetente = opcao(argumentos, 'remetente');
        // Mutante que sobrevive por EQUIVALENCIA: tirar `fonteDaConversa` daqui nao muda nenhuma resposta na
        // fixture (uma Fonte so); a restricao por Fonte e coberta no nucleo (`remetente.test.ts`).
        const fonteDoRemetente =
          (conversa !== undefined ? fonteDaConversa(acervo, conversa) : undefined) ?? (fonte as Fonte | undefined);
        const autorIds =
          remetente === undefined
            ? undefined
            : identificadoresDoRemetente(acervo, {
                valor: remetente,
                ...(fonteDoRemetente !== undefined ? { fonte: fonteDoRemetente } : {}),
              });
        const direcaoOpcao = opcao(argumentos, 'direcao');
        if (direcaoOpcao !== undefined && direcaoOpcao !== 'enviada' && direcaoOpcao !== 'recebida') {
          escrever('--direcao aceita "enviada" ou "recebida".');
          return 2;
        }
        const limite = opcao(argumentos, 'limite');
        const antes = opcao(argumentos, 'antes');
        const ordemOpcao = opcao(argumentos, 'ordem');
        // Default diverge por PROPOSITO: com --conversa, cronologica (o
        // comportamento de sempre, sem regressao); sem --conversa, recentes
        // primeiro — e para isso que a consulta sem Conversa existe.
        const ordemDefault = conversa === undefined ? 'recentes' : 'cronologica';
        const ordem = ordemOpcao === 'cronologica' || ordemOpcao === 'recentes' ? ordemOpcao : ordemDefault;
        const mensagens = lerMensagens(acervo, {
          ...(conversa !== undefined ? { conversaId: conversa } : {}),
          ...(desde === undefined ? {} : { de: expandirData(desde, 'inicio') }),
          ...(ate === undefined ? {} : { ate: expandirData(ate, 'fim') }),
          ...(autor === undefined ? {} : { pessoaId: autor }),
          ...(autorIds === undefined ? {} : { autorIds }),
          ...(fonte === undefined ? {} : { fonte: fonte as Fonte }),
          ...(direcaoOpcao === undefined ? {} : { direcao: direcaoOpcao }),
          ...(limite === undefined ? {} : { limite: Number(limite) }),
          ordem,
          precedencia: comDescarteDeNome(lerPrecedenciasDeNome(registro, inquilino)),
          ...(antes === undefined
            ? {}
            : {
                cursor:
                  decodificarCursor(antes) ??
                  (() => {
                    throw new Error('Cursor invalido — devolva o token proximo tal como recebeu.');
                  })(),
              }),
        });
        if (temBandeira(argumentos, 'json')) {
          escrever(JSON.stringify(mensagens, null, 2));
        } else {
          for (const m of mensagens) {
            escrever(`${new Date(m.ocorridaEm).toISOString()}  ${textoParaExibir(m)}`);
            for (const l of linhasDaMensagemEditada(m)) escrever(l);
            for (const l of linhasDeContatoCompartilhado(m.contatosCompartilhados)) escrever(l);
          }
        }
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'conversas') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino.');
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        // Espalhamento condicional, e nao `{ pessoaId: opcao(...) }`: com
        // exactOptionalPropertyTypes, propriedade opcional nao aceita
        // `undefined` explicito, e o tipo de `opcao` e `string | undefined`.
        const pessoa = opcao(argumentos, 'pessoa');
        const busca = opcao(argumentos, 'busca');
        const fonte = opcao(argumentos, 'fonte');
        const coletiva = opcao(argumentos, 'coletiva');
        const limite = opcao(argumentos, 'limite');
        const configuracaoApelido = opcao(argumentos, 'configuracao');
        const fixada = opcao(argumentos, 'fixada');
        const desde = opcao(argumentos, 'desde');

        if (fixada === 'true' && configuracaoApelido === undefined) {
          escrever('--fixada exige --configuracao (a Marca e por Configuracao).');
          return 2;
        }

        let configuracaoId: string | undefined;
        if (configuracaoApelido !== undefined) {
          const resolucao = resolverFiltroDeConfiguracao(registro, inquilino, configuracaoApelido, fonte);
          if (!resolucao.ok) {
            // Valor errado na linha de comando e erro de uso — codigo 2, nao
            // o 1 generico do catch externo (precedente de 12/09, ator.test.ts).
            escrever(resolucao.erro);
            return 2;
          }
          configuracaoId = resolucao.configuracao.id;
        }

        // Mesma composicao da rota de rede: com fixada ativo, configuracao
        // escopa a MARCA, e o filtro acontece depois, em JS.
        const marcadas = fixada === 'true'
          ? new Set(conversasMarcadas(acervo, { marca: 'fixada', configuracaoId: configuracaoId! }))
          : undefined;

        const apelidoPorId = new Map(
          listarConfiguracoes(registro, inquilino).map((c) => [c.id, c.apelido]),
        );

        const precedencia = comDescarteDeNome(lerPrecedenciasDeNome(registro, inquilino));
        const antes = opcao(argumentos, 'antes');
        const tudo = temBandeira(argumentos, 'tudo');
        if (tudo && antes !== undefined) {
          escrever('--tudo e --antes se contradizem: --tudo ja percorre todas as paginas.');
          return 2;
        }
        const filtro = {
          precedencia,
          ...(pessoa === undefined ? {} : { pessoaId: pessoa }),
          ...(busca === undefined ? {} : { busca }),
          ...(fonte === undefined ? {} : { fonte: fonte as Fonte }),
          ...(coletiva === undefined ? {} : { coletiva: coletiva === 'true' }),
          ...(marcadas === undefined && configuracaoId !== undefined ? { configuracaoId } : {}),
          ...(desde === undefined ? {} : { desde: expandirData(desde, 'inicio') }),
        };
        // A pagina (#1202): sem --limite e sem --antes, a primeira de 500; --tudo percorre todas.
        const tamanho = limite !== undefined ? Number(limite) : LIMITE_PADRAO_DE_CONVERSAS;
        const conversas: Array<{
          id: string;
          fonte: Fonte;
          coletiva: boolean;
          assunto: string | null;
          mensagens: number;
          configuracao: string | null;
          nome: string | null;
          origemDoNome: string | null;
        }> = [];
        let proximo: string | undefined;
        let cursor = antes;
        try {
          for (;;) {
            const pagina = paginarConversas(acervo, filtro, {
              limite: tamanho,
              ...(cursor !== undefined ? { antes: cursor } : {}),
              ...(marcadas !== undefined ? { marcadas } : {}),
            });
            for (const c of pagina.conversas) {
              conversas.push({
                id: c.id,
                fonte: c.fonte,
                coletiva: c.coletiva,
                assunto: c.assunto,
                mensagens: c.mensagens,
                configuracao: c.configuracaoId === null ? null : (apelidoPorId.get(c.configuracaoId) ?? null),
                nome: c.nome,
                origemDoNome: c.origemDoNome,
              });
            }
            proximo = pagina.proximo;
            if (!tudo || proximo === undefined) break;
            if (proximo === cursor) throw new Error('A listagem devolveu o mesmo cursor duas vezes; parei para nao repetir para sempre.');
            cursor = proximo;
          }
        } catch (e) {
          if (e instanceof CursorDeConversasInvalidoError) {
            escrever('Cursor invalido: use o valor que o aviso de corte imprimiu em --antes.');
            return 2;
          }
          throw e;
        }

        if (temBandeira(argumentos, 'json')) {
          escrever(JSON.stringify(conversas, null, 2));
        } else {
          for (const c of conversas) {
            const natureza = c.coletiva ? 'coletiva' : 'direta';
            escrever(`${c.id}  ${natureza}  ${c.mensagens} msgs  ${c.assunto ?? c.nome ?? ''}`);
          }
        }
        // O corte e dito: no --json, na saida de erro (o JSON da saida padrao segue parseavel); no texto, na saida padrao.
        if (proximo !== undefined) {
          const aviso = avisoDeCorteDeConversas(conversas.length, proximo);
          if (temBandeira(argumentos, 'json')) ambiente.erro?.(aviso);
          else escrever(aviso);
        }
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'buscar') {
      const inquilino = opcao(argumentos, 'inquilino');
      const texto = opcao(argumentos, 'texto');
      if (inquilino === undefined) throw new Error('Informe --inquilino.');
      if (texto === undefined) throw new Error('Informe --texto.');
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const pessoa = opcao(argumentos, 'pessoa');
        const conversa = opcao(argumentos, 'conversa');
        const desde = opcao(argumentos, 'desde');
        const ate = opcao(argumentos, 'ate');
        const limite = opcao(argumentos, 'limite');
        const ordemOpcao = opcao(argumentos, 'ordem') as OrdemDaBusca | undefined;
        const ordem: OrdemDaBusca = ordemOpcao ?? 'recentes';
        const limiteEfetivo = limite === undefined ? 100 : Number(limite);
        const { mensagens: achadas, truncado } = buscarMensagensComCorte(acervo, {
          texto,
          ...(pessoa === undefined ? {} : { pessoaId: pessoa }),
          ...(conversa === undefined ? {} : { conversaId: conversa }),
          ...(desde === undefined ? {} : { de: expandirData(desde, 'inicio') }),
          ...(ate === undefined ? {} : { ate: expandirData(ate, 'fim') }),
          limite: limiteEfetivo,
          ordem,
          precedencia: comDescarteDeNome(lerPrecedenciasDeNome(registro, inquilino)),
        });
        if (temBandeira(argumentos, 'json')) {
          escrever(JSON.stringify(achadas, null, 2));
          // A lista local e pura: o aviso vai para a saida de erro, para nao quebrar quem a le.
          if (truncado) ambiente.erro?.(avisoDeCorte(limiteEfetivo, ordem));
        } else {
          for (const m of achadas) {
            escrever(`${new Date(m.ocorridaEm).toISOString()}  ${textoParaExibir(m)}`);
            for (const l of linhasDaMensagemEditada(m)) escrever(l);
            for (const l of linhasDeContatoCompartilhado(m.contatosCompartilhados)) escrever(l);
            for (const a of m.anexos) {
              // A Presenca vai SEMPRE, inclusive `presente`: mostrar so o
              // descartado ensinaria que anexo sem aviso e anexo em disco, e a
              // ausencia de aviso passaria a significar duas coisas.
              const tamanho = a.tamanho === null ? 'tamanho desconhecido' : `${a.tamanho} bytes`;
              escrever(`    [${a.tipo}, ${tamanho}] ${a.presenca}`);
            }
          }
          if (truncado) escrever(avisoDeCorte(limiteEfetivo, ordem));
        }
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'pessoa' && sub === 'propostas' && acao === 'aplicar') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const produtor = opcao(argumentos, 'produtor');
      if (produtor !== undefined && !(PRODUTORES as readonly string[]).includes(produtor)) {
        throw new Error(`Produtores: ${PRODUTORES.join(', ')}.`);
      }
      const comEfeito = temBandeira(argumentos, 'com-efeito');
      if (comEfeito && !temBandeira(argumentos, 'confirmo')) {
        throw new Error('Repita o comando com --confirmo para executar.');
      }

      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const propostas = propor(listarIdentificadores(acervo)).filter(
          (p) => produtor === undefined || p.produtor === produtor,
        );
        if (!comEfeito) {
          escrever(`Ensaio: ${propostas.length} proposta(s) seriam aplicadas.`);
          const porProdutor: Record<string, number> = {};
          for (const p of propostas) {
            porProdutor[p.produtor] = (porProdutor[p.produtor] ?? 0) + 1;
          }
          for (const [k, v] of Object.entries(porProdutor)) escrever(`  ${v}  ${k}`);
          escrever('Nada foi escrito. Repita com --com-efeito --confirmo.');
          return 0;
        }
        const r = aplicarLote(acervo, propostas, {
          ...(produtor !== undefined ? { produtor: produtor as ProdutorDeProposta } : {}),
        });
        escrever(`${r.aplicadas} de ${r.propostasVistas} proposta(s) aplicadas.`);
        escrever(`  ${r.vinculosCriados} vinculos, ${r.mesclagensFeitas} mesclagens`);
        escrever(`  ${r.pessoasCriadas} Pessoas criadas`);
        if (r.preservadoPorProcedencia > 0) {
          escrever(`  ${r.preservadoPorProcedencia} preservada(s) por procedencia`);
        }
        if (r.recusadoPorConflito > 0) {
          escrever(`  ${r.recusadoPorConflito} recusada(s) por conflito`);
        }
        for (const [motivo, quantas] of Object.entries(r.motivosPorCausa)) {
          escrever(`    ${quantas}  ${motivo}`);
        }
        // O criterio 20: a lista do que foi feito, para quem vai desfazer.
        if (temBandeira(argumentos, 'json')) escrever(JSON.stringify(r, null, 2));
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'pessoa' && sub === 'propostas') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const produtor = opcao(argumentos, 'produtor');
      if (produtor !== undefined && !(PRODUTORES as readonly string[]).includes(produtor)) {
        throw new Error(`Produtores: ${PRODUTORES.join(', ')}.`);
      }
      const limite = Number(opcao(argumentos, 'limite') ?? 50);

      // Somente leitura por CONSTRUCAO, nao por disciplina: o SQLite recusa
      // gravar por este identificador. E a prova do criterio 10.
      const acervo = abrirAcervoSomenteLeitura(join(ambiente.dados, 'acervos'), inquilino);
      try {
        const todas = propor(listarIdentificadores(acervo)).filter(
          (p) => produtor === undefined || p.produtor === produtor,
        );
        if (temBandeira(argumentos, 'json')) {
          escrever(JSON.stringify(todas, null, 2));
          return 0;
        }
        escrever(`${todas.length} proposta(s).`);
        for (const p of todas.slice(0, limite)) {
          escrever(`  [${p.produtor}] ${p.identificadores.join(' + ')}`);
          escrever(`     ${p.evidencia}`);
        }
        if (todas.length > limite) {
          escrever(`  ... e mais ${todas.length - limite}. Use --limite <n> para ver.`);
        }
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'pessoa' && sub === 'listar') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const precedencia = comDescarteDeNome(lerPrecedenciasDeNome(registro, inquilino));
        const filtro = temBandeira(argumentos, 'incluir-absorvidas')
          ? { incluirAbsorvidas: true }
          : {};
        for (const p of listarPessoas(acervo, precedencia, filtro)) {
          const marca = p.absorvidaPor === null ? '' : `  (absorvida por ${p.absorvidaPor})`;
          escrever(
            `${p.id}  ${p.nome ?? '(sem nome)'}  ${p.identificadores.length} endereco(s)${marca}`,
          );
        }
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'detalhar') {
      const conversa = opcao(argumentos, 'conversa');
      if (conversa === undefined) {
        escrever('Informe --conversa <id>.');
        return 2;
      }
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino.');
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const apelidoPorId = new Map(listarConfiguracoes(registro, inquilino).map((c) => [c.id, c.apelido]));
        const detalhe = detalharConversa(acervo, conversa, comDescarteDeNome(lerPrecedenciasDeNome(registro, inquilino)), apelidoPorId);
        if (detalhe === undefined) {
          escrever(`Conversa desconhecida: ${conversa}`);
          return 2;
        }
        if (temBandeira(argumentos, 'json')) escrever(JSON.stringify(detalhe, null, 2));
        else for (const l of formatarDetalhe(detalhe)) escrever(l);
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'identificar') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino.');
      const valor = primeiroPosicional(argumentos, 1);
      if (valor === undefined) {
        escrever('Uso: malote identificar <valor> --inquilino <id> [--fonte <fonte>] [--json]');
        return 2;
      }
      const fonteOpcao = opcao(argumentos, 'fonte');
      if (fonteOpcao !== undefined && !ehFonte(fonteOpcao)) {
        escrever(`Fonte desconhecida: ${fonteOpcao}.`);
        return 2;
      }
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const precedencia = comDescarteDeNome(lerPrecedenciasDeNome(registro, inquilino));
        const r = identificarPorValor(
          acervo,
          { valor, ...(fonteOpcao !== undefined ? { fonte: fonteOpcao } : {}) },
          precedencia,
        );
        if (temBandeira(argumentos, 'json')) escrever(JSON.stringify(r, null, 2));
        else for (const l of formatarIdentificacao(r)) escrever(l);
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'chegadas' && sub === 'aparar') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const comEfeito = temBandeira(argumentos, 'com-efeito');
      if (comEfeito && !temBandeira(argumentos, 'confirmo')) {
        throw new Error('Repita o comando com --confirmo para executar.');
      }
      const inteiro = (nome: string, padrao: number): number | undefined => {
        const texto = opcao(argumentos, nome);
        if (texto === undefined) return padrao;
        const n = Number(texto);
        return Number.isInteger(n) && n >= 1 ? n : undefined;
      };
      const dias = inteiro('dias', RETENCAO_PADRAO_DO_DIARIO_EM_DIAS);
      const lote = inteiro('limite', LOTE_DA_APARAGEM);
      if (dias === undefined || lote === undefined) {
        escrever('--dias e --limite precisam ser inteiros maiores que zero.');
        return 2;
      }
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const r = apararDiario(acervo, { agora: Date.now(), dias, lote, comEfeito });
        if (temBandeira(argumentos, 'json')) {
          escrever(JSON.stringify({ ...r, comEfeito, dias, limite: lote }, null, 2));
        } else {
          escrever(
            `${comEfeito ? 'Aparado' : 'Ensaio'}: ${String(r.removidas)} Chegada(s) ${comEfeito ? 'removida(s)' : 'a remover'} ` +
              `(mais antigas que ${String(dias)} dia(s), no maximo ${String(lote)} por passada); restam ${String(r.restam)}.`,
          );
          if (r.removidas === lote) escrever('O limite foi atingido: repita para continuar.');
          if (!comEfeito) escrever('Nada foi escrito. Repita com --com-efeito --confirmo.');
        }
        return 0;
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'chegadas') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino.');
      const leitura = lerPedidoDeChegadas(argumentos);
      if (!leitura.ok) {
        escrever(leitura.erro);
        return 2;
      }
      const { pedido } = leitura;
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        if (pedido.pontoDePartida) {
          const marcador = pontoDePartida(acervo);
          if (temBandeira(argumentos, 'json')) escrever(JSON.stringify({ chegadas: [], proximo: marcador, ultima: true }, null, 2));
          else for (const l of formatarChegadas({ chegadas: [], proximo: marcador })) escrever(l);
          return 0;
        }
        let fonteDoRemetente: Fonte | undefined;
        if (pedido.conversa !== undefined) {
          fonteDoRemetente = fonteDaConversa(acervo, pedido.conversa);
          if (fonteDoRemetente === undefined) {
            escrever(`Conversa desconhecida: ${pedido.conversa}`);
            return 2;
          }
        }
        const porFonte = fonteDoRemetente !== undefined ? { fonte: fonteDoRemetente } : {};
        const autorIds =
          pedido.remetente === undefined
            ? undefined
            : identificadoresDoRemetente(acervo, { valor: pedido.remetente, ...porFonte });
        const semAutorIds =
          pedido.semRemetente.length === 0
            ? undefined
            : pedido.semRemetente.flatMap((valor) => identificadoresDoRemetente(acervo, { valor, ...porFonte }));
        let configuracaoId: string | undefined;
        if (pedido.configuracao !== undefined) {
          const resolucao = resolverFiltroDeConfiguracao(registro, inquilino, pedido.configuracao);
          if (!resolucao.ok) {
            escrever(resolucao.erro);
            return 2;
          }
          configuracaoId = resolucao.configuracao.id;
        }
        const filtro: FiltroDeChegadas = {
          depois: pedido.depois as string,
          ...(pedido.limite !== undefined ? { limite: pedido.limite } : {}),
          ...(pedido.conversa !== undefined ? { conversaId: pedido.conversa } : {}),
          ...(configuracaoId !== undefined ? { configuracaoId } : {}),
          ...(pedido.direcao !== undefined ? { direcao: pedido.direcao } : {}),
          ...(autorIds !== undefined ? { autorIds } : {}),
          ...(semAutorIds !== undefined ? { semAutorIds } : {}),
          ...(pedido.tipos.length > 0 ? { tipos: pedido.tipos } : {}),
          ...(pedido.origens.length > 0 ? { origens: pedido.origens } : {}),
        };
        const pagina = pedido.comConteudo
          ? lerChegadasComConteudo(
              acervo,
              filtro,
              TETO_DE_BYTES_COM_CONTEUDO,
              comDescarteDeNome(lerPrecedenciasDeNome(registro, inquilino)),
            )
          : lerChegadas(acervo, filtro);
        if (temBandeira(argumentos, 'json')) escrever(JSON.stringify(pagina, null, 2));
        else for (const l of formatarChegadas(pagina)) escrever(l);
      } catch (erro) {
        if (erro instanceof MarcadorInvalidoError) {
          escrever(erro.message);
          return 2;
        }
        if (erro instanceof MarcadorExpiradoError) {
          escrever(`${erro.message}`);
          return 8;
        }
        throw erro;
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'etiquetas') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino.');
      const leitura = lerPedidoDeEtiquetas(argumentos);
      if (!leitura.ok) {
        escrever(leitura.erro);
        return 2;
      }
      const { pedido } = leitura;
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        let fonteDoRemetente: Fonte | undefined;
        if (pedido.conversa !== undefined) {
          fonteDoRemetente = fonteDaConversa(acervo, pedido.conversa);
          if (fonteDoRemetente === undefined) {
            escrever(`Conversa desconhecida: ${pedido.conversa}`);
            return 2;
          }
        }
        const autorIds =
          pedido.remetente === undefined
            ? undefined
            : identificadoresDoRemetente(acervo, {
                valor: pedido.remetente,
                ...(fonteDoRemetente !== undefined ? { fonte: fonteDoRemetente } : {}),
              });
        const precedencia = comDescarteDeNome(lerPrecedenciasDeNome(registro, inquilino));
        const lista = listarEtiquetas(
          acervo,
          {
            ...(pedido.conversa !== undefined ? { conversaId: pedido.conversa } : {}),
            ...(autorIds !== undefined ? { autorIds } : {}),
            ...(pedido.busca !== undefined ? { busca: pedido.busca } : {}),
            historico: pedido.historico,
            ...(pedido.limite !== undefined ? { limite: pedido.limite } : {}),
          },
          precedencia,
        );
        if (temBandeira(argumentos, 'json')) escrever(JSON.stringify({ etiquetas: lista }, null, 2));
        else for (const l of formatarEtiquetas(lista)) escrever(l);
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'anexos') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino.');
      const conversa = opcao(argumentos, 'conversa');
      if (conversa === undefined) {
        escrever('Informe --conversa <id>.');
        return 2;
      }
      const presencaOpcao = opcao(argumentos, 'presenca');
      if (presencaOpcao !== undefined && !(PRESENCAS as readonly string[]).includes(presencaOpcao)) {
        escrever('--presenca aceita presente, nunca-obtido ou descartado.');
        return 2;
      }
      const limiteOpcao = opcao(argumentos, 'limite');
      let limite: number | undefined;
      if (limiteOpcao !== undefined) {
        limite = Number(limiteOpcao);
        if (!Number.isInteger(limite) || limite < 1) {
          escrever('--limite precisa ser um inteiro maior que zero.');
          return 2;
        }
      }
      const antesOpcao = opcao(argumentos, 'antes');
      const cursor = antesOpcao === undefined ? undefined : decodificarCursor(antesOpcao);
      if (antesOpcao !== undefined && cursor === undefined) {
        escrever('Cursor invalido — devolva o token proximo tal como recebeu.');
        return 2;
      }
      let de: number | undefined;
      let ate: number | undefined;
      try {
        const desde = opcao(argumentos, 'desde');
        const ateOpcao = opcao(argumentos, 'ate');
        if (desde !== undefined) de = expandirData(desde, 'inicio');
        if (ateOpcao !== undefined) ate = expandirData(ateOpcao, 'fim');
      } catch (e) {
        escrever((e as Error).message);
        return 2;
      }
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const fonteDaConversaAtual = fonteDaConversa(acervo, conversa);
        if (fonteDaConversaAtual === undefined) {
          escrever(`Conversa desconhecida: ${conversa}`);
          return 2;
        }
        const remetente = opcao(argumentos, 'remetente');
        const tipo = opcao(argumentos, 'tipo');
        const anexos = listarAnexosDaConversa(acervo, {
          conversaId: conversa,
          ...(tipo !== undefined ? { tipo: tipoGuardado(tipo) } : {}),
          ...(remetente !== undefined
            ? { autorIds: identificadoresDoRemetente(acervo, { valor: remetente, fonte: fonteDaConversaAtual }) }
            : {}),
          ...(de !== undefined ? { de } : {}),
          ...(ate !== undefined ? { ate } : {}),
          ...(presencaOpcao !== undefined ? { presenca: presencaOpcao as (typeof PRESENCAS)[number] } : {}),
          ...(limite !== undefined ? { limite } : {}),
          ...(cursor !== undefined ? { cursor } : {}),
        });
        const proximo = cursorDaProximaPagina(anexos, limite);
        if (temBandeira(argumentos, 'json')) {
          escrever(JSON.stringify({ anexos, ...(proximo !== undefined ? { proximo } : {}) }, null, 2));
        } else {
          for (const l of formatarAnexos(anexos)) escrever(l);
          if (proximo !== undefined) escrever(`proximo: ${proximo}  (use --antes)`);
        }
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'exportar') {
      const lido = lerPedidoDeExport(argumentos);
      if ('erro' in lido) {
        escrever(lido.erro);
        return 2;
      }
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino.');
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const precedencia = comDescarteDeNome(lerPrecedenciasDeNome(registro, inquilino));
        return executarExportarLocal(acervo, precedencia, lido.pedido, { escrever, erro: escrever });
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'pessoa' && sub === 'ver') {
      const inquilino = opcao(argumentos, 'inquilino');
      const pessoaId = opcao(argumentos, 'pessoa');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      if (pessoaId === undefined) throw new Error('Informe --pessoa <id>.');
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const precedencia = comDescarteDeNome(lerPrecedenciasDeNome(registro, inquilino));
        const p = lerPessoa(acervo, pessoaId, precedencia);
        if (p === null) throw new Error(`Pessoa desconhecida: ${pessoaId}`);

        escrever(`Pessoa: ${p.id}`);
        escrever(`  nome: ${p.nome ?? '(sem nome)'}`);
        if (p.absorvidaPor !== null) escrever(`  absorvida por: ${p.absorvidaPor}`);
        escrever('  enderecos:');
        for (const i of p.identificadores) {
          escrever(`    ${i.fonte}  ${i.valor}  (${i.procedencia}, desde ${i.vinculadoEm})`);
        }
        escrever('  nomes conhecidos:');
        for (const n of p.historico) escrever(`    ${n.nome}  (${n.origem}, ${n.atribuidoEm})`);

        const desfeitos = desvinculosDaPessoa(acervo, pessoaId);
        if (desfeitos.length > 0) {
          escrever('  desfeito:');
          for (const d of desfeitos) {
            escrever(
              `    ${d.fonte}  ${d.valor}  (era ${d.procedencia}, saiu em ${d.desvinculadoEm})`,
            );
          }
        }
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'pessoa' && sub === 'vincular') {
      const inquilino = opcao(argumentos, 'inquilino');
      const identificador = opcao(argumentos, 'identificador');
      const pessoaPedida = opcao(argumentos, 'pessoa');
      const nome = opcao(argumentos, 'nome');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      if (identificador === undefined) throw new Error('Informe --identificador <id>.');
      if (pessoaPedida === undefined && nome === undefined) {
        throw new Error(
          'Informe --pessoa <id> para ligar a uma Pessoa existente, ou --nome para criar uma.',
        );
      }

      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const pessoaId = pessoaPedida ?? criarPessoa(acervo);
        try {
          vincularIdentificador(acervo, {
            identificadorId: identificador,
            pessoaId,
            // Pela CLI quem afirma e o humano, e e o vinculo que nenhuma
            // execucao automatica desfaz.
            procedencia: 'humano',
          });
        } catch (causa) {
          if (causa instanceof IdentificadorDeOutraPessoaError) {
            // Apresentado, nunca resolvido em silencio: a saida nomeia a
            // Pessoa que ja tem o endereco e diz qual e a operacao certa.
            escrever(causa.message);
            escrever(
              `Para juntar as duas: malote pessoa mesclar --inquilino ${inquilino} ` +
                `--pessoa ${causa.pessoaAtual} --pessoa ${pessoaId} --mestre ${pessoaId}`,
            );
            return 1;
          }
          throw causa;
        }
        if (nome !== undefined) {
          // `titular`: quem digita e o operador afirmando.
          registrarNome(acervo, { pessoaId, origem: 'manual', nome, autoridade: 'titular' });
        }
        escrever(`Pessoa: ${pessoaId}`);
        escrever(`  ${identificador} vinculado com procedencia humano.`);
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'pessoa' && sub === 'desvincular') {
      const inquilino = opcao(argumentos, 'inquilino');
      const identificador = opcao(argumentos, 'identificador');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      if (identificador === undefined) throw new Error('Informe --identificador <id>.');
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        desvincularIdentificador(acervo, identificador);
        escrever(
          `${identificador} desvinculado. A Pessoa continua, com o registro do que foi desfeito.`,
        );
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'pessoa' && sub === 'mesclar') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const pessoas = todasAsOpcoes(argumentos, 'pessoa');
      if (pessoas.length !== 2) {
        throw new Error('Informe exatamente duas: --pessoa <id> --pessoa <id>.');
      }
      const mestre = opcao(argumentos, 'mestre');
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const r = mesclarPessoas(acervo, {
          pessoaA: pessoas[0] as string,
          pessoaB: pessoas[1] as string,
          ...(mestre !== undefined ? { mestreId: mestre } : {}),
        });
        escrever(`Pessoa ${r.absorvidaId} absorvida por ${r.mestreId}.`);
        escrever(`  regra de mestre: ${r.regra}`);
        if (r.reapontadas > 0) escrever(`  ${r.reapontadas} ja absorvidas foram reapontadas`);
        escrever('A absorvida permanece, com tudo que tinha. Desfazer devolve tudo.');
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'pessoa' && sub === 'desfazer-mesclagem') {
      const inquilino = opcao(argumentos, 'inquilino');
      const pessoa = opcao(argumentos, 'pessoa');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      if (pessoa === undefined) throw new Error('Informe --pessoa <id>.');
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        desfazerMesclagem(acervo, { absorvidaId: pessoa });
        escrever(`Mesclagem da Pessoa ${pessoa} desfeita. Ela volta com tudo que tinha.`);
        escrever('O registro permanece: desfazer acrescenta a trilha, nunca apaga.');
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'identidade' && sub === 'resolver-enderecos') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const comEfeito = temBandeira(argumentos, 'com-efeito');
      if (comEfeito && !temBandeira(argumentos, 'confirmo')) {
        throw new Error('Repita o comando com --confirmo para executar.');
      }

      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const r = resolverRetroativamente(acervo, { comEfeito });
        const cabeca = comEfeito ? 'Reconciliados' : 'Ensaio';
        escrever(
          `${cabeca}: ${r.paresReconciliados} de ${r.correspondenciasVistas} correspondencia(s).`,
        );
        for (const [tabela, n] of Object.entries(r.linhasRepontadas)) {
          escrever(`  ${n}  ${tabela} (repontadas)`);
        }
        for (const [tabela, n] of Object.entries(r.linhasFundidas)) {
          escrever(`  ${n}  ${tabela} (fundidas)`);
        }
        if (r.vinculosMigrados > 0) escrever(`  ${r.vinculosMigrados} vinculo(s) migrado(s)`);
        if (r.semNadaAResolver > 0) {
          escrever(`  ${r.semNadaAResolver} sem nada a resolver`);
        }
        // Cruzar fronteira de Pessoa NAO e reconciliado aqui: e proposta, e
        // quem aplica e `pessoa propostas aplicar`, que e ato humano.
        if (r.propostasDeMesclagem.length > 0) {
          escrever(`  ${r.propostasDeMesclagem.length} proposta(s) de mesclagem, nao aplicadas:`);
          for (const p of r.propostasDeMesclagem) {
            escrever(`    ${p.alternativo} -> ${p.canonico}`);
          }
        }
        if (!comEfeito) escrever('Nada foi escrito. Repita com --com-efeito --confirmo.');
        if (temBandeira(argumentos, 'json')) escrever(JSON.stringify(r, null, 2));
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'identidade' && sub === 'aprender-formas-do-celular') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const comEfeito = temBandeira(argumentos, 'com-efeito');
      if (comEfeito && !temBandeira(argumentos, 'confirmo')) {
        throw new Error('Repita o comando com --confirmo para executar.');
      }
      const inteiro = (nome: string): number | undefined | null => {
        const texto = opcao(argumentos, nome);
        if (texto === undefined) return undefined;
        const n = Number(texto);
        return Number.isInteger(n) && n >= 1 ? n : null;
      };
      const limite = inteiro('limite');
      const tamanhoDoLote = inteiro('tamanho-do-lote');
      if (limite === null || tamanhoDoLote === null) {
        escrever('--limite e --tamanho-do-lote precisam ser inteiros maiores que zero.');
        return 2;
      }
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        let r;
        try {
          r = aprenderFormasDoCelular(acervo, {
            comEfeito,
            ...(limite === undefined ? {} : { limite }),
            ...(tamanhoDoLote === undefined ? {} : { tamanhoDoLote }),
          });
        } catch (erro) {
          if (!(erro instanceof EstoqueInterrompidoError)) throw erro;
          escrever(`Interrompido: ${erro.criados} par(es) criado(s) na Operacao ${erro.operacaoId}; repita o comando para completar.`);
          escrever(`Para desfazer o que entrou: malote operacao desfazer ${erro.operacaoId} --inquilino ${inquilino} --chave <valor> --com-efeito --confirmo`);
          escrever(`Causa: ${String(erro.causa)}`);
          return 1;
        }
        if (temBandeira(argumentos, 'json')) {
          escrever(JSON.stringify(r, null, 2));
          return 0;
        }
        // So CONTAGENS: o endereco de ninguem vai ao texto (o --json traz as listas, para o operador decidir a mao).
        escrever(
          comEfeito
            ? `Aprendido: ${r.criados} par(es) criado(s) em ${r.celulares} celular(es).`
            : `Ensaio: ${r.aCriar} par(es) a criar em ${r.celulares} celular(es) (${r.candidatos} Identificador(es) de telefone examinado(s)).`,
        );
        if (r.jaResolvidos > 0) escrever(`  ${r.jaResolvidos} numero(s) ja com o par.`);
        if (r.conflitos > 0) escrever(`  ${r.conflitos} numero(s) cuja outra forma aponta para outro endereco: achado, sem par.`);
        if (r.respeitados > 0) escrever(`  ${r.respeitados} par(es) seguem a forma canonica de um par LID que ja existia.`);
        if (r.legados > 0) {
          escrever(`  ${r.legados} deles deixam a forma gravada como alternativa: rode \`identidade resolver-enderecos\` depois para reconciliar.`);
        }
        if (r.naoCelular > 0) {
          escrever(`  ${r.naoCelular} nao e celular brasileiro (fixo, 13 digitos com 9 seguido de 0 a 5, outro pais): sem par.`);
        }
        if (r.duasFormas.length > 0) {
          escrever(`  ${r.duasFormas.length} numero(s) com as duas formas gravadas: sem par, decisao do operador (--json traz a lista).`);
        }
        if (r.conversasDuplicadas.length > 0) {
          escrever(`  ${r.conversasDuplicadas.length} numero(s) com uma Conversa direta em cada forma (--json traz a lista).`);
        }
        if (r.operacaoId !== null) {
          escrever(`Para desfazer: malote operacao desfazer ${r.operacaoId} --inquilino ${inquilino} --chave <valor> --com-efeito --confirmo`);
        }
        if (!comEfeito) escrever('Nada foi escrito. Repita com --com-efeito --confirmo.');
        return 0;
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'identidade' && sub === 'aprender-pares-da-conversa-direta') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const comEfeito = temBandeira(argumentos, 'com-efeito');
      if (comEfeito && !temBandeira(argumentos, 'confirmo')) {
        throw new Error('Repita o comando com --confirmo para executar.');
      }
      const inteiro = (nome: string): number | undefined | null => {
        const texto = opcao(argumentos, nome);
        if (texto === undefined) return undefined;
        const n = Number(texto);
        return Number.isInteger(n) && n >= 1 ? n : null;
      };
      const limite = inteiro('limite');
      const tamanhoDoLote = inteiro('tamanho-do-lote');
      if (limite === null || tamanhoDoLote === null) {
        escrever('--limite e --tamanho-do-lote precisam ser inteiros maiores que zero.');
        return 2;
      }
      // O que o `desfazer` cobre e o que NAO cobre (#1439, criterio 6): sai sempre, no ensaio e no efeito.
      const cobre =
        'O `operacao desfazer` remove os pares que esta Operacao criou (do opaco e do celular). Ele NAO impede o ouvinte de ' +
        'reaprender o par na proxima Mensagem recebida do contato, as Mensagens gravadas entretanto ficam na Conversa por telefone, ' +
        'e o que `identidade resolver-enderecos` repontar depois do estoque nao volta com ele.';
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        let r;
        try {
          r = aprenderParesDaConversaDireta(acervo, {
            comEfeito,
            ...(limite === undefined ? {} : { limite }),
            ...(tamanhoDoLote === undefined ? {} : { tamanhoDoLote }),
          });
        } catch (erro) {
          if (!(erro instanceof EstoqueDoParInterrompidoError)) throw erro;
          escrever(
            `Interrompido: ${erro.criados.doOpaco} par(es) do opaco e ${erro.criados.doCelular} do celular criado(s) na Operacao ${erro.operacaoId}; repita o comando para completar.`,
          );
          escrever(`Para desfazer o que entrou: malote operacao desfazer ${erro.operacaoId} --inquilino ${inquilino} --chave <valor> --com-efeito --confirmo`);
          escrever(cobre);
          escrever(`Causa: ${String(erro.causa)}`);
          return 1;
        }
        if (temBandeira(argumentos, 'json')) {
          // O aviso do que o `desfazer` cobre vai tambem a quem so le o JSON (criterio 6).
          escrever(JSON.stringify({ ...r, oQueODesfazerCobre: cobre }, null, 2));
          return 0;
        }
        // So CONTAGENS: o endereco de ninguem vai ao texto (o --json traz as listas, para o operador decidir a mao).
        escrever(
          comEfeito
            ? `Aprendido: ${r.criados.doOpaco} par(es) do opaco e ${r.criados.doCelular} do celular criado(s).`
            : `Ensaio: ${r.paresDoOpacoACriar} par(es) do opaco e ${r.paresDoCelularACriar} do celular a criar (${r.examinadas} Conversa(s) direta(s) por forma opaca examinada(s), ${r.comRecebida} com Mensagem recebida).`,
        );
        if (r.paresDoOpacoJaIguais > 0) escrever(`  ${r.paresDoOpacoJaIguais} endereco(s) opaco(s) ja com o par.`);
        if (r.soComEnviadas > 0) escrever(`  ${r.soComEnviadas} Conversa(s) sem Mensagem recebida: nada a aprender.`);
        if (r.recebidasSemOCampo > 0) {
          escrever(`  ${r.recebidasSemOCampo} Mensagem(ns) recebida(s) sem o telefone no cru (${r.conversasSemOCampo} Conversa(s) sem nenhuma).`);
        }
        const porMotivo = new Map<string, number>();
        for (const c of r.conflitos) porMotivo.set(c.motivo, (porMotivo.get(c.motivo) ?? 0) + 1);
        for (const [motivo, n] of porMotivo) escrever(`  ${n} conflito(s) ${motivo}: achado, sem par (--json traz a lista).`);
        if (r.duasFormasGravadas.length > 0) {
          escrever(`  ${r.duasFormasGravadas.length} telefone(s) com as duas formas gravadas: sem par, decisao do operador (--json traz a lista).`);
        }
        for (const [configuracao, n] of Object.entries(r.conversasOpacasQueCongelam)) {
          const partidas = r.conversasPartidas.filter((p) => p.configuracaoId === configuracao).length;
          escrever(
            `  ${n} Conversa(s) opaca(s) deixam de receber na Configuracao ${configuracao}` +
              (partidas > 0 ? `; ${partidas} ja tem Conversa por telefone e ficam partidas.` : '.'),
          );
        }
        if (Object.keys(r.conversasOpacasQueCongelam).length > 0) {
          escrever(
            'O par vale para o Inquilino inteiro: a Conversa opaca de todas as Configuracoes deixa de receber, e as Mensagens novas do contato vao para a Conversa por telefone (uma nova, se ainda nao existe).',
          );
        }
        if (r.operacaoId !== null) {
          escrever(`Para desfazer: malote operacao desfazer ${r.operacaoId} --inquilino ${inquilino} --chave <valor> --com-efeito --confirmo`);
        }
        escrever(cobre);
        if (!comEfeito) escrever('Nada foi escrito. Repita com --com-efeito --confirmo.');
        return 0;
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'identidade' && sub === 'reapontar-identificadores-serializados') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const comEfeito = temBandeira(argumentos, 'com-efeito');
      if (comEfeito && !temBandeira(argumentos, 'confirmo')) {
        throw new Error('Repita o comando com --confirmo para executar.');
      }
      const textoDoLimite = opcao(argumentos, 'limite');
      const limite = textoDoLimite === undefined ? undefined : Number(textoDoLimite);
      if (limite !== undefined && !(Number.isInteger(limite) && limite >= 1)) {
        escrever('--limite precisa ser um inteiro maior que zero.');
        return 2;
      }
      // O que o `desfazer` cobre e o que NAO cobre (#1519): sai sempre, no ensaio e no efeito.
      const cobre =
        'O `operacao desfazer` devolve cada Transicao reapontada ao Identificador de origem, recria cada Transicao fundida e cada ' +
        'Identificador removido (com o mesmo id) e remove os pares e os Identificadores que esta Operacao criou, cada um so ' +
        'enquanto o valor ainda e o que ela gravou (o resto e recusado, com a causa). Ele NAO devolve o que o ouvinte gravou ' +
        'depois: a Transicao nova sob o endereco de destino fica onde esta. A Operacao nao toca nas Chegadas.';
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        let r;
        try {
          r = reapontarIdentificadoresSerializados(acervo, { comEfeito, ...(limite === undefined ? {} : { limite }) });
        } catch (erro) {
          if (!(erro instanceof ReapontoInterrompidoError)) throw erro;
          escrever(
            `Interrompido na Operacao ${erro.operacaoId}: ${erro.relatorio.transicoesReapontadas} Transicao(oes) reapontada(s), ${erro.relatorio.transicoesFundidas} fundida(s) e ${erro.relatorio.serializadosRemovidos} Identificador(es) removido(s); repita o comando para completar.`,
          );
          escrever(`Para desfazer o que entrou: malote operacao desfazer ${erro.operacaoId} --inquilino ${inquilino} --chave <valor> --com-efeito --confirmo`);
          escrever(cobre);
          escrever(`Causa: ${String(erro.causa)}`);
          return 1;
        }
        if (temBandeira(argumentos, 'json')) {
          // So ids de Identificador e contagens: nem endereco, nem nome, nem texto.
          escrever(JSON.stringify({ ...r, oQueODesfazerCobre: cobre }, null, 2));
          return 0;
        }
        escrever(
          comEfeito
            ? `Reapontado: ${r.transicoesReapontadas} Transicao(oes) reapontada(s), ${r.transicoesFundidas} fundida(s), ${r.serializadosRemovidos} Identificador(es) removido(s), ${r.paresAprendidos} par(es) aprendido(s), ${r.identificadoresCriados} Identificador(es) criado(s).`
            : `Ensaio: ${r.serializados} Identificador(es) serializado(s); ${r.transicoesAReapontar} Transicao(oes) a reapontar, ${r.paresAAprender} par(es) a aprender, ${r.identificadoresACriar} Identificador(es) a criar.`,
        );
        if (r.ilegiveis > 0) escrever(`  ${r.ilegiveis} valor(es) ilegivel(is): nada e tocado.`);
        if (r.referenciados.length > 0) {
          escrever(`  ${r.referenciados.length} Identificador(es) referenciado(s) por algo que a Operacao nao move: nada e tocado (--json traz as tabelas).`);
        }
        if (r.conflitos.length > 0) escrever(`  ${r.conflitos.length} conflito(s) de endereco: nada e tocado (--json traz os motivos).`);
        if (r.chegadasQueCitam > 0) escrever(`  ${r.chegadasQueCitam} Chegada(s) citam os Identificadores do plano; a Operacao nao as toca.`);
        if (r.operacaoId !== null) {
          escrever(`Para desfazer: malote operacao desfazer ${r.operacaoId} --inquilino ${inquilino} --chave <valor> --com-efeito --confirmo`);
        }
        escrever(cobre);
        if (!comEfeito) escrever('Nada foi escrito. Repita com --com-efeito --confirmo.');
        return 0;
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'identidade' && sub === 'unir-conversas-do-contato') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const comEfeito = temBandeira(argumentos, 'com-efeito');
      if (comEfeito && !temBandeira(argumentos, 'confirmo')) {
        throw new Error('Repita o comando com --confirmo para executar.');
      }
      const textoDoLimite = opcao(argumentos, 'limite');
      const limite = textoDoLimite === undefined ? undefined : Number(textoDoLimite);
      if (limite !== undefined && !(Number.isInteger(limite) && limite >= 1)) {
        escrever('--limite precisa ser um inteiro maior que zero.');
        return 2;
      }
      // O que o `desfazer` cobre e o que NAO cobre (#1440, criterio 8 e Assumption 6): sai sempre, no ensaio e no efeito.
      const cobre =
        'O `operacao desfazer` devolve cada Mensagem movida a Conversa opaca, a marca levada e o endereco opaco da Conversa ' +
        'promovida, e remove o Identificador do numero que esta Operacao registrou, cada um so enquanto o valor ainda e o que ' +
        'ela gravou (o resto e recusado, com a causa). Ele NAO devolve o que chegou depois: a Mensagem nova do contato fica na ' +
        'Conversa do numero ou na promovida, e a promovida desfeita que ja recebeu Mensagens do numero fica com elas sob o ' +
        'endereco opaco, e a Mensagem seguinte do numero abre uma Conversa nova.';
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      // Os enderecos da propria conta (jid e lid das Configuracoes do WhatsApp do Inquilino): so para o relatorio contar a Conversa da conta consigo mesma.
      const enderecosDaConta = listarConfiguracoes(registro, inquilino as never)
        .filter((c) => c.fonte === 'whatsapp')
        .flatMap((c) => [c.jid, c.lid])
        .filter((e): e is string => typeof e === 'string' && e.length > 0);
      try {
        let r;
        try {
          r = unirConversasDoContato(acervo, { comEfeito, enderecosDaConta, ...(limite === undefined ? {} : { limite }) });
        } catch (erro) {
          if (!(erro instanceof UniaoInterrompidaError)) throw erro;
          escrever(
            `Interrompido: ${erro.relatorio.movidas} Conversa(s) movida(s) e ${erro.relatorio.promovidas} promovida(s) na Operacao ${erro.operacaoId}; repita o comando para completar.`,
          );
          escrever(`Para desfazer o que entrou: malote operacao desfazer ${erro.operacaoId} --inquilino ${inquilino} --chave <valor> --com-efeito --confirmo`);
          escrever(cobre);
          escrever(`Causa: ${String(erro.causa)}`);
          return 1;
        }
        if (temBandeira(argumentos, 'json')) {
          // So ids de Conversa e contagens: nem endereco nem texto (criterio 5).
          escrever(JSON.stringify({ ...r, oQueODesfazerCobre: cobre }, null, 2));
          return 0;
        }
        // So CONTAGENS: endereco e texto de ninguem vao ao texto.
        escrever(
          comEfeito
            ? `Unido: ${r.movidas} Conversa(s) movida(s) (${r.mensagensMovidas} Mensagem(ns)) e ${r.promovidas} promovida(s); ${r.identificadoresRegistrados} Identificador(es) do numero registrado(s); ${r.marcasLevadas} marca(s) levada(s).`
            : `Ensaio: ${r.aMover.conversas} Conversa(s) a mover (${r.aMover.mensagens} Mensagem(ns)) e ${r.aPromover.conversas} a promover (${r.aPromover.mensagens} Mensagem(ns)), de ${r.opacasComPar} Conversa(s) direta(s) por forma opaca com par.`,
        );
        for (const [configuracao, n] of Object.entries(r.porConfiguracao)) {
          escrever(`  Configuracao ${configuracao}: ${n.aMover} a mover, ${n.aPromover} a promover, ${n.conflitos} conflito(s).`);
        }
        if (r.aPromover.conversas > 0) {
          escrever(
            `  ${r.aPromover.identificadoresARegistrar} Identificador(es) do numero a registrar; ${r.aPromover.perdemONome} promovida(s) perdem o nome que a listagem mostra hoje (volta quando a Fonte entregar nome para o numero).`,
          );
        }
        if (r.marcasALevar > 0) escrever(`  ${r.marcasALevar} marca(s) de Conversa a levar ao alvo.`);
        if (r.daPropriaConta > 0) escrever(`  ${r.daPropriaConta} da(s) Conversa(s) acima e a da propria conta consigo mesma.`);
        if (r.promovidasQueViraramMover > 0) {
          escrever(`  ${r.promovidasQueViraramMover} promocao(oes) virou(aram) mover: a Conversa do numero nasceu durante a execucao.`);
        }
        const porMotivo = new Map<string, number>();
        for (const c of r.conflitos) porMotivo.set(c.motivo, (porMotivo.get(c.motivo) ?? 0) + 1);
        for (const [motivo, n] of porMotivo) escrever(`  ${n} Conversa(s) opaca(s) em conflito ${motivo}: nada e tocado (--json traz os ids).`);
        if (r.operacaoId !== null) {
          escrever(`Para desfazer: malote operacao desfazer ${r.operacaoId} --inquilino ${inquilino} --chave <valor> --com-efeito --confirmo`);
        }
        escrever(cobre);
        if (!comEfeito) escrever('Nada foi escrito. Repita com --com-efeito --confirmo.');
        return 0;
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'pessoa' && sub === 'remover-nomes-invalidos') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const comEfeito = temBandeira(argumentos, 'com-efeito');
      if (comEfeito && !temBandeira(argumentos, 'confirmo')) {
        throw new Error('Repita o comando com --confirmo para executar.');
      }

      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const r = removerNomesInvalidos(acervo, { comEfeito });
        // OS DOIS MOTIVOS, sempre separados. Total sozinho nao permite conferir
        // contra a linha de base medida antes, que e o que a Acao Documentada
        // usa como guard — e e o criterio do ciclo.
        escrever(r.ensaio ? 'Ensaio: nada foi removido.' : 'Removidas:');
        escrever(`  repetem o endereço: ${r.repetemOEndereco}`);
        escrever(`  duplicam por marca invisível: ${r.duplicamPorMarca}`);
        escrever(`  total: ${r.repetemOEndereco + r.duplicamPorMarca}`);
        if (r.ensaio) escrever('Repita com --com-efeito --confirmo para remover.');
        return 0;
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'pessoa' && sub === 'promover-identificadores-nomeados') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const comEfeito = temBandeira(argumentos, 'com-efeito');
      if (comEfeito && !temBandeira(argumentos, 'confirmo')) {
        throw new Error('Repita o comando com --confirmo para executar.');
      }
      const limite = Number(opcao(argumentos, 'limite') ?? 50);

      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const candidatos = listarElegiveisParaPromocao(acervo);
        const elegiveis: Array<{ identificadorId: string; fonte: Fonte; valor: string; nome: string }> = [];
        for (const c of candidatos) {
          if (c.fonte === 'whatsapp' && c.valor.endsWith('@lid')) continue;
          let usaveis = nomesDoIdentificador(acervo, c.identificadorId);
          if (c.fonte === 'whatsapp') {
            usaveis = usaveis.filter(
              (n) => !pareceValorSentinela(n.nome) && !nomeRepeteONumeroBrasileiro(n.nome, c.valor),
            );
          }
          if (usaveis.length === 0) continue;
          const titular = usaveis.find((n) => n.autoridade === 'titular');
          const terceiro = usaveis.find((n) => n.autoridade === 'terceiro');
          const melhor = titular ?? terceiro ?? usaveis[0];
          if (melhor === undefined) continue;
          elegiveis.push({
            identificadorId: c.identificadorId,
            fonte: c.fonte,
            valor: c.valor,
            nome: melhor.nome,
          });
        }

        if (!comEfeito) {
          escrever(`Ensaio: ${elegiveis.length} Identificador(es) seriam promovidos a Pessoa.`);
          for (const e of elegiveis.slice(0, limite)) {
            escrever(`  [${e.fonte}] ${e.valor}  ->  ${e.nome}`);
          }
          if (elegiveis.length > limite) {
            escrever(`  ... e mais ${elegiveis.length - limite}. Use --limite <n> para ver.`);
          }
          escrever('Nada foi escrito. Repita com --com-efeito --confirmo.');
          return 0;
        }

        const r = promoverIdentificadores(acervo, elegiveis.map((e) => e.identificadorId));
        escrever(`${r.pessoasCriadas.length} Pessoa(s) criada(s), ${r.vinculos.length} vinculo(s).`);
        if (temBandeira(argumentos, 'json')) escrever(JSON.stringify(r, null, 2));
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'pessoa' && sub === 'conferir') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      if (!existsSync(join(ambiente.dados, 'acervos', `${inquilino}.db`))) {
        escrever('Acervo vazio: nenhum material foi importado para este Inquilino.');
        return 0;
      }
      // So leitura, e por CONSTRUCAO: o SQLite recusa gravar neste handle.
      const acervo = abrirAcervoSomenteLeitura(join(ambiente.dados, 'acervos'), inquilino);
      try {
        const orfas = conferirMesclagem(acervo);
        const fabricadas = conferirTransicoes(acervo);
        // Repetida NAO muda o codigo de saida, e a diferenca importa. As duas
        // linhas acima sao guardas violadas: nao deveriam acontecer, e sair 1
        // e o certo. Esta e uma MEDICAO de consequencia conhecida — o
        // identificador do evento administrativo nao converge entre as fontes,
        // e o produto conta em vez de prometer. Fazer um gate reprovar por ela
        // treinaria a ignorar o gate.
        const repetidas = conferirTransicoesRepetidas(acervo);
        const duasFormas = conferirTransicoesEmDuasFormas(acervo);
        // Mesma familia das duas acima: MEDICAO, nao guarda. Deveria ser zero
        // — o endereco e resolvido antes de virar Referencia Externa desde o
        // ciclo 10 —, e enquanto for, fundir Conversa nao precisa existir.
        const conversasAlt = conferirConversasEmFormaAlternativa(acervo);
        const etiquetasRepetidas = conferirEtiquetasRepetidas(acervo);
        escrever(
          `Etiquetas do mesmo evento sob duas formas de endereco: ${etiquetasRepetidas}` +
            (etiquetasRepetidas > 0 ? ' — o par chegou depois do evento; `identidade resolver-enderecos` conserta.' : ''),
        );
        escrever(`Transicoes da mesma pessoa em duas formas de endereco: ${duasFormas}`);
        escrever(
          `Conversas com Referencia Externa na forma alternativa: ${conversasAlt}` +
            (conversasAlt > 0 ? ' — nasceram antes de a correspondencia ser conhecida.' : ''),
        );
        escrever(
          `Transicoes do mesmo evento sob identificadores diferentes: ${repetidas}` +
            (repetidas > 0 ? ' — o identificador nao converge entre as Fontes.' : ''),
        );
        if (orfas.length === 0 && fabricadas.length === 0) {
          escrever('Mesclagem integra: nenhuma Pessoa aponta para quem nao e mestre.');
          escrever('Transicoes integras: nenhuma com instante fabricado.');
          return 0;
        }
        if (orfas.length > 0) {
          escrever(`${orfas.length} Pessoas apontam para quem nao e mestre:`);
          for (const orfa of orfas) escrever(`  ${orfa}`);
        }
        if (fabricadas.length > 0) {
          escrever(`${fabricadas.length} Transicoes tem instante impossivel:`);
          for (const t of fabricadas) escrever(`  ${t}`);
        }
        escrever('Isto nao deveria acontecer: as guardas o impedem. Algo escreveu por fora.');
        // Sai 1 como comando de CHECAGEM — a familia do grep e dos gates. E
        // diferente de `acervo relatar`, que sai 0 porque divergencia entre
        // banco e disco e relato de rotina; orfa nao deveria existir.
        return 1;
      } finally {
        acervo.fechar();
      }
    }

    if (grupo === 'pessoa' && sub === 'precedencia') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const origem = opcao(argumentos, 'origem');
      const peso = opcao(argumentos, 'peso');

      if (origem !== undefined && peso !== undefined) {
        definirPrecedenciaDeNome(registro, inquilino, origem, Number(peso));
      } else if (origem !== undefined || peso !== undefined) {
        throw new Error('Informe --origem e --peso juntos, ou nenhum dos dois para listar.');
      }

      const apelidoPreferido = opcao(argumentos, 'catalogo-preferido');
      if (apelidoPreferido !== undefined) {
        const cfg = listarConfiguracoes(registro, inquilino).find(
          (x) => x.fonte === 'contatos' && x.apelido === apelidoPreferido,
        );
        if (cfg === undefined) {
          throw new Error(
            `Nao ha Configuracao de contatos com o apelido ${apelidoPreferido} neste Inquilino.`,
          );
        }
        definirCatalogoPreferido(registro, inquilino, cfg.id);
      }

      const atual = lerPrecedenciasDeNome(registro, inquilino);
      for (const [chave, valor] of Object.entries(atual.porOrigem).sort((a, b) => b[1] - a[1])) {
        escrever(`${chave}\t${valor}`);
      }
      if (atual.catalogoPreferido !== null) {
        const cfg = listarConfiguracoes(registro, inquilino).find(
          (x) => x.id === atual.catalogoPreferido,
        );
        escrever(`catalogo preferido: ${cfg?.apelido ?? atual.catalogoPreferido}`);
      }
      return 0;
    }

    if (grupo === 'retencao' && (sub === 'definir' || sub === 'ver' || sub === 'aplicar')) {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');

      if (sub === 'definir') {
        const dias = opcao(argumentos, 'mais-velho-que-dias');
        const mb = opcao(argumentos, 'maior-que-mb');
        const tipos = opcao(argumentos, 'tipos');
        definirPoliticaDeRetencao(registro, inquilino, {
          ...(dias !== undefined ? { maisVelhoQueDias: Number(dias) } : {}),
          ...(mb !== undefined ? { maiorQueBytes: Number(mb) * 1024 * 1024 } : {}),
          ...(tipos !== undefined ? { tipos: tipos.split(',') } : {}),
        });
        escrever('Politica de Retencao definida. Definir nao descarta: nada foi descartado.');
      }

      const politica = lerPoliticaDeRetencao(registro, inquilino);
      if (politica === null) {
        throw new Error(
          'Nenhuma Politica de Retencao definida para este Inquilino. Rode: ' +
            'malote retencao definir --inquilino <id> [--mais-velho-que-dias <n>] ' +
            '[--maior-que-mb <n>] [--tipos video,audio]',
        );
      }

      if (!existsSync(join(ambiente.dados, 'acervos', `${inquilino}.db`))) {
        escrever('Acervo vazio: nenhum material foi importado para este Inquilino.');
        return 0;
      }

      // A bandeira so vale em `aplicar`. Sem o `sub ===`, um
      // `retencao ver --com-efeito --confirmo` descartaria arquivo: comando de
      // leitura capaz de destruir e exatamente a classe de erro que este
      // ciclo existe para nao cometer.
      const comEfeito = sub === 'aplicar' && temBandeira(argumentos, 'com-efeito');
      const destinoDaPolitica = lerDestinoDeMidia(registro, inquilino);
      const pastaDeAcervos = join(ambiente.dados, 'acervos');

      // Ensaio e `ver` abrem SOMENTE LEITURA: a garantia de que nao escrevem e
      // do SQLite, nao da disciplina de quem manteve o codigo.
      const acervoDaPolitica = comEfeito
        ? acervoDoInquilino(registro, ambiente.dados, inquilino)
        : abrirAcervoSomenteLeitura(pastaDeAcervos, inquilino);
      try {
        if (!comEfeito) {
          const p = projetarRetencao(acervoDaPolitica, { politica, agora: Date.now() });
          escrever(`Politica: ${descreverPolitica(politica)}`);
          escrever(`Projecao: ${p.anexos} Anexos, ${p.bytes} bytes`);
          for (const [criterio, cont] of Object.entries(p.porCriterio)) {
            escrever(
              `  ${criterio} sozinho alcancaria ${cont.anexos} Anexos (${cont.bytes} bytes)`,
            );
          }
          if (sub === 'aplicar') {
            escrever(
              'Ensaio: nada foi descartado. Repita com --com-efeito --confirmo para executar.',
            );
          }
          return 0;
        }

        if (destinoDaPolitica === undefined) {
          throw new Error('Destino de Midia nao configurado: nao ha arquivo a descartar.');
        }
        if (!temBandeira(argumentos, 'confirmo')) {
          const p = projetarRetencao(acervoDaPolitica, { politica, agora: Date.now() });
          escrever(
            `Descartar e DEFINITIVO: ${p.anexos} arquivos (${p.bytes} bytes) saem do disco ` +
              'e nao voltam. A Mensagem continua no Acervo, com a Presenca dizendo descartado. ' +
              'Repita com --confirmo para executar.',
          );
          return 2;
        }

        const r = aplicarRetencao(acervoDaPolitica, {
          politica,
          destino: destinoDaPolitica.endereco,
          agora: Date.now(),
          comEfeito: true,
        });
        escrever(`Descartados: ${r.descartados} Anexos (${r.bytesLiberados} bytes liberados)`);
        if (r.semArquivoLocal > 0) {
          escrever(`  ${r.semArquivoLocal} ja nao tinham arquivo local (com Destino Remoto, o Servico de Armazenamento apaga a copia remota)`);
        }
        if (r.falhas > 0) escrever(`  ${r.falhas} falharam e seguem presentes`);
      } finally {
        acervoDaPolitica.fechar();
      }
      return 0;
    }

    if (grupo === 'acervo' && sub === 'migrar') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');
      const conhecido = listarInquilinos(registro).some((i) => i.id === inquilino);
      if (!conhecido) throw new Error(`Inquilino desconhecido: ${inquilino}`);

      // Abrir para escrita JA migra. Este comando existe para que migrar seja
      // um ato que se ESCOLHE, num momento que se controla, com relatorio do
      // que foi feito — e nao so um efeito de rodar qualquer outra coisa.
      // A forma de origem se le ANTES de abrir, senao ja subiu.
      const pastaDeAcervos = join(ambiente.dados, 'acervos');
      const antes = versaoDoAcervoEmDisco(pastaDeAcervos, inquilino);
      const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
      try {
        const depois = acervo.versaoDoSchema();
        if (antes === depois) {
          escrever(`Acervo do Inquilino ${inquilino} ja esta na forma ${depois}: nada a aplicar.`);
          return 0;
        }
        escrever(
          `Acervo do Inquilino ${inquilino}: forma ${antes ?? 'nova'} subiu para ${depois}.`,
        );
        for (const p of passosAplicados(acervo.db)) {
          escrever(`  ${p.de} -> ${p.para}  ${p.descricao}  [${p.conferencia}]`);
        }
        const semDirecao = (
          acervo.preparar('SELECT COUNT(*) AS n FROM mensagens WHERE direcao IS NULL').get() as {
            n: number;
          }
        ).n;
        if (semDirecao > 0) {
          escrever(
            `${semDirecao} Mensagem(ns) sem Direcao calculavel — Conteudo Bruto sem o ` +
              'discriminante conhecido, ou Configuracao sem o Nome do Titular na Fonte declarado.',
          );
        }
      } finally {
        acervo.fechar();
      }
      return 0;
    }

    if (grupo === 'acervo' && sub === 'recriar') {
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino <id>.');

      // rmSync com force sobre caminho ausente e no-op silencioso: sem esta
      // checagem, um --inquilino digitado errado sai com sucesso e a mensagem
      // "Acervo recriado", enquanto o Acervo verdadeiro fica intacto.
      const conhecido = listarInquilinos(registro).some((i) => i.id === inquilino);
      if (!conhecido) throw new Error(`Inquilino desconhecido: ${inquilino}`);

      const destinoDoRecriar = lerDestinoDeMidia(registro, inquilino);

      // Recriar com o Destino desmontado apagaria o banco e deixaria os
      // arquivos — o mesmo orfao que este ciclo veio pagar, so que produzido
      // pela operacao que existe para evita-lo.
      if (destinoDoRecriar !== undefined && !destinoAcessivel(destinoDoRecriar.endereco)) {
        throw new Error(
          `Destino de Midia inacessivel: ${destinoDoRecriar.endereco}. ` +
            'Recriar apagaria o Acervo e deixaria os arquivos para tras. ' +
            'Monte o Destino e repita.',
        );
      }

      // Com Destino Remoto, os arquivos que ja saíram do disco so existem la, e recriar deixaria o remoto orfao em silencio.
      // So se recria com a escolha explicita de descartar a Localizacao junto.
      const localizacaoDoRecriar = lerLocalizacaoParaConsumidor(ambiente.estado, inquilino);
      // A base existe, ainda que sem envios (so falhas ou divergencias): ela aponta para Anexos que o recriar apaga, e e
      // descartada junto. Recusar so vale quando ha Localizacao (ou ela esta ilegivel): ai o remoto ficaria orfao.
      const existeBaseDaLocalizacao = localizacaoDoRecriar !== undefined;
      const temLocalizacao = localizacaoDoRecriar?.ilegivel === true || (localizacaoDoRecriar?.enviados ?? 0) > 0;
      if (temLocalizacao && !temBandeira(argumentos, 'descartar-localizacao')) {
        throw new Error(
          `Este Inquilino tem Anexos com Localizacao no Destino Remoto. Recriar apagaria o Acervo e os arquivos locais, ` +
            'e a midia que so existe no remoto ficaria orfa, sem nada que a reivindique. ' +
            'Se e isso mesmo, repita com --descartar-localizacao: a base da Localizacao e descartada junto ' +
            '(os arquivos no remoto NAO sao apagados pelo malote). Com o Servico de Armazenamento parado.',
        );
      }
      if (existeBaseDaLocalizacao) {
        const vivo = servicoDeArmazenamentoVivo(ambiente.estado);
        if (vivo !== undefined) {
          throw new Error(`O Servico de Armazenamento esta no ar (pid ${vivo}): pare-o antes de recriar (a base da Localizacao dele e descartada junto).`);
        }
      }

      if (!temBandeira(argumentos, 'confirmo')) {
        escrever(
          'Recriar apaga o Acervo deste Inquilino por inteiro, e tambem os arquivos ' +
            'de Anexo dele sob o Destino de Midia. O material e a fonte: reimporte depois. ' +
            'Repita o comando com --confirmo para executar.',
        );
        return 2;
      }

      // A trilha do Acervo mora DENTRO do Acervo e vai junto. Dizer ANTES de
      // agir: a linha impressa depois chega quando o dado ja se foi.
      escrever('A trilha de auditoria deste Acervo sera apagada junto — ela mora dentro dele.');

      // A Operacao vai no REGISTRO, que sobrevive ao ato. No Acervo ela seria
      // apagada pelo proprio comando que a escreveu. Gravada ANTES de apagar:
      // se apagar falhar, fica registrada a tentativa — que foi o que houve.
      emOperacao(
        registro,
        { natureza: 'recriar-acervo', reversibilidade: 'irreversivel', inquilinoId: inquilino },
        (op) => {
          op.valor({
            tabela: 'acervos',
            chave: inquilino,
            campo: 'recriado',
            antes: null,
            depois: new Date().toISOString(),
          });
          // O mapa dos arquivos no remoto vai embora: a Operacao diz que existiu e quanto, para o remoto nao ficar orfao em silencio.
          if (existeBaseDaLocalizacao) {
            op.valor({
              tabela: 'localizacoes',
              chave: inquilino,
              campo: 'descartada',
              antes: localizacaoDoRecriar.ilegivel ? 'ilegivel' : `${localizacaoDoRecriar.enviados} Anexos com Localizacao`,
              depois: null,
            });
          }
        },
      );

      recriarAcervo(join(ambiente.dados, 'acervos'), inquilino, {
        ...(destinoDoRecriar !== undefined ? { destino: destinoDoRecriar.endereco } : {}),
      });
      if (existeBaseDaLocalizacao) {
        descartarLocalizacao(ambiente.estado, inquilino);
        escrever('A base da Localizacao deste Inquilino foi descartada; os arquivos no Destino Remoto continuam la.');
      }
      escrever(`Acervo do Inquilino ${inquilino} recriado. Reimporte o material.`);
      if (destinoDoRecriar !== undefined) {
        escrever('Os arquivos de Anexo deste Inquilino tambem foram apagados.');
      }
      return 0;
    }

    if (grupo === 'operacao') {
      autorizarAdministracao(registro, chave, identidade);
      const inquilino = opcao(argumentos, 'inquilino');
      if (inquilino === undefined) throw new Error('Informe --inquilino.');

      // As DUAS bases, somente-leitura, numa linha do tempo so. O Acervo traz a
      // identidade; o Registro traz a configuracao DESTE Inquilino. Operacao de
      // instalacao — sem Inquilino — nao entra: nao e deste Inquilino.
      const lerTrilhas = <T>(usar: (a: Acervo, g: Registro) => T): T => {
        const a = abrirAcervoSomenteLeitura(join(ambiente.dados, 'acervos'), inquilino);
        const g = abrirRegistroSomenteLeitura(ambiente.dados);
        try {
          return usar(a, g);
        } finally {
          a.fechar();
          g.fechar();
        }
      };

      if (sub === 'listar') {
        const linhaDoTempo = lerTrilhas((a, g) =>
          [
            ...listarOperacoes(a, { limite: 500 }),
            ...listarOperacoes(g, { inquilinoId: inquilino, limite: 500 }),
          ].sort((x, y) => (x.ocorridaEm < y.ocorridaEm ? 1 : -1)),
        );
        if (linhaDoTempo.length === 0) escrever('Nenhuma Operacao registrada.');
        for (const o of linhaDoTempo.slice(0, 50)) {
          const marca = o.desfeitaPor === null ? '' : '  (desfeita)';
          escrever(
            `${o.ocorridaEm}  ${o.natureza}  ${quemOrdenou(o.ator)}  ` +
              `${o.linhas} linha(s)  ${o.id}${marca}`,
          );
        }
        return 0;
      }

      if (acao === undefined || acao.startsWith('--')) {
        throw new Error('Informe o identificador da Operacao.');
      }

      // Procura nas duas bases: o identificador nao diz de qual ele e.
      const vista = lerTrilhas((a, g) => lerOperacao(a, acao) ?? lerOperacao(g, acao));
      if (vista === null) {
        escrever(`Operacao desconhecida neste Inquilino: ${acao}`);
        return 2;
      }

      if (sub === 'ver') {
        escrever(`${vista.natureza}  ${vista.ocorridaEm}  (${vista.reversibilidade})`);
        escrever(`  por ordem de: ${quemOrdenou(vista.ator)}`);
        if (vista.desfeitaPor !== null) escrever(`  desfeita pela Operacao ${vista.desfeitaPor}`);
        for (const l of vista.efeito) {
          if (l.natureza === 'referencia') escrever(`  -> ${l.tabela} ${l.chave}`);
          else {
            escrever(
              `  ${l.tabela}.${l.campo}  ${l.antes ?? '(vazio)'} -> ${l.depois ?? '(vazio)'}`,
            );
          }
        }
        return 0;
      }

      if (sub === 'desfazer') {
        // ENSAIO E O PADRAO, e a recusa aparece AQUI — diz-la depois seria
        // informar quando ja nao adianta.
        if (!(temBandeira(argumentos, 'com-efeito') && temBandeira(argumentos, 'confirmo'))) {
          escrever(`${vista.natureza}  ${vista.efeito.length} linha(s) de efeito`);
          try {
            conferirSeDesfazivel(vista);
            escrever('Desfazer reverteria estas linhas.');
          } catch (erro) {
            escrever(erro instanceof Error ? erro.message : String(erro));
          }
          escrever('Nada foi escrito. Repita com --com-efeito --confirmo.');
          return 0;
        }

        const acervo = acervoDoInquilino(registro, ambiente.dados, inquilino);
        try {
          const r = desfazerOperacao(acervo, acao);
          escrever(`Operacao ${r.operacaoId} desfeita pela Operacao ${r.desfazerId}.`);
          escrever(`  ${r.desfeitos} linha(s) revertida(s), ${r.recusados.length} recusada(s)`);
          // Agrupado por CAUSA, nunca linha a linha: um lote real recusa
          // centenas de itens pelo mesmo motivo, e 922 linhas iguais na tela
          // escondem a informacao em vez de darem. Mesmo precedente do
          // relatorio de aplicacao em lote.
          const porCausa = new Map<string, number>();
          for (const rec of r.recusados) {
            porCausa.set(rec.causa, (porCausa.get(rec.causa) ?? 0) + 1);
          }
          for (const [causa, quantas] of porCausa) escrever(`  ${quantas}x  ${causa}`);
          return 0;
        } finally {
          acervo.fechar();
        }
      }

      escrever('Uso: malote operacao listar|ver <id>|desfazer <id> --inquilino <id>');
      return 2;
    }

    escrever(`Comando desconhecido: ${argumentos.join(' ')}`);
    escrever(AJUDA);
    return 2;
  } catch (causa) {
    escrever((causa as Error).message);
    return 1;
  } finally {
    registro.fechar();
  }
}

/**
 * A versao publicada, lida do manifesto.
 *
 * Do MANIFESTO e nao de uma constante: numero repetido em dois lugares diverge
 * em silencio, e o dia em que divergir sera justamente quando alguem de fora
 * perguntar que versao esta rodando. O caminho relativo vale da fonte
 * (`src/cli/`) e do build (`dist/cli/`) — os dois estao a dois niveis da raiz.
 */
export function versaoDoProduto(): string {
  const manifesto = JSON.parse(
    readFileSync(new URL('../../package.json', import.meta.url), 'utf8'),
  ) as { version?: string };
  const versao = manifesto.version;
  if (versao === undefined) throw new Error('o manifesto nao declara `version`');
  return versao;
}

if (ehPontoDeEntrada(import.meta, process.argv[1])) {
  const argumentos = process.argv.slice(2);
  const ambiente: Ambiente = {
    dados: raizDeDados(process.env),
    estado: raizDeEstado(process.env),
    ...(process.env['MALOTE_SERVIDOR'] !== undefined
      ? { servidor: process.env['MALOTE_SERVIDOR'] }
      : {}),
    ...(process.env['MALOTE_CHAVE_DE_ACESSO'] !== undefined
      ? { chave: process.env['MALOTE_CHAVE_DE_ACESSO'] }
      : {}),
    escrever: (texto) => console.log(texto),
    erro: (texto) => console.error(texto),
  };
  // O ouvinte e o unico comando assincrono: ele nao termina sozinho. Despacha-lo
  // aqui e o que permite `executar()` continuar sincrona, do jeito que os testes
  // e todos os outros comandos a usam.
  if (argumentos[0] === 'ouvir') {
    void ouvir(argumentos, ambiente).then(encerrar);
  } else if (argumentos[0] === 'servir') {
    void servir(argumentos, ambiente).then(encerrar);
  } else if (argumentos[0] === 'armazenamento') {
    // Processo proprio, como `servir` e `ouvir`: o Servico de Armazenamento nao termina sozinho.
    void armazenamento(argumentos, ambiente).then(encerrar);
  } else if (ehReprocessarQueGravaEdicao(argumentos)) {
    // #1246: os dois reprocessos gravam edicao, e o decodificador do portao e assincrono. Carregado antes de despachar,
    // para `executar()` continuar sincrona.
    void executarReprocessar(argumentos, ambiente).then(encerrar);
  } else if (argumentos[0] === 'midia' && argumentos[1] === 'reprocessar') {
    // #1084: baixar midia de novo e I/O de rede — mesmo motivo do ouvir,
    // despachado ANTES de `executar()` para poder `await`.
    void executarMidiaReprocessar(argumentos, ambiente).then(encerrar);
  } else if (argumentos[0] === 'enviar' && ambiente.servidor !== undefined) {
    // Modo REDE para o Envio (ciclo 28): a variavel de ambiente liga o modo, e `--servidor`
    // so troca a URL — a mesma precedencia das consultas. `enviar` NAO esta em
    // COMANDOS_DE_REDE (a allowlist de LEITURA): e uma escrita, com despacho proprio.
    void executarEnviarRede(argumentos, {
      servidor: opcao(argumentos, 'servidor') ?? ambiente.servidor,
      chave: ambiente.chave,
      env: process.env,
      escrever: (t) => console.log(t),
    }).then(encerrar);
  } else if (argumentos[0] === 'envio' && argumentos[1] === 'estado' && ambiente.servidor !== undefined) {
    // Ciclo 29: `envio estado` consulta por rede. NAO entra em COMANDOS_DE_REDE (a allowlist de
    // leitura nao tem `--chave-em`), e `envio reprocessar` segue no executor local, que recusa
    // com o servidor declarado.
    void executarEnvioEstadoRede(argumentos, {
      servidor: opcao(argumentos, 'servidor') ?? ambiente.servidor,
      chave: ambiente.chave,
      env: process.env,
      escrever: (t) => console.log(t),
    }).then(encerrar);
  } else if (argumentos[0] === 'exportar' && ambiente.servidor !== undefined) {
    // Ciclo 31: `exportar` por REDE e um laco de paginas, assincrono, e grava arquivo — NAO e uma leitura de
    // COMANDOS_DE_REDE. Dados na saida padrao, erro e diagnostico na saida de erro.
    void executarExportarRede(argumentos, {
      servidor: opcao(argumentos, 'servidor') ?? ambiente.servidor,
      chave: ambiente.chave,
      escrever: (t) => console.log(t),
      erro: (t) => console.error(t),
      aguardarEscoamento: () => esperarEscoamento(process.stdout),
    }).then(encerrar);
  } else if (COMANDOS_DE_REDE.has(argumentos[0] ?? '') && ambiente.servidor !== undefined) {
    // Modo REDE: a consulta e async (HTTP), e o executar e sincrono — mesmo
    // padrao do ouvir. A chave e a identidade; sem ela, recusa com o contrato
    // do cliente.
    const chave = ambiente.chave;
    if (chave === undefined) {
      console.log('Informe MALOTE_CHAVE_DE_ACESSO: a Chave de Acesso e a identidade da consulta por rede.');
      encerrar(2);
    } else {
      void executarConsultaRede(argumentos, {
        servidor: opcao(argumentos, 'servidor') ?? (ambiente.servidor as string),
        chave,
        escrever: (t) => console.log(t),
        erro: (t) => console.error(t),
      }).then(encerrar);
    }
  } else {
    encerrar(executar(argumentos, ambiente));
  }
}
