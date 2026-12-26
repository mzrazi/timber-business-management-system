import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

vi.mock('@/lib/auth/session', () => ({ getCurrentSession: vi.fn().mockResolvedValue(null) }));

import * as sales from './sales/route';
import * as payments from './payments/route';
import * as inventory from './inventory/route';
import * as adjustments from './inventory/[id]/adjust/route';
import * as customers from './customers/route';
import * as customer from './customers/[id]/route';
import * as settings from './settings/route';
import * as reports from './reports/route';
import * as dues from './payments/dues/route';
import * as sale from './sales/[id]/route';
import * as item from './inventory/[id]/route';
import * as me from './auth/me/route';

describe('protected API authorization', () => {
  it('rejects unauthenticated reads and writes before accessing the database', async () => {
    const routes = [sales, payments, inventory, adjustments, customers, customer, settings, reports, dues, sale, item, me];
    for (const route of routes) {
      for (const handler of Object.values(route)) {
        if (typeof handler !== 'function') continue;
        const request = new NextRequest('http://localhost/api/test', { method: 'POST', body: '{}' });
        const response = await handler(request as never, { params: Promise.resolve({ id: 'test' }) } as never);
        expect(response.status).toBe(401);
      }
    }
  });
});
