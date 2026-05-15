import React, { useEffect, useState } from 'react';
import axios from 'axios';
import POSSystem from '../user/POSSystem.js';
import { User, Sale, SalePayment, BackendSaleItem } from '../../types/index.js';
import { X } from 'lucide-react';
import { printSimpleBill } from '../utils/printSimpleBill.tsx';


const apiUrl = import.meta.env.VITE_API_URL;



interface UserAccountModalProps {
  user: User;
  onClose: () => void;
}






const UserAccountModal: React.FC<UserAccountModalProps> = ({ user, onClose }) => {
  const [sales, setSales] = useState<Sale[]>([]);
  const [paymentsMap, setPaymentsMap] = useState<{ [saleId: string]: SalePayment[] }>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Date filter state
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');




  
  useEffect(() => {
    setLoading(true);
    setError(null);
    axios.get(`${apiUrl}/api/sales/user/${user.id}`)
      .then(res => {
        if (Array.isArray(res.data)) setSales(res.data);
        else setSales([]);
      })
      .catch((err) => {
        setError('Failed to load sales.');
        setSales([]);
        console.error('Error fetching sales:', err);
      })
      .finally(() => setLoading(false));
  }, [user.id]);

  const fetchPayments = async (saleId: string) => {
    try {
      const res = await axios.get(`${apiUrl}/api/sales/${saleId}/payments`);
      setPaymentsMap(prev => ({ ...prev, [saleId]: Array.isArray(res.data) ? res.data : [] }));
    } catch (err) {
      setPaymentsMap(prev => ({ ...prev, [saleId]: [] }));
      console.error('Error fetching payments for sale:', saleId, err);
    }
  };

  useEffect(() => {
    if (!Array.isArray(sales) || sales.length === 0) return;
    sales.forEach(sale => fetchPayments(sale.id));
    const interval = setInterval(() => {
      sales.forEach(sale => fetchPayments(sale.id));
    }, 5000);
    return () => clearInterval(interval);
  }, [sales]);

  // Map sale items to the format expected by POSSystem
  const mapSaleForPOSSystem = (sale: Sale): Sale => ({
    ...sale,
    items: (sale.items as unknown as BackendSaleItem[]).map(item => ({
      ...item,
      id: item.Id,
      product: {
        id: item.ProductId,
        name: item.ProductName,
        price: item.ProductPrice ?? 0,
        costPrice: item.CostPrice ?? 0,
        quantity: 0,
        category: '',
        description: '',
        isActive: true,
        createdAt: '',
        updatedAt: '',
      },
      quantity: item.Quantity ?? 1,
      discount: item.PerItemDiscount ?? 0,
      perItemDiscount: item.PerItemDiscount ?? 0,
      distributedDiscount: item.DistributedDiscount ?? 0,
      itemDiscount: item.ItemDiscount ?? 0,
      lineTotal: item.LineTotal ?? 0,
    }))
  });

// Date filter logic
const filteredSales = sales.filter(sale => {
  const saleDate = new Date(sale.timestamp);
  const afterStart = !startDate || saleDate >= new Date(startDate);
  const beforeEnd = !endDate || saleDate <= new Date(endDate + 'T23:59:59');

  // Search by sale ID or product name
  const matchesSearch =
    !searchTerm ||
    sale.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sale.items.some(item =>
      (item.product?.name || item.ProductName || '')
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
    );

  return afterStart && beforeEnd && matchesSearch;
});

  // Download CSV function
  function downloadCSV(salesToExport: Sale[]) {
    const headers = [
      'Sale #', 'Date', 'Products', 'Discount', 'Paid', 'Returned', 'Total', 'Status'
    ];
    const rows = salesToExport.map(sale => {
      const paid = (paymentsMap[sale.id] || []).reduce((sum, p) => sum + (p.PaidAmount || 0), 0);
      const returned = (paymentsMap[sale.id] || []).reduce((sum, p) => sum + (p.ReturnedAmount || 0), 0);
      const products = sale.items.map(item => {
        const name = item.product?.name || item.ProductName || '';
        const qty = item.quantity ?? item.quantity ?? 1;
        return `${name} (x${qty})`;
      }).join(', ');
      return [
        sale.id.slice(-6),
        new Date(sale.timestamp).toLocaleDateString() + ' ' + new Date(sale.timestamp).toLocaleTimeString(),
        `"${products}"`,
        `${typeof sale.discount === 'number' ? sale.discount.toFixed(2) : '0.00'}`,
        `${paid.toFixed(2)}`,
        `${returned.toFixed(2)}`,
        `${sale.totalAmount?.toFixed(2)}`,
        sale.refunded ? 'Refunded' : sale.isExchanged ? 'Exchanged' : 'Complete'
      ].join(',');
    });

    // Add user name at the top
    const userLine = `Sales History for User: ${user.username}`;
    const csvContent = [userLine, headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales_history_${user.username}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Print bill for a specific sale


function handlePrint(sale: Sale) {
  // Only include non-refunded items in the printout
  const filteredSale = {
    ...sale,
    items: sale.items.filter(item => (item.quantity - (item.refundedQuantity || 0)) > 0)
  };
  printSimpleBill(
    filteredSale,
    sale.userUsername || '',
    paymentsMap[sale.id] || []
  );
}




  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col">
       <div className="sticky top-0 z-20 bg-white flex items-center justify-between px-6 py-4 border-b">
  <h2 className="text-xl font-bold">User: {user.username}</h2>
  <button
  onClick={onClose}
  className="text-gray-500 hover:text-red-600 text-2xl font-bold transition-colors"
  title="Close"
>
  <X className="w-6 h-6" />
</button>
</div>
   <div className="overflow-y-auto p-4 flex-1">
          {loading && <div className="text-gray-500">Loading sales...</div>}
          {error && <div className="text-red-500">{error}</div>}
          {!loading && !error && Array.isArray(sales) && sales.length === 0 && (
            <div className="text-gray-500">No sales found for this user.</div>
          )}
          {!loading && !error && Array.isArray(sales) && sales.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold mb-2">Sales History</h3>

              <div className="flex items-center gap-2 mb-4">
 
              {/* Date filter and Download button */}
         <div className="flex flex-wrap items-center gap-3 mb-4">
 <input
  type="text"
  placeholder="Search by product or sale ID..."
  value={searchTerm}
  onChange={e => setSearchTerm(e.target.value)}
  className="h-12 w-64 px-4 border border-black rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 text-base placeholder:text-gray-900 placeholder:font-normal"
/>


  <label className="text-base font-medium ml-2">From:</label>
  <input
    type="date"
    value={startDate}
    onChange={e => setStartDate(e.target.value)}
    className="h-12 w-48 px-4 border border-black rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 text-base placeholder:text-gray-900 placeholder:font-normal"

  />
  <label className="text-base font-medium ml-2">To:</label>
  <input
    type="date"
    value={endDate}
    onChange={e => setEndDate(e.target.value)}
    className="h-12 w-48 px-4 border border-black rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200 text-base placeholder:text-gray-900 placeholder:font-normal"
  />
  <button
    onClick={() => downloadCSV(filteredSales)}
    className="h-12 px-6 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-base font-semibold ml-2"
  >
    Download 
  </button>
</div>
              </div>
              <table className="w-full mb-6 border">
                <thead>
                  <tr>
                    <th className="px-2 py-1 border">Sale #</th>
                    <th className="px-2 py-1 border">Date</th>
                    <th className="px-2 py-1 border">Products</th>
                    <th className="px-2 py-1 border">Discount</th>
                    <th className="px-2 py-1 border">Paid</th>
                    <th className="px-2 py-1 border">Returned</th>
                    <th className="px-2 py-1 border">Total</th>
                    <th className="px-2 py-1 border">Status</th>
                    <th className="px-2 py-1 border">Actions</th>
                  </tr>
                </thead>
<tbody>
  {filteredSales.map(sale => {
    const paid = (paymentsMap[sale.id] || []).reduce((sum, p) => sum + (p.PaidAmount || 0), 0);
    const returned = (paymentsMap[sale.id] || []).reduce((sum, p) => sum + (p.ReturnedAmount || 0), 0);
    return (
      <tr key={sale.id}>
        <td className="px-2 py-1 border">{sale.id.slice(-6)}</td>
        <td className="px-2 py-1 border">{new Date(sale.timestamp).toLocaleString()}</td>
        <td className="px-2 py-1 border">
          {sale.items.map(item => {
            const name = item.product?.name || item.ProductName || '';
            const qty = item.quantity ?? item.quantity ?? 1;
            return `${name} (x${qty})`;
          }).join(', ')}
        </td>
        <td className="px-2 py-1 border">
          {typeof sale.discount === 'number' ? sale.discount.toFixed(2) : '0.00'}
        </td>
        <td className="px-2 py-1 border">{paid.toFixed(2)}</td>
        <td className="px-2 py-1 border">{returned.toFixed(2)}</td>
        <td className="px-2 py-1 border">{sale.totalAmount?.toFixed(2)}</td>
        <td className="px-2 py-1 border">
          {sale.refunded ? 'Refunded' : sale.isExchanged ? 'Exchanged' : 'Complete'}
        </td>
        <td className="px-2 py-1 border">
          <button
            onClick={() => handlePrint(sale)}
            className="px-2 py-1 bg-gray-200 rounded hover:bg-indigo-600 hover:text-white"
            title="Print Bill"
          >
            Print
          </button>
        </td>
      </tr>
  ); 
   })}
 
  
</tbody>
              </table>
              {/* Show full POSSystem for each sale */}
              {filteredSales.map(sale => (
                <div key={sale.id} className="mb-8">
                  <POSSystem
                    editingSale={mapSaleForPOSSystem(sale)}
                    readOnly={true}
                    payments={paymentsMap[sale.id] || []}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserAccountModal;
