// tests/versao-do-cliente.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarResolvedorDeVersao, type RespostaDaVersao } from '../src/adaptadores/whatsapp/versao-do-cliente.js';

/**
 * A versao do cliente que o ouvinte anuncia no login (#1636). A plataforma recusa com 405 todo login que anuncia uma
 * versao que ela aposentou, e a constante embutida na biblioteca fica velha sem aviso. Aqui vive so a regra de QUAL
 * versao usar e do que fazer quando a busca falha; quem a repassa ao socket e `conexao.ts`.
 *
 * O que a biblioteca devolve quando a busca FALHA nao e um erro: e `{ version: <a constante embutida>, isLatest: false,
 * error }`. Tratar isso como versao viva anunciaria de novo a versao recusada.
 */

const VIVA = [2, 3000, 1056776232];
const EMBUTIDA = [2, 3000, 1043857760];

const viva = (version: number[] = VIVA): RespostaDaVersao => ({ version, isLatest: true });
const falhou = (): RespostaDaVersao => ({ version: EMBUTIDA, isLatest: false, error: { message: 'sem rede' } });

function resolvedor(buscar: Parameters<typeof criarResolvedorDeVersao>[0]['buscar'], prazoMs?: number) {
  const linhas: string[] = [];
  const r = criarResolvedorDeVersao({
    buscar,
    registrar: (l) => linhas.push(l),
    ...(prazoMs !== undefined ? { prazoMs } : {}),
  });
  return { r, linhas };
}

test('antes de buscar nao ha versao; depois de uma busca boa, ha a viva', async () => {
  const { r, linhas } = resolvedor(() => Promise.resolve(viva()));
  assert.equal(r.atual(), undefined);
  await r.renovar();
  assert.deepEqual(r.atual(), VIVA);
  assert.equal(linhas.length, 1);
  assert.match(linhas[0]!, /2\.3000\.1056776232/);
});

test('a busca que falha NAO vira versao: a constante embutida que a biblioteca devolve nao e a viva', async () => {
  const { r, linhas } = resolvedor(() => Promise.resolve(falhou()));
  await r.renovar();
  assert.equal(r.atual(), undefined, 'sem versao viva o socket nasce como sempre nasceu');
  assert.equal(linhas.length, 1);
  assert.match(linhas[0]!, /nao consegui a versao viva/);
  assert.match(linhas[0]!, /uso a da biblioteca/);
});

test('uma versao ja boa nunca regride: a busca seguinte que falha a mantem', async () => {
  const respostas: RespostaDaVersao[] = [viva(), falhou(), falhou()];
  const { r, linhas } = resolvedor(() => Promise.resolve(respostas.shift()!));
  await r.renovar();
  await r.renovar();
  await r.renovar();
  assert.deepEqual(r.atual(), VIVA);
  const avisos = linhas.filter((l) => l.includes('nao consegui'));
  assert.equal(avisos.length, 1, 'a falha repetida avisa uma vez so, nao a cada religacao');
  assert.match(avisos[0]!, /mantenho 2\.3000\.1056776232/);
});

test('a versao nova substitui a anterior e o log diz so quando muda', async () => {
  const respostas = [viva([2, 3000, 1056776232]), viva([2, 3000, 1056776232]), viva([2, 3000, 1060000000])];
  const { r, linhas } = resolvedor(() => Promise.resolve(respostas.shift()!));
  await r.renovar();
  await r.renovar();
  assert.equal(linhas.length, 1, 'a mesma versao de novo nao escreve de novo');
  await r.renovar();
  assert.deepEqual(r.atual(), [2, 3000, 1060000000]);
  assert.equal(linhas.length, 2);
});

test('uma falha seguida de recuperacao volta a avisar na proxima falha', async () => {
  const respostas: RespostaDaVersao[] = [falhou(), viva(), falhou()];
  const { r, linhas } = resolvedor(() => Promise.resolve(respostas.shift()!));
  await r.renovar();
  await r.renovar();
  await r.renovar();
  assert.equal(linhas.filter((l) => l.includes('nao consegui')).length, 2);
});

