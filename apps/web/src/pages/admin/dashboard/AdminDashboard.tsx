import {
  Inventory2Outlined,
  PeopleAltOutlined,
  ShoppingBagOutlined,
  TrendingUp,
  WarningAmberOutlined,
} from "@mui/icons-material";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

import type { AppDispatch, RootState } from "../../../app/store/store";
import { fetchDashboardRequest } from "../../../features/admin/dashboard/dashboard.actions";

import styles from "./AdminDashboard.module.scss";

const formatCurrency = (value: number | string) => {
  const amount = Number(value) || 0;

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
};

const formatDate = (value: string) => {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
};

const formatStatus = (status: string) => {
  return status
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const getChartHeight = (value: number, maxValue: number): string => {
  if (maxValue <= 0) {
    return "0%";
  }
  const percentage = (value / maxValue) * 100;
  return `${Math.max(8, percentage)}%`;
};

const AdminDashboard = () => {
  const dispatch = useDispatch<AppDispatch>();

  const { data, loading, error } = useSelector(
    (state: RootState) => state.dashboard,
  );

  useEffect(() => {
    dispatch(fetchDashboardRequest());
  }, [dispatch]);

  if (loading && !data) {
    return (
      <section className={styles.dashboard}>
        <div className={styles.loadingState}>Loading dashboard...</div>
      </section>
    );
  }

  if (error && !data) {
    return (
      <section className={styles.dashboard}>
        <div className={styles.errorState}>
          <h2>Unable to load dashboard</h2>
          <p>{error}</p>

          <button
            type="button"
            className={styles.primaryButton}
            onClick={() => dispatch(fetchDashboardRequest())}
          >
            Try Again
          </button>
        </div>
      </section>
    );
  }

  if (!data) {
    return null;
  }

  const stats = [
    {
      title: "Total Revenue",
      value: formatCurrency(data.revenue.total),
      icon: <TrendingUp />,
    },
    {
      title: "Total Orders",
      value: data.orders.total.toLocaleString("en-IN"),
      icon: <ShoppingBagOutlined />,
    },
    {
      title: "Customers",
      value: data.users.total.toLocaleString("en-IN"),
      icon: <PeopleAltOutlined />,
    },
    {
      title: "Products",
      value: data.products.total.toLocaleString("en-IN"),
      icon: <Inventory2Outlined />,
    },
  ];

  return (
    <section className={styles.dashboard}>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div>
          <span className={styles.eyebrow}>Overview</span>

          <h1>Dashboard</h1>

          <p>
            Welcome back. Here&apos;s what&apos;s happening with your store
            today.
          </p>
        </div>

        <button type="button" className={styles.primaryButton}>
          <TrendingUp fontSize="small" />
          View Reports
        </button>
      </div>

      {/* Stats */}
      <div className={styles.statsGrid}>
        {stats.map((stat) => (
          <article className={styles.statCard} key={stat.title}>
            <div className={styles.statTop}>
              <div className={styles.statIcon}>{stat.icon}</div>
            </div>

            <div className={styles.statContent}>
              <span>{stat.title}</span>
              <strong>{stat.value}</strong>
            </div>
          </article>
        ))}
      </div>

      {/* Main Grid */}
      <div className={styles.mainGrid}>
        {/* Sales Overview */}
        <article className={`${styles.card} ${styles.salesCard}`}>
          <div className={styles.cardHeader}>
            <div>
              <h2>Sales Overview</h2>
              <p>Revenue performance</p>
            </div>
          </div>

          <div className={styles.chart}>
            <div className={styles.chartValue}>
              <strong>{formatCurrency(data.revenue.total)}</strong>
              <span>Today: {formatCurrency(data.revenue.today)}</span>
            </div>

            {data.salesChart.length > 0 ? (
              <>
                <div className={styles.chartArea}>
                  {(() => {
                    const salesValues = data.salesChart.map(
                      (item) => Number(item.sales) || 0,
                    );

                    const maxSales = Math.max(...salesValues, 0);

                    return data.salesChart.map((item) => {
                      const sales = Number(item.sales) || 0;

                      return (
                        <div className={styles.chartBarWrapper} key={item.date}>
                          <div
                            className={styles.chartBar}
                            style={{
                              height: getChartHeight(sales, maxSales),
                            }}
                            title={`${formatCurrency(sales)} • ${item.orders} orders`}
                          />

                          <span className={styles.chartBarValue}>
                            {formatCurrency(sales)}
                          </span>
                        </div>
                      );
                    });
                  })()}
                </div>

                <div className={styles.chartLabels}>
                  {data.salesChart.map((item) => (
                    <span key={item.date}>
                      {new Intl.DateTimeFormat("en-IN", {
                        weekday: "short",
                      }).format(new Date(item.date))}
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <div className={styles.emptyState}>No sales data available.</div>
            )}
          </div>
        </article>

        {/* Low Stock */}
        <article className={`${styles.card} ${styles.stockCard}`}>
          <div className={styles.cardHeader}>
            <div>
              <h2>Low Stock</h2>
              <p>Products that need attention</p>
            </div>

            <WarningAmberOutlined className={styles.warningIcon} />
          </div>

          <div className={styles.stockList}>
            {data.lowStockProducts.length === 0 ? (
              <div className={styles.emptyState}>No low-stock products.</div>
            ) : (
              data.lowStockProducts.slice(0, 5).map((product) => (
                <div className={styles.stockItem} key={product.inventoryId}>
                  <div className={styles.productPlaceholder}>
                    <Inventory2Outlined />
                  </div>

                  <div>
                    <strong>{product.name}</strong>
                    <span>{product.availableStock} available</span>
                  </div>

                  <button type="button">Manage</button>
                </div>
              ))
            )}
          </div>
        </article>
      </div>

      {/* Bottom Grid */}
      <div className={styles.bottomGrid}>
        {/* Recent Orders */}
        <article className={`${styles.card} ${styles.ordersCard}`}>
          <div className={styles.cardHeader}>
            <div>
              <h2>Recent Orders</h2>
              <p>Your latest customer orders</p>
            </div>

            <button type="button" className={styles.textButton}>
              View All
            </button>
          </div>

          <div className={styles.tableWrapper}>
            {data.recentOrders.length === 0 ? (
              <div className={styles.emptyState}>No recent orders.</div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {data.recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <strong>{order.id}</strong>
                      </td>

                      <td>
                        {order.user
                          ? `${order.user.firstName} ${
                              order.user.lastName ?? ""
                            }`.trim()
                          : "Guest"}
                      </td>

                      <td>{formatDate(order.createdAt)}</td>

                      <td>
                        <strong>{formatCurrency(order.totalAmount)}</strong>
                      </td>

                      <td>
                        <span
                          className={`${styles.status} ${
                            styles[order.status.toLowerCase()]
                          }`}
                        >
                          {formatStatus(order.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </article>

        {/* Inventory */}
        <article className={`${styles.card} ${styles.productsCard}`}>
          <div className={styles.cardHeader}>
            <div>
              <h2>Inventory</h2>
              <p>Current inventory status</p>
            </div>
          </div>

          <div className={styles.productList}>
            <div className={styles.productItem}>
              <div className={styles.productRank}>1</div>

              <div className={styles.productInfo}>
                <strong>Total Inventory</strong>
                <span>All inventory items</span>
              </div>

              <strong>{data.inventory.total}</strong>
            </div>

            <div className={styles.productItem}>
              <div className={styles.productRank}>2</div>

              <div className={styles.productInfo}>
                <strong>Low Stock</strong>
                <span>Needs attention</span>
              </div>

              <strong>{data.inventory.lowStock}</strong>
            </div>

            <div className={styles.productItem}>
              <div className={styles.productRank}>3</div>

              <div className={styles.productInfo}>
                <strong>Out of Stock</strong>
                <span>Unavailable products</span>
              </div>

              <strong>{data.inventory.outOfStock}</strong>
            </div>

            <div className={styles.productItem}>
              <div className={styles.productRank}>4</div>

              <div className={styles.productInfo}>
                <strong>Active Products</strong>
                <span>Currently active</span>
              </div>

              <strong>{data.products.active}</strong>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
};

export default AdminDashboard;
