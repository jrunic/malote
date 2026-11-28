import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Acervo } from '../src/nucleo/acervo.js';
import { cenario } from './ajuda/acervo.js';
import { backupFalso, paraCoreData } from './ajuda/material-falso.js';
import { importarMaterial } from '../src/adaptadores/whatsapp/importar.js';
import { nomesDoIdentificador } from '../src/nucleo/identidade.js';
import { CFG_WHATSAPP } from './ajuda/configuracao.js';

const AGORA = Date.parse('2026-11-28T12:00:00Z');
const INSTANTE_DO_BACKUP = '2026-04-27T13:03:00.000Z';

const BASE = {
  conversas: [{ pk: 1, endereco: '5565911110000@g.us', nome: 'Grupo Sintético', tipoDeSessao: 1 }],
  membros: [
    { pk: 10, endereco: '5565922220001@s.whatsapp.net', conversaPk: 1 },
    { pk: 11, endereco: '5565922220002@s.whatsapp.net', conversaPk: 1 },
    { pk: 12, endereco: '5565922220003@s.whatsapp.net', conversaPk: 1, nome: 'Agenda C' },
  ],
  mensagens: [{ stanzaId: 'm1', chatSessionPk: 1, texto: 'ola', dataCoreData: paraCoreData('2021-06-15T10:00:00Z') }],
};

function contagensDeCriacao(acervo: Acervo): Record<string, number> {
  const saida: Record<string, number> = {};
  for (const t of ['pessoas', 'identificadores', 'conversas', 'participacoes', 'correspondencias_de_endereco']) {
    saida[t] = (acervo.db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get() as { n: number }).n;
  }
  return saida;
}

test('a importação do zero nomeia os Identificadores que ela registra, com o instante do backup', () => {
  const c = cenario();
  try {
    const { acervo } = c.novoInquilino('Titular');
    const b = backupFalso({
      ...BASE,
      nomesDePerfil: [
        { endereco: '5565922220001@s.whatsapp.net', nome: 'Perfil 1' },
        { endereco: '5565922220003@s.whatsapp.net', nome: 'Perfil 3' },
        { endereco: '5565900009999@s.whatsapp.net', nome: 'Fora do Acervo' },
      ],
      instanteDoBackup: INSTANTE_DO_BACKUP,
    });
    try {
      const r = importarMaterial(acervo, b.raiz, { agora: AGORA, configuracao: CFG_WHATSAPP });
      assert.equal(r.nomesDePerfilGravados, 2);
      assert.equal(r.nomesDePerfilDeEnderecoDesconhecido, 1);
      assert.equal(r.instanteDosNomesDePerfil, INSTANTE_DO_BACKUP, 'o instante usado sai no relatório');
      const id = (v: string) =>
        (acervo.db.prepare('SELECT id FROM identificadores WHERE valor = ?').get(v) as { id: string }).id;
      const n1 = nomesDoIdentificador(acervo, id('5565922220001@s.whatsapp.net'));
      assert.equal(n1.length, 1);
      assert.equal(n1[0]?.nome, 'Perfil 1');
      assert.equal(n1[0]?.autoridade, 'terceiro');
      assert.equal(n1[0]?.atribuidoEm, INSTANTE_DO_BACKUP);
      // O membro que tem nome de agenda ganha também o de perfil: dois nomes, a agenda vence na leitura.
      assert.equal(nomesDoIdentificador(acervo, id('5565922220003@s.whatsapp.net')).length, 2);
      const doBackupApenas = acervo.db
        .prepare("SELECT COUNT(*) AS n FROM identificadores WHERE valor = '5565900009999@s.whatsapp.net'")
        .get() as { n: number };
      assert.equal(doBackupApenas.n, 0, 'endereço que só o backup conhece não vira Identificador');
    } finally {
      b.limpar();
    }
  } finally {
    c.limpar();
  }
});

test('as contagens de criação são as da importação do mesmo Material SEM a tabela de nomes de perfil', () => {
  const comTabela = cenario();
  const semTabela = cenario();
  try {
    const a = comTabela.novoInquilino('Titular').acervo;
    const z = semTabela.novoInquilino('Titular').acervo;
    const b1 = backupFalso({
      ...BASE,
      nomesDePerfil: [{ endereco: '5565922220001@s.whatsapp.net', nome: 'Perfil 1' }],
    });
    const b2 = backupFalso({ ...BASE });
    try {
      importarMaterial(a, b1.raiz, { agora: AGORA, configuracao: CFG_WHATSAPP });
      importarMaterial(z, b2.raiz, { agora: AGORA, configuracao: CFG_WHATSAPP });
      assert.deepEqual(contagensDeCriacao(a), contagensDeCriacao(z));
    } finally {
      b1.limpar();
      b2.limpar();
    }
  } finally {
    comTabela.limpar();
    semTabela.limpar();
  }
});

test('Material sem a tabela: contadores novos em zero, e nenhuma Atribuição de perfil', () => {
  const c = cenario();
  try {
    const { acervo } = c.novoInquilino('Titular');
    const b = backupFalso({ ...BASE });
    try {
      const r = importarMaterial(acervo, b.raiz, { agora: AGORA, configuracao: CFG_WHATSAPP });
      assert.equal(r.nomesDePerfilGravados, 0);
      assert.equal(r.nomesDePerfilRecusados, 0);
      assert.equal(r.nomesDePerfilCurtos, 0);
      assert.equal(r.nomesDePerfilDeEnderecoDesconhecido, 0);
      assert.equal(r.nomesDePerfilJaExistentes, 0);
      assert.equal(r.instanteDosNomesDePerfil, '');
      assert.equal(
        (acervo.db.prepare("SELECT COUNT(*) AS n FROM atribuicoes_de_nome WHERE autoridade = 'terceiro'").get() as { n: number }).n,
        0,
      );
    } finally {
      b.limpar();
    }
  } finally {
    c.limpar();
  }
});

test('recusas e nomes curtos são contados no relatório', () => {
  const c = cenario();
  try {
    const { acervo } = c.novoInquilino('Titular');
    const b = backupFalso({
      ...BASE,
      nomesDePerfil: [
        { endereco: '5565922220001@s.whatsapp.net', nome: '' },
        { endereco: '5565922220002@s.whatsapp.net', nome: '+55 65 92222-0002' },
        { endereco: '5565922220003@s.whatsapp.net', nome: '.' },
      ],
    });
    try {
      const r = importarMaterial(acervo, b.raiz, { agora: AGORA, configuracao: CFG_WHATSAPP });
      assert.equal(r.nomesDePerfilRecusados, 2, 'vazio e repete o número');
      assert.equal(r.nomesDePerfilCurtos, 1);
      assert.equal(r.nomesDePerfilGravados, 1, 'o de um caractere é gravado');
    } finally {
      b.limpar();
    }
  } finally {
    c.limpar();
  }
});
