import React, { useState,useRef, useEffect} from 'react';
import { Plus, Edit3, Trash2, Search, Eye, EyeOff, FolderTree, ChevronDown } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { Product } from '../../types';
import { Listbox } from '@headlessui/react';
import Barcode from 'react-barcode';
import BarcodePrintSection from './BarcodePrintSection'; // adjust path if needed
import {  useAuth } from '../../contexts/AuthContext';
// --- CategoryDropdown Component ---

function getBarcodeFormat(type) {
  if (!type) return "code128"; // fallback
  const map = {
    'EAN-13': 'ean13',
    'EAN13': 'ean13',
    'ean13': 'ean13',
    'UPC-A': 'upc',
    'UPC': 'upc',
    'upc': 'upc',
    'CODE128': 'code128',
    'Code128': 'code128',
    'code128': 'code128',
    'CODE39': 'code39',
    'Code39': 'code39',
    'code39': 'code39',
    'ITF': 'itf14',
    'ITF-14': 'itf14',
    'itf14': 'itf14',
    'MSI': 'msi',
    'Pharmacode': 'pharmacode'
  };
  return map[type] || type.toLowerCase();
}


type PriceTierForm = {
  quantity: number | string;
  price: number | string;
};



type ProductFormData = {
  name: string;
  price: string;
  priceTiers: PriceTierForm[];
  costPrice: string;
  quantity: string;
  category: string;
  description: string;
  isActive: boolean;
  barcode: string;
  barcodeType: string;
};



function generateBarcode(type: string): string {
  if (type === "EAN") return String(Math.floor(1000000000000 + Math.random() * 9000000000000)); // 13 digits
  if (type === "UPC") return String(Math.floor(100000000000 + Math.random() * 900000000000)); // 12 digits
 if (type === "ITF") return String(Math.floor(10000000000000 + Math.random() * 90000000000000)); // 14 digitse === "ITF14") return String(Math.floor(10000000000000 + Math.random() * 90000000000000)); // 14 digits
  if (type === "MSI" || type === "Pharmacode") return String(Math.floor(100000 + Math.random() * 900000)); // 6 digits
  // CODE128, CODE39, etc.
  return "PROD-" + Math.floor(100000 + Math.random() * 900000);
}


function isValidBarcodeValue(value: string, type: string) {
  if (type === "EAN") return /^\d{13}$/.test(value);
  if (type === "UPC") return /^\d{12}$/.test(value);
  if (type === "ITF") return /^\d{14}$/.test(value);
  if (type === "MSI" || type === "Pharmacode") return /^\d+$/.test(value);
  // CODE128, CODE39, etc. accept almost anything
  return true;
}

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}
function ConfirmModal({ open, title, message, onConfirm, onCancel }: ConfirmModalProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="bg-white rounded-2xl shadow-2xl px-8 py-8 max-w-sm w-full text-center relative">
        <div className="text-2xl font-bold mb-2">{title}</div>
        <div className="text-lg text-gray-700 mb-6">{message}</div>
        <div className="flex justify-center">
          <button
            className="bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-full px-8 py-2 text-lg focus:outline-none"
            onClick={onConfirm}
          >
            OK
          </button>
        </div>
        <button
          className="absolute top-3 right-5 text-gray-400 hover:text-red-500 text-2xl font-bold"
          onClick={onCancel}
          aria-label="Close"
        >×</button>
      </div>
    </div>
  );
}

