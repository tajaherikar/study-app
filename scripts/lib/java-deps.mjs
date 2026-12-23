// Third-party jars used by lesson samples that declare deps="a,b" on their fence.
// Jars are downloaded once from Maven Central into .java-deps/ (gitignored).
import { mkdir, access, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..', '.java-deps');

const BUNDLES = {
  junit: ['org.junit.platform:junit-platform-console-standalone:1.11.4'],
  assertj: ['org.assertj:assertj-core:3.26.3', 'net.bytebuddy:byte-buddy:1.18.17'],
  mockito: [
    'org.mockito:mockito-core:5.25.0',
    'org.mockito:mockito-junit-jupiter:5.25.0',
    'net.bytebuddy:byte-buddy:1.18.17',
    'net.bytebuddy:byte-buddy-agent:1.18.17',
    'org.objenesis:objenesis:3.3',
  ],
  slf4j: ['org.slf4j:slf4j-api:2.0.16', 'org.slf4j:slf4j-simple:2.0.16'],
  logback: ['org.slf4j:slf4j-api:2.0.16', 'ch.qos.logback:logback-classic:1.5.12', 'ch.qos.logback:logback-core:1.5.12'],
  h2: ['com.h2database:h2:2.3.232'],
};

async function fetchJar(coord) {
  const [g, a, v] = coord.split(':');
  const file = path.join(root, `${a}-${v}.jar`);
  try {
    await access(file);
    return file;
  } catch {
    /* download below */
  }
  await mkdir(root, { recursive: true });
  const url = `https://repo1.maven.org/maven2/${g.replaceAll('.', '/')}/${a}/${v}/${a}-${v}.jar`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download failed (${res.status}): ${url}`);
  await writeFile(file, Buffer.from(await res.arrayBuffer()));
  return file;
}

/** Returns the jar paths for a comma-separated list of bundle names. */
export async function resolveDeps(spec) {
  const jars = new Set();
  for (const name of spec.split(',').map((s) => s.trim()).filter(Boolean)) {
    const coords = BUNDLES[name];
    if (!coords) throw new Error(`unknown deps bundle "${name}"`);
    for (const c of coords) jars.add(await fetchJar(c));
  }
  return [...jars];
}
