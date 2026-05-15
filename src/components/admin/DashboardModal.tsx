/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { useData } from '../../contexts/DataContext.js';

import {
  Package, FileText, Users, ShoppingCart, DollarSign, AlertTriangle,
  TrendingUp, Percent, Eye, EyeOff
} from 'lucide-react';

interface DashboardModalProps {
  type: string;
  isOpen: boolean;
  onClose: () => void;
   period: 'today' | 'month' | 'all' | 'custom';
  startDate: Date | null;
  endDate: Date | null;
}
function getTotalDiscount(sale: Sale){
  // If sale.discount is present and you trust backend, use it
  if (typeof sale.discount === 'number' && sale.discount > 0) return sale.discount;

  // Otherwise, sum per-item discounts
  return Array.isArray(sale.items)
    ? sale.items.reduce(
        (sum: number, item: { discount: any; perItemDiscount: any; PerItemDiscount: any; ItemDiscount: any; DistributedDiscount: any; quantity: number; refundedQuantity: any; }) =>
          sum +
          (
            item.discount ??
            item.perItemDiscount ??
            item.PerItemDiscount ??
            item.ItemDiscount ??
            item.DistributedDiscount ??
            0
          ) * (item.quantity - (item.refundedQuantity || 0)),
        0
      )
    : 0;
}


