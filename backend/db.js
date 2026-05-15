import 'dotenv/config';
import sql from 'mssql';

const [host, instance] = process.env.DB_SERVER?.split('\\') || [];

const sqlConfig = {
  server: host,
  database: process.env.DB_DATABASE || '',
  user: process.env.DB_USER || '',
  password: process.env.DB_PASSWORD || '',
  port: parseInt(process.env.DB_PORT || '1433'),
  options: {
    encrypt: false,
    trustServerCertificate: true,
    instanceName: instance || undefined,
  }
};

const pool = new sql.ConnectionPool(sqlConfig);
await pool.connect();

console.log('✅ MSSQL pool connected');

// --- ADD THIS FUNCTION ---
export async function getSaleById(id) {
  const saleRes = await pool.request()
    .input('id', sql.UniqueIdentifier, id)
    .query(`SELECT * FROM Sales WHERE Id=@id`);
  if (!saleRes.recordset.length) return null;
  const sale = saleRes.recordset[0];

  const itemsRes = await pool.request()
    .input('saleId', sql.UniqueIdentifier, id)
    .query(`SELECT si.*, p.Name as ProductName, p.Price 
            FROM SaleItems si
            LEFT JOIN Products p ON si.ProductId = p.Id
            WHERE si.SaleId=@saleId`);
  sale.items = itemsRes.recordset;

  // Check if it's in Exchanges
  const exch = await pool.request()
    .input('newSaleId', sql.UniqueIdentifier, id)
    .query(`SELECT OriginalSaleId FROM Exchanges WHERE NewSaleId=@newSaleId`);

  let originalSale = null;
  if (exch.recordset.length) {
    const origId = exch.recordset[0].OriginalSaleId;
    const origSaleRes = await pool.request()
      .input('saleId', sql.UniqueIdentifier, origId)
      .query(`SELECT * FROM Sales WHERE Id=@saleId`);
    if (origSaleRes.recordset.length) {
      originalSale = origSaleRes.recordset[0];
      const origItems = await pool.request()
        .input('saleId', sql.UniqueIdentifier, origId)
        .query(`SELECT si.*, p.Name as ProductName, p.Price 
                FROM SaleItems si
                LEFT JOIN Products p ON si.ProductId = p.Id
                WHERE si.SaleId=@saleId`);
      originalSale.items = origItems.recordset;
    }
  }

  return { sale, originalSale };
}

export { sql, sqlConfig, pool };