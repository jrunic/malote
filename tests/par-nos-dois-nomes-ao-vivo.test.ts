import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cenario } from './ajuda/acervo.js';
import { type Acervo } from '../src/nucleo/acervo.js';
import { CFG_WHATSAPP } from './ajuda/configuracao.js';
import { receberEvento, type ChaveRecebida, type MensagemRecebida } from '../src/adaptadores/whatsapp/ao-vivo.js';

/**
 * O par aprendido ao vivo nos DOIS nomes do campo (#1641): `senderPn`/`participantPn` (6.7.24) e `remoteJidAlt`/
 * `participantAlt` (7.x). Tudo sintetico. O formato novo segue o que o decodificador da 7.0.0 monta (chave com a outra
 * forma e o modo de enderecamento); a espiga confirma no trafego real.
 */

const AGORA = Date.parse('2026-12-02T12:00:00Z');
const QUANDO = Math.floor(AGORA / 1000);
const OPCOES = { origemDaChegada: 'ao-vivo' as const, agora: AGORA, configuracao: CFG_WHATSAPP };
const OPACO = '200000000000001@lid';
const OUTRO_OPACO = '200000000000002@lid';

const TEL = '5565988887777@s.whatsapp.net';
const OUTRO_TEL = '5565911110002@s.whatsapp.net';
const PROPRIA = '5565911110000@s.whatsapp.net';
const GRUPO = '120363000000000001@g.us';

function comAcervo(corpo: (acervo: Acervo) => void): void {
  const c = cenario();
  try {
    corpo(c.novoInquilino('Teste').acervo);
  } finally {
    c.limpar();
  }
}

function direta(id: string, chave: Partial<ChaveRecebida> = {}): MensagemRecebida {
  return {
    key: { remoteJid: OPACO, id, fromMe: false, ...chave },
    messageTimestamp: QUANDO,
    pushName: 'Contato de Teste',
    message: { conversation: 'texto sintetico' },
  };
}

function coletiva(id: string, chave: Partial<ChaveRecebida> = {}): MensagemRecebida {
  return {
    key: { remoteJid: GRUPO, id, fromMe: false, participant: OPACO, ...chave },
    messageTimestamp: QUANDO,
    pushName: 'Autor de Teste',
    message: { conversation: 'texto sintetico' },
  };
}

const pares = (acervo: Acervo): Array<{ alternativo: string; canonico: string }> =>
  acervo.db
    .prepare('SELECT alternativo, canonico FROM correspondencias_de_endereco WHERE alternativo LIKE ? ORDER BY alternativo')
    .all('%@lid') as Array<{ alternativo: string; canonico: string }>;

test('direta: o nome novo aprende o MESMO par que o antigo, e conta na crua e na utilizavel', () => {
  comAcervo((a1) => {
    const r1 = receberEvento(a1, [direta('M1', { senderPn: TEL })], OPCOES);
    comAcervo((a2) => {
      const r2 = receberEvento(a2, [direta('M1', { remoteJidAlt: TEL })], OPCOES);
      assert.deepEqual(pares(a2), pares(a1));
      assert.deepEqual(pares(a2), [{ alternativo: OPACO, canonico: TEL }]);
      assert.deepEqual(r2.correspondencia, r1.correspondencia);
      assert.deepEqual(r2.parUtilizavel, { coletiva: 0, direta: 1 });
    });
  });
});

test('direta: a outra forma OPACA com o principal tambem opaco: a crua a conta (o campo veio) e a utilizavel NAO', () => {
  comAcervo((acervo) => {
    const r = receberEvento(acervo, [direta('M1', { remoteJidAlt: OUTRO_OPACO })], OPCOES);
    assert.deepEqual(pares(acervo), []);
    assert.equal(r.correspondencia.diretaOpaca, 1);
    assert.equal(r.correspondencia.diretaComPar, 1, 'a crua e presenca do campo, valesse ou nao');
    assert.deepEqual(r.parUtilizavel, { coletiva: 0, direta: 0 });
  });
});

test('direta: o principal em telefone com a outra forma opaca nao entra em nenhuma contagem', () => {
  comAcervo((acervo) => {
    const r = receberEvento(acervo, [direta('M1', { remoteJid: OUTRO_TEL, remoteJidAlt: OPACO })], OPCOES);
    assert.deepEqual(pares(acervo), []);
    assert.equal(r.correspondencia.diretaOpaca, 0);
    assert.deepEqual(r.parUtilizavel, { coletiva: 0, direta: 0 });
  });
});

