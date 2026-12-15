import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as dotenv from 'dotenv';
import { languageCurricula } from './language-curricula.ts';

dotenv.config({ path: '.env' });
dotenv.config({ path: '.env.local' });

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL must be set before seeding language tracks.');
}

const pool = new Pool({ connectionString: databaseUrl });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function seedLanguages() {
  for (const track of languageCurricula) {
    const topic = await prisma.topic.upsert({
      where: { title: track.title },
      update: {
        description: track.description,
        order: track.order,
      },
      create: {
        title: track.title,
        description: track.description,
        order: track.order,
      },
    });

    for (const [lessonIndex, lesson] of track.lessons.entries()) {
      const subtopic = await prisma.subtopic.upsert({
        where: {
          topicId_title: {
            topicId: topic.id,
            title: lesson.title,
          },
        },
        update: {
          description: lesson.description,
          order: lessonIndex + 1,
          difficulty: lesson.difficulty,
          estimatedTime: lesson.estimatedTime,
        },
        create: {
          topicId: topic.id,
          title: lesson.title,
          description: lesson.description,
          order: lessonIndex + 1,
          difficulty: lesson.difficulty,
          estimatedTime: lesson.estimatedTime,
        },
      });

      for (const [blockIndex, block] of lesson.blocks.entries()) {
        const existingBlock = await prisma.contentBlock.findFirst({
          where: {
            subtopicId: subtopic.id,
            title: block.title,
          },
        });

        const blockData = {
          subtopicId: subtopic.id,
          title: block.title,
          type: block.type,
          content: block.content,
          order: blockIndex + 1,
        };
        const contentBlock = existingBlock
          ? await prisma.contentBlock.update({
              where: { id: existingBlock.id },
              data: blockData,
            })
          : await prisma.contentBlock.create({ data: blockData });

        for (const [exampleIndex, example] of (block.examples ?? []).entries()) {
          const existingExample = await prisma.codeExample.findFirst({
            where: {
              contentBlockId: contentBlock.id,
              title: example.title,
            },
          });
          const exampleData = {
            contentBlockId: contentBlock.id,
            title: example.title,
            code: example.code,
            language: example.language,
            output: example.output,
            explanation: example.explanation,
            order: exampleIndex + 1,
          };

          if (existingExample) {
            await prisma.codeExample.update({
              where: { id: existingExample.id },
              data: exampleData,
            });
          } else {
            await prisma.codeExample.create({ data: exampleData });
          }
        }
      }
    }

    for (const [questionIndex, question] of track.questions.entries()) {
      const existingQuestion = await prisma.interviewQuestion.findFirst({
        where: {
          question: question.question,
          category: track.title,
        },
      });
      const questionData = {
        question: question.question,
        answer: question.answer,
        difficulty: question.difficulty,
        category: track.title,
        tips: question.tips,
        followUps: question.followUps,
        order: questionIndex + 1,
      };

      if (existingQuestion) {
        await prisma.interviewQuestion.update({
          where: { id: existingQuestion.id },
          data: questionData,
        });
      } else {
        await prisma.interviewQuestion.create({ data: questionData });
      }
    }
  }

  console.log(
    `Added or refreshed ${languageCurricula.length} language tracks without deleting existing data.`
  );
}

seedLanguages()
  .catch((error: unknown) => {
    console.error('Failed to seed language tracks:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
