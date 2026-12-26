import { connectToDatabase } from '@/lib/db/connection';
import InventoryItem, { IInventoryItem } from '@/models/InventoryItem';
import InventoryTransaction, { IInventoryTransaction } from '@/models/InventoryTransaction';
import User from '@/models/User';
import { calculateCutTimberVolume } from '@/lib/calculations/cutTimber';
import { calculateRawLogVolume } from '@/lib/calculations/rawLogs';
import { CreateInventoryItemInput, StockAdjustmentInput } from '@/validators/inventory.schema';
import mongoose from 'mongoose';
import { BusinessError } from '@/lib/apiErrors';

export interface InventoryFilterOptions {
  search?: string;
  timberType?: 'CUT_TIMBER' | 'RAW_LOG';
  woodType?: string;
  lowStockOnly?: boolean;
}

/**
 * Creates a new Inventory Item and registers an initial STOCK_IN transaction if quantity > 0
 */
export async function createInventoryItem(
  input: CreateInventoryItemInput,
  userId?: string
): Promise<{ item: IInventoryItem; transaction?: IInventoryTransaction }> {
  await connectToDatabase();

  // 1. Calculate unit volume using dedicated pure calculation services
  let unitVolume = 0;
  const volumeUnit = input.timberType === 'RAW_LOG' ? 'CBM' : 'CFT';

  if (input.timberType === 'CUT_TIMBER' && input.cutDimensions) {
    const calc = calculateCutTimberVolume({
      thickness: input.cutDimensions.thickness,
      width: input.cutDimensions.width,
      length: input.cutDimensions.length,
      quantity: 1,
    });
    unitVolume = calc.unitVolumeCft;
  } else if (input.timberType === 'RAW_LOG' && input.logDimensions) {
    const calc = calculateRawLogVolume({
      dimensionValue: input.logDimensions.dimensionValue,
      dimensionType: input.logDimensions.dimensionType,
      dimensionUnit: input.logDimensions.dimensionUnit,
      length: input.logDimensions.length,
      lengthUnit: input.logDimensions.lengthUnit,
      quantity: 1,
      formula: 'HOPPUS_QUARTER_GIRTH',
    });
    unitVolume = calc.unitVolumeCbm;
  }

  const initialQty = input.initialQuantity || 0;
  const totalVolume = Number((unitVolume * initialQty).toFixed(3));

  // Keep item creation and its opening ledger entry in one transaction.
  const session = await mongoose.startSession();
  let created: { item: IInventoryItem; transaction?: IInventoryTransaction } | null = null;
  try {
    await session.withTransaction(async () => {
  const [item] = await InventoryItem.create([{
    itemCode: input.itemCode.trim().toUpperCase(),
    timberType: input.timberType,
    woodType: input.woodType.trim(),
    cutDimensions: input.cutDimensions,
    logDimensions: input.logDimensions,
    unitVolume,
    volumeUnit,
    quantity: initialQty,
    totalVolume,
    purchaseCost: input.purchaseCost,
    defaultSellingRate: input.defaultSellingRate,
    rateUnit: input.rateUnit,
    hsnCode: input.hsnCode,
    location: input.location,
    lowStockThreshold: input.lowStockThreshold ?? 5,
    isActive: true,
  }], { session });

  // 3. Create initial inventory transaction if starting quantity is > 0
  let transaction: IInventoryTransaction | undefined = undefined;
  if (initialQty > 0) {
    [transaction] = await InventoryTransaction.create([{
      itemId: item._id,
      transactionType: 'STOCK_IN',
      quantityChange: initialQty,
      volumeChange: totalVolume,
      quantityBefore: 0,
      quantityAfter: initialQty,
      volumeBefore: 0,
      volumeAfter: totalVolume,
      referenceType: 'INITIAL_STOCK',
      unitRate: input.defaultSellingRate,
      reason: 'Initial stock intake on item creation',
      createdBy: userId ? new mongoose.Types.ObjectId(userId) : undefined,
    }], { session });
  }

      created = { item, transaction };
    });
    if (!created) throw new Error('Inventory transaction did not produce a result');
    return created;
  } finally {
    await session.endSession();
  }
}

/**
 * Retrieve inventory items with optional search, filters, and pagination
 */
