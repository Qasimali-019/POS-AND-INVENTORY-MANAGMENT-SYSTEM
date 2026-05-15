import { pool, sql } from '../db.js';

// ✅ GET: Fetch all products
export const getProducts = async (req, res) => {
  try {
    const result = await pool.request()
      .input('PlaceholderId', sql.UniqueIdentifier, '11111111-1111-1111-1111-111111111111')
      .query(`
        SELECT * FROM dbo.Products
        WHERE Id <> @PlaceholderId
        ORDER BY CreatedAt DESC
      `);

    const products = result.recordset;

    // Fetch all price tiers in one go
    const tiersResult = await pool.request()
      .query('SELECT * FROM dbo.ProductPriceTiers');

    // Attach priceTiers to each product
    for (const product of products) {
      product.priceTiers = tiersResult.recordset
        .filter(t => t.ProductId === product.Id)
        .map(t => ({ quantity: t.Quantity, price: t.Price }));
    }

    return res.status(200).json(products);
  } catch (error) {
    console.error("🔴 Error fetching products:", error.message);
    if (!res.headersSent) {
      return res.status(500).json({ error: 'Failed to fetch products' });
    }
  }
}; 




// ✅ POST: Add Product
export const addProduct = async (req, res) => {
  const { name, costPrice, price, quantity, category, description, isActive, barcode, barcodeType, priceTiers } = req.body;

  const tx = new sql.Transaction(pool);

  try {
    await tx.begin();

    // 1. Insert product and get new Id
    const productReq = new sql.Request(tx);
    const productResult = await productReq
      .input('name', sql.NVarChar, name)
      .input('costPrice', sql.Decimal(10, 2), costPrice)
      .input('price', sql.Decimal(10, 2), price)
      .input('quantity', sql.Int, quantity)
      .input('category', sql.NVarChar, category)
      .input('description', sql.NVarChar, description)
      .input('isActive', sql.Bit, isActive)
      .input('barcode', sql.NVarChar, barcode)
      .input('barcodeType', sql.NVarChar, barcodeType)
      .query(`
        DECLARE @newId UNIQUEIDENTIFIER = NEWID();
        INSERT INTO Products (id, name, costPrice, price, quantity, category, description, isActive, CreatedAt, UpdatedAt, barcode, BarcodeType)
        VALUES (@newId, @name, @costPrice, @price, @quantity, @category, @description, @isActive, GETDATE(), GETDATE(), @barcode, @barcodeType);
        SELECT @newId as id;
      `);

    const newProductId = productResult.recordset[0].id;

    // 2. Insert price tiers
    if (Array.isArray(priceTiers)) {
      for (const tier of priceTiers) {
        if (tier.quantity && tier.price) {
          const tierReq = new sql.Request(tx);
          await tierReq
            .input('ProductId', sql.UniqueIdentifier, newProductId)
            .input('Quantity', sql.Int, tier.quantity)
            .input('Price', sql.Decimal(10, 2), tier.price)
            .query(`
              INSERT INTO ProductPriceTiers (ProductId, Quantity, Price)
              VALUES (@ProductId, @Quantity, @Price)
            `);
        }
      }
    }

    await tx.commit();
    res.status(201).json({ message: 'Product added successfully' });
  } catch (err) {
    try { await tx.rollback(); } catch {}
    console.error('❌ Failed to add product', err);
    res.status(500).json({ error: 'Failed to add product' });
  }
};

