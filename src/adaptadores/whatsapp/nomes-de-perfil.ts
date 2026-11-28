import type { Acervo } from '../../nucleo/acervo.js';
import { chaveDeNome } from '../../nucleo/chave-de-nome.js';
import {
  nomeEscolhido,
  nomesDoIdentificador,
  registrarNome,
  type NomeAtribuido,
} from '../../nucleo/identidade.js';
import { identificadorDoEndereco } from '../../nucleo/uniao-de-conversas.js';
import type { PrecedenciaDeNome } from '../../registro/precedencia-de-nome.js';
import { ehEnderecoDeWhatsapp } from './endereco-de-whatsapp.js';
import { nomeRepeteONumeroBrasileiro } from './nome-repete-numero-br.js';
import { decidirEnderecoDeWhatsapp } from './resolver-celular.js';
import type { NomeDePerfilDoMaterial } from './material.js';

/**
 * O que a aplicação dos nomes de perfil contou. Todas são contagens de NOMES do Material, e só `criadas`, `semNomeAntes`
 * e `mudamDeNome` dizem o que o Acervo ganha. Nunca nome, nunca endereço: o relatório é só número.
 */
export interface ContagemDeNomesDePerfil {
  candidatos: number;
  /** Vazio ou só espaço: recusado e contado. */
  vazios: number;
  /** O nome repete o próprio número (também com o nono dígito): recusado e contado. */
  repetemONumero: number;
  /** O endereço não é de pessoa, ou o Acervo não o conhece nem por par: fica de fora e é contado. */
  enderecosDesconhecidos: number;
  /** Nomes cujo endereço o Acervo resolveu para um Identificador existente. Base da proporção reconhecida (critério 10). */
  conhecidos: number;
  /** Um caractere ou só marca invisível: GRAVADO (a agenda o vence) e contado para o Titular ver a quantidade. */
  curtos: number;
  /** O Identificador já tem esta Atribuição (a gêmea): nada é escrito. */
  jaExistiam: number;
  /** Atribuições criadas (no ensaio, as que seriam criadas). */
  criadas: number;
  /** Identificadores sem nenhuma Atribuição pendurada NELES que passam a ter (a Pessoa ligada pode já ter nome). */
  semNomeAntes: number;
  /** Identificadores cujo nome mostrado muda, pela precedência informada. Zero sem precedência. */
  mudamDeNome: number;
}

export interface OpcoesDeNomesDePerfil {
  /** O instante do Material (ISO): a Atribuição nasce com ele, nunca com o de agora. */
  instante: string;
  comEfeito: boolean;
  /** Para prever o nome mostrado. Ausente, `mudamDeNome` fica em zero. */
  precedencia?: PrecedenciaDeNome;
}

function contagemVazia(): ContagemDeNomesDePerfil {
  return {
    candidatos: 0,
    vazios: 0,
    repetemONumero: 0,
    enderecosDesconhecidos: 0,
    conhecidos: 0,
    curtos: 0,
    jaExistiam: 0,
    criadas: 0,
    semNomeAntes: 0,
    mudamDeNome: 0,
  };
}

/** Só endereço de PESSOA (número ou opaco): `ehEnderecoDeWhatsapp` aceita também o assistente automático (`@bot`). */
const ENDERECO_DE_PESSOA = /@(s\.whatsapp\.net|lid)$/;

/**
 * O Identificador do endereço que o Material traz, SEM escrever: o valor cru primeiro; depois a forma que o Acervo usaria
 * (o par do nono dígito e o par do opaco que já existem), lida sem aprender nada. Nunca cria Identificador. Quando as duas
 * formas existem como Identificador, o cru vence: o nome de cada forma vai ao seu Identificador, sem inferir um do outro.
 */
function acharIdentificador(acervo: Acervo, endereco: string): string | null {
  const cru = identificadorDoEndereco(acervo, 'whatsapp', endereco);
  if (cru !== null) return cru.id;
  const { usado } = decidirEnderecoDeWhatsapp(acervo, endereco);
  if (usado === endereco) return null;
  return identificadorDoEndereco(acervo, 'whatsapp', usado)?.id ?? null;
}

