import React, { useEffect, useState } from 'react';
import { useData } from '../../contexts/DataContext';
import { Folder, Tag, Search, X, Archive, BarChart3, Package, Users, Menu } from 'lucide-react';
import { Product } from '../../types';
import InventoryManagement from './InventoryManagement';
import UserManagement from './UserManagement';
import ReportsSection from './ReportsSection';
import DashboardModal from './DashboardModal';
import DashboardCards from './DashboardCards';
import { Trash2 } from 'lucide-react'; // Add this import at the top
import DeletedBills from '../DeletedBills'; // Adjust path if needed
import axios from 'axios';


const accentColors = [
  { border: "border-l-8 border-yellow-500", text: "text-yellow-700", icon: "text-yellow-500", bg: "bg-yellow-50",dot: 'bg-yellow-500' },
  { border: "border-l-8 border-blue-500", text: "text-blue-700", icon: "text-blue-500", bg: "bg-blue-50" ,dot: 'bg-blue-500' },
  { border: "border-l-8 border-green-500", text: "text-green-700", icon: "text-green-500", bg: "bg-green-50", dot: 'bg-greem-500' },
  { border: "border-l-8 border-fuchsia-500", text: "text-fuchsia-700", icon: "text-fuchsia-500", bg: "bg-fuchsia-50", dot: 'bg-fuchsia-500' },
  { border: "border-l-8 border-indigo-500", text: "text-indigo-700", icon: "text-indigo-500", bg: "bg-indigo-50", dot: 'bg-indigo-500' },
  { border: "border-l-8 border-pink-500", text: "text-pink-700", icon: "text-pink-500", bg: "bg-pink-50" , dot: 'bg-pink-500'},
];

function getColorForProduct(productId: string) {
  let hash = 0;
  for (let i = 0; i < productId.length; i++) {
    hash = productId.charCodeAt(i) + ((hash << 5) - hash);
  }
  return accentColors[Math.abs(hash) % accentColors.length];
}

type TabType = 'dashboard' | 'inventory' | 'categories' | 'users' | 'reports' | 'deletedbills';