const CategoryDropdown = ({
  value,
  onChange,
  options,
  placeholder = "Select or type a category...",
}: {
  value: string;
  onChange: (cat: string) => void;
  options: string[];
  placeholder?: string;
}) => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState(value || "");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => {
    setInput(value || "");
  }, [value]);

  const filtered = options.filter(
    (cat) => cat.toLowerCase().includes(input.toLowerCase()) && cat !== input
  );

  return (
    <div className="relative" ref={ref}>
      <label className="block text-sm font-semibold text-gray-700 mb-1"></label>
      <button
        type="button"
        className={`
          w-full text-left px-4 py-3 bg-white border border-blue-200 rounded-xl shadow
          focus:ring-2 focus:ring-blue-300 focus:border-blue-400 text-lg transition
          flex items-center justify-between
        `}
        onClick={() => setOpen((o) => !o)}
        tabIndex={0}
      >
        <span className={input ? "text-gray-800" : "text-gray-400"}>
          {input || placeholder}
        </span>
        <svg className="w-5 h-5 text-blue-400 ml-2" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div
          className="absolute left-0 mt-2 w-full bg-white rounded-2xl shadow-2xl border border-blue-100 z-50 p-2"
          style={{ minWidth: 220 }}
        >
          <input
            type="text"
            className="w-full px-3 py-2 mb-2 border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-200 focus:border-blue-400 text-base"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type or select a category"
            autoFocus
          />
          <div className="flex flex-col">
            {filtered.length === 0 && (
              <div className="px-3 py-2 text-gray-400 text-base">No match. Press Enter to add.</div>
            )}
            {filtered.map((cat) => (
              <button
                key={cat}
                type="button"
                className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-blue-50 text-blue-600 text-base font-semibold transition text-left"
                onClick={() => {
                  setInput(cat);
                  onChange(cat);
                  setOpen(false);
                }}
              >
                {cat}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="w-full mt-2 px-3 py-2 rounded-lg bg-blue-100 text-blue-700 font-semibold hover:bg-blue-200 transition"
            onClick={() => {
              onChange(input);
              setOpen(false);
            }}
          >
            {options.includes(input) ? "Select" : `Add ${input}`}
          </button>
        </div>
      )}
    </div>
  );
};


const filterOptions = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'draft', label: 'Draft' },
];


function FilterDropdown({
  filter,
  setFilter,
}: {
  filter: "all" | "active" | "draft";
  setFilter: (f: "all" | "active" | "draft") => void;
}) {
  return (
    <Listbox value={filter} onChange={setFilter}>
      <div className="relative">
        <Listbox.Button className="flex items-center gap-2 px-6 py-2 bg-white/80 border border-blue-200 rounded-full shadow text-base font-semibold text-[#222] w-40">
          {filterOptions.find(opt => opt.value === filter)?.label}
          <ChevronDown className="w-4 h-4 text-blue-400 ml-auto" />
        </Listbox.Button>
        <Listbox.Options className="absolute mt-2 w-full rounded-xl bg-white shadow-2xl border border-blue-100 z-50">
          {filterOptions.map(opt => (
            <Listbox.Option
              key={opt.value}
              value={opt.value as "all" | "active" | "draft"}
              className={({ active }) =>
                `px-4 py-2 cursor-pointer text-base font-semibold ${
                  active ? 'bg-blue-50 text-blue-600' : 'text-[#222]'
                }`
              }
            >
              {opt.label}
            </Listbox.Option>
          ))}
        </Listbox.Options>
      </div>
    </Listbox>
  );
}

function downloadCSV(products) {
  const headers = [
    "Name", "Category", "Cost Price", "Price", "Quantity", "Description", "Status", "Barcode", "Barcode Type", "Special Prices"
  ];
  const rows = products.map(p => [
    p.name,
    p.category,
    p.costPrice,
    p.price,
    p.quantity,
    p.description,
    p.isActive ? "Active" : "Draft",
    p.barcode ? `'${p.barcode}` : "", // Prefix with single quote for Excel
    p.barcodeType || "",
    Array.isArray(p.priceTiers) && p.priceTiers.length > 0
      ? p.priceTiers.map(tier => `Qty: ${tier.quantity}, Price: ${tier.price}`).join(" | ")
      : ""
  ]);
  const csvContent =
    [headers, ...rows]
      .map(row => row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(","))
      .join("\n");
  const blob = new Blob([csvContent], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "inventory.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const accentColors = [
  "border-l-4 border-blue-400",
  "border-l-4 border-green-400",
  "border-l-4 border-fuchsia-400",
  "border-l-4 border-yellow-400",
  "border-l-4 border-indigo-400",
  "border-l-4 border-pink-400",
];

const iconBgColors = [
  "bg-gradient-to-br from-blue-400 to-blue-600",
  "bg-gradient-to-br from-green-400 to-green-600",
  "bg-gradient-to-br from-fuchsia-400 to-fuchsia-600",
  "bg-gradient-to-br from-yellow-400 to-yellow-600",
  "bg-gradient-to-br from-indigo-400 to-indigo-600",
  "bg-gradient-to-br from-pink-400 to-pink-600",
  "bg-gradient-to-br from-cyan-400 to-cyan-600",
];

const getAccentIdx = (id: string, idx: number) => {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash + idx) % accentColors.length;
};

