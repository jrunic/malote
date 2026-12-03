import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { anotarParUtilizavel, caminhoDaSerieDeParUtilizavel, lerParUtilizavel, DIAS_GUARDADOS } from '../src/cli/vigilancia.js';
import { caminhosDaConta } from '../src/cli/ouvir.js';
import { marcarUltimoEvento } from '../src/cli/ultimo-evento.js';
import { instalacaoTemporaria, rodar } from './ajuda/instalacao.js';

const DIA = 86_400_000;
const AGORA = Date.parse('2026-12-02T10:00:00Z');

function pasta(): { caminho: string; limpar: () => void } {
  const raiz = mkdtempSync(join(tmpdir(), 'malote-par-utilizavel-'));
  return { caminho: join(raiz, 'correspondencia.json'), limpar: () => rmSync(raiz, { recursive: true, force: true }) };
}

test('soma no balde do dia, em arquivo irmao, sem tocar o da correspondencia', () => {
  const { caminho, limpar } = pasta();
  try {
    anotarParUtilizavel(caminho, { coletiva: 2, direta: 1 }, AGORA);
    anotarParUtilizavel(caminho, { coletiva: 1, direta: 0 }, AGORA + 1000);
    assert.deepEqual(lerParUtilizavel(caminho), { '2026-12-02': { coletiva: 3, direta: 1 } });
    assert.equal(existsSync(caminho), false, 'a serie da correspondencia nao foi criada nem tocada');
    assert.equal(caminhoDaSerieDeParUtilizavel(caminho).endsWith('par-utilizavel.json'), true);
  } finally {
    limpar();
  }
});

test('lote sem par utilizavel nao cria balde; arquivo ausente ou corrompido le como vazio', () => {
  const { caminho, limpar } = pasta();
  try {
    anotarParUtilizavel(caminho, { coletiva: 0, direta: 0 }, AGORA);
    assert.deepEqual(lerParUtilizavel(caminho), {});
    writeFileSync(caminhoDaSerieDeParUtilizavel(caminho), '{truncado');
    assert.deepEqual(lerParUtilizavel(caminho), {});
  } finally {
    limpar();
  }
});

test('poda o que passa de DIAS_GUARDADOS', () => {
  const { caminho, limpar } = pasta();
  try {
    anotarParUtilizavel(caminho, { coletiva: 1, direta: 1 }, AGORA - (DIAS_GUARDADOS + 2) * DIA);
    anotarParUtilizavel(caminho, { coletiva: 1, direta: 1 }, AGORA);
    assert.deepEqual(Object.keys(lerParUtilizavel(caminho)), ['2026-12-02']);
  } finally {
    limpar();
  }
});

test('o par utilizavel aparece no --json ao lado da crua, e a crua nao muda de forma', () => {
  const { raiz, limpar } = instalacaoTemporaria();
  try {
    const caminhos = caminhosDaConta(raiz, 'c1');
    mkdirSync(join(raiz, 'ouvinte', 'c1'), { recursive: true });
    marcarUltimoEvento(caminhos.ultimoEvento, AGORA);
    anotarParUtilizavel(caminhos.correspondencia, { coletiva: 3, direta: 2 }, AGORA);
    const r = rodar(raiz, ['ouvinte', 'estado', '--conta', 'c1', '--json']);
    assert.equal(r.codigo, 0);
    const lido = JSON.parse(r.saida) as { correspondencia: unknown; parUtilizavel: Record<string, unknown> };
    assert.deepEqual(lido.parUtilizavel['2026-12-02'], { coletiva: 3, direta: 2 });
    assert.deepEqual(lido.correspondencia, {});
  } finally {
    limpar();
  }
});
