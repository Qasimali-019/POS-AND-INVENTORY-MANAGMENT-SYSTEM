import { pool, sql } from '../db.js';
import { v4 as uuidv4 } from 'uuid';
import { io } from '../server.js'; // adjust the path as needed

function calculateTieredPrice(product, quantity, priceTiers) {
  if (!priceTiers || priceTiers.length === 0) {
    return product.Price * quantity;
  }
  // Sort tiers by quantity descending
  const tiers = [...priceTiers].sort((a, b) => b.Quantity - a.Quantity);
  let total = 0;
  let remaining = quantity;
  for (const tier of tiers) {
    if (remaining >= tier.Quantity) {
      const count = Math.floor(remaining / tier.Quantity);
      total += count * tier.Price;
      remaining -= count * tier.Quantity;
    }
  }
  total += remaining * product.Price;
  return total;
}

// --- Helper: Insert a payment/return record into SalePayments
async function insertSalePayment({ transaction, saleId, paidAmount = 0, returnedAmount = 0, paymentType = null, note = null }) {
  await transaction.request()
    .input('SaleId', sql.UniqueIdentifier, saleId)
    .input('PaidAmount', sql.Decimal(38,2), paidAmount)
    .input('ReturnedAmount', sql.Decimal(38,2), returnedAmount)
    .input('PaymentType', sql.NVarChar(50), paymentType)
    .input('Note', sql.NVarChar(255), note)
    .query(`
      INSERT INTO SalePayments (SaleId, PaidAmount, ReturnedAmount, PaymentType, Note, CreatedAt)
      VALUES (@SaleId, @PaidAmount, @ReturnedAmount, @PaymentType, @Note, GETDATE())
    `);
}

// --- Helper: Create a new sale for exchanged items (used in exchangeSale) ---
async function createSaleForExchange(newItems, userId, amountPaid, exchangeId, transaction) {
  let totalAmount = 0;
  let totalDiscount = 0;
  let totalPerItemDiscount = 0;
  let totalDistributedDiscount = 0;
  const saleItemsData = [];

  for (const item of newItems) {
    const productResult = await transaction.request()
      .input('ProductId', sql.UniqueIdentifier, item.productId)
      .query('SELECT Id, Name, CostPrice, Price, Quantity FROM Products WHERE Id = @ProductId');
    if (productResult.recordset.length === 0) throw new Error(`Product not found: ${item.productId}`);
    const product = productResult.recordset[0];
    if (product.Quantity < item.quantity) throw new Error(`Insufficient stock for product: ${product.Name}`);

    const perItemDiscount = Number(item.perItemDiscount) || 0;
    const distributedDiscount = Number(item.distributedDiscount) || 0;
    const itemDiscount = Number(item.itemDiscount) || perItemDiscount + distributedDiscount;
    const lineTotal = (Number(product.Price) - itemDiscount) * Number(item.quantity);

    totalAmount += lineTotal;
    totalDiscount += itemDiscount * Number(item.quantity);
    totalPerItemDiscount += perItemDiscount * Number(item.quantity);
    totalDistributedDiscount += distributedDiscount * Number(item.quantity);

    saleItemsData.push({
      productId: product.Id,
      productName: product.Name,
      productPrice: product.Price,
      costPrice: product.CostPrice,
      quantity: item.quantity,
      perItemDiscount,
      distributedDiscount,
      itemDiscount,
      lineTotal
    });
  }

  const productNames = saleItemsData.map(item => item.productName).join(', ');

  const userResult = await transaction.request()
    .input('UserId', sql.UniqueIdentifier, userId)
    .query('SELECT Username FROM Users WHERE Id = @UserId');
  if (userResult.recordset.length === 0) throw new Error(`User not found: ${userId}`);
  const userUsername = userResult.recordset[0].Username;

  const saleResult = await transaction.request()
    .input('UserId', sql.UniqueIdentifier, userId)
    .input('UserUsername', sql.NVarChar(100), userUsername)
    .input('TotalAmount', sql.Decimal(38, 2), totalAmount)
    .input('ProductNames', sql.NVarChar(sql.MAX), productNames)
    .input('TotalDiscount', sql.Decimal(38, 2), totalDiscount)
    .input('AmountPaid', sql.Decimal(38, 2), amountPaid)
    .input('CreatedAt', sql.DateTime2, new Date())
    .input('PerItemDiscount', sql.Decimal(38, 2), totalPerItemDiscount)
    .input('DistributedDiscount', sql.Decimal(38, 2), totalDistributedDiscount)
    .input('ExchangeId', sql.UniqueIdentifier, exchangeId)
    .query(`
      INSERT INTO Sales (Id, UserId, UserUsername, ProductNames, TotalAmount, PerItemDiscount, DistributedDiscount, TotalDiscount, AmountPaid, ExchangeId, IsExchanged, CreatedAt)
      OUTPUT inserted.Id
      VALUES (NEWID(), @UserId, @UserUsername, @ProductNames, @TotalAmount, @PerItemDiscount, @DistributedDiscount, @TotalDiscount, @AmountPaid, @ExchangeId, 1, @CreatedAt)
    `);

  const newSaleId = saleResult.recordset[0].Id;

  for (const item of saleItemsData) {
    await transaction.request()
      .input('SaleId', sql.UniqueIdentifier, newSaleId)
      .input('ProductId', sql.UniqueIdentifier, item.productId)
      .input('ProductName', sql.NVarChar(100), item.productName)
      .input('ProductPrice', sql.Decimal(38, 2), item.productPrice)
      .input('CostPrice', sql.Decimal(38, 2), item.costPrice)
      .input('Quantity', sql.Int, item.quantity)
      .input('PerItemDiscount', sql.Decimal(38, 2), item.perItemDiscount)
      .input('DistributedDiscount', sql.Decimal(38, 2), item.distributedDiscount)
      .input('ItemDiscount', sql.Decimal(38, 2), item.itemDiscount)
      .input('LineTotal', sql.Decimal(38, 2), item.lineTotal)
      .input('SaleAmountPaid', sql.Decimal(38, 2), amountPaid)
      .input('ExchangeId', sql.UniqueIdentifier, exchangeId)
      .input('IsExchanged', sql.Bit, 1)
      .input('CreatedAt', sql.DateTime2, new Date())
      .query(`
        INSERT INTO SaleItems (Id, SaleId, ProductId, ProductName, ProductPrice, CostPrice, Quantity, PerItemDiscount, DistributedDiscount, ItemDiscount, LineTotal, SaleAmountPaid, ExchangeId, IsExchanged, CreatedAt)
        VALUES (NEWID(), @SaleId, @ProductId, @ProductName, @ProductPrice, @CostPrice, @Quantity, @PerItemDiscount, @DistributedDiscount, @ItemDiscount, @LineTotal, @SaleAmountPaid, @ExchangeId, @IsExchanged, @CreatedAt)
      `);

    await transaction.request()
      .input('ProductId', sql.UniqueIdentifier, item.productId)
      .input('Quantity', sql.Int, item.quantity)
      .query('UPDATE Products SET Quantity = Quantity - @Quantity WHERE Id = @ProductId');
  }

  await insertSalePayment({
    transaction,
    saleId: newSaleId,
    paidAmount: amountPaid,
    returnedAmount: 0,
    paymentType: 'exchange',
    note: 'Exchange sale'
  });

  return newSaleId;
}

