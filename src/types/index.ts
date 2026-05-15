export interface User {
  id: string;
  username: string;
  password: string;
  role: 'admin' | 'user';
  createdAt: string;
  isActive: boolean;
  lastLogin?: string;
  isOnline?: boolean;
}

export type UserUpdatePayload = {
  username: string;
  password?: string;
  role: 'admin' | 'user';
  isActive: boolean;
};

export type BackendUser = {
  Id: string;
  Username: string;
  Role: 'admin' | 'user';
  IsActive: boolean;
  CreatedAt: string;
  LastLogin?: string;
  IsOnline?: boolean;
  // Do NOT include PasswordHash!
};


export type PriceTier = {
  quantity: number;
  price: number;
};



export interface Product {
  subCategory: string;

  costPrice: number;
  id: string;
  name: string;
  price: number;
   priceTiers?: PriceTier[];
  quantity: number;
  category: string;
  description: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
    barcode: string | null;
      barcodeType?: string; // <-- Add this line (optional for backward compatibility)
}

export interface CartItem {
  product: Product;
  quantity: number;
  discount: number; // per-item discount entered in the cart
  perItemDiscount?: number; // for backend/DB mapping
  distributedDiscount?: number; // for backend/DB mapping
  itemDiscount?: number; // for backend/DB mapping
}


export type SalePayment = {
  Id: string;
  SaleId: string;
  PaidAmount: number;
  ReturnedAmount: number;
  PaymentType?: string;
  Note?: string;
  CreatedAt: string;
};

export interface Sale {
  netDue: number;
  userAvatar?: string; // <-- FIXED!
  deletedBy?: string;
  deletedAt?: string;
isDeleted?: boolean;
  isExchanged: boolean;
  id: string;
  userId: string;
  userUsername: string;
  items: SaleItem[]; // <-- This is the fix!
  totalAmount: number;
  discount: number;
  amountPaid: number;
  amountReturned: number;
  timestamp: string;
  refunded: boolean;
  refundedAt?: string;
  refundedBy?: string;
  refundType?: 'full' | 'partial';
  originalSaleId?: string;
  isFinalized?: boolean;
  isLocked?: boolean;
  lastEditedBy?: string;
  lastEditedAt?: string;
}

export interface DashboardStats {
  totalProducts: number;
  draftProducts: number;
  activeUsers: number;
  todaySales: number;
  todayRevenue: number;
  lowStockProducts: number;
  totalSales: number;
  totalDiscounts: number;
}

export interface ProductAnalytics {
  productId: string;
  productName: string;
  totalSold: number;
  totalRevenue: number;
  averagePrice: number;
  lastSold?: string;
}

export interface UserSalesStats {
 salesDates: string[]; // or Date[] if you store Date objects
  userId: string;
  username: string;
  totalSales: number;
  totalRevenue: number;
  todaySales: number;
  todayRevenue: number;
  isOnline: boolean;
  lastLogin?: string;
}

export interface ReportFilter {
 dateRange?: 'today' | 'week' | 'month' | 'year' | 'custom';
  startDate?: string;
  endDate?: string;
  productName?: string;
  userName?: string;
  includeRefunded?: boolean;

};

export type BackendProduct = {
  Id: string;
  Name: string;
  Price: number;
  Quantity: number;
  Category: string;
  Description?: string; // Optional because it might be NULL in MSSQL
  IsActive: boolean;
  CreatedAt: string;
  UpdatedAt: string;
};

export type BackendSaleItem = {
   Id: string;
  ProductId: string;
  ProductName: string;
  ProductPrice: number;
  CostPrice: number;
  Quantity: number;
  ItemDiscount: number;
   PerItemDiscount?: number;
  DistributedDiscount?: number;
  LineTotal: number;
   refundedQuantity?: number;

};

 


export type BackendSale = {
 id: string;
  userId: string;
  userUsername: string;
  totalAmount: number;
  discount: number; // This should be TotalDiscount from backend
  amountPaid: number;
  amountReturned: number;
  refunded: boolean;
  timestamp: string;
  items: BackendSaleItem[];
};



export interface SaleItem {
  CostPrice: number;
  lineTotal: number;
  ProductPrice: number;
  ProductName: string;
  id: string;
  discount: number;
  product: Product;
  quantity: number;
  perItemDiscount: number;
  distributedDiscount: number;
  itemDiscount: number;
   refundedQuantity?: number;
}



  
