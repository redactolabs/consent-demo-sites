#!/usr/bin/env node
// Every demo carries its own copy of the server, so a fork of one folder runs on
// its own. shared/server is the source; this script keeps the copies identical.
//
//   node scripts/sync-servers.mjs          copy shared/server into every demo
//   node scripts/sync-servers.mjs --check  exit 1 if any copy has drifted (CI)
//
// Edit shared/server, never a demo's server/ folder: the next sync overwrites it.

import { cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = join(ROOT, "shared", "server");
const DEMOS = ["react", "javascript", "angular", "react-native", "flutter", "ios", "android"];

// Built output, installs and local secrets are each copy's own business.
const SKIP = new Set(["node_modules", "dist", ".env"]);

function files(dir, base = dir) {
  return readdirSync(dir).flatMap((name) => {
    if (SKIP.has(name)) return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path, base) : [relative(base, path)];
  });
}

const check = process.argv.includes("--check");
const sourceFiles = files(SOURCE).sort();
const problems = [];

for (const demo of DEMOS) {
  const demoDir = join(ROOT, demo);
  if (!existsSync(demoDir)) {
    problems.push(`${demo}/ is missing`);
    continue;
  }
  const target = join(demoDir, "server");

  if (check) {
    const targetFiles = existsSync(target) ? files(target).sort() : [];
    const extra = targetFiles.filter((file) => !sourceFiles.includes(file));
    for (const file of extra) problems.push(`${demo}/server/${file} is not in shared/server`);
    for (const file of sourceFiles) {
      const copy = join(target, file);
      if (!existsSync(copy)) problems.push(`${demo}/server/${file} is missing`);
      else if (!readFileSync(copy).equals(readFileSync(join(SOURCE, file)))) {
        problems.push(`${demo}/server/${file} differs from shared/server/${file}`);
      }
    }
    continue;
  }

  // Replace the tracked files but keep the copy's node_modules, dist and .env.
  if (existsSync(target)) {
    for (const file of files(target)) rmSync(join(target, file));
  }
  for (const file of sourceFiles) {
    cpSync(join(SOURCE, file), join(target, file), { recursive: true });
  }
  console.log(`synced ${demo}/server`);
}

if (problems.length > 0) {
  console.error(problems.map((problem) => `  ✗ ${problem}`).join("\n"));
  console.error(check ? "\nRun: node scripts/sync-servers.mjs" : "");
  process.exit(1);
}
if (check) console.log(`All ${DEMOS.length} demo servers match shared/server.`);
