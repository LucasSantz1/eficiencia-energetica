/**
 * Os nomes dos ícones e a animação de entrada de cada um (ui/Icone.tsx). Fica fora do componente para o teste do
 * arquivo de ícones (test/arquivo-de-icones.test.ts) conferir os nomes sem precisar de JSX.
 *
 * Os nomes dos aparelhos, cômodos e dicas são os do `@ee/core`; os das telas ("casa", "conta-de-luz", "meta"...) são
 * do site. Nome desconhecido vira a tomada ("plug").
 */
/** Animação de entrada de cada ícone. "aparecer" é só o quadradinho crescendo; "partes" é desenhado no Icone.tsx. */
export const ANIMACAO = {
  "air-vent": "balancar",
  "badge-check": "pular",
  "bath": "balancar",
  "bed-double": "aparecer",
  "bike": "tremer",
  "bot": "pular",
  "brush-cleaning": "balancar",
  "cadeado": "partes",
  "cake-slice": "aparecer",
  "car": "tremer",
  "casa": "pular",
  "cctv": "balancar",
  "coffee": "subir",
  "conta-de-luz": "subir",
  "cooking-pot": "subir",
  "cup-soda": "aparecer",
  "dinheiro": "partes",
  "door-open": "aparecer",
  "drill": "tremer",
  "droplet": "cair",
  "droplets": "cair",
  "familia": "pular",
  "fan": "partes",
  "fence": "aparecer",
  "fish": "balancar",
  "flag": "balancar",
  "flame": "acender",
  "gamepad-2": "tremer",
  "gauge": "crescer",
  "glass-water": "aparecer",
  "grafico": "crescer",
  "hand-heart": "pular",
  "heater": "acender",
  "lamp": "acender",
  "lamp-desk": "acender",
  "laptop": "piscar",
  "leitura": "aparecer",
  "lightbulb": "acender",
  "lista": "aparecer",
  "meta": "partes",
  "microwave": "tremer",
  "monitor": "piscar",
  "pino-do-mapa": "cair",
  "plug": "aparecer",
  "plug-zap": "piscar",
  "popcorn": "pular",
  "power": "piscar",
  "printer": "tremer",
  "raio": "piscar",
  "refrigerator": "partes",
  "router": "piscar",
  "sandwich": "aparecer",
  "scissors": "balancar",
  "sem-internet": "piscar",
  "shirt": "balancar",
  "shower-head": "balancar",
  "smartphone": "piscar",
  "snowflake": "girar",
  "sofa": "aparecer",
  "soup": "subir",
  "sparkles": "acender",
  "speaker": "tremer",
  "sun": "girar",
  "thermometer": "subir",
  "timer": "balancar",
  "trees": "balancar",
  "tv": "piscar",
  "tv-minimal": "piscar",
  "utensils-crossed": "aparecer",
  "washing-machine": "tremer",
  "waves": "balancar",
  "wind": "balancar",
} as const satisfies Record<string, "aparecer" | "acender" | "piscar" | "girar" | "balancar" | "tremer" | "subir" | "crescer" | "pular" | "cair" | "partes">;

export type NomeDoIcone = keyof typeof ANIMACAO;

/** Os nomes que vêm do arquivo de ícones (os "partes" são desenhados no Icone.tsx). Usado no teste do arquivo. */
export function nomesNoArquivo(): NomeDoIcone[] {
  return Object.keys(ANIMACAO).filter(ehNomeDoIcone).filter((nome) => ANIMACAO[nome] !== "partes");
}

function ehNomeDoIcone(nome: string): nome is NomeDoIcone {
  return Object.hasOwn(ANIMACAO, nome);
}

export function nomeConhecido(nome: string | undefined): NomeDoIcone {
  return nome !== undefined && ehNomeDoIcone(nome) ? nome : "plug";
}
