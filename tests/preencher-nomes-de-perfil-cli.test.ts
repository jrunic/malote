import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { instalacaoTemporaria } from './ajuda/instalacao.js';
import { backupFalso, paraCoreData } from './ajuda/material-falso.js';
import { abrirRegistro, criarInquilino } from '../src/registro/registro.js';
import { abrirAcervo } from '../src/nucleo/acervo.js';
import { resolverConfiguracao } from '../src/registro/configuracao-adaptador.js';
import { registrarIdentificadorDeWhatsapp } from '../src/adaptadores/whatsapp/endereco-de-whatsapp.js';
import { executar } from '../src/cli/index.js';

const INSTANTE = '2026-09-05T10:00:00Z';

function instalacao(): { raiz: string; inquilino: string; backup: string; limpar: () => void } {
  const { raiz, limpar } = instalacaoTemporaria();
  const registro = abrirRegistro(raiz);
  const inquilino = criarInquilino(registro, { titularNome: 'Titular' });
  resolverConfiguracao(registro, inquilino, 'whatsapp', 'pessoal');
  registro.fechar();
  const acervo = abrirAcervo(join(raiz, 'acervos'), inquilino);
  assert.ok(registrarIdentificadorDeWhatsapp(acervo, '5565900000041@s.whatsapp.net'));
  acervo.fechar();
  const b = backupFalso({
    conversas: [{ pk: 1, endereco: '5565911110000@s.whatsapp.net', nome: 'X', tipoDeSessao: 0 }],
    mensagens: [{ stanzaId: 'm1', chatSessionPk: 1, texto: 'ola', dataCoreData: paraCoreData('2021-06-15T10:00:00Z') }],
    nomesDePerfil: [
      { endereco: '5565900000041@s.whatsapp.net', nome: 'Pessoa R' },
      { endereco: '5565900000097@s.whatsapp.net', nome: 'Pessoa S' },
    ],
  });
  return { raiz, inquilino, backup: b.raiz, limpar: () => (b.limpar(), limpar()) };
}

const rodar = (raiz: string, args: string[]): { codigo: number; saida: string } => {
  const linhas: string[] = [];
  const codigo = executar(args, { dados: raiz, estado: raiz, escrever: (t: string) => linhas.push(t) });
  return { codigo, saida: linhas.join('\n') };
};

const base = (i: { inquilino: string; backup: string }): string[] => [
  'identidade', 'preencher-push-name', '--inquilino', i.inquilino, '--material', i.backup, '--configuracao', 'pessoal',
];

test('CLI: ensaio por padrão mostra as contagens, a proporção reconhecida e o como da cópia, e não escreve', () => {
  const i = instalacao();
  try {
    const r = rodar(i.raiz, base(i));
    assert.equal(r.codigo, 0, r.saida);
    assert.match(r.saida, /Ensaio/);
    assert.match(r.saida, /1 nome\(s\) a criar/);
    assert.match(r.saida, /50%/, 'um de dois endereços do Material é conhecido');
    assert.match(r.saida, /VACUUM INTO/, 'o ensaio diz como tirar a cópia consistente');
    assert.match(r.saida, /Nada foi escrito/);
    assert.equal(r.saida.includes('Pessoa R'), false, 'só contagens, nunca o nome');
  } finally {
    i.limpar();
  }
});

test('CLI: com efeito exige --confirmo, --copia-feita e --instante-do-material; com os três grava', () => {
  const i = instalacao();
  try {
    const semConfirmo = rodar(i.raiz, [...base(i), '--com-efeito', '--copia-feita', '--instante-do-material', INSTANTE]);
    assert.notEqual(semConfirmo.codigo, 0);
    assert.match(semConfirmo.saida, /--confirmo/);
    const semCopia = rodar(i.raiz, [...base(i), '--com-efeito', '--confirmo', '--instante-do-material', INSTANTE]);
    assert.notEqual(semCopia.codigo, 0);
    assert.match(semCopia.saida, /--copia-feita/);
    const semInstante = rodar(i.raiz, [...base(i), '--com-efeito', '--confirmo', '--copia-feita']);
    assert.notEqual(semInstante.codigo, 0);
    assert.match(semInstante.saida, /--instante-do-material/);
    const grava = rodar(i.raiz, [
      ...base(i), '--com-efeito', '--confirmo', '--copia-feita', '--instante-do-material', INSTANTE, '--json',
    ]);
    assert.equal(grava.codigo, 0, grava.saida);
    assert.match(grava.saida, /"criadas": 1/);
    assert.match(grava.saida, /"instante": "2026-09-05T10:00:00.000Z"/);
    assert.equal(grava.saida.includes('Pessoa R'), false);
  } finally {
    i.limpar();
  }
});

test('CLI: sem --configuracao, com Configuração que não existe ou com data inválida é erro de uso', () => {
  const i = instalacao();
  try {
    const semConfiguracao = rodar(i.raiz, ['identidade', 'preencher-push-name', '--inquilino', i.inquilino, '--material', i.backup]);
    assert.notEqual(semConfiguracao.codigo, 0);
    assert.match(semConfiguracao.saida, /Informe --configuracao <apelido>/);
    const inexistente = rodar(i.raiz, [...base(i).slice(0, -1), 'nao-existe']);
    assert.notEqual(inexistente.codigo, 0);
    assert.match(inexistente.saida, /Configuracao whatsapp\/nao-existe nao existe/);
    const dataRuim = rodar(i.raiz, [...base(i), '--instante-do-material', 'ontem']);
    assert.notEqual(dataRuim.codigo, 0);
    assert.match(dataRuim.saida, /--instante-do-material precisa ser uma data ISO/);
  } finally {
    i.limpar();
  }
});
