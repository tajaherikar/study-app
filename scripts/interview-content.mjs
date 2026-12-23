// Interview question bank tooling.
//   node scripts/interview-content.mjs check   parse content/interview/java/*.md and validate lesson links
//   node scripts/interview-content.mjs seed    upsert the bank into the database
import { loadBank } from './lib/interview-bank.mjs';
import { loadLessons } from './lib/java-lessons.mjs';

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
else if (mode === 'seed') await seed();
else {
  console.error('Usage: node scripts/interview-content.mjs <check|seed>');
  process.exit(1);
}
