/**
 * Fato do MAP.md em duas partes legíveis: um título humano (linha da chave, corte no
 * fim) e um complemento (linha cinza, no lugar do arquivo de origem). A string crua
 * ("PAGE | /empresa/[id]/demonstracoes/[ano] | demonstrações contábeis do ano") com o
 * separador " | " destoava das linhas de símbolo, que já são nome em cima e caminho embaixo.
 *
 * - "TIPO | rota | descrição" → título: a descrição; complemento: a rota.
 * - "Nome | detalhes…"        → título: o nome (ou o caminho); complemento: os detalhes.
 * - frase solta               → título: a frase; complemento: vazio (o arquivo de origem).
 */
export function factParts(key: string): { title: string; sub: string } {
  const parts = key.split(" | ").map((p) => p.trim()).filter(Boolean);
  if (parts.length > 1 && /^[A-Z_]+$/.test(parts[0])) {
    const route = parts[1] ?? "";
    const desc = parts.slice(2).join(" · ");
    return desc ? { title: cap(desc), sub: route } : { title: route, sub: "" };
  }
  if (parts.length > 1) return { title: parts[0], sub: parts.slice(1).join(" · ") };
  return { title: key, sub: "" };
}

const cap = (s: string) => s.charAt(0).toLocaleUpperCase("pt-BR") + s.slice(1);
