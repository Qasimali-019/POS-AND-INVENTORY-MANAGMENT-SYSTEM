import React, { useState, useMemo } from 'react';
import { useData } from '../../contexts/DataContext';
import { ReportFilter } from '../../types';
import { ReactNode } from "react";
import { ArrowDownToLine } from 'lucide-react';
import { DevicePhoneMobileIcon, ComputerDesktopIcon, ShoppingBagIcon, UserGroupIcon, CakeIcon } from '@heroicons/react/24/solid';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { Calendar, TrendingUp, DollarSign, Package, User, Search, Filter, Eye, BarChart3, BarChartHorizontal, Repeat2, Percent } from 'lucide-react';
import {BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid} from "recharts";




type ProductType = {
  id: string;
  name: string;
  quantity: number;
  costPrice?: number;
};

type SaleType = {
  id: string;
  items: {
    refundedQuantity: number;
    ProductPrice?: number;
    product: {
      price?: number;
      name: string;
      costPrice?: number;
    };
    CostPrice?: number;
    quantity: number;
  }[];
};
function getWeekChartData(rawData: { date: string; revenue: number }[]) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    return {
      date: dateStr,
      label: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      revenue: 0
    };
  });
  rawData.forEach(({ date, revenue }) => {
    const saleDate = new Date(date);
    const saleDay = saleDate.getFullYear() + '-' + String(saleDate.getMonth() + 1).padStart(2, '0') + '-' + String(saleDate.getDate()).padStart(2, '0');
    const idx = days.findIndex(d => d.date === saleDay);
    if (idx !== -1) days[idx].revenue += revenue;
  });
  return days.map(d => ({ date: d.label, revenue: d.revenue }));
}

function getMonthChartData(rawData: { date: string; revenue: number }[]) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const d = new Date(year, month, i + 1);
    const dateStr = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const label = d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    return {
      date: dateStr,
      label,
      revenue: 0
    };
  });
  rawData.forEach(({ date, revenue }) => {
    const saleDate = new Date(date);
    const saleDay = saleDate.getFullYear() + '-' + String(saleDate.getMonth() + 1).padStart(2, '0') + '-' + String(saleDate.getDate()).padStart(2, '0');
    const idx = days.findIndex(d => d.date === saleDay);
    if (idx !== -1) days[idx].revenue += revenue;
  });
  return days.map(d => ({ date: d.label, revenue: d.revenue }));
}


function getYearChartData(rawData: { date: string, revenue: number }[]) {
  const months = Array.from({ length: 12 }, (_, i) => ({
    date: new Date(2000, i, 1).toLocaleString(undefined, { month: "short" }),
    revenue: 0
  }));
  rawData.forEach(({ date, revenue }) => {
    const month = new Date(date).getMonth();
    months[month].revenue += revenue;
  });
  return months;
}

function getCustomChartData(
  rawData: { date: string, revenue: number }[],
  start: string,
  end: string
) {
  const startDate = new Date(start);
  const endDate = new Date(end);
 const days: { date: string; label: string; revenue: number }[] = [];
  for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
    days.push({
      date: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      revenue: 0
    });
  }
  rawData.forEach(({ date, revenue }) => {
    const idx = days.findIndex(d => d.date === date.slice(0, 10));
    if (idx !== -1) days[idx].revenue += revenue;
  });
  return days.map(d => ({ date: d.label, revenue: d.revenue }));
}




