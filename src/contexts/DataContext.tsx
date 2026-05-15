import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { Product, Sale, User, DashboardStats, ProductAnalytics, UserSalesStats, UserUpdatePayload } from '../types/index.js';
import { useAuth } from './AuthContext.js';
import { useInventoryRealtime } from '../hooks/useInventoryRealtime.js';




const apiUrl = import.meta.env.VITE_API_URL;




interface SalesFilter {
  startDate: string;
  endDate: string;
  dateRange?: 'all' | 'today' | 'week' | 'month' | 'year';
  productName?: string;
  userName?: string;
  includeRefunded?: boolean;
}

export type SaleRequest = {
  userId: string;
  items: { productId: string; quantity: number; itemDiscount: number }[];
  amountPaid: number;
  lastEditedBy?: string;
  lastEditedAt?: string;
};

type BackendProduct = {
  priceTiers: never[];
  BarcodeType: string | undefined;
  barcode: string | null;
  Id: string;
  Name: string;
  costPrice: number;
  Price: number;
  Quantity: number;
  Category: string;
  Description?: string;
  IsActive: boolean;
  CreatedAt: string;
  UpdatedAt: string;
  
};

type BackendUser = {
  Id: string;
  Username: string;
  Role: 'admin' | 'user';
  IsActive: boolean;
  CreatedAt: string;
  LastLogin?: string;
  IsOnline?: boolean;
};

type BackendSaleItem = {
  Id: string;
  DistributedDiscount: number;
  PerItemDiscount: number;
  ProductId: string;
  ProductName: string;
  ProductPrice: number;
  CostPrice: number;
  Quantity: number;
  ItemDiscount: number;
  LineTotal: number;
  RefundedQuantity?: number;
};

type BackendSale = {
  refunded: boolean;
  amountReturned: number;
  id: string;
  userId: string;
  userUsername: string;
  totalAmount: number;
  discount: number;
  amountPaid: number;
  timestamp: string;
  isLocked?: boolean;
  isFinalized?: boolean;
  isExchanged?: boolean;
  items: BackendSaleItem[];
};

interface DataContextType {
  products: Product[];
  sales: Sale[];
  users: User[];
  currentUserProfile: User | null;
  addProduct: (product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  addSale: (sale: SaleRequest) => Promise<{ message: string; id: string; saleId?: string; }>; 
  refundSale: (saleId: string, refundedBy: string) => void;
  addUser: (user: Omit<User, 'id' | 'createdAt'>) => Promise<void>;
  changePassword: (id: string, currentPassword: string, newPassword: string) => Promise<void>;
  updateUser: (id: string, updates: UserUpdatePayload) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  getDashboardStats: () => DashboardStats;
  updateProductQuantity: (productId: string, quantity: number) => void;
  getProductAnalytics: () => ProductAnalytics[];
  getUserSalesStats: () => UserSalesStats[];
  getDetailedSalesByFilter: (filter: SalesFilter) => Sale[];
  fetchProducts: () => Promise<void>;
  fetchUsers: () => Promise<void>;
  fetchCurrentUserProfile: () => Promise<void>;
  fetchUserSales: (userId: string) => Promise<void>;
  fetchSales: () => Promise<void>;
  setSales: React.Dispatch<React.SetStateAction<Sale[]>>;
  updateSale: (id: string, saleData: SaleRequest) => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const useData = () => {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};

// --- MAP BACKEND SALES TO FRONTEND SHAPE ---
const mapBackendSale = (backendSale: BackendSale): Sale => ({
  id: backendSale.id,
  userId: backendSale.userId,
  userUsername: backendSale.userUsername,
  totalAmount: backendSale.totalAmount,
  discount: backendSale.discount,
  amountPaid: backendSale.amountPaid,
  amountReturned: backendSale.amountReturned,
  refunded: backendSale.refunded,
  isLocked: backendSale.isLocked ?? false,
  isFinalized: backendSale.isFinalized ?? false,
  isExchanged: backendSale.isExchanged ?? false,
  timestamp: backendSale.timestamp,
  items: backendSale.items.map((item: BackendSaleItem) => ({
    id: item.Id || item.ProductId,
    product: {
      id: item.ProductId,
      name: item.ProductName,
      price: item.ProductPrice,
      costPrice: item.CostPrice,
      category: '',
      subCategory: '',
      description: '',
      isActive: true,
      quantity: 0,
      createdAt: '',
      updatedAt: '',
    },
    quantity: item.Quantity,
    discount: item.PerItemDiscount ?? item.ItemDiscount ?? 0,
    perItemDiscount: item.PerItemDiscount ?? 0,
    distributedDiscount: item.DistributedDiscount ?? 0,
    itemDiscount: item.ItemDiscount ?? 0,
    // Add these fields to match SaleItem type:
    CostPrice: item.CostPrice,
    lineTotal: item.LineTotal,
    ProductPrice: item.ProductPrice,
    ProductName: item.ProductName,
  })),
  deletedBy: undefined,
  deletedAt: undefined,
  isDeleted: undefined
});

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUserProfile, setCurrentUserProfile] = useState<User | null>(null);
  const { currentUser } = useAuth();
  



