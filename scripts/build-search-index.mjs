// Builds public/search-index.json (search) and public/flashcards.json (flashcards) from the database.
// Runs before dev and build; the file is gitignored and loaded by the /search page on demand.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config as loadEnv } from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

loadEnv({ path: '.env', quiet: true });
loadEnv({ path: '.env.local', quiet: true });

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function plain(markdown) {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')            // code blocks are not searched
    .replace(/^:::\w*\s*$/gm, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[`*_>#|~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

if (!process.env.DATABASE_URL) {
  console.warn('search index: DATABASE_URL not set, skipping (the search page will be empty).');
  process.exit(0);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
try {
  const subtopics = await prisma.subtopic.findMany({
    orderBy: [{ topic: { order: 'asc' } }, { order: 'asc' }],
    include: { topic: { select: { id: true, title: true } }, contentBlocks: { orderBy: { order: 'asc' } } },
  });
  const questions = await prisma.interviewQuestion.findMany({ orderBy: { order: 'asc' } });

  const index = {
    lessons: subtopics.map((s) => ({
      id: s.id,
      topicId: s.topic.id,
      topic: s.topic.title,
      title: s.title,
      description: s.description ?? '',
      level: s.difficulty,
      blocks: s.contentBlocks.map((b) => [b.title, plain(b.content)]),
    })),
    questions: questions.map((q) => ({
      id: q.id,
      category: q.category,
      level: q.difficulty,
      question: q.question,
      text: plain(q.answer),
    })),
  };
  await mkdir(path.join(root, 'public'), { recursive: true });
  const file = path.join(root, 'public/search-index.json');
  await writeFile(file, JSON.stringify(index));
  console.log(`search index: ${index.lessons.length} lessons, ${index.questions.length} questions`);

  // Flashcards: every interview question, plus every "**n.** question / :::answer" pair of a lesson quiz.
  const cards = questions.map((q) => ({
    id: `q:${q.id}`,
    deck: `Interview: ${q.category}`,
    front: q.question,
    back: q.answer,
    level: q.difficulty,
    link: '/interview/#q-' + q.id,
  }));
  for (const s of subtopics) {
    for (const b of s.contentBlocks.filter((x) => x.type === 'QUIZ')) {
      const re = /\*\*(\d+)\.\*\*\s*([\s\S]*?)\n+:::answer\s*\n([\s\S]*?)\n:::/g;
      for (const m of b.content.matchAll(re)) {
        cards.push({
          id: `z:${s.id}:${m[1]}`,
          deck: `Quiz: ${s.title}`,
          front: m[2].trim(),
          back: m[3].trim(),
          level: s.difficulty,
          link: `/topics/${s.topic.id}/subtopics/${s.id}`,
        });
      }
    }
  }
  await writeFile(path.join(root, 'public/flashcards.json'), JSON.stringify(cards));
  console.log(`flashcards: ${cards.length} cards`);
} finally {
  await prisma.$disconnect();
  await pool.end();
}
