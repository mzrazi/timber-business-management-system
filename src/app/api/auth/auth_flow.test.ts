import { describe, it, expect, beforeAll } from 'vitest';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import {
  createSessionToken,
  verifySessionToken,
  SESSION_COOKIE_NAME,
} from '@/lib/auth/session';
import { LoginSchema } from '@/validators/auth.schema';

beforeAll(() => {
  process.env.AUTH_SECRET = 'vitest-only-secret-key-with-more-than-32-bytes';
});

describe('Step 2 Authentication & Session Flow Tests', () => {
  const seedUsername = 'test-owner';
  const seedPassword = 'test-only-password-2026';
  let hashedPassword = '';

  it('1. Secure Password Hashing: Hashes the configured test password using bcrypt with salt rounds', async () => {
    hashedPassword = await hashPassword(seedPassword);
    expect(hashedPassword).toBeDefined();
    expect(hashedPassword).not.toBe(seedPassword);
    expect(hashedPassword.length).toBeGreaterThan(30);
  });

  it('2. Successful Login Verification: Verifies correct credentials match bcrypt hash', async () => {
    const isCorrect = await verifyPassword(seedPassword, hashedPassword);
    expect(isCorrect).toBe(true);
  });

  it('3. Incorrect Password Rejection: Rejects wrong password attempts', async () => {
    const isWrong = await verifyPassword('wrong_password_123', hashedPassword);
    expect(isWrong).toBe(false);
  });

  it('4. Session Token Generation: Creates signed JWT session token with user payload', async () => {
    const token = await createSessionToken({
      userId: 'mock_owner_id_123',
      username: seedUsername,
      name: 'Timber Business Owner',
      role: 'owner',
    });

    expect(token).toBeDefined();
    expect(typeof token).toBe('string');
    expect(token.split('.').length).toBe(3);

    // Verify token payload
    const decoded = await verifySessionToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.username).toBe(seedUsername);
    expect(decoded?.role).toBe('owner');
  });

  it('5. Unauthenticated / Invalid Token Rejection: Rejects corrupt or forged tokens', async () => {
    const forgedToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.tampered_signature';
    const decoded = await verifySessionToken(forgedToken);
    expect(decoded).toBeNull();
  });

  it('6. Login Form Validation: Validates strict input requirements', () => {
    const valid = LoginSchema.safeParse({ username: 'test-owner', password: 'test-only-password-2026' });
    expect(valid.success).toBe(true);

    const empty = LoginSchema.safeParse({ username: '', password: '' });
    expect(empty.success).toBe(false);

    const short = LoginSchema.safeParse({ username: 'ad', password: '123' });
    expect(short.success).toBe(false);
  });

  it('7. Cookie Configuration: Verifies session cookie name convention', () => {
    expect(SESSION_COOKIE_NAME).toBe('timber_session');
  });
});
