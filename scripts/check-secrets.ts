import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const skippedDirectories = new Set([".git", ".next", "node_modules", "out", "public"]);
const scannedExtensions = new Set([".ts", ".tsx", ".js", ".mjs", ".json", ".md", ".txt", ".sql", ".html", ".css", ".example"]);
const patterns = [
  { name: "WooCommerce consumer key", expression: /ck_[A-Za-z0-9]{16,}/ },
  { name: "WooCommerce consumer secret", expression: /cs_[A-Za-z0-9]{16,}/ },
  { name: "live Stripe key", expression: /(?:sk|rk|pk)_live_[A-Za-z0-9]{16,}/ },
  { name: "placeholder admin password", expression: new RegExp("CHANGE_ME_" + "STRONG_PASSWORD") }
];

async function collectFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      if (!skippedDirectories.has(entry.name)) {
        files.push(...await collectFiles(fullPath));
      }
      continue;
    }

    if (/^\.env($|\.)/.test(entry.name) && entry.name !== ".env.example") {
      continue;
    }

    if (scannedExtensions.has(path.extname(entry.name))) {
      files.push(fullPath);
    }
  }

  return files;
}

async function main(): Promise<void> {
  let findings = 0;

  for (const file of await collectFiles(root)) {
    const content = await readFile(file, "utf8");
    const lines = content.split(/\r?\n/);

    lines.forEach((line, index) => {
      for (const pattern of patterns) {
        if (pattern.expression.test(line)) {
          console.error(`${path.relative(root, file)}:${index + 1}: ${pattern.name}`);
          findings += 1;
        }
      }
    });
  }

  if (findings > 0) {
    console.error(`${findings} potential secret finding(s)`);
    process.exitCode = 1;
    return;
  }

  console.log("No potential secrets found");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
