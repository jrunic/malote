import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backupFalso, paraCoreData } from './ajuda/material-falso.js';
import { lerMaterial } from '../src/adaptadores/whatsapp/material.js';

const UMA_MENSAGEM = {
  stanzaId: 'm1',
  chatSessionPk: 1,
  texto: 'ola',
  dataCoreData: paraCoreData('2021-06-15T10:00:00Z'),
};
const CONVERSA = { pk: 1, endereco: '5565911110000@s.whatsapp.net', nome: 'X', tipoDeSessao: 0 };

test('o leitor devolve os nomes de perfil e o instante do backup', () => {
  const b = backupFalso({
    conversas: [CONVERSA],
    mensagens: [UMA_MENSAGEM],
    nomesDePerfil: [
      { endereco: '5565922220000@s.whatsapp.net', nome: 'Pessoa A' },
      { endereco: '1000000000011@lid', nome: 'Pessoa A' },
    ],
    instanteDoBackup: '2026-04-27T13:03:00.000Z',
  });
  try {
    const m = lerMaterial(b.raiz);
    try {
      assert.deepEqual(m.nomesDePerfil, [
        { endereco: '5565922220000@s.whatsapp.net', nome: 'Pessoa A' },
        { endereco: '1000000000011@lid', nome: 'Pessoa A' },
      ]);
      assert.equal(m.instanteDoMaterial, '2026-04-27T13:03:00.000Z');
    } finally {
      m.fechar();
    }
  } finally {
    b.limpar();
  }
});

test('backup SEM a tabela de nomes de perfil le como lista vazia (material antigo)', () => {
  const b = backupFalso({ conversas: [CONVERSA], mensagens: [UMA_MENSAGEM] });
  try {
    const m = lerMaterial(b.raiz);
    try {
      assert.deepEqual(m.nomesDePerfil, []);
    } finally {
      m.fechar();
    }
  } finally {
    b.limpar();
  }
});

test('nome nulo vira vazio; o valor chega como a Fonte o gravou', () => {
  const b = backupFalso({
    conversas: [CONVERSA],
    mensagens: [UMA_MENSAGEM],
    nomesDePerfil: [
      { endereco: '5565922220001@s.whatsapp.net', nome: null },
      { endereco: '5565922220002@s.whatsapp.net', nome: '  Pessoa B  ' },
    ],
  });
  try {
    const m = lerMaterial(b.raiz);
    try {
      assert.deepEqual(m.nomesDePerfil, [
        { endereco: '5565922220001@s.whatsapp.net', nome: '' },
        { endereco: '5565922220002@s.whatsapp.net', nome: '  Pessoa B  ' },
      ]);
    } finally {
      m.fechar();
    }
  } finally {
    b.limpar();
  }
});
