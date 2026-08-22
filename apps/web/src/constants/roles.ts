export const ADMIN_ROLES = [
  "SUPER_ADMIN",
  "PRODUCT_MANAGER",
  "ORDER_MANAGER",
  "INVENTORY_MANAGER",
  "CUSTOMER_SUPPORT",
] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export const isAdminRole = (role?: string | null): role is AdminRole => {
  return !!role && ADMIN_ROLES.includes(role as AdminRole);
};
