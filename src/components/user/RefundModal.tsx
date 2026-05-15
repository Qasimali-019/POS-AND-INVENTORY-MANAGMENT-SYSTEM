import React, { useEffect, useState } from 'react';
import { useData } from '../../contexts/DataContext.js';
import { useAuth } from '../../contexts/AuthContext.js';
import { Product, Sale, SaleItem } from '../../types/index.js';
import { X, RotateCcw, Minus, Plus } from 'lucide-react';
import axios from 'axios';

const apiUrl = import.meta.env.VITE_API_URL;


interface RefundModalProps {
  isOpen: boolean;
  onClose: () => void;
  sale?: Sale;
  mode?: 'full';
}

type EditedItem = {
  id?: string;
  product: Product;
  quantity: number;
  discount: number;
  perItemDiscount?: number;
  distributedDiscount?: number;
  itemDiscount?: number;
};


const RefundModal: React.FC<RefundModalProps> = ({ isOpen, onClose, sale }) => {
  const { refundSale } = useData();
  const { currentUser } = useAuth();

  // Only full refund mode is supported
  const isFinalized = sale?.isFinalized || false;
  const isLocked = sale?.isLocked || false;



  
  const [refundQuantities, setRefundQuantities] = useState<{ [itemId: string]: number }>({});
  useEffect(() => {
  if (sale) {
    const initial: { [itemId: string]: number } = {};
    sale.items.forEach(item => {
      initial[item.id] = 0; // default: refund 0
    });
    setRefundQuantities(initial);
  }
}, [sale]);

const handlePartialRefund = async () => {
  if (!sale) return; // <-- Add this line
  const itemsToRefund = sale.items
    .filter(item => refundQuantities[item.id] > 0)
    .map(item => ({
      itemId: item.id,
      refundQuantity: refundQuantities[item.id]
    }));

  if (itemsToRefund.length === 0) {
    alert('Select at least one item to refund.');
    return;
  }

  await axios.post(`${apiUrl}/api/sales/refund-item`, {
    saleId: sale.id,
    items: itemsToRefund,
    refundedBy: currentUser!.username
  });

  alert('Refund processed!');
  onClose();
};

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [editedItems, setEditedItems] = useState<EditedItem[]>(
    sale
      ? sale.items.map((item: SaleItem) => ({
          id: item.id,
          product: item.product,
          quantity: item.quantity,
          discount: item.perItemDiscount ?? item.discount ?? 0,
          perItemDiscount: item.perItemDiscount ?? 0,
          distributedDiscount: item.distributedDiscount ?? 0,
          itemDiscount: item.itemDiscount ?? 0,
        }))
      : []
  );

  if (!isOpen || !sale) return null;

  // --- Handlers ---
  const handleFullRefund = async () => {
    if (sale) {
      if (window.confirm('Are you sure you want to fully refund this sale?')) {
await axios.post(`${apiUrl}/api/sales/refund`,  {
          saleId: sale.id,
          refundedBy: currentUser!.username,
          amountReturned: sale.amountPaid
        });
        refundSale(sale.id, currentUser!.username);
        alert('Sale refunded successfully. Admin has been notified.');
        onClose();
      }
    }
  };



  const updateItemDiscount = (index: number, discount: number) => {
    setEditedItems(sale.items.map((item, i) =>
      i === index ? { ...item, discount } : item
    ));
  };



  // --- UI ---
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800">
            Process Refund
          </h2>
          <button
            onClick={() => {
              onClose();
            }}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6">
          <div className="space-y-6">
            {/* Sale Details */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-2">Sale #{sale.id.slice(-6)}</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>Date: {new Date(sale.timestamp).toLocaleDateString()}</div>
                <div>Time: {new Date(sale.timestamp).toLocaleTimeString()}</div>
                <div>Original Total: {sale.totalAmount.toFixed(2)}</div>
                <div>Amount Paid: {(sale.amountPaid ?? 0).toFixed(2)}</div>
              </div>
            </div>

            {/* Refund Items (full refund: all items, no editing) */}
            <div className="space-y-3">
              {sale.items
  .filter(item => (item.quantity - (item.refundedQuantity || 0)) > 0)
  .map((item, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <h5 className="font-medium text-gray-900">{item.product.name}</h5>
                    <p className="text-sm text-gray-600">{(item.product.price ?? 0).toFixed(2)} each</p>
                  </div>
                  <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
  <button
    onClick={() =>
      setRefundQuantities(q => ({
        ...q,
        [item.id!]: Math.max(0, (q[item.id!] || 0) - 1)
      }))
    }
    className="p-1 rounded-full hover:bg-gray-200"
    disabled={isFinalized || isLocked}
  >
    <Minus className="w-4 h-4" />
  </button>
  <span className="w-8 text-center">{refundQuantities[item.id!] || 0}</span>
  <button
    onClick={() =>
      setRefundQuantities(q => ({
        ...q,
        [item.id!]: Math.min(item.quantity, (q[item.id!] || 0) + 1)
      }))
    }
    className="p-1 rounded-full hover:bg-gray-200"
    disabled={isFinalized || isLocked}
  >
    <Plus className="w-4 h-4" />
  </button>
  <span className="text-xs text-gray-500 ml-2">/ {item.quantity} sold</span>
</div>
                    <input
                      type="number"
                      placeholder="Discount"
                     value={item.perItemDiscount ?? item.discount ?? 0}
                      onChange={(e) => updateItemDiscount(index, parseFloat(e.target.value) || 0)}
                      className="w-20 px-2 py-1 text-sm border border-gray-300 rounded"
                      disabled={isFinalized || isLocked}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
              <button
                onClick={onClose}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Back
              </button>
              <button
                onClick={handleFullRefund}
                className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                disabled={isFinalized || isLocked}
              >
                <RotateCcw className="w-4 h-4" />
                
              </button>
              <button
  onClick={handlePartialRefund}
  className="flex items-center space-x-2 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors"
  disabled={isFinalized || isLocked}
>
  <RotateCcw className="w-4 h-4" />
  <span>Refund Selected</span>
</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RefundModal;