// --- Create a new sale ---
export const createSale = async (req, res) => {
  const { items, userId, amountPaid } = req.body;
  if (amountPaid == null) return res.status(400).json({ error: 'Amount paid is required.' });
  if (!items || !Array.isArray(items) || items.length === 0) return res.status(400).json({ error: 'No sale items provided.' });
  if (!userId) return res.status(400).json({ error: 'User ID is required.' });

  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin();

    let totalAmount = 0;
    let totalDiscount = 0;
    let totalPerItemDiscount = 0;
    let totalDistributedDiscount = 0;
    const saleItemsData = [];

//  fetch all products
const productIds = items.map(i => `'${i.productId}'`).join(',');
const productsResult = await transaction.request()
  .query(`SELECT Id, Name, CostPrice, Price, Quantity FROM Products WHERE Id IN (${productIds})`);
const productsMap = {};
for (const p of productsResult.recordset) {
  productsMap[p.Id] = p;
}

// Bulk fetch all price tiers
const priceTiersResult = await transaction.request()
  .query(`SELECT ProductId, Quantity, Price FROM ProductPriceTiers WHERE ProductId IN (${productIds})`);
const priceTiersMap = {};
for (const pt of priceTiersResult.recordset) {
  if (!priceTiersMap[pt.ProductId]) priceTiersMap[pt.ProductId] = [];
  priceTiersMap[pt.ProductId].push(pt);
}

// Now process each item using the maps
for (const item of items) {
  const product = productsMap[item.productId];
  if (!product) throw new Error(`Product not found: ${item.productId}`);
  if (product.Quantity < item.quantity) throw new Error(`Insufficient stock for product: ${product.Name}`);

  const priceTiers = priceTiersMap[item.productId] || [];
  const tieredTotal = calculateTieredPrice(product, item.quantity, priceTiers);

  const perItemDiscount = Number(item.perItemDiscount) || 0;
  const distributedDiscount = Number(item.distributedDiscount) || 0;
  const itemDiscount = Number(item.itemDiscount) || perItemDiscount + distributedDiscount;
  const lineTotal = tieredTotal - itemDiscount;

  totalAmount += lineTotal;
  totalDiscount += itemDiscount;
  totalPerItemDiscount += perItemDiscount;
  totalDistributedDiscount += distributedDiscount;

  saleItemsData.push({
    productId: product.Id,
    productName: product.Name,
    productPrice: product.Price,
    costPrice: product.CostPrice,
    quantity: item.quantity,
    perItemDiscount,
    distributedDiscount,
    itemDiscount,
    lineTotal
  });
}
    const productNames = saleItemsData.map(item => item.productName).join(', ');

    const userResult = await transaction.request()
      .input('UserId', sql.UniqueIdentifier, userId)
      .query('SELECT Username FROM Users WHERE Id = @UserId');
    if (userResult.recordset.length === 0) throw new Error(`User not found: ${userId}`);
    const userUsername = userResult.recordset[0].Username;

    const saleResult = await transaction.request()
      .input('UserId', sql.UniqueIdentifier, userId)
      .input('UserUsername', sql.NVarChar(100), userUsername)
      .input('TotalAmount', sql.Decimal(38, 2), totalAmount)
      .input('ProductNames', sql.NVarChar(sql.MAX), productNames)
      .input('TotalDiscount', sql.Decimal(38, 2), totalDiscount)
      .input('AmountPaid', sql.Decimal(38, 2), amountPaid)
      .input('CreatedAt', sql.DateTime2, new Date())
      .input('PerItemDiscount', sql.Decimal(38, 2), totalPerItemDiscount)
      .input('DistributedDiscount', sql.Decimal(38, 2), totalDistributedDiscount)
      .query(`
        INSERT INTO Sales (Id, UserId, UserUsername, ProductNames, TotalAmount, PerItemDiscount, DistributedDiscount, TotalDiscount, AmountPaid, CreatedAt)
        OUTPUT inserted.Id
        VALUES (NEWID(), @UserId, @UserUsername, @ProductNames, @TotalAmount, @PerItemDiscount, @DistributedDiscount, @TotalDiscount, @AmountPaid, @CreatedAt)
      `);

    const saleId = saleResult.recordset[0].Id;
    const returnedAmount = Math.max(0, amountPaid - totalAmount);

    for (const item of saleItemsData) {
      await transaction.request()
        .input('SaleId', sql.UniqueIdentifier, saleId)
        .input('ProductId', sql.UniqueIdentifier, item.productId)
        .input('ProductName', sql.NVarChar(100), item.productName)
        .input('ProductPrice', sql.Decimal(38, 2), item.productPrice)
        .input('CostPrice', sql.Decimal(38, 2), item.costPrice)
        .input('Quantity', sql.Int, item.quantity)
        .input('PerItemDiscount', sql.Decimal(38, 2), item.perItemDiscount)
        .input('DistributedDiscount', sql.Decimal(38, 2), item.distributedDiscount)
        .input('ItemDiscount', sql.Decimal(38, 2), item.itemDiscount)
        .input('LineTotal', sql.Decimal(38, 2), item.lineTotal)
        .input('SaleAmountPaid', sql.Decimal(38, 2), amountPaid)
        .input('CreatedAt', sql.DateTime2, new Date())
        .query(`
          INSERT INTO SaleItems (Id, SaleId, ProductId, ProductName, ProductPrice, CostPrice, Quantity, PerItemDiscount, DistributedDiscount, ItemDiscount, LineTotal, SaleAmountPaid, CreatedAt)
          VALUES (NEWID(), @SaleId, @ProductId, @ProductName, @ProductPrice, @CostPrice, @Quantity, @PerItemDiscount, @DistributedDiscount, @ItemDiscount, @LineTotal, @SaleAmountPaid, @CreatedAt)
        `);

      await transaction.request()
        .input('ProductId', sql.UniqueIdentifier, item.productId)
        .input('Quantity', sql.Int, item.quantity)
        .query('UPDATE Products SET Quantity = Quantity - @Quantity WHERE Id = @ProductId');
    }

    await insertSalePayment({
      transaction,
      saleId,
      paidAmount: amountPaid,
      returnedAmount,
      paymentType: 'cash',
      note: 'Initial payment'
    });

    await transaction.commit();
    return res.status(201).json({
      message: 'Sale completed successfully',
      saleId,
      totalAmount,
      totalDiscount
    });
  } catch (err) {
    if (transaction._aborted !== true) {
      await transaction.rollback();
    }
    console.error('❌ Sale failed:', err);
    return res.status(500).json({ error: 'Sale failed', details: err.message });
  }
};

