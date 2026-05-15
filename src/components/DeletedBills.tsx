import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { printSimpleBill } from './utils/printSimpleBill.js';
import { SalePayment } from '../types/index.js'; // Adjust path if needed

const apiUrl = import.meta.env.VITE_API_URL;

type BillItem = {
  Id: string;
  ProductId: string;
  ProductName: string;
  Quantity: number;
  ProductPrice: number;
  PerItemDiscount: number;
  LineTotal: number;
};

type OriginalBill = {
  Id: string;
  items: BillItem[];
};

type BillDataWithItems = { items: BillItem[] };
type BillDataWithBill = { bill: { items: BillItem[] } };
type BillDataType = BillDataWithItems | BillDataWithBill;

type DeletedBillsProps = {
  onViewed?: (bills: DeletedBill[]) => void;
  onNewDeletedBills?: () => void;
  lastSeenDeletedBillIds?: string[];
  isAdmin?: boolean;
};

type DeletedBill = {
  OriginalBillId: string;
  DeletedBy: string;
  Reason: string;
  DeletedAt: string;
  TotalAmount: number;
  BillData: string | { items: BillItem[] }; // JSON string or object
};

const DeletedBills: React.FC<DeletedBillsProps> = ({
  isAdmin = false,
  onViewed,
  onNewDeletedBills,
  lastSeenDeletedBillIds = [],
}) => {
  const [deletedBills, setDeletedBills] = useState<DeletedBill[]>([]);
  const [selectedBill, setSelectedBill] = useState<DeletedBill | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [, setOriginalBill] = useState<OriginalBill | null>(null);
  const [billPayments, setBillPayments] = useState<SalePayment[]>([]);
  const [error, setError] = useState<string>(''); // For user-friendly error

  useEffect(() => {
    if (onViewed) onViewed(deletedBills);
    // Only run when deletedBills changes!
  }, [deletedBills, onViewed]);

  const filteredDeletedBills = searchTerm.trim()
    ? deletedBills.filter(bill => {
        const billId = bill.OriginalBillId || '';
        const billIdLast6 = billId.slice(-6);
        const term = searchTerm.trim().toLowerCase();
        return (
          billId.toLowerCase().includes(term) ||
          billIdLast6.toLowerCase().includes(term)
        );
      })
    : deletedBills;

  const safeToFixed = (value: number | string | undefined | null, digits = 2): string => {
    const num = Number(value);
    return isNaN(num) ? '0.00' : num.toFixed(digits);
  };

  // Defensive helper: always returns an array
  const getBillItems = (billData: string | BillDataType | undefined | null): BillItem[] => {
    if (!billData) return [];
    if (typeof billData === 'string') {
      try {
        const parsed = JSON.parse(billData) as BillDataType;
        if ('bill' in parsed && parsed.bill && Array.isArray(parsed.bill.items)) {
          return parsed.bill.items;
        }
        if ('items' in parsed && Array.isArray(parsed.items)) {
          return parsed.items;
        }
        return [];
      } catch {
        return [];
      }
    } else if (typeof billData === 'object') {
      if ('bill' in billData && billData.bill && Array.isArray(billData.bill.items)) {
        return billData.bill.items;
      }
      if ('items' in billData && Array.isArray(billData.items)) {
        return billData.items;
      }
    }
    return [];
  };

  const fetchOriginalBill = async (originalBillId: string) => {
    try {
      const res = await axios.get(`${apiUrl}/api/sales/${originalBillId}`);
      setOriginalBill(res.data);
    } catch {
      // Optionally set error here if you want
      // setError('Failed to fetch original bill');
    }
  };

  // Fetch payments for the deleted bill
  const fetchBillPayments = async (originalBillId: string) => {
    try {
      const res = await axios.get(`${apiUrl}/api/sales/${originalBillId}/payments`);
      setBillPayments(res.data || []);
    } catch {
      setBillPayments([]);
    }
  };

  

 

  return (
    <div className="max-w-5xl mx-auto px-2 py-8">
      {/* Error message */}
      {error && (
        <div className="bg-red-100 text-red-700 rounded-lg px-4 py-2 mb-4 text-center">
          {error}
        </div>
      )}

      {/* Sticky Bar for Admin */}
      {isAdmin && (
        <div className="sticky top-0 z-40 bg-gradient-to-r from-[#f7f8fd] to-[#fafdff] shadow-md rounded-2xl flex items-center justify-between px-8 py-4 mb-8"
          style={{ boxShadow: '0 4px 24px 0 rgba(80, 112, 255, 0.07)' }}>
          <span className="text-2xl font-extrabold text-indigo-700 tracking-tight">Deleted Bills</span>
          <div className="relative w-80">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-400">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24"><path d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" stroke="#60a5fa" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </span>
            <input
              type="text"
              placeholder="Search bills..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-blue-100 rounded-full shadow focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>
      )}

      {filteredDeletedBills.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center text-gray-500">
          No deleted bills found.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white rounded-xl shadow border">
            <thead>
              <tr className="bg-red-100 text-red-700">
                <th className="px-4 py-2">Bill #</th>
                <th className="px-4 py-2">Deleted By</th>
                <th className="px-4 py-2">Reason</th>
                <th className="px-4 py-2">Deleted At</th>
                <th className="px-4 py-2">Total</th>
                <th className="px-4 py-2">View</th>
              </tr>
            </thead>
            <tbody>
              {filteredDeletedBills.map((bill, idx) => {
                const isNew = !lastSeenDeletedBillIds.includes(bill.OriginalBillId);
                return (
                  <tr key={bill.OriginalBillId + '-' + idx} className="border-t">
                    <td className="px-4 py-2 font-mono flex items-center gap-2">
                      {bill.OriginalBillId?.slice(-6)}
                      {isAdmin && isNew && (
                        <span className="ml-2 inline-block bg-red-500 text-white text-xs font-bold rounded-full px-2 py-0.5">
                          NEW
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2">{bill.DeletedBy}</td>
                    <td className="px-4 py-2">{bill.Reason}</td>
                    <td className="px-4 py-2">{new Date(bill.DeletedAt).toLocaleString()}</td>
                    <td className="px-4 py-2">{bill.TotalAmount?.toFixed(2)}</td>
                    <td className="px-4 py-2">
                      <button
                        className="px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                        onClick={() => {
                          setSelectedBill(bill);
                          fetchOriginalBill(bill.OriginalBillId);
                          fetchBillPayments(bill.OriginalBillId);
                        }}
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Show original bill items if loaded */}
      {selectedBill && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 relative">
            <button
              className="absolute top-2 right-2 text-gray-400 hover:text-red-600 text-2xl"
              onClick={() => setSelectedBill(null)}
            >
              &times;
            </button>
            <h3 className="text-xl font-bold mb-2">Deleted Bill Details</h3>
            <div className="mb-2 text-sm text-gray-600">
              <b>Bill #:</b> {selectedBill.OriginalBillId?.slice(-6)}<br />
              <b>Deleted By:</b> {selectedBill.DeletedBy}<br />
              <b>Reason:</b> {selectedBill.Reason}<br />
              <b>Deleted At:</b> {new Date(selectedBill.DeletedAt).toLocaleString()}<br />
              <b>Total:</b> {selectedBill.TotalAmount?.toFixed(2)}
            </div>
            <div className="mb-2">
              <b>Bill Items:</b>
              <table className="min-w-full mt-2 text-xs border">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="px-2 py-1">Product</th>
                    <th className="px-2 py-1">Qty</th>
                    <th className="px-2 py-1">Price</th>
                    <th className="px-2 py-1">Discount</th>
                    <th className="px-2 py-1">Line Total</th>
                    <th className="px-2 py-1">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {getBillItems(selectedBill.BillData).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center text-gray-400">No items found.</td>
                    </tr>
                  ) : (
                    getBillItems(selectedBill.BillData).map((item, idx) => (
                      <tr key={`${item.Id}-${idx}`}>
                        <td className="px-2 py-1">{item.ProductName}</td>
                        <td className="px-2 py-1">{item.Quantity}</td>
                        <td className="px-2 py-1">{safeToFixed(item.ProductPrice)}</td>
                        <td className="px-2 py-1">{safeToFixed(item.PerItemDiscount)}</td>
                        <td className="px-2 py-1">{safeToFixed(item.LineTotal)}</td>
                        <td className="px-2 py-1">
                          <button
                            className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                            onClick={() => printSimpleBill(
                              {
                                id: selectedBill.OriginalBillId,
                                userUsername: selectedBill.DeletedBy,
                                timestamp: selectedBill.DeletedAt,
                                totalAmount: selectedBill.TotalAmount,
                                items: getBillItems(selectedBill.BillData).map((item) => ({
                                  id: item.Id,
                                  productId: item.ProductId,
                                  productName: item.ProductName,
                                  quantity: item.Quantity,
                                  price: item.ProductPrice,
                                  discount: item.PerItemDiscount ?? 0,
                                  lineTotal: item.LineTotal,
                                  CostPrice: 0,
                                  product: {
                                    id: item.ProductId,
                                    name: item.ProductName,
                                    price: item.ProductPrice,
                                    costPrice: 0,
                                    category: '',
                                    subCategory: '',
                                    description: '',
                                    isActive: true,
                                    quantity: 0,
                                    createdAt: '',
                                    updatedAt: '',
                                  }
                                })),
                              },
                              selectedBill.DeletedBy || '',
                              billPayments
                            )}
                          >
                            Print
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end"></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DeletedBills;
