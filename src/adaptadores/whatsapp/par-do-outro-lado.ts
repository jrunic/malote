/**
 * O PONTO ÚNICO de leitura do telefone do outro lado de um endereço opaco (#1641).
 *
 * A Fonte manda, junto da Mensagem e do contato da agenda, o outro endereço da mesma pessoa. A biblioteca em uso (6.7.24)
 * o chama de `senderPn` (Conversa direta) e `participantPn` (autor de Conversa coletiva); a linha 7.x o chama de
 * `remoteJidAlt` e `participantAlt` e, nela, ele é a OUTRA forma: o telefone quando o endereço principal é opaco, mas
 * opaco quando o principal é o telefone. Por isso o nome não basta: só vale o par na DIREÇÃO certa (o principal é opaco e
 * a outra forma tem a forma inteira de telefone). Qualquer outra combinação não é par, não conta e não grava.
 *
 * Puro: não toca o Acervo. A contagem, o aprendizado ao vivo, a agenda e o estoque chamam estas funções e nenhum deles
 * cita nome de campo da biblioteca.
 */

/** Telefone INTEIRO: dígitos e o sufixo de telefone, sem sufixo de aparelho (`<numero>:<n>@...`). */
export const TELEFONE = /^\d+@s\.whatsapp\.net$/;

/** A forma opaca do endereço. Substring não serve: tem de ser o sufixo. */
export function ehOpaco(endereco: string | undefined): endereco is string {
  return endereco !== undefined && endereco.endsWith('@lid');
}

export function ehTelefone(valor: unknown): valor is string {
  return typeof valor === 'string' && TELEFONE.test(valor);
}

/** A forma da chave que este módulo lê: só o que importa ao par, nos dois nomes. */
export interface ChaveDoPar {
  remoteJid?: string;
  fromMe?: boolean;
  participant?: string;
  senderPn?: string;
  participantPn?: string;
  remoteJidAlt?: string;
  participantAlt?: string;
}

export type LeituraDoPar =
  | { estado: 'sem-campo' }
  | { estado: 'nao-vale' }
  | { estado: 'conflito'; antigo: string; novo: string }
  | { estado: 'par'; telefone: string };

type DoisNomes = { tipo: 'ausente' } | { tipo: 'conflito'; antigo: string; novo: string } | { tipo: 'valor'; valor: string };

/** Os dois nomes do mesmo campo. Vazio conta como ausente; os dois presentes e diferentes são conflito. */
function dosDoisNomes(antigo: unknown, novo: unknown): DoisNomes {
  const a = typeof antigo === 'string' && antigo.length > 0 ? antigo : undefined;
  const n = typeof novo === 'string' && novo.length > 0 ? novo : undefined;
  if (a === undefined && n === undefined) return { tipo: 'ausente' };
  if (a !== undefined && n !== undefined && a !== n) return { tipo: 'conflito', antigo: a, novo: n };
  return { tipo: 'valor', valor: (a ?? n) as string };
}

function decidir(principalEhOpaco: boolean, antigo: unknown, novo: unknown): LeituraDoPar {
  if (!principalEhOpaco) return { estado: 'nao-vale' };
  const campo = dosDoisNomes(antigo, novo);
  if (campo.tipo === 'ausente') return { estado: 'sem-campo' };
  if (campo.tipo === 'conflito') return { estado: 'conflito', antigo: campo.antigo, novo: campo.novo };
  return ehTelefone(campo.valor) ? { estado: 'par', telefone: campo.valor } : { estado: 'nao-vale' };
}

/** Conversa DIRETA: o endereço da Conversa é opaco e a Mensagem é RECEBIDA (a enviada nunca ensina). */
export function leituraDaDireta(chave: ChaveDoPar): LeituraDoPar {
  if (chave.fromMe === true) return { estado: 'nao-vale' };
  return decidir(ehOpaco(chave.remoteJid), chave.senderPn, chave.remoteJidAlt);
}

/** Conversa COLETIVA: o autor é opaco. */
export function leituraDaColetiva(chave: ChaveDoPar): LeituraDoPar {
  return decidir(ehOpaco(chave.participant), chave.participantPn, chave.participantAlt);
}

/** A contagem CRUA da vigilância: o campo veio, em qualquer dos dois nomes, valesse ou não. */
export function presencaDoCampoDaDireta(chave: ChaveDoPar): boolean {
  return chave.senderPn !== undefined || chave.remoteJidAlt !== undefined;
}

export function presencaDoCampoDaColetiva(chave: ChaveDoPar): boolean {
  return chave.participantPn !== undefined || chave.participantAlt !== undefined;
}

/** A chave de um Conteúdo Bruto guardado (o evento inteiro, em texto), ou `undefined` se ilegível ou sem chave. */
export function chaveDoBruto(bruto: string | null): ChaveDoPar | undefined {
  if (bruto === null) return undefined;
  let cru: unknown;
  try {
    cru = JSON.parse(bruto);
  } catch {
    return undefined;
  }
  const chave = (cru as { key?: unknown } | null)?.key;
  return chave !== null && typeof chave === 'object' ? (chave as ChaveDoPar) : undefined;
}

/**
 * O par de um contato da agenda, com a MESMA regra de direcao da chave: o `lid` e opaco e o telefone (em `jid` na 6.7.24 ou em
 * `phoneNumber` na 7.x) tem a forma inteira de telefone. Os dois nomes divergentes, ou so um valor fora da forma, nao sao par.
 */
export function parDoContato(contato: Record<string, unknown>): { opaco: string; telefone: string } | undefined {
  const lid = contato['lid'];
  if (!ehOpaco(typeof lid === 'string' ? lid : undefined)) return undefined;
  const campo = dosDoisNomes(contato['jid'], contato['phoneNumber']);
  if (campo.tipo !== 'valor' || !ehTelefone(campo.valor)) return undefined;
  return { opaco: lid as string, telefone: campo.valor };
}