// POST: Refund a sale
export const refundSale = async (req, res) => {
  const { saleId, refundedBy, amountReturned, notes } = req.body;
  if (!saleId || !refundedBy) {
    return res.status(400).json({ error: 'Sale ID and refundedBy are required.' });
  }

  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin();

    // 1. Insert into Exchanges
    const exchangeResult = await transaction.request()
      .input('OriginalSaleId', sql.UniqueIdentifier, saleId)
      .input('ExchangeType', sql.NVarChar(20), 'full_refund')
      .input('AmountReturned', sql.Decimal(38, 2), amountReturned)
      .input('AmountPaid', sql.Decimal(38, 2), 0)
      .input('ExchangedAt', sql.DateTime2, new Date())
      .input('ExchangedBy', sql.NVarChar(50), refundedBy)
      .input('Notes', sql.NVarChar(255), notes || null)
      .query(`
        INSERT INTO Exchanges (Id, OriginalSaleId, ExchangeType, AmountReturned, AmountPaid, ExchangedAt, ExchangedBy, Notes)
        OUTPUT inserted.Id
        VALUES (NEWID(), @OriginalSaleId, @ExchangeType, @AmountReturned, @AmountPaid, @ExchangedAt, @ExchangedBy, @Notes)
      `);

    const exchangeId = exchangeResult.recordset[0].Id;

    // 2. Update the original sale
    await transaction.request()
      .input('SaleId', sql.UniqueIdentifier, saleId)
      .input('ExchangeId', sql.UniqueIdentifier, exchangeId)
      .input('AmountReturned', sql.Decimal(38, 2), amountReturned)
      .input('RefundedBy', sql.NVarChar(50), refundedBy)
      .input('RefundedAt', sql.DateTime2, new Date())
      .query(`
        UPDATE Sales
        SET IsExchanged = 1,
            ExchangeId = @ExchangeId,
            IsRefunded = 1,
            AmountReturned = @AmountReturned,
            RefundedBy = @RefundedBy,
            RefundedAt = @RefundedAt
        WHERE Id = @SaleId
      `);

    // 3. Update all SaleItems for this sale
    await transaction.request()
      .input('ExchangeId', sql.UniqueIdentifier, exchangeId)
      .input('SaleId', sql.UniqueIdentifier, saleId)
      .query(`
        UPDATE SaleItems
        SET IsExchanged = 1,
            ExchangeId = @ExchangeId
        WHERE SaleId = @SaleId
      `);

    // 4. Insert refund payment record
    await insertSalePayment({
      transaction,
      saleId,
      paidAmount: 0,
      returnedAmount: amountReturned,
      paymentType: 'refund',
      note: notes || 'Refund'
    });

    await transaction.commit();
    res.status(200).json({ message: 'Sale refunded successfully.' });
  } catch (err) {
    if (transaction._aborted !== true) {
      await transaction.rollback();
    }
    res.status(500).json({ error: 'Failed to refund sale' });
  }
};

