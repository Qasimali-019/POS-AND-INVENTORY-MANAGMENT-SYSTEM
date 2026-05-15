import React, { useState, useMemo, useEffect } from 'react';
import { useData } from '../../contexts/DataContext.js';
import { useAuth } from '../../contexts/AuthContext.js';
import { Sale, SaleItem, SalePayment } from '../../types/index.js';
import { Search, Calendar, RotateCcw, Filter, X,  Printer } from 'lucide-react';
import RefundModal from './RefundModal.js';
import POSSystem from '../user/POSSystem.js';
import axios from 'axios';
import { useInventoryRealtime } from '../../hooks/useInventoryRealtime.js';
import { printSimpleBill } from '../utils/printSimpleBill.tsx';

const apiUrl = import.meta.env.VITE_API_URL;

const safeToFixed = (value: number | string | undefined | null, digits = 2): string => {
  const num = Number(value);
  return isNaN(num) ? '0.00' : num.toFixed(digits);
};



const NoticeDialog: React.FC<{
  open: boolean;
  title?: string;
  message: string;
  onClose: () => void;
  buttonText?: string;
}> = ({ open, title = 'Notice', message, onClose, buttonText = 'OK' }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="bg-white rounded-xl shadow-xl p-8 max-w-xs w-full text-center">
        <h2 className="text-2xl font-bold mb-2">{title}</h2>
        <div className="mb-6 text-gray-700">{message}</div>
        <button
          onClick={onClose}
          className="bg-blue-500 text-white font-bold px-6 py-2 rounded-full hover:bg-blue-600 transition"
        >
          {buttonText}
        </button>
      </div>
    </div>
  );
};


