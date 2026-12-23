// Run-and-capture helper for JavaScript lesson samples (Node). Mirrors java-runner.mjs.
import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

export const normalize = (s) =>
  s
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .join('\n')
    .trim();

/**
 * Samples run as ES modules (strict mode, top-level await, import) in a temp folder.
 * Flag `cjs` runs the file as a classic CommonJS script instead (sloppy mode, require).
 * `throws` allows a non-zero exit (stdout is still compared). `args=` and `stdin=` work as in Java.
 */
export async function runFence(fence) {
  const dir = await mkdtemp(path.join(tmpdir(), 'js-lesson-'));
  try {
    const file = fence.cjs ? 'main.cjs' : 'main.mjs';
    await writeFile(path.join(dir, file), fence.code);
    return await new Promise((resolve) => {
      const child = execFile(
        process.execPath,
        ['--disable-warning=ExperimentalWarning', file, ...(fence.args ? fence.args.split(/\s+/) : [])],
        { cwd: dir, timeout: 20000, maxBuffer: 1 << 20, encoding: 'utf8' },
        (err, stdout, stderr) => {
          if (err && !fence.allowFailure) {
            resolve({ ok: false, message: `runtime failure (${err.code ?? err.signal}):\n${stderr}`, stdout });
          } else {
            resolve({ ok: true, stdout, stderr });
          }
        }
      );
      child.stdin.end(fence.stdin ?? '');
    });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