  // --- PRODUCTS ---
  const fetchProducts = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const response = await axios.get(`${apiUrl}/api/products`,{
        headers: { Authorization: `Bearer ${token}` }
      });
      const backendProducts: BackendProduct[] = response.data;
const normalizedProducts: Product[] = backendProducts.map((product): Product => ({
  id: product.Id,
  name: product.Name,
  price: product.Price,
  costPrice: product.costPrice,
  quantity: product.Quantity,
  category: product.Category,
  description: product.Description ?? '',
  isActive: product.IsActive,
  createdAt: product.CreatedAt,
  updatedAt: product.UpdatedAt,
  subCategory: '',
  barcode: product.barcode,
    barcodeType: product.BarcodeType, // <-- Add this line!
    priceTiers: product.priceTiers || [], // <-- THIS LINE IS CRUCIAL!
}));
      setProducts(normalizedProducts);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

const updateSale = async (id: string, saleData: SaleRequest) => {
  const token = localStorage.getItem('token');
  if (!token) return;
  await axios.put(`${apiUrl}/api/sales/${id}`, saleData, {
    headers: { Authorization: `Bearer ${token}` }
  });
  await fetchSales(); // Refresh sales after update
};

  // --- USERS ---
  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const response = await axios.get(`${apiUrl}/api/users`,{
        headers: { Authorization: `Bearer ${token}` }
      });
      const backendUsers: BackendUser[] = response.data;
      const normalizedUsers: User[] = backendUsers.map((user) => ({
        id: user.Id,
        username: user.Username,
        password: '',
        role: user.Role,
        isActive: user.IsActive,
        createdAt: user.CreatedAt,
        lastLogin: user.LastLogin,
        isOnline: user.IsOnline,
      }));
      setUsers(normalizedUsers);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  // --- Fetch current user's profile (for non-admins) ---
  const fetchCurrentUserProfile = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const response = await axios.get(`${apiUrl}/api/users/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const user = response.data;
      setCurrentUserProfile({
        id: user.Id,
        username: user.Username,
        password: '',
        role: user.Role,
        isActive: user.IsActive,
        createdAt: user.CreatedAt,
        lastLogin: user.LastLogin,
        isOnline: user.IsOnline,
      });
    } catch (error) {
      console.error('Error fetching current user profile:', error);
    }
  };

  // --- SALES: Fetch all sales (for admin) ---
  const fetchSales = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const response = await axios.get(`${apiUrl}/api/sales`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSales(response.data.map(mapBackendSale));
    } catch (error) {
      console.error('Error fetching sales:', error);
    }
  };

  // --- SALES: Fetch sales for a specific user ---
  const fetchUserSales = async (userId: string) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const response = await axios.get(`${apiUrl}/api/sales/user/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSales(response.data.map(mapBackendSale));
    } catch (error) {
      console.error('Error fetching user sales:', error);
    }
  };

  // --- PRODUCT CRUD: use backend API ---
  const addProduct = async (productData: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      await axios.post(`${apiUrl}/api/products`, productData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchProducts();
    } catch (error) {
      console.error('Error adding product:', error);
    }
  };

  const updateProduct = async (id: string, updates: Partial<Product>) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      await axios.put(`${apiUrl}/api/products/${id}`, updates, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchProducts();
    } catch (error) {
      console.error('Error updating product:', error);
    }
  };

  const deleteProduct = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      await axios.delete(`${apiUrl}/api/products/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchProducts();
    } catch (error) {
      console.error('Error deleting product:', error);
    }
  };

  // --- USER CRUD: use backend API ---
  const addUser = async (userData: Omit<User, 'id' | 'createdAt'>) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      await axios.post(`${apiUrl}/api/users`, userData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchUsers();
    } catch (error) {
      console.error('Error adding user:', error);
    }
  };

  const updateUser = async (id: string, updates: UserUpdatePayload) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      await axios.put(`${apiUrl}/api/users/${id}`, updates, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchUsers();
    } catch (error) {
      console.error('Error updating user:', error);
    }
  };

const changePassword = async (id: string, currentPassword: string | undefined, newPassword: string) => {
  try {
    const token = localStorage.getItem('token');
    if (!token) return;

    // Build payload: only include currentPassword if it's provided
    const payload: { newPassword: string; currentPassword?: string } = { newPassword };
    if (currentPassword) {
      payload.currentPassword = currentPassword;
    }

    await axios.put(`${apiUrl}/api/users/${id}/password`, payload, {
      headers: { Authorization: `Bearer ${token}` }
    });
  } catch (error) {
    console.error('Error changing password:', error);
    throw error;
  }
};
  const deleteUser = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      await axios.delete(`${apiUrl}/api/users/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchUsers();
    } catch (error) {
      console.error('Error deleting user:', error);
    }
  };

  // --- SALES LOGIC: Add sale via backend ---
