// Parser for content/java/*.md lesson files. See content/java/README.md for the format.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { getTrack } from './tracks.mjs';

export const contentDir = getTrack('java').dir;

// Lesson-template section heading -> ContentType enum value.
const sectionTypes = [
  [/^why this matters/, 'EXPLANATION'],
  [/^prerequisites/, 'EXPLANATION'],
  [/^analogy|^real-life analogy/, 'REAL_LIFE_ANALOGY'],
  [/^code examples?/, 'EXAMPLE'],
  [/^common mistakes/, 'MISTAKES'],
  [/^under the hood/, 'UNDER_THE_HOOD'],
  [/^best practices/, 'BEST_PRACTICES'],
  [/^practice/, 'PRACTICE'],
  [/^quick quiz/, 'QUIZ'],
  [/^interview corner/, 'INTERVIEW'],
  [/^summary|^key takeaways/, 'KEY_POINTS'],
];

export function sectionType(heading) {
  const h = heading.trim().toLowerCase();
  for (const [re, type] of sectionTypes) if (re.test(h)) return type;
  return 'EXPLANATION';
}

function parseFrontMatter(text, file) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!m) throw new Error(`${file}: missing front matter`);
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) meta[kv[1]] = kv[2].trim();
  }
  for (const key of ['title', 'description', 'difficulty', 'estimatedTime', 'order']) {
    if (!meta[key]) throw new Error(`${file}: front matter is missing "${key}"`);
  }
  if (!['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'].includes(meta.difficulty)) {
    throw new Error(`${file}: bad difficulty ${meta.difficulty}`);
  }
  meta.estimatedTime = Number(meta.estimatedTime);
  meta.order = Number(meta.order);
  return { meta, body: text.slice(m[0].length) };
}

export function parseInfo(info) {
  const attrs = {};
  const flags = new Set();
  const lang = info.trim().split(/\s+/)[0] ?? '';
  const rest = info.trim().slice(lang.length);
  const re = /(\w[\w-]*)="((?:[^"\\]|\\.)*)"|(\w[\w-]*)/g;
  let m;
  while ((m = re.exec(rest))) {
    if (m[1]) attrs[m[1]] = m[2].replace(/\\n/g, '\n').replace(/\\"/g, '"');
    else flags.add(m[3]);
  }
  return { lang, attrs, flags };
}

/**
 * Split a section body into prose + extracted runnable examples.
 * A ```java fence with title="..." becomes a CodeExample; an immediately
 * following ```output fence is its expected output, and `> ` lines after that
 * are its explanation. Every other fence stays in the prose untouched.
 */
function extractExamples(lines, file, fenceLangs) {
  const prose = [];
  const examples = [];
  const fences = []; // every java fence, for verification
  let i = 0;
  while (i < lines.length) {
    const open = lines[i].match(/^```(.*)$/);
    if (!open) {
      prose.push(lines[i++]);
      continue;
    }
    const info = parseInfo(open[1]);
    const start = i;
    i++;
    const code = [];
    while (i < lines.length && !/^```\s*$/.test(lines[i])) code.push(lines[i++]);
    i++; // closing fence
    if (!fenceLangs.includes(info.lang)) {
      prose.push(...lines.slice(start, i));
      continue;
    }
    const fence = {
      code: code.join('\n'),
      title: info.attrs.title,
      stdin: info.attrs.stdin,
      args: info.attrs.args,
      jvm: info.attrs.jvm,
      deps: info.attrs.deps,
      junit: info.flags.has('junit'),
      cjs: info.flags.has('cjs'),
      lang: info.lang,
      noRun: info.flags.has('no-run'),
      preview: info.flags.has('preview'),
      allowFailure: info.flags.has('throws'),
      output: undefined,
      explanation: undefined,
      file,
    };
    fences.push(fence);
    if (fence.noRun || !fence.title) {
      // Verified (unless no-run) but kept in prose, unless it is a titled example.
      if (!fence.title) {
        // Optional expected-output fence is kept next to it in prose.
        prose.push(...lines.slice(start, i));
        let j = i;
        while (j < lines.length && lines[j].trim() === '') j++;
        const next = lines[j]?.match(/^```output\s*$/);
        if (next) {
          const out = [];
          let k = j + 1;
          while (k < lines.length && !/^```\s*$/.test(lines[k])) out.push(lines[k++]);
          fence.output = out.join('\n');
          fence.outputInProse = true;
        }
        continue;
      }
    }
    // Titled example: look for output fence and explanation.
    let j = i;
    while (j < lines.length && lines[j].trim() === '') j++;
    if (lines[j]?.match(/^```output\s*$/)) {
      const out = [];
      let k = j + 1;
      while (k < lines.length && !/^```\s*$/.test(lines[k])) out.push(lines[k++]);
      fence.output = out.join('\n');
      i = k + 1;
    }
    let p = i;
    while (p < lines.length && lines[p].trim() === '') p++;
    const note = [];
    while (p < lines.length && lines[p].startsWith('>')) {
      note.push(lines[p].replace(/^>\s?/, ''));
      p++;
    }
    if (note.length) {
      fence.explanation = note.join(' ').trim();
      i = p;
    }
    examples.push(fence);
  }
  return { prose: prose.join('\n').trim(), examples, fences };
}

