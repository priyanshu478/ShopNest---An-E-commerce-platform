import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { useToast } from "../context/toastContext";
import { formatCurrency } from "../utils/formatCurrency";
import { adminRequest } from "./adminApi";

const formatDate = (value) => {
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp)
    ? "—"
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(timestamp);
};

const AdminDashboard = () => {
  const { user } = useContext(AuthContext);
  const toast = useToast();
  const [dashboard, setDashboard] = useState({
    products: [],
    orders: [],
    users: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const loadDashboard = async () => {
      setIsLoading(true);
      try {
        const [products, orderData, users] = await Promise.all([
          adminRequest("/products", user.token, {
            signal: controller.signal,
          }),
          adminRequest("/orders", user.token, {
            signal: controller.signal,
          }),
          adminRequest("/auth/users", user.token, {
            signal: controller.signal,
          }),
        ]);

        if (
          !Array.isArray(products) ||
          !Array.isArray(orderData?.orders) ||
          !Array.isArray(users)
        ) {
          throw new Error("The admin service returned incomplete dashboard data.");
        }

        setDashboard({ products, orders: orderData.orders, users });
        setError("");
      } catch (loadError) {
        if (controller.signal.aborted) {
          return;
        }
        const message =
          loadError instanceof Error
            ? loadError.message
            : "Dashboard data could not be loaded.";
        setError(message);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    loadDashboard();
    return () => controller.abort();
  }, [reloadCount, toast, user.token]);

  const sortedOrders = [...dashboard.orders].sort(
    (first, second) =>
      Date.parse(second.createdAt) - Date.parse(first.createdAt),
  );
  const lowStockProducts = dashboard.products
    .filter((product) => Number(product.stock) <= 5)
    .sort((first, second) => Number(first.stock) - Number(second.stock))
    .slice(0, 5);
  const pendingOrders = dashboard.orders.filter(
    (order) => order.status === "Pending",
  ).length;

  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Store snapshot</p>
          <h2>Overview</h2>
          <p>Keep track of ShopNest products, customers, and orders.</p>
        </div>
        <button
          className="admin-button-secondary admin-refresh-button"
          disabled={isLoading}
          onClick={() => setReloadCount((count) => count + 1)}
          type="button"
        >
          {isLoading ? "Refreshing…" : "Refresh"}
        </button>
      </header>

      {error && (
        <div className="admin-feedback" role="alert">
          {error}
          <button
            className="admin-inline-link"
            onClick={() => setReloadCount((count) => count + 1)}
            type="button"
          >
            Try again
          </button>
        </div>
      )}

      {isLoading && dashboard.products.length === 0 ? (
        <div className="admin-panel admin-loading" role="status">
          <span className="admin-spinner" aria-hidden="true" />
          Loading your store overview…
        </div>
      ) : (
        <>
          <div className="admin-stat-grid">
            <article className="admin-stat-card">
              <p>Products</p>
              <strong>{dashboard.products.length}</strong>
            </article>
            <article className="admin-stat-card">
              <p>Orders</p>
              <strong>{dashboard.orders.length}</strong>
            </article>
            <article className="admin-stat-card">
              <p>User accounts</p>
              <strong>{dashboard.users.length}</strong>
            </article>
            <article className="admin-stat-card">
              <p>Awaiting fulfillment</p>
              <strong>{pendingOrders}</strong>
            </article>
          </div>

          <div className="admin-dashboard-grid">
            <section className="admin-panel" aria-labelledby="recent-orders-title">
              <div className="admin-panel-heading">
                <h3 id="recent-orders-title">Recent orders</h3>
                <Link to="/admin/orders">View all</Link>
              </div>
              {isLoading && dashboard.orders.length === 0 ? (
                <div className="admin-loading" role="status">
                  Loading orders…
                </div>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Order</th>
                        <th>Customer</th>
                        <th>Date</th>
                        <th>Total</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedOrders.slice(0, 5).map((order) => (
                        <tr key={order._id}>
                          <td>
                            <span className="admin-table-primary">
                              #{String(order._id).slice(-7)}
                            </span>
                          </td>
                          <td>
                            {order.user?.name || "Customer"}
                            <span className="admin-table-secondary">
                              {order.user?.email || ""}
                            </span>
                          </td>
                          <td>{formatDate(order.createdAt)}</td>
                          <td>{formatCurrency(order.totalAmount)}</td>
                          <td>{order.status || "Pending"}</td>
                        </tr>
                      ))}
                      {sortedOrders.length === 0 && (
                        <tr>
                          <td className="admin-empty-row" colSpan="5">
                            No orders have been placed yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="admin-panel" aria-labelledby="low-stock-title">
              <div className="admin-panel-heading">
                <h3 id="low-stock-title">Low stock (5 or fewer)</h3>
                <Link to="/admin/products">Products</Link>
              </div>
              {lowStockProducts.length > 0 ? (
                <div className="admin-low-stock-list">
                  {lowStockProducts.map((product) => (
                    <div className="admin-low-stock-item" key={product._id}>
                      <span>{product.name}</span>
                      <strong>{Number(product.stock) || 0} left</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="admin-loading">
                  No products are currently low on stock.
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </section>
  );
};

export default AdminDashboard;