test('forma invalida da resposta nao e versao: tamanho, tipo, zero e fracionario', async () => {
  const invalidas: RespostaDaVersao[] = [
    { version: [2, 3000], isLatest: true },
    { version: [2, 3000, 1056776232, 1], isLatest: true },
    { version: [2, 3000, Number.NaN], isLatest: true },
    { version: [2, 3000, 0], isLatest: true },
    { version: [2, 3000, 1.5], isLatest: true },
    { version: ['2', '3000', '1056776232'] as unknown as number[], isLatest: true },
    { version: VIVA },
    { version: VIVA, isLatest: true, error: { message: 'x' } },
    undefined as unknown as RespostaDaVersao,
  ];
  for (const resposta of invalidas) {
    const { r } = resolvedor(() => Promise.resolve(resposta));
    await r.renovar();
    assert.equal(r.atual(), undefined, JSON.stringify(resposta));
  }
});

test('a busca que lanca nao escapa: vira aviso e a versao anterior fica', async () => {
  let n = 0;
  const { r, linhas } = resolvedor(() => {
    n += 1;
    if (n === 1) return Promise.resolve(viva());
    throw new Error('ECONNRESET');
  });
  await r.renovar();
  await r.renovar();
  assert.deepEqual(r.atual(), VIVA);
  assert.match(linhas.join('\n'), /ECONNRESET/);
});

test('a busca que pendura passa do prazo e nao segura quem espera', async () => {
  const { r, linhas } = resolvedor(() => new Promise<RespostaDaVersao>(() => undefined), 20);
  const inicio = Date.now();
  await r.renovar();
  assert.ok(Date.now() - inicio < 1_000, 'esperou o prazo e seguiu');
  assert.equal(r.atual(), undefined);
  assert.match(linhas.join('\n'), /passou do prazo/);
});

test('o relogio do prazo e desarmado quando a busca termina antes dele (nao segura o processo)', async () => {
  const armados = new Set<unknown>();
  const setOriginal = globalThis.setTimeout;
  const clearOriginal = globalThis.clearTimeout;
  globalThis.setTimeout = ((f: () => void, ms?: number) => {
    const t = setOriginal(f, ms);
    armados.add(t);
    return t;
  }) as typeof setTimeout;
  globalThis.clearTimeout = ((t: NodeJS.Timeout) => {
    armados.delete(t);
    clearOriginal(t);
  }) as typeof clearTimeout;
  try {
    const { r } = resolvedor(() => Promise.resolve(viva()), 60_000);
    await r.renovar();
    assert.equal(armados.size, 0, 'um relogio de 60 s ficou armado depois de a busca terminar');
  } finally {
    globalThis.setTimeout = setOriginal;
    globalThis.clearTimeout = clearOriginal;
  }
});

test('o prazo e repassado a busca (o limite do transporte da biblioteca)', async () => {
  let recebido: unknown;
  const { r } = resolvedor((opcoes) => {
    recebido = opcoes;
    return Promise.resolve(viva());
  }, 1234);
  await r.renovar();
  assert.deepEqual(recebido, { timeout: 1234 });
});

test('duas renovacoes ao mesmo tempo fazem UMA busca', async () => {
  let buscas = 0;
  let soltar: (r: RespostaDaVersao) => void = () => undefined;
  const { r } = resolvedor(() => {
    buscas += 1;
    return new Promise<RespostaDaVersao>((resolver) => (soltar = resolver));
  });
  const a = r.renovar();
  const b = r.renovar();
  soltar(viva());
  await Promise.all([a, b]);
  assert.equal(buscas, 1);
  await r.renovar();
  assert.equal(buscas, 2, 'terminada a primeira, a seguinte busca de novo');
});

test('biblioteca sem a funcao de versao: nada a buscar, nada no log, e renovar nao quebra', async () => {
  const { r, linhas } = resolvedor(undefined);
  await r.renovar();
  assert.equal(r.atual(), undefined);
  assert.deepEqual(linhas, []);
});

test('o gancho de log que lanca nao derruba a renovacao', async () => {
  const r = criarResolvedorDeVersao({
    buscar: () => Promise.resolve(viva()),
    registrar: () => {
      throw new Error('log fechado');
    },
  });
  await r.renovar();
  assert.deepEqual(r.atual(), VIVA);
});
