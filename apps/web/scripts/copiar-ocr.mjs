/**
 * Copia para public/ocr/ os arquivos que a leitura da foto da conta usa no navegador (tesseract.js), para o site
 * servir tudo de si mesmo: nada vem de CDN de terceiros (CSP 'self', A10 da seguranca). Roda antes do build e do dev;
 * a pasta fica fora do git (são ~13 MB que só mudam com a versão do pacote).
 *
 * - worker.min.js: o worker do tesseract.js;
 * - tesseract-core-*-lstm.wasm.js: o motor, em três sabores (o worker escolhe pelo que o celular aguenta: relaxed SIMD,
 *   SIMD ou nenhum). Só o "lstm": a leitura usa só o modelo LSTM, menor;
 * - por.traineddata.gz: o português, versão "best_int" (1,4 MB), a menor que lê bem números e acentos.
 *
 * Tudo vai para public/ocr/<versão do tesseract.js>/ (B2 da seguranca): com o nome igual, o celular usaria a cópia
 * antiga guardada (uma semana) depois de uma atualização, e o português do IndexedDB nunca seria trocado. A versão
 * também está em src/infraestrutura/ocr/navegador.ts (VERSAO_DO_MOTOR); o teste de unidade confere que batem.
 */
import { copyFileSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const aqui = dirname(fileURLToPath(import.meta.url));
const doSite = createRequire(join(aqui, "..", "package.json"));
const pastaDoTesseract = dirname(doSite.resolve("tesseract.js/package.json"));
const versao = JSON.parse(readFileSync(join(pastaDoTesseract, "package.json"), "utf8")).version;
const raiz = join(aqui, "..", "public", "ocr");
const destino = join(raiz, versao);
// O núcleo é dependência do tesseract.js (o pnpm não o deixa visível para o site): resolve a partir dele.
const pastaDoNucleo = dirname(createRequire(join(pastaDoTesseract, "package.json")).resolve("tesseract.js-core/package.json"));
const pastaDoPortugues = dirname(doSite.resolve("@tesseract.js-data/por/package.json"));

const ARQUIVOS = [
  [join(pastaDoTesseract, "dist", "worker.min.js"), "worker.min.js"],
  ...["tesseract-core-relaxedsimd-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js", "tesseract-core-lstm.wasm.js"].map((nome) => [join(pastaDoNucleo, nome), nome]),
  [join(pastaDoPortugues, "4.0.0_best_int", "por.traineddata.gz"), "por.traineddata.gz"],
];

// Versões antigas saem: só a de agora vai para o ar.
rmSync(raiz, { recursive: true, force: true });
mkdirSync(destino, { recursive: true });
for (const [origem, nome] of ARQUIVOS) copyFileSync(origem, join(destino, nome));
console.log(`Leitura da conta: ${ARQUIVOS.length} arquivos em public/ocr/${versao}/`);