// POST: Exchange a sale (partial refund, full exchange, or swap)
export const exchangeSale = async (req, res) => {
  const { originalSaleId, exchangedBy, returnedItems, newItems, amountReturned, amountPaid, notes, userId } = req.body;
  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin();

    // 1. Insert into Exchanges
    const exchangeResult = await transaction.request()
      .input('OriginalSaleId', sql.UniqueIdentifier, originalSaleId)
      .input('ExchangeType', sql.NVarChar(20), 'exchange')
      .input('AmountReturned', sql.Decimal(38, 2), amountReturned)
      .input('AmountPaid', sql.Decimal(38, 2), amountPaid)
      .input('ExchangedAt', sql.DateTime2, new Date())
      .input('ExchangedBy', sql.NVarChar(50), exchangedBy)
      .input('Notes', sql.NVarChar(255), notes || null)
      .query(`
        INSERT INTO Exchanges (Id, OriginalSaleId, ExchangeType, AmountReturned, AmountPaid, ExchangedAt, ExchangedBy, Notes)
        OUTPUT inserted.Id
        VALUES (NEWID(), @OriginalSaleId, @ExchangeType, @AmountReturned, @AmountPaid, @ExchangedAt, @ExchangedBy, @Notes)
      `);

    const exchangeId = exchangeResult.recordset[0].Id;

    // 2. Mark returned items as exchanged in SaleItems
for (const returned of returnedItems) {
  // Mark as exchanged
  await transaction.request()
    .input('ItemId', sql.UniqueIdentifier, returned.itemId)
    .input('ExchangeId', sql.UniqueIdentifier, exchangeId)
    .query(`
      UPDATE SaleItems
      SET IsExchanged = 1, ExchangeId = @ExchangeId
      WHERE Id = @ItemId
    `);

  // Fetch the item to get ProductId and current RefundedQuantity
  const itemRes = await transaction.request()
    .input('ItemId', sql.UniqueIdentifier, returned.itemId)
    .query('SELECT ProductId, RefundedQuantity FROM SaleItems WHERE Id = @ItemId');
  if (itemRes.recordset.length > 0) {
    const { ProductId, RefundedQuantity } = itemRes.recordset[0];
    // Update RefundedQuantity in SaleItems
    await transaction.request()
      .input('ItemId', sql.UniqueIdentifier, returned.itemId)
      .input('RefundedQuantity', sql.Int, (RefundedQuantity || 0) + returned.quantity)
      .query('UPDATE SaleItems SET RefundedQuantity = @RefundedQuantity WHERE Id = @ItemId');
    // Add back to inventory
    await transaction.request()
      .input('ProductId', sql.UniqueIdentifier, ProductId)
      .input('Quantity', sql.Int, returned.quantity)
      .query('UPDATE Products SET Quantity = Quantity + @Quantity WHERE Id = @ProductId');
  }
}
    // 3. Create new sale for new items (if any)
    let newSaleId = null;
    if (newItems && newItems.length > 0 && userId) {
      newSaleId = await createSaleForExchange(newItems, userId, amountPaid, exchangeId, transaction);

      // Link new sale to exchange
      await transaction.request()
        .input('ExchangeId', sql.UniqueIdentifier, exchangeId)
        .input('NewSaleId', sql.UniqueIdentifier, newSaleId)
        .query(`UPDATE Exchanges SET NewSaleId = @NewSaleId WHERE Id = @ExchangeId`);
    }

    // 4. Lock the original sale after exchange
    await transaction.request()
      .input('SaleId', sql.UniqueIdentifier, originalSaleId)
      .query(`
        UPDATE Sales
        SET IsLocked = 1
        WHERE Id = @SaleId
      `);

    // 5. Insert payment/return records for exchange
    if (amountReturned > 0) {
      await insertSalePayment({
        transaction,
        saleId: originalSaleId,
        paidAmount: 0,
        returnedAmount: amountReturned,
        paymentType: 'exchange_return',
        note: notes || 'Exchange return'
      });
    }
    if (amountPaid > 0 && newSaleId) {
      await insertSalePayment({
        transaction,
        saleId: newSaleId,
        paidAmount: amountPaid,
        returnedAmount: 0,
        paymentType: 'exchange_payment',
        note: notes || 'Exchange payment'
      });
    }

    await transaction.commit();
    res.status(200).json({ message: 'Exchange processed successfully.' });
  } catch (err) {
    if (transaction._aborted !== true) {
      await transaction.rollback();
    }
    res.status(500).json({ error: 'Failed to process exchange' });
  }
};

