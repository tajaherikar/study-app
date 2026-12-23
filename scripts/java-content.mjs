// Java lesson pipeline.
//   node scripts/java-content.mjs verify [slug...]  compile + run every Java sample, diff against shown output
//   node scripts/java-content.mjs seed              upsert content/java/*.md into the database
import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { loadLessons } from './lib/java-lessons.mjs';
import { resolveDeps } from './lib/java-deps.mjs';

const run = promisify(execFile);
const mode = process.argv[2];
const only = process.argv.slice(3);

const javaHome = process.env.JAVA_HOME;
const javac = javaHome ? path.join(javaHome, 'bin', 'javac') : 'javac';
const java = javaHome ? path.join(javaHome, 'bin', 'java') : 'java';

const normalize = (s) =>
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

async function runFence(fence) {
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

async function verify() {
  const lessons = (await loadLessons()).filter((l) => only.length === 0 || only.includes(l.slug));
  let checked = 0;
  const failures = [];
  for (const lesson of lessons) {
    for (const [n, fence] of lesson.fences.entries()) {
      if (fence.noRun) continue;
      checked++;
      const label = `${lesson.file} sample #${n + 1}${fence.title ? ` "${fence.title}"` : ''}`;
      const res = await runFence(fence);
      if (!res.ok) {
        failures.push(`${label}: ${res.message}`);
        continue;
      }
      if (fence.output !== undefined && normalize(res.stdout) !== normalize(fence.output)) {
        failures.push(
          `${label}: output mismatch\n--- shown ---\n${normalize(fence.output)}\n--- actual ---\n${normalize(res.stdout)}`
        );
      } else if (fence.title && fence.output === undefined) {
        failures.push(`${label}: titled example has no output block`);
      }
    }
  }
  console.log(`Checked ${checked} Java samples in ${lessons.length} lessons.`);
  if (failures.length) {
    console.error(`\n${failures.length} FAILED:\n`);
    for (const f of failures) console.error(`* ${f}\n`);
    process.exit(1);
  }
  console.log('All samples compiled, ran, and matched their shown output.');
}

async function seed() {
  const { config: loadEnv } = await import('dotenv');
  const { PrismaClient } = await import('@prisma/client');
  const { PrismaPg } = await import('@prisma/adapter-pg');
  const { Pool } = await import('pg');
  loadEnv({ path: '.env', quiet: true });
  loadEnv({ path: '.env.local', quiet: true });
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL must be set.');

  const lessons = await loadLessons();
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  try {
    const topic = await prisma.topic.upsert({
      where: { title: 'Java Fundamentals' },
      update: {},
      create: {
        title: 'Java Fundamentals',
        description:
          'Build a foundation in Java programs, types, control flow, classes, and collections.',
        order: 12,
      },
    });

    // Pass 1: lessons + ids, so lesson:slug links can be resolved in pass 2.
    const ids = new Map();
    for (const l of lessons) {
      const data = {
        description: l.meta.description,
        order: l.meta.order,
        difficulty: l.meta.difficulty,
        estimatedTime: l.meta.estimatedTime,
      };
      const sub = await prisma.subtopic.upsert({
        where: { topicId_title: { topicId: topic.id, title: l.meta.title } },
        update: data,
        create: { topicId: topic.id, title: l.meta.title, ...data },
      });
      ids.set(l.slug, sub.id);
    }

    const resolveLinks = (text) =>
      text.replace(/\]\(lesson:([\w-]+)\)/g, (_, slug) => `](/topics/${topic.id}/subtopics/${ids.get(slug)})`);

    for (const l of lessons) {
      const subtopicId = ids.get(l.slug);
      const keep = [];
      for (const [bi, b] of l.blocks.entries()) {
        const data = {
          subtopicId,
          title: b.title,
          type: b.type,
          content: resolveLinks(b.content),
          order: bi + 1,
        };
        const existing = await prisma.contentBlock.findFirst({ where: { subtopicId, title: b.title } });
        const block = existing
          ? await prisma.contentBlock.update({ where: { id: existing.id }, data })
          : await prisma.contentBlock.create({ data });
        keep.push(block.id);

        await prisma.codeExample.deleteMany({ where: { contentBlockId: block.id } });
        for (const [ei, ex] of b.examples.entries()) {
          await prisma.codeExample.create({
            data: {
              contentBlockId: block.id,
              title: ex.title,
              code: ex.code,
              language: 'java',
              output: ex.output ?? null,
              explanation: ex.explanation ?? null,
              order: ei + 1,
            },
          });
        }
      }
      // Lessons managed here own their blocks: drop ones removed from the file.
      await prisma.contentBlock.deleteMany({ where: { subtopicId, id: { notIn: keep } } });
    }
    console.log(`Seeded ${lessons.length} Java lessons from content/java.`);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

if (mode === 'verify') await verify();
else if (mode === 'seed') await seed();
else {
  console.error('Usage: node scripts/java-content.mjs <verify|seed> [slug...]');
  process.exit(1);
}
