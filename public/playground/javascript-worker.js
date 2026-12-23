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
  let pendingTimers = 0;
  let done = false;

  const sandboxConsole = {
    log: (...args) => logs.push(args.map(formatValue).join(' ')),
    error: (...args) => logs.push(`ERROR: ${args.map(formatValue).join(' ')}`),
    warn: (...args) => logs.push(`WARN: ${args.map(formatValue).join(' ')}`),
  };

  // Track timers so the result is posted once the program has gone idle,
  // instead of after a fixed delay that silently drops late output.
  const trackedSetTimeout = (callback, delay, ...args) => {
    pendingTimers += 1;
    return setTimeout(() => {
      pendingTimers -= 1;
      try {
        if (typeof callback === 'function') callback(...args);
      } catch (error) {
        sandboxConsole.error(error instanceof Error ? error.message : error);
      }
      settleWhenIdle();
    }, delay);
  };

  function finish(error) {
    if (done) return;
    done = true;
    self.postMessage({ type: 'result', logs, error });
  }

  // Wait one macrotask so promise continuations run before checking timers.
  function settleWhenIdle() {
    setTimeout(() => {
      if (pendingTimers === 0) finish();
    }, 0);
  }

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
      trackedSetTimeout,
      structuredClone
    );
    settleWhenIdle();
  } catch (error) {
    finish(error instanceof Error ? error.message : String(error));
  }
});