export function parseLesson(text, file, fenceLangs = ['java']) {
  const { meta, body } = parseFrontMatter(text, file);
  const slug = path.basename(file, '.md').replace(/^\d+-/, '');
  const sections = [];
  let current = null;
  for (const line of body.split(/\r?\n/)) {
    const h = line.match(/^## (.+?)\s*$/);
    if (h && !inFence(current)) {
      current = { title: h[1], lines: [] };
      sections.push(current);
    } else if (current) {
      current.lines.push(line);
    }
  }
  const blocks = [];
  const fences = [];
  const addBlock = (title, type, lines) => {
    const { prose, examples, fences: f } = extractExamples(lines, file, fenceLangs);
    fences.push(...f);
    if (!prose && examples.length === 0) return;
    if (blocks.some((b) => b.title === title)) {
      throw new Error(`${file}: duplicate block title "${title}"`);
    }
    blocks.push({ title, type, content: prose, examples });
  };
  for (const s of sections) {
    const type = sectionType(s.title);
    const title = s.title.replace(/^Concept:\s*/i, '');
    if (type !== 'EXAMPLE') {
      addBlock(title, type, s.lines);
      continue;
    }
    // In "Code examples", every ### heading becomes its own block, so each
    // example stays next to its own explanation.
    let chunk = { title, lines: [] };
    const chunks = [chunk];
    let fenceOpen = false;
    for (const line of s.lines) {
      if (/^```/.test(line)) fenceOpen = !fenceOpen;
      const h = !fenceOpen && line.match(/^### (.+?)\s*$/);
      if (h) {
        chunk = { title: h[1], lines: [] };
        chunks.push(chunk);
      } else {
        chunk.lines.push(line);
      }
    }
    for (const c of chunks) addBlock(c.title, 'EXAMPLE', c.lines);
  }
  return { slug, meta, blocks, fences, file };
}

// Tracks whether we are inside a code fence so "## " in code is not a heading.
function inFence(section) {
  if (!section) return false;
  let open = false;
  for (const l of section.lines) if (/^```/.test(l)) open = !open;
  return open;
}

export async function loadLessons(trackKey = 'java') {
  const { dir, fenceLangs } = getTrack(trackKey);
  const files = (await readdir(dir)).filter((f) => /^\d+-.*\.md$/.test(f)).sort();
  const lessons = [];
  for (const f of files) {
    lessons.push(parseLesson(await readFile(path.join(dir, f), 'utf8'), f, fenceLangs));
  }
  const slugs = new Set();
  for (const l of lessons) {
    if (slugs.has(l.slug)) throw new Error(`Duplicate lesson slug: ${l.slug}`);
    slugs.add(l.slug);
  }
  for (const l of lessons) {
    for (const b of l.blocks) {
      for (const m of b.content.matchAll(/\]\(lesson:([\w-]+)\)/g)) {
        if (!slugs.has(m[1])) throw new Error(`${l.file}: link to unknown lesson "${m[1]}"`);
      }
    }
  }
  return lessons;
}
