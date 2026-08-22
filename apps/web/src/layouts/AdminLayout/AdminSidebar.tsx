import { NavLink } from "react-router-dom";
import { useSelector } from "react-redux";

import type { RootState } from "../../app/store/store";
import { PERMISSIONS } from "../../constants/permissions";

import styles from "./AdminSidebar.module.scss";

const menuItems = [
  {
    label: "Dashboard",
    path: "/admin/dashboard",
    permission: PERMISSIONS.DASHBOARD_READ,
  },
  {
    label: "Products",
    path: "/admin/products",
    permission: PERMISSIONS.PRODUCT_READ,
  },
  {
    label: "Categories",
    path: "/admin/categories",
    permission: PERMISSIONS.CATEGORY_READ,
  },
  {
    label: "Orders",
    path: "/admin/orders",
    permission: PERMISSIONS.ORDER_READ,
  },
  {
    label: "Users",
    path: "/admin/users",
    permission: PERMISSIONS.USER_READ,
  },
  {
    label: "Payments",
    path: "/admin/payments",
    permission: PERMISSIONS.PAYMENTS_READ,
  },
  {
    label: "Refunds",
    path: "/admin/refunds",
    permission: PERMISSIONS.PAYMENTS_REFUND,
  },
];

export default function AdminSidebar() {
  const { adminUser, adminAuthenticated } = useSelector(
    (state: RootState) => state.auth,
  );

  // ============================================
  // NOT AUTHENTICATED
  // ============================================

  if (!adminAuthenticated || !adminUser) {
    return null;
  }

  // ============================================
  // ADMIN DATA
  // ============================================

  const permissions = adminUser.permissions ?? [];

  const isSuperAdmin = adminUser.role?.name === "SUPER_ADMIN";

  // ============================================
  // FILTER MENU BY PERMISSION
  // ============================================

  const visibleMenuItems = menuItems.filter((item) => {
    // SUPER_ADMIN has complete access
    if (isSuperAdmin) {
      return true;
    }

    return permissions.includes(item.permission);
  });

  // ============================================
  // UI
  // ============================================

  return (
    <aside className={styles.sidebar}>
      {/* Logo */}

      <div className={styles.logo}>ShopSphere</div>

      {/* Navigation */}

      <nav className={styles.navigation}>
        {visibleMenuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.active : ""}`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
