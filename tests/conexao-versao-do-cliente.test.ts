import { BROWSERS_FALSO } from './ajuda/browsers-falso.js';
// tests/conexao-versao-do-cliente.test.ts
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { conectar } from '../src/adaptadores/whatsapp/conexao.js';
import type { ResolvedorDeVersao, RespostaDaVersao } from '../src/adaptadores/whatsapp/versao-do-cliente.js';

/**
 * A versao do cliente chega ao socket (#1636). Sem o repasse de `version` a biblioteca anuncia a constante embutida, que a
 * plataforma passou a recusar com 405: o ouvinte conecta e cai a cada religacao, sem receber, com o processo no ar.
 */

const VIVA = [2, 3000, 1056776232];
const NOVA = [2, 3000, 1060000000];

interface ConfigDoSocket {
  auth: unknown;
  version?: unknown;
  markOnlineOnConnect?: unknown;
}

function biblioteca(busca?: () => Promise<RespostaDaVersao>) {
  const configs: ConfigDoSocket[] = [];
  const eventos: Map<string, (dado: unknown) => void>[] = [];
  const lib = {
    default: (config: ConfigDoSocket) => {
      configs.push(config);
      const ev = new Map<string, (dado: unknown) => void>();
      eventos.push(ev);
      return {
        ev: { on: (fluxo: string, f: (dado: unknown) => void) => ev.set(fluxo, f) },
        requestPairingCode: () => Promise.resolve('12345678'),
      };
    },
    Browsers: BROWSERS_FALSO,
    useMultiFileAuthState: () => Promise.resolve({ state: {}, saveCreds: () => undefined }),
    DisconnectReason: { loggedOut: 401, connectionClosed: 428, connectionLost: 408 },
    ...(busca !== undefined ? { fetchLatestWaWebVersion: busca } : {}),
  };
  return { configs, eventos, lib };
}

