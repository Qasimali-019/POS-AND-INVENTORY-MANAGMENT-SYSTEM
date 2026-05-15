import React, { useState } from 'react';
import { DashboardStats } from '../../types/index.js';
import { useData } from '../../contexts/DataContext.js';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import {
  Package,
  FileText,
  Users,
  TrendingUp,
  DollarSign,
  AlertTriangle,
  ShoppingCart,
  Percent,
} from 'lucide-react';

interface DashboardCardsProps {
  stats: DashboardStats;
  onCardClick: (
    cardType: string,
    period: 'today' | 'month' | 'all' | 'custom',
    startDate: Date | null,
    endDate: Date | null
  ) => void;
}

// Accent color sets for cards
const accentStyles = [
  {
    border: 'border-l-8 border-blue-400',
    icon: 'text-blue-200',
    value: 'text-blue-600',
    label: 'text-blue-400',
    dot: 'bg-blue-400',
  },
  {
    border: 'border-l-8 border-yellow-400',
    icon: 'text-yellow-200',
    value: 'text-yellow-600',
    label: 'text-yellow-400',
    dot: 'bg-yellow-400',
  },
  {
    border: 'border-l-8 border-green-400',
    icon: 'text-green-200',
    value: 'text-green-600',
    label: 'text-green-400',
    dot: 'bg-green-400',
  },
  {
    border: 'border-l-8 border-purple-400',
    icon: 'text-purple-200',
    value: 'text-purple-600',
    label: 'text-purple-400',
    dot: 'bg-purple-400',
  },
  {
    border: 'border-l-8 border-orange-400',
    icon: 'text-orange-200',
    value: 'text-orange-600',
    label: 'text-orange-400',
    dot: 'bg-orange-400',
  },
  {
    border: 'border-l-8 border-red-400',
    icon: 'text-red-200',
    value: 'text-red-600',
    label: 'text-red-400',
    dot: 'bg-red-400',
  },
  {
    border: 'border-l-8 border-teal-400',
    icon: 'text-teal-200',
    value: 'text-teal-600',
    label: 'text-teal-400',
    dot: 'bg-teal-400',
  },
  {
    border: 'border-l-8 border-pink-400',
    icon: 'text-pink-200',
    value: 'text-pink-600',
    label: 'text-pink-400',
    dot: 'bg-pink-400',
  },
];

