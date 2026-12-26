import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import mongoose from 'mongoose';

async function freePort() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  return port;
}

async function run() {
  const port = await freePort();
  const dir = await mkdtemp(join(tmpdir(), 'timber-integration-'));
  const uri = `mongodb://127.0.0.1:${port}/?directConnection=true`;
  const child = spawn(process.env.MONGOD_BINARY || 'mongod', [
    '--bind_ip', '127.0.0.1', '--port', String(port), '--dbpath', dir,
    '--replSet', 'timber_test', '--logpath', join(dir, 'mongod.log'),
  ], { windowsHide: true, stdio: 'ignore' });
  let spawnError;
  child.on('error', error => { spawnError = error; });
  const client = new mongoose.mongo.MongoClient(uri, { serverSelectionTimeoutMS: 1000 });
  try {
    const deadline = Date.now() + 30000;
    while (true) {
      if (spawnError) throw new Error('mongod was not found. Install MongoDB Community or set MONGOD_BINARY.');
      if (child.exitCode !== null) throw new Error('Temporary mongod exited during startup.');
      try { await client.connect(); break; } catch {
        if (Date.now() > deadline) throw new Error('Temporary mongod did not start.');
        await delay(300);
      }
    }
    await client.db('admin').command({ replSetInitiate: { _id: 'timber_test', members: [{ _id: 0, host: `127.0.0.1:${port}` }] } });
    while (!(await client.db('admin').command({ hello: 1 })).isWritablePrimary) {
      if (Date.now() > deadline) throw new Error('Temporary replica set did not elect a primary.');
      await delay(300);
    }
    const tests = spawn(process.execPath, ['node_modules/vitest/vitest.mjs', 'run',
      'src/services/business.integration.test.ts', 'src/app/api/workflow.integration.test.ts'], {
      stdio: 'inherit', env: { ...process.env, TIMBER_TEST_MONGO_URI: `mongodb://127.0.0.1:${port}/?replicaSet=timber_test&directConnection=true` },
    });
    const [code] = await once(tests, 'exit');
    process.exitCode = code ?? 1;
  } finally {
    await client.close();
    if (!spawnError && child.exitCode === null) {
      child.kill();
      await once(child, 'exit');
    }
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

run().catch(error => { console.error(error.message); process.exitCode = 1; });
