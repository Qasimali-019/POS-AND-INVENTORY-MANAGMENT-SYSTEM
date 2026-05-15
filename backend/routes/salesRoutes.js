import express from 'express';
import { createSale, getSales, getUserSales, refundSale, exchangeSale, finalizeSale, deleteSale, updateSale, getSalePayments } from '../controllers/saleController.js';
import { getSaleById } from '../db.js'; // adjust path as needed
import { sql, pool } from '../db.js'; // adjust path as needed
import { deleteBillForExchange, refundItem } from '../controllers/saleController.js';

const router = express.Router();


router.get('/test', (req, res) => {
  res.json({ message: 'Test route works!' });
});
// --- ALL /deleted routes FIRST ---

// GET all deleted bills
router.get('/deleted', async (req, res) => {
  try {
    const result = await pool.request()
      .query('SELECT * FROM deleted_bills ORDER BY DeletedAt DESC');
    // Optionally parse BillData for each bill
    const bills = result.recordset.map(bill => ({
      ...bill,
      BillData: bill.BillData ? JSON.parse(bill.BillData) : null
    }));
    res.json(bills);
  } catch (err) {
    console.error('Error in GET /api/sales/deleted:', err);
    res.status(500).json({ error: 'Failed to fetch deleted bills' });
  }
});

// DELETE an item from a deleted bill and add back to inventory
router.delete('/deleted/:billId/item/:itemId', async (req, res) => {
  const { billId, itemId } = req.params;
  try {
    // 1. Get the bill
    const billResult = await pool.request()
      .input('billId', sql.UniqueIdentifier, billId)
      .query('SELECT BillData FROM deleted_bills WHERE Id = @billId');
    if (!billResult.recordset.length) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    // 2. Parse BillData
   const billData = JSON.parse(billResult.recordset[0].BillData);
let items = [];
if (Array.isArray(billData.items)) {
  items = billData.items;
} else if (billData.bill && Array.isArray(billData.bill.items)) {
  items = billData.bill.items;
} else {
  items = [];
}

    // 3. Find the item to delete
  const itemIndex = items.findIndex(i => i.Id === itemId);
    if (itemIndex === -1) {
      return res.status(404).json({ error: 'Item not found in bill' });
    }
    const item = items[itemIndex];

    // 4. Update product quantity
    await pool.request()
      .input('productId', sql.UniqueIdentifier, item.ProductId || item.productId)
      .input('qty', sql.Int, item.Quantity || item.quantity)
      .query('UPDATE Products SET Quantity = Quantity + @qty WHERE Id = @productId');

    // 5. Remove the item from items array
    // 5. Remove the item from items array
items.splice(itemIndex, 1);

// 6. Update BillData in deleted_bills
if (Array.isArray(billData.items)) {
  billData.items = items;
} else if (billData.bill && Array.isArray(billData.bill.items)) {
  billData.bill.items = items;
}
    await pool.request()
      .input('billId', sql.UniqueIdentifier, billId)
      .input('billData', sql.NVarChar(sql.MAX), JSON.stringify(billData))
      .query('UPDATE deleted_bills SET BillData = @billData WHERE Id = @billId');

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete item from bill' });
  }
});
// DELETE a deleted bill permanently
router.delete('/deleted/:billId', async (req, res) => {
  const { billId } = req.params;
  try {
    await pool.request()
      .input('billId', sql.UniqueIdentifier, billId)
      .query('DELETE FROM deleted_bills WHERE Id = @billId');

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete bill' });
  }
});

// --- THEN THE REST OF YOUR ROUTES ---

router.post('/exchange-delete', deleteBillForExchange);
router.post('/refund-item', refundItem);

router.get('/user/:userId', getUserSales);
router.post('/', createSale);
router.get('/', getSales); 
router.post('/refund', refundSale);
router.post('/exchange', exchangeSale);
router.post('/finalize', finalizeSale);
router.post('/delete', deleteSale);
router.put('/:id', updateSale);
router.get('/:id/payments', getSalePayments);

// --- LAST: parameterized route ---
router.get('/:id', async (req, res) => {
  const saleId = req.params.id;
  try {
    const sale = await getSaleById(saleId);

    console.log('DEBUG /api/sales/:id output:', JSON.stringify(sale, null, 2));

    if (!sale) {
      return res.status(404).json({ error: 'Sale not found' });
    }
    res.json(sale);
  } catch (err) {
    console.error('Error in /api/sales/:id', err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
