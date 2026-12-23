import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config as loadEnv } from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

loadEnv({ path: '.env', quiet: true });
loadEnv({ path: '.env.local', quiet: true });

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const snapshotPath = path.join(root, 'prisma/content-snapshot.json');

// Parents before children, so foreign keys resolve on import.
const models = [
  'topic',
  'subtopic',
  'contentBlock',
  'codeExample',
  'interviewQuestion',
];

const mode = process.argv[2];
if (mode !== 'export' && mode !== 'import') {
  console.error('Usage: node scripts/content-snapshot.mjs <export|import>');
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

try {
  if (mode === 'export') {
    const snapshot = {};
    for (const model of models) {
      snapshot[model] = await prisma[model].findMany({ orderBy: { id: 'asc' } });
    }
    await writeFile(snapshotPath, `${JSON.stringify(snapshot, null, 2)}\n`);
    console.log(
      `Exported ${models.map((m) => `${snapshot[m].length} ${m}`).join(', ')} to prisma/content-snapshot.json.`
    );
  } else {
    const snapshot = JSON.parse(await readFile(snapshotPath, 'utf8'));
    for (const model of models) {
      await prisma[model].createMany({
        data: snapshot[model],
        skipDuplicates: true,
      });
    }
    console.log('Imported prisma/content-snapshot.json.');
  }
} finally {
  await prisma.$disconnect();
  await pool.end();
}
