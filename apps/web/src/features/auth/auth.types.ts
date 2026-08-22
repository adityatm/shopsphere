export interface AuthRole {
  id: string;
  name: string;
  description?: string | null;
}

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName?: string | null;

  role?: AuthRole | null;
  permissions?: string[];
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  message: string;
  user: AuthUser;
}

export interface AuthState {
  // SHOP
  shopUser: AuthUser | null;
  shopAuthenticated: boolean;
  shopInitializing: boolean;

  // ADMIN
  adminUser: AuthUser | null;
  adminAuthenticated: boolean;
  adminInitializing: boolean;

  // COMMON
  loading: boolean;
  error: string | null;
}
