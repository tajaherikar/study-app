'use client';

import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type {
  JavaRunResult,
  JavaRuntime,
} from '@live-codes/java-wasm';

type PlaygroundLanguage = 'javascript' | 'java' | 'c' | 'cpp';
const PLAYGROUND_LANGUAGES: PlaygroundLanguage[] = [
  'javascript',
  'java',
  'c',
  'cpp',
];

interface PlaygroundExample {
  label: string;
  code: string;
}

const LANGUAGE_LABELS: Record<PlaygroundLanguage, string> = {
  javascript: 'JavaScript',
  java: 'Java',
  c: 'C',
  cpp: 'C++',
};

function isPlaygroundLanguage(value: string): value is PlaygroundLanguage {
  return PLAYGROUND_LANGUAGES.some((language) => language === value);
}

const JAVASCRIPT_EXAMPLES: PlaygroundExample[] = [
  {
    label: 'var vs let (Scope)',
    code: `// var is function scoped
function varExample() {
  if (true) {
    var x = 10;
  }
  console.log(x); // 10 — leaks out of block
}

// let is block scoped
function letExample() {
  if (true) {
    let y = 10;
  }
  try {
    console.log(y);
  } catch (e) {
    console.log('y is not defined — block scoped!');
  }
}

varExample();
letExample();`,
  },
  {
    label: 'Hoisting',
    code: `// var is hoisted with undefined
console.log(a); // undefined
var a = 5;
console.log(a); // 5

// Function declarations are fully hoisted
console.log(add(2, 3)); // 5
function add(x, y) { return x + y; }

// let/const — Temporal Dead Zone
try {
  console.log(b);
  let b = 5;
} catch (e) {
  console.log('TDZ error:', e.message);
}`,
  },
  {
    label: 'Closures',
    code: `// Closure: function remembers its creation scope
function makeCounter(start = 0) {
  let count = start;
  return {
    increment: () => ++count,
    decrement: () => --count,
    value: () => count,
  };
}

const counter = makeCounter(10);
console.log(counter.increment()); // 11
console.log(counter.increment()); // 12
console.log(counter.decrement()); // 11
console.log(counter.value());     // 11

// Data privacy — count is inaccessible directly
console.log(counter.count); // undefined`,
  },
  {
    label: 'Event Loop',
    code: `// Execution order demonstration
console.log('1 — synchronous');

setTimeout(() => console.log('2 — setTimeout (macrotask)'), 0);

Promise.resolve().then(() => console.log('3 — Promise (microtask)'));

queueMicrotask(() => console.log('4 — queueMicrotask'));

console.log('5 — synchronous');

// Order: 1, 5, 3, 4, 2
// Microtasks (Promises) run before macrotasks (setTimeout)`,
  },
  {
    label: 'Prototype Chain',
    code: `function Animal(name) {
  this.name = name;
}
Animal.prototype.speak = function () {
  return this.name + ' makes a sound.';
};

function Dog(name) {
  Animal.call(this, name);
}
Dog.prototype = Object.create(Animal.prototype);
Dog.prototype.constructor = Dog;
Dog.prototype.bark = function () {
  return this.name + ' barks!';
};

const rex = new Dog('Rex');
console.log(rex.speak()); // Rex makes a sound. (from Animal.prototype)
console.log(rex.bark());  // Rex barks!        (from Dog.prototype)
console.log(rex instanceof Dog);    // true
console.log(rex instanceof Animal); // true`,
  },
  {
    label: 'this & bind/call/apply',
    code: `const person = { name: 'Alice' };

function greet(greeting, punct) {
  return greeting + ', ' + this.name + punct;
}

// call — invoke immediately, args as list
console.log(greet.call(person, 'Hello', '!'));

// apply — invoke immediately, args as array
console.log(greet.apply(person, ['Hi', '?']));

// bind — returns new function, does NOT invoke
const boundGreet = greet.bind(person, 'Hey');
console.log(boundGreet('.')); // partial application

// Arrow function — no own 'this'
const obj = {
  name: 'Bob',
  arrow: () => 'Arrow this.name: ' + (typeof this === 'undefined' ? 'undefined' : 'window'),
  normal() { return 'Normal this.name: ' + this.name; },
};
console.log(obj.normal()); // Bob
console.log(obj.arrow());`,
  },
  {
    label: 'Deep vs Shallow Copy',
    code: `// Shallow copy — nested objects still share reference
const original = { a: 1, nested: { b: 2 } };
const shallow = { ...original };
shallow.a = 99;
shallow.nested.b = 99;
console.log('original.a:', original.a);        // 1 — unaffected
console.log('original.nested.b:', original.nested.b); // 99 — affected!

// Deep copy — fully independent
const deep = JSON.parse(JSON.stringify(original));
deep.nested.b = 42;
console.log('original.nested.b after deep:', original.nested.b); // still 99

// structuredClone (modern)
const clone = structuredClone(original);
clone.nested.b = 0;
console.log('original.nested.b after clone:', original.nested.b); // 99`,
  },
  {
    label: 'Promises & async/await',
    code: `function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchUser(id) {
  await delay(100); // simulated network call
  if (id <= 0) throw new Error('Invalid ID');
  return { id, name: 'User ' + id };
}

// Sequential
async function sequential() {
  const u1 = await fetchUser(1);
  const u2 = await fetchUser(2);
  console.log('Sequential:', u1.name, u2.name);
}

// Parallel
async function parallel() {
  const [u1, u2] = await Promise.all([fetchUser(1), fetchUser(2)]);
  console.log('Parallel:', u1.name, u2.name);
}

// Error handling
async function withError() {
  try {
    const u = await fetchUser(-1);
  } catch (e) {
    console.log('Caught:', e.message);
  }
}

sequential().then(() => parallel()).then(() => withError());`,
  },
];

