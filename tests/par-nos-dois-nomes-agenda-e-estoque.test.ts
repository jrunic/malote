import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cenario } from './ajuda/acervo.js';
import { type Acervo } from '../src/nucleo/acervo.js';
import { CFG_WHATSAPP } from './ajuda/configuracao.js';
import { processarEstadoDeConversa } from '../src/adaptadores/whatsapp/estado-ao-vivo.js';

/** A agenda nos dois nomes do telefone do contato (#1641): `jid` (6.7.24) e `phoneNumber` (7.x). Tudo sintetico. */

const LID = '109876543210987@lid';
const OUTRO_LID = '109876543210988@lid';
const TEL = '5565988887777@s.whatsapp.net';
const QUANDO = Date.parse('2026-12-02T12:00:00Z');

function comAcervo(corpo: (acervo: Acervo) => void): void {
  const c = cenario();
  try {
    corpo(c.novoInquilino('Teste').acervo);
  } finally {
    c.limpar();
  }
}

const pares = (acervo: Acervo): Array<{ alternativo: string; canonico: string }> =>
  acervo.db
    .prepare('SELECT alternativo, canonico FROM correspondencias_de_endereco WHERE alternativo LIKE ? ORDER BY alternativo')
    .all('%@lid') as Array<{ alternativo: string; canonico: string }>;

const agenda = (acervo: Acervo, contato: Record<string, unknown>): void => {
  processarEstadoDeConversa(acervo, {
    fluxo: 'contacts.upsert',
    dado: [contato],
    configuracaoId: CFG_WHATSAPP.id,
    observadaEm: QUANDO,
  });
};

test('agenda: `jid` e `phoneNumber` aprendem o MESMO par', () => {
  comAcervo((a1) => {
    agenda(a1, { id: LID, jid: TEL, lid: LID, name: 'Nome Sintetico' });
    comAcervo((a2) => {
      agenda(a2, { id: LID, phoneNumber: TEL, lid: LID, name: 'Nome Sintetico' });
      assert.deepEqual(pares(a2), pares(a1));
      assert.deepEqual(pares(a2), [{ alternativo: LID, canonico: TEL }]);
    });
  });
});

test('agenda: telefone em forma opaca, ausente, igual ao lid ou os dois nomes divergentes nao aprendem', () => {
  comAcervo((acervo) => {
    agenda(acervo, { id: LID, jid: OUTRO_LID, lid: LID });
    agenda(acervo, { id: LID, lid: LID });
    agenda(acervo, { id: LID, jid: LID, lid: LID });
    agenda(acervo, { id: LID, jid: TEL, phoneNumber: '5565911110002@s.whatsapp.net', lid: LID });
    agenda(acervo, { id: LID, jid: '5565988887777:2@s.whatsapp.net', lid: LID }); // com sufixo de aparelho
    agenda(acervo, { id: LID, phoneNumber: '120363000000000001@g.us', lid: LID }); // fora da forma de telefone
    agenda(acervo, { id: TEL, jid: TEL, lid: TEL }); // o lid nao e opaco
    assert.deepEqual(pares(acervo), []);
  });
});