/**
 * Grava (ou, em ensaio, só conta) os nomes de perfil de um Material como Atribuição de Nome `terceiro` nos Identificadores
 * que o Acervo JÁ conhece. Nunca cria Pessoa, Identificador, Conversa, Participação nem par. Só CRIA Atribuição: a que já
 * existe (a gêmea, inclusive a que o ouvinte gravou) não tem autoridade subida nem último avistamento reavançado.
 *
 * A Atribuição nasce com `opcoes.instante`: o histórico de nomes decide por instante de criação, e com o instante de agora
 * o nome do backup venceria o push name que o ouvinte viu depois dele.
 *
 * Quem a chama dentro de uma Operação (a importação e o comando de estoque) herda a Operação: `registrarNome` junta-se à
 * aberta, e com `registraEfeito: false` nenhuma linha de efeito é gravada.
 */
export function aplicarNomesDePerfil(
  acervo: Acervo,
  nomes: readonly NomeDePerfilDoMaterial[],
  opcoes: OpcoesDeNomesDePerfil,
): ContagemDeNomesDePerfil {
  const c = contagemVazia();
  // No ENSAIO nada é gravado, então duas linhas do Material que casam com o MESMO Identificador (as duas formas do celular com
  // uma só no Acervo, ou o opaco sem Identificador e com par) contariam duas criações, e o efeito criaria uma e contaria a outra
  // como já existente (medido pelo revisor, 28/11/2026). O mapa faz o ensaio enxergar o que ele mesmo "criaria".
  const doEnsaio = new Map<string, NomeAtribuido[]>();
  for (const { endereco, nome } of nomes) {
    c.candidatos += 1;
    if (nome.trim() === '') {
      c.vazios += 1;
      continue;
    }
    if (!ehEnderecoDeWhatsapp(endereco) || !ENDERECO_DE_PESSOA.test(endereco)) {
      c.enderecosDesconhecidos += 1;
      continue;
    }
    if (nomeRepeteONumeroBrasileiro(nome, endereco)) {
      c.repetemONumero += 1;
      continue;
    }
    const identificadorId = acharIdentificador(acervo, endereco);
    if (identificadorId === null) {
      c.enderecosDesconhecidos += 1;
      continue;
    }
    c.conhecidos += 1;
    // A mesma regra de marca invisível do núcleo (escapes, sem caractere literal na fonte).
    if ([...chaveDeNome(nome).trim()].length <= 1) c.curtos += 1;

    const existentes = [...nomesDoIdentificador(acervo, identificadorId), ...(doEnsaio.get(identificadorId) ?? [])];
    const chave = chaveDeNome(nome);
    if (existentes.some((e) => e.origem === 'whatsapp' && e.configuracaoId === null && chaveDeNome(e.nome) === chave)) {
      c.jaExistiam += 1;
      continue;
    }

    c.criadas += 1;
    if (existentes.length === 0) c.semNomeAntes += 1;
    const nova: NomeAtribuido = {
      origem: 'whatsapp',
      nome,
      atribuidoEm: opcoes.instante,
      autoridade: 'terceiro',
      configuracaoId: null,
      ancora: 'identificador',
    };
    if (!opcoes.comEfeito) doEnsaio.set(identificadorId, [...(doEnsaio.get(identificadorId) ?? []), nova]);
    if (opcoes.precedencia !== undefined && existentes.length > 0) {
      // O histórico real vem por instante de criação decrescente; a nova entra na posição que o instante dela manda.
      const depois = [...existentes, nova].sort((a, b) =>
        a.atribuidoEm < b.atribuidoEm ? 1 : a.atribuidoEm > b.atribuidoEm ? -1 : 0,
      );
      if (nomeEscolhido(existentes, opcoes.precedencia)?.nome !== nomeEscolhido(depois, opcoes.precedencia)?.nome) {
        c.mudamDeNome += 1;
      }
    }
    if (opcoes.comEfeito) {
      registrarNome(acervo, {
        identificadorId,
        origem: 'whatsapp',
        nome,
        atribuidoEm: opcoes.instante,
        autoridade: 'terceiro',
      });
    }
  }
  return c;
}
