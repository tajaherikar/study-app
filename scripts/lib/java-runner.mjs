// Compile-and-run helper shared by lesson and interview-bank verification.
import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { resolveDeps } from './java-deps.mjs';

const run = promisify(execFile);
const javaHome = process.env.JAVA_HOME;
const javac = javaHome ? path.join(javaHome, 'bin', 'javac') : 'javac';
const java = javaHome ? path.join(javaHome, 'bin', 'java') : 'java';

export const normalize = (s) =>
  s
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .join('\n')
    .trim();

function mainClassName(code) {
  const m = code.match(/public\s+(?:final\s+|abstract\s+|sealed\s+)*(?:class|interface|enum|record)\s+(\w+)/);
  return m ? m[1] : 'Main';
}

// Keep only the stable parts of the JUnit console report: the tree and the test counts (no timings, no stack traces).
function junitSummary(out) {
  const lines = out.split(/\r?\n/);
  const first = lines.findIndex((l) => l.startsWith('╷'));
  // Output printed by the tests themselves comes before the tree.
  const printed = first > 0 ? lines.slice(0, first).filter((l) => !/^\d\d:\d\d:\d\d\.\d+ \[/.test(l)) : [];   // drop timestamped framework log lines
  return [...printed, ...lines.slice(Math.max(first, 0))]
    .filter((l, i) => i < printed.length || /^[╷├│└]/.test(l) || /^\[\s+\d+ tests (found|successful|failed)\s+\]/.test(l))
    .join('\n');
}

export async function runFence(fence) {
  const dir = await mkdtemp(path.join(tmpdir(), 'java-lesson-'));
  try {
    const cls = mainClassName(fence.code);
    const pkg = fence.code.match(/^\s*package\s+([\w.]+)\s*;/m)?.[1];
    const runName = pkg ? `${pkg}.${cls}` : cls;
    await writeFile(path.join(dir, `${cls}.java`), fence.code);
    await mkdir(path.join(dir, 'out'));
    const jars = fence.deps ? await resolveDeps(fence.deps) : [];
    const sep = process.platform === 'win32' ? ';' : ':';
    const compileCp = ['.', ...jars].join(sep);
    const runCp = ['out', ...jars].join(sep);
    const preview = fence.preview ? ['--enable-preview', '--release', '25'] : [];
    try {
      await run(javac, ['-Xlint:all', '-encoding', 'UTF-8', ...(/boot|spring/.test(fence.deps ?? '') ? ['-parameters'] : []), ...preview, '-cp', compileCp, '-d', 'out', `${cls}.java`], {
        cwd: dir,
        timeout: 60000,
      });
    } catch (e) {
      return { ok: false, message: `compile error:\n${e.stderr || e.message}` };
    }
    return await new Promise((resolve) => {
      const child = execFile(
        java,
        [...(fence.preview ? ['--enable-preview'] : []), ...(fence.jvm ? fence.jvm.split(/\s+/) : []), ...(fence.deps?.includes('mockito') ? ['-XX:+EnableDynamicAgentLoading'] : []), '-Dfile.encoding=UTF-8', '-Dstdout.encoding=UTF-8', '-cp', runCp, ...(fence.junit ? ['org.junit.platform.console.ConsoleLauncher', '--disable-banner', '--disable-ansi-colors', '--details=tree', '--select-class', runName] : [runName]), ...(fence.args ? fence.args.split(/\s+/) : [])],
        { cwd: dir, timeout: 20000, maxBuffer: 1 << 20, encoding: 'utf8' },
        (err, stdout, stderr) => {
          if (err && !fence.allowFailure) {
            resolve({ ok: false, message: `runtime failure (${err.code ?? err.signal}):\n${fence.junit ? stdout : stderr}`, stdout });
          } else {
            resolve({ ok: true, stdout: fence.junit ? junitSummary(stdout) : stdout, stderr });
          }
        }
      );
      child.stdin.end(fence.stdin ?? '');
    });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

