import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backupFalso, paraCoreData } from './ajuda/material-falso.js';
import { lerMaterial } from '../src/adaptadores/whatsapp/material.js';
import type { Acervo } from '../src/nucleo/acervo.js';
import { cenario } from './ajuda/acervo.js';
import { aplicarNomesDePerfil } from '../src/adaptadores/whatsapp/nomes-de-perfil.js';
import { registrarIdentificadorDeWhatsapp } from '../src/adaptadores/whatsapp/endereco-de-whatsapp.js';
import { registrarNome, nomesDoIdentificador, nomeDoIdentificador } from '../src/nucleo/identidade.js';
import { identificarPorValor } from '../src/nucleo/identificar.js';
import { aprenderCorrespondencia } from '../src/nucleo/correspondencia.js';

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

const INSTANTE = '2026-04-27T13:03:00.000Z';
const PRECEDENCIA = { porOrigem: { whatsapp: 100 }, catalogoPreferido: null };

function comIdentificadores(valores: string[], fn: (acervo: Acervo) => void): void {
  const c = cenario();
  try {
    const { acervo } = c.novoInquilino('Titular');
    for (const v of valores) {
      const r = registrarIdentificadorDeWhatsapp(acervo, v);
      assert.ok(r, `identificador ${v}`);
    }
    fn(acervo);
  } finally {
    c.limpar();
  }
}

test('ensaio: classifica vazio, repete o número, desconhecido e curto, e não escreve nada', () => {
  comIdentificadores(
    ['5565900000001@s.whatsapp.net', '5565900000002@s.whatsapp.net', '5565900000003@s.whatsapp.net', '5565900000004@s.whatsapp.net'],
    (acervo) => {
      const antes = acervo.db.prepare('SELECT COUNT(*) AS n FROM atribuicoes_de_nome').get() as { n: number };
      const c = aplicarNomesDePerfil(
        acervo,
        [
          { endereco: '5565900000001@s.whatsapp.net', nome: 'Pessoa A' },
          { endereco: '5565900000002@s.whatsapp.net', nome: '   ' },
          { endereco: '5565900000003@s.whatsapp.net', nome: '+55 65 90000-0003' },
          { endereco: '5565900000004@s.whatsapp.net', nome: '.' },
          { endereco: '5565900000099@s.whatsapp.net', nome: 'Pessoa Z' },
          { endereco: '5565900000098@bot', nome: 'Assistente' },
        ],
        { instante: INSTANTE, comEfeito: false, precedencia: PRECEDENCIA },
      );
      assert.equal(c.candidatos, 6);
      assert.equal(c.vazios, 1);
      assert.equal(c.repetemONumero, 1);
      assert.equal(c.enderecosDesconhecidos, 2, 'o endereço que o Acervo não tem e o do assistente');
      assert.equal(c.curtos, 1, 'um caractere é contado');
      assert.equal(c.criadas, 2, 'Pessoa A e o nome de um caractere seriam criados');
      assert.equal(c.semNomeAntes, 2);
      const depois = acervo.db.prepare('SELECT COUNT(*) AS n FROM atribuicoes_de_nome').get() as { n: number };
      assert.equal(depois.n, antes.n, 'ensaio não escreve');
    },
  );
});

test('o assistente automático é recusado pelo sufixo, mesmo se o Acervo o tiver como Identificador', () => {
  comIdentificadores(['5565900000097@bot'], (acervo) => {
    const c = aplicarNomesDePerfil(acervo, [{ endereco: '5565900000097@bot', nome: 'Assistente' }], {
      instante: INSTANTE,
      comEfeito: false,
    });
    assert.equal(c.enderecosDesconhecidos, 1);
    assert.equal(c.criadas, 0);
  });
});

test('casamento: nono dígito nas duas formas acha o Identificador que o Acervo tem, sem aprender par', () => {
  // O Acervo guarda a forma de 13 dígitos; o backup traz a de 12.
  comIdentificadores(['5565991110005@s.whatsapp.net'], (acervo) => {
    const pares = () =>
      (acervo.db.prepare('SELECT COUNT(*) AS n FROM correspondencias_de_endereco').get() as { n: number }).n;
    const antes = pares();
    const c = aplicarNomesDePerfil(acervo, [{ endereco: '556591110005@s.whatsapp.net', nome: 'Pessoa N' }], {
      instante: INSTANTE,
      comEfeito: false,
      precedencia: PRECEDENCIA,
    });
    assert.equal(c.enderecosDesconhecidos, 0, 'a forma de 12 dígitos casa com a de 13 que o Acervo guarda');
    assert.equal(c.criadas, 1);
    assert.equal(pares(), antes, 'o ensaio não aprende par');
  });
});

