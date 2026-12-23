import { prisma } from '@/lib/prisma';
import InterviewQuestions from './InterviewQuestions';
import { LANGUAGES } from '@/lib/languages';

export default async function InterviewPage() {
  const questions = await prisma.interviewQuestion.findMany({
    orderBy: { order: 'asc' },
  });

  // The bank is Java. The few older sample questions are filed under their language's topic title.
  const withLanguage = questions.map((q) => ({
    ...q,
    language: LANGUAGES.find((l) => l.title === q.category)?.key ?? 'java',
  }));

  return <InterviewQuestions questions={withLanguage} />;
}