const ReasonDialog: React.FC<{
  open: boolean;
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}> = ({ open, value, onChange, onSubmit, onClose }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="bg-white rounded-xl shadow-xl p-8 max-w-xs w-full text-center">
        <h2 className="text-2xl font-bold mb-2">Enter Reason</h2>
        <input
          className="w-full border border-gray-300 rounded-lg px-3 py-2 mb-4"
          placeholder="Enter reason..."
          value={value}
          onChange={e => onChange(e.target.value)}
        />
        <div className="flex justify-center gap-2">
          <button
            onClick={onSubmit}
            className="bg-blue-500 text-white font-bold px-6 py-2 rounded-full hover:bg-blue-600 transition"
          >
            OK
          </button>
          <button
            onClick={onClose}
            className="bg-gray-200 text-gray-700 font-bold px-6 py-2 rounded-full hover:bg-gray-300 transition"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

type PrintPayment = {
  CreatedAt: string;
  PaidAmount: number;
  ReturnedAmount: number;
  PaymentType: string;
  Id: string;
  SaleId: string;
};


const PaymentHistory: React.FC<{ payments: SalePayment[] }> = ({ payments }) => {
  const totalPaid = payments.reduce((sum, p) => sum + (p.PaidAmount || 0), 0);
  const totalReturned = payments.reduce((sum, p) => sum + (p.ReturnedAmount || 0), 0);
  const netReceived = totalPaid - totalReturned;

  return (
    <div className="mt-3">
      <div className="bg-gray-50 rounded-lg p-3">
        <div className="flex flex-wrap gap-4 text-xs text-gray-600 mb-2">
          {payments.map((p, idx) => (
            <div key={idx} className="flex flex-col border-r last:border-none pr-4 last:pr-0">
              <span className="text-gray-400">{new Date(p.CreatedAt).toLocaleString()}</span>
              <span>Paid: <span className="text-blue-700 font-semibold">{safeToFixed(p.PaidAmount)}</span></span>
              <span>Returned: <span className="text-green-700 font-semibold">{safeToFixed(p.ReturnedAmount)}</span></span>
              {p.PaymentType && <span className="text-gray-400">({p.PaymentType})</span>}
            </div>
          ))}
        </div>
        <div className="flex justify-between text-xs border-t pt-2 mt-2">
          <span>Total Paid: <span className="font-semibold">{safeToFixed(totalPaid)}</span></span>
          <span>Total Returned: <span className="font-semibold">{safeToFixed(totalReturned)}</span></span>
          <span>Net: <span className="font-semibold">{safeToFixed(netReceived)}</span></span>
        </div>
      </div>
    </div>
  );
};

const SalesHistory: React.FC = () => {
  const { sales, setSales } = useData();
  const { currentUser } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [dateRange, setDateRange] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [editingSale, ] = useState<Sale | null>(null);
  const [showPrintPrompt, setShowPrintPrompt] = useState(false);
  const [saleToPrint, setSaleToPrint] = useState<Sale | null>(null);
  const [paymentsToPrint, setPaymentsToPrint] = useState<SalePayment[]>([]);
  const [paymentsMap, setPaymentsMap] = useState<{ [saleId: string]: { paid: number, returned: number, timeline: SalePayment[] } }>({});
const [noticeOpen, setNoticeOpen] = useState(false);
const [noticeMessage, setNoticeMessage] = useState('');
const [noticeTitle, setNoticeTitle] = useState('Notice');
const [onNoticeClose, setOnNoticeClose] = useState<() => void>(() => () => {});

const [reasonDialogOpen, setReasonDialogOpen] = useState(false);
const [reasonInput, setReasonInput] = useState('');
const [, setOnReasonSubmit] = useState<() => void>(() => {});
  const [exchangeSale, setExchangeSale] = useState<Sale | null>(null);
  const [saleToDelete, setSaleToDelete] = useState<Sale | null>(null);

  const { fetchProducts } = useData();
useInventoryRealtime(fetchProducts);

  const userSales = sales;

const getSubtotal = (sale: Sale): number => {
  return sale.items.reduce(
    (sum: number, item: SaleItem) => {
      const qty = item.quantity - (item.refundedQuantity || 0);
      return sum + ((item.product?.price || 0) * qty);
    },
    0
  );
};

  useEffect(() => {
    if (editingSale && !paymentsMap[editingSale.id]) {
      fetchPayments(editingSale.id);
    }
    // eslint-disable-next-line
  }, [editingSale]);

  const fetchPayments = async (saleId: string) => {
    try {
      const res = await axios.get<SalePayment[]>(`${apiUrl}/api/sales/${saleId}/payments`);
      const timeline = res.data || [];
      const paid = timeline.reduce((sum, p) => sum + (Number(p.PaidAmount) || 0), 0);
      const returned = timeline.reduce((sum, p) => sum + (Number(p.ReturnedAmount) || 0), 0);
      setPaymentsMap(prev => ({ ...prev, [saleId]: { paid, returned, timeline } }));
    } catch {
      setPaymentsMap(prev => ({ ...prev, [saleId]: { paid: 0, returned: 0, timeline: [] } }));
    }
  };

  const filteredSales = useMemo(() => {
    let filtered: Sale[] = [...userSales];
    if (searchTerm) {
      filtered = filtered.filter(sale =>
        sale.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sale.items.some(item =>
          item.product.name?.toLowerCase().includes(searchTerm.toLowerCase())
        )
      );
    }
    if (dateRange !== 'all') {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      switch (dateRange) {
        case 'today':
          filtered = filtered.filter(sale =>
            new Date(sale.timestamp).toDateString() === today.toDateString()
          );
          break;
        case 'week': {
          const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
          filtered = filtered.filter(sale => new Date(sale.timestamp) >= weekAgo);
          break;
        }
        case 'month': {
          const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
          filtered = filtered.filter(sale => new Date(sale.timestamp) >= monthAgo);
          break;
        }
      }
    }
    if (dateFilter) {
      filtered = filtered.filter(sale =>
        new Date(sale.timestamp).toDateString() === new Date(dateFilter).toDateString()
      );
    }
    return filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [userSales, searchTerm, dateFilter, dateRange]);

  
function handlePrint(sale: Sale, paymentsForPrint: PrintPayment[]) {
  // Only include non-refunded items in the printout
  const filteredSale = {
    ...sale,
    items: sale.items.filter(item => (item.quantity - (item.refundedQuantity || 0)) > 0)
  };
  printSimpleBill(
    filteredSale,
    sale.userUsername || '',
    paymentsForPrint
  );
}
const fetchSales = async () => {
  try {
    const res = await axios.get<Sale[]>(`${apiUrl}/api/sales`);
    setSales(Array.isArray(res.data) ? res.data : []);
  } catch (err) {
    setSales([]); // fallback to empty array on error
    console.error('Failed to fetch sales:', err);
  }
};

const submitDeleteForExchange = async () => {
  if (!reasonInput.trim()) {
    setNoticeTitle('Notice');
    setNoticeMessage('Reason is required.');
    setOnNoticeClose(() => () => setNoticeOpen(false));
    setNoticeOpen(true);
    return;
  }
  setReasonDialogOpen(false);
  if (!saleToDelete) return;
  try {
    await axios.post(`${apiUrl}/api/sales/exchange-delete`, {
      saleId: saleToDelete.id,
      cashierId: currentUser!.id,
      cashierName: currentUser!.username,
      reason: reasonInput,
    });
    setSales(prev =>
      prev.map(s =>
        s.id === saleToDelete.id
          ? { ...s, isDeleted: true, isLocked: true, deletedAt: new Date().toISOString(), deletedBy: currentUser!.username }
          : s
      )
    );
    setNoticeTitle('Notice');
    setNoticeMessage('Bill deleted for exchange/refund and logged.');
    setOnNoticeClose(() => () => setNoticeOpen(false));
    setNoticeOpen(true);
  }catch (err) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const error = err as any;
  if (
    error.response &&
    error.response.data &&
    error.response.data.error === 'Bill already deleted.'
  ) {
      setNoticeTitle('Notice');
      setNoticeMessage('This bill has already been deleted. The page will refresh.');
      setOnNoticeClose(() => () => {
        setNoticeOpen(false);
        fetchSales();
      });
      setNoticeOpen(true);
    } else {
      setNoticeTitle('Notice');
      setNoticeMessage('Failed to delete bill for exchange.');
      setOnNoticeClose(() => () => setNoticeOpen(false));
      setNoticeOpen(true);
    }
    console.error(err);
  }
};

const handleDeleteForExchange = (sale: Sale) => {
  if (sale.isDeleted) return;
  setReasonInput('');
   setSaleToDelete(sale); 
  setReasonDialogOpen(true);
  setOnReasonSubmit(() => async () => {
    if (!reasonInput.trim()) {
      setNoticeTitle('Notice');
      setNoticeMessage('Reason is required.');
      setOnNoticeClose(() => () => setNoticeOpen(false));
      setNoticeOpen(true);
      return;
    }
    setReasonDialogOpen(false);
    try {
      await axios.post(`${apiUrl}/api/sales/exchange-delete`, {
        saleId: sale.id,
        cashierId: currentUser!.id,
        cashierName: currentUser!.username,
        reason: reasonInput,
      });
      setSales(prev =>
        prev.map(s =>
          s.id === sale.id
            ? { ...s, isDeleted: true, isLocked: true, deletedAt: new Date().toISOString(), deletedBy: currentUser!.username }
            : s
        )
      );
      setNoticeTitle('Notice');
      setNoticeMessage('Bill deleted for exchange/refund and logged.');
      setOnNoticeClose(() => () => setNoticeOpen(false));
      setNoticeOpen(true);
    }catch (err) {
  if (axios.isAxiosError(err)) {
    if (
      err.response &&
      err.response.data &&
      err.response.data.error === 'Bill already deleted.'
    ){
        setNoticeTitle('Notice');
        setNoticeMessage('This bill has already been deleted. The page will refresh.');
        setOnNoticeClose(() => () => {
          setNoticeOpen(false);
          fetchSales();
        });
        setNoticeOpen(true);
      } else {
        setNoticeTitle('Notice');
        setNoticeMessage('Failed to delete bill for exchange.');
        setOnNoticeClose(() => () => setNoticeOpen(false));
        setNoticeOpen(true);
      }
      console.error(err);
    }
  }});
};

  const clearFilters = () => {
    setSearchTerm('');
    setDateFilter('');
    setDateRange('all');
  };

  const hasActiveFilters = searchTerm || dateFilter || dateRange !== 'all';

  return (
    <div className="max-w-5xl mx-auto px-2 py-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0 mb-6">
        <h2 className="text-3xl font-extrabold text-indigo-800">Sales History</h2>
        <div className="flex items-center space-x-2">
         <button
  onClick={() => setShowFilters(!showFilters)}
  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors font-semibold
    ${showFilters
      ? 'bg-blue-100 text-blue-700'
      : 'bg-blue-600 text-white hover:bg-blue-700'
    }`
  }
>
  <Filter className={`w-4 h-4 ${showFilters ? 'text-blue-600' : 'text-white'}`} />
  <span>Filters</span>
</button>
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="flex items-center space-x-2 px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
            >
              <X className="w-4 h-4" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {showFilters && (
        <div className="bg-white rounded-xl shadow border border-gray-200 p-6 mb-6">
          <h3 className="text-lg font-semibold text-indigo-800 mb-4">Filter Sales</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Search
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by bill number or product..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Date Range
              </label>
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as 'all' | 'today' | 'week' | 'month')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Specific Date
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8">
        {filteredSales.map((sale) => {
          const isLocked = sale.isLocked === true || sale.isDeleted === true || sale.refunded === true;
          const paymentsData = paymentsMap[sale.id] || { paid: 0, returned: 0, timeline: [] };
          const totalPaid = paymentsData.timeline.reduce((sum, p) => sum + Number(p.PaidAmount || 0), 0);
          const totalReturned = paymentsData.timeline.reduce((sum, p) => sum + Number(p.ReturnedAmount || 0), 0);
          const totalDiscount = sale.items.reduce((sum, item) => {
  const qty = item.quantity - (item.refundedQuantity || 0);
  return sum + (Number(item.itemDiscount) || 0) * qty;
}, 0);
          const lastPayment = paymentsData.timeline[paymentsData.timeline.length - 1];

          return (
            <div
              key={sale.id}
              className={`rounded-2xl shadow border border-gray-100 bg-gradient-to-br from-indigo-50 via-white to-pink-50 p-0 transition-all hover:shadow-2xl group relative ${
                isLocked ? 'opacity-60 pointer-events-none select-none' : ''
              }`}
            >
              {/* Colored Header */}
              <div className="flex items-center justify-between px-6 py-3 rounded-t-2xl bg-gradient-to-r from-indigo-500 to-pink-400">
                <div>
                
                
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <span>Sale #{sale.id.slice(-6)}</span>
                    {sale.originalSaleId && (
                      <span className="text-xs bg-white/30 text-white px-2 py-1 rounded-full">Exchange</span>
                    )}
                  </h3>
                  <p className="text-xs text-indigo-100">
                    {new Date(sale.timestamp).toLocaleDateString()} at {new Date(sale.timestamp).toLocaleTimeString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-extrabold text-white">{safeToFixed(sale.totalAmount)}</p>
                  {sale.refunded && <span className="text-xs text-red-200 font-bold">REFUNDED</span>}
                  {sale.isExchanged && <span className="text-xs text-blue-200 font-bold">EXCHANGED</span>}
                  {sale.isDeleted && <span className="text-xs text-gray-200 font-bold">DELETED</span>}
                </div>
              </div>

              {/* Main Card Content */}
              <div className="p-6">
                <div className="flex flex-wrap gap-6 text-sm text-gray-700 border-b border-gray-100 pb-2 mb-2">
                  <span>Subtotal: <span className="font-semibold">{safeToFixed(getSubtotal(sale))}</span></span>
                  <span>Total Discount: <span className="font-semibold">{safeToFixed(totalDiscount)}</span></span>
                  <span>Paid: <span className="font-semibold">{safeToFixed(totalPaid)}</span></span>
                  <span>Returned: <span className="font-semibold">{safeToFixed(totalReturned)}</span></span>
                  {lastPayment && (
                    <span>
                      Last Payment: <span className="font-semibold">{new Date(lastPayment.CreatedAt).toLocaleString()}</span> — Paid: <span className="font-semibold">{safeToFixed(lastPayment.PaidAmount)}</span> Returned: <span className="font-semibold">{safeToFixed(lastPayment.ReturnedAmount)}</span>
                    </span>
                  )}
                  {sale.items.slice().reverse().map(item => {
  const refunded = item.refundedQuantity || 0;
  const remaining = item.quantity - refunded;
  return (
    <div key={item.id} className="flex justify-between items-center">
      <span style={remaining === 0 ? { textDecoration: 'line-through', color: 'red' } : {}}>
        {item.product.name}
      </span>
      <span>
        {remaining > 0 ? `${remaining} / ${item.quantity} sold` : 'Refunded'}
        {refunded > 0 && remaining > 0 && (
          <span className="text-xs text-red-500 ml-2">
            ({refunded} refunded)
          </span>
        )}
      </span>
    </div>
  );
})}
                </div>

                {/* Edited By */}
                <div className="mb-2">
                  <span className="text-xs text-indigo-600">
                    {sale.lastEditedBy
                      ? <>Edited by <span className="font-semibold">{sale.lastEditedBy}</span> on {sale.lastEditedAt ? new Date(sale.lastEditedAt).toLocaleString() : ''}</>
                      : <span className="text-gray-400">Never edited</span>
                    }
                  </span>
                </div>

                {/* Payment History */}
                {paymentsData.timeline.length > 0 && (
                  <PaymentHistory payments={paymentsData.timeline} />
                )}

                {/* Status Info */}
                <div className="mt-2 space-y-1">
                  {sale.refunded && (
                    <p className="text-xs text-red-600">
                      Refunded on {sale.refundedAt ? new Date(sale.refundedAt).toLocaleDateString() : ''} by {sale.refundedBy}
                    </p>
                  )}
                  {sale.isExchanged && (
                    <p className="text-xs text-blue-600">
                      Exchanged on {sale.refundedAt ? new Date(sale.refundedAt).toLocaleDateString() : ''} by {sale.refundedBy}
                    </p>
                  )}
                  {sale.isDeleted && (
                    <p className="text-xs text-gray-600">
                      Deleted on {sale.deletedAt ? new Date(sale.deletedAt).toLocaleDateString() : ''} by {sale.deletedBy}
                    </p>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 mt-4">
                  <button
                    onClick={async (e) => {
                      e.stopPropagation();
                      setSaleToPrint(sale);
                     const paymentsRes = await axios.get<SalePayment[]>(`${apiUrl}/api/sales/${sale.id}/payments`);
                      setPaymentsToPrint(paymentsRes.data);
                      setShowPrintPrompt(true);
                    }}
                    className="flex items-center gap-1 px-4 py-2 text-indigo-600 hover:text-white hover:bg-indigo-600 rounded-lg border border-indigo-100 transition"
                  >
                    <Printer className="w-4 h-4" />
                    Print
                  </button>
                  {!isLocked && !sale.refunded && !sale.isDeleted && (
                    <>



<button
  onClick={() => {
    setSelectedSale(sale);
    setShowRefundModal(true);
  }}
  className="flex items-center gap-1 px-4 py-2 text-yellow-600 hover:text-white hover:bg-yellow-500 rounded-lg border border-yellow-100 transition"
>
  <RotateCcw className="w-4 h-4" />
  Partial Refund
</button>


 <button
  onClick={() => handleDeleteForExchange(sale)}
  className="flex items-center gap-1 px-4 py-2 text-red-600 hover:text-white hover:bg-red-500 rounded-lg border border-red-100 transition"
>
  <RotateCcw className="w-4 h-4" />
  Refund/Delete
</button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {filteredSales.length === 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <div className="text-center">
              <Search className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg mb-2">No sales found</p>
              <p className="text-gray-400">
                {hasActiveFilters
                  ? 'Try adjusting your filters or search terms'
                  : 'Start making sales to see them here'
                }
              </p>
            </div>
          </div>
        )}
      </div>


{exchangeSale && (
  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
    <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
      <POSSystem
        originalSale={exchangeSale}
        onClose={() => setExchangeSale(null)}
        mode="exchange"
      />
    </div>
  </div>
)}
    
      {showPrintPrompt && saleToPrint && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold mb-4">Do you want to print the bill?</h3>
            <div className="bg-yellow-50 p-4 rounded-lg mb-4 space-y-1">
              <div className="flex justify-between">
                <span>Bill Total:</span>
                <span className="font-semibold text-yellow-700">{saleToPrint.totalAmount?.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Paid:</span>
                <span className="font-semibold text-yellow-700">{saleToPrint.amountPaid?.toFixed(2) ?? '0.00'}</span>
              </div>
              <div className="flex justify-between">
                <span>Status:</span>
                <span className="font-semibold text-yellow-700">
                  {saleToPrint.refunded ? 'Refunded' : saleToPrint.isExchanged ? 'Exchanged' : 'Complete'}
                </span>
              </div>
            </div>
            <div className="flex justify-end space-x-3">
              <button
onClick={() => {
  handlePrint(
    saleToPrint,
    paymentsToPrint.map(p => ({
      ...p,
      PaymentType: p.PaymentType ?? ''
    }))
  );
  setShowPrintPrompt(false);
  setSaleToPrint(null);
  setPaymentsToPrint([]);
}}


                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                Print Bill
              </button>
              <button
                onClick={() => {
                  setShowPrintPrompt(false);
                  setSaleToPrint(null);
                  setPaymentsToPrint([]);
                }}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
              >
                No, Thanks
              </button>
            </div>
          </div>
        </div>
      )}
<NoticeDialog
  open={noticeOpen}
  title={noticeTitle}
  message={noticeMessage}
  onClose={onNoticeClose}
/>
<ReasonDialog
  open={reasonDialogOpen}
  value={reasonInput}
  onChange={setReasonInput}
  onSubmit={submitDeleteForExchange}
  onClose={() => setReasonDialogOpen(false)}
/>
      {showRefundModal && selectedSale && (
        <RefundModal
          isOpen={showRefundModal}
          onClose={() => setShowRefundModal(false)}
          sale={selectedSale}
          mode="full"
        />

        
      )}
    </div>
    
  );
};






export default SalesHistory;
;
