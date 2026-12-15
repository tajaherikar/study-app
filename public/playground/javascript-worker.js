function formatValue(value) {
  if (typeof value === 'string') return value;

  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

self.addEventListener('message', ({ data }) => {
  const logs = [];
  const sandboxConsole = {
    log: (...args) => logs.push(args.map(formatValue).join(' ')),
    error: (...args) => logs.push(`ERROR: ${args.map(formatValue).join(' ')}`),
    warn: (...args) => logs.push(`WARN: ${args.map(formatValue).join(' ')}`),
  };

  try {
    const execute = new Function(
      'console',
      'queueMicrotask',
      'Promise',
      'setTimeout',
      'structuredClone',
      data.code
    );

    execute(
      sandboxConsole,
      queueMicrotask,
      Promise,
      setTimeout,
      structuredClone
    );
    setTimeout(() => self.postMessage({ type: 'result', logs }), 750);
  } catch (error) {
    self.postMessage({
      type: 'result',
      logs,
      error: error instanceof Error ? error.message : String(error),
    });
  }
});
