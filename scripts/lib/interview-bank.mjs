// Parser for content/interview/java/*.md question-bank files. See content/interview/README.md.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const interviewDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../content/interview/java'
);

const LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'];
const FREQUENCIES = ['RARE', 'COMMON', 'VERY_COMMON'];
const KINDS = ['CONCEPT', 'CODING', 'DESIGN', 'BEHAVIOURAL', 'TRICK'];

export async function loadBank() {
  const files = (await readdir(interviewDir)).filter((f) => /^\d+-.*\.md$/.test(f)).sort();
  const questions = [];
  const seen = new Set();
  for (const file of files) {
    const text = (await readFile(path.join(interviewDir, file), 'utf8')).replace(/\r\n/g, '\n');
    const fm = text.match(/^---\n([\s\S]*?)\n---\n/);
    if (!fm) throw new Error(`${file}: missing front matter`);
    const meta = {};
    for (const line of fm[1].split('\n')) {
      const kv = line.match(/^(\w+):\s*(.*)$/);
      if (kv) meta[kv[1]] = kv[2].trim();
    }
    if (!meta.category) throw new Error(`${file}: front matter needs "category"`);
    const body = text.slice(fm[0].length);
    // Split on level-2 headings that are outside code fences.
    const chunks = [];
    let current = null;
    let inFence = false;
    for (const line of body.split('\n')) {
      if (/^```/.test(line)) inFence = !inFence;
      const h = !inFence && line.match(/^##\s+(.+)$/);
      if (h) {
        current = { question: h[1].trim(), lines: [] };
        chunks.push(current);
      } else if (current) current.lines.push(line);
    }
    for (const c of chunks) {
      const where = `${file}: "${c.question}"`;
      const props = {};
      let i = 0;
      while (i < c.lines.length && (c.lines[i].trim() === '' || /^(level|frequency|kind|lesson):/.test(c.lines[i]))) {
        const kv = c.lines[i].match(/^(\w+):\s*(.*)$/);
        if (kv) props[kv[1]] = kv[2].trim();
        i++;
      }
      if (!LEVELS.includes(props.level)) throw new Error(`${where}: bad level ${props.level}`);
      if (!FREQUENCIES.includes(props.frequency)) throw new Error(`${where}: bad frequency ${props.frequency}`);
      if (!KINDS.includes(props.kind)) throw new Error(`${where}: bad kind ${props.kind}`);
      // Split the rest into answer / tips / follow-ups on ### headings outside fences.
      const sections = { answer: [], tips: [], 'follow-ups': [] };
      let target = 'answer';
      inFence = false;
      for (const line of c.lines.slice(i)) {
        if (/^```/.test(line)) inFence = !inFence;
        const h = !inFence && line.match(/^###\s+(tips|follow-ups)\s*$/i);
        if (h) target = h[1].toLowerCase();
        else sections[target].push(line);
      }
      const answer = sections.answer.join('\n').trim();
      if (!answer) throw new Error(`${where}: empty answer`);
      if (seen.has(c.question)) throw new Error(`${where}: duplicate question`);
      seen.add(c.question);
      questions.push({
        question: c.question,
        category: meta.category,
        difficulty: props.level,
        frequency: props.frequency,
        kind: props.kind,
        lesson: props.lesson || null,
        answer,
        tips: sections.tips.join('\n').trim() || null,
        followUps: sections['follow-ups'].join('\n').trim() || null,
        file,
      });
    }
  }
  return questions;
}
