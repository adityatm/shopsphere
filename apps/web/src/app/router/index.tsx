import { Navigate, Route, Routes } from "react-router-dom";

import AdminLayout from "../../layouts/AdminLayout/AdminLayout";
import AdminDashboard from "../../pages/admin/dashboard/AdminDashboard";
import AdminLogin from "../../pages/admin/auth/login/AdminLogin";

import AdminRoute from "../guards/admin/AdminRoute";
import PermissionRoute from "../guards/admin/PermissionRoute";

import AuthInitializer from "../../features/auth/components/AuthInitializer";

import ShopLogin from "../../pages/shop/auth/login/ShopLogin";
import GoogleSuccess from "../../pages/shop/auth/GoogleSuccess/GoogleSuccess";
import ShopRoute from "../guards/shop/ShopRoute";
import ShopHome from "../../pages/shop/home/ShopHome";

const AppRouter = () => {
  return (
    <Routes>
      {/* ==================================================
          ADMIN
      ================================================== */}

      <Route path="/admin">
        {/* Public Admin Login */}
        <Route path="login" element={<AdminLogin />} />

        {/* Protected Admin Area */}
        <Route element={<AdminRoute />}>
          <Route element={<AdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />

            {/* Dashboard */}
            <Route
              path="dashboard"
              element={
                <PermissionRoute permission="dashboard:read">
                  <AdminDashboard />
                </PermissionRoute>
              }
            />

            {/* Products */}
            <Route
              path="products"
              element={
                <PermissionRoute permission="product:read">
                  <div>Products</div>
                </PermissionRoute>
              }
            />

            {/* Categories */}
            <Route
              path="categories"
              element={
                <PermissionRoute permission="category:read">
                  <div>Categories</div>
                </PermissionRoute>
              }
            />

            {/* Inventory */}
            <Route
              path="inventory"
              element={
                <PermissionRoute permission="inventory:read">
                  <div>Inventory</div>
                </PermissionRoute>
              }
            />

            {/* Orders */}
            <Route
              path="orders"
              element={
                <PermissionRoute permission="order:read">
                  <div>Orders</div>
                </PermissionRoute>
              }
            />

            {/* Users */}
            <Route
              path="users"
              element={
                <PermissionRoute permission="user:read">
                  <div>Users</div>
                </PermissionRoute>
              }
            />

            {/* Payments */}
            <Route
              path="payments"
              element={
                <PermissionRoute permission="payments:read">
                  <div>Payments</div>
                </PermissionRoute>
              }
            />

            {/* Refunds */}
            <Route
              path="refunds"
              element={
                <PermissionRoute permission="payments:refund">
                  <div>Refunds</div>
                </PermissionRoute>
              }
            />

            {/* Settings */}
            <Route
              path="settings"
              element={
                <PermissionRoute permission="settings:read">
                  <div>Setting</div>
                </PermissionRoute>
              }
            />
          </Route>
        </Route>
      </Route>

      {/* ==================================================
          SHOP
      ================================================== */}

      <Route path="/shop" element={<AuthInitializer />}>
        {/* Public Shop Login */}
        <Route path="login" element={<ShopLogin />} />

        <Route path="auth/success" element={<GoogleSuccess />} />

        {/* Protected Shop Area */}
        <Route element={<ShopRoute />}>
          <Route index element={<ShopHome />} />

          <Route path="products" element={<div>Shop Products</div>} />

          <Route path="cart" element={<div>Cart</div>} />

          <Route path="checkout" element={<div>Checkout</div>} />
        </Route>
      </Route>

      {/* ==================================================
          404
      ================================================== */}

      <Route path="*" element={<Navigate to="/shop" replace />} />
    </Routes>
  );
};

export default AppRouter;
