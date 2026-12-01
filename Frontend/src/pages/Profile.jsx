import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { useToast } from "../context/toastContext";
import { formatCurrency } from "../utils/formatCurrency";
import "../styles/profile.css";

const API_URL = "http://localhost:5000/api";

const formatOrderDate = (value) => {
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
  }).format(timestamp);
};

const SHIPPING_STEPS = [
  { status: "pending", label: "Order placed" },
  { status: "shipped", label: "Shipped" },
  { status: "delivered", label: "Delivered" },
];

const getInitials = (name) => {
  if (typeof name !== "string" || !name.trim()) {
    return "S";
  }

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
};

const Profile = () => {
  const { user } = useContext(AuthContext);
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(Boolean(user?.token));
  const [error, setError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    if (!user?.token) {
      return undefined;
    }

    const controller = new AbortController();
    const loadOrders = async () => {
      setIsLoading(true);
      setError("");

      try {
        const response = await fetch(`${API_URL}/orders/myOrders`, {
          headers: { Authorization: `Bearer ${user.token}` },
          signal: controller.signal,
        });

        let data;
        try {
          data = await response.json();
        } catch {
          throw new Error("The order service returned an unreadable response.");
        }

        if (!data || typeof data !== "object" || Array.isArray(data)) {
          throw new Error("The order service returned unexpected data.");
        }
        if (!response.ok) {
          throw new Error(
            typeof data.message === "string"
              ? data.message
              : "Your order history could not be loaded.",
          );
        }
        if (!Array.isArray(data.orders)) {
          throw new Error("The order service returned an invalid order history.");
        }

        setOrders(data.orders);
      } catch (loadError) {
        if (controller.signal.aborted) {
          return;
        }

        const message =
          loadError instanceof Error
            ? loadError.message
            : "Your order history could not be loaded. Please try again.";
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
  }, [reloadCount, toast, user?.token]);

  if (!user?.token) {
    return (
      <main className="profile-page">
        <section className="profile-state">
          <span className="profile-state-icon" aria-hidden="true">⌑</span>
          <p className="profile-eyebrow">Your ShopNest account</p>
          <h1>Sign in to view your profile.</h1>
          <p>Your account details and order history will be waiting for you.</p>
          <Link
            className="profile-primary-link"
            to="/login"
            state={{ from: "/profile" }}
          >
            Sign in <span aria-hidden="true">→</span>
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="profile-page">
      <div className="profile-container">
        <header className="profile-heading">
          <div>
            <p className="profile-eyebrow">Your ShopNest account</p>
            <h1>My profile</h1>
            <p>Account details and the latest on your orders.</p>
          </div>
          <Link className="profile-shop-link" to="/">
            Continue shopping <span aria-hidden="true">→</span>
          </Link>
        </header>

        <section className="profile-account-card" aria-labelledby="account-title">
          <div className="profile-avatar" aria-hidden="true">
            {getInitials(user.name)}
          </div>
          <div className="profile-account-details">
            <p className="profile-eyebrow">Account overview</p>
            <h2 id="account-title">{user.name || "ShopNest member"}</h2>
            <p>{user.email || "Email not available"}</p>
          </div>
          <span className="profile-role">
            {user.role === "admin" ? "Administrator" : "Customer"}
          </span>
        </section>

        <section className="profile-orders" aria-labelledby="orders-title">
          <div className="profile-section-heading">
            <div>
              <p className="profile-eyebrow">Your purchases</p>
              <h2 id="orders-title">Order history</h2>
            </div>
            {!isLoading && !error && (
              <span className="profile-order-count">
                {orders.length} {orders.length === 1 ? "order" : "orders"}
              </span>
            )}
          </div>

          {isLoading ? (
            <div className="profile-loading" role="status">
              <span className="profile-spinner" aria-hidden="true" />
              Loading your order history…
            </div>
          ) : error ? (
            <div className="profile-state profile-orders-error" role="alert">
              <h3>We couldn’t load your orders.</h3>
              <p>{error}</p>
              <button
                className="profile-retry-button"
                onClick={() => setReloadCount((count) => count + 1)}
                type="button"
              >
                Try again
              </button>
            </div>
          ) : orders.length === 0 ? (
            <div className="profile-state profile-no-orders">
              <span className="profile-state-icon" aria-hidden="true">⌑</span>
              <h3>Your first order is waiting.</h3>
              <p>Once you place an order, its details and status will appear here.</p>
              <Link className="profile-primary-link" to="/">
                Explore ShopNest <span aria-hidden="true">→</span>
              </Link>
            </div>
          ) : (
            <div className="profile-order-list">
              {orders.map((order) => {
                const status = String(order.status || "Pending");
                const normalizedStatus = status.toLowerCase();
                const currentShippingStep = SHIPPING_STEPS.findIndex(
                  (step) => step.status === normalizedStatus,
                );
                const statusClass = status.toLowerCase().replace(/[^a-z]+/g, "-");
                const items = Array.isArray(order.items) ? order.items : [];
                const address = order.address || {};

                return (
                  <article className="profile-order-card" key={order._id}>
                    <div className="profile-order-header">
                      <div>
                        <p className="profile-order-label">Order placed</p>
                        <h3>{formatOrderDate(order.createdAt)}</h3>
                        <p className="profile-order-reference">
                          Reference <span>{order._id}</span>
                        </p>
                      </div>
                      <span className={`profile-order-status is-${statusClass}`}>
                        <span aria-hidden="true" />
                        {status}
                      </span>
                    </div>

                    <section
                      className="profile-shipping"
                      aria-label="Shipping progress"
                    >
                      <div className="profile-shipping-heading">
                        <div>
                          <h4>Shipping progress</h4>
                          <p>Status updates only — this isn’t live tracking.</p>
                        </div>
                      </div>
                      {normalizedStatus === "cancelled" ? (
                        <p className="profile-shipping-cancelled" role="status">
                          This order was cancelled and will not progress further.
                        </p>
                      ) : (
                        <>
                          <ol className="profile-shipping-steps">
                            {SHIPPING_STEPS.map((step, index) => {
                              const isComplete =
                                currentShippingStep >= 0 &&
                                index <= currentShippingStep;
                              const isCurrent =
                                currentShippingStep === index &&
                                index < SHIPPING_STEPS.length - 1;
                              const stepClass = isComplete
                                ? " is-complete"
                                : isCurrent
                                  ? " is-current"
                                  : "";

                              return (
                                <li
                                  className={`profile-shipping-step${stepClass}`}
                                  aria-current={isCurrent ? "step" : undefined}
                                  key={step.status}
                                >
                                  <span
                                    className="profile-shipping-marker"
                                    aria-hidden="true"
                                  >
                                    {isComplete ? "✓" : index + 1}
                                  </span>
                                  <span className="profile-shipping-label">
                                    {step.label}
                                  </span>
                                </li>
                              );
                            })}
                          </ol>
                          {currentShippingStep === -1 && (
                            <p className="profile-shipping-unknown">
                              Current status: {status}
                            </p>
                          )}
                        </>
                      )}
                    </section>

                    <div className="profile-order-body">
                      <div className="profile-order-items">
                        {items.map((item, index) => {
                          const product =
                            item.productId && typeof item.productId === "object"
                              ? item.productId
                              : null;
                          const name = product?.name || "Product unavailable";
                          const quantity = Number(item.qty) || 0;
                          const price = Number(item.price) || 0;

                          return (
                            <div
                              className="profile-order-item"
                              key={item._id || `${order._id}-${index}`}
                            >
                              <div>
                                <h4>{name}</h4>
                                <p>
                                  {quantity} × {formatCurrency(price)}
                                </p>
                              </div>
                              <strong>{formatCurrency(quantity * price)}</strong>
                            </div>
                          );
                        })}
                      </div>

                      <aside className="profile-delivery">
                        <h4>Delivering to</h4>
                        <address>
                          <strong>{address.fullName || "Recipient"}</strong>
                          <span>{address.street}</span>
                          <span>
                            {[address.city, address.postalCode]
                              .filter(Boolean)
                              .join(", ")}
                          </span>
                          <span>{address.country}</span>
                        </address>
                      </aside>
                    </div>

                    <div className="profile-order-total">
                      <span>{items.length} {items.length === 1 ? "line item" : "line items"}</span>
                      <strong>{formatCurrency(order.totalAmount)}</strong>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
};

export default Profile;