import { describe, it, expect, beforeAll } from 'vitest';
import { hashPassword, verifyPassword } from './password';
import { createSessionToken, verifySessionToken } from './session';
import { LoginSchema } from '@/validators/auth.schema';

beforeAll(() => {
  process.env.AUTH_SECRET = 'vitest-only-secret-key-with-more-than-32-bytes';
});

describe('Authentication Module Tests', () => {
  describe('Password Hashing & Verification', () => {
    it('hashes a plain text password and verifies it successfully', async () => {
      const password = 'timber_secure_password_2026';
      const hash = await hashPassword(password);

      expect(hash).toBeDefined();
      expect(hash).not.toBe(password);
      expect(hash.startsWith('$2')).toBe(true);

      const isValid = await verifyPassword(password, hash);
      expect(isValid).toBe(true);
    });

    it('rejects incorrect password against hash', async () => {
      const password = 'correct_password';
      const hash = await hashPassword(password);

      const isInvalid = await verifyPassword('wrong_password', hash);
      expect(isInvalid).toBe(false);
    });

    it('throws error when password is too short', async () => {
      await expect(hashPassword('123')).rejects.toThrow('Password must be at least 6 characters long');
    });

    it('handles empty or missing password verification gracefully', async () => {
      expect(await verifyPassword('', 'somehash')).toBe(false);
      expect(await verifyPassword('somepass', '')).toBe(false);
    });
  });

  describe('JWT Session Tokens (jose)', () => {
    it('creates and verifies a valid JWT session token', async () => {
      const payload = {
        userId: 'user_123456',
        username: 'admin',
        name: 'Timber Owner',
        role: 'owner' as const,
      };

      const token = await createSessionToken(payload);
      expect(typeof token).toBe('string');
      expect(token.split('.').length).toBe(3);

      const decoded = await verifySessionToken(token);
      expect(decoded).not.toBeNull();
      expect(decoded?.userId).toBe('user_123456');
      expect(decoded?.username).toBe('admin');
      expect(decoded?.role).toBe('owner');
    });

    it('rejects tampered or invalid JWT tokens', async () => {
      const invalidToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.invalid.signature';
      const decoded = await verifySessionToken(invalidToken);
      expect(decoded).toBeNull();
    });
  });

  describe('Login Validation Schema', () => {
    it('accepts valid credentials input', () => {
      const result = LoginSchema.safeParse({
        username: 'admin',
        password: 'timber_password',
      });
      expect(result.success).toBe(true);
    });

    it('rejects short username or password', () => {
      const result = LoginSchema.safeParse({
        username: 'a',
        password: '123',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const errors = result.error.flatten().fieldErrors;
        expect(errors.username).toBeDefined();
        expect(errors.password).toBeDefined();
      }
    });

    it('rejects empty input', () => {
      const result = LoginSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });
});
