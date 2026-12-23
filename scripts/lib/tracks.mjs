// The course tracks that are written as Markdown lesson files (content/<dir>/NN-slug.md).
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export const tracks = {
  java: {
    name: 'Java',
    dir: path.join(root, 'content/java'),
    fenceLangs: ['java'],
    codeLanguage: 'java',
    topic: {
      title: 'Java Fundamentals',
      description: 'Build a foundation in Java programs, types, control flow, classes, and collections.',
      order: 12,
    },
  },
  javascript: {
    name: 'JavaScript',
    dir: path.join(root, 'content/javascript'),
    fenceLangs: ['javascript', 'js'],
    codeLanguage: 'javascript',
    topic: {
      title: 'JavaScript Fundamentals',
      description: 'Learn JavaScript variables, functions, collections, and asynchronous execution.',
      order: 11,
    },
  },
};

export function getTrack(key = 'java') {
  const t = tracks[key];
  if (!t) throw new Error(`Unknown track "${key}". Use one of: ${Object.keys(tracks).join(', ')}`);
  return t;
}
