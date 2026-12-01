import { useContext, useEffect, useMemo, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import { useToast } from "../context/toastContext";
import { formatCurrency } from "../utils/formatCurrency";
import { adminRequest } from "./adminApi";

const ORDER_STATUSES = ["Pending", "Shipped", "Delivered", "Cancelled"];

const formatDate = (value) => {
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp)
    ? "—"
    : new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(timestamp);
};

const AdminOrders = () => {
  const { user } = useContext(AuthContext);
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState("");
  const [error, setError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const loadOrders = async () => {
      setIsLoading(true);
      setError("");

      try {
        const data = await adminRequest("/orders", user.token, {
          signal: controller.signal,
        });
        if (!Array.isArray(data?.orders)) {
          throw new Error("The order service returned an invalid order list.");
        }
        setOrders(data.orders);
      } catch (loadError) {
        if (controller.signal.aborted) {
          return;
        }
        const message =
          loadError instanceof Error
            ? loadError.message
            : "Orders could not be loaded.";
        setError(message);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    loadOrders();
    return () => controller.abort();
  }, [reloadCount, toast, user.token]);

  const sortedOrders = useMemo(
    () =>
      [...orders].sort(
        (first, second) =>
          Date.parse(second.createdAt) - Date.parse(first.createdAt),
      ),
    [orders],
  );

  const handleStatusChange = async (order, status) => {
    if (status === order.status) {
      return;
    }

    setIsUpdating(String(order._id));
    try {
      const data = await adminRequest(
        `/orders/${encodeURIComponent(order._id)}/status`,
        user.token,
        {
          method: "PUT",
          body: JSON.stringify({ status }),
        },
      );
      if (!data?.order) {
        throw new Error("The server did not confirm the status update.");
      }
      setOrders((currentOrders) =>
        currentOrders.map((currentOrder) =>
          String(currentOrder._id) === String(order._id)
            ? { ...currentOrder, status: data.order.status }
            : currentOrder,
        ),
      );
      toast.success(`Order status changed to ${data.order.status}.`);
    } catch (updateError) {
      toast.error(
        updateError instanceof Error
          ? updateError.message
          : "The order status could not be updated.",
      );
    } finally {
      setIsUpdating("");
    }
  };

  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Fulfillment</p>
          <h2>Orders</h2>
          <p>Review purchases and keep order statuses up to date.</p>
        </div>
        <button
          className="admin-button-secondary"
          disabled={isLoading}
          onClick={() => setReloadCount((count) => count + 1)}
          type="button"
        >
          {isLoading ? "Refreshing…" : "Refresh"}
        </button>
      </header>

      <p className="admin-field-hint">
        Changing an order to Cancelled updates its status only; it does not
        automatically issue a payment refund.
      </p>

      {error && (
        <div className="admin-feedback" role="alert">
          {error}{" "}
          <button
            className="admin-inline-link"
            onClick={() => setReloadCount((count) => count + 1)}
            type="button"
          >
            Try again
          </button>
        </div>
      )}

      <section className="admin-panel" aria-label="All customer orders">
        {isLoading ? (
          <div className="admin-loading" role="status">
            <span className="admin-spinner" aria-hidden="true" />
            Loading orders…
          </div>
        ) : sortedOrders.length === 0 ? (
          <div className="admin-state">
            <h3>No orders yet.</h3>
            <p>Orders placed by customers will appear here.</p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Placed</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Order details</th>
                </tr>
              </thead>
              <tbody>
                {sortedOrders.map((order) => {
                  const items = Array.isArray(order.items) ? order.items : [];
                  const itemCount = items.reduce(
                    (total, item) => total + (Number(item.qty) || 0),
                    0,
                  );
                  const address = order.address || {};

                  return (
                    <tr key={order._id}>
                      <td>
                        <span className="admin-table-primary">
                          #{String(order._id).slice(-7)}
                        </span>
                      </td>
                      <td>
                        <span className="admin-table-primary">
                          {order.user?.name || "Customer"}
                        </span>
                        <span className="admin-table-secondary">
                          {order.user?.email || ""}
                        </span>
                      </td>
                      <td>{itemCount}</td>
                      <td>{formatDate(order.createdAt)}</td>
                      <td>{formatCurrency(order.totalAmount)}</td>
                      <td>
                        <select
                          aria-label={`Update status for order ${order._id}`}
                          className="admin-status-select"
                          disabled={isUpdating === String(order._id)}
                          onChange={(event) =>
                            handleStatusChange(order, event.target.value)
                          }
                          value={order.status || "Pending"}
                        >
                          {ORDER_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <details className="admin-order-details">
                          <summary>View details</summary>
                          <div className="admin-order-detail-content">
                            <strong>Items</strong>
                            <ul>
                              {items.map((item, index) => {
                                const product =
                                  item.productId &&
                                  typeof item.productId === "object"
                                    ? item.productId
                                    : null;
                                return (
                                  <li key={item._id || `${order._id}-${index}`}>
                                    {product?.name || "Product unavailable"} ×{" "}
                                    {Number(item.qty) || 0}
                                  </li>
                                );
                              })}
                            </ul>
                            <strong>Delivery address</strong>
                            <p>
                              {address.fullName}, {address.street},{" "}
                              {address.city}, {address.postalCode},{" "}
                              {address.country}
                            </p>
                          </div>
                        </details>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
};

export default AdminOrders;