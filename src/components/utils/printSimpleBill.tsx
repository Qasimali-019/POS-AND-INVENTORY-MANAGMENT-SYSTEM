import { Sale, SalePayment } from '../../types';

const safeToFixed = (value: number | string | undefined | null, digits = 2): string => {
  const num = Number(value);
  return isNaN(num) ? '0.00' : num.toFixed(digits);
};

export const printSimpleBill = (sale: Sale, cashierName: string, payments: SalePayment[] = []) => {
  const paid = payments.reduce((sum, p) => sum + (p.PaidAmount || 0), 0);
  const returned = payments.reduce((sum, p) => sum + (p.ReturnedAmount || 0), 0);

const billNo = sale.id ? sale.id.slice(-6) : "N/A";
  const date = new Date(sale.timestamp || new Date()).toLocaleString();
  const paymentMode = payments[0]?.PaymentType || "Cash";
  const subtotal = safeToFixed((sale.totalAmount || 0) + (sale.discount || 0));
  const totalDiscount = safeToFixed(sale.discount || 0);
  const total = safeToFixed(sale.totalAmount || 0);

  let content = `
-------------------------------------------------
                    
                    DOLLAR SHOP
               MECCONGHY ROAD, QUETTA
                PHONE: 03158103521
            
                       Bill Invoice

Bill No: ${billNo}
Date: ${date}
Cashier: ${cashierName || ''}
Payment Mode: ${paymentMode}

---------------------------------------------------
| S.No | Item           | Qty | Rate   | Amt     |
|------|----------------|-----|--------|---------|
`;

  sale.items.forEach((item, idx) => {
    const name = (item.product?.name || item.ProductName || '').padEnd(14).slice(0, 14);
    const qty = String(item.quantity ?? 1).padEnd(3);
    const price = safeToFixed(item.product?.price ?? item.ProductPrice ?? 0).padEnd(6);
    const lineTotal = safeToFixed(item.lineTotal ?? (item.product?.price ?? item.ProductPrice ?? 0) * (item.quantity ?? 1)).padEnd(7);
    content += `| ${String(idx + 1).padEnd(4)}| ${name} | ${qty} | ${price} | ${lineTotal} |\n`;
  });

  content += `----------------------------------------
| Total Discount:          ${totalDiscount}    |
| IGST @ 0.0%:             0.00                |
| (Tax Incl. Total)        ${total}            |
-------------------------------------------------------
| TOTAL:                   Rs.${total}         |
-------------------------------------------------------

Payments & Returns:
--------------------------------------------------------
| # | Date/Time           | Paid    | Returned | Type   
|---|---------------------|---------|----------|--------
`;

  payments.forEach((p, idx) => {
    content += `| ${String(idx + 1).padEnd(2)}| ${new Date(p.CreatedAt).toLocaleString().padEnd(19)} | ${safeToFixed(p.PaidAmount || 0).padEnd(7)} | ${safeToFixed(p.ReturnedAmount || 0).padEnd(8)} | ${(p.PaymentType || '').padEnd(9)} |\n`;
  });

  content += `--------------------------------------------------------------
Total Paid:                ${paid.toFixed(2)}
Total Returned:            ${returned.toFixed(2)}
Net Received:              ${(paid - returned).toFixed(2)}
------------------------------------------------------------
Status: ${sale.refunded ? 'Refunded' : sale.isExchanged ? 'Exchanged' : 'Complete'}
Jewellery & cosmetics: no return/exchange

                *** Thank You ***
------------------------------------------------------------
`;

  const printWindow = window.open('', '', 'width=400,height=700');
  if (printWindow) {
   printWindow.document.write(`<pre style="font-size:14px; font-family:monospace;">${content}</pre>`);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  }
};