async function comPasta<T>(f: (pasta: string) => Promise<T>): Promise<T> {
  const pasta = mkdtempSync(join(tmpdir(), 'malote-conexao-versao-'));
  try {
    return await f(pasta);
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
}

const base = (pasta: string, lib: unknown, linhas: string[] = []) => ({
  pastaDoVinculo: pasta,
  registrar: (l: string): void => void linhas.push(l),
  aoTerminar: (): void => undefined,
  carregarBiblioteca: () => Promise.resolve(lib),
  aoReceber: (): void => undefined,
});

test('o primeiro socket anuncia a versao viva, e a busca e ESPERADA antes de abri-lo', () =>
  comPasta(async (pasta) => {
    // A busca so termina depois de uma volta do laco de eventos: se `conectar` nao a esperasse, o socket nasceria sem versao.
    const { configs, lib } = biblioteca(() => new Promise((r) => setImmediate(() => r({ version: VIVA, isLatest: true }))));
    const linhas: string[] = [];
    const conexao = await conectar(base(pasta, lib, linhas));
    assert.equal(configs.length, 1);
    assert.deepEqual(configs[0]!.version, VIVA);
    assert.ok(linhas.some((l) => l.includes('2.3000.1056776232')), linhas.join('\n'));
    conexao.parar();
  }));

test('busca que falha: o socket nasce SEM version (a constante da biblioteca) e o log diz por que', () =>
  comPasta(async (pasta) => {
    const { configs, lib } = biblioteca(() =>
      Promise.resolve({ version: [2, 3000, 1043857760], isLatest: false, error: { message: 'sem rede' } }),
    );
    const linhas: string[] = [];
    const conexao = await conectar(base(pasta, lib, linhas));
    assert.equal(configs.length, 1);
    assert.equal('version' in configs[0]!, false, 'a constante embutida devolvida pela falha NAO e repassada como se fosse viva');
    assert.ok(linhas.some((l) => l.includes('nao consegui a versao viva')), linhas.join('\n'));
    conexao.parar();
  }));

test('biblioteca sem a funcao de versao: o socket nasce como sempre nasceu e o log nao fala de versao', () =>
  comPasta(async (pasta) => {
    const { configs, lib } = biblioteca();
    const linhas: string[] = [];
    const conexao = await conectar(base(pasta, lib, linhas));
    assert.equal(configs.length, 1);
    assert.equal('version' in configs[0]!, false);
    assert.deepEqual(linhas.filter((l) => l.includes('[versao]')), []);
    conexao.parar();
  }));

test('vinculo de outra conta: recusa antes de abrir e NAO busca a versao', () =>
  comPasta(async (pasta) => {
    let buscas = 0;
    const { configs, lib } = biblioteca(() => {
      buscas += 1;
      return Promise.resolve({ version: VIVA, isLatest: true });
    });
    lib.useMultiFileAuthState = () => Promise.resolve({ state: { creds: { me: { id: 'x:1@s.whatsapp.net' } } }, saveCreds: () => undefined });
    const conexao = await conectar({ ...base(pasta, lib), aoIdentificar: () => 'recusar' as const });
    assert.equal(configs.length, 0);
    assert.equal(buscas, 0);
    conexao.parar();
  }));

/** O resolvedor injetado: conta as renovacoes; a da SUBIDA mantem a inicial e as da queda trazem a nova. */
function resolvedorFalso(inicial: number[] | undefined, depois: number[] | undefined) {
  let versao = inicial === undefined ? undefined : ([inicial[0]!, inicial[1]!, inicial[2]!] as const);
  const chamadas: string[] = [];
  const r: ResolvedorDeVersao = {
    atual: () => versao,
    renovar: () => {
      chamadas.push('renovar');
      if (chamadas.length >= 2 && depois !== undefined) versao = [depois[0]!, depois[1]!, depois[2]!];
      return Promise.resolve();
    },
  };
  return { r, chamadas };
}

for (const codigo of [405, 503, 428]) {
  test(`a queda (${codigo}) renova a versao NA HORA e a religacao anuncia a nova`, () =>
    comPasta(async (pasta) => {
      mock.timers.enable({ apis: ['setTimeout'] });
      try {
        const { configs, eventos, lib } = biblioteca();
        const { r, chamadas } = resolvedorFalso(VIVA, NOVA);
        const conexao = await conectar({ ...base(pasta, lib), versaoDoCliente: r });
        assert.deepEqual(chamadas, ['renovar'], 'a subida renova uma vez');
        assert.deepEqual(configs[0]!.version, [2, 3000, 1056776232]);

        eventos[0]!.get('connection.update')?.({
          connection: 'close',
          lastDisconnect: { error: { output: { statusCode: codigo } } },
        });
        assert.deepEqual(chamadas, ['renovar', 'renovar'], 'renovou assim que caiu, sem esperar o tempo da religacao');
        assert.equal(configs.length, 1, 'ainda nao religou');

        mock.timers.tick(5_000);
        assert.equal(configs.length, 2);
        assert.deepEqual(configs[1]!.version, NOVA, 'a religacao anuncia a versao que a queda renovou');
        conexao.parar();
      } finally {
        mock.timers.reset();
      }
    }));
}

test('deslogado: nao renova, porque nao ha religacao', () =>
  comPasta(async (pasta) => {
    const { eventos, lib } = biblioteca();
    const { r, chamadas } = resolvedorFalso(VIVA, undefined);
    // O deslogado MOVE a pasta do vinculo para `-obsoleto-`; numa pasta que nao existe o `rename` falha de forma tratada e
    // o teste nao deixa resto no disco. O desfecho que importa e o `aoTerminar`.
    let terminou = '';
    const conexao = await conectar({
      ...base(pasta, lib),
      pastaDoVinculo: join(pasta, 'inexistente'),
      aoTerminar: (m: string) => (terminou = m),
      versaoDoCliente: r,
    });
    eventos[0]!.get('connection.update')?.({
      connection: 'close',
      lastDisconnect: { error: { output: { statusCode: 401 } } },
    });
    assert.match(terminou, /invalidado/);
    assert.deepEqual(chamadas, ['renovar'], 'so a da subida');
    conexao.parar();
  }));

test('a queda renova mesmo se a renovacao devolve uma promessa que nunca termina: a religacao nao espera por ela', () =>
  comPasta(async (pasta) => {
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
      const { configs, eventos, lib } = biblioteca();
      let chamadas = 0;
      const r: ResolvedorDeVersao = {
        atual: () => [2, 3000, 1056776232],
        renovar: () => {
          chamadas += 1;
          return chamadas === 1 ? Promise.resolve() : new Promise<void>(() => undefined);
        },
      };
      const conexao = await conectar({ ...base(pasta, lib), versaoDoCliente: r });
      eventos[0]!.get('connection.update')?.({ connection: 'close', lastDisconnect: { error: { output: { statusCode: 405 } } } });
      mock.timers.tick(5_000);
      assert.equal(configs.length, 2, 'religou no tempo de sempre, com a versao que tinha');
      conexao.parar();
    } finally {
      mock.timers.reset();
    }
  }));
