import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BibliotecaSemApresentacaoError, conectar } from '../src/adaptadores/whatsapp/conexao.js';
import { BROWSERS_FALSO } from './ajuda/browsers-falso.js';

/**
 * A apresentacao do dispositivo e o historico sao FIXOS pelo malote (#1641). A biblioteca instalada TEM de oferecer o
 * ajudante da apresentacao; sem ele o `conectar` recusa antes de tocar o vinculo.
 */

test('a biblioteca INSTALADA oferece o ajudante da apresentacao, na forma (sistema, navegador, versao)', async () => {
  const real = (await import('baileys')) as unknown as { Browsers?: { ubuntu?: (n: string) => unknown } };
  assert.equal(typeof real.Browsers?.ubuntu, 'function', 'o ajudante sumiu ou mudou de lugar: o ouvinte nao sobe');
  const forma = real.Browsers!.ubuntu!('Chrome');
  assert.ok(Array.isArray(forma) && forma.length === 3 && forma.every((x) => typeof x === 'string'));
});

test('sem o ajudante o `conectar` recusa e NAO abre o vinculo', async () => {
  const pasta = mkdtempSync(join(tmpdir(), 'malote-apresentacao-'));
  let abriu = false;
  // SEM_AJUDANTE: de proposito, esta biblioteca falsa NAO oferece `Browsers` (o codemod dos fakes a pula).
  const lib = {
    default: () => {
      throw new Error('nao deveria abrir o socket');
    },
    useMultiFileAuthState: () => {
      abriu = true;
      return Promise.resolve({ state: {}, saveCreds: () => undefined });
    },
    DisconnectReason: { loggedOut: 401, connectionClosed: 428, connectionLost: 408 },
  };
  await assert.rejects(
    conectar({
      pastaDoVinculo: pasta,
      registrar: () => undefined,
      aoTerminar: () => undefined,
      carregarBiblioteca: () => Promise.resolve(lib),
      aoReceber: () => undefined,
    }),
    BibliotecaSemApresentacaoError,
  );
  assert.equal(abriu, false, 'recusar nao pode ter aberto o vinculo');
  assert.deepEqual(readdirSync(pasta), [], 'recusar nao pode ter escrito nada na pasta do vinculo');
});

test('com o ajudante: o socket recebe a apresentacao do ajudante e o historico completo DESLIGADO', async () => {
  const pasta = mkdtempSync(join(tmpdir(), 'malote-apresentacao-'));
  const configs: Array<Record<string, unknown>> = [];
  const lib = {
    default: (config: Record<string, unknown>) => {
      configs.push(config);
      return {
        ev: { on: () => undefined },
        requestPairingCode: () => Promise.resolve('12345678'),
        end: () => undefined,
        ws: { on: () => undefined },
      };
    },
    Browsers: BROWSERS_FALSO,
    useMultiFileAuthState: () => Promise.resolve({ state: {}, saveCreds: () => undefined }),
    DisconnectReason: { loggedOut: 401, connectionClosed: 428, connectionLost: 408 },
  };
  const conexao = await conectar({
    pastaDoVinculo: pasta,
    registrar: () => undefined,
    aoTerminar: () => undefined,
    carregarBiblioteca: () => Promise.resolve(lib),
    aoReceber: () => undefined,
  });
  assert.deepEqual(configs[0]!['browser'], BROWSERS_FALSO.ubuntu('Chrome'));
  assert.equal(configs[0]!['syncFullHistory'], false);
  conexao.parar();
});
