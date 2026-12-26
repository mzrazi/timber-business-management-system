import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import { connectToDatabase } from '@/lib/db/connection';
import { createInventoryItem, adjustStock, getItemTransactions } from '@/services/inventoryService';
import { createSale } from '@/services/salesService';
import { recordPayment } from '@/services/paymentService';
import { allowLoginAttempt } from '@/lib/auth/loginThrottle';
import InventoryItem from '@/models/InventoryItem';
import InventoryTransaction from '@/models/InventoryTransaction';
import Sale from '@/models/Sale';
import Payment from '@/models/Payment';
import Customer from '@/models/Customer';
import BusinessSettings from '@/models/BusinessSettings';
import User from '@/models/User';
import { createCustomer, updateCustomer, getCustomerById } from '@/services/customerService';
import { CreateCustomerSchema, UpdateCustomerSchema } from '@/validators/customer.schema';

// Only a loopback replica set is accepted. Each run gets a fresh database name.
const baseUri = process.env.TIMBER_TEST_MONGO_URI;
const databaseName = `timber_it_${randomUUID().replace(/-/g, '')}`;
const userId = new mongoose.Types.ObjectId().toString();

describe.runIf(Boolean(baseUri))('business transactions on a disposable replica set', () => {
  let customerId: string;
  let connected = false;

  beforeAll(async () => {
    const url = new URL(baseUri!);
    if (url.protocol !== 'mongodb:' || !['127.0.0.1', 'localhost'].includes(url.hostname) ||
        url.username || url.password || !url.searchParams.get('replicaSet')) {
      throw new Error('TIMBER_TEST_MONGO_URI must be an unauthenticated loopback replica set URI');
    }
    url.pathname = `/${databaseName}`;
    url.searchParams.set('directConnection', 'true');
    vi.stubEnv('MONGODB_URI', url.toString());
    await connectToDatabase();
    const hello = await mongoose.connection.db!.admin().command({ hello: 1 });
    if (!hello.setName || mongoose.connection.name !== databaseName) throw new Error('Disposable replica set required');
    connected = true;
    await Promise.all([Sale.init(), Payment.init(), InventoryItem.init(), InventoryTransaction.init()]);
    await User.create({ _id: userId, name: 'Integration owner', username: 'integration-owner', passwordHash: 'test-only' });
    const customer = await Customer.create({ name: 'Integration customer', phone: '9876543210' });
    customerId = customer._id.toString();
    await BusinessSettings.create({
      businessName: 'Integration business', phone: '9876543210', gstin: '32ABCDE1234F1Z5',
      address: { line1: 'Test yard', city: 'Kochi', state: 'Kerala', stateCode: '32', pincode: '683001' },
    });
  }, 60000);

  afterAll(async () => {
    vi.restoreAllMocks();
    if (connected && mongoose.connection.name === databaseName) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    vi.unstubAllEnvs();
  }, 60000);

  async function stock() {
    const { item } = await createInventoryItem({
      itemCode: `TEST-${randomUUID()}`, timberType: 'CUT_TIMBER', woodType: 'Teak',
      cutDimensions: { thickness: 2, width: 4, length: 9 }, initialQuantity: 100,
      defaultSellingRate: 500, rateUnit: 'PER_PIECE', lowStockThreshold: 5,
    }, userId);
    return item._id.toString();
  }

  function saleInput(itemId: string, quantity: number) {
    return { customerId, taxType: 'INTRA_STATE' as const,
      items: [{ itemId, quantity, unitRate: 500, gstRatePercent: 0 }],
      initialPaymentAmount: 0, paymentMode: 'CASH' as const };
  }

  it('loads inventory history with populated users', async () => {
    const itemId = await stock();
    const transactions = await getItemTransactions(itemId);
    expect(transactions).toHaveLength(1);
    expect(transactions[0].createdBy).toMatchObject({ name: 'Integration owner', username: 'integration-owner' });
  });

  it('clears customer tax IDs explicitly while preserving omitted fields', async () => {
    const customer = await createCustomer(CreateCustomerSchema.parse({
      name: 'Isolated customer', phone: '0000000005', pan: 'AAAAA0000A', gstin: '32AAAAA0000A1Z5',
    }));
    const id = customer._id.toString();
    await updateCustomer(id, UpdateCustomerSchema.parse({ name: 'Updated customer' }));
    expect((await getCustomerById(id))?.pan).toBe('AAAAA0000A');
    await updateCustomer(id, UpdateCustomerSchema.parse({ pan: '', gstin: '' }));
    const reloaded = await getCustomerById(id);
    expect(reloaded?.pan).toBeUndefined();
    expect(reloaded?.gstin).toBeUndefined();
  });

  it('reconciles intake, sale and damaged stock', async () => {
    const itemId = await stock();
    await createSale(saleInput(itemId, 20), userId, randomUUID());
    await adjustStock({ itemId, transactionType: 'DAMAGED_LOST', quantity: 5, reason: 'Test damage' }, userId);
    const item = await InventoryItem.findById(itemId).lean();
    const ledger = await InventoryTransaction.find({ itemId }).sort({ createdAt: 1 }).lean();
    expect(item?.quantity).toBe(75);
    expect(ledger.reduce((sum, row) => sum + row.quantityChange, 0)).toBe(75);
  });

  it('rejects insufficient stock and rolls back a failure after deduction', async () => {
    const itemId = await stock();
    await expect(createSale(saleInput(itemId, 101), userId, randomUUID())).rejects.toThrow();
    const failure = vi.spyOn(Sale, 'create').mockRejectedValueOnce(new Error('forced failure') as never);
    try {
      await expect(createSale(saleInput(itemId, 20), userId, randomUUID())).rejects.toThrow('forced failure');
    } finally { failure.mockRestore(); }
    expect((await InventoryItem.findById(itemId))?.quantity).toBe(100);
    expect(await InventoryTransaction.countDocuments({ itemId })).toBe(1);
    expect(await Sale.countDocuments({ 'items.itemId': itemId })).toBe(0);
  });

  it('prevents concurrent overselling and replays duplicate requests', async () => {
    const itemId = await stock();
    const results = await Promise.allSettled([70, 60].map(q => createSale(saleInput(itemId, q), userId, randomUUID())));
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    expect((await InventoryItem.findById(itemId))!.quantity).toBeGreaterThanOrEqual(0);
    const key = randomUUID();
    const input = saleInput(itemId, 1);
    const [a, b] = await Promise.all([createSale(input, userId, key), createSale(input, userId, key)]);
    expect(a._id.toString()).toBe(b._id.toString());
    await expect(createSale(saleInput(itemId, 2), userId, key)).rejects.toThrow('different details');
  }, 60000);

  it('reconciles installments, rejects overpayment and protects concurrent payments', async () => {
    const itemId = await stock();
    const sale = await createSale(saleInput(itemId, 100), userId, randomUUID());
    const input = { customerId, saleId: sale._id.toString(), amount: 20000, paymentMode: 'CASH' as const };
    const key = randomUUID();
    const [a, b] = await Promise.all([recordPayment(input, userId, key), recordPayment(input, userId, key)]);
    expect(a._id.toString()).toBe(b._id.toString());
    await recordPayment({ ...input, amount: 10000 }, userId, randomUUID());
    await expect(recordPayment({ ...input, amount: 21000 }, userId, randomUUID())).rejects.toThrow();
    const results = await Promise.allSettled([15000, 15000].map(amount => recordPayment({ ...input, amount }, userId, randomUUID())));
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    const updated = await Sale.findById(sale._id);
    expect(updated?.balanceDueAmount).toBe(5000);
    const payments = await Payment.find({ saleId: sale._id }).lean();
    expect(payments.reduce((sum, p) => sum + p.amount, 0)).toBe(45000);
    expect(new Set(payments.map(p => p.paymentNumber)).size).toBe(3);
  }, 60000);

  it('limits repeated login attempts across requests', async () => {
    const username = `test-${randomUUID()}`;
    for (let i = 0; i < 8; i++) expect(await allowLoginAttempt(username)).toBe(true);
    expect(await allowLoginAttempt(username)).toBe(false);
  });
});
