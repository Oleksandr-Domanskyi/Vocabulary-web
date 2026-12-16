import { cpSync, mkdirSync, rmSync } from "node:fs";

const from = (path) => new URL(`../node_modules/${path}`, import.meta.url);
const to = (path) => new URL(`../public/vendor/${path}`, import.meta.url);

rmSync(to(""), { recursive: true, force: true });
mkdirSync(to("core"), { recursive: true });
mkdirSync(to("lang"), { recursive: true });
mkdirSync(to("pdf"), { recursive: true });

for (const file of ["tesseract.min.js", "worker.min.js"]) {
	cpSync(from(`tesseract.js/dist/${file}`), to(file));
}

for (const variant of ["lstm", "simd-lstm", "relaxedsimd-lstm"]) {
	const file = `tesseract-core-${variant}.wasm.js`;
	cpSync(from(`tesseract.js-core/${file}`), to(`core/${file}`));
}

cpSync(
	from("@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz"),
	to("lang/eng.traineddata.gz"),
);

cpSync(from("pdfjs-dist/legacy/build/pdf.worker.min.mjs"), to("pdf/pdf.worker.min.mjs"));

for (const folder of ["cmaps", "standard_fonts", "wasm", "iccs"]) {
	cpSync(from(`pdfjs-dist/${folder}`), to(`pdf/${folder}`), { recursive: true });
}

console.log("OCR and PDF files copied to public/vendor/");
