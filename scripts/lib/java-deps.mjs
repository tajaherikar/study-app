// Third-party jars used by lesson samples that declare deps="a,b" on their fence.
// Jars are downloaded once from Maven Central into .java-deps/ (gitignored).
import { mkdir, access, writeFile, readdir } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';

const exec = promisify(execFile);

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
  h2: ['com.h2database:h2:2.4.240'],
};

// Bundles with many transitive jars are resolved by a real Maven run (Maven itself is downloaded once).
// Entries are group:artifact:version; a version of "-" means "managed by the imported BOM".
const MAVEN_BUNDLES = {
  hibernate: { deps: ['org.hibernate.orm:hibernate-core:7.4.18.Final', 'com.h2database:h2:2.4.240', 'org.slf4j:slf4j-simple:2.0.17'] },
  spring: { deps: ['org.springframework:spring-context:7.0.12'] },
  boot: {
    bom: 'org.springframework.boot:spring-boot-dependencies:4.1.4',
    deps: [
      'org.springframework.boot:spring-boot-starter-webmvc:-',
      'org.springframework.boot:spring-boot-starter-data-jpa:-',
      'org.springframework.boot:spring-boot-starter-validation:-',
      'com.h2database:h2:-',
    ],
  },
};
MAVEN_BUNDLES.boottest = {
  bom: MAVEN_BUNDLES.boot.bom,
  deps: ['org.springframework.boot:spring-boot-starter-webmvc:-', 'org.springframework.boot:spring-boot-starter-validation:-', 'org.springframework:spring-test:-', 'com.jayway.jsonpath:json-path:-'],
};
const MAVEN_VERSION = '3.9.9';

async function ensureMaven() {
  const home = path.join(root, `apache-maven-${MAVEN_VERSION}`);
  const bin = path.join(home, 'bin', process.platform === 'win32' ? 'mvn.cmd' : 'mvn');
  try {
    await access(bin);
    return bin;
  } catch {
    /* download below */
  }
  await mkdir(root, { recursive: true });
  const zip = path.join(root, `maven-${MAVEN_VERSION}.zip`);
  const url = `https://repo1.maven.org/maven2/org/apache/maven/apache-maven/${MAVEN_VERSION}/apache-maven-${MAVEN_VERSION}-bin.zip`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download failed (${res.status}): ${url}`);
  await writeFile(zip, Buffer.from(await res.arrayBuffer()));
  if (process.platform === 'win32') {
    await exec('powershell', ['-NoProfile', '-Command', `Expand-Archive -Force -LiteralPath '${zip}' -DestinationPath '${root}'`]);
  } else {
    await exec('unzip', ['-q', '-o', zip, '-d', root]);
  }
  return bin;
}

async function resolveMavenBundle(name) {
  const def = MAVEN_BUNDLES[name];
  const dir = path.join(root, `bundle-${name}`);
  const lib = path.join(dir, 'lib');
  try {
    const have = (await readdir(lib)).filter((f) => f.endsWith('.jar'));
    if (have.length) return have.map((f) => path.join(lib, f));
  } catch {
    /* resolve below */
  }
  await mkdir(dir, { recursive: true });
  const dep = (c) => {
    const [g, a, v] = c.split(':');
    return `<dependency><groupId>${g}</groupId><artifactId>${a}</artifactId>${v === '-' ? '' : `<version>${v}</version>`}</dependency>`;
  };
  const bom = def.bom
    ? (([g, a, v]) => `<dependencyManagement><dependencies><dependency><groupId>${g}</groupId><artifactId>${a}</artifactId><version>${v}</version><type>pom</type><scope>import</scope></dependency></dependencies></dependencyManagement>`)(def.bom.split(':'))
    : '';
  await writeFile(
    path.join(dir, 'pom.xml'),
    `<project xmlns="http://maven.apache.org/POM/4.0.0"><modelVersion>4.0.0</modelVersion><groupId>x</groupId><artifactId>${name}</artifactId><version>1</version>${bom}<dependencies>${def.deps.map(dep).join('')}</dependencies></project>`
  );
  const mvn = await ensureMaven();
  await exec(mvn, ['-B', '-q', '-f', path.join(dir, 'pom.xml'), 'dependency:copy-dependencies', `-DoutputDirectory=${lib}`, '-DincludeScope=runtime'], {
    env: process.env,
    shell: process.platform === 'win32',
    maxBuffer: 1 << 24,
  });
  return (await readdir(lib)).filter((f) => f.endsWith('.jar')).map((f) => path.join(lib, f));
}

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
    if (MAVEN_BUNDLES[name]) {
      for (const j of await resolveMavenBundle(name)) jars.add(j);
      continue;
    }
    const coords = BUNDLES[name];
    if (!coords) throw new Error(`unknown deps bundle "${name}"`);
    for (const c of coords) jars.add(await fetchJar(c));
  }
  return [...jars];
}
