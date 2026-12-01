// src/adaptadores/whatsapp/versao-do-cliente.ts

/**
 * A versao do cliente do WhatsApp Web que o ouvinte anuncia no login (#1636).
 *
 * A plataforma aposenta versoes antigas do cliente e recusa o login delas com o codigo 405 (`Connection Failure`), sessao
 * ja pareada incluida. A biblioteca anuncia, por padrao, uma constante embutida no pacote, que fica velha sem aviso: em
 * 01/12/2026 a que o malote anunciava passou a ser recusada, e o ouvinte ficou conectando e caindo, sem receber nada,
 * com o processo "no ar". Medido sem conta nenhuma, na mesma rede: a constante recebe 405 e a versao viva recebe o QR.
 *
 * Este modulo decide QUAL versao anunciar. Ele nao importa a biblioteca (so `conexao.ts` a importa): recebe a funcao de
 * busca dela, que e opcional, e escolhe entre a versao viva e a constante.
 *
 * Regras:
 * - A resposta da biblioteca a uma busca que FALHOU nao e um erro: e `{ version: <a constante embutida>, isLatest: false,
 *   error }`. So `isLatest === true` sem `error` e versao viva; o resto nao vira versao, ou anunciariamos de novo a
 *   versao recusada achando que e a viva.
 * - Uma versao viva ja obtida nunca regride: a busca seguinte que falha a mantem. A constante da biblioteca so vale na
 *   subida, antes de qualquer versao boa, e a falha e dita no log.
 * - Busca lenta ou pendurada nao segura ninguem alem do prazo.
 * - Excecao da busca ou do log nunca escapa: a versao e observacao do login, e o ouvinte sobe sem ela como sempre subiu.
 */

export type VersaoDoCliente = readonly [number, number, number];

/** O que a biblioteca devolve de `fetchLatestWaWebVersion`. */
export interface RespostaDaVersao {
  version: number[];
  isLatest?: boolean;
  error?: unknown;
}

/** `timeout` e o limite do transporte HTTP da biblioteca (axios), em ms. */
export type BuscaDaVersao = (opcoes: { timeout: number }) => Promise<RespostaDaVersao>;

export interface ResolvedorDeVersao {
  /** A ultima versao viva boa, ou `undefined` (a biblioteca usa a constante dela). SINCRONO: quem cria o socket e sincrono. */
  atual: () => VersaoDoCliente | undefined;
  /** Busca de novo. Nunca lanca e nunca espera alem do prazo. Duas chamadas simultaneas fazem uma busca so. */
  renovar: () => Promise<void>;
}

/** Acima disto a busca nao vale a espera: o ouvinte sobe sem a versao viva e tenta de novo na proxima queda. */
const PRAZO_PADRAO_MS = 8_000;

const formatar = (v: VersaoDoCliente): string => v.join('.');

function comoVersao(resposta: RespostaDaVersao | undefined): VersaoDoCliente | undefined {
  if (resposta === undefined || resposta === null) return undefined;
  if (resposta.isLatest !== true || resposta.error !== undefined) return undefined;
  const v = resposta.version;
  if (!Array.isArray(v) || v.length !== 3) return undefined;
  if (!v.every((n) => typeof n === 'number' && Number.isInteger(n) && n > 0)) return undefined;
  return [v[0]!, v[1]!, v[2]!];
}

/** Uma frase curta da causa, sem o objeto inteiro do erro. */
function descrever(erro: unknown): string {
  const e = erro as { code?: unknown; message?: unknown } | null | undefined;
  const texto = typeof e?.code === 'string' ? e.code : typeof e?.message === 'string' ? e.message : String(erro);
  return texto.slice(0, 80);
}

export function criarResolvedorDeVersao(opcoes: {
  buscar: BuscaDaVersao | undefined;
  registrar: (linha: string) => void;
  prazoMs?: number;
}): ResolvedorDeVersao {
  const { buscar } = opcoes;
  const prazoMs = opcoes.prazoMs ?? PRAZO_PADRAO_MS;
  let atual: VersaoDoCliente | undefined;
  let emVoo: Promise<void> | undefined;
  // A falha ja foi dita desde a ultima busca boa? Na queda repetida (a religacao a cada 5 min) o log nao se repete.
  let falhaDita = false;

  const dizer = (linha: string): void => {
    try {
      opcoes.registrar(linha);
    } catch {
      // Dizer e observacao: nunca custa a versao nem a Conexao.
    }
  };

  const buscarUma = async (): Promise<void> => {
    if (buscar === undefined) return;
    let resposta: RespostaDaVersao | undefined;
    let motivo = '';
    let relogio: NodeJS.Timeout | undefined;
    try {
      const passou = new Promise<'prazo'>((resolver) => {
        relogio = setTimeout(() => resolver('prazo'), prazoMs);
      });
      const venceu = await Promise.race([buscar({ timeout: prazoMs }), passou]);
      if (venceu === 'prazo') motivo = 'passou do prazo';
      else resposta = venceu;
    } catch (erro) {
      motivo = descrever(erro);
    } finally {
      if (relogio !== undefined) clearTimeout(relogio);
    }

    const versao = comoVersao(resposta);
    if (versao !== undefined) {
      if (atual === undefined || formatar(atual) !== formatar(versao)) {
        dizer(`[versao] cliente do WhatsApp ${formatar(versao)} (viva).`);
      }
      atual = versao;
      falhaDita = false;
      return;
    }
    if (falhaDita) return;
    falhaDita = true;
    if (motivo === '') motivo = resposta?.error !== undefined ? descrever(resposta.error) : 'a biblioteca devolveu a versao embutida';
    dizer(
      `[versao] nao consegui a versao viva do cliente (${motivo}); ${
        atual === undefined ? 'uso a da biblioteca' : `mantenho ${formatar(atual)}`
      }.`,
    );
  };

  return {
    atual: () => atual,
    renovar: () => {
      emVoo ??= buscarUma().finally(() => {
        emVoo = undefined;
      });
      return emVoo;
    },
  };
}