const InventoryManagement: React.FC = () => {
 
  const {
    products,
    addProduct,
    updateProduct,
    deleteProduct,
  } = useData();


  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showBarcodeModal, setShowBarcodeModal] = useState(false);
const [selectedBarcode, setSelectedBarcode] = useState<string | null>(null);
const allCategories = Array.from(new Set(products.map(p => p.category).filter(Boolean)));
const printRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'draft'>('all');
const [formData, setFormData] = useState<ProductFormData>({
  name: '',
  price: '',
  priceTiers: [],
  costPrice: '',
  quantity: '',
  category: '',
  description: '',
  isActive: false,
  barcodeType: 'EAN13',
  barcode: '',
});
    const { isAdmin } = useAuth();

  if (!isAdmin) {
    return <div className="text-center text-red-500 text-xl mt-10">Access denied.</div>;
  }


const filteredProducts = products.filter(product => {
  const name = product.name || '';
  const category = product.category || '';
  const barcode = product.barcode || '';
  const matchesSearch =
    name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    barcode.toLowerCase().includes(searchTerm.toLowerCase());

  const matchesFilter =
    filter === 'all' ||
    (filter === 'active' && product.isActive) ||
    (filter === 'draft' && !product.isActive);

  return matchesSearch && matchesFilter;
});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const productData = {
      name: formData.name,
      price: parseFloat(formData.price),
   priceTiers: (formData.priceTiers || []).filter(t => t.quantity && t.price).map(t => ({
  quantity: Number(t.quantity),
  price: Number(t.price)
})),
      quantity: parseInt(formData.quantity),
      category: formData.category,
      subCategory: '', // Provide a default value or extend your form to collect this
      costPrice: parseFloat(formData.costPrice),
      description: formData.description,
      isActive: formData.isActive,
      barcode: formData.barcode,
      barcodeType: formData.barcodeType,
    };

    try {
      if (editingProduct && editingProduct.id) {
        await updateProduct(editingProduct.id, productData);
      } else {
        await addProduct(productData);
      }
      setShowModal(false);
      setEditingProduct(null);
      setFormData({
        name: '',
        price: '',
        costPrice: '',
        quantity: '',
        category: '',
        description: '',
        isActive: false,
        barcode: '',
          barcodeType: 'EAN13', // <-- Add this line
           priceTiers: [], // <-- Reset price tiers
      });
    } catch (error) {
      console.error('Error saving product:', error);
    } finally {
      setLoading(false);
    }
  };