// DELETE: Delete a sale
export const deleteSale = async (req, res) => {
  const { saleId, deletedBy } = req.body;
  if (!saleId || !deletedBy) {
    return res.status(400).json({ error: 'Sale ID and deletedBy are required.' });
  }

  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin();

    // 1. Check if sale is refunded or locked
    const saleResult = await transaction.request()
      .input('SaleId', sql.UniqueIdentifier, saleId)
      .query('SELECT IsRefunded, IsLocked FROM Sales WHERE Id = @SaleId');
    if (saleResult.recordset.length === 0) throw new Error('Sale not found');
    const { IsRefunded, IsLocked } = saleResult.recordset[0];
    if (IsRefunded || IsLocked) {
      throw new Error('Cannot delete a refunded or locked bill.');
    }

    // 2. Get all items for the sale
    const itemsResult = await transaction.request()
      .input('SaleId', sql.UniqueIdentifier, saleId)
      .query('SELECT ProductId, Quantity FROM SaleItems WHERE SaleId = @SaleId');

    // 3. Add back quantities to inventory
    for (const item of itemsResult.recordset) {
      await transaction.request()
        .input('ProductId', sql.UniqueIdentifier, item.ProductId)
        .input('Quantity', sql.Int, item.Quantity)
        .query('UPDATE Products SET Quantity = Quantity + @Quantity WHERE Id = @ProductId');
    }

    // 4. Mark sale as deleted
    await transaction.request()
      .input('SaleId', sql.UniqueIdentifier, saleId)
      .input('DeletedBy', sql.NVarChar(50), deletedBy)
      .input('DeletedAt', sql.DateTime2, new Date())
      .query(`
        UPDATE Sales
        SET IsDeleted = 1, DeletedBy = @DeletedBy, DeletedAt = @DeletedAt
        WHERE Id = @SaleId
      `);

    await transaction.commit();
    res.status(200).json({ message: 'Sale deleted and products restored to inventory.' });
  } catch (err) {
    if (transaction._aborted !== true) await transaction.rollback();
    res.status(500).json({ error: 'Failed to delete sale' });
  }
};

// PUT: Finalize a sale
export const finalizeSale = async (req, res) => {
  const { saleId } = req.body;
  try {
    await pool.request()
      .input('SaleId', sql.UniqueIdentifier, saleId)
      .query(`UPDATE Sales SET IsFinalized = 1 WHERE Id = @SaleId`);
    res.status(200).json({ message: 'Sale finalized.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to finalize sale' });
  }
};

// GET: Fetch all sales (for admin)
export const getSales = async (req, res) => {
  try {
    const { dateRange, startDate, endDate, productName, userName } = req.query;

    let whereClauses = [];
    let request = pool.request();

    // Date filtering
    if (dateRange === 'all' && startDate && endDate) {
      whereClauses.push('s.CreatedAt BETWEEN @StartDate AND @EndDate');
      request = request
        .input('StartDate', sql.DateTime2, new Date(startDate))
        .input('EndDate', sql.DateTime2, new Date(endDate + 'T23:59:59.999Z'));
    } else if (dateRange && dateRange !== 'all') {
      // Optionally, add logic for today/week/month/year if you want
    }

    // Product name filter
    if (productName) {
      whereClauses.push('s.ProductNames LIKE @ProductName');
      request = request.input('ProductName', sql.NVarChar, `%${productName}%`);
    }

    // User name filter
    if (userName) {
      whereClauses.push('u.Username LIKE @UserName');
      request = request.input('UserName', sql.NVarChar, `%${userName}%`);
    }

whereClauses.push('s.IsDeleted = 0'); // <--- ADD THIS LINE
   const where = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';
const result = await request.query(`
  SELECT s.Id, s.UserId, s.TotalAmount, s.TotalDiscount, s.PerItemDiscount, s.DistributedDiscount, s.ProductNames, s.CreatedAt, s.IsExchanged, s.IsRefunded, s.IsDeleted, s.lastEditedBy, s.lastEditedAt,
         u.Username,
         (
           SELECT si.Id, si.ProductId, si.ProductName, si.ProductPrice, si.CostPrice, si.Quantity,
                  si.PerItemDiscount, si.DistributedDiscount, si.ItemDiscount, si.LineTotal, si.SaleAmountPaid
           FROM SaleItems si
           WHERE si.SaleId = s.Id
           FOR JSON PATH
         ) as Items
  FROM Sales s
  LEFT JOIN Users u ON s.UserId = u.Id
  ${where}
  ORDER BY s.CreatedAt DESC
`);
const sales = result.recordset.map(row => ({
  id: row.Id,
  userId: row.UserId,
  userUsername: row.Username,
  totalAmount: row.TotalAmount,
  discount: row.TotalDiscount,
  perItemDiscount: row.PerItemDiscount,
  distributedDiscount: row.DistributedDiscount,
  productNames: row.ProductNames,
  isExchanged: !!row.IsExchanged,
  refunded: !!row.IsRefunded,
  isDeleted: !!row.IsDeleted, // <--- ADD THIS LINE
  timestamp: row.CreatedAt,
  lastEditedBy: row.lastEditedBy,
  lastEditedAt: row.lastEditedAt,
  items: JSON.parse(row.Items || '[]')
}));
    res.status(200).json(sales);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch sales' });
  }
};

