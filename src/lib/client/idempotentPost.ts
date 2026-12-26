/** Reuse the same key after an interrupted response, including after a page reload. */
export async function idempotentPost(url: string, payload: unknown, operation: 'sale' | 'payment') {
  const body = JSON.stringify(payload);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body));
  const fingerprint = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  const storageKey = `pending-${operation}-${fingerprint}`;
  const key = sessionStorage.getItem(storageKey) || crypto.randomUUID();
  sessionStorage.setItem(storageKey, key);
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body,
  });
  // Keep the key until the response body has been read successfully by the caller.
  return { response, complete: () => sessionStorage.removeItem(storageKey) };
}
