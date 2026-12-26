import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { NextRequest } from 'next/server';
import { connectToDatabase } from '@/lib/db/connection';
import { paymentRecordHref } from '@/lib/client/paymentLinks';
import User from '@/models/User';
import * as customers from './customers/route';
import * as customer from './customers/[id]/route';
import * as inventory from './inventory/route';
import * as item from './inventory/[id]/route';
import * as adjustment from './inventory/[id]/adjust/route';
import * as sales from './sales/route';
import * as sale from './sales/[id]/route';
import * as payments from './payments/route';
import * as reports from './reports/route';
import * as settings from './settings/route';

const userId = new mongoose.Types.ObjectId().toString();
vi.mock('@/lib/auth/session', () => ({
  getCurrentSession: vi.fn(async () => ({ userId, username: 'workflow-owner', name: 'Workflow owner', role: 'owner' })),
}));

const baseUri = process.env.TIMBER_TEST_MONGO_URI;
const dbName = 'timber_it_' + randomUUID().replace(/-/g, '');

function request(path: string, method = 'GET', body?: unknown, key?: string) {
  return new NextRequest('http://localhost/api/' + path, {
    method,
    headers: { 'content-type': 'application/json', ...(key ? { 'idempotency-key': key } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

function context(id: string) {
  return { params: Promise.resolve({ id }) };
}

describe.runIf(Boolean(baseUri))('isolated API workflow', () => {
  let connected = false;

  beforeAll(async () => {
    const url = new URL(baseUri!);
    if (url.protocol !== 'mongodb:' || !['localhost', '127.0.0.1'].includes(url.hostname) ||
        url.username || url.password || !url.searchParams.get('replicaSet')) {
      throw new Error('An unauthenticated loopback replica set is required');
    }
    url.pathname = '/' + dbName;
    url.searchParams.set('directConnection', 'true');
    vi.stubEnv('MONGODB_URI', url.toString());
    await connectToDatabase();
    const hello = await mongoose.connection.db!.admin().command({ hello: 1 });
    if (!hello.setName || mongoose.connection.name !== dbName) throw new Error('Disposable database required');
    connected = true;
    await User.create({ _id: userId, username: 'workflow-owner', name: 'Workflow owner', passwordHash: 'test-only' });
  }, 60000);

  afterAll(async () => {
    if (connected && mongoose.connection.name === dbName) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    vi.unstubAllEnvs();
  }, 60000);

  it('registers a customer, receives stock, sells, records payment and reconciles reports', async () => {
    const profile = await settings.PUT(request('settings', 'PUT', {
      businessName: 'Workflow test depot', phone: '0000000000', gstin: '32ABCDE1234F1Z5',
      address: { line1: 'Test yard', city: 'Kochi', state: 'Kerala', stateCode: '32', pincode: '683001' },
    }));
    expect(profile.status).toBe(200);

    const invalid = await customers.POST(request('customers', 'POST', {
      name: 'Workflow customer', phone: '0000000005', pan: 'BAD',
    }));
    expect(invalid.status).toBe(400);
    const created = await customers.POST(request('customers', 'POST', {
      name: 'Workflow customer', phone: '0000000005', pan: 'AAAAA0000A',
    }));
    expect(created.status).toBe(201);
    const customerId = (await created.json()).customer._id;
    const cleared = await customer.PUT(request('customers/' + customerId, 'PUT', { pan: '' }), context(customerId));
    expect(cleared.status).toBe(200);
    const reloaded = await customer.GET(request('customers/' + customerId), context(customerId));
    expect((await reloaded.json()).customer.pan).toBeUndefined();

    const received = await inventory.POST(request('inventory', 'POST', {
      itemCode: 'WORKFLOW-TEAK', timberType: 'CUT_TIMBER', woodType: 'Teak',
      cutDimensions: { thickness: 2, width: 4, length: 9 }, initialQuantity: 10,
      defaultSellingRate: 500, rateUnit: 'PER_CFT',
    }));
    expect(received.status).toBe(201);
    const itemId = (await received.json()).item._id;
    const adjusted = await adjustment.POST(request('inventory/' + itemId + '/adjust', 'POST', {
      transactionType: 'ADJUSTMENT_ADD', quantity: 2, reason: 'Workflow count',
    }), context(itemId));
    expect(adjusted.status).toBe(200);

    const saleBody = { customerId, taxType: 'INTRA_STATE', items: [{ itemId, quantity: 2, unitRate: 500, gstRatePercent: 18 }] };
    const saleKey = randomUUID();
    const sold = await sales.POST(request('sales', 'POST', saleBody, saleKey));
    expect(sold.status).toBe(201);
    const invoice = (await sold.json()).sale;
    expect(invoice.grandTotalAmount).toBe(590);
    const replay = await sales.POST(request('sales', 'POST', saleBody, saleKey));
    expect((await replay.json()).sale._id).toBe(invoice._id);
    const detail = await sale.GET(request('sales/' + invoice._id), context(invoice._id));
    const loaded = (await detail.json()).sale;
    expect(paymentRecordHref(invoice._id, loaded.customerId)).toContain('customerId=' + customerId);

    const paymentKey = randomUUID();
    const paymentBody = { customerId, saleId: invoice._id, amount: 100, paymentMode: 'CASH' };
    const paid = await payments.POST(request('payments', 'POST', paymentBody, paymentKey));
    expect(paid.status).toBe(201);
    const receipt = (await paid.json()).payment;
    const paymentReplay = await payments.POST(request('payments', 'POST', paymentBody, paymentKey));
    expect((await paymentReplay.json()).payment._id).toBe(receipt._id);
    const updated = await sale.GET(request('sales/' + invoice._id), context(invoice._id));
    expect((await updated.json()).sale.balanceDueAmount).toBe(490);
    const history = await item.GET(request('inventory/' + itemId), context(itemId));
    const stock = await history.json();
    expect(stock.item.quantity).toBe(10);
    expect(stock.transactions).toHaveLength(3);
    for (const type of ['inventory', 'sales', 'payments', 'movement']) {
      const report = await reports.GET(request('reports?type=' + type));
      expect(report.status).toBe(200);
      expect((await report.json()).success).toBe(true);
    }
  }, 60000);
});