const handleEdit = (product: Product) => {
  console.log('Editing product:', product); // <--- Add this
  setEditingProduct(product);
  setFormData({
    name: product.name,
    price: product.price.toString(),
    priceTiers: product.priceTiers
      ? product.priceTiers.map(t => ({
          quantity: t.quantity.toString(),
          price: t.price.toString(),
        }))
      : [],
    costPrice: product.costPrice?.toString() || '',
    quantity: product.quantity.toString(),
    category: product.category,
    description: product.description,
    isActive: product.isActive,
    barcode: product.barcode || '',
    barcodeType: product.barcodeType || 'EAN13',
  });
  setShowModal(true);
};


  const toggleActiveStatus = (productId: string) => {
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
        barcode: product.barcode,
      });
    }
  };
  

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#e0e7ff] via-[#f8fafc] to-[#f8fafc] py-10 px-2">
      {/* Toolbar */}
      <div className="sticky top-0 z-10 bg-white/70 backdrop-blur-lg rounded-xl shadow-md mb-10 px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <h2  className="text-2xl font-extrabold text-indigo-700 tracking-tight">Inventory</h2>
        <div className="flex gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-300" />
            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white/80 text-[#222] rounded-full border border-blue-200 focus:ring-2 focus:ring-blue-200 focus:border-blue-400 shadow transition"
            />
          </div>
          <FilterDropdown filter={filter} setFilter={setFilter} />
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-[#a18cd1] to-[#3ec6e0] text-white px-7 py-2 rounded-full shadow hover:from-[#8f94fb] hover:to-[#4e54c8] transition text-base font-semibold"
          >
            <Plus className="w-5 h-5" />
            Add Product
          </button>
          <button
            onClick={() => downloadCSV(filteredProducts)}
            className="
              bg-gradient-to-r from-[#a18cd1] to-[#3ec6e0]
              text-white px-8 py-2
              rounded-full
              shadow
              text-base font-medium
              hover:from-[#8f94fb] hover:to-[#4e54c8]
              transition-all
              whitespace-nowrap
            "
          >
            Download
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-2xl border border-white/30 overflow-hidden p-2">
        <div className="overflow-x-auto">
          {loading ? (
            <p className="text-center text-gray-500 py-8">Loading products...</p>
          ) : filteredProducts.length === 0 ? (
            <p className="text-center text-gray-500 py-8">No products match your criteria.</p>
          ) : (
            <table className="w-full">
              <thead className="bg-gradient-to-r from-[#e4e9f0] to-[#f0f2f5]">
                <tr>
                  <th className="px-6 py-3 text-left text-base font-extrabold text-gray-700 uppercase tracking-wide">Product</th>
                  <th className="px-6 py-3 text-left text-base font-extrabold text-gray-700 uppercase tracking-wide">Category</th>
                  <th className="px-6 py-3 text-left text-base font-extrabold text-gray-700 uppercase tracking-wide">Cost</th>
                  <th className="px-6 py-3 text-left text-base font-extrabold text-gray-700 uppercase tracking-wide">Price</th>
                  <th className="px-6 py-3 text-left text-base font-extrabold text-gray-700 uppercase tracking-wide">Qty</th>
                  <th className="px-6 py-3 text-left text-base font-extrabold text-gray-700 uppercase tracking-wide">Status</th>
                  <th className="px-6 py-3 text-left text-base font-extrabold text-gray-700 uppercase tracking-wide">Barcode</th>
                  <th className="px-6 py-3 text-left text-base font-extrabold text-gray-700 uppercase tracking-wide">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product, i) => {
                  const accentIdx = getAccentIdx(product.id, i);
                  const accent = accentColors[accentIdx];
                  const iconBg = iconBgColors[accentIdx];
                  const textColor = accent.replace(/border-l-4 /, '').replace('border-', 'text-').replace('-400', '-700');
                  return (
                    <tr
                      key={product.id}
                      className={`
                        ${accent}
                        bg-white/90 even:bg-[#f4f5f7]/90
                        hover:bg-gradient-to-r hover:from-[#e0e7ff]/80 hover:to-[#f8fafc]/80
                        transition
                        relative
                        mb-4
                      `}
                      style={{ borderLeftWidth: 8 }}
                    >
                      {/* Product */}
                      <td className="px-6 py-4 whitespace-nowrap rounded-l-none rounded-r-2xl">
                        <div className="flex items-center gap-3">
                          <span className={`inline-flex items-center justify-center w-10 h-10 rounded-full ${iconBg} shadow-md`}>
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                              <rect x="3" y="7" width="18" height="13" rx="2" />
                              <path d="M16 3v4M8 3v4M3 11h18" />
                            </svg>
                          </span>
                          <span className={`text-lg font-extrabold capitalize tracking-wide ${textColor}`}>{product.name}</span>
                        </div>
                        <div className="text-xs text-gray-400">{product.description}</div>
                      </td>
                      {/* Category */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-4 py-1 text-base font-bold rounded-full shadow-sm ${textColor} bg-[#f0f2f5]`}>
                          {product.category || 'Uncategorized'}
                        </span>
                      </td>
                      {/* Cost */}
                      <td className="px-6 py-4 whitespace-nowrap text-xl font-bold text-gray-700">
                        {product.costPrice ? Number(product.costPrice).toFixed(2) : '0.00'}
                      </td>
                      {/* Price */}
<td className="px-6 py-4 whitespace-nowrap text-xl font-bold text-gray-700">
  {product.priceTiers && product.priceTiers.length > 0 ? (
    <div>
      {product.priceTiers.map((tier, idx) => (
        <div key={idx}>{tier.quantity} for {tier.price} </div>
      ))}
      <div>Single: {product.price} </div>
    </div>
  ) : (
    <span>{product.price} </span>
  )}
</td>
                      {/* Quantity */}
                      <td className="px-6 py-4 whitespace-nowrap text-2xl font-black text-center">
                        <span className={product.quantity < 10 ? "text-red-500" : "text-green-600"}>
                          {product.quantity}
                        </span>
                      </td>
                      {/* Status */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 text-lg font-bold rounded-full shadow-sm
                          ${product.isActive ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                          {product.isActive ? 'Active' : 'Draft'}
                        </span>
                      </td>
                 <td>
  {typeof product.barcode === 'string' && product.barcode
    ? (
      <div
        style={{ cursor: 'pointer', display: 'inline-block' }}
        onClick={() => {
          setSelectedBarcode(product.barcode);
          setShowBarcodeModal(true);
        }}
        title="Click to enlarge"
      >
  <Barcode
  value={product.barcode}
  format={getBarcodeFormat(product.barcodeType)}
  width={1}
  height={30}
  fontSize={10}
/>
      </div>
    )
    : <span style={{ color: 'red' }}>No barcode</span>
  }
</td>
                      {/* Actions */}
                      <td className="px-6 py-4 whitespace-nowrap relative rounded-r-2xl">
                        <button
                          onClick={() => setOpenMenuId(product.id)}
                          className="flex items-center gap-2 text-sky-500 hover:text-sky-600 bg-white rounded-full p-2 shadow-sm transition"
                          aria-label="Open actions"
                        >
                          <FolderTree size={20} strokeWidth={2} />
                        </button>
                        {openMenuId === product.id && (
                          <div className="absolute right-0 top-10 z-50 min-w-[280px] bg-white rounded-2xl shadow-2xl border-2 border-blue-200 p-6 animate-fade-in">
                            <div className="flex items-center justify-between mb-4">
                              <span className="font-bold text-lg text-gray-700">Product Menu</span>
                              <button
                                onClick={() => setOpenMenuId(null)}
                                className="text-gray-400 hover:text-red-500 text-2xl font-bold focus:outline-none"
                                aria-label="Close menu"
                              >×</button>
                            </div>
                            <button
                              onClick={() => { setOpenMenuId(null); toggleActiveStatus(product.id); }}
                              className="flex items-center gap-3 w-full px-4 py-3 rounded-lg hover:bg-blue-50 text-blue-600 text-base font-semibold transition"
                            >
                              {product.isActive ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />} {product.isActive ? "Deactivate" : "Activate"}
                            </button>
                            <button
                              onClick={() => { setOpenMenuId(null); handleEdit(product); }}
                              className="flex items-center gap-3 w-full px-4 py-3 rounded-lg hover:bg-indigo-50 text-indigo-600 text-base font-semibold transition"
                            >
                              <Edit3 className="w-5 h-5" /> Edit
                            </button>
                           <button
  onClick={() => { setOpenMenuId(null); setConfirmDeleteId(product.id); }}
  className="flex items-center gap-3 w-full px-4 py-3 rounded-lg hover:bg-red-50 text-red-500 text-base font-semibold transition"
>
  <Trash2 className="w-5 h-5" /> Delete
</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal */}

<ConfirmModal
  open={!!confirmDeleteId}
  title="Notice"
  message="Are you sure you want to delete this product?"
  onConfirm={async () => {
    if (confirmDeleteId) {
      setLoading(true);
      try {
        await deleteProduct(confirmDeleteId);
      } catch (error) {
        console.error('Error deleting product:', error);
      } finally {
        setLoading(false);
        setConfirmDeleteId(null);
      }
    }
  }}
  onCancel={() => setConfirmDeleteId(null)}
/>


{showBarcodeModal && selectedBarcode && (
  <div
    className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
    onClick={() => setShowBarcodeModal(false)}
    style={{ cursor: 'pointer' }}
  >
    <div
      className="bg-white p-6 rounded-lg shadow-lg"
      onClick={e => e.stopPropagation()} // Prevent closing when clicking inside modal
    >
      {/* Barcode with ref for printing */}
      <div ref={printRef}>
       <Barcode
  value={selectedBarcode}
  format={getBarcodeFormat(products.find(p => p.barcode === selectedBarcode)?.barcodeType)}
  width={2}
  height={100}
  fontSize={24}
/>
        <div className="text-center mt-2 text-lg font-bold">{selectedBarcode}</div>
      </div>
      <div className="flex justify-center gap-4 mt-4">
        <button
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          onClick={() => setShowBarcodeModal(false)}
        >
          Close
        </button>
        <button
          className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
          onClick={() => {
            if (!printRef.current) return;
            const printContents = printRef.current.innerHTML;
            const win = window.open('', '', 'height=400,width=600');
            if (!win) return;
            win.document.write('<html><head><title>Print Barcode</title></head><body>');
            win.document.write(printContents);
            win.document.write('</body></html>');
            win.document.close();
            win.print();
          }}
        >
          Print
        </button>
      </div>
    </div>
  </div>
)}

      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white/80 backdrop-blur-2xl rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto relative scale-100 opacity-100 animate-fade-in transition-all">
            {/* Close button */}
            <button
              onClick={() => {
                setShowModal(false);
                setEditingProduct(null);
                setFormData({
                  name: '',
                  price: '',
                  costPrice: '',
                  quantity: '',
                  category: '',
                  description: '',
                  isActive: false,
                  barcode: '',
                  barcodeType: 'EAN13', // <-- Add this line
                  priceTiers: [], // <-- Add this line to fix the error
                });
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-red-500 text-2xl font-bold focus:outline-none"
              aria-label="Close"
              type="button"
            >
              ×
            </button>
            <div className="p-8">
              <h3 className="text-2xl font-black text-indigo-700 mb-6 tracking-tight flex items-center gap-2">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h3>
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Barcode Field */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Barcode</label>
                  <div className="flex items-center gap-2">
                   <input
  type="text"
  value={formData.barcode}
  onChange={e => setFormData({ ...formData, barcode: e.target.value })}
  placeholder="Scan or type barcode, or click Generate"
/>
                   <button
  type="button"
  onClick={() => setFormData({ ...formData, barcode: generateBarcode(formData.barcodeType) })}
  className="px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
>
  Generate
</button>
                  </div>

                  <div>
  <label className="block text-sm font-semibold text-gray-700 mb-1">Barcode Type</label>
  <select
    value={formData.barcodeType}
    onChange={e => setFormData({ ...formData, barcodeType: e.target.value })}
    className="px-3 py-2 border border-blue-200 rounded-lg"
  >
<option value="EAN13">EAN-13 (Retail, 13 digits)</option>
<option value="CODE128">Code128 (Internal/Custom)</option>
<option value="UPC">UPC-A (US Retail, 12 digits)</option>
<option value="CODE39">Code39 (Industry, letters/numbers)</option>
<option value="ITF">ITF-14 (Cartons, 14 digits)</option> {/* <-- Use ITF */}
<option value="MSI">MSI (Numeric, warehouses)</option>
<option value="Pharmacode">Pharmacode (Pharma)</option>
  </select>
</div>
           {formData.barcode && !isValidBarcodeValue(formData.barcode, formData.barcodeType) && (
  <div className="text-red-500 text-sm mt-1">
    Invalid value for {formData.barcodeType}.
    {formData.barcodeType === "EAN13" && " EAN-13 requires exactly 13 digits (numbers only)."}
    {formData.barcodeType === "UPC" && " UPC requires exactly 12 digits (numbers only)."}
    {formData.barcodeType === "ITF14" && " ITF-14 requires exactly 14 digits (numbers only)."}
    {formData.barcodeType === "MSI" && " MSI requires only digits."}
    {formData.barcodeType === "Pharmacode" && " Pharmacode requires only digits."}
  </div>
)}

{formData.barcode && isValidBarcodeValue(formData.barcode, formData.barcodeType) && (
  <BarcodePrintSection
    barcodeValue={formData.barcode}
    format={formData.barcodeType}
     onFormatChange={() => {}} // or your actual handler
  />
)}
                </div>
                {/* Other Fields */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Product Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-3 bg-white/80 border border-blue-200 rounded-xl focus:ring-2 focus:ring-blue-300 focus:border-blue-400 text-lg shadow transition"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Cost Price</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.costPrice}
                    onChange={(e) => setFormData({ ...formData, costPrice: e.target.value })}
                    className="w-full px-4 py-3 bg-white/80 border border-blue-200 rounded-xl focus:ring-2 focus:ring-blue-300 focus:border-blue-400 text-lg shadow transition"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Price</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-4 py-3 bg-white/80 border border-blue-200 rounded-xl focus:ring-2 focus:ring-blue-300 focus:border-blue-400 text-lg shadow transition"
                    required
                  />
                </div>

<div>
  <label className="block text-sm font-semibold text-gray-700 mb-1">Special Prices (optional)</label>
  {(formData.priceTiers || []).map((tier, idx) => (
    <div key={idx} className="flex gap-2 mb-2">
      <input
        type="number"
        min={1}
        value={tier.quantity}
        onChange={e => {
          const newTiers = [...formData.priceTiers];
          newTiers[idx].quantity = parseInt(e.target.value);
          setFormData({ ...formData, priceTiers: newTiers });
        }}
        className="w-20 px-2 py-1 border rounded"
        placeholder="Qty"
      />
      <input
        type="number"
        min={0}
        value={tier.price}
        onChange={e => {
          const newTiers = [...formData.priceTiers];
          newTiers[idx].price = parseFloat(e.target.value);
          setFormData({ ...formData, priceTiers: newTiers });
        }}
        className="w-28 px-2 py-1 border rounded"
        placeholder="Price"
      />
      <button
        type="button"
        onClick={() => {
          const newTiers = [...formData.priceTiers];
          newTiers.splice(idx, 1);
          setFormData({ ...formData, priceTiers: newTiers });
        }}
        className="text-red-500"
      >×</button>
    </div>
  ))}
  <button
    type="button"
onClick={() => setFormData({
  ...formData,
  priceTiers: [...formData.priceTiers, { quantity: '', price: '' }]
})}
    className="text-blue-500 underline"
  >Add Special Price</button>
</div>



                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Quantity</label>
                  <input
                    type="number"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    className="w-full px-4 py-3 bg-white/80 border border-blue-200 rounded-xl focus:ring-2 focus:ring-blue-300 focus:border-blue-400 text-lg shadow transition"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Category</label>
                <div>
  <CategoryDropdown
    value={formData.category}
    onChange={cat => setFormData({ ...formData, category: cat })}
    options={allCategories}
  />
</div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-4 py-3 bg-white/80 border border-blue-200 rounded-xl focus:ring-2 focus:ring-blue-300 focus:border-blue-400 text-lg shadow transition"
                    rows={3}
                  />
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="isActive"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="h-5 w-5 text-indigo-600 focus:ring-indigo-400 border-gray-300 rounded"
                  />
                  <label htmlFor="isActive" className="ml-2 text-sm text-gray-900 font-semibold">Show product in POS</label>
                </div>
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setEditingProduct(null);
                      setFormData({
                        name: '',
                        price: '',
                        costPrice: '',
                        quantity: '',
                        category: '',
                        description: '',
                        isActive: false,
                        barcode: '',
                          barcodeType: 'EAN13', // <-- Add this line
                          priceTiers: [], // <-- Reset price tiers
                      });
                    }}
                    className="px-5 py-2 text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-gradient-to-r from-[#a18cd1] to-[#3ec6e0] text-white rounded-xl shadow hover:from-[#8f94fb] hover:to-[#4e54c8] transition"
                  >
                    {editingProduct ? 'Update' : 'Add'} Product
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryManagement;
