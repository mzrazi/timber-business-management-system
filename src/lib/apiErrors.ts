/** Only explicitly marked business errors may be returned to clients. */
export class BusinessError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
    this.name = 'BusinessError';
  }
}

export function publicErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof BusinessError) return error.message;
  console.error(fallback, error instanceof Error ? error.name : 'UnknownError');
  return fallback;
}

export function apiErrorStatus(error: unknown): number {
  return error instanceof BusinessError ? error.status : 500;
}
