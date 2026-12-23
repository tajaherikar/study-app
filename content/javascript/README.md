# JavaScript lesson source files

Same format as the Java track (see `content/java/README.md`): one Markdown file per lesson, `NN-slug.md`, front matter plus the lesson-template sections.
`npm run js:verify` runs every JavaScript sample on Node and compares the output; `npm run js:seed` loads the lessons into the database.
Lesson files are the single source of truth for the JavaScript track. Do not edit those rows in the database.

## Differences from the Java track

* Fences are ```` ```javascript ```` (or ```` ```js ````). The same `title="..."`, `no-run`, `throws`, `stdin=` and `args=` rules apply. `jvm`, `deps`, `junit` and `preview` do not exist here.
* Samples run as **ES modules** (`main.mjs`): strict mode, top-level `await` and `import` work. Add the `cjs` flag to run a sample as a classic CommonJS script (sloppy mode, `require`), for lessons that show the difference.
* Output is what `console.log` prints in Node, not the browser console. `console.log({ a: 1 })` shows `{ a: 1 }` (Node's inspect format).
* Browser-only code (DOM, `window`, `localStorage`, `fetch` to a real server) cannot run in Node. Mark such fences `no-run`, or write the lesson so that the logic is verifiable in Node and the DOM part is a short `no-run` snippet.
* Anything timing dependent must be made deterministic (await the timers, print only the order of events, never elapsed milliseconds).
* Baseline: **ECMAScript 2026** (17th edition, approved June 2026), Node.js current LTS. Features are marked by edition ("ES2022", "ES2025") or as "not yet in the standard" when they are still proposals.