test('direta: a Mensagem ENVIADA com a outra forma no telefone da propria conta nao aponta o contato para o Titular', () => {
  comAcervo((acervo) => {
    const r = receberEvento(acervo, [direta('M1', { fromMe: true, remoteJidAlt: PROPRIA })], OPCOES);
    assert.deepEqual(pares(acervo), []);
    assert.equal(r.parUtilizavel.direta, 0);
  });
});

test('direta: os dois nomes divergentes nao aprendem e contam como conflito da direta', () => {
  comAcervo((acervo) => {
    const r = receberEvento(acervo, [direta('M1', { senderPn: TEL, remoteJidAlt: OUTRO_TEL })], OPCOES);
    assert.deepEqual(pares(acervo), []);
    assert.equal(r.conflitosDaDireta, 1);
  });
});

test('coletiva: o nome novo aprende o par; o autor em telefone com a outra forma opaca NAO grava par invertido', () => {
  comAcervo((acervo) => {
    receberEvento(acervo, [coletiva('M1', { participantAlt: TEL })], OPCOES);
    assert.deepEqual(pares(acervo), [{ alternativo: OPACO, canonico: TEL }]);
  });
  comAcervo((acervo) => {
    const r = receberEvento(acervo, [coletiva('M2', { participant: OUTRO_TEL, participantAlt: OUTRO_OPACO })], OPCOES);
    assert.deepEqual(pares(acervo), []);
    assert.equal(r.parUtilizavel.coletiva, 0);
    assert.equal(r.conflitos.length, 0);
  });
});

test('coletiva: os dois nomes divergentes entram na lista de conflitos do relato e nao aprendem', () => {
  comAcervo((acervo) => {
    const r = receberEvento(acervo, [coletiva('M1', { participantPn: TEL, participantAlt: OUTRO_TEL })], OPCOES);
    assert.deepEqual(pares(acervo), []);
    assert.deepEqual(r.conflitos, [{ alternativo: OPACO, gravado: TEL, novo: OUTRO_TEL }]);
  });
});

test('coletiva: o autor opaco com a outra forma OPACA: a crua a conta e a utilizavel NAO (mata contar presenca como par)', () => {
  comAcervo((acervo) => {
    const r = receberEvento(acervo, [coletiva('M1', { participantAlt: OUTRO_OPACO })], OPCOES);
    assert.deepEqual(pares(acervo), []);
    assert.equal(r.correspondencia.coletivaOpaca, 1);
    assert.equal(r.correspondencia.coletivaComPar, 1);
    assert.deepEqual(r.parUtilizavel, { coletiva: 0, direta: 0 });
  });
});

/**
 * O aviso de grupo (stub) no formato novo: a 7.0.0 o monta FORA do decodificador, com a chave `{ remoteJid, fromMe, participant,
 * participantAlt, addressingMode, id }` (e, no aviso de criacao, `participant` e `participantAlt` do dono). Sem texto. Entra
 * na contagem da coletiva e ensina o par, como a Mensagem.
 */
function avisoDeGrupo(id: string, chave: Partial<ChaveRecebida>): MensagemRecebida {
  return {
    key: { remoteJid: GRUPO, id, fromMe: false, addressingMode: 'lid', ...chave },
    messageTimestamp: QUANDO,
    messageStubType: 20,
    messageStubParameters: ['Grupo Sintetico'],
  } as MensagemRecebida;
}

test('aviso de grupo no formato novo: autor opaco com a outra forma em telefone conta e ensina; na direcao errada nao', () => {
  comAcervo((acervo) => {
    const r = receberEvento(acervo, [avisoDeGrupo('S1', { participant: OPACO, participantAlt: TEL })], OPCOES);
    assert.deepEqual(pares(acervo), [{ alternativo: OPACO, canonico: TEL }]);
    assert.equal(r.parUtilizavel.coletiva, 1);
  });
  comAcervo((acervo) => {
    const r = receberEvento(acervo, [avisoDeGrupo('S2', { participant: OUTRO_TEL, participantAlt: OPACO, addressingMode: 'pn' })], OPCOES);
    assert.deepEqual(pares(acervo), []);
    assert.equal(r.parUtilizavel.coletiva, 0);
  });
});