// CSV download helper
function downloadCSV(filename: string, rows: any[]){
  if (!rows.length) return;
const processRow = (row: any[]) => row.map(String).map((v: string) => `"${v.replace(/"/g, '""')}"`).join(',');
  const csvContent = [
    Object.keys(rows[0]).join(','), // header
    ...rows.map(row => processRow(Object.values(row)))
  ].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const DashboardModal: React.FC<DashboardModalProps> = ({ type, isOpen, onClose, period, startDate, endDate }) => {
  const { products, sales, users, getUserSalesStats, updateProduct, updateUser } = useData();

  const [selectedDate, setSelectedDate] = React.useState('');

  if (!isOpen) return null;

  const lowStockProducts = products.filter(p => p.quantity < 10);
  const draftProducts = products.filter(p => !p.isActive);
  const userStats = getUserSalesStats();

  const toggleProductStatus = (productId: string) => {
    const product = products.find(p => p.id === productId);
    if (product) {
      updateProduct(productId, {
        name: product.name,
        price: product.price,
        costPrice: product.costPrice,
        quantity: product.quantity,
        category: product.category,
        description: product.description,
        isActive: !product.isActive,
      });
    }
  };



  // Filter sales by dashboard period (from props)
interface SaleItem {
  product?: {
    price?: number;
    costPrice?: number;
    name?: string;
  };
  ProductPrice?: number;
  CostPrice?: number;
  discount?: number;
  perItemDiscount?: number;
  PerItemDiscount?: number;
  ItemDiscount?: number;
  DistributedDiscount?: number;
  quantity: number;
  refundedQuantity?: number;
}

interface Sale {
  id: string;
  timestamp: string | number | Date;
  userUsername?: string;
  totalAmount: number;
  discount?: number;
  items: SaleItem[];
  refunded?: boolean;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
type PeriodType = 'today' | 'month' | 'all' | 'custom';

const filterSalesByPeriod = (
  salesArr: Sale[],
): Sale[] => {
  return salesArr.filter(sale => {
    const saleDate = new Date(sale.timestamp);
    if (period === 'today') {
      return saleDate.toDateString() === new Date().toDateString();
    } else if (period === 'month') {
      const now = new Date();
      return saleDate.getMonth() === now.getMonth() && saleDate.getFullYear() === now.getFullYear();
    } else if (period === 'custom' && startDate && endDate) {
      // Include all sales up to the end of the endDate
      const endOfDay = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), 23, 59, 59, 999);
      return saleDate >= startDate && saleDate <= endOfDay;
    }
    return true; // all time
  });
};

  const toggleUserStatus = (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (user) {
      updateUser(userId, {
        username: user.username,
        role: user.role,
        isActive: !user.isActive
      });
    }
  };

  // Helper for date filtering

  const renderContent = () => {
    switch (type) {
      case 'total-products': {
        const activeProducts = products.filter(p => p.isActive);
        const handleDownload = () => {
          const rows = activeProducts.map(product => ({
            Product: product.name,
            Price: product.price,
            Quantity: product.quantity,
            Category: product.category,
            Status: 'Active'
          }));
          downloadCSV('active_products.csv', rows);
        };
        return (
          <div className="space-y-8">
            <div className="flex items-center space-x-4 mb-6">
              <Package className="w-8 h-8 text-blue-600" />
              <h3 className="text-2xl font-bold">Products in Inventory</h3>
            </div>
            <div className="flex items-center gap-4 mb-4">
              <button
                onClick={handleDownload}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              >
                Download 
              </button>
            </div>
            <div className="overflow-y-auto max-h-[40vh]">
              {activeProducts.length === 0 ? (
                <p className="text-gray-500 text-center py-12 text-xl">No active products found.</p>
              ) : (
                <table className="w-full">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Product</th>
                      <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Price</th>
                      <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Quantity</th>
                      <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Category</th>
                      <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Status</th>
                      <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {activeProducts.map(product => (
                      <tr key={product.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 font-semibold text-lg text-gray-900">{product.name}</td>
                        <td className="px-6 py-4 text-lg text-gray-900">{product.price.toFixed(2)}</td>
                        <td className="px-6 py-4 text-lg text-gray-600">{product.quantity}</td>
                        <td className="px-6 py-4 text-lg text-gray-600">{product.category}</td>
                        <td className="px-6 py-4 text-lg">
                          <span className="bg-green-100 text-green-800 text-base font-semibold px-3 py-1 rounded-full">
                            Active
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => toggleProductStatus(product.id)}
                            className="text-blue-600 hover:text-blue-800"
                          >
                            <EyeOff className="w-7 h-7" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        );
      }

      case 'draft-products': {
        const handleDownload = () => {
          const rows = draftProducts.map(product => ({
            Product: product.name,
            Price: product.price,
            Quantity: product.quantity,
            Category: product.category,
            Status: 'Draft'
          }));
          downloadCSV('draft_products.csv', rows);
        };
        return (
          <div className="space-y-8">
            <div className="flex items-center space-x-4 mb-6">
              <FileText className="w-8 h-8 text-yellow-600" />
              <h3 className="text-2xl font-bold">Draft Products</h3>
            </div>
            <div className="flex items-center gap-4 mb-4">
              <button
                onClick={handleDownload}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              >
                Download 
              </button>
            </div>
            <div className="overflow-y-auto max-h-[40vh]">
              {draftProducts.length === 0 ? (
                <p className="text-gray-500 text-center py-12 text-xl">No draft products</p>
              ) : (
                <table className="w-full">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Product</th>
                      <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Price</th>
                      <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Quantity</th>
                      <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Category</th>
                      <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Status</th>
                      <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {draftProducts.map(product => (
                      <tr key={product.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 font-semibold text-lg text-gray-900">{product.name}</td>
                        <td className="px-6 py-4 text-lg text-gray-900">{product.price.toFixed(2)}</td>
                        <td className="px-6 py-4 text-lg text-gray-600">{product.quantity}</td>
                        <td className="px-6 py-4 text-lg text-gray-600">{product.category}</td>
                        <td className="px-6 py-4 text-lg">
                          <span className="bg-yellow-100 text-yellow-800 text-base font-semibold px-3 py-1 rounded-full">
                            Draft
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => toggleProductStatus(product.id)}
                            className="text-green-600 hover:text-green-800"
                          >
                            <Eye className="w-7 h-7" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        );
      }

      case 'active-users': {
  const handleDownload = () => {
    const rows = userStats.map(user => ({
      Username: user.username,
      'Total Sales': user.totalSales,
      'Total Revenue': user.totalRevenue,
      'Today Sales': user.todaySales,
      'Today Revenue': user.todayRevenue,
      'Last Login': user.lastLogin ? new Date(user.lastLogin).toLocaleString() : '',
      Status: users.find(u => u.id === user.userId)?.isActive ? 'Active' : 'Inactive'
    }));
    downloadCSV('active_users.csv', rows);
  };
  return (
    <div className="space-y-8">
      <div className="flex items-center space-x-4 mb-6">
        <Users className="w-8 h-8 text-green-600" />
        <h3 className="text-2xl font-bold">Active Users</h3>
      </div>
      <div className="flex items-center gap-4 mb-4">
        <button
          onClick={handleDownload}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          Download 
        </button>
      </div>
      <div className="overflow-y-auto max-h-[40vh]">
        <table className="w-full text-left border-separate border-spacing-0">
          <thead className="bg-gray-50 sticky top-0 z-10">
            <tr>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">USER</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">TOTAL SALES</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">TOTAL REVENUE</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">TODAY SALES</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">TODAY REVENUE</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">LAST LOGIN</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">STATUS</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">ACTION</th>
            </tr>
          </thead>
          <tbody>
            {userStats.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center text-gray-400 py-8">
                  No active users found.
                </td>
              </tr>
            )}
            {userStats.map(user => {
              const actualUser = users.find(u => u.id === user.userId);
              return (
                <tr key={user.userId} className="border-b last:border-b-0 hover:bg-gray-50 transition">
                  <td className="px-6 py-4 text-base text-gray-800">{user.username}</td>
                  <td className="px-6 py-4 text-base text-gray-700">{user.totalSales}</td>
                  <td className="px-6 py-4 text-base text-gray-700">{user.totalRevenue.toFixed(2)}</td>
                  <td className="px-6 py-4 text-base text-gray-700">{user.todaySales}</td>
                  <td className="px-6 py-4 text-base text-gray-700">{user.todayRevenue.toFixed(2)}</td>
                  <td className="px-6 py-4 text-base text-gray-700">
                    {user.lastLogin ? new Date(user.lastLogin).toLocaleString() : '-'}
                  </td>
                  <td className="px-6 py-4 text-base">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider
                      ${actualUser?.isActive
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-500'}`}>
                      {actualUser?.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => toggleUserStatus(user.userId)}
                      className={`text-blue-600 hover:text-blue-800`}
                      title={actualUser?.isActive ? "Deactivate" : "Activate"}
                    >
                      {actualUser?.isActive ? (
                        <EyeOff className="w-6 h-6 inline-block" />
                      ) : (
                        <Eye className="w-6 h-6 inline-block" />
                      )}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

      case 'todays-sales': {
  const filtered = filterSalesByPeriod(sales.filter(sale => !sale.refunded));
  const handleDownload = () => {
    const rows = filtered.map(sale => ({
      Sale: sale.id,
      Date: new Date(sale.timestamp).toLocaleString(),
      User: sale.userUsername,
      Amount: sale.totalAmount,
      Discount: sale.discount,
      Items: sale.items.map(item => `${item.product?.name ?? ''} (${item.quantity})`).join(', ')
    }));
    downloadCSV('todays_sales.csv', rows);
  };
  return (
    <div className="space-y-8">
      <div className="flex items-center space-x-4 mb-6">
        <ShoppingCart className="w-8 h-8 text-purple-600" />
        <h3 className="text-2xl font-bold">Today's Sales</h3>
      </div>
      <div className="flex items-center gap-4 mb-4">
        <input
          type="date"
          value={selectedDate}
          onChange={e => setSelectedDate(e.target.value)}
          className="border rounded px-3 py-1"
        />
        <button
          onClick={handleDownload}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          Download 
        </button>
      </div>
      <div className="overflow-y-auto max-h-[40vh]">
        <table className="w-full text-left border-separate border-spacing-0">
          <thead className="bg-gray-50 sticky top-0 z-10">
            <tr>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">SALE</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">DATE</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">USER</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">AMOUNT</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">DISCOUNT</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">ITEMS</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center text-gray-400 py-8">
                  No sales found
                </td>
              </tr>
            )}
            {filtered.map(sale => (
              <tr key={sale.id} className="border-b last:border-b-0 hover:bg-gray-50 transition">
                <td className="px-6 py-4 font-mono text-base text-gray-800">#{sale.id.slice(-6).toUpperCase()}</td>
                <td className="px-6 py-4 text-base text-gray-700">
                  {new Date(sale.timestamp).toLocaleString()}
                </td>
                <td className="px-6 py-4 text-base text-gray-700">{sale.userUsername}</td>
                <td className="px-6 py-4 text-base font-semibold text-gray-900">
                  {sale.totalAmount.toFixed(2)}
                </td>
                <td className="px-6 py-4 text-base text-gray-700">
                  {typeof sale.discount === 'number' ? sale.discount.toFixed(2) : '0.00'}
                </td>
                <td className="px-6 py-4 text-base text-gray-700">
                  {sale.items.map(item => `${item.product?.name ?? ''} (${item.quantity})`).join(', ')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
    case 'todays-revenue': {
  const filtered = userStats.filter(user =>
    !selectedDate ||
    user.salesDates?.some(date =>
      new Date(date).toISOString().slice(0, 10) === selectedDate
    )
  );
  const handleDownload = () => {
    const rows = filtered.map(user => ({
      Username: user.username,
      'Today Sales': user.todaySales,
      'Today Revenue': user.todayRevenue
    }));
    downloadCSV('todays_revenue.csv', rows);
  };
  return (
    <div className="space-y-8">
      <div className="flex items-center space-x-4 mb-6">
        <DollarSign className="w-8 h-8 text-indigo-600" />
        <h3 className="text-2xl font-bold">Today's Revenue Breakdown</h3>
      </div>
      <div className="flex items-center gap-4 mb-4">
        <input
          type="date"
          value={selectedDate}
          onChange={e => setSelectedDate(e.target.value)}
          className="border rounded px-3 py-1"
        />
        <button
          onClick={handleDownload}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          Download
        </button>
      </div>
      <div className="overflow-y-auto max-h-[40vh]">
        <table className="w-full text-left border-separate border-spacing-0">
          <thead className="bg-gray-50 sticky top-0 z-10">
            <tr>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">USER</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">TODAY SALES</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">TODAY REVENUE</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={3} className="text-center text-gray-400 py-8">
                  No revenue today
                </td>
              </tr>
            )}
            {filtered.map(user => (
              <tr key={user.userId} className="border-b last:border-b-0 hover:bg-gray-50 transition">
                <td className="px-6 py-4 text-base text-gray-700">{user.username}</td>
                <td className="px-6 py-4 text-base text-gray-700">{user.todaySales}</td>
                <td className="px-6 py-4 text-base font-semibold text-gray-900">{user.todayRevenue.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

    case 'low-stock': {
  const handleDownload = () => {
    const rows = lowStockProducts.map(product => ({
      Product: product.name,
      Price: product.price,
      Quantity: product.quantity,
      Category: product.category,
      Status: 'Low Stock'
    }));
    downloadCSV('low_stock_products.csv', rows);
  };
  return (
    <div className="space-y-8">
      <div className="flex items-center space-x-4 mb-6">
        <AlertTriangle
          className={`w-8 h-8 
            ${lowStockProducts.length > 0
              ? 'text-red-600 animate-beat'
              : 'text-red-200'
            }`
          }
        />
        <h3 className="text-2xl font-bold">Low Stock Alert</h3>
      </div>
      <div className="flex items-center gap-4 mb-4">
        <button
          onClick={handleDownload}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          Download
        </button>
      </div>
      <div className="overflow-y-auto max-h-[40vh]">
        {lowStockProducts.length === 0 ? (
          <p className="text-gray-500 text-center py-12 text-xl">All products well stocked</p>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Product</th>
                <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Price</th>
                <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Quantity</th>
                <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Category</th>
                <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {lowStockProducts.map(product => (
                <tr key={product.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-semibold text-lg text-gray-900">{product.name}</td>
                  <td className="px-6 py-4 text-lg text-gray-900">{product.price.toFixed(2)}</td>
                  <td className="px-6 py-4 text-lg font-semibold text-red-600">{product.quantity}</td>
                  <td className="px-6 py-4 text-lg text-gray-600">{product.category}</td>
                  <td className="px-6 py-4 text-lg">
                    <span className="bg-red-100 text-red-800 text-base font-semibold px-3 py-1 rounded-full">
                      Low Stock
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
    case 'total-sales': {
  const filtered = filterSalesByPeriod(sales.filter(sale => !sale.refunded));
  const handleDownload = () => {
    const rows = filtered.map(sale => ({
      Sale: sale.id,
      Date: new Date(sale.timestamp).toLocaleString(),
      User: sale.userUsername,
      Amount: sale.totalAmount,
      Discount: sale.discount,
      Items: sale.items.map(item => `${item.product?.name ?? ''} (${item.quantity})`).join(', ')
    }));
    downloadCSV('total_sales.csv', rows);
  };
  return (
    <div className="space-y-8">
      <div className="flex items-center space-x-4 mb-6">
        <TrendingUp className="w-8 h-8 text-teal-600" />
        <h3 className="text-2xl font-bold">All Sales History</h3>
      </div>
      <div className="flex items-center gap-4 mb-4">
        <input
          type="date"
          value={selectedDate}
          onChange={e => setSelectedDate(e.target.value)}
          className="border rounded px-3 py-1"
        />
        <button
          onClick={handleDownload}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          Download
        </button>
      </div>
      <div className="overflow-y-auto max-h-[40vh]">
        <table className="w-full text-left border-separate border-spacing-0">
          <thead className="bg-gray-50 sticky top-0 z-10">
            <tr>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">SALE</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">DATE</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">USER</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">AMOUNT</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">DISCOUNT</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">ITEMS</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center text-gray-400 py-8">
                  No sales found
                </td>
              </tr>
            )}
            {filtered.slice(0, 20).map(sale => (
              <tr key={sale.id} className="border-b last:border-b-0 hover:bg-gray-50 transition">
                <td className="px-6 py-4 font-mono text-base text-gray-800">#{sale.id.slice(-6).toUpperCase()}</td>
                <td className="px-6 py-4 text-base text-gray-700">
                  {new Date(sale.timestamp).toLocaleString()}
                </td>
                <td className="px-6 py-4 text-base text-gray-700">{sale.userUsername}</td>
                <td className="px-6 py-4 text-base font-semibold text-gray-900">
                  {typeof sale.totalAmount === 'number' ? sale.totalAmount.toFixed(2) : '0.00'}
                </td>
                <td className="px-6 py-4 text-base text-gray-700">
                  {typeof sale.discount === 'number' ? sale.discount.toFixed(2) : '0.00'}
                </td>
                <td className="px-6 py-4 text-base text-gray-700">
                  {sale.items.map(item => `${item.product?.name ?? ''} (${item.quantity})`).join(', ')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}


case 'discounts': {
  const filtered = filterSalesByPeriod(
    sales.filter(sale => getTotalDiscount(sale) > 0 && !sale.refunded)
  );
  const handleDownload = () => {
    const rows = filtered.map(sale => {
      const totalDiscount = getTotalDiscount(sale);
      return {
        Sale: sale.id,
        Date: new Date(sale.timestamp).toLocaleString(),
        User: sale.userUsername,
        Discount: totalDiscount,
        Original: (sale.totalAmount + totalDiscount).toFixed(2),
        Final: sale.totalAmount.toFixed(2)
      };
    });
    downloadCSV('discount_history.csv', rows);
  };
  return (
    <div className="space-y-8">
      <div className="flex items-center space-x-4 mb-6">
        <Percent className="w-8 h-8 text-orange-600" />
        <h3 className="text-2xl font-bold">Discount History</h3>
      </div>
      <div className="flex items-center gap-4 mb-4">
        <input
          type="date"
          value={selectedDate}
          onChange={e => setSelectedDate(e.target.value)}
          className="border rounded px-3 py-1"
        />
        <button
          onClick={handleDownload}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          Download
        </button>
      </div>
      <div className="overflow-y-auto max-h-[40vh]">
        <table className="w-full text-left border-separate border-spacing-0">
          <thead className="bg-gray-50 sticky top-0 z-10">
            <tr>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">SALE</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">DATE</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">USER</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">DISCOUNT</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">ORIGINAL</th>
              <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">FINAL</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center text-gray-400 py-8">
                  No discounts in this period.
                </td>
              </tr>
            )}
            {filtered.map(sale => (
              <tr key={sale.id} className="border-b last:border-b-0 hover:bg-gray-50 transition">
                <td className="px-6 py-4 font-mono text-base text-gray-800">#{sale.id.slice(-6).toUpperCase()}</td>
                <td className="px-6 py-4 text-base text-gray-700">
                  {new Date(sale.timestamp).toLocaleString()}
                </td>
                <td className="px-6 py-4 text-base text-gray-700">{sale.userUsername}</td>
                <td className="px-6 py-4 text-base font-semibold text-gray-900">
                  {getTotalDiscount(sale).toFixed(2)}
                </td>
                <td className="px-6 py-4 text-base text-gray-700">
                  {(sale.totalAmount + getTotalDiscount(sale)).toFixed(2)}
                </td>
                <td className="px-6 py-4 text-base text-gray-700">
                  {sale.totalAmount.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

      case 'inventory-cost': {
        const handleDownload = () => {
          const rows = products.map(product => ({
            Product: product.name,
            'Cost Price': product.costPrice ?? 0,
            Quantity: product.quantity,
            'Total Cost': ((product.costPrice ?? 0) * product.quantity).toFixed(2),
          }));
          downloadCSV('inventory_cost.csv', rows);
        };
        return (
          <div className="space-y-8">
            <div className="flex items-center space-x-4 mb-6">
              <DollarSign className="w-8 h-8 text-blue-600" />
              <h3 className="text-2xl font-bold">Inventory Cost</h3>
            </div>
            <div className="flex items-center gap-4 mb-4">
              <input
                type="date"
                value={selectedDate}
                onChange={e => setSelectedDate(e.target.value)}
                className="border rounded px-3 py-1"
              />
              <button
                onClick={handleDownload}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              >
                Download
              </button>
            </div>
            <div className="overflow-y-auto max-h-[40vh]">
              <table className="w-full">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Product</th>
                    <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Cost Price</th>
                    <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Quantity</th>
                    <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Total Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {products.map(product => (
                    <tr key={product.id}>
                      <td className="px-6 py-4">{product.name}</td>
                      <td className="px-6 py-4">{(product.costPrice ?? 0).toFixed(2)}</td>
                      <td className="px-6 py-4">{product.quantity}</td>
                      <td className="px-6 py-4">{((product.costPrice ?? 0) * product.quantity).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      }

      case 'cost-of-sold': {
        const filtered = filterSalesByPeriod(sales);
        const handleDownload = () => {
          const rows = filtered.map(sale => ({
            Sale: sale.id,
            Date: new Date(sale.timestamp).toLocaleString(),
            COGS: sale.items.reduce(
  (sum, item) => {
    const qty = item.quantity - (item.refundedQuantity || 0);
    return sum + ((item.product?.costPrice ?? item.CostPrice ?? 0) * qty);
  },
  0
).toFixed(2)
          }));
          downloadCSV('cost_of_sold.csv', rows);
        };
        return (
          <div className="space-y-8">
            <div className="flex items-center space-x-4 mb-6">
              <DollarSign className="w-8 h-8 text-yellow-600" />
              <h3 className="text-2xl font-bold">Cost of Sold Products (COGS)</h3>
            </div>
            <div className="flex items-center gap-4 mb-4">
              <input
                type="date"
                value={selectedDate}
                onChange={e => setSelectedDate(e.target.value)}
                className="border rounded px-3 py-1"
              />
              <button
                onClick={handleDownload}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              >
                Download
              </button>
            </div>
            <div className="overflow-y-auto max-h-[40vh]">
              <table className="w-full">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Sale</th>
                    <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Date</th>
                    <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">COGS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filtered.map(sale => (
                    <tr key={sale.id}>
                      <td className="px-6 py-4">#{sale.id.slice(-6)}</td>
                      <td className="px-6 py-4">{new Date(sale.timestamp).toLocaleString()}</td>
                      <td className="px-6 py-4">
                        {sale.items.reduce(
                          (sum, item) => sum + ((item.product?.costPrice ?? item.CostPrice ?? 0) * item.quantity),
                          0
                        ).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      }

      case 'sales-revenue': {
        const filtered = filterSalesByPeriod(sales);
        const handleDownload = () => {
          const rows = filtered.map(sale => ({
            Sale: sale.id,
            Date: new Date(sale.timestamp).toLocaleString(),
            Revenue:sale.items.reduce(
  (sum, item) => {
    return sum + (item.lineTotal ?? ((item.product?.price ?? item.ProductPrice ?? 0) * item.quantity));
  },
  0
).toFixed(2)}
));
          downloadCSV('sales_revenue.csv', rows);
        };
        return (
          <div className="space-y-8">
            <div className="flex items-center space-x-4 mb-6">
              <ShoppingCart className="w-8 h-8 text-green-600" />
              <h3 className="text-2xl font-bold">Sales Revenue (after discounts)</h3>
            </div>
            <div className="flex items-center gap-4 mb-4">
              <input
                type="date"
                value={selectedDate}
                onChange={e => setSelectedDate(e.target.value)}
                className="border rounded px-3 py-1"
              />
              <button
                onClick={handleDownload}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              >
                Download 
              </button>
            </div>
            <div className="overflow-y-auto max-h-[40vh]">
              <table className="w-full">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Sale</th>
                    <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Date</th>
                    <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filtered.map(sale => (
                    <tr key={sale.id}>
                      <td className="px-6 py-4">#{sale.id.slice(-6)}</td>
                      <td className="px-6 py-4">{new Date(sale.timestamp).toLocaleString()}</td>
                      <td className="px-6 py-4">
                        {sale.items.reduce(
                          (sum, item) => {
                            const price = item.product?.price ?? item.ProductPrice ?? 0;
                            const discount = item.discount ?? item.perItemDiscount ?? 0;
                            return sum + (price - discount) * item.quantity;
                          },
                          0
                        ).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      }



      case 'profit': {
  const filtered = filterSalesByPeriod(sales);
  const handleDownload = () => {
    const rows = filtered.map(sale => ({
      Sale: sale.id,
      Date: new Date(sale.timestamp).toLocaleString(),
      Profit: sale.items.reduce(
  (sum, item) => {
    const cost = item.product?.costPrice ?? item.CostPrice ?? 0;
    return sum + ((item.lineTotal ?? ((item.product?.price ?? item.ProductPrice ?? 0) * item.quantity)) - (cost * item.quantity));
  },
  0
).toFixed(2)}));
    downloadCSV('profit.csv', rows);
  };
  return (
    <div className="space-y-8">
      <div className="flex items-center space-x-4 mb-6">
        <TrendingUp className="w-8 h-8 text-purple-600" />
        <h3 className="text-2xl font-bold">Profit (after discounts)</h3>
      </div>
      <div className="flex items-center gap-4 mb-4">
        <input
          type="date"
          value={selectedDate}
          onChange={e => setSelectedDate(e.target.value)}
          className="border rounded px-3 py-1"
        />
        <button
          onClick={handleDownload}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          Download
        </button>
      </div>
      <div className="overflow-y-auto max-h-[40vh]">
        <table className="w-full">
          <thead className="bg-gray-50 sticky top-0">
            <tr>
              <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Sale</th>
              <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Date</th>
              <th className="px-6 py-4 text-left text-base font-bold text-gray-500 uppercase">Profit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filtered.map(sale => (
              <tr key={sale.id}>
                <td className="px-6 py-4">#{sale.id.slice(-6)}</td>
                <td className="px-6 py-4">{new Date(sale.timestamp).toLocaleString()}</td>
                <td className="px-6 py-4">
                  {sale.items.reduce(
                    (sum, item) => {
                      const price = item.product?.price ?? item.ProductPrice ?? 0;
                      const cost = item.product?.costPrice ?? item.CostPrice ?? 0;
                      const discount = item.discount ?? item.perItemDiscount ?? 0;
                      return sum + (price - discount - cost) * item.quantity;
                    },
                    0
                  ).toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
      default:
        return <div className="text-xl py-12 text-center">No data available</div>;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[85vh] overflow-hidden relative">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-8 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-800">Dashboard Details</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-red-500 text-4xl font-bold focus:outline-none transition-colors"
            aria-label="Close"
            type="button"
          >
            ×
          </button>
        </div>
        {/* Modal Content */}
        <div className="p-8 overflow-y-auto">{renderContent()}</div>
      </div>
    </div>
  );
};

export default DashboardModal;