// GET: Get sales for a specific user
export const getUserSales = async (req, res) => {
  const { userId } = req.params;
  try {
    const result = await pool.request()
      .input('UserId', sql.UniqueIdentifier, userId)
      .query(`
        SELECT s.Id, s.UserId, s.UserUsername, s.TotalAmount, s.TotalDiscount, s.PerItemDiscount, s.DistributedDiscount, s.ProductNames, s.AmountPaid, s.CreatedAt, s.IsExchanged, s.IsRefunded, s.lastEditedBy, s.lastEditedAt,  -- <--- Add this line
               (
                 SELECT si.Id, si.ProductId, si.ProductName, si.ProductPrice, si.CostPrice, si.Quantity,
                        si.PerItemDiscount, si.DistributedDiscount, si.ItemDiscount, si.LineTotal, si.SaleAmountPaid
                 FROM SaleItems si
                 WHERE si.SaleId = s.Id
                 FOR JSON PATH
               ) as Items
        FROM Sales s
        WHERE s.UserId = @UserId
        ORDER BY s.CreatedAt DESC
      `);

    const sales = result.recordset.map(row => ({
      id: row.Id,
      userId: row.UserId,
      userUsername: row.UserUsername,
      totalAmount: row.TotalAmount,
      discount: row.TotalDiscount,
      perItemDiscount: row.PerItemDiscount,
      distributedDiscount: row.DistributedDiscount,
      productNames: row.ProductNames,
      amountPaid: row.AmountPaid,
      isExchanged: !!row.IsExchanged,
      refunded: !!row.IsRefunded,
      timestamp: row.CreatedAt,
      lastEditedBy: row.lastEditedBy,
lastEditedAt: row.lastEditedAt,
      items: JSON.parse(row.Items || '[]')
    }));

    res.status(200).json(sales);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user sales' });
  }
};

// GET: All payments for a sale (NO transaction needed)
export const getSalePayments = async (req, res) => {
  const { id } = req.params; // sale id
  try {
    const result = await pool.request()
      .input('SaleId', sql.UniqueIdentifier, id)
      .query('SELECT * FROM SalePayments WHERE SaleId = @SaleId ORDER BY CreatedAt');
    res.status(200).json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch payments' });
  }
};

