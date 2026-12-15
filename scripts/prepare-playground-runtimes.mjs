import { cp, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const clangPackage = path.join(root, 'node_modules/@live-codes/clang-wasm');
const javaPackage = path.join(root, 'node_modules/@live-codes/java-wasm');
const clangTarget = path.join(root, 'public/playground/clang');
const javaTarget = path.join(root, 'public/playground/java-wasm');

await mkdir(clangTarget, { recursive: true });
await mkdir(javaTarget, { recursive: true });

execFileSync(
  process.execPath,
  [path.join(clangPackage, 'bin/copy-assets.mjs'), clangTarget],
  { cwd: root, stdio: 'inherit' }
);

await cp(
  path.join(clangPackage, 'dist/clang-wasm.global.js'),
  path.join(clangTarget, 'clang-wasm.global.js')
);
await cp(
  path.join(clangPackage, 'LICENSE'),
  path.join(clangTarget, 'LICENSE')
);
await cp(
  path.join(clangPackage, 'THIRD-PARTY-NOTICES.md'),
  path.join(clangTarget, 'THIRD-PARTY-NOTICES.md')
);
await cp(path.join(javaPackage, 'dist'), javaTarget, { recursive: true });
await cp(path.join(javaPackage, 'LICENSE'), path.join(javaTarget, 'LICENSE'));
await cp(
  path.join(javaPackage, 'THIRD-PARTY-NOTICES.md'),
  path.join(javaTarget, 'THIRD-PARTY-NOTICES.md')
);

console.log('Playground WebAssembly runtimes are ready under public/playground/.');
