// Copies the OCR library into public/vendor, from where Vite puts it into the
// build: Manifest V3 does not allow loading code from the internet.
import { cpSync, mkdirSync, rmSync } from "node:fs";

const from = (path) => new URL(`../node_modules/${path}`, import.meta.url);
const to = (path) => new URL(`../public/vendor/${path}`, import.meta.url);

rmSync(to(""), { recursive: true, force: true });
mkdirSync(to("core"), { recursive: true });
mkdirSync(to("lang"), { recursive: true });

for (const file of ["tesseract.min.js", "worker.min.js"]) {
	cpSync(from(`tesseract.js/dist/${file}`), to(file));
}

// The worker picks one of these by the SIMD support of the browser.
for (const variant of ["lstm", "simd-lstm", "relaxedsimd-lstm"]) {
	const file = `tesseract-core-${variant}.wasm.js`;
	cpSync(from(`tesseract.js-core/${file}`), to(`core/${file}`));
}

cpSync(
	from("@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz"),
	to("lang/eng.traineddata.gz"),
);

console.log("OCR files copied to public/vendor/");