// --- CategoryList Component ---
const CategoryList: React.FC = () => {
  const { products } = useData();
  const categories = Array.from(new Set(products.map(p => p.category).filter(Boolean)));
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedSubCategory, setSelectedSubCategory] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [productSearch, setProductSearch] = useState('');
  const [categorySearch, setCategorySearch] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const subCategories = selectedCategory
    ? Array.from(new Set(products.filter(p => p.category === selectedCategory).map(p => p.subCategory).filter(Boolean)))
    : [];

  // Hamburger menu button for mobile
  const SidebarToggleButton = (
    <button
      className="md:hidden fixed top-4 left-4 z-50 bg-white rounded-full shadow p-2"
      onClick={() => setSidebarOpen(true)}
      aria-label="Open sidebar"
      type="button"
    >
      <Menu className="w-6 h-6 text-indigo-600" />
    </button>
  );

  // Sidebar content
  const Sidebar = (
   <aside
  className={`
    fixed md:static top-0 left-0 z-40
    bg-white/80 backdrop-blur-lg rounded-2xl shadow-lg p-6
    min-w-[220px] max-w-xs
    transition-transform duration-300
    ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
    md:translate-x-0
    mr-8
    flex flex-col
  `}
  style={{ width: 260 }}
>
  {/* Close button for mobile */}
  <button
    className="md:hidden absolute top-4 right-4 text-gray-400 hover:text-indigo-600"
    onClick={() => setSidebarOpen(false)}
    aria-label="Close sidebar"
    type="button"
  >
    <X className="w-6 h-6" />
  </button>
  {/* Search bar at the very top */}
  <div className="mb-4 flex items-center justify-center">
  <div className="flex items-center w-44 bg-white/80 border border-blue-200 rounded-xl shadow-sm px-3 py-2 backdrop-blur-md">
    <Search className="w-4 h-4 text-blue-300 mr-2" />
    <input
      type="text"
      placeholder="Search categories..."
      value={categorySearch}
      onChange={e => setCategorySearch(e.target.value)}
      className="w-full bg-transparent border-0 focus:ring-0 text-gray-700 placeholder:text-blue-300 outline-none text-sm"
    />
  </div>
</div>
  <div className="flex items-center mb-6">
    <Folder className="w-6 h-6 text-indigo-700 mr-2" />
    <span  className="text-2xl font-extrabold text-indigo-700 tracking-tight">Categories</span>
  </div>
  {/* Only the list is scrollable and has a max height */}
  <ul
    className="space-y-2 flex-1 overflow-y-auto"
    style={{ maxHeight: 'calc(100vh - 220px)' }} // adjust 220px as needed for your header/search
  >
    {categories
      .filter(cat => cat.toLowerCase().includes(categorySearch.toLowerCase()))
      .map((cat, idx) => (
        <li key={cat}>
          <button
            onClick={() => {
              setSelectedCategory(cat);
              setSelectedSubCategory(null);
              setSelectedProduct(null);
              setProductSearch('');
              setSidebarOpen(false); // close sidebar on mobile after selection
            }}
            className={`w-full flex items-center px-3 py-2 rounded-lg transition-colors font-medium
              ${selectedCategory === cat ? 'bg-indigo-100 text-indigo-700' : 'hover:bg-gray-100 text-gray-700'}`}
          >
            <span className={`mr-2 w-2 h-2 rounded-full ${accentColors[idx % accentColors.length].dot}`}></span>
            {cat}
            <span className="ml-auto text-xs text-gray-400">
              {products.filter(p => p.category === cat).length}
            </span>
          </button>
        </li>
      ))}
  </ul>
</aside>
  );

  if (selectedProduct) {
    return (
     <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
  <div
    className="
      bg-gradient-to-br from-indigo-100/80 via-white/90 to-blue-100/80
      border border-white/40
      rounded-2xl shadow-2xl p-8 max-w-lg w-full relative
      backdrop-blur-xl
      flex flex-col items-center text-center
      animate-fade-in
    "
    style={{ boxShadow: "0 8px 32px 0 rgba(60,60,120,0.15)" }}
  >
    <button
      onClick={() => setSelectedProduct(null)}
      className="absolute top-4 right-4 text-gray-400 hover:text-indigo-600 text-2xl font-bold"
      aria-label="Close"
    >
      <X className="w-6 h-6" />
    </button>
    <div className="flex items-center justify-center mb-4">
      <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-br from-indigo-400 to-blue-400 shadow-lg mr-3">
        <Tag className="w-7 h-7 text-white" />
      </span>
      <h4 className="text-2xl font-extrabold text-indigo-700 drop-shadow">{selectedProduct.name}</h4>
    </div>
    <div className="mb-2 uppercase text-xs font-bold tracking-widest text-indigo-500">
      {selectedProduct.category}
      {selectedProduct.subCategory && (
        <span className="text-blue-400"> &gt; {selectedProduct.subCategory}</span>
      )}
    </div>
    <div className="mb-2 flex gap-6 justify-center">
      <div>
        <span className="block text-xs text-gray-500 font-bold">Price</span>
        <span className="block text-xl font-extrabold text-blue-600">{selectedProduct.price.toFixed(2)}</span>
      </div>
      <div>
        <span className="block text-xs text-gray-500 font-bold">Cost</span>
        <span className="block text-xl font-extrabold text-indigo-600">{selectedProduct.costPrice.toFixed(2)}</span>
      </div>
      <div>
        <span className="block text-xs text-gray-500 font-bold">Qty</span>
        <span className={`block text-xl font-extrabold ${selectedProduct.quantity < 10 ? 'text-red-500' : 'text-green-600'}`}>{selectedProduct.quantity}</span>
      </div>
    </div>
    <div className="mb-2">
      <span className={`
        px-4 py-1 rounded-full text-sm font-bold shadow
        ${selectedProduct.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}
      `}>
        {selectedProduct.isActive ? 'Active' : 'Inactive'}
      </span>
    </div>
    <div className="mt-4 text-base text-gray-600 italic max-w-xs mx-auto">
      {selectedProduct.description || <span className="text-gray-300">No description</span>}
    </div>
  </div>
</div>
    );
  }

 if (!selectedCategory) {
    const filteredCategories = categories.filter(cat =>
      cat.toLowerCase().includes(categorySearch.toLowerCase())
    );

    return (
      
        <div className="min-h-screen bg-gradient-to-br from-[#e0e7ff] via-[#f8fafc] to-[#f8fafc]">
  {/* Sticky Glassy Toolbar */}
  <div className="sticky top-0 z-10 bg-white/70 backdrop-blur-lg rounded-xl shadow-md mb-8 px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
    <h2  className="text-2xl font-extrabold text-indigo-700 tracking-tight">Product Categories</h2>
    <div className="flex items-center w-full sm:w-auto">
      <div className="flex items-center ml-0 sm:ml-6 bg-white rounded-full shadow px-4 py-2 w-full sm:w-64 border border-blue-200">
        <Search className="w-5 h-5 text-blue-400 mr-1" />
        <input
          type="text"
          placeholder="Search categories..."
          value={categorySearch}
          onChange={e => setCategorySearch(e.target.value)}
          className="w-full bg-transparent border-0 focus:ring-0 text-gray-700 placeholder-gray-400 outline-none"
        />
      </div>
    </div>
  </div>
        {/* Horizontal, dashboard-style cards */}
        <div className="flex flex-wrap gap-8 justify-center">
          {filteredCategories.length === 0 && (
            <div className="col-span-full text-gray-500 text-center">No categories found.</div>
          )}
          {filteredCategories.map((cat, idx) => {
            const color = accentColors[idx % accentColors.length];
            return (
              <div
                key={cat}
                className={`
                  relative rounded-2xl  bg-white  shadow-lg transition-all duration-300 cursor-pointer
                  w-[240px] h-[140px] flex flex-col items-start justify-center px-6 py-4
                  ${color.border}
                  hover:scale-105 hover:shadow-2xl
                `}
                onClick={() => setSelectedCategory(cat)}
                style={{ boxShadow: "0 4px 16px 0 rgba(60,60,120,0.10)" }}
              >
                {/* Icon and Name Row */}
                <div className="flex items-center mb-1">
                  <span className={`inline-flex items-center justify-center w-9 h-9 rounded-full bg-white shadow ${color.icon} mr-2`}>
                    <Tag className={`w-5 h-5 ${color.icon}`} />
                  </span>
                  <span className={`text-lg font-extrabold capitalize tracking-wide ${color.text}`}>{cat}</span>
                </div>
                {/* Sub-label */}
                <div className={`uppercase text-xs font-bold tracking-widest mb-1 ${color.text}`}>
                  Category
                </div>
                {/* Product Count */}
                <div className={`text-2xl font-extrabold mb-1 ${color.text}`}>
                  {products.filter(p => p.category === cat).length}
                </div>
                <div className="text-xs text-gray-500 mb-1">
                  {products.filter(p => p.category === cat).length === 1 ? 'Product' : 'Products'}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  if (selectedCategory && selectedSubCategory) {
    const filteredProducts = products
      .filter(p => p.category === selectedCategory && p.subCategory === selectedSubCategory)
      .filter(p => p.name.toLowerCase().includes(productSearch.toLowerCase()));
    return (

      <div className="min-h-screen bg-gradient-to-br from-[#e0e7ff] via-[#f8fafc] to-[#f8fafc]">  
      
      <div className="flex">
        {SidebarToggleButton}
        {Sidebar}
        <main className="flex-1 p-8 ml-0 md:ml-0">
  <button
  onClick={() => setSelectedCategory(null)}
  className="
    inline-flex items-center gap-2 px-7 py-2
    rounded-full
    bg-gradient-to-r from-[#a18cd1] to-[#3ec6e0]
    text-white font-medium text-base
    shadow
    hover:from-[#8f94fb] hover:to-[#4e54c8]
    transition-all
    mb-8
  "
>
  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
  </svg>
  Back to categories
</button>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-2xl font-bold">Products in "{selectedCategory} &gt; {selectedSubCategory}"</h3>
            <div className="flex items-center bg-white rounded-lg shadow px-3 py-2">
              <Search className="w-4 h-4 text-gray-400 mr-2" />
              <input
                type="text"
                placeholder="Search products by name..."
                value={productSearch}
                onChange={e => setProductSearch(e.target.value)}
                className="w-full max-w-xs px-2 py-1 border-0 focus:ring-0 text-gray-700"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
            {filteredProducts.length === 0 && (
              <div className="col-span-full text-gray-500 text-center">No products found.</div>
            )}
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className={`
                  rounded-2xl shadow-lg
                  bg-gradient-to-br ${getColorForProduct(product.id)} bg-opacity-80
                  hover:scale-105 hover:shadow-2xl transition-all
                  in-h-screen bg-gradient-to-br from-[#e0e7ff] via-[#f8fafc] to-[#f8fafc]
                `}
                onClick={() => setSelectedProduct(product)}
              >
                <div className="flex items-center mb-2">
                  <Tag className="w-5 h-5 text-white mr-2" />
                  <span className="text-lg font-bold text-white">{product.name}</span>
                </div>
                <div className="text-xs text-white mb-1">{product.category}{product.subCategory && ` > ${product.subCategory}`}</div>
                <div className="flex gap-4 mb-1 text-white">
                  <span>Price: <span className="font-semibold">${product.price.toFixed(2)}</span></span>
                  <span>Cost: <span className="font-semibold">${product.costPrice.toFixed(2)}</span></span>
                </div>
                <div className="text-xs text-white mb-2">{product.description}</div>
                <span className={`text-xs font-semibold ${product.isActive ? 'text-green-200' : 'text-red-200'}`}>
                  {product.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            ))}
          </div>
        </main>
      </div>
      </div>
    );
  }


  const colorSets = [
  "from-blue-400/80 to-blue-600/70",
  "from-yellow-400/80 to-yellow-600/70",
  "from-green-400/80 to-green-600/70",
  "from-fuchsia-400/80 to-fuchsia-600/70",
  "from-indigo-400/80 to-indigo-600/70",
  "from-pink-400/80 to-pink-600/70",
  "from-cyan-400/80 to-cyan-600/70",
  "from-orange-400/80 to-orange-600/70",
  "from-purple-400/80 to-purple-600/70",
  "from-teal-400/80 to-teal-600/70",
  "from-emerald-400/80 to-emerald-600/70",
  "from-lime-400/80 to-lime-600/70",
  "from-rose-400/80 to-rose-600/70",
  "from-violet-400/80 to-violet-600/70",
  "from-red-400/80 to-red-600/70",
];

function getColorIdx(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash) % colorSets.length;
}
  

  if (selectedCategory) {
    const filteredProducts = products
      .filter(p => p.category === selectedCategory && !p.subCategory)
      .filter(p => p.name.toLowerCase().includes(productSearch.toLowerCase()));
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#e0e7ff] via-[#f8fafc] to-[#f8fafc]">  
      <div className="flex">
        {SidebarToggleButton}
        {Sidebar}
        <main className="flex-1 p-8 ml-0 md:ml-0">
       
          
          <button

  onClick={() => setSelectedCategory(null)}
  className="
    inline-flex items-center gap-2 px-7 py-2
    rounded-full
    bg-gradient-to-r from-[#a18cd1] to-[#3ec6e0]
    text-white font-medium text-base
    shadow
    hover:from-[#8f94fb] hover:to-[#4e54c8]
    transition-all
    mb-8
  "
>
  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
  </svg>
  Back to Categories
</button>
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-2xl font-bold">Products in "{selectedCategory}"</h3>
            <div className="flex items-center bg-white/80 shadow-lg rounded-full px-4 py-2 w-full max-w-sm">
              <Search className="w-5 h-5 text-indigo-400 mr-2" />
              <input
                type="text"
                placeholder="Search products by name..."
                value={productSearch}
                onChange={e => setProductSearch(e.target.value)}
                className="w-full bg-transparent border-0 focus:ring-0 text-gray-700 placeholder-gray-400"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8"></div>
            {filteredProducts.length === 0 && (
              <div className="col-span-full text-gray-500 text-center">No products found.</div>
            )}

     
         <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
  {filteredProducts.map((product, idx) => {
    const colorIdx = getColorIdx(product.id + product.name);
    const cardGradient = colorSets[colorIdx] || colorSets[idx % colorSets.length];

     return (
      <div
        key={product.id}
        className={`
          relative rounded-2xl shadow-lg
          bg-gradient-to-br ${cardGradient}
          backdrop-blur-lg
          border border-white/30
          hover:scale-105 hover:shadow-2xl transition-all
          flex flex-col items-start justify-center min-h-[200px] p-7 cursor-pointer
          overflow-hidden
        `}
        style={{
          boxShadow: "0 8px 32px 0 rgba(60,60,120,0.10)",
        }}
        onClick={() => setSelectedProduct(product)}
      >
        {/* Shine overlay */}
        <div className="absolute inset-0 rounded-2xl pointer-events-none"
          style={{
            background: "linear-gradient(120deg,rgba(255,255,255,0.22) 0%,rgba(255,255,255,0.08) 100%)"
          }}
        />
        {/* Icon and Name */}
        <div className="flex items-center mb-3 relative z-10">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/30 shadow mr-3">
            <Tag className="w-6 h-6 text-white/90" />
          </span>
           <span className="block text-4xl font-extrabold text-white drop-shadow">
            {product.name}
          </span>
        </div>
        {/* Category/Subcategory */}
        <div className="uppercase text-xs font-bold tracking-widest mb-2 text-white/80 relative z-10">
          {product.category}{product.subCategory && ` > ${product.subCategory}`}
        </div>
        {/* Price/Cost Row */}
        <div className="flex gap-8 mb-2 relative z-10 w-full">
          <div>
            <span className="block text-sm text-white/80 font-extrabold">Price:</span>
            <span className="block text-2xl font-extrabold text-white drop-shadow">{product.price.toFixed(2)}</span>
          </div>
          <div>
            <span className="block text-sm text-white/80 font-semibold">Cost:</span>
            <span className="block text-2xl font-extrabold text-white drop-shadow">{product.costPrice.toFixed(2)}</span>
          </div>
        </div>
        {/* Description */}
        <div className="text-xs text-white/80 mb-2 relative z-10 italic">{product.description}</div>
        {/* Status */}
        <span className={`
          text-xs font-semibold relative z-10 px-3 py-1 rounded-full
          ${product.isActive ? 'bg-green-400/80 text-white' : 'bg-red-400/80 text-white'}
        `}>
          {product.isActive ? 'Active' : 'Inactive'}
        </span>
      </div>
    );
  })}
</div>
        </main>
      </div>
      </div>
    );
  }

  return null;
};

// --- AdminDashboard Component ---
const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
 const [, setHasUnviewedDeletedBills] = useState(true);
  const [modalData, setModalData] = useState<{ type: string; isOpen: boolean }>({ type: '', isOpen: false });
  const { getDashboardStats } = useData();
  const stats = getDashboardStats();
const [selectedPeriod, setSelectedPeriod] = useState<'today' | 'month' | 'all' | 'custom'>('today');
const [selectedStartDate, setSelectedStartDate] = useState<Date | null>(null);
const [selectedEndDate, setSelectedEndDate] = useState<Date | null>(null);



  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'inventory', label: 'Inventory', icon: Package },
    { id: 'categories', label: 'Categories', icon: Folder },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'deletedbills', label: 'Deleted Bills', icon: Trash2 },

    { id: 'reports', label: 'Reports', icon: Archive },
  ];

const handleCardClick = (
  cardType: string,
  period: 'today' | 'month' | 'all' | 'custom',
  startDate: Date | null,
  endDate: Date | null
) => {
  setModalData({ type: cardType, isOpen: true });
  setSelectedPeriod(period);
  setSelectedStartDate(startDate);
  setSelectedEndDate(endDate);
};

  const closeModal = () => {
    setModalData({ type: '', isOpen: false });
  };
const [allDeletedBillIds, setAllDeletedBillIds] = useState<string[]>([]);
const [lastSeenDeletedBillIds, setLastSeenDeletedBillIds] = useState<string[]>(() =>
  JSON.parse(localStorage.getItem('lastSeenDeletedBillIds') || '[]')
);


  return (
    <div className="bg-gradient-to-br from-[#e0e7ff] via-[#f8fafc] to-[#f8fafc] rounded-3xl shadow-2xl p-8 mx-auto my-8 max-w-7xl">
      
      
     <div className="mb-8 flex justify-center">
  <nav
    className="
      flex space-x-2
      bg-white
      rounded-xl
      shadow
      px-2 py-2
      border border-gray-200
    "
    // No minWidth/maxWidth!
  >
    {tabs.map((tab) => {
      const Icon = tab.icon;
      const isActive = activeTab === tab.id;
      return (
        <button
          key={tab.id}
          onClick={() => setActiveTab(tab.id as TabType)}
          className={`
            flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition
            ${isActive
              ? 'bg-gray-100 text-indigo-600 shadow border border-indigo-200'
              : 'text-gray-700 hover:bg-indigo-600 hover:text-white'
            }
            focus:outline-none
            group
          `}
        >
          <Icon
            className={`
              w-5 h-5 transition
              ${isActive
                ? 'text-indigo-500'
                : 'text-gray-400 group-hover:text-white group-hover:drop-shadow'
              }
            `}
          />
<span
  className={`
    transition
    ${isActive ? 'font-bold' : ''}
    relative
  `}
>
  {tab.label}
  {tab.id === 'deletedbills' && (
    (() => {
      const unseenCount = allDeletedBillIds.filter(id => !lastSeenDeletedBillIds.includes(id)).length;
      return unseenCount > 0 ? (
        <span className="absolute -top-2 -right-4 min-w-[18px] h-5 bg-red-500 text-white text-xs rounded-full border-2 border-white flex items-center justify-center px-1">
          {unseenCount}
        </span>
      ) : null;
    })()
  )}
</span>
        </button>
      );
    })}
  </nav>
</div>
      

      <div className="space-y-6">
        {activeTab === 'dashboard' && (
          <DashboardCards stats={stats} onCardClick={handleCardClick} />
        )}

        {activeTab === 'inventory' && (
          <>
            <InventoryManagement />
          </>
        )}

        {activeTab === 'users' && <UserManagement />}

        {activeTab === 'reports' && <ReportsSection />}

        {activeTab === 'categories' && <CategoryList />}

      </div>

     <DashboardModal
  type={modalData.type}
  isOpen={modalData.isOpen}
  onClose={closeModal}
  period={selectedPeriod}
  startDate={selectedStartDate}
  endDate={selectedEndDate}
/>
    </div>
  );
};

export default AdminDashboard;
