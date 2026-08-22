import type { AuthUser } from "../features/auth/auth.types";
import { isAdminRole } from "./roles";

const ADMIN_PERMISSION_PREFIXES = [
  "dashboard:",
  "product:",
  "category:",
  "order:",
  "inventory:",
  "user:",
  "payments:",
];

export const hasAdminPermission = (user: AuthUser): boolean => {
  const permissions = user.permissions ?? [];

  return permissions.some((permission) =>
    ADMIN_PERMISSION_PREFIXES.some((prefix) => permission.startsWith(prefix)),
  );
};

export const isAdminUser = (user: AuthUser | null): boolean => {
  if (!user) {
    return false;
  }

  // Admin roles always have admin access
  if (isAdminRole(user.role?.name)) {
    return true;
  }

  // Other users can access admin only
  // if they have at least one admin permission
  return hasAdminPermission(user);
};