test('casamento: com o par do opaco aprendido, cada forma recebe o nome do seu endereço, sem inferir um do outro', () => {
  comIdentificadores(['5565991110006@s.whatsapp.net', '1000000000011@lid'], (acervo) => {
    aprenderCorrespondencia(acervo, {
      fonte: 'whatsapp',
      alternativo: '1000000000011@lid',
      canonico: '5565991110006@s.whatsapp.net',
    });
    const c = aplicarNomesDePerfil(
      acervo,
      [
        { endereco: '5565991110006@s.whatsapp.net', nome: 'Pessoa O' },
        { endereco: '1000000000011@lid', nome: 'Pessoa O' },
      ],
      { instante: INSTANTE, comEfeito: false, precedencia: PRECEDENCIA },
    );
    assert.equal(c.criadas, 2, 'as duas formas existem como Identificador: as duas ganham');
  });
});

test('ensaio e efeito concordam quando duas linhas do Material casam com o mesmo Identificador', () => {
  const material = [
    { endereco: '5565900000051@s.whatsapp.net', nome: 'Pessoa D' },
    { endereco: '1000000000051@lid', nome: 'Pessoa D' },
  ];
  const montar = (): { acervo: Acervo; limpar: () => void } => {
    const c = cenario();
    const { acervo } = c.novoInquilino('Titular');
    assert.ok(registrarIdentificadorDeWhatsapp(acervo, '5565900000051@s.whatsapp.net'));
    // O opaco NÃO existe como Identificador, e tem par com o número: as duas linhas casam com o mesmo Identificador.
    aprenderCorrespondencia(acervo, {
      fonte: 'whatsapp',
      alternativo: '1000000000051@lid',
      canonico: '5565900000051@s.whatsapp.net',
    });
    return { acervo, limpar: () => c.limpar() };
  };
  const ensaio = montar();
  const efeito = montar();
  try {
    const a = aplicarNomesDePerfil(ensaio.acervo, material, { instante: INSTANTE, comEfeito: false, precedencia: PRECEDENCIA });
    const b = aplicarNomesDePerfil(efeito.acervo, material, { instante: INSTANTE, comEfeito: true, precedencia: PRECEDENCIA });
    assert.equal(a.criadas, 1);
    assert.equal(a.jaExistiam, 1);
    assert.deepEqual(a, b, 'o ensaio relata exatamente o que o efeito faz');
  } finally {
    ensaio.limpar();
    efeito.limpar();
  }
});

test('número com as DUAS formas gravadas: o nome de cada forma vai ao seu Identificador', () => {
  comIdentificadores(['5565991110061@s.whatsapp.net', '556591110061@s.whatsapp.net'], (acervo) => {
    const c = aplicarNomesDePerfil(acervo, [{ endereco: '556591110061@s.whatsapp.net', nome: 'Pessoa F' }], {
      instante: INSTANTE,
      comEfeito: true,
      precedencia: PRECEDENCIA,
    });
    assert.equal(c.criadas, 1);
    const dono = acervo.db
      .prepare(
        "SELECT i.valor AS valor FROM atribuicoes_de_nome a JOIN identificadores i ON i.id = a.identificador_id WHERE a.nome = 'Pessoa F'",
      )
      .get() as { valor: string };
    assert.equal(dono.valor, '556591110061@s.whatsapp.net', 'o endereço cru vence: não se infere uma forma da outra');
  });
});

test('ensaio: gêmea já existente é contada como já existente, não como a criar', () => {
  comIdentificadores(['5565900000007@s.whatsapp.net'], (acervo) => {
    const id = (acervo.db.prepare('SELECT id FROM identificadores').get() as { id: string }).id;
    registrarNome(acervo, { identificadorId: id, origem: 'whatsapp', nome: 'Pessoa G', autoridade: 'terceiro' });
    const c = aplicarNomesDePerfil(acervo, [{ endereco: '5565900000007@s.whatsapp.net', nome: 'Pessoa G' }], {
      instante: INSTANTE,
      comEfeito: false,
      precedencia: PRECEDENCIA,
    });
    assert.equal(c.jaExistiam, 1);
    assert.equal(c.criadas, 0);
    assert.equal(nomesDoIdentificador(acervo, id).length, 1);
  });
});

const CONTAGENS_QUE_NAO_PODEM_CRESCER = ['pessoas', 'identificadores', 'conversas', 'participacoes', 'correspondencias_de_endereco'];
function contagens(acervo: Acervo): Record<string, number> {
  const saida: Record<string, number> = {};
  for (const t of CONTAGENS_QUE_NAO_PODEM_CRESCER) {
    saida[t] = (acervo.db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get() as { n: number }).n;
  }
  return saida;
}

