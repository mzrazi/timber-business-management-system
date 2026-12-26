import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, writeFile, access } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import mongoose from 'mongoose';

const port = 27028;
const setName = 'timber_local';
const root = resolve('.local/mongodb');
const dataPath = join(root, 'data');
const marker = join(root, 'copy-complete');
const uri = `mongodb://127.0.0.1:${port}/?directConnection=true`;
const copy = process.argv.includes('--copy-from-current');
const installed = 'C:/Program Files/MongoDB/Server/6.0/bin/mongod.exe';
const binary = process.env.MONGOD_BINARY || (existsSync(installed) ? installed : 'mongod');
const client = new mongoose.mongo.MongoClient(uri, { serverSelectionTimeoutMS: 1000 });

async function hello() {
  try {
    await client.connect();
    return await client.db('admin').command({ hello: 1 });
  } catch {
    return null;
  }
}

async function copyDatabase() {
  if (existsSync(marker)) throw new Error('Local copy already exists. No data was changed.');
  const source = process.env.MONGODB_URI;
  if (!source) throw new Error('MONGODB_URI is required for the initial copy.');
  const address = new URL(source);
  if (address.protocol !== 'mongodb:' || !['localhost', '127.0.0.1'].includes(address.hostname) || Number(address.port) === port) {
    throw new Error('The source must be a different local MongoDB instance.');
  }
  const sourceClient = new mongoose.mongo.MongoClient(source, { serverSelectionTimeoutMS: 5000 });
  try {
    await sourceClient.connect();
    const from = sourceClient.db();
    const to = client.db(from.databaseName);
    const collections = (await from.listCollections({}, { nameOnly: true }).toArray())
      .filter(c => !c.name.startsWith('system.'));
    for (const collection of collections) {
      if (await to.collection(collection.name).countDocuments()) {
        throw new Error('Target contains data. Copy stopped without overwriting records.');
      }
    }
    for (const { name } of collections) {
      const sourceCollection = from.collection(name);
      const targetCollection = to.collection(name);
      const cursor = sourceCollection.find({});
      let batch = [];
      for await (const document of cursor) {
        batch.push(document);
        if (batch.length === 500) {
          await targetCollection.insertMany(batch);
          batch = [];
        }
      }
      if (batch.length) await targetCollection.insertMany(batch);
      const indexes = (await sourceCollection.listIndexes().toArray()).filter(i => i.name !== '_id_');
      const allowed = ['name', 'key', 'unique', 'sparse', 'expireAfterSeconds', 'partialFilterExpression',
        'collation', 'weights', 'default_language', 'language_override', 'hidden'];
      for (const index of indexes) {
        const spec = Object.fromEntries(Object.entries(index).filter(([key]) => allowed.includes(key)));
        await targetCollection.createIndex(spec.key, Object.fromEntries(Object.entries(spec).filter(([key]) => key !== 'key')));
      }
    }
    await writeFile(marker, from.databaseName + '\n', { flag: 'wx' });
    console.log('Local database copied. Original database remains unchanged.');
  } finally {
    await sourceClient.close();
  }
}

try {
  let state = await hello();
  if (state && (!existsSync(marker) || state.setName !== setName)) {
    throw new Error('Port 27028 is already in use. Refusing to use an unknown server.');
  }
  if (!state) {
    await mkdir(dataPath, { recursive: true });
    const child = spawn(binary, ['--bind_ip', '127.0.0.1', '--port', String(port),
      '--dbpath', dataPath, '--replSet', setName, '--logpath', join(root, 'mongod.log'), '--logappend'],
      { detached: true, windowsHide: true, stdio: 'ignore' });
    let failure;
    child.on('error', error => { failure = error; });
    child.unref();
    const deadline = Date.now() + 30000;
    while (!state && Date.now() < deadline) {
      if (failure || child.exitCode !== null) throw new Error('Could not start local mongod. Check MONGOD_BINARY and .local/mongodb/mongod.log.');
      await delay(300);
      state = await hello();
    }
    if (!state) throw new Error('Local MongoDB startup timed out.');
    if (!state.setName) {
      await client.db('admin').command({ replSetInitiate: {
        _id: setName, members: [{ _id: 0, host: `127.0.0.1:${port}` }],
      } });
    } else if (state.setName !== setName) {
      throw new Error('Unexpected replica set on port 27028.');
    }
    while (!(await client.db('admin').command({ hello: 1 })).isWritablePrimary) {
      if (Date.now() > deadline) throw new Error('Local replica set did not elect a primary.');
      await delay(300);
    }
  }
  if (copy) await copyDatabase();
  else await access(marker);
  console.log('Timber local replica set is ready on 127.0.0.1:27028.');
} finally {
  await client.close();
}
