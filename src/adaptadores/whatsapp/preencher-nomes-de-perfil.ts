import type { Acervo } from '../../nucleo/acervo.js';
import { emOperacao } from '../../nucleo/trilha.js';
import type { PrecedenciaDeNome } from '../../registro/precedencia-de-nome.js';
import { dominioDaConta, lerMaterial } from './material.js';
import { aplicarNomesDePerfil, type ContagemDeNomesDePerfil } from './nomes-de-perfil.js';

export interface OpcoesDoPreenchimento {
  /** `pessoal` ou `business`: o domínio do backup de onde se lê. */
  conta: string;
  comEfeito: boolean;
  /** Para prever o nome mostrado no ensaio. */
  precedencia: PrecedenciaDeNome;
  /** Sobrepõe o instante do Material (cópia que não preservou a data de modificação). ISO. */
  instante?: string;
}

export interface RelatorioDoPreenchimento extends ContagemDeNomesDePerfil {
  comEfeito: boolean;
  /** Nulo no ensaio. */
  operacaoId: string | null;
  /** O instante com que as Atribuições nascem (ou nasceriam). */
  instante: string;
}

/**
 * Lê os nomes de perfil de um Material (backup de iPhone) e os aplica ao Acervo, em ensaio ou dentro de UMA Operação
 * declarada `irreversivel`, sem linhas de efeito e sem transação única (retomável): o produto declara que nome não se
 * apaga, e a volta é restaurar a cópia do Acervo feita antes (a recusa do `desfazer` diz isso). Nunca cria Pessoa,
 * Identificador, Conversa, Participação nem par.
 */
export function preencherNomesDePerfil(
  acervo: Acervo,
  raizDoBackup: string,
  opcoes: OpcoesDoPreenchimento,
): RelatorioDoPreenchimento {
  const material = lerMaterial(raizDoBackup, dominioDaConta(opcoes.conta));
  try {
    const instante = opcoes.instante ?? material.instanteDoMaterial;
    if (!opcoes.comEfeito) {
      const contagem = aplicarNomesDePerfil(acervo, material.nomesDePerfil, {
        instante,
        comEfeito: false,
        precedencia: opcoes.precedencia,
      });
      return { ...contagem, comEfeito: false, operacaoId: null, instante };
    }
    let operacaoId = '';
    const contagem = emOperacao(
      acervo,
      // `emTransacao: false`, como a importação: o preenchimento é retomável (a segunda execução grava só o que falta), e
      // uma transação única de ~23 mil nomes passa dos 5 s que o ouvinte espera pelo Acervo (medido pelo revisor: 3,7 s
      // num Acervo quase vazio), derramando o lote dele com a mídia `nunca-obtido`.
      { natureza: 'preencher-nomes-de-perfil', reversibilidade: 'irreversivel', registraEfeito: false, emTransacao: false },
      (op) => {
        operacaoId = op.id;
        return aplicarNomesDePerfil(acervo, material.nomesDePerfil, {
          instante,
          comEfeito: true,
          precedencia: opcoes.precedencia,
        });
      },
    );
    return { ...contagem, comEfeito: true, operacaoId, instante };
  } finally {
    material.fechar();
  }
}