// ✅ PUT: Update Product
export const updateProduct = async (req, res) => {
  const { id } = req.params;
  const { name, costPrice, price, quantity, category, description, isActive, barcode, barcodeType, priceTiers } = req.body;
  const changedBy = req.user?.id || '00000000-0000-0000-0000-000000000000';

  if (!changedBy) {
    return res.status(401).json({ error: 'Unauthenticated request' });
  }

  const tx = new sql.Transaction(pool);

  try {
    await tx.begin();

    // 1. Update product
    const productReq = new sql.Request(tx);
    await productReq
  .input('ProductId', sql.UniqueIdentifier, id)
  .input('Name', sql.NVarChar(100), name)
  .input('CostPrice', sql.Decimal(10, 2), costPrice)
  .input('Price', sql.Decimal(10, 2), price)
  .input('Quantity', sql.Int, quantity)
  .input('Category', sql.NVarChar(100), category)
  .input('Description', sql.NVarChar(500), description)
  .input('IsActive', sql.Bit, isActive)
  .input('ChangedBy', sql.UniqueIdentifier, changedBy)
  .input('barcode', sql.NVarChar, barcode)
  .input('barcodeType', sql.NVarChar, barcodeType) // <-- ADD THIS LINE
  .execute('sp_UpdateProductWithHistory');

    // 2. Delete old price tiers
    const delReq = new sql.Request(tx);
    await delReq
      .input('ProductId', sql.UniqueIdentifier, id)
      .query('DELETE FROM ProductPriceTiers WHERE ProductId = @ProductId');

    // 3. Insert new price tiers
    if (Array.isArray(priceTiers)) {
      for (const tier of priceTiers) {
        if (tier.quantity && tier.price) {
          const tierReq = new sql.Request(tx);
          await tierReq
            .input('ProductId', sql.UniqueIdentifier, id)
            .input('Quantity', sql.Int, tier.quantity)
            .input('Price', sql.Decimal(10, 2), tier.price)
            .query(`
              INSERT INTO ProductPriceTiers (ProductId, Quantity, Price)
              VALUES (@ProductId, @Quantity, @Price)
            `);
        }
      }
    }

    await tx.commit();
    res.status(200).json({ message: 'Product updated successfully' });
  } catch (err) {
    try { await tx.rollback(); } catch {}
    
    console.error('Error in updating product:', err);
    res.status(500).json({ error: 'Update failed', message: err.message });
  }
};



const PLACEHOLDER_ID = '11111111-1111-1111-1111-111111111111';
const PLACEHOLDER_NAME = '__DELETED_PRODUCT__';

export const deleteProduct = async (req, res) => {
  const { id } = req.params;
  const changedBy = req.user?.id || '00000000-0000-0000-0000-000000000000';
  const tx = new sql.Transaction(pool);

  try {
    await tx.begin();

    if (!changedBy) {
      await tx.rollback();
      return res.status(401).json({ error: 'Unauthenticated request' });
    }

    // Set the session context for SQL Server trigger
    const contextReq = new sql.Request(tx);
    await contextReq
      .input('ChangedBy', sql.UniqueIdentifier, changedBy)
      .query("EXEC sp_set_session_context 'ChangedBy', @ChangedBy");

    // 1. Check product exists and is not the placeholder
    const checkReq = new sql.Request(tx);
    const existing = await checkReq
      .input('Id', sql.UniqueIdentifier, id)
      .query('SELECT Id FROM dbo.Products WHERE Id = @Id');
    if (existing.recordset.length === 0) {
      await tx.rollback();
      return res.status(404).json({ error: 'Product not found' });
    }
    if (id.toLowerCase() === PLACEHOLDER_ID.toLowerCase()) {
      await tx.rollback();
      return res.status(400).json({ error: 'Cannot delete system placeholder product' });
    }

    // 2. Ensure placeholder product exists
    const ensureReq = new sql.Request(tx);
    await ensureReq
      .input('PlaceholderId', sql.UniqueIdentifier, PLACEHOLDER_ID)
      .input('PlaceholderName', sql.NVarChar, PLACEHOLDER_NAME)
      .query(`
        IF NOT EXISTS (SELECT 1 FROM dbo.Products WHERE Id = @PlaceholderId)
        INSERT INTO dbo.Products (Id, Name, costPrice, price, quantity, category, description, IsActive, CreatedAt, UpdatedAt, barcode)
        VALUES (@PlaceholderId, @PlaceholderName, 0, 0, 0, 'System', 'Placeholder for deleted products', 0, GETDATE(), GETDATE(), NULL);
      `);

    // 3. Reassign SaleItems to placeholder
    const reassignReq = new sql.Request(tx);
    await reassignReq
      .input('Id', sql.UniqueIdentifier, id)
      .input('PlaceholderId', sql.UniqueIdentifier, PLACEHOLDER_ID)
      .query(`
        UPDATE dbo.SaleItems
        SET ProductId = @PlaceholderId
        WHERE ProductId = @Id;
      `);

    // 4. Delete the product
    const delReq = new sql.Request(tx);
    await delReq
      .input('Id', sql.UniqueIdentifier, id)
      .query('DELETE FROM dbo.Products WHERE Id = @Id');

    await tx.commit();
    return res.sendStatus(204);
  } catch (err) {
    try { await tx.rollback(); } catch {}
    console.error('❌ Failed to delete product (reassign then delete):', err);
    return res.status(500).json({ error: 'Failed to delete product', details: err.message });
  }
};