function downloadInventoryCostCSV(products: ProductType[], totalInventoryCost: number) {
  const headers = ['Product', 'Quantity', 'Unit Cost', 'Total Cost'];
  const rows = products.map(p => [
    `"${p.name}"`,
    p.quantity,
    (p.costPrice ?? 0).toFixed(2),
    ((p.costPrice ?? 0) * p.quantity).toFixed(2)
  ]);
  const totalRow = ['', '', 'Total', totalInventoryCost.toFixed(2)];
  const csvContent = [
    ['Total Inventory Cost:', '', '', totalInventoryCost.toFixed(2)].join(','),
    headers.join(','),
    ...rows.map(r => r.join(',')),
    totalRow.join(',')
  ].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'inventory_cost.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}




function downloadCOGSCSV(filteredSales: SaleType[], totalCostOfSold: number) {
  const headers = ['Product', 'Quantity', 'Unit Cost', 'Total COGS'];
  const rows: string[][] = [];

  filteredSales.forEach(sale => {
    sale.items.forEach(item => {
      const unitCost = item.product?.costPrice ?? item.CostPrice ?? 0;
const qty = item.quantity - (item.refundedQuantity || 0);
const total = unitCost * qty;
rows.push([
  `"${item.product?.name ?? ''}"`,
  qty.toString(),
  unitCost.toFixed(2),
  total.toFixed(2)
]);
    });
  });

  const totalRow = ['', '', 'Total', totalCostOfSold.toFixed(2)];
  const csvContent = [
    ['Total Cost of Goods Sold:', '', '', totalCostOfSold.toFixed(2)].join(','),
    headers.join(','),
    ...rows.map(r => r.join(',')),
    totalRow.join(',')
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'cogs_details.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}



function downloadSalesRevenueCSV(filteredSales: SaleType[], totalSalesRevenue: number) {
  const headers = ['Product', 'Quantity', 'Unit Price', 'Total Revenue'];
  const rows: string[][] = [];

 filteredSales.forEach(sale => {
  sale.items.forEach(item => {
  const qty = item.quantity - (item.refundedQuantity || 0);
  const revenue = item.lineTotal ?? ((item.product?.price ?? item.ProductPrice ?? 0) * qty);
  const unitPrice = qty > 0 ? revenue / qty : 0; // average price per unit
   rows.push([
      `"${item.product?.name ?? ''}"`,
      qty.toString(),
      unitPrice.toFixed(2),
      revenue.toFixed(2)
    ]);
  });
});

  const totalRow = ['', '', 'Total', totalSalesRevenue.toFixed(2)];
  const csvContent = [
    ['Total Sales Revenue:', '', '', totalSalesRevenue.toFixed(2)].join(','),
    headers.join(','),
    ...rows.map(r => r.join(',')),
    totalRow.join(',')
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'sales_revenue_details.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}



function downloadProfitCSV(filteredSales: Sale[], totalProfit: number) {
  const headers = ['Product', 'Quantity', 'Unit Price', 'Unit Cost', 'Revenue', 'COGS', 'Profit'];
  const rows: string[][] = [];

  filteredSales.forEach(sale => {
   sale.items.forEach(item => {
  const qty = item.quantity - (item.refundedQuantity || 0);
  const unitCost = item.product?.costPrice ?? item.CostPrice ?? 0;
  const revenue = item.lineTotal ?? ((item.product?.price ?? item.ProductPrice ?? 0) * qty);
  const cogs = unitCost * qty;
  const profit = revenue - cogs;
  const unitPrice = qty > 0 ? revenue / qty : 0; // average price per unit
  rows.push([
    `"${item.product?.name ?? ''}"`,
    qty.toString(),
    unitPrice.toFixed(2),
    unitCost.toFixed(2),
    revenue.toFixed(2),
    cogs.toFixed(2),
    profit.toFixed(2)
  ]);
});

  const totalRow = ['', '', '', '', '', 'Total', totalProfit.toFixed(2)];
  const csvContent = [
    ['Total Profit:', '', '', '', '', '', totalProfit.toFixed(2)].join(','),
    headers.join(','),
    ...rows.map(r => r.join(',')),
    totalRow.join(',')
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'profit_details.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

  )}
function downloadRevenueCSV(sales: Sale[], totalRevenue: number) {
  const headers = ['Sale ID', 'User', 'Product', 'Quantity', 'Unit Price', 'Total'];
  const rows: string[][] = [];

  sales.forEach(sale => {
    sale.items.forEach(item => {
      const unitPrice = item.product?.price ?? item.ProductPrice ?? 0;
      const quantity = item.quantity ?? 0;
      const total = unitPrice * quantity;
      rows.push([
        sale.id,
        sale.userUsername ?? '', // <-- Add user name here
        `"${item.product?.name ?? ''}"`,
        quantity.toString(),
        unitPrice.toFixed(2),
        total.toFixed(2)
      ]);
    });
  });


  const totalRow = ['', '', '', '', 'Total Revenue', totalRevenue.toFixed(2)];
  const csvContent = [
    ['Total Revenue:', '', '', '', '', totalRevenue.toFixed(2)].join(','),
    headers.join(','),
    ...rows.map(r => r.join(',')),
    totalRow.join(',')
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'revenue_details.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}





function downloadTransactionsCSV(transactions: TransactionType[], totalTransactions: number) {
  const headers = ['Transaction ID', 'User', 'Date', 'Amount'];
  const rows: string[][] = [];

  transactions.forEach(tx => {
    rows.push([
      tx.id,
      tx.userUsername ?? '', // or tx.user?.username
      new Date(tx.timestamp).toLocaleString(),
      (tx.amount ?? 0).toFixed(2)
    ]);
  });

  const totalRow = ['', '', 'Total Transactions', totalTransactions.toString()];
  const csvContent = [
    ['Total Transactions:', '', '', totalTransactions.toString()].join(','),
    headers.join(','),
    ...rows.map(r => r.join(',')),
    totalRow.join(',')
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'transactions.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}


function downloadAverageTransactionCSV(sales: Sale[], averageTransactionValue: number) {
  const headers = ['Transaction ID', 'User', 'Date', 'Total'];
  const rows: string[][] = [];

  sales.forEach(sale => {
    rows.push([
      sale.id,
      sale.userUsername ?? '', // or sale.user?.username
      new Date(sale.timestamp).toLocaleString(),
      (sale.totalAmount ?? 0).toFixed(2)
    ]);
  });

  const avgRow = ['', '', 'Average', averageTransactionValue.toFixed(2)];
  const csvContent = [
    ['Average per Transaction:', '', '', averageTransactionValue.toFixed(2)].join(','),
    headers.join(','),
    ...rows.map(r => r.join(',')),
    avgRow.join(',')
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'average_transaction.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}



function downloadDiscountsCSV(sales: Sale[], totalDiscounts: number) {
  const headers = ['Sale ID', 'User', 'Date', 'Discount'];
  const rows: string[][] = [];

  sales.forEach(sale => {
    rows.push([
      sale.id,
      sale.userUsername ?? '', // or sale.user?.username
      new Date(sale.timestamp).toLocaleString(),
      (sale.discount ?? 0).toFixed(2)
    ]);
  });

  const totalRow = ['', '', 'Total Discounts', totalDiscounts.toFixed(2)];
  const csvContent = [
    ['Total Discounts Given:', '', '', totalDiscounts.toFixed(2)].join(','),
    headers.join(','),
    ...rows.map(r => r.join(',')),
    totalRow.join(',')
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'discounts_given.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}



const productIcons = [
  <DevicePhoneMobileIcon className="w-6 h-6" />,
  <ComputerDesktopIcon className="w-6 h-6" />,
  <ShoppingBagIcon className="w-6 h-6" />,
  <UserGroupIcon className="w-6 h-6" />,
  <CakeIcon className="w-6 h-6" />,
];

type Sale = {
  id: string;
  timestamp: string;
  totalAmount: number;
  discount: number;
  userId: string;
  userUsername: string;
  items: {
    refundedQuantity: number;
    product: { id: string; name: string; price: number; costPrice?: number };
    quantity: number;
    CostPrice?: number;
    ProductPrice?: number;
    discount?: number;
    perItemDiscount?: number;
  }[];
  refunded?: boolean;
  originalSaleId?: string;
};




type TransactionType = {
  id: string;
  userUsername?: string; // or user?: { username: string }
  timestamp: string;
  amount?: number;
};



interface SalesFilter {
  dateRange?: 'today' | 'week' | 'month' | 'year' | 'all' | 'custom';
  startDate: string; // not optional
  endDate: string;   // not optional
  productName?: string;
  userName?: string;
  includeRefunded?: boolean;
}

const ReportsSection: React.FC = () => {
  
  const { getDetailedSalesByFilter, products } = useData();

  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [filter, setFilter] = useState<ReportFilter>({
    dateRange: 'today',
    productName: '',
    userName: '',
    startDate: '',
    endDate: '',
    
  });

  const backendFilter: SalesFilter = useMemo(() => {
    if (filter.dateRange === 'custom') {
      return {
            dateRange: 'all',
      startDate: customStartDate || "", // always a string
      endDate: customEndDate || "",     // always a string
        productName: filter.productName,
        userName: filter.userName,
        includeRefunded: false,
      };
    }
    return {
         dateRange: filter.dateRange,
    productName: filter.productName,
    userName: filter.userName,
    startDate: "", // always a string
    endDate: "",   // always a string
    includeRefunded: false,
    };
  }, [filter, customStartDate, customEndDate]);

  const filteredSales: Sale[] = useMemo(() => {
    return getDetailedSalesByFilter(backendFilter);
  }, [backendFilter, getDetailedSalesByFilter]);

// 1. Declare chartData FIRST
const chartData = useMemo(() => {
  const dailyData = new Map<string, { revenue: number; transactions: number }>();
  filteredSales.forEach((sale) => {
   const date = new Date(sale.timestamp).toISOString().slice(0, 10);
    if (!dailyData.has(date)) {
      dailyData.set(date, { revenue: 0, transactions: 0 });
    }
    const data = dailyData.get(date)!;
    data.revenue += sale.totalAmount;
    data.transactions += 1;
  });

  return Array.from(dailyData.entries())
    .sort(([a], [b]) => new Date(a).getTime() - new Date(b).getTime());
}, [filteredSales]);

// 2. Now use chartData in your helpers
const weekChartData = useMemo(() => {
  if (filter.dateRange !== "week") return [];
  return getWeekChartData(chartData.map(([date, data]) => ({ date, revenue: data.revenue })));
}, [chartData, filter.dateRange]);

const monthChartData = useMemo(() => {
  if (filter.dateRange !== "month") return [];
  return getMonthChartData(chartData.map(([date, data]) => ({ date, revenue: data.revenue })));
}, [chartData, filter.dateRange]);

const yearChartData = useMemo(() => {
  if (filter.dateRange !== "year") return [];
  return getYearChartData(chartData.map(([date, data]) => ({ date, revenue: data.revenue })));
}, [chartData, filter.dateRange]);


const customChartData = useMemo(() => {
  if (filter.dateRange !== "custom") return [];
  return getCustomChartData(
    chartData.map(([date, data]) => ({ date, revenue: data.revenue })),
    customStartDate || "",
    customEndDate || ""
  );
}, [chartData, filter.dateRange, customStartDate, customEndDate]);

  
  // Define the TopProduct type based on your product structure
interface TopProduct {
  name: string;
  quantity: number;
  revenue: number;
  // Add any other fields your product uses
}

// Define the ProductColor type based on your colorSets structure
interface ProductColor {
  base: string;
  text: string;
  border: string;
}
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [expandedProduct, setExpandedProduct] = useState<null | {
  index: number;
  product: TopProduct;
  color: ProductColor;
  icon: ReactNode;
}>(null);

function handleDownloadFullAuditCSV() {
  // 1. Summary Section
  const summaryRows = [
    ['Inventory Cost', `$${totalInventoryCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}`],
    ['COGS (Sold)', `$${totalCostOfSold.toLocaleString(undefined, { minimumFractionDigits: 2 })}`],
    ['Sales Revenue', `$${totalSalesRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`],
    ['Total Profit', `$${totalProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })}`],
    ['Total Revenue', `$${reportStats.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`],
    ['Transactions', reportStats.totalTransactions],
    ['Avg Transaction', `$${reportStats.averageTransactionValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`],
    ['Total Discounts', `$${reportStats.totalDiscounts.toLocaleString(undefined, { minimumFractionDigits: 2 })}`],
  ];

  // 2. Daily Revenue Trend
  const dailyTrendRows = [
    [],
    ['Daily Revenue Trend'],
    ['Date', 'Revenue'],
    ...chartData.map(([date, data]) => [
      date,
      `$${data.revenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
    ])
  ];

  // 3. Top Performing Products
  const topProductsRows = [
    [],
    ['Top Performing Products'],
    ['Product', 'Quantity Sold', 'Revenue'],
    ...reportStats.topProducts.map(product => [
      product.name,
      product.quantity,
      `$${product.revenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
    ])
  ];

  // 4. (Optional) Full Sales Detail
   const salesDetailRows = [
    [],
     ['Full Sales Detail'],
     ['Date & Time', 'User', 'Action', 'Product', 'Quantity', 'Cost Price', 'Sold Price', 'Discount', 'Profit', 'Revenue'],
     ...filteredSales.flatMap(sale =>
       sale.items.map(item => {
         const date = `${new Date(sale.timestamp).toLocaleDateString()} ${new Date(sale.timestamp).toLocaleTimeString()}`;
         const user = sale.userUsername;
         const action = sale.refunded ? 'Refunded' : sale.originalSaleId ? 'Exchange' : 'Sale';
       const product = item.product.name;
         const quantity = item.quantity;
         const costPrice = item.product.costPrice ?? item.CostPrice ?? 0;
         const soldPrice = item.product.price ?? item.ProductPrice ?? 0;
         const discount = item.discount ?? item.perItemDiscount ?? 0;
         const profit = ((soldPrice - discount - costPrice) * quantity).toFixed(2);
        const revenue = ((soldPrice - discount) * quantity).toFixed(2);
         return [
           date, user, action, product, quantity, costPrice, soldPrice, discount, profit, revenue
         ];
      })
    )
   ];

  // Combine all sections
  const csvRows = [
    ['Dashboard Summary'],
    ...summaryRows,
    ...dailyTrendRows,
    ...topProductsRows,
     ...salesDetailRows, // Uncomment if you want full sales detail
  ];

  // Convert to CSV
  const csv = csvRows.map(r =>
    r.map(field => `"${String(field).replace(/"/g, '""')}"`).join(',')
  ).join('\n');

  // Download
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'dashboard-audit-report.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}


  



  const totalInventoryCost = useMemo(() =>
    products.reduce(
      (sum, p) => sum + ((p.costPrice ?? 0) * p.quantity),
      0
    ),
    [products]
  );

const totalCostOfSold = useMemo(() =>
  filteredSales.reduce((sum, sale) =>
    sum + sale.items.reduce((itemSum, item) => {
      const qty = item.quantity - (item.refundedQuantity || 0);
      return itemSum + ((item.product?.costPrice ?? item.CostPrice ?? 0) * qty);
    }, 0), 0),
  [filteredSales]
);

const totalSalesRevenue = useMemo(() =>
  filteredSales.reduce((sum, sale) =>
    sum + sale.items.reduce((itemSum, item) => {
      // Use lineTotal if available, else fallback
      return itemSum + (item.lineTotal ?? ((item.product?.price ?? item.ProductPrice ?? 0) * (item.quantity - (item.refundedQuantity || 0))));
    }, 0), 0),
  [filteredSales]
);


const totalProfit = useMemo(() =>
  filteredSales.reduce((sum, sale) =>
    sum + sale.items.reduce((itemSum, item) => {
      const cost = item.product?.costPrice ?? item.CostPrice ?? 0;
      const qty = item.quantity - (item.refundedQuantity || 0);
      // Use lineTotal if available, else fallback
      return itemSum + ((item.lineTotal ?? ((item.product?.price ?? item.ProductPrice ?? 0) * qty)) - (cost * qty));
    }, 0), 0),
  [filteredSales]
);

  const reportStats = useMemo(() => {
    const totalRevenue = filteredSales.reduce((sum, sale) => sum + sale.totalAmount, 0);
    const totalDiscounts = filteredSales.reduce((sum, sale) => sum + sale.discount, 0);
    const totalTransactions = filteredSales.length;
    const averageTransactionValue = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;

    const productStats = new Map<string, { name: string; quantity: number; revenue: number }>();
    filteredSales.forEach((sale) => {
      sale.items.forEach((item) => {
        const productId = item.product.id;
        if (!productStats.has(productId)) {
          productStats.set(productId, {
            name: item.product.name,
            quantity: 0,
            revenue: 0
          });
        }
        const stat = productStats.get(productId)!;
        const qty = item.quantity - (item.refundedQuantity || 0);
stat.quantity += qty;
stat.revenue += item.lineTotal ?? (item.product.price * qty);
      });
    });

    const topProducts = Array.from(productStats.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    const userStats = new Map<string, { username: string; transactions: number; revenue: number }>();
    filteredSales.forEach((sale) => {
      if (!userStats.has(sale.userId)) {
        userStats.set(sale.userId, {
          username: sale.userUsername,
          transactions: 0,
          revenue: 0
        });
      }
      const stat = userStats.get(sale.userId)!;
      stat.transactions += 1;
      stat.revenue += sale.totalAmount;
    });

    const topUsers = Array.from(userStats.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    return {
      totalRevenue,
      totalDiscounts,
      totalTransactions,
      averageTransactionValue,
      topProducts,
      topUsers
    };
  }, [filteredSales]);

 

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const maxRevenue = chartData.length
    ? Math.max(...chartData.map(([, d]) => d.revenue))
    : 1;
 

const renderDetailModal = () => {
  if (!showDetailModal || !selectedCard) return null;

  let title = '';
  let content: React.ReactNode = null;

  switch (selectedCard) {
   case 'inventoryCost':
  title = 'Inventory Cost Details';
  content = (
    <div className="relative bg-white rounded-2xl shadow-xl border-0 max-w-2xl mx-auto overflow-hidden">
      {/* Blue accent bar on the left */}
      <div className="absolute left-0 top-0 h-full w-2 bg-blue-400 rounded-l-2xl" />

      {/* Summary Card */}
     <div className="px-8 py-6 border-b border-blue-100 flex items-center justify-between bg-blue-50">
  <span className="text-lg text-blue-800 font-semibold">Total Inventory Cost:</span>
  <div className="flex items-center gap-2">
    <span className="text-4xl font-extrabold text-blue-600">
      {totalInventoryCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}
    </span>
   <button
  onClick={() => downloadInventoryCostCSV(products, totalInventoryCost)}

      className="ml-2 p-2 rounded-full hover:bg-blue-200 transition"
      title="Download CSV"
    >
      <ArrowDownToLine className="w-6 h-6 text-blue-700" />
    </button>
  </div>
</div>

      {/* List Header */}
      <div className="grid grid-cols-3 px-8 py-4 border-b border-blue-100 bg-blue-100 font-bold text-blue-900 text-lg">
        <span>Product</span>
        <span className="text-center">Quantity</span>
        <span className="text-right">Cost (Qty × Unit)</span>
      </div>

      {/* List Items */}
      <div className="max-h-64 overflow-y-auto">
        {products.map((p) => (
          <div
            key={p.id}
            className="grid grid-cols-3 px-8 py-4 border-b border-blue-50 bg-white hover:bg-blue-50 transition"
          >
            <span className="text-blue-900 text-lg font-semibold">{p.name}</span>
            <span className="text-blue-700 text-2xl font-extrabold text-center">{p.quantity}</span>
            <span className="text-blue-800 text-xl font-bold text-right">
              {((p.costPrice ?? 0) * p.quantity).toFixed(2)}{" "}
              <span className="text-base text-blue-500 font-normal">
                ({p.quantity} × {p.costPrice ?? 0})
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
  break;

      
 case 'cogs':
  title = 'COGS (Sold) Details';
  content = (
    <div className="relative bg-white rounded-2xl shadow-xl border-0 max-w-2xl mx-auto overflow-hidden"
         style={{
           boxShadow: "0 8px 32px 0 rgba(255, 193, 7, 0.10)",
         }}>
      {/* Yellow accent bar on the left */}
      <div className="absolute left-0 top-0 h-full w-2 bg-yellow-400 rounded-l-2xl" />

      {/* Summary Card */}
     <div className="px-8 py-6 border-b border-yellow-100 flex items-center justify-between bg-yellow-50">
  <span className="text-lg text-yellow-800 font-semibold">Total Cost of Goods Sold:</span>
  <div className="flex items-center gap-2">
    <span className="text-4xl font-extrabold" style={{ color: "#b8860b" }}>
      {totalCostOfSold.toLocaleString(undefined, { minimumFractionDigits: 2 })}
    </span>
    <button
      onClick={() => downloadCOGSCSV(filteredSales, totalCostOfSold)}
      className="ml-2 p-2 rounded-full hover:bg-yellow-200 transition"
      title="Download CSV"
    >
      <ArrowDownToLine className="w-6 h-6 text-yellow-700" />
    </button>
  </div>
</div>

      {/* List Header */}
      <div className="grid grid-cols-3 px-8 py-4 border-b border-yellow-100 bg-yellow-100 font-bold text-yellow-900 text-lg">
        <span>Product</span>
        <span className="text-center">Quantity</span>
        <span className="text-right">COGS (Unit × Qty)</span>
      </div>

      {/* List Items */}
      <div className="max-h-64 overflow-y-auto">
        {filteredSales.flatMap(sale =>
          sale.items.map((item, idx) => {
            const unitCost = item.product?.costPrice ?? item.CostPrice ?? 0;
            const qty = item.quantity - (item.refundedQuantity || 0);
const total = unitCost * qty;
            return (
              <div
                key={sale.id + '-' + idx}
                className="grid grid-cols-3 px-8 py-4 border-b border-yellow-50 bg-white hover:bg-yellow-50 transition"
              >
                <span className="text-yellow-900 text-lg font-semibold">{item.product.name}</span>
                <span className="text-yellow-900 text-2xl font-extrabold text-center">{item.quantity}</span>
                <span className="text-yellow-800 text-xl font-bold text-right">
                  {total} <span className="text-base text-yellow-700 font-normal">({unitCost} × {item.quantity})</span>
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
  break;

   case 'salesRevenue':
  title = 'Sales Revenue Details';
  content = (
    <div className="relative bg-white rounded-2xl shadow-xl border-0 max-w-2xl mx-auto overflow-hidden">
      {/* Green accent bar on the left */}
      <div className="absolute left-0 top-0 h-full w-2 bg-green-400 rounded-l-2xl" />

      {/* Summary Card */}
    <div className="px-8 py-6 border-b border-green-100 flex items-center justify-between bg-green-50">
  <span className="text-lg text-green-800 font-semibold">Total Sales Revenue:</span>
  <div className="flex items-center gap-2">
    <span className="text-4xl font-extrabold text-green-600">
      {totalSalesRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
    </span>
    <button
      onClick={() => downloadSalesRevenueCSV(filteredSales, totalSalesRevenue)}
      className="ml-2 p-2 rounded-full hover:bg-green-200 transition"
      title="Download CSV"
    >
      <ArrowDownToLine className="w-6 h-6 text-green-700" />
    </button>
  </div>
</div>
      {/* List Header */}
      <div className="grid grid-cols-3 px-8 py-4 border-b border-green-100 bg-green-100 font-bold text-green-900 text-lg">
        <span>Product</span>
        <span className="text-center">Quantity</span>
        <span className="text-right">Revenue (Qty × Price)</span>
      </div>

      {/* List Items */}
      <div className="max-h-64 overflow-y-auto">
        {filteredSales.flatMap(sale =>
          sale.items.map((item, idx) => {
            const price = item.product?.price ?? item.ProductPrice ?? 0;
            const discount = item.discount ?? item.perItemDiscount ?? 0;
            return (
              <div
                key={sale.id + '-' + idx}
                className="grid grid-cols-3 px-8 py-4 border-b border-green-50 bg-white hover:bg-green-50 transition"
              >
                <span className="text-green-900 text-lg font-semibold">{item.product.name}</span>
                <span className="text-green-700 text-2xl font-extrabold text-center">{item.quantity}</span>
                <span className="text-green-800 text-xl font-bold text-right">
                  {((price - discount) * item.quantity).toFixed(2)}{" "}
                  <span className="text-base text-green-500 font-normal">
                    ({item.quantity} × {price - discount})
                  </span>
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
  break;


    case 'profit':
  title = 'Total Profit Details';
  content = (
    <div className="relative bg-white rounded-2xl shadow-xl border-0 max-w-2xl mx-auto overflow-hidden">
      {/* Purple accent bar on the left */}
      <div className="absolute left-0 top-0 h-full w-2 bg-fuchsia-400 rounded-l-2xl" />

      {/* Summary Card */}
     <div className="px-8 py-6 border-b border-fuchsia-100 flex items-center justify-between bg-fuchsia-50">
  <span className="text-lg text-fuchsia-800 font-semibold">Total Profit:</span>
  <div className="flex items-center gap-2">
    <span className="text-4xl font-extrabold text-fuchsia-600">
      {totalProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
    </span>
    <button
      onClick={() => downloadProfitCSV(filteredSales, totalProfit)}
      className="ml-2 p-2 rounded-full hover:bg-fuchsia-200 transition"
      title="Download CSV"
    >
      <ArrowDownToLine className="w-6 h-6 text-fuchsia-700" />
    </button>
  </div>
</div>

      {/* List Header */}
      <div className="grid grid-cols-3 px-8 py-4 border-b border-fuchsia-100 bg-fuchsia-100 font-bold text-fuchsia-900 text-lg">
        <span>Product</span>
        <span className="text-center">Quantity</span>
        <span className="text-right">Profit (Qty × Unit)</span>
      </div>

      {/* List Items */}
      <div className="max-h-64 overflow-y-auto">
        {filteredSales.flatMap(sale =>
          sale.items.map((item, idx) => {
            const price = item.product?.price ?? item.ProductPrice ?? 0;
            const cost = item.product?.costPrice ?? item.CostPrice ?? 0;
            const discount = item.discount ?? item.perItemDiscount ?? 0;
            return (
              <div
                key={sale.id + '-' + idx}
                className="grid grid-cols-3 px-8 py-4 border-b border-fuchsia-50 bg-white hover:bg-fuchsia-50 transition"
              >
                <span className="text-fuchsia-900 text-lg font-semibold">{item.product.name}</span>
                <span className="text-fuchsia-700 text-2xl font-extrabold text-center">{item.quantity}</span>
                <span className="text-fuchsia-800 text-xl font-bold text-right">
                  {((price - discount - cost) * item.quantity).toFixed(2)}{" "}
                  <span className="text-base text-fuchsia-500 font-normal">
                    ({item.quantity} × {price - discount - cost})
                  </span>
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
  break;

     case 'revenue':
  title = 'Revenue Details';
  content = (
    <div className="relative bg-white rounded-2xl shadow-xl border-0 max-w-2xl mx-auto overflow-hidden">
      {/* Green accent bar on the left */}
      <div className="absolute left-0 top-0 h-full w-2 bg-green-400 rounded-l-2xl" />

      {/* Summary Card */}
      <div className="px-8 py-6 border-b border-green-100 flex items-center justify-between bg-green-50">
  <span className="text-lg text-green-800 font-semibold">Total Revenue</span>
  <div className="flex items-center gap-2">
    <span className="text-4xl font-extrabold text-green-600">
      {reportStats.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
    </span>
    <button
      
  onClick={() => downloadRevenueCSV(filteredSales, reportStats.totalRevenue)}

      className="ml-2 p-2 rounded-full hover:bg-green-200 transition"
      title="Download CSV"
    >
      <ArrowDownToLine className="w-6 h-6 text-green-700" />
    </button>
  </div>
</div>

      {/* List Header */}
      <div className="grid grid-cols-3 px-8 py-4 border-b border-green-100 bg-green-100 font-bold text-green-900 text-lg">
        <span>Sale #</span>
        <span className="text-center">User</span>
        <span className="text-right">Amount</span>
      </div>

      {/* List Items */}
      <div className="max-h-64 overflow-y-auto">
        {filteredSales.slice(0, 10).map((sale) => (
          <div
            key={sale.id}
            className="grid grid-cols-3 px-8 py-4 border-b border-green-50 bg-white hover:bg-green-50 transition"
          >
            <span className="text-green-900 text-lg font-semibold">#{sale.id.slice(-6)}</span>
            <span className="text-green-700 text-lg text-center">{sale.userUsername}</span>
            <span className="text-green-800 text-xl font-bold text-right">
              {sale.totalAmount.toFixed(2)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
  break;

     case 'transactions':
  title = 'Transaction Details';
  content = (
    <div className="relative bg-white rounded-2xl shadow-xl border-0 max-w-2xl mx-auto overflow-hidden">
      {/* Cyan accent bar on the left */}
      <div className="absolute left-0 top-0 h-full w-2 bg-cyan-400 rounded-l-2xl" />

      {/* Summary Card */}
      <div className="px-8 py-6 border-b border-cyan-100 flex items-center justify-between bg-cyan-50">
  <span className="text-lg text-cyan-800 font-semibold">Total Transactions</span>
  <div className="flex items-center gap-2">
    <span className="text-4xl font-extrabold text-cyan-600">
      {reportStats.totalTransactions}
    </span>
    <button
     onClick={() => downloadTransactionsCSV(filteredSales, reportStats.totalTransactions)}
      className="ml-2 p-2 rounded-full hover:bg-cyan-200 transition"
      title="Download CSV"
    >
      <ArrowDownToLine className="w-6 h-6 text-cyan-700" />
    </button>
  </div>
</div>
      {/* List Header */}
      <div className="grid grid-cols-3 px-8 py-4 border-b border-cyan-100 bg-cyan-100 font-bold text-cyan-900 text-lg">
        <span>Sale #</span>
        <span className="text-center">User</span>
        <span className="text-right">Amount</span>
      </div>

      {/* List Items */}
      <div className="max-h-64 overflow-y-auto">
        {filteredSales.slice(0, 15).map((sale) => (
          <div
            key={sale.id}
            className="grid grid-cols-3 px-8 py-4 border-b border-cyan-50 bg-white hover:bg-cyan-50 transition"
          >
            <span className="text-cyan-900 text-lg font-semibold">#{sale.id.slice(-6)}</span>
            <span className="text-cyan-700 text-lg text-center">
              {new Date(sale.timestamp).toLocaleDateString()}<br />{sale.userUsername}
            </span>
            <span className="text-cyan-800 text-xl font-bold text-right">
              {sale.totalAmount.toFixed(2)}
              <span className="block text-xs text-cyan-500 font-normal">{sale.items.length} items</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
  break;

case 'average transaction':
  title = 'Average Transaction';
  content = (
    <div className="relative bg-white rounded-2xl shadow-xl border-0 max-w-2xl mx-auto overflow-hidden">
      {/* Purple accent bar on the left */}
      <div className="absolute left-0 top-0 h-full w-2 bg-fuchsia-400 rounded-l-2xl" />

      {/* Summary Card */}
      <div className="px-8 py-6 border-b border-fuchsia-100 flex items-center justify-between bg-fuchsia-50">
  <span className="text-lg text-fuchsia-800 font-semibold">Average per Transaction</span>
  <div className="flex items-center gap-2">
    <span className="text-4xl font-extrabold text-fuchsia-600">
      {Number.isFinite(reportStats.averageTransactionValue)
        ? reportStats.averageTransactionValue.toLocaleString(undefined, { minimumFractionDigits: 2 })
        : '0.00'}
    </span>
    <button
      onClick={() => downloadAverageTransactionCSV(filteredSales, reportStats.averageTransactionValue)}
      className="ml-2 p-2 rounded-full hover:bg-fuchsia-200 transition"
      title="Download CSV"
    >
      <ArrowDownToLine className="w-6 h-6 text-fuchsia-700" />
    </button>
  </div>
</div>

      {/* List Header */}
      <div className="grid grid-cols-3 px-8 py-4 border-b border-fuchsia-100 bg-fuchsia-100 font-bold text-fuchsia-900 text-lg">
        <span>Sale #</span>
        <span className="text-center">User</span>
        <span className="text-right">Amount</span>
      </div>

      {/* List Items */}
      <div className="max-h-64 overflow-y-auto">
        {filteredSales.slice(0, 10).map((sale) => (
          <div
            key={sale.id}
            className="grid grid-cols-3 px-8 py-4 border-b border-fuchsia-50 bg-white hover:bg-fuchsia-50 transition"
          >
            <span className="text-fuchsia-900 text-lg font-semibold">#{sale.id.slice(-6)}</span>
            <span className="text-fuchsia-700 text-lg text-center">{sale.userUsername}</span>
            <span className="text-fuchsia-800 text-xl font-bold text-right">
              {sale.totalAmount.toFixed(2)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
  break;
  
  
  case 'discounts':
  title = 'Discount Details';
  content = (
    <div className="relative bg-white rounded-2xl shadow-xl border-0 max-w-2xl mx-auto overflow-hidden">
      {/* Orange accent bar on the left */}
      <div className="absolute left-0 top-0 h-full w-2 bg-orange-400 rounded-l-2xl" />

      {/* Summary Card */}
     <div className="px-8 py-6 border-b border-orange-100 flex items-center justify-between bg-orange-50">
  <span className="text-lg text-orange-800 font-semibold">Total Discounts Given</span>
  <div className="flex items-center gap-2">
    <span className="text-4xl font-extrabold text-orange-600">
      {reportStats.totalDiscounts.toLocaleString(undefined, { minimumFractionDigits: 2 })}
    </span>
    <button
      onClick={() => downloadDiscountsCSV(filteredSales, reportStats.totalDiscounts)}
      className="ml-2 p-2 rounded-full hover:bg-orange-200 transition"
      title="Download CSV"
    >
      <ArrowDownToLine className="w-6 h-6 text-orange-700" />
    </button>
  </div>
</div>

      {/* List Header */}
      <div className="grid grid-cols-3 px-8 py-4 border-b border-orange-100 bg-orange-100 font-bold text-orange-900 text-lg">
        <span>Sale #</span>
        <span className="text-center">User</span>
        <span className="text-right">Discount / Final</span>
      </div>

      {/* List Items */}
      <div className="max-h-64 overflow-y-auto">
        {filteredSales.filter((sale) => sale.discount > 0).map((sale) => (
          <div
            key={sale.id}
            className="grid grid-cols-3 px-8 py-4 border-b border-orange-50 bg-white hover:bg-orange-50 transition"
          >
            <span className="text-orange-900 text-lg font-semibold">#{sale.id.slice(-6)}</span>
            <span className="text-orange-700 text-lg text-center">
              {new Date(sale.timestamp).toLocaleDateString()}<br />{sale.userUsername}
            </span>
            <span className="text-orange-800 text-xl font-bold text-right">
              -{sale.discount.toFixed(2)}
              <span className="block text-xs text-orange-500 font-normal">
                Final: {sale.totalAmount.toFixed(2)}
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
  break;


    default:
      title = 'Details';
      content = <div>No details available.</div>;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button
            onClick={() => setShowDetailModal(false)}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            ×
          </button>
        </div>
        <div className="p-6">
          {content}
        </div>
      </div>
    </div>
  );
};


const handleCardClick = (cardType: string) => {
  setSelectedCard(cardType);
  setShowDetailModal(true);
};


  const handleClearFilters = () => {
    setFilter({
      dateRange: 'today',
      productName: '',
      userName: '',
      startDate: '',
      endDate: '',
    });
    setCustomStartDate('');
    setCustomEndDate('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-center space-y-4 sm:space-y-0">
<span  className="text-2xl font-extrabold text-indigo-700 tracking-tight">Reports & Analytics</span>
  <button
    onClick={handleDownloadFullAuditCSV}
    className="px-6 py-2 rounded-xl bg-gradient-to-r from-indigo-400 to-blue-400 text-white font-semibold shadow hover:from-indigo-500 hover:to-blue-500 transition"
  >
    Download Full Audit Report
  </button>
</div>

      

   <div className="w-full bg-gradient-to-b from-[#e0e7ff] via-[#f8fafc] to-[#f8fafc] pb-8">
  <div className="max-w-9xl mx-auto px-4">
    <div className="flex justify-center mt-6">
      <div className="w-full bg-white/70 backdrop-blur-lg rounded-2xl shadow-2xl border border-indigo-100 px-8 py-6 flex flex-col md:flex-row md:items-end gap-4">
        {/* Date Range */}
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs font-semibold text-indigo-500 mb-1 tracking-wider">Date Range</label>
          <div className="relative">
            <select
              value={filter.dateRange}
              onChange={e => {
                const value = e.target.value as ReportFilter['dateRange'];
                setFilter(prev => ({
                  ...prev,
                  dateRange: value,
                  ...(value !== 'custom' ? { startDate: '', endDate: '' } : {})
                }));
                if (value !== 'custom') {
                  setCustomStartDate('');
                  setCustomEndDate('');
                }
              }}
              className="
                w-full rounded-xl border-2 border-indigo-200 bg-white/80 px-4 py-3 text-indigo-700 font-bold text-base
                shadow focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 transition
                hover:border-indigo-400 cursor-pointer appearance-none
              "
            >
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="year">This Year</option>
              <option value="custom">Custom</option>
            </select>
            {/* Custom arrow */}
            <div className="pointer-events-none absolute inset-y-0 right-4 flex items-center">
              <svg className="w-5 h-5 text-indigo-300" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>
        </div>
        {/* Custom Date Inputs */}
        {filter.dateRange === 'custom' && (
          <div className="flex-1 flex gap-2 min-w-[220px]">
            <input
              type="date"
              value={customStartDate}
              onChange={e => {
                setCustomStartDate(e.target.value);
                setFilter(prev => ({ ...prev, startDate: e.target.value }));
              }}
              className="w-1/2 rounded-xl border-2 border-indigo-200 bg-white/80 px-4 py-3 text-indigo-700 font-bold text-base focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 transition"
              placeholder="Start date"
              max={customEndDate || undefined}
            />
            <input
              type="date"
              value={customEndDate}
              onChange={e => {
                setCustomEndDate(e.target.value);
                setFilter(prev => ({ ...prev, endDate: e.target.value }));
              }}
              className="w-1/2 rounded-xl border-2 border-indigo-200 bg-white/80 px-4 py-3 text-indigo-700 font-bold text-base focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 transition"
              placeholder="End date"
              min={customStartDate || undefined}
            />
          </div>
        )}
        {/* Product Name */}
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs font-semibold text-indigo-500 mb-1 tracking-wider">Product Name</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-300" />
            <input
              type="text"
              value={filter.productName}
              onChange={e => setFilter({ ...filter, productName: e.target.value })}
              className="w-full rounded-xl border-2 border-indigo-200 bg-white/80 pl-10 pr-4 py-3 text-indigo-700 font-bold text-base focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 transition"
              placeholder="Search products..."
            />
          </div>
        </div>
        {/* User Name */}
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs font-semibold text-indigo-500 mb-1 tracking-wider">User Name</label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-300" />
            <input
              type="text"
              value={filter.userName}
              onChange={e => setFilter({ ...filter, userName: e.target.value })}
              className="w-full rounded-xl border-2 border-indigo-200 bg-white/80 pl-10 pr-4 py-3 text-indigo-700 font-bold text-base focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 transition"
              placeholder="Search users..."
            />
          </div>
        </div>
        {/* Clear Filters Button */}
        <button
          onClick={handleClearFilters}
          className="rounded-xl px-6 py-3 bg-gradient-to-r from-indigo-400 to-blue-400 text-white font-semibold shadow hover:from-indigo-500 hover:to-blue-500 transition min-w-[120px]"
        >
          Clear Filters
        </button>
      </div>
    </div>
    </div>
    


    

    <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mt-8">
  <div
    onClick={() => handleCardClick('inventoryCost')}
    className="relative group cursor-pointer bg-white rounded-2xl shadow-lg border-l-8 border-blue-400 p-6 flex flex-col items-start justify-between hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 min-h-[140px]"
  >
    <div className="absolute right-4 top-4 opacity-10 group-hover:opacity-20 transition">
      <DollarSign className="w-12 h-12 text-blue-400" />
    </div>
    <div className="w-full min-w-0">
      <p className="text-2xl md:text-3xl lg:text-4xl font-extrabold text-blue-700 tracking-tight mb-1 w-full truncate">
        {totalInventoryCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}
      </p>
      <p className="text-xs font-semibold text-blue-400 uppercase tracking-wider">Inventory Cost</p>
    </div>
    <div className="mt-4 flex items-center gap-2">
      <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
      <span className="text-xs text-blue-500 font-medium">Click for details</span>
    </div>
  </div>
  <div
    onClick={() => handleCardClick('cogs')}
    className="relative group cursor-pointer bg-white rounded-2xl shadow-lg border-l-8 border-yellow-400 p-6 flex flex-col items-start justify-between hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 min-h-[140px]"
  >
    <div className="absolute right-4 top-4 opacity-10 group-hover:opacity-20 transition">
      <Package className="w-12 h-12 text-yellow-400" />
    </div>
    <div className="w-full min-w-0">
      <p className="text-2xl md:text-3xl lg:text-4xl font-extrabold text-yellow-700 tracking-tight mb-1 w-full truncate">
        {totalCostOfSold.toLocaleString(undefined, { minimumFractionDigits: 2 })}
      </p>
      <p className="text-xs font-semibold text-yellow-400 uppercase tracking-wider">COGS (Sold)</p>
    </div>
    <div className="mt-4 flex items-center gap-2">
      <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
      <span className="text-xs text-yellow-500 font-medium">Click for details</span>
    </div>
  </div>
  <div
    onClick={() => handleCardClick('salesRevenue')}
    className="relative group cursor-pointer bg-white rounded-2xl shadow-lg border-l-8 border-green-400 p-6 flex flex-col items-start justify-between hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 min-h-[140px]"
  >
    <div className="absolute right-4 top-4 opacity-10 group-hover:opacity-20 transition">
      <TrendingUp className="w-12 h-12 text-green-400" />
    </div>
    <div className="w-full min-w-0">
      <p className="text-2xl md:text-3xl lg:text-4xl font-extrabold text-green-700 tracking-tight mb-1 w-full truncate">
  {totalSalesRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
</p>
      <p className="text-xs font-semibold text-green-400 uppercase tracking-wider">Sales Revenue</p>
    </div>
    <div className="mt-4 flex items-center gap-2">
      <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
      <span className="text-xs text-green-500 font-medium">Click for details</span>
    </div>
  </div>
  <div
    onClick={() => handleCardClick('profit')}
    className="relative group cursor-pointer bg-white rounded-2xl shadow-lg border-l-8 border-purple-400 p-6 flex flex-col items-start justify-between hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 min-h-[140px]"
  >
    <div className="absolute right-4 top-4 opacity-10 group-hover:opacity-20 transition">
      <TrendingUp className="w-12 h-12 text-purple-400" />
    </div>
     <div className="w-full min-w-0">
     <p className="text-4xl font-extrabold text-purple-700 tracking-tight mb-1 truncate">
        {totalProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
      </p>
      <p className="text-xs font-semibold text-purple-400 uppercase tracking-wider">Total Profit</p>
    </div>
    <div className="mt-4 flex items-center gap-2">
      <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
      <span className="text-xs text-purple-500 font-medium">Click for details</span>
    </div>
  </div>
  <div
    onClick={() => handleCardClick('revenue')}
    className="relative group cursor-pointer bg-white rounded-2xl shadow-lg border-l-8 border-green-400 p-6 flex flex-col items-start justify-between hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 min-h-[140px]"
  >
    <div className="absolute right-4 top-4 opacity-10 group-hover:opacity-20 transition">
      <BarChart3 className="w-12 h-12 text-green-400" />
    </div>
    <div className="w-full min-w-0">
     <p className="text-4xl font-extrabold text-green-700 tracking-tight mb-1 truncate">
        {reportStats.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
      </p>
      <p className="text-xs font-semibold text-green-400 uppercase tracking-wider">Total Revenue</p>
    </div>
    <div className="mt-4 flex items-center gap-2">
      <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
      <span className="text-xs text-green-500 font-medium">Click for breakdown</span>
    </div>
  </div>
  <div
    onClick={() => handleCardClick('transactions')}
    className="relative group cursor-pointer bg-white rounded-2xl shadow-lg border-l-8 border-cyan-400 p-6 flex flex-col items-start justify-between hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 min-h-[140px]"
  >
    <div className="absolute right-4 top-4 opacity-10 group-hover:opacity-20 transition">
      <Repeat2 className="w-12 h-12 text-cyan-400" />
    </div>
    <div className="w-full min-w-0">
     <p className="text-4xl font-extrabold text-cyan-700 tracking-tight mb-1 truncate">
        {reportStats.totalTransactions}
      </p>
      <p className="text-xs font-semibold text-cyan-400 uppercase tracking-wider">Transactions</p>
    </div>
    <div className="mt-4 flex items-center gap-2">
      <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
      <span className="text-xs text-cyan-500 font-medium">View all transactions</span>
    </div>
  </div>
  <div
    onClick={() => handleCardClick('average transaction')}
    className="relative group cursor-pointer bg-white rounded-2xl shadow-lg border-l-8 border-fuchsia-400 p-6 flex flex-col items-start justify-between hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 min-h-[140px]"
  >
    <div className="absolute right-4 top-4 opacity-10 group-hover:opacity-20 transition">
      <BarChartHorizontal className="w-12 h-12 text-fuchsia-400" />
    </div>
    <div className="w-full min-w-0">
     <p className="text-4xl font-extrabold text-fuchsia-700 tracking-tight mb-1 truncate">
        {reportStats.averageTransactionValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
      </p>
      <p className="text-xs font-semibold text-fuchsia-400 uppercase tracking-wider">Avg sale</p>
    </div>
    <div className="mt-4 flex items-center gap-2">
      <span className="w-2 h-2 rounded-full bg-fuchsia-400 animate-pulse" />
      <span className="text-xs text-fuchsia-500 font-medium">Average sale value</span>
    </div>
  </div>
  <div
    onClick={() => handleCardClick('discounts')}
    className="relative group cursor-pointer bg-white rounded-2xl shadow-lg border-l-8 border-orange-400 p-6 flex flex-col items-start justify-between hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 min-h-[140px]"
  >
    <div className="absolute right-4 top-4 opacity-10 group-hover:opacity-20 transition">
      <Percent className="w-12 h-12 text-orange-400" />
    </div>
    <div className="w-full min-w-0">
     <p className="text-4xl font-extrabold text-orange-700 tracking-tight mb-1 truncate">
        {reportStats.totalDiscounts.toLocaleString(undefined, { minimumFractionDigits: 2 })}
      </p>
      <p className="text-xs font-semibold text-orange-400 uppercase tracking-wider">Total Discounts</p>
    </div>
    <div className="mt-4 flex items-center gap-2">
      <span className="w-2 h-2 rounded-full bg-orange-400 animate-pulse" />
      <span className="text-xs text-orange-500 font-medium">Discounts given</span>
    </div>
  </div>
</div>



  
    <div className="max-w-6xl mx-auto flex flex-col gap-8 mt-8">
  {/* Main Row: Daily Revenue Trend + Top Products */}
  <div className="flex flex-col lg:flex-row gap-8">
    {/* Daily Revenue Trend */}
<div className="flex-1 bg-gradient-to-br from-white via-blue-50 to-teal-50 rounded-2xl shadow-lg border border-teal-100 p-8 flex flex-col">
  <h3 className="text-2xl font-bold text-gray-900 mb-8">Daily Revenue Trend</h3>
  <div className="flex gap-2 mb-6">
    <button
      onClick={() => setFilter(f => ({ ...f, dateRange: 'week' }))}
      className={`px-4 py-2 rounded-full font-semibold ${
        filter.dateRange === 'week'
          ? "bg-gradient-to-r from-cyan-400 to-lime-400 text-[#10182a]"
          : "bg-white text-gray-700 border border-cyan-200"
      }`}
    >
      Week
    </button>
    <button
      onClick={() => setFilter(f => ({ ...f, dateRange: 'month' }))}
      className={`px-4 py-2 rounded-full font-semibold ${
        filter.dateRange === 'month'
          ? "bg-gradient-to-r from-cyan-400 to-lime-400 text-[#10182a]"
          : "bg-white text-gray-700 border border-cyan-200"
      }`}
    >
      Month
    </button>
    <button
      onClick={() => setFilter(f => ({ ...f, dateRange: 'year' }))}
      className={`px-4 py-2 rounded-full font-semibold ${
        filter.dateRange === 'year'
          ? "bg-gradient-to-r from-cyan-400 to-lime-400 text-[#10182a]"
          : "bg-white text-gray-700 border border-cyan-200"
      }`}
    >
      Year
    </button>
  </div>
<ResponsiveContainer width="100%" height={300}>
  <BarChart data={
    filter.dateRange === "year"
      ? yearChartData
      : filter.dateRange === "month"
      ? monthChartData
      : filter.dateRange === "week"
      ? weekChartData
         : filter.dateRange === "custom"
      ? customChartData
      : []
  }>
    <CartesianGrid strokeDasharray="3 3" />
    <XAxis dataKey="date" />
    <YAxis />
    <Tooltip />
    <Bar dataKey="revenue" fill="#6366f1" radius={[8, 8, 0, 0]} />
  </BarChart>
</ResponsiveContainer>
  {chartData.length === 0 && (
    <p className="text-gray-400 text-center py-12 text-lg">No data for selected period</p>
  )}
</div>
    </div>

    {/* Top Performing Products */}
    <div className="flex- bg-gradient-to-br from-white via-blue-50 to-teal-50 rounded-3xl shadow-lg border border-teal-100 p-8 flex flex-col">
      <h3 className="text-2xl font-bold text-gray-900 mb-8">Top Performing Products</h3>
      <div className={
        reportStats.topProducts.length === 1 ? "grid grid-cols-1 gap-8 w-full" :
        reportStats.topProducts.length === 2 ? "grid grid-cols-2 gap-8 w-full" :
        reportStats.topProducts.length === 3 ? "grid grid-cols-3 gap-8 w-full" :
        "grid grid-cols-4 gap-8 w-full"
      }>
        {reportStats.topProducts.map((product, index) => {
          const colorSets = [
            {
              base: "from-yellow-50 to-yellow-400",
              text: "text-yellow-800",
              border: "border-yellow-400"
            },
            {
              base: "from-gray-200 to-gray-400",
              text: "text-gray-900",
              border: "border-gray-400"
            },
            {
              base: "from-pink-200 to-pink-400",
              text: "text-pink-900",
              border: "border-pink-400"
            },
            {
              base: "from-indigo-100 to-teal-100",
              text: "text-indigo-700",
              border: "border-teal-400"
            }
          ];
          const color = colorSets[index % colorSets.length];
          return (
            <div
              key={index}
              className={`
                flex flex-col items-center rounded-2xl shadow transition-all duration-300 p-8 group cursor-pointer relative border-2
                bg-gradient-to-tr ${color.base} ${color.border} hover:scale-105
              `}
              onClick={() => setExpandedProduct({ index, product, color, icon: productIcons[index] || <ShoppingBagIcon className="w-10 h-10" /> })}
            >
              <div className={`w-14 h-14 mb-3 rounded-full flex items-center justify-center shadow-lg text-2xl bg-white/80 ${color.text}`}>
                {productIcons[index] || <ShoppingBagIcon className="w-7 h-7" />}
              </div>
              <div className="text-center w-full">
                <p className={`font-semibold ${color.text} text-lg`}>{product.name}</p>
              </div>
            </div>
          );
        })}
      </div>
      {/* Modal Popup */}
      {expandedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className={`
            relative bg-gradient-to-tr ${expandedProduct.color.base} rounded-3xl shadow-2xl border-4 ${expandedProduct.color.border}
            p-10 w-full max-w-md mx-auto flex flex-col items-center animate-fade-in
          `}>
            <button
              className="absolute top-4 right-4 text-4xl text-white/60 hover:text-white/90"
              onClick={() => setExpandedProduct(null)}
              aria-label="Close"
            >×</button>
            <div className="w-20 h-20 rounded-full bg-white/90 flex items-center justify-center shadow-lg mb-6 -mt-16 border-4 border-white">
              {expandedProduct.icon}
            </div>
            <h4 className={`text-3xl font-extrabold mb-2 ${expandedProduct.color.text} drop-shadow`}>{expandedProduct.product.name}</h4>
            <p className="text-lg text-gray-800 mb-1 font-medium">
              Quantity Sold: <span className="font-extrabold text-2xl">{expandedProduct.product.quantity}</span>
            </p>
            <p className="text-lg text-gray-800 font-medium">
              Total Revenue: <span className="font-extrabold text-2xl text-teal-700">{expandedProduct.product.revenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </p>
          </div>
        </div>
      )}
    </div>
  </div>

  {/* User Activity Audit (full width below) */}
  <div className="w-full bg-gradient-to-br from-white via-blue-50 to-teal-50 rounded-2xl shadow-lg border border-teal-100 p-8">
    <h3 className="text-lg font-semibold text-gray-800 mb-6">User Activity Audit</h3>
    <div className="overflow-x-auto w-full">
      <div className="min-w-[900px] w-full">
        <div className="grid grid-cols-6 gap-4 px-4 py-2 bg-white/70 rounded-xl font-semibold text-sm text-gray-500 uppercase tracking-wider sticky top-0 z-10 shadow-sm">
          <div>Date & Time</div>
          <div>User</div>
          <div>Action</div>
          <div>Products</div>
          <div>Amount</div>
          <div>Discount</div>
        </div>
        <div className="divide-y divide-blue-50">
          {filteredSales.slice(0, 20).map((sale) => {
            const isRefund = sale.refunded;
            const isExchange = sale.originalSaleId;
            return (
              <div
                key={sale.id}
                className={`
                  grid grid-cols-6 gap-4 px-4 py-3 items-center
                  transition hover:bg-white/90
                  ${isRefund ? 'border-l-4 border-red-400 bg-red-50/40' :
                    isExchange ? 'border-l-4 border-blue-400 bg-blue-50/40' :
                    'border-l-4 border-green-400 bg-green-50/40'}
                `}
              >
                {/* Date & Time */}
                <div className="flex items-center gap-2 text-sm text-gray-500 font-mono">
                  {isRefund ? (
                    <svg className="w-4 h-4 text-red-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" /></svg>
                  ) : isExchange ? (
                    <svg className="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M4 4v5h.582M20 20v-5h-.581M19.418 15A7.974 7.974 0 0112 17a7.974 7.974 0 01-7.418-5" /></svg>
                  ) : (
                    <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" /></svg>
                  )}
                  <span>
                    {new Date(sale.timestamp).toLocaleDateString()}<br />
                    {new Date(sale.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                {/* User */}
                <div className="font-medium text-gray-800 text-sm">{sale.userUsername}</div>
                {/* Action */}
                <div>
                  <span className={`
                    px-2 py-0.5 text-sm font-bold rounded-full
                    ${isRefund ? 'bg-red-100 text-red-700' :
                      isExchange ? 'bg-blue-100 text-blue-700' :
                      'bg-green-100 text-green-700'}
                  `}>
                    {isRefund ? 'Refunded' : isExchange ? 'Exchange' : 'Sale'}
                  </span>
                </div>
                {/* Products */}
                <div className="text-sm text-gray-700 truncate max-w-[120px]">
                  {sale.items.map((item) => `${item.product.name} (${item.quantity})`).join(', ')}
                </div>
                {/* Amount */}
                <div className={`font-bold text-sm ${isRefund ? 'text-red-500' : 'text-green-600'}`}>
                  {sale.totalAmount.toFixed(2)}
                </div>
                {/* Discount */}
                <div>
                  {sale.discount > 0 ? (
                    <span className="text-sm font-semibold text-orange-500 bg-orange-100 px-2 py-0.5 rounded-full">
                      -{sale.discount.toFixed(2)}
                    </span>
                  ) : (
                    <span className="text-gray-400 text-sm">-</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  </div>

  {renderDetailModal()}
</div>  
      </div>
    

)
};
export default ReportsSection;