const DashboardCards: React.FC<DashboardCardsProps> = ({ stats, onCardClick }) => {
  const { products, sales } = useData();


const [period, setPeriod] = useState<'today' | 'month' | 'all' | 'custom'>('today');
const [startDate, setStartDate] = useState<Date | null>(null);
const [endDate, setEndDate] = useState<Date | null>(null);

  const today = new Date().toDateString();
  const todaySales = sales.filter(
    (sale) => new Date(sale.timestamp).toDateString() === today && !sale.refunded
  );
  const lowStockProducts = products.filter((p) => p.quantity < 10);
  const now = new Date();
let filteredSales = sales;

if (period === 'today') {
  filteredSales = sales.filter(sale => {
    const saleDate = new Date(sale.timestamp);
    return saleDate.toDateString() === now.toDateString() && !sale.refunded;
  });
} else if (period === 'month') {
  filteredSales = sales.filter(sale => {
    const saleDate = new Date(sale.timestamp);
    return (
      saleDate.getMonth() === now.getMonth() &&
      saleDate.getFullYear() === now.getFullYear() &&
      !sale.refunded
    );
  });
} else if (period === 'custom' && startDate && endDate) {
  filteredSales = sales.filter(sale => {
    const saleDate = new Date(sale.timestamp);
    return saleDate >= startDate && saleDate <= endDate && !sale.refunded;
  });
} else if (period === 'all') {
  filteredSales = sales.filter(sale => !sale.refunded);
}

  /// Total inventory cost (all products currently in stock)
const totalInventoryCost = products.reduce(
  (sum, p) => sum + ((p.costPrice ?? 0) * p.quantity),
  0
);

// Use filteredSales for all period-based calculations
const salesCount = filteredSales.length;

const cogs = filteredSales.reduce(
  (sum, sale) =>
    sum +
    sale.items.reduce(
      (itemSum, item) => {
        const qty = item.quantity - (item.refundedQuantity || 0);
        return itemSum + ((item.product?.costPrice ?? item.CostPrice ?? 0) * qty);
      },
      0
    ),
  0
);

const revenue = filteredSales.reduce(
  (sum, sale) =>
    sum +
    sale.items.reduce((itemSum, item) => {
      const qty = item.quantity - (item.refundedQuantity || 0);
      // Use lineTotal if available, else fallback
      return itemSum + (item.lineTotal ?? ((item.product?.price ?? item.ProductPrice ?? 0) * qty));
    }, 0),
  0
);

const profit = filteredSales.reduce(
  (sum, sale) =>
    sum +
    sale.items.reduce((itemSum, item) => {
      const qty = item.quantity - (item.refundedQuantity || 0);
      const cost = item.product?.costPrice ?? item.CostPrice ?? 0;
      // Use lineTotal if available, else fallback
      return itemSum + ((item.lineTotal ?? ((item.product?.price ?? item.ProductPrice ?? 0) * qty)) - (cost * qty));
    }, 0),
  0
);

const discounts = filteredSales.reduce(
  (sum, sale) => sum + (Number(sale.discount) || 0),
  0
);


  // Use your original cards array, but add a colorIdx for each card
const cards = [
  {
    title: 'Active Products',
    value: stats.totalProducts,
    id: 'total-products',
    icon: Package,
    description: 'Active Products in inventory',
    colorIdx: 0,
  },
  {
    title: 'Draft Products',
    value: stats.draftProducts,
    id: 'draft-products',
    icon: FileText,
    description: 'Inactive Products in inventory',
    colorIdx: 1,
  },
  {
    title: 'Active Users',
    value: stats.activeUsers,
    id: 'active-users',
    icon: Users,
    description: 'Active salespeople',
    colorIdx: 2,
  },
  {
    title: 'Sales Transactions',
    value: salesCount,
    id: 'todays-sales',
    icon: ShoppingCart,
    description: 'Sales transactions in selected period',
    colorIdx: 3,
  },
  {
    title: 'Revenue',
    value: revenue.toFixed(2),
    id: 'todays-revenue',
    icon: DollarSign,
    description: 'Revenue generated in selected period',
    colorIdx: 4,
  },
  {
    title: 'Low Stock Alert',
    value: stats.lowStockProducts,
    id: 'low-stock',
    icon: AlertTriangle,
    description: 'Products below 10 units',
    colorIdx: 5,
  },
  {
    title: 'Total Sales',
    value: stats.totalSales,
    id: 'total-sales',
    icon: TrendingUp,
    description: 'All-time sales count',
    colorIdx: 6,
  },
  {
    title: 'Discounts',
    value: discounts.toFixed(2),
    id: 'discounts',
    icon: Percent,
    description: 'Discounts given in selected period',
    colorIdx: 7,
  },
  {
    title: 'Inventory Cost',
    value: `${totalInventoryCost.toFixed(2)}`,
    id: 'inventory-cost',
    icon: DollarSign,
    description: 'Total cost of all products in inventory',
    colorIdx: 0,
  },
  {
    title: 'Cost of Sold Products',
    value: `${cogs.toFixed(2)}`,
    id: 'cost-of-sold',
    icon: DollarSign,
    description: 'Total cost of sold products (COGS)',
    colorIdx: 1,
  },
  {
    title: 'Sales Revenue',
    value: `${revenue.toFixed(2)}`,
    id: 'sales-revenue',
    icon: ShoppingCart,
    description: 'Total sales revenue (after discounts)',
    colorIdx: 2,
  },
  {
    title: 'Profit',
    value: profit.toFixed(2),
    id: 'profit',
    icon: TrendingUp,
    description: 'Profit made in selected period',
    colorIdx: 3,
  },
];


  return (
    <div className="space-y-8">

      <div className="flex gap-2 mb-4 items-center">
  <button onClick={() => setPeriod('today')} className={period === 'today' ? 'bg-blue-500 text-white px-3 py-1 rounded' : 'bg-gray-100 text-gray-700 px-3 py-1 rounded'}>Today</button>
  <button onClick={() => setPeriod('month')} className={period === 'month' ? 'bg-blue-500 text-white px-3 py-1 rounded' : 'bg-gray-100 text-gray-700 px-3 py-1 rounded'}>This Month</button>
  <button onClick={() => setPeriod('all')} className={period === 'all' ? 'bg-blue-500 text-white px-3 py-1 rounded' : 'bg-gray-100 text-gray-700 px-3 py-1 rounded'}>All Time</button>
  <button onClick={() => setPeriod('custom')} className={period === 'custom' ? 'bg-blue-500 text-white px-3 py-1 rounded' : 'bg-gray-100 text-gray-700 px-3 py-1 rounded'}>Custom</button>
  {period === 'custom' && (
    <div className="flex gap-2 items-center">
<DatePicker
  selected={startDate ?? undefined}
  onChange={date => setStartDate(date)}
  selectsStart
  startDate={startDate ?? undefined}
  endDate={endDate ?? undefined}
  placeholderText="Start Date"
  className="border px-2 py-1 rounded"
/>
      <span>to</span>
    <DatePicker
  selected={endDate ?? undefined}
  onChange={date => setEndDate(date)}
  selectsEnd
  startDate={startDate ?? undefined}
  endDate={endDate ?? undefined}
  minDate={startDate ?? undefined}
  placeholderText="End Date"
  className="border px-2 py-1 rounded"
/>
    </div>
  )}
</div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-8">
        {cards.map((card) => {
          const accent = accentStyles[card.colorIdx % accentStyles.length];
          const Icon = card.icon;
          return (
            <div
              key={card.id}
             onClick={() => onCardClick(card.id, period, startDate, endDate)}
              className={`
                group relative cursor-pointer transition-all duration-200
                bg-white rounded-2xl shadow-lg
                ${accent.border}
                hover:scale-105
                flex flex-col justify-between
                min-h-[140px] p-6
              `}
              style={{ boxShadow: '0 4px 16px 0 rgba(60,60,120,0.10)' }}
            >
              {/* Icon in top-right */}
              <div className="absolute top-4 right-4 opacity-40 pointer-events-none">
  {card.id === 'low-stock' && stats.lowStockProducts > 0 ? (
    <Icon className="w-10 h-10 text-red-600 animate-beat" />
  ) : (
    <Icon className={`w-10 h-10 ${accent.icon}`} />
  )}
</div>
              {/* Value and label */}
              <div>
                <div className={`text-3xl font-extrabold ${accent.value} mb-1`}>
                  {card.value}
                </div>
                <div className={`uppercase text-xs font-bold tracking-widest ${accent.label} mb-2`}>
                  {card.title}
                </div>
              </div>
              {/* Sub-label */}
              <div className="flex items-center gap-2 mt-2">
                <span className={`w-2 h-2 rounded-full ${accent.dot}`}></span>
                <span className="text-xs text-gray-500 group-hover:underline">{card.description}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* You can keep your "Recent Sales" and "Low Stock Alert" sections below if you want */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Recent Sales</h3>
          <div className="space-y-3">
            {todaySales.slice(0, 5).map((sale) => (
              <div key={sale.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-800">{sale.userUsername}</p>
                  <p className="text-sm text-gray-600">
                    {new Date(sale.timestamp).toLocaleTimeString()}
                  </p>
                </div>
                <p className="font-semibold text-green-600">{sale.totalAmount.toFixed(2)}</p>
              </div>
            ))}
            {todaySales.length === 0 && (
              <p className="text-gray-500 text-center py-4">No sales today</p>
            )}
          </div>
        </div>

       <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 relative overflow-hidden">
  <div className="flex items-center mb-6">
    <div className="w-2 h-8 bg-red-400 rounded-r-lg mr-3"></div>
    <span className="text-lg font-bold text-gray-800 flex items-center gap-2">
      <svg className={`w-6 h-6 ${lowStockProducts.length > 0 ? 'text-red-500 animate-beat' : 'text-red-200'}`} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M12 9v2m0 4h.01M21 19a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h7l5 5v11z" /></svg>
      Low Stock Alert
    </span>
  </div>
  <div className="space-y-4">
    {lowStockProducts.length === 0 ? (
      <div className="flex flex-col items-center justify-center py-10">
        <svg className="w-12 h-12 text-gray-200 mb-2" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" /></svg>
        <p className="text-gray-400 text-lg">All products well stocked</p>
      </div>
    ) : (
      lowStockProducts.slice(0, 5).map((product) => (
        <div
          key={product.id}
          className="flex items-center justify-between bg-gradient-to-r from-red-50 to-white border border-red-200 rounded-xl px-5 py-4 shadow-sm hover:shadow-md transition group"
        >
          <div className="flex items-center gap-3">
            {/* Badge with first letter */}
           <div className="w-10 h-10 rounded-full bg-white border-2 border-red-200 flex items-center justify-center font-bold text-red-500 text-lg shadow group-hover:border-red-400 transition">
  {product.name[0]?.toUpperCase() || "?"}
</div>
            <div>
              <div className="font-semibold text-gray-800 text-base">{product.name}</div>
              <div className="text-xs text-gray-400">{product.category}</div>
              {/* Progress bar for quantity (if you want) */}
              <div className="w-24 h-2 bg-red-100 rounded mt-2">
                <div
                  className="h-2 rounded bg-red-400 transition-all"
                  style={{
                    width: `${Math.min((product.quantity / 10) * 100, 100)}%`
                  }}
                ></div>
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end">
            <span className="inline-flex items-center gap-1 font-bold text-red-600 text-lg">
              <svg className="w-4 h-4 text-red-500" fill="currentColor" viewBox="0 0 20 20"><circle cx="10" cy="10" r="10" /></svg>
              {product.quantity}
              <span className="text-xs font-normal ml-1 text-red-400">units</span>
            </span>
            <span className="text-xs bg-red-100 text-red-500 px-2 py-0.5 rounded-full mt-1 font-semibold tracking-wide">
              Low
            </span>
          </div>
        </div>
      ))
    )}
  </div>
</div>
      </div>
    </div>
  );
};

export default DashboardCards;