const addSale = async (saleData: SaleRequest) => {
  const token = localStorage.getItem('token');
  if (!token) throw new Error('Not authenticated');

  const response = await axios.post(`${apiUrl}/api/sales`, saleData, {
    headers: { Authorization: `Bearer ${token}` }
  });

  await fetchProducts();

  // Refresh sales for admin or user
  if (currentUser?.role === 'admin') {
    await fetchSales();
  } else if (currentUser) {
    await fetchUserSales(currentUser.id);
  }

  return response.data; // <-- return the backend response!
};

  // --- Refund sale (local state only, for UI) ---
  const refundSale = (saleId: string, refundedBy: string) => {
    setSales(prev => prev.map(sale => sale.id === saleId ? { ...sale, refunded: true, refundedAt: new Date().toISOString(), refundedBy } : sale ));
    const sale = sales.find(s => s.id === saleId);
    if (sale) {
      sale.items.forEach((item: { product: { id: string; }; quantity: number; }) => {
        updateProductQuantity(item.product.id, item.quantity);
      });
    }
  };

  const updateProductQuantity = (productId: string, quantityChange: number) => {
    setProducts(prev => prev.map(product => product.id === productId ? { ...product, quantity: Math.max(0, product.quantity + quantityChange) } : product ));
  };

  // --- DASHBOARD/ANALYTICS LOGIC (unchanged) ---
  const getDashboardStats = (): DashboardStats => {
    const today = new Date().toDateString();
    const todaySales = sales.filter(sale => new Date(sale.timestamp).toDateString() === today && !sale.refunded );

    return {
      totalProducts: products.filter(p => p.isActive).length,
      draftProducts: products.filter(p => !p.isActive).length,
      activeUsers: users.filter(u => u.isActive && u.role === 'user').length,
      todaySales: todaySales.length,
      todayRevenue: todaySales.reduce((sum, sale) => sum + sale.totalAmount, 0),
      lowStockProducts: products.filter(p => p.quantity < 10).length,
      totalSales: sales.filter(s => !s.refunded).length,
      totalDiscounts: sales.reduce((sum, sale) => sum + sale.discount, 0)
    };
  };

