import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import { Visibility, VisibilityOff, LoginOutlined } from "@mui/icons-material";

import type { AppDispatch, RootState } from "../../../../app/store/store";

import { adminLoginRequest } from "../../../../features/auth/auth.actions";

import styles from "./AdminLogin.module.scss";

const ADMIN_ROLES = ["SUPER_ADMIN", "PRODUCT_MANAGER"];

const AdminLogin = () => {
  const dispatch = useDispatch<AppDispatch>();

  const { adminUser, adminAuthenticated, loading, error } = useSelector(
    (state: RootState) => state.auth,
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // ============================================
  // ADMIN ROLE CHECK
  // ============================================

  const roleName = adminUser?.role?.name;

  const isAdmin =
    adminAuthenticated && !!adminUser && ADMIN_ROLES.includes(roleName ?? "");

  // ============================================
  // REDIRECT
  // ============================================

  if (isAdmin) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  // ============================================
  // SUBMIT
  // ============================================

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const cleanEmail = email.trim();

    if (!cleanEmail || !password) {
      return;
    }

    dispatch(
      adminLoginRequest({
        email: cleanEmail,
        password,
      }),
    );
  };

  // ============================================
  // UI
  // ============================================

  return (
    <main className={styles.loginPage}>
      <div className={styles.loginCard}>
        {/* Logo */}

        <div className={styles.logo}>
          Shop<span>Sphere</span>
        </div>

        {/* Header */}

        <div className={styles.header}>
          <span className={styles.eyebrow}>ADMIN PANEL</span>

          <h1>Welcome back</h1>

          <p>Sign in to manage your ShopSphere store.</p>
        </div>

        {/* Form */}

        <form onSubmit={handleSubmit} className={styles.form}>
          {/* Email */}

          <div className={styles.field}>
            <label htmlFor="email">Email address</label>

            <input
              id="email"
              type="email"
              placeholder="admin@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
              disabled={loading}
            />
          </div>

          {/* Password */}

          <div className={styles.field}>
            <label htmlFor="password">Password</label>

            <div className={styles.passwordField}>
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                autoComplete="current-password"
                disabled={loading}
              />

              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                disabled={loading}
              >
                {showPassword ? <VisibilityOff /> : <Visibility />}
              </button>
            </div>
          </div>

          {/* Error */}

          {error && (
            <div className={styles.error} role="alert">
              {error}
            </div>
          )}

          {/* Submit */}

          <button
            type="submit"
            className={styles.submitButton}
            disabled={loading || !email.trim() || !password}
          >
            {loading ? (
              "Signing in..."
            ) : (
              <>
                <LoginOutlined />
                <span>Sign In</span>
              </>
            )}
          </button>
        </form>
      </div>
    </main>
  );
};

export default AdminLogin;
