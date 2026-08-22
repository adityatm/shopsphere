export interface DashboardProductStats {
  total: number;
  active: number;
  featured: number;
}

export interface DashboardOrderStats {
  total: number;
  pending: number;
  confirmed: number;
  processing: number;
  shipped: number;
  delivered: number;
  cancelled: number;
}

export interface DashboardRevenue {
  total: number | string;
  today: number | string;
}

export interface DashboardInventory {
  total: number;
  lowStock: number;
  outOfStock: number;
}

export interface DashboardUsers {
  total: number;
}

export interface DashboardRecentOrderUser {
  id: string;
  firstName: string;
  lastName: string | null;
  email: string;
}

export interface DashboardRecentOrder {
  id: string;
  status: string;
  totalAmount: number | string;
  createdAt: string;
  user: DashboardRecentOrderUser | null;
}

export interface DashboardRecentUser {
  id: string;
  firstName: string;
  lastName: string | null;
  email: string;
  isActive: boolean;
  createdAt: string;
}

export interface DashboardLowStockProduct {
  inventoryId: string;
  productId: string;
  name: string;
  sku: string;
  quantity: number;
  reservedQuantity: number;
  availableStock: number;
  lowStockThreshold: number;
}

export interface DashboardSalesChart {
  date: string;
  sales: string;
  orders: number;
}

export interface DashboardResponse {
  products: DashboardProductStats;
  orders: DashboardOrderStats;
  revenue: DashboardRevenue;
  inventory: DashboardInventory;
  users: DashboardUsers;
  recentOrders: DashboardRecentOrder[];
  recentUsers: DashboardRecentUser[];
  lowStockProducts: DashboardLowStockProduct[];
  salesChart: DashboardSalesChart[];
}

export interface DashboardState {
  data: DashboardResponse | null;
  loading: boolean;
  error: string | null;
}
