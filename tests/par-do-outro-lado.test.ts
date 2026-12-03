import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  chaveDoBruto,
  leituraDaColetiva,
  leituraDaDireta,
  parDoContato,
  presencaDoCampoDaColetiva,
  presencaDoCampoDaDireta,
} from '../src/adaptadores/whatsapp/par-do-outro-lado.js';

const OPACO = '200000000000001@lid';
const OUTRO_OPACO = '200000000000002@lid';
const TEL = '5565988887777@s.whatsapp.net';
const OUTRO_TEL = '5565911110002@s.whatsapp.net';
const COM_APARELHO = '5565988887777:2@s.whatsapp.net';

test('direta: o nome antigo e o nome novo dão o MESMO par', () => {
  assert.deepEqual(leituraDaDireta({ remoteJid: OPACO, fromMe: false, senderPn: TEL }), { estado: 'par', telefone: TEL });
  assert.deepEqual(leituraDaDireta({ remoteJid: OPACO, fromMe: false, remoteJidAlt: TEL }), { estado: 'par', telefone: TEL });
});

test('direta: as combinações fora da direção não valem (a outra forma opaca, os dois opacos, os dois em telefone)', () => {
  const naoVale = { estado: 'nao-vale' };
  assert.deepEqual(leituraDaDireta({ remoteJid: OUTRO_TEL, fromMe: false, remoteJidAlt: OPACO }), naoVale);
  assert.deepEqual(leituraDaDireta({ remoteJid: OPACO, fromMe: false, remoteJidAlt: OUTRO_OPACO }), naoVale);
  assert.deepEqual(leituraDaDireta({ remoteJid: OUTRO_TEL, fromMe: false, remoteJidAlt: TEL }), naoVale);
  assert.deepEqual(leituraDaDireta({ remoteJid: OPACO, fromMe: false, remoteJidAlt: COM_APARELHO }), naoVale);
});

test('direta: a Mensagem ENVIADA pela conta nunca ensina, em nenhum dos dois nomes', () => {
  assert.deepEqual(leituraDaDireta({ remoteJid: OPACO, fromMe: true, senderPn: TEL }), { estado: 'nao-vale' });
  assert.deepEqual(leituraDaDireta({ remoteJid: OPACO, fromMe: true, remoteJidAlt: TEL }), { estado: 'nao-vale' });
});

test('direta: sem o campo é sem-campo; os dois nomes iguais valem uma vez; os dois diferentes são conflito', () => {
  assert.deepEqual(leituraDaDireta({ remoteJid: OPACO, fromMe: false }), { estado: 'sem-campo' });
  assert.deepEqual(leituraDaDireta({ remoteJid: OPACO, fromMe: false, senderPn: '', remoteJidAlt: '' }), { estado: 'sem-campo' });
  assert.deepEqual(leituraDaDireta({ remoteJid: OPACO, fromMe: false, senderPn: TEL, remoteJidAlt: TEL }), { estado: 'par', telefone: TEL });
  assert.deepEqual(leituraDaDireta({ remoteJid: OPACO, fromMe: false, senderPn: TEL, remoteJidAlt: OUTRO_TEL }), { estado: 'conflito', antigo: TEL, novo: OUTRO_TEL });
});

test('coletiva: autor opaco com a outra forma em telefone vale nos dois nomes; o resto não', () => {
  assert.deepEqual(leituraDaColetiva({ participant: OPACO, participantPn: TEL }), { estado: 'par', telefone: TEL });
  assert.deepEqual(leituraDaColetiva({ participant: OPACO, participantAlt: TEL }), { estado: 'par', telefone: TEL });
  const naoVale = { estado: 'nao-vale' };
  assert.deepEqual(leituraDaColetiva({ participant: OUTRO_TEL, participantAlt: OPACO }), naoVale);
  assert.deepEqual(leituraDaColetiva({ participant: OUTRO_TEL, participantPn: TEL }), naoVale);
  assert.deepEqual(leituraDaColetiva({ participant: OPACO, participantAlt: OUTRO_OPACO }), naoVale);
  assert.deepEqual(leituraDaColetiva({ participant: OPACO, participantPn: TEL, participantAlt: OUTRO_TEL }), { estado: 'conflito', antigo: TEL, novo: OUTRO_TEL });
  assert.deepEqual(leituraDaColetiva({ participant: OPACO }), { estado: 'sem-campo' });
});

test('a presença do campo é CRUA: conta o nome novo mesmo quando a outra forma é opaca', () => {
  assert.equal(presencaDoCampoDaDireta({ remoteJid: OUTRO_TEL, remoteJidAlt: OPACO }), true);
  assert.equal(presencaDoCampoDaDireta({ remoteJid: OPACO }), false);
  assert.equal(presencaDoCampoDaColetiva({ participant: OPACO, participantAlt: TEL }), true);
  assert.equal(presencaDoCampoDaColetiva({ participant: OPACO }), false);
});

test('Conteúdo Bruto: a chave sai do evento inteiro; ilegível e sem chave dão undefined', () => {
  assert.deepEqual(chaveDoBruto(JSON.stringify({ key: { remoteJid: OPACO, senderPn: TEL } })), { remoteJid: OPACO, senderPn: TEL });
  assert.equal(chaveDoBruto(null), undefined);
  assert.equal(chaveDoBruto('{truncado'), undefined);
  assert.equal(chaveDoBruto(JSON.stringify({ message: {} })), undefined);
});

test('agenda: `jid` (6.7.24) e `phoneNumber` (7.x) dão o mesmo par; telefone opaco, igual ao lid ou ausente não', () => {
  assert.deepEqual(parDoContato({ lid: OPACO, jid: TEL }), { opaco: OPACO, telefone: TEL });
  assert.deepEqual(parDoContato({ lid: OPACO, phoneNumber: TEL }), { opaco: OPACO, telefone: TEL });
  assert.equal(parDoContato({ lid: OPACO, jid: OUTRO_OPACO }), undefined);
  assert.equal(parDoContato({ lid: OPACO, jid: OPACO }), undefined);
  assert.equal(parDoContato({ lid: OPACO, jid: COM_APARELHO }), undefined, 'telefone com sufixo de aparelho nao e a forma inteira');
  assert.equal(parDoContato({ lid: OPACO, phoneNumber: '120363000000000001@g.us' }), undefined, 'valor fora da forma de telefone');
  assert.equal(parDoContato({ lid: OUTRO_TEL, jid: TEL }), undefined, 'o lid precisa ser opaco');
  assert.equal(parDoContato({ lid: OPACO }), undefined);
  assert.equal(parDoContato({ jid: TEL }), undefined);
  assert.equal(parDoContato({ lid: OPACO, jid: TEL, phoneNumber: OUTRO_TEL }), undefined);
});