test('grava com o instante do Material, autoridade terceiro, e não cria Pessoa, Identificador, Conversa, Participação nem par', () => {
  comIdentificadores(['5565900000011@s.whatsapp.net'], (acervo) => {
    const antes = contagens(acervo);
    const c = aplicarNomesDePerfil(acervo, [{ endereco: '5565900000011@s.whatsapp.net', nome: 'Pessoa H' }], {
      instante: INSTANTE,
      comEfeito: true,
      precedencia: PRECEDENCIA,
    });
    assert.equal(c.criadas, 1);
    const linha = acervo.db
      .prepare('SELECT nome, autoridade, atribuido_em, origem FROM atribuicoes_de_nome')
      .get() as { nome: string; autoridade: string; atribuido_em: string; origem: string };
    assert.deepEqual(linha, { nome: 'Pessoa H', autoridade: 'terceiro', atribuido_em: INSTANTE, origem: 'whatsapp' });
    assert.deepEqual(contagens(acervo), antes);
  });
});

test('o nome que o ouvinte viu DEPOIS do backup continua sendo o mostrado', () => {
  comIdentificadores(['5565900000012@s.whatsapp.net'], (acervo) => {
    const id = (acervo.db.prepare('SELECT id FROM identificadores').get() as { id: string }).id;
    // O ouvinte gravou "Pessoa Nova" em 10/11/2026, depois do backup de 27/04/2026.
    registrarNome(acervo, {
      identificadorId: id,
      origem: 'whatsapp',
      nome: 'Pessoa Nova',
      autoridade: 'terceiro',
      atribuidoEm: '2026-11-10T12:00:00.000Z',
    });
    aplicarNomesDePerfil(acervo, [{ endereco: '5565900000012@s.whatsapp.net', nome: 'Pessoa Velha' }], {
      instante: INSTANTE,
      comEfeito: true,
      precedencia: PRECEDENCIA,
    });
    assert.equal(nomeDoIdentificador(acervo, id, PRECEDENCIA), 'Pessoa Nova');
    // O critério 2 pede a MESMA conclusão pela leitura que o Titular usa: `identificar`.
    const lido = identificarPorValor(acervo, { valor: '5565900000012@s.whatsapp.net' }, PRECEDENCIA);
    assert.equal(lido.identificadores[0]?.nome, 'Pessoa Nova');
  });
});

test('o nome de agenda (titular) vence o de perfil, que fica gravado', () => {
  comIdentificadores(['5565900000013@s.whatsapp.net'], (acervo) => {
    const id = (acervo.db.prepare('SELECT id FROM identificadores').get() as { id: string }).id;
    registrarNome(acervo, { identificadorId: id, origem: 'whatsapp', nome: 'Agenda A', autoridade: 'titular' });
    aplicarNomesDePerfil(acervo, [{ endereco: '5565900000013@s.whatsapp.net', nome: 'Perfil A' }], {
      instante: INSTANTE,
      comEfeito: true,
      precedencia: PRECEDENCIA,
    });
    assert.equal(nomeDoIdentificador(acervo, id, PRECEDENCIA), 'Agenda A');
    assert.equal(nomesDoIdentificador(acervo, id).length, 2);
  });
});

test('segunda execução cria zero, não muda o nome mostrado nem o último avistamento', () => {
  comIdentificadores(['5565900000014@s.whatsapp.net'], (acervo) => {
    const id = (acervo.db.prepare('SELECT id FROM identificadores').get() as { id: string }).id;
    const nomes = [{ endereco: '5565900000014@s.whatsapp.net', nome: 'Pessoa R' }];
    const opcoes = { instante: INSTANTE, comEfeito: true, precedencia: PRECEDENCIA };
    aplicarNomesDePerfil(acervo, nomes, opcoes);
    const antes = acervo.db.prepare('SELECT * FROM atribuicoes_de_nome').all();
    const nomeAntes = nomeDoIdentificador(acervo, id, PRECEDENCIA);
    const c = aplicarNomesDePerfil(acervo, nomes, { ...opcoes, instante: '2026-11-28T00:00:00.000Z' });
    assert.equal(c.criadas, 0);
    assert.equal(c.jaExistiam, 1);
    assert.deepEqual(acervo.db.prepare('SELECT * FROM atribuicoes_de_nome').all(), antes, 'nenhuma linha mudou');
    assert.equal(nomeDoIdentificador(acervo, id, PRECEDENCIA), nomeAntes);
  });
});

test('conhecidos conta os nomes cujo endereço o Acervo resolve; a proporção sai de conhecidos e desconhecidos', () => {
  comIdentificadores(['5565900000021@s.whatsapp.net'], (acervo) => {
    const c = aplicarNomesDePerfil(
      acervo,
      [
        { endereco: '5565900000021@s.whatsapp.net', nome: 'Pessoa K' },
        { endereco: '5565900000022@s.whatsapp.net', nome: 'Pessoa L' },
        { endereco: '5565900000023@s.whatsapp.net', nome: 'Pessoa M' },
        { endereco: '5565900000024@s.whatsapp.net', nome: 'Pessoa N' },
      ],
      { instante: INSTANTE, comEfeito: false },
    );
    assert.equal(c.conhecidos, 1);
    assert.equal(c.enderecosDesconhecidos, 3);
  });
});
