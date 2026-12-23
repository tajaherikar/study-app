// Interview question bank tooling.
//   node scripts/interview-content.mjs check   parse content/interview/java/*.md and validate lesson links
//   node scripts/interview-content.mjs verify compile and run every ```java sample in the answers (an ```output fence after it is compared)
//   node scripts/interview-content.mjs seed    upsert the bank into the database
import { loadBank } from './lib/interview-bank.mjs';
import { loadLessons, parseInfo } from './lib/java-lessons.mjs';
import { runFence, normalize } from './lib/java-runner.mjs';

const mode = process.argv[2];

async function check() {
  const bank = await loadBank();
  const lessons = await loadLessons();
  const slugs = new Set(lessons.map((l) => l.slug));
  for (const q of bank) {
    if (q.lesson && !slugs.has(q.lesson)) throw new Error(`"${q.question}": unknown lesson ${q.lesson}`);
  }
  const by = (key) => bank.reduce((m, q) => ((m[q[key]] = (m[q[key]] ?? 0) + 1), m), {});
  console.log(`${bank.length} questions OK`);
  console.log('by level    ', by('difficulty'));
  console.log('by frequency', by('frequency'));
  console.log('by kind     ', by('kind'));
  console.log('by category ', by('category'));
  return { bank, lessons };
}

async function verify() {
  const bank = await loadBank();
  const only = process.argv.slice(3);
  let checked = 0;
  const failures = [];
  for (const q of bank) {
    if (only.length && !only.some((o) => q.file.includes(o))) continue;
    const lines = q.answer.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const open = lines[i].match(/^```(.*)$/);
      if (!open) continue;
      const info = parseInfo(open[1]);
      const code = [];
      for (i++; i < lines.length && !/^```\s*$/.test(lines[i]); i++) code.push(lines[i]);
      if (info.lang !== 'java' || info.flags.has('no-run')) continue;
      let j = i + 1;
      while (j < lines.length && lines[j].trim() === '') j++;
      let output;
      if (/^```output\s*$/.test(lines[j] ?? '')) {
        const out = [];
        for (j++; j < lines.length && !/^```\s*$/.test(lines[j]); j++) out.push(lines[j]);
        output = out.join('\n');
      }
      checked++;
      const fence = {
        code: code.join('\n'),
        stdin: info.attrs.stdin,
        args: info.attrs.args,
        jvm: info.attrs.jvm,
        deps: info.attrs.deps,
        junit: info.flags.has('junit'),
        allowFailure: info.flags.has('throws'),
      };
      const res = await runFence(fence);
      const label = `${q.file} "${q.question}"`;
      if (!res.ok) failures.push(`${label}: ${res.message}`);
      else if (output === undefined) failures.push(`${label}: java sample has no output block (use no-run for fragments)`);
      else if (normalize(res.stdout) !== normalize(output)) {
        failures.push(`${label}: output mismatch\n--- shown ---\n${normalize(output)}\n--- actual ---\n${normalize(res.stdout)}`);
      }
    }
  }
  console.log(`Checked ${checked} Java samples in the interview bank.`);
  if (failures.length) {
    console.error(`\n${failures.length} FAILED:\n`);
    for (const f of failures) console.error(`* ${f}\n`);
    process.exit(1);
  }
  console.log('All samples compiled, ran, and matched their shown output.');
}

async function seed() {
  const { bank, lessons } = await check();
  const { config: loadEnv } = await import('dotenv');
  const { PrismaClient } = await import('@prisma/client');
  const { PrismaPg } = await import('@prisma/adapter-pg');
  const { Pool } = await import('pg');
  loadEnv({ path: '.env', quiet: true });
  loadEnv({ path: '.env.local', quiet: true });
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL must be set.');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  try {
    const topic = await prisma.topic.findUnique({ where: { title: 'Java Fundamentals' } });
    if (!topic) throw new Error('Run npm run java:seed first (Java topic missing).');
    const subs = await prisma.subtopic.findMany({ where: { topicId: topic.id } });
    const pathBySlug = new Map();
    for (const l of lessons) {
      const sub = subs.find((s) => s.title === l.meta.title);
      if (sub) pathBySlug.set(l.slug, { path: `/topics/${topic.id}/subtopics/${sub.id}`, title: l.meta.title });
    }
    const categories = [...new Set(bank.map((q) => q.category))];
    const keep = [];
    for (const [i, q] of bank.entries()) {
      const link = q.lesson ? pathBySlug.get(q.lesson) : null;
      const data = {
        question: q.question,
        answer: q.answer,
        difficulty: q.difficulty,
        category: q.category,
        followUps: q.followUps,
        tips: q.tips,
        frequency: q.frequency,
        kind: q.kind,
        lessonPath: link?.path ?? null,
        lessonTitle: link?.title ?? null,
        order: 1000 + i,
      };
      const existing = await prisma.interviewQuestion.findFirst({
        where: { question: q.question, category: q.category },
      });
      const row = existing
        ? await prisma.interviewQuestion.update({ where: { id: existing.id }, data })
        : await prisma.interviewQuestion.create({ data });
      keep.push(row.id);
    }
    // The bank owns its categories: drop questions removed from the files.
    await prisma.interviewQuestion.deleteMany({
      where: { category: { in: categories }, id: { notIn: keep } },
    });
    console.log(`Seeded ${bank.length} interview questions.`);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

if (mode === 'check') await check();
else if (mode === 'verify') await verify();
else if (mode === 'seed') await seed();
else {
  console.error('Usage: node scripts/interview-content.mjs <check|verify|seed>');
  process.exit(1);
}