const EXAMPLES: Record<PlaygroundLanguage, PlaygroundExample[]> = {
  javascript: JAVASCRIPT_EXAMPLES,
  java: [
    {
      label: 'Variables and types',
      code: `public class Main {
    public static void main(String[] args) {
        int lessons = 3;
        String language = "Java";
        System.out.println(language + " lessons: " + lessons);
    }
}`,
    },
    {
      label: 'Methods and loops',
      code: `public class Main {
    static int sumTo(int limit) {
        int total = 0;
        for (int value = 1; value <= limit; value++) {
            total += value;
        }
        return total;
    }

    public static void main(String[] args) {
        System.out.println(sumTo(5));
    }
}`,
    },
  ],
  c: [
    {
      label: 'Variables and output',
      code: `#include <stdio.h>

int main(void) {
    int lessons = 3;
    printf("C lessons: %d\\n", lessons);
    return 0;
}`,
    },
    {
      label: 'Functions and loops',
      code: `#include <stdio.h>

int sum_to(int limit) {
    int total = 0;
    for (int value = 1; value <= limit; value++) {
        total += value;
    }
    return total;
}

int main(void) {
    printf("%d\\n", sum_to(5));
    return 0;
}`,
    },
  ],
  cpp: [
    {
      label: 'Variables and output',
      code: `#include <iostream>
#include <string>

int main() {
    const std::string language = "C++";
    std::cout << language << " lessons: " << 3 << '\\n';
}`,
    },
    {
      label: 'Vectors and loops',
      code: `#include <iostream>
#include <vector>

int main() {
    const std::vector<int> scores{8, 12, 5};
    int total = 0;
    for (int score : scores) {
        total += score;
    }
    std::cout << total << '\\n';
}`,
    },
  ],
};

