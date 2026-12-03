/**
 * O ajudante da apresentacao do dispositivo que as bibliotecas FALSAS dos testes oferecem (#1641): o `conectar` recusa a
 * biblioteca que nao o tem. Devolve a mesma forma da real (sistema, navegador, versao), com valores sinteticos.
 */
export const BROWSERS_FALSO = {
  ubuntu: (navegador: string): readonly string[] => ['Ubuntu', navegador, '22.04.4'],
};
