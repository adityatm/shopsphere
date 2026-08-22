// src/constants/permissions.ts

export const PERMISSIONS = {
  DASHBOARD_READ: "dashboard:read",

  PRODUCT_READ: "product:read",
  PRODUCT_CREATE: "product:create",
  PRODUCT_UPDATE: "product:update",
  PRODUCT_DELETE: "product:delete",

  CATEGORY_READ: "category:read",
  CATEGORY_CREATE: "category:create",
  CATEGORY_UPDATE: "category:update",
  CATEGORY_DELETE: "category:delete",

  ORDER_READ: "order:read",
  ORDER_UPDATE: "order:update",
  ORDER_CANCEL: "order:cancel",

  INVENTORY_READ: "inventory:read",
  INVENTORY_UPDATE: "inventory:update",

  USER_READ: "user:read",
  USER_UPDATE: "user:update",

  PAYMENTS_READ: "payments:read",
  PAYMENTS_REFUND: "payments:refund",
} as const;