const PLAYGROUND_ASSETS = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/playground`;

let javaRuntimeScriptLoad: Promise<void> | null = null;

function loadJavaWasmRuntime(): Promise<void> {
  if (window.JavaWasm) return Promise.resolve();
  if (javaRuntimeScriptLoad) return javaRuntimeScriptLoad;

  javaRuntimeScriptLoad = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `${PLAYGROUND_ASSETS}/java-wasm/java-wasm.iife.js`;
    script.onload = () => resolve();
    script.onerror = () => {
      javaRuntimeScriptLoad = null;
      script.remove();
      reject(new Error('The Java runtime could not be loaded. Try again.'));
    };
    document.head.appendChild(script);
  });

  return javaRuntimeScriptLoad;
}

export default function PlaygroundPage() {
  const [language, setLanguage] = useState<PlaygroundLanguage>('javascript');
  const [code, setCode] = useState(JAVASCRIPT_EXAMPLES[0].code);
  const [selectedExample, setSelectedExample] = useState(
    JAVASCRIPT_EXAMPLES[0].label
  );
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [runtimeStatus, setRuntimeStatus] = useState('Ready');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const workerRef = useRef<Worker | null>(null);
  const workerTimeoutRef = useRef<number | null>(null);
  const runIdRef = useRef(0);
  const releaseTabRef = useRef(false);
  const javaRuntimeRef = useRef<JavaRuntime | null>(null);

  useEffect(
    () => () => {
      runIdRef.current += 1;
      workerRef.current?.terminate();
      if (workerTimeoutRef.current !== null) {
        window.clearTimeout(workerTimeoutRef.current);
      }
      javaRuntimeRef.current?.destroy();
    },
    []
  );

  async function runCode() {
    if (running) return;

    const runId = ++runIdRef.current;
    setRunning(true);
    setError(null);
    setOutput('');
    setRuntimeStatus(`Starting ${LANGUAGE_LABELS[language]} runtime…`);

    try {
      if (language === 'javascript') {
        await new Promise<void>((resolve, reject) => {
          const worker = new Worker(`${PLAYGROUND_ASSETS}/javascript-worker.js`, {
            name: 'studyhub-javascript-playground',
          });
          workerRef.current = worker;

          const finish = (callback: () => void) => {
            if (workerTimeoutRef.current !== null) {
              window.clearTimeout(workerTimeoutRef.current);
              workerTimeoutRef.current = null;
            }
            worker.terminate();
            if (workerRef.current === worker) workerRef.current = null;
            callback();
          };

          workerTimeoutRef.current = window.setTimeout(
            () =>
              finish(() =>
                reject(new Error('Execution stopped after 5 seconds.'))
              ),
            5000
          );
          worker.onmessage = (event: MessageEvent<{
            type: 'result';
            logs: string[];
            error?: string;
          }>) => {
            if (runId !== runIdRef.current) return;
            setOutput(event.data.logs.join('\n'));
            if (event.data.error) setError(event.data.error);
            finish(resolve);
          };
          worker.onerror = (event) => {
            if (runId !== runIdRef.current) return;
            finish(() =>
              reject(new Error(event.message || 'JavaScript execution failed.'))
            );
          };
          worker.postMessage({ code });
        });
      } else if (language === 'java') {
        let runtime = javaRuntimeRef.current;
        if (!runtime) {
          await loadJavaWasmRuntime();
          if (!window.JavaWasm) {
            throw new Error('The Java runtime did not initialize. Try again.');
          }

          const pendingRuntime = window.JavaWasm.createRuntime({
            baseUrl: new URL(
              `${PLAYGROUND_ASSETS}/java-wasm/`,
              window.location.href
            ).href,
            persistFiles: false,
            onProgress: (progress) => {
              if (runId === runIdRef.current) {
                setRuntimeStatus(`${progress.stage}: ${progress.detail}`);
              }
            },
          });
          runtime = await pendingRuntime;
          javaRuntimeRef.current = runtime;
        }

        if (runId !== runIdRef.current) return;
        setRuntimeStatus('Compiling and running Java…');
        const javaRun = runtime.run(code);
        let result: JavaRunResult;
        try {
          result = await new Promise<JavaRunResult>((resolve, reject) => {
            workerTimeoutRef.current = window.setTimeout(() => {
              javaRuntimeRef.current = null;
              try {
                runtime.destroy();
              } catch (destroyError) {
                reject(
                  destroyError instanceof Error
                    ? destroyError
                    : new Error(String(destroyError))
                );
                return;
              }
              workerTimeoutRef.current = null;
              reject(new Error('Java execution stopped after 15 seconds.'));
            }, 15000);

            javaRun.then(resolve, reject);
          });
        } finally {
          if (workerTimeoutRef.current !== null) {
            window.clearTimeout(workerTimeoutRef.current);
            workerTimeoutRef.current = null;
          }
        }
        if (runId !== runIdRef.current) return;
        setOutput(result.output || result.stderr);
        if (!result.ok) {
          setError(result.error || result.stderr || 'Java compilation failed.');
        }
      } else {
        await new Promise<void>((resolve, reject) => {
          const worker = new Worker(`${PLAYGROUND_ASSETS}/clang-worker.js`, {
            name: `${language}-playground`,
          });
          workerRef.current = worker;
          let executionStarted = false;

          const finish = (callback: () => void) => {
            if (workerTimeoutRef.current !== null) {
              window.clearTimeout(workerTimeoutRef.current);
              workerTimeoutRef.current = null;
            }
            worker.terminate();
            if (workerRef.current === worker) workerRef.current = null;
            callback();
          };

          workerTimeoutRef.current = window.setTimeout(
            () =>
              finish(() =>
                reject(
                  new Error(
                    executionStarted
                      ? 'Compilation or execution stopped after 15 seconds.'
                      : 'The compiler did not finish loading. Check your connection and try again.'
                  )
                )
              ),
            90000
          );
          worker.onmessage = (event: MessageEvent<{
            type: 'progress' | 'status' | 'result' | 'error';
            progress?: number;
            message?: string;
            output?: string;
            errors?: string[];
            exitCode?: number | null;
          }>) => {
            if (runId !== runIdRef.current) return;
            const message = event.data;
            if (message.type === 'progress') {
              const percent =
                typeof message.progress === 'number'
                  ? ` ${Math.round(message.progress * 100)}%`
                  : '';
              setRuntimeStatus(`Loading ${LANGUAGE_LABELS[language]} compiler${percent}…`);
              return;
            }
            if (message.type === 'status') {
              executionStarted = true;
              setRuntimeStatus(message.message ?? 'Compiling and running…');
              if (workerTimeoutRef.current !== null) {
                window.clearTimeout(workerTimeoutRef.current);
              }
              workerTimeoutRef.current = window.setTimeout(
                () =>
                  finish(() =>
                    reject(
                      new Error(
                        'Compilation or execution stopped after 15 seconds.'
                      )
                    )
                  ),
                15000
              );
              return;
            }
            if (message.type === 'error') {
              setError(message.message ?? 'The compiler failed to start.');
              finish(resolve);
              return;
            }

            setOutput(message.output ?? '');
            if (message.errors?.length) {
              setError(message.errors.join('\n'));
            } else if (message.exitCode !== 0) {
              setError(`Program exited with code ${message.exitCode ?? 'unknown'}.`);
            }
            finish(resolve);
          };
          worker.onerror = (event) => {
            if (runId !== runIdRef.current) return;
            finish(() =>
              reject(new Error(event.message || 'The compiler worker failed.'))
            );
          };
          worker.postMessage({ language, code });
        });
      }
    } catch (runError) {
      if (runId === runIdRef.current) {
        setError(
          runError instanceof Error ? runError.message : String(runError)
        );
      }
    } finally {
      if (runId === runIdRef.current) {
        setRunning(false);
        setRuntimeStatus('Ready');
      }
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      runCode();
    }
    if (e.key === 'Escape') {
      // Let keyboard users leave the editor: the next Tab moves focus on.
      releaseTabRef.current = true;
      return;
    }
    if (
      e.key === 'Tab' &&
      !e.shiftKey &&
      !e.ctrlKey &&
      !e.altKey &&
      !e.metaKey &&
      !releaseTabRef.current
    ) {
      e.preventDefault();
      const el = textareaRef.current!;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = code.substring(0, start) + '  ' + code.substring(end);
      setCode(next);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      });
    }
  }

  return (
    <div className="playground-page">
      <div className="playground-container">
        <header className="playground-heading">
          <div>
            <h1>Code Playground</h1>
            <p>
              Choose JavaScript, Java, C, or C++, then edit an example and run it
              in your browser.
            </p>
          </div>
        </header>

        <section className="playground-workspace" aria-label="Code editor and output">
          <div className="playground-toolbar">
            <label htmlFor="language-select">Language</label>
            <select
              id="language-select"
              value={language}
              disabled={running}
              onChange={(event) => {
                const nextLanguage = event.currentTarget.value;
                if (!isPlaygroundLanguage(nextLanguage)) return;
                setLanguage(nextLanguage);
                setSelectedExample(EXAMPLES[nextLanguage][0].label);
                setCode(EXAMPLES[nextLanguage][0].code);
                setOutput('');
                setError(null);
                setRuntimeStatus('Ready');
              }}
            >
              {PLAYGROUND_LANGUAGES.map((item) => (
                <option key={item} value={item}>
                  {LANGUAGE_LABELS[item]}
                </option>
              ))}
            </select>
            <label htmlFor="example-select">Example</label>
            <select
              id="example-select"
              disabled={running}
              value={selectedExample}
              onChange={(e) => {
                const example = EXAMPLES[language].find(
                  (item) => item.label === e.target.value
                );
                if (example) {
                  setSelectedExample(example.label);
                  setCode(example.code);
                  setOutput('');
                  setError(null);
                }
              }}
            >
              {EXAMPLES[language].map((example) => (
                <option key={example.label} value={example.label}>
                  {example.label}
                </option>
              ))}
            </select>
            <span className="toolbar-spacer" />
            <button
              type="button"
              onClick={runCode}
              disabled={running}
              className="run-button"
              aria-keyshortcuts="Control+Enter Meta+Enter"
            >
              {running ? 'Running…' : 'Run code'}
            </button>
            <button
              type="button"
              disabled={running}
              onClick={() => {
                setOutput('');
                setError(null);
              }}
            >
              Clear output
            </button>
          </div>

          <div className="playground-panes">
            <section className="editor-pane">
              <div className="pane-label">
                <label htmlFor="code-editor">
                  Editor · {LANGUAGE_LABELS[language]}
                </label>
                <span>Tab inserts two spaces. Esc then Tab leaves the editor.</span>
              </div>
              <textarea
                id="code-editor"
                ref={textareaRef}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={handleKeyDown}
                onBlur={() => {
                  releaseTabRef.current = false;
                }}
                spellCheck={false}
                className="code-editor"
                style={{ tabSize: 2 }}
                aria-label={`${LANGUAGE_LABELS[language]} code`}
              />
            </section>

            <section className="output-pane" aria-label="Code output">
              <div className="pane-label">
                <span>Output</span>
                {running && <span role="status">{runtimeStatus}</span>}
              </div>
              <div className="output-content" aria-live="polite">
                {output.length === 0 && !error && (
                  <p className="output-placeholder">
                    Run the example to see its output here.
                  </p>
                )}
                {error && (
                  <div className="output-error">
                    <strong>Compilation or execution failed</strong>
                    <br />
                    {error}
                  </div>
                )}
                {output && <pre className="output-lines">{output}</pre>}
              </div>
            </section>
          </div>

          <div className="playground-status">
            <span>{LANGUAGE_LABELS[language]}</span>
            <span>Tab = 2 spaces</span>
            <span>Ctrl or ⌘ + Enter to run</span>
            <span>Runs on this device</span>
            <span>{runtimeStatus}</span>
          </div>
        </section>
        <p className="playground-runtime-note">
          Java, C, and C++ compiler files load from this app when selected.
          First setup may take a little longer; your code runs in this browser.
          {' '}
          <a href={`${PLAYGROUND_ASSETS}/java-wasm/THIRD-PARTY-NOTICES.md`}>
            Java runtime notices
          </a>
          {' · '}
          <a href={`${PLAYGROUND_ASSETS}/clang/THIRD-PARTY-NOTICES.md`}>
            C/C++ runtime notices
          </a>
        </p>
      </div>
    </div>
  );
}
