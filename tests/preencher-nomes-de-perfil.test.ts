import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Acervo } from '../src/nucleo/acervo.js';
import { cenario } from './ajuda/acervo.js';
import { backupFalso, paraCoreData } from './ajuda/material-falso.js';
import { registrarIdentificadorDeWhatsapp } from '../src/adaptadores/whatsapp/endereco-de-whatsapp.js';
import { preencherNomesDePerfil } from '../src/adaptadores/whatsapp/preencher-nomes-de-perfil.js';
import { desfazerOperacao, OperacaoIrreversivelError } from '../src/nucleo/desfazer.js';
import { nomesDoIdentificador } from '../src/nucleo/identidade.js';

const PRECEDENCIA = { porOrigem: { whatsapp: 100 }, catalogoPreferido: null };
const BACKUP = {
  conversas: [{ pk: 1, endereco: '5565911110000@s.whatsapp.net', nome: 'X', tipoDeSessao: 0 }],
  mensagens: [{ stanzaId: 'm1', chatSessionPk: 1, texto: 'ola', dataCoreData: paraCoreData('2021-06-15T10:00:00Z') }],
  nomesDePerfil: [
    { endereco: '5565900000031@s.whatsapp.net', nome: 'Pessoa P' },
    { endereco: '5565900000032@s.whatsapp.net', nome: 'Pessoa Q' },
    { endereco: '5565900000098@s.whatsapp.net', nome: 'Fora do Acervo' },
  ],
  instanteDoBackup: '2026-09-05T10:00:00.000Z',
};

function comAcervo(fn: (acervo: Acervo, raiz: string) => void): void {
  const c = cenario();
  const b = backupFalso(BACKUP);
  try {
    const { acervo } = c.novoInquilino('Titular');
    for (const v of ['5565900000031@s.whatsapp.net', '5565900000032@s.whatsapp.net']) {
      assert.ok(registrarIdentificadorDeWhatsapp(acervo, v));
    }
    fn(acervo, b.raiz);
  } finally {
    b.limpar();
    c.limpar();
  }
}

test('ensaio relata sem gravar: criadas, sem nome antes, desconhecidos e o instante do Material', () => {
  comAcervo((acervo, raiz) => {
    const r = preencherNomesDePerfil(acervo, raiz, { conta: 'pessoal', comEfeito: false, precedencia: PRECEDENCIA });
    assert.equal(r.comEfeito, false);
    assert.equal(r.operacaoId, null);
    assert.equal(r.criadas, 2);
    assert.equal(r.semNomeAntes, 2);
    assert.equal(r.enderecosDesconhecidos, 1);
    assert.equal(r.conhecidos, 2);
    assert.equal(r.instante, '2026-09-05T10:00:00.000Z');
    assert.equal((acervo.db.prepare('SELECT COUNT(*) AS n FROM atribuicoes_de_nome').get() as { n: number }).n, 0);
  });
});

test('o instante informado sobrepõe o do Material', () => {
  comAcervo((acervo, raiz) => {
    const r = preencherNomesDePerfil(acervo, raiz, {
      conta: 'pessoal',
      comEfeito: false,
      precedencia: PRECEDENCIA,
      instante: '2026-04-27T13:03:00.000Z',
    });
    assert.equal(r.instante, '2026-04-27T13:03:00.000Z');
  });
});

test('com efeito grava dentro de UMA Operação irreversível, e a segunda execução grava zero', () => {
  comAcervo((acervo, raiz) => {
    const opcoes = { conta: 'pessoal', comEfeito: true, precedencia: PRECEDENCIA } as const;
    const r = preencherNomesDePerfil(acervo, raiz, opcoes);
    assert.equal(r.criadas, 2);
    assert.ok(r.operacaoId);
    const op = acervo.db
      .prepare('SELECT natureza, reversibilidade FROM operacoes WHERE id = ?')
      .get(r.operacaoId) as { natureza: string; reversibilidade: string };
    assert.deepEqual(op, { natureza: 'preencher-nomes-de-perfil', reversibilidade: 'irreversivel' });
    const outras = acervo.db
      .prepare("SELECT COUNT(*) AS n FROM operacoes WHERE natureza = 'registrar-nome'")
      .get() as { n: number };
    assert.equal(outras.n, 0, 'cada nome NAO abre uma Operação própria: a reentrância junta tudo na do preenchimento');
    const efeitos = acervo.db
      .prepare('SELECT COUNT(*) AS n FROM linhas_de_efeito WHERE operacao_id = ?')
      .get(r.operacaoId) as { n: number };
    assert.equal(efeitos.n, 0, 'registraEfeito: false: nenhuma linha de efeito (o mutante que o tira morre aqui)');
    const segunda = preencherNomesDePerfil(acervo, raiz, opcoes);
    assert.equal(segunda.criadas, 0);
    assert.equal(segunda.jaExistiam, 2);
  });
});

test('o desfazer do preenchimento é recusado com a causa dita (a volta é restaurar a cópia)', () => {
  comAcervo((acervo, raiz) => {
    const r = preencherNomesDePerfil(acervo, raiz, { conta: 'pessoal', comEfeito: true, precedencia: PRECEDENCIA });
    assert.throws(
      () => desfazerOperacao(acervo, r.operacaoId as string),
      (erro: unknown) => erro instanceof OperacaoIrreversivelError && /copia/i.test(String(erro.message)),
    );
    const id = (acervo.db.prepare('SELECT id FROM identificadores LIMIT 1').get() as { id: string }).id;
    assert.equal(nomesDoIdentificador(acervo, id).length, 1, 'nada foi apagado');
  });
});

test('conta desconhecida é erro dito, não silêncio', () => {
  comAcervo((acervo, raiz) => {
    assert.throws(
      () => preencherNomesDePerfil(acervo, raiz, { conta: 'inexistente', comEfeito: false, precedencia: PRECEDENCIA }),
      /Conta desconhecida/,
    );
  });
});
