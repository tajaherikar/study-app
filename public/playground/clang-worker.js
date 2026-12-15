importScripts('/playground/clang/clang-wasm.global.js');

self.addEventListener('message', async (event) => {
  const { language, code } = event.data;

  if (language !== 'c' && language !== 'cpp') {
    self.postMessage({ type: 'error', message: 'Unsupported compiler language.' });
    return;
  }

  let compiler;

  try {
    compiler = await self.clangWasm.createCompiler(language, {
      baseUrl: new URL('/playground/clang/', self.location.origin),
      onProgress: (progress) => self.postMessage({ type: 'progress', progress }),
    });

    self.postMessage({ type: 'status', message: 'Compiling and running…' });
    const result = await compiler.run(code);
    self.postMessage({
      type: 'result',
      output: result.output,
      errors: result.errors,
      exitCode: result.exitCode,
    });
  } catch (error) {
    self.postMessage({
      type: 'error',
      message: error instanceof Error ? error.message : String(error),
    });
  } finally {
    compiler?.dispose();
  }
});