export const updateSale = async (req, res) => {
  const saleId = req.params.id;
  const { items, amountPaid } = req.body;
  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'No sale items provided.' });
  }
  const transaction = new sql.Transaction(pool);
  try {
    await transaction.begin();

    const saleResult = await transaction.request()
      .input('SaleId', sql.UniqueIdentifier, saleId)
      .query('SELECT IsDeleted, IsRefunded, IsLocked FROM Sales WHERE Id = @SaleId');
    if (saleResult.recordset.length === 0) throw new Error('Sale not found');
    const { IsDeleted, IsRefunded, IsLocked } = saleResult.recordset[0];
    if (IsDeleted || IsRefunded || IsLocked) {
      throw new Error('Cannot update a deleted, refunded, or locked bill.');
    }

    const oldItemsResult = await transaction.request()
      .input('SaleId', sql.UniqueIdentifier, saleId)
      .query('SELECT ProductId, Quantity FROM SaleItems WHERE SaleId = @SaleId');
    for (const item of oldItemsResult.recordset) {
      await transaction.request()
        .input('ProductId', sql.UniqueIdentifier, item.ProductId)
        .input('Quantity', sql.Int, item.Quantity)
        .query('UPDATE Products SET Quantity = Quantity + @Quantity WHERE Id = @ProductId');
    }

    await transaction.request()
      .input('SaleId', sql.UniqueIdentifier, saleId)
      .query('DELETE FROM SaleItems WHERE SaleId = @SaleId');

    let totalAmount = 0;
    let totalDiscount = 0;
    let totalPerItemDiscount = 0;
    let totalDistributedDiscount = 0;
    const saleItemsData = [];

    // Bulk fetch all products
const productIds = items.map(i => `'${i.productId}'`).join(',');
const productsResult = await transaction.request()
  .query(`SELECT Id, Name, CostPrice, Price, Quantity FROM Products WHERE Id IN (${productIds})`);
const productsMap = {};
for (const p of productsResult.recordset) {
  productsMap[p.Id] = p;
}

// Bulk fetch all price tiers
const priceTiersResult = await transaction.request()
  .query(`SELECT ProductId, Quantity, Price FROM ProductPriceTiers WHERE ProductId IN (${productIds})`);
const priceTiersMap = {};
for (const pt of priceTiersResult.recordset) {
  if (!priceTiersMap[pt.ProductId]) priceTiersMap[pt.ProductId] = [];
  priceTiersMap[pt.ProductId].push(pt);
}

// Now process each item using the maps
for (const item of items) {
  const product = productsMap[item.productId];
  if (!product) throw new Error(`Product not found: ${item.productId}`);
  if (product.Quantity < item.quantity) throw new Error(`Insufficient stock for product: ${product.Name}`);

  const priceTiers = priceTiersMap[item.productId] || [];
  const tieredTotal = calculateTieredPrice(product, item.quantity, priceTiers);

  const perItemDiscount = Number(item.perItemDiscount) || 0;
  const distributedDiscount = Number(item.distributedDiscount) || 0;
  const itemDiscount = Number(item.itemDiscount) || perItemDiscount + distributedDiscount;
  const lineTotal = tieredTotal - itemDiscount;

  totalAmount += lineTotal;
  totalDiscount += itemDiscount;
  totalPerItemDiscount += perItemDiscount;
  totalDistributedDiscount += distributedDiscount;

  saleItemsData.push({
    productId: product.Id,
    productName: product.Name,
    productPrice: product.Price,
    costPrice: product.CostPrice,
    quantity: item.quantity,
    perItemDiscount,
    distributedDiscount,
    itemDiscount,
    lineTotal
  });
}
    const productNames = saleItemsData.map(item => item.productName).join(', ');
    const returnedAmount = Math.max(0, amountPaid - totalAmount);

    for (const item of saleItemsData) {
      await transaction.request()
        .input('SaleId', sql.UniqueIdentifier, saleId)
        .input('ProductId', sql.UniqueIdentifier, item.productId)
        .input('ProductName', sql.NVarChar(100), item.productName)
        .input('ProductPrice', sql.Decimal(38, 2), item.productPrice)
        .input('CostPrice', sql.Decimal(38, 2), item.costPrice)
        .input('Quantity', sql.Int, item.quantity)
        .input('PerItemDiscount', sql.Decimal(38, 2), item.perItemDiscount)
        .input('DistributedDiscount', sql.Decimal(38, 2), item.distributedDiscount)
        .input('ItemDiscount', sql.Decimal(38, 2), item.itemDiscount)
        .input('LineTotal', sql.Decimal(38, 2), item.lineTotal)
        .input('SaleAmountPaid', sql.Decimal(38, 2), amountPaid)
        .input('CreatedAt', sql.DateTime2, new Date())
        .query(`
          INSERT INTO SaleItems (Id, SaleId, ProductId, ProductName, ProductPrice, CostPrice, Quantity, PerItemDiscount, DistributedDiscount, ItemDiscount, LineTotal, SaleAmountPaid, CreatedAt)
          VALUES (NEWID(), @SaleId, @ProductId, @ProductName, @ProductPrice, @CostPrice, @Quantity, @PerItemDiscount, @DistributedDiscount, @ItemDiscount, @LineTotal, @SaleAmountPaid, @CreatedAt)
        `);

      await transaction.request()
        .input('ProductId', sql.UniqueIdentifier, item.productId)
        .input('Quantity', sql.Int, item.quantity)
        .query('UPDATE Products SET Quantity = Quantity - @Quantity WHERE Id = @ProductId');
    }

await transaction.request()
  .input('SaleId', sql.UniqueIdentifier, saleId)
  .input('TotalAmount', sql.Decimal(38, 2), totalAmount)
  .input('TotalDiscount', sql.Decimal(38, 2), totalDiscount)
  .input('PerItemDiscount', sql.Decimal(38, 2), totalPerItemDiscount)
  .input('DistributedDiscount', sql.Decimal(38, 2), totalDistributedDiscount)
  .input('ProductNames', sql.NVarChar(sql.MAX), productNames)
  .input('AmountPaid', sql.Decimal(38, 2), amountPaid)
  .input('lastEditedBy', sql.NVarChar(0), req.body.lastEditedBy || null)
  .input('lastEditedAt', sql.DateTime2, req.body.lastEditedAt ? new Date(req.body.lastEditedAt) : new Date())
  .query(`
    UPDATE Sales
    SET TotalAmount = @TotalAmount,
        TotalDiscount = @TotalDiscount,
        PerItemDiscount = @PerItemDiscount,
        DistributedDiscount = @DistributedDiscount,
        ProductNames = @ProductNames,
        AmountPaid = @AmountPaid,
        lastEditedBy = @lastEditedBy,
        lastEditedAt = @lastEditedAt
    WHERE Id = @SaleId
  `);

    await insertSalePayment({
      transaction,
      saleId,
      paidAmount: amountPaid,
      returnedAmount,
      paymentType: 'edit',
      note: 'Edit payment'
    });

    await transaction.commit();
    res.status(200).json({ message: 'Sale updated successfully.' });
  } catch (err) {
    if (transaction._aborted !== true) await transaction.rollback();
    res.status(500).json({ error: 'Failed to update sale', details: err.message });
  }
};

// POST /api/sales/refund-item
export const refundItem = async (req, res) => {
  const { saleId, items, refundedBy } = req.body;
  if (!saleId || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Sale ID and items are required.' });
  }

  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin();

    // 1. For each item to refund
    for (const refund of items) {
      // Get current RefundedQuantity and Quantity
      const itemRes = await transaction.request()
        .input('ItemId', sql.UniqueIdentifier, refund.itemId)
        .query('SELECT Quantity, RefundedQuantity, ProductId FROM SaleItems WHERE Id = @ItemId');
      if (!itemRes.recordset.length) continue;
      const { Quantity, RefundedQuantity, ProductId } = itemRes.recordset[0];
      const newRefundedQty = (RefundedQuantity || 0) + refund.refundQuantity;

      if (newRefundedQty > Quantity) {
        await transaction.rollback();
        return res.status(400).json({ error: 'Refund quantity exceeds sold quantity.' });
      }

      // 2. Update RefundedQuantity
      await transaction.request()
        .input('ItemId', sql.UniqueIdentifier, refund.itemId)
        .input('RefundedQuantity', sql.Int, newRefundedQty)
        .query('UPDATE SaleItems SET RefundedQuantity = @RefundedQuantity WHERE Id = @ItemId');

      // 3. Add refunded quantity back to product inventory
      await transaction.request()
        .input('ProductId', sql.UniqueIdentifier, ProductId)
        .input('Quantity', sql.Int, refund.refundQuantity)
        .query('UPDATE Products SET Quantity = Quantity + @Quantity WHERE Id = @ProductId');
    }

    // 4. Optionally, mark sale as partially/fully refunded
    const saleItemsRes = await transaction.request()
      .input('SaleId', sql.UniqueIdentifier, saleId)
      .query('SELECT Quantity, RefundedQuantity FROM SaleItems WHERE SaleId = @SaleId');
    const allRefunded = saleItemsRes.recordset.every(
      item => (item.RefundedQuantity || 0) >= item.Quantity
    );

    await transaction.request()
      .input('SaleId', sql.UniqueIdentifier, saleId)
      .input('IsRefunded', sql.Bit, allRefunded ? 1 : 0)
      .input('RefundedBy', sql.NVarChar(50), refundedBy)
      .input('RefundedAt', sql.DateTime2, new Date())
      .input('RefundType', sql.NVarChar(20), allRefunded ? 'full' : 'partial')
      .query(`
        UPDATE Sales
        SET IsRefunded = @IsRefunded,
            RefundedBy = @RefundedBy,
            RefundedAt = @RefundedAt,
            RefundType = @RefundType
        WHERE Id = @SaleId
      `);

    await transaction.commit();
    res.status(200).json({ message: 'Item(s) refunded successfully.' });
  } catch (err) {
    if (transaction._aborted !== true) await transaction.rollback();
    console.error('Failed to refund item(s):', err);
    res.status(500).json({ error: 'Failed to refund item(s)', details: err.message });
  }
};


