import { NavLink, Outlet } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import styles from "./AdminLayout.module.scss";

import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import PeopleOutlineOutlinedIcon from "@mui/icons-material/PeopleOutlineOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import ReplayOutlinedIcon from "@mui/icons-material/ReplayOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import MenuIcon from "@mui/icons-material/Menu";
import SearchIcon from "@mui/icons-material/Search";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";

import type { AppDispatch, RootState } from "../../app/store/store";
import { adminLogoutRequest } from "../../features/auth/auth.actions";

const AdminLayout = () => {
  const dispatch = useDispatch<AppDispatch>();
  // const navigate = useNavigate();

  // ============================================================
  // ADMIN AUTH STATE
  // ============================================================

  const { adminUser, adminAuthenticated, loading } = useSelector(
    (state: RootState) => state.auth,
  );

  // ============================================================
  // LOGOUT
  // ============================================================

  const handleLogout = () => {
    dispatch(adminLogoutRequest());
  };

  // ============================================================
  // PERMISSIONS
  // ============================================================

  const permissions = adminUser?.permissions ?? [];

  const isSuperAdmin = adminUser?.role?.name === "SUPER_ADMIN";

  const hasPermission = (permission: string) => {
    if (isSuperAdmin) {
      return true;
    }

    return permissions.includes(permission);
  };

  // ============================================================
  // MENU CONFIG
  // ============================================================

  const menuItems = {
    overview: [
      {
        label: "Dashboard",
        path: "/admin/dashboard",
        permission: "dashboard:read",
        icon: <DashboardOutlinedIcon />,
      },
    ],

    sales: [
      {
        label: "Orders",
        path: "/admin/orders",
        permission: "order:read",
        icon: <ShoppingBagOutlinedIcon />,
      },
      {
        label: "Products",
        path: "/admin/products",
        permission: "product:read",
        icon: <Inventory2OutlinedIcon />,
      },
      {
        label: "Categories",
        path: "/admin/categories",
        permission: "category:read",
        icon: <CategoryOutlinedIcon />,
      },
      {
        label: "Inventory",
        path: "/admin/inventory",
        permission: "inventory:read",
        icon: <Inventory2OutlinedIcon />,
      },
    ],

    customers: [
      {
        label: "Users",
        path: "/admin/users",
        permission: "user:read",
        icon: <PeopleOutlineOutlinedIcon />,
      },
    ],

    finance: [
      {
        label: "Payments",
        path: "/admin/payments",
        permission: "payments:read",
        icon: <PaymentsOutlinedIcon />,
      },
      {
        label: "Refunds",
        path: "/admin/refunds",
        permission: "payments:refund",
        icon: <ReplayOutlinedIcon />,
      },
    ],
  };

  // ============================================================
  // MENU ITEM
  // ============================================================

  const renderMenuItem = (item: {
    label: string;
    path: string;
    permission: string;
    icon: React.ReactNode;
  }) => {
    if (!hasPermission(item.permission)) {
      return null;
    }

    return (
      <NavLink
        key={item.path}
        to={item.path}
        className={({ isActive }) =>
          `${styles.link} ${isActive ? styles.active : ""}`
        }
      >
        {item.icon}

        <span>{item.label}</span>
      </NavLink>
    );
  };

  // ============================================================
  // SAFETY CHECK
  // ============================================================

  if (!adminAuthenticated || !adminUser) {
    return null;
  }

  // ============================================================
  // UI
  // ============================================================

  return (
    <div className={styles.adminLayout}>
      {/* ========================================================
          SIDEBAR
      ======================================================== */}

      <aside className={styles.sidebar}>
        {/* Brand */}

        <div className={styles.brand}>
          <div className={styles.logo}>◆</div>

          <span>ShopSphere</span>
        </div>

        {/* Navigation */}

        <nav className={styles.nav}>
          {/* Overview */}

          <div className={styles.section}>
            <span className={styles.label}>Overview</span>

            {menuItems.overview.map(renderMenuItem)}
          </div>

          {/* Sales */}

          <div className={styles.section}>
            <span className={styles.label}>Sales</span>

            {menuItems.sales.map(renderMenuItem)}
          </div>

          {/* Customers */}

          <div className={styles.section}>
            <span className={styles.label}>Customers</span>

            {menuItems.customers.map(renderMenuItem)}
          </div>

          {/* Finance */}

          <div className={styles.section}>
            <span className={styles.label}>Finance</span>

            {menuItems.finance.map(renderMenuItem)}
          </div>
        </nav>

        {/* Bottom */}

        <div className={styles.bottom}>
          {hasPermission("settings:read") && (
            <NavLink
              to="/admin/settings"
              className={({ isActive }) =>
                `${styles.link} ${isActive ? styles.active : ""}`
              }
            >
              <SettingsOutlinedIcon />

              <span>Settings</span>
            </NavLink>
          )}
        </div>
      </aside>

      {/* ========================================================
          MAIN
      ======================================================== */}

      <div className={styles.main}>
        {/* ======================================================
            TOPBAR
        ====================================================== */}

        <header className={styles.topbar}>
          {/* Mobile Menu */}

          <button
            className={styles.menuButton}
            type="button"
            aria-label="Open navigation"
          >
            <MenuIcon />
          </button>

          {/* Search */}

          <div className={styles.search}>
            <SearchIcon />

            <input
              type="search"
              placeholder="Search anything..."
              aria-label="Search"
            />

            <kbd>⌘ K</kbd>
          </div>

          {/* Actions */}

          <div className={styles.actions}>
            {/* Theme */}

            <button type="button" aria-label="Toggle theme">
              <LightModeOutlinedIcon />
            </button>

            {/* Notifications */}

            <button type="button" aria-label="Notifications">
              <NotificationsNoneOutlinedIcon />
            </button>

            {/* Profile */}

            <button
              className={styles.profile}
              type="button"
              aria-label="User profile"
            >
              <div className={styles.avatar}>
                {adminUser.firstName?.charAt(0).toUpperCase() ?? "A"}
              </div>

              <div className={styles.profileInfo}>
                <strong>
                  {`${adminUser.firstName} ${adminUser.lastName ?? ""}`.trim()}
                </strong>

                <span>{adminUser.role?.name ?? "Admin"}</span>
              </div>

              <KeyboardArrowDownIcon className={styles.profileArrow} />
            </button>

            {/* Logout */}

            <button type="button" onClick={handleLogout} disabled={loading}>
              {loading ? "Logging out..." : "Logout"}
            </button>
          </div>
        </header>

        {/* ======================================================
            PAGE CONTENT
        ====================================================== */}

        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
