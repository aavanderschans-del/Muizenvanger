import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

export async function ensureTestServer(url) {
  async function ready() {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
      return response.ok && (await response.text()).includes('Sander Kat');
    } catch {
      return false;
    }
  }
  if (await ready()) return async () => {};
  const target = new URL(url);
  if (!['localhost', '127.0.0.1'].includes(target.hostname)) {
    throw new Error(`De opgegeven testserver reageert niet: ${url}`);
  }
  let output = '';
  const server = spawn(
    process.execPath,
    [
      fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url)),
      '--host',
      '127.0.0.1',
      '--port',
      target.port || '3000',
      '--strictPort',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  );
  for (const stream of [server.stdout, server.stderr])
    stream.on('data', (chunk) => {
      output = (output + chunk).slice(-4000);
    });
  const stop = async () => {
    if (server.exitCode !== null || server.signalCode !== null) return;
    server.kill('SIGTERM');
    await Promise.race([new Promise((resolve) => server.once('exit', resolve)), delay(2000)]);
    if (server.exitCode === null && server.signalCode === null) server.kill('SIGKILL');
  };
  try {
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      if (server.exitCode !== null) throw new Error(output);
      if (await ready()) return stop;
      await delay(150);
    }
    throw new Error(`De testserver startte niet op tijd. ${output}`);
  } catch (error) {
    await stop();
    throw error;
  }
}