export const deleteBillForExchange = async (req, res) => {
  const { saleId, cashierId, cashierName, reason, newBillId } = req.body;
  if (!saleId || !cashierId || !reason) {
    return res.status(400).json({ error: 'Sale ID, cashier, and reason are required.' });
  }

  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin();

    // 1. Fetch the full bill and items
    const billRes = await transaction.request()
      .input('SaleId', sql.UniqueIdentifier, saleId)
      .query('SELECT * FROM Sales WHERE Id = @SaleId');
    if (!billRes.recordset.length) throw new Error('Sale not found');
    const bill = billRes.recordset[0];
if (bill.IsDeleted) {
  return res.status(400).json({ error: 'Bill already deleted.' });
}
    const itemsRes = await transaction.request()
      .input('SaleId', sql.UniqueIdentifier, saleId)
      .query('SELECT * FROM SaleItems WHERE SaleId = @SaleId');
    const items = itemsRes.recordset;

    // 2. Insert into deleted_bills
   await transaction.request()
  .input('Id', sql.UniqueIdentifier, uuidv4())
  .input('OriginalBillId', sql.UniqueIdentifier, saleId)
  .input('BillData', sql.NVarChar(sql.MAX), JSON.stringify({ bill, items }))
  .input('DeletedAt', sql.DateTime2, new Date())
  .input('DeletedBy', sql.NVarChar(100), cashierName)
  .input('Reason', sql.NVarChar(255), reason)
  .input('LinkedNewBillId', sql.UniqueIdentifier, newBillId || null)
  .input('TotalAmount', sql.Decimal(38,2), bill.TotalAmount)
  .query(`
    INSERT INTO deleted_bills (Id, OriginalBillId, BillData, DeletedAt, DeletedBy, Reason, LinkedNewBillId, TotalAmount)
    VALUES (@Id, @OriginalBillId, @BillData, @DeletedAt, @DeletedBy, @Reason, @LinkedNewBillId, @TotalAmount)
  `);
    // 3. Insert into bill_deletion_log
   await transaction.request()
  .input('Id', sql.UniqueIdentifier, uuidv4())
  .input('OldBillId', sql.UniqueIdentifier, saleId)
  .input('CashierId', sql.UniqueIdentifier, cashierId)
  .input('CashierName', sql.NVarChar(100), cashierName)
  .input('Reason', sql.NVarChar(255), reason)
  .input('DeletedAt', sql.DateTime2, new Date())
  .input('LinkedNewBillId', sql.UniqueIdentifier, newBillId || null)
  .input('OldBillTotal', sql.Decimal(38,2), bill.TotalAmount)
  .query(`
    INSERT INTO bill_deletion_log (Id, OldBillId, CashierId, CashierName, Reason, DeletedAt, LinkedNewBillId, OldBillTotal)
    VALUES (@Id, @OldBillId, @CashierId, @CashierName, @Reason, @DeletedAt, @LinkedNewBillId, @OldBillTotal)
  `);

    // 4. Revert stock for all items
    for (const item of items) {
      await transaction.request()
        .input('ProductId', sql.UniqueIdentifier, item.ProductId)
        .input('Quantity', sql.Int, item.Quantity)
        .query('UPDATE Products SET Quantity = Quantity + @Quantity WHERE Id = @ProductId');
    }
io.emit('inventory-updated');


    // 5. Mark sale as deleted
    await transaction.request()
      .input('SaleId', sql.UniqueIdentifier, saleId)
      .input('DeletedBy', sql.NVarChar(100), cashierName)
      .input('DeletedAt', sql.DateTime2, new Date())
      .query(`
        UPDATE Sales
        SET IsDeleted = 1, DeletedBy = @DeletedBy, DeletedAt = @DeletedAt
        WHERE Id = @SaleId
      `);

    await transaction.commit();
    res.status(200).json({ message: 'Bill deleted for exchange/refund and logged.' });
  } catch (err) {
    if (transaction._aborted !== true) await transaction.rollback();
    console.error('Failed to delete bill for exchange:', err);
    res.status(500).json({ error: 'Failed to delete bill for exchange', details: err.message });
  }
};

