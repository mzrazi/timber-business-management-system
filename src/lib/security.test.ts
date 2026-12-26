import { afterEach, describe, expect, it, vi } from 'vitest';
import { BusinessError, publicErrorMessage, apiErrorStatus } from './apiErrors';
import { getAuthSecret } from './auth/secret';

afterEach(() => vi.unstubAllEnvs());

describe('security boundaries', () => {
  it('returns only explicitly public business messages', () => {
    expect(publicErrorMessage(new BusinessError('Insufficient stock', 409), 'Failed')).toBe('Insufficient stock');
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(publicErrorMessage(new Error('mongodb://private-host'), 'Failed')).toBe('Failed');
    expect(log).not.toHaveBeenCalledWith(expect.anything(), expect.stringContaining('private-host'));
    log.mockRestore();
    expect(apiErrorStatus(new BusinessError('Conflict', 409))).toBe(409);
    expect(apiErrorStatus(new Error('Internal'))).toBe(500);
  });

  it('rejects absent and short session secrets', () => {
    vi.stubEnv('AUTH_SECRET', '');
    vi.stubEnv('JWT_SECRET', '');
    expect(() => getAuthSecret()).toThrow();
    vi.stubEnv('AUTH_SECRET', 'short');
    expect(() => getAuthSecret()).toThrow();
    vi.stubEnv('AUTH_SECRET', 'a'.repeat(32));
    expect(getAuthSecret()).toHaveLength(32);
  });
});
