export function getAuthSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET || process.env.JWT_SECRET;
  if (!secret || new TextEncoder().encode(secret).length < 32) {
    throw new Error('A session secret of at least 32 bytes must be configured.');
  }
  return new TextEncoder().encode(secret);
}
