import { prisma } from '@/lib/prisma';
import InterviewQuestions from './InterviewQuestions';

export default async function InterviewPage() {
  const questions = await prisma.interviewQuestion.findMany({
    orderBy: { order: 'asc' },
  });

  return <InterviewQuestions questions={questions} />;
}
