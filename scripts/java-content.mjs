// Java lesson pipeline.
//   node scripts/java-content.mjs verify [slug...]  compile + run every Java sample, diff against shown output
//   node scripts/java-content.mjs seed              upsert content/java/*.md into the database
import { loadLessons } from './lib/java-lessons.mjs';
import { runFence, normalize } from './lib/java-runner.mjs';

const mode = process.argv[2];
const only = process.argv.slice(3);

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
