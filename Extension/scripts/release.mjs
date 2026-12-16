import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
const { version } = JSON.parse(readFileSync(join(root, "dist/manifest.json"), "utf8"));
const site = loadEnv("production", root).VITE_SITE_URL || "http://localhost:5173";

const name = `vocabulary-extension-${version}`;
const folder = join(root, "release", name);
const archive = `${folder}.zip`;

rmSync(folder, { recursive: true, force: true });
rmSync(archive, { force: true });
mkdirSync(folder, { recursive: true });

cpSync(join(root, "dist"), join(folder, "extension"), { recursive: true });

const instructions = readFileSync(join(root, "scripts/INSTALL.html"), "utf8");

writeFileSync(join(folder, "INSTALL.html"), instructions.replaceAll("{{version}}", version).replaceAll("{{site}}", site));

const content = ["INSTALL.html", "extension"];

if (process.platform === "win32") {
	execFileSync(join(process.env.SystemRoot, "System32/tar.exe"), ["-a", "-cf", archive, ...content], { cwd: folder });
} else {
	execFileSync("zip", ["-qr", archive, ...content], { cwd: folder });
}

console.log(`The release for the site ${site} is in release/${name} and release/${name}.zip`);
