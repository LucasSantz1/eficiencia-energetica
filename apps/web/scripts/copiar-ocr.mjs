/**
 * Copia para public/ocr/ os arquivos que a leitura da foto da conta usa no navegador (tesseract.js), para o site
 * servir tudo de si mesmo: nada vem de CDN de terceiros (CSP 'self', A10 da seguranca). Roda antes do build e do dev;
 * a pasta fica fora do git (são ~13 MB que só mudam com a versão do pacote).
 *
 * - worker.min.js: o worker do tesseract.js;
 * - tesseract-core-*-lstm.wasm.js: o motor, em três sabores (o worker escolhe pelo que o celular aguenta: relaxed SIMD,
 *   SIMD ou nenhum). Só o "lstm": a leitura usa só o modelo LSTM, menor;
 * - por.traineddata.gz: o português, versão "best_int" (1,4 MB), a menor que lê bem números e acentos.
 */
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const aqui = dirname(fileURLToPath(import.meta.url));
const destino = join(aqui, "..", "public", "ocr");
const doSite = createRequire(join(aqui, "..", "package.json"));
const pastaDoTesseract = dirname(doSite.resolve("tesseract.js/package.json"));
// O núcleo é dependência do tesseract.js (o pnpm não o deixa visível para o site): resolve a partir dele.
const pastaDoNucleo = dirname(createRequire(join(pastaDoTesseract, "package.json")).resolve("tesseract.js-core/package.json"));
const pastaDoPortugues = dirname(doSite.resolve("@tesseract.js-data/por/package.json"));

const ARQUIVOS = [
  [join(pastaDoTesseract, "dist", "worker.min.js"), "worker.min.js"],
  ...["tesseract-core-relaxedsimd-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js", "tesseract-core-lstm.wasm.js"].map((nome) => [join(pastaDoNucleo, nome), nome]),
  [join(pastaDoPortugues, "4.0.0_best_int", "por.traineddata.gz"), "por.traineddata.gz"],
];

mkdirSync(destino, { recursive: true });
for (const [origem, nome] of ARQUIVOS) copyFileSync(origem, join(destino, nome));
console.log(`Leitura da conta: ${ARQUIVOS.length} arquivos em public/ocr/`);
