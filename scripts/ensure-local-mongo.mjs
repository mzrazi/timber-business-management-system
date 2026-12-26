import { readFile } from 'node:fs/promises';

let uri = process.env.MONGODB_URI;
if (!uri) {
  try {
    const env = await readFile('.env.local', 'utf8');
    uri = env.match(/^\s*MONGODB_URI\s*=\s*([^\r\n]+)/m)?.[1]?.trim().replace(/^['"]|['"]$/g, '');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

if (uri) {
  const address = new URL(uri);
  if (address.protocol === 'mongodb:' && address.hostname === '127.0.0.1' &&
      address.port === '27028' && address.searchParams.get('replicaSet') === 'timber_local') {
    await import('./local-mongo.mjs');
  }
}