const getProductAnalytics = (): ProductAnalytics[] => {
  const analytics = new Map<string, ProductAnalytics>();
  sales.filter(sale => !sale.refunded).forEach(sale => {
    sale.items.forEach(item => {
      const qty = item.quantity - (item.refundedQuantity || 0); // <-- use this
      if (qty <= 0) return; // skip fully refunded items
      const productId = item.product.id;
      if (!analytics.has(productId)) {
        analytics.set(productId, {
          productId,
          productName: item.product.name,
          totalSold: 0,
          totalRevenue: 0,
          averagePrice: item.product.price,
          lastSold: sale.timestamp
        });
      }
      const stat = analytics.get(productId)!;
      stat.totalSold += qty;
      stat.totalRevenue += item.product.price * qty;
      if (new Date(sale.timestamp) > new Date(stat.lastSold || '')) {
        stat.lastSold = sale.timestamp;
      }
    });
  });
  return Array.from(analytics.values()).sort((a, b) => b.totalRevenue - a.totalRevenue);
};

  const getUserSalesStats = (): UserSalesStats[] => {
    const today = new Date().toDateString();
    const userStats = new Map<string, UserSalesStats>();
    users.forEach(user => {
      if (user.role === 'user') {
        userStats.set(user.id, {
          userId: user.id,
          username: user.username,
          totalSales: 0,
          totalRevenue: 0,
          todaySales: 0,
          todayRevenue: 0,
          isOnline: user.isOnline || false,
          lastLogin: user.lastLogin,
          salesDates: []
        });
      }
    });
    sales.filter(sale => !sale.refunded).forEach(sale => {
      const stat = userStats.get(sale.userId);
      if (stat) {
        stat.totalSales += 1;
        stat.totalRevenue += sale.totalAmount;
        if (new Date(sale.timestamp).toDateString() === today) {
          stat.todaySales += 1;
          stat.todayRevenue += sale.totalAmount;
        }
      }
    });
    return Array.from(userStats.values()).sort((a, b) => b.totalRevenue - a.totalRevenue);
  };

  const getDetailedSalesByFilter = (filter: SalesFilter): Sale[] => {
  let filtered = [...sales];

  // Custom date range filter (for "Custom" in UI)
  if (filter.dateRange === 'all' && filter.startDate && filter.endDate) {
    const start = new Date(filter.startDate);
    const end = new Date(filter.endDate);
    // Include the whole end day
    filtered = filtered.filter(sale => {
      const saleDate = new Date(sale.timestamp);
      return saleDate >= start && saleDate <= new Date(end.getTime() + 24 * 60 * 60 * 1000 - 1);
    });
  } else if (filter.dateRange && filter.dateRange !== 'all') {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    switch (filter.dateRange) {
      case 'today':
        filtered = filtered.filter(sale => new Date(sale.timestamp).toDateString() === today.toDateString());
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
      case 'year': {
        const yearAgo = new Date(today.getTime() - 365 * 24 * 60 * 60 * 1000);
        filtered = filtered.filter(sale => new Date(sale.timestamp) >= yearAgo);
        break;
      }
    }
  }

  if (filter.productName) {
    filtered = filtered.filter(sale =>
      sale.items.some((item: { product: { name: string; }; }) =>
        item.product.name.toLowerCase().includes(filter.productName?.toLowerCase() ?? '')
      )
    );
  }
  if (filter.userName) {
    filtered = filtered.filter(sale =>
      sale.userUsername.toLowerCase().includes(filter.userName ? filter.userName.toLowerCase() : '')
    );
  }
  if (filter.includeRefunded === false) {
    filtered = filtered.filter(sale => !sale.refunded);
  }
  return filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
};
useEffect(() => {
  fetchProducts();
  if (currentUser?.role === 'admin') {
    fetchUsers();
  }
  fetchSales();
  fetchCurrentUserProfile();
  // eslint-disable-next-line
}, [currentUser]);

  const value: DataContextType = {
    products, sales, setSales, users, currentUserProfile,
    addProduct, updateProduct, deleteProduct,
    addSale, refundSale, addUser, updateUser, deleteUser, changePassword,
    getDashboardStats, updateProductQuantity,
    getProductAnalytics, getUserSalesStats, getDetailedSalesByFilter,
    fetchProducts,
    fetchUsers,
    fetchCurrentUserProfile,
    fetchUserSales,  updateSale,
    fetchSales,
  };
  useInventoryRealtime(fetchProducts); // <-- Add this line

  return (

    
    <DataContext.Provider value={value}>
      {children}

   
    </DataContext.Provider>
  );
};