export async function getInventoryItems(options: InventoryFilterOptions = {}) {
  await connectToDatabase();

  const query: mongoose.QueryFilter<IInventoryItem> = { isActive: true };

  if (options.timberType) {
    query.timberType = options.timberType;
  }

  if (options.woodType) {
    query.woodType = options.woodType;
  }

  if (options.search) {
    const searchRegex = new RegExp(options.search.trim(), 'i');
    query.$or = [{ itemCode: searchRegex }, { woodType: searchRegex }, { location: searchRegex }];
  }

  const items = await InventoryItem.find(query).sort({ updatedAt: -1 }).lean();

  if (options.lowStockOnly) {
    return items.filter((item) => item.quantity <= (item.lowStockThreshold ?? 5));
  }

  return items;
}

/**
 * Retrieve a single inventory item by ID
 */
export async function getInventoryItemById(itemId: string) {
  await connectToDatabase();

  if (!mongoose.Types.ObjectId.isValid(itemId)) {
    return null;
  }

  return InventoryItem.findById(itemId).lean();
}

/**
 * Retrieve all transactions for a specific item (Audit Ledger)
 */
export async function getItemTransactions(itemId: string) {
  await connectToDatabase();

  if (!mongoose.Types.ObjectId.isValid(itemId)) {
    return [];
  }

  return InventoryTransaction.find({ itemId })
    .sort({ createdAt: -1 })
    .populate({ path: 'createdBy', model: User, select: 'name username' })
    .lean();
}

/**
 * Adjust stock quantity with mandatory audit logging and strict negative stock prevention
 */
export async function adjustStock(input: StockAdjustmentInput, userId?: string) {
  await connectToDatabase();
  const session = await mongoose.startSession();
  let result: { item: IInventoryItem; transaction: IInventoryTransaction } | null = null;
  try {
    await session.withTransaction(async () => {
  const item = await InventoryItem.findById(input.itemId).session(session);
  if (!item) {
    throw new BusinessError('Inventory item not found');
  }

  // Determine signed quantity change
  let signedChange = 0;
  switch (input.transactionType) {
    case 'STOCK_IN':
    case 'ADJUSTMENT_ADD':
    case 'SALE_RETURN':
      signedChange = input.quantity;
      break;
    case 'ADJUSTMENT_SUB':
    case 'DAMAGED_LOST':
      signedChange = -input.quantity;
      break;
  }

  const quantityBefore = item.quantity;
  const quantityAfter = quantityBefore + signedChange;

  if (quantityAfter < 0) {
    throw new BusinessError(
      `Insufficient stock. Current on-hand quantity is ${quantityBefore}, cannot reduce by ${input.quantity}`
    );
  }

  const volumeBefore = item.totalVolume;
  const volumeChange = Number((signedChange * item.unitVolume).toFixed(3));
  const volumeAfter = Number((quantityAfter * item.unitVolume).toFixed(3));

  // Conditional update prevents concurrent deductions from crossing below zero.
  const updated = await InventoryItem.findOneAndUpdate(
    { _id: item._id, quantity: { $gte: signedChange < 0 ? -signedChange : 0 } },
    { $inc: { quantity: signedChange }, $set: { totalVolume: volumeAfter } },
    { returnDocument: 'after', session }
  );
  if (!updated) throw new BusinessError('Stock changed during adjustment; refresh and retry', 409);

  // Create immutable transaction record
  const [transaction] = await InventoryTransaction.create([{
    itemId: item._id,
    transactionType: input.transactionType,
    quantityChange: signedChange,
    volumeChange,
    quantityBefore,
    quantityAfter,
    volumeBefore,
    volumeAfter,
    referenceType: input.transactionType === 'STOCK_IN' ? 'STOCK_IN' : 'ADJUSTMENT',
    unitRate: input.unitRate || item.defaultSellingRate,
    reason: input.reason,
    createdBy: userId ? new mongoose.Types.ObjectId(userId) : undefined,
  }], { session });

      result = { item: updated, transaction };
    });
    const completed = result as { item: IInventoryItem; transaction: IInventoryTransaction } | null;
    if (!completed) throw new Error('Stock adjustment transaction did not produce a result');
    return completed;
  } finally {
    await session.endSession();
  }
}
