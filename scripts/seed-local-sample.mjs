import { createHash } from 'node:crypto';
import mongoose from 'mongoose';

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error('MONGODB_URI is required.');
const address = new URL(uri);
if (address.protocol !== 'mongodb:' || !['localhost', '127.0.0.1'].includes(address.hostname)) {
  throw new Error('Sample data can only be seeded to a local MongoDB instance.');
}

function sampleId(key) {
  return new mongoose.Types.ObjectId(createHash('sha256').update('timber-local-sample-v1:' + key).digest('hex').slice(0, 24));
}

const customers = [
  { name: 'Sample - Malabar Builders', phone: '0000000001', city: 'Kozhikode' },
  { name: 'Sample - Coastal Furniture', phone: '0000000002', city: 'Kochi' },
  { name: 'Sample - Highland Carpentry', phone: '0000000003', city: 'Wayanad' },
];

const inventory = [
  { code: 'SAMPLE-TEAK-01', wood: 'Teak', thickness: 2, width: 6, length: 12, quantity: 24, cost: 2200, rate: 2800, location: 'Sample Yard A' },
  { code: 'SAMPLE-ANJILI-01', wood: 'Anjili', thickness: 2, width: 4, length: 10, quantity: 18, cost: 950, rate: 1350, location: 'Sample Yard B' },
  { code: 'SAMPLE-ROSEWOOD-01', wood: 'Rosewood', thickness: 3, width: 6, length: 8, quantity: 4, cost: 3200, rate: 4100, location: 'Sample Shed' },
];

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  const db = mongoose.connection.db;
  const items = db.collection('inventoryitems');
  const ledger = db.collection('inventorytransactions');
  const customerCollection = db.collection('customers');

  for (const row of inventory) {
    const existing = await items.findOne({ itemCode: row.code }, { projection: { _id: 1 } });
    if (existing && !existing._id.equals(sampleId(row.code))) {
      throw new Error('Sample item code already belongs to another record: ' + row.code);
    }
  }

  let addedCustomers = 0;
  let addedItems = 0;
  let addedLedger = 0;
  const now = new Date();
  for (const row of customers) {
    const result = await customerCollection.updateOne(
      { _id: sampleId(row.name) },
      { $setOnInsert: {
        name: row.name, phone: row.phone,
        address: { city: row.city, state: 'Kerala', stateCode: '32' },
        notes: 'Local sample data', isActive: true, createdAt: now, updatedAt: now,
      } },
      { upsert: true }
    );
    addedCustomers += result.upsertedCount;
  }
  for (const row of inventory) {
    const id = sampleId(row.code);
    const unitVolume = Number((row.thickness * row.width * row.length / 144).toFixed(4));
    const totalVolume = Number((unitVolume * row.quantity).toFixed(3));
    const result = await items.updateOne(
      { _id: id },
      { $setOnInsert: {
        itemCode: row.code, timberType: 'CUT_TIMBER', woodType: row.wood,
        cutDimensions: { thickness: row.thickness, width: row.width, length: row.length },
        unitVolume, volumeUnit: 'CFT', quantity: row.quantity, totalVolume,
        purchaseCost: row.cost, defaultSellingRate: row.rate, rateUnit: 'PER_CFT',
        location: row.location, lowStockThreshold: 5, isActive: true, createdAt: now, updatedAt: now,
      } },
      { upsert: true }
    );
    addedItems += result.upsertedCount;
    const opening = await ledger.updateOne(
      { _id: sampleId('ledger:' + row.code) },
      { $setOnInsert: {
        itemId: id, transactionType: 'STOCK_IN', quantityChange: row.quantity,
        volumeChange: totalVolume, quantityBefore: 0, quantityAfter: row.quantity,
        volumeBefore: 0, volumeAfter: totalVolume, referenceType: 'INITIAL_STOCK',
        unitRate: row.rate, reason: 'Local sample opening stock', createdAt: now,
      } },
      { upsert: true }
    );
    addedLedger += opening.upsertedCount;
  }
  console.log(`Added ${addedCustomers} sample customers, ${addedItems} inventory items and ${addedLedger} opening stock entries.`);
} finally {
  await mongoose.disconnect();
}
