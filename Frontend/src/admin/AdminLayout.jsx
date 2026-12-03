import { useContext } from "react";
import { Link, Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import "../styles/admin.css";

const navigation = [
  { to: "/admin", label: "Overview", end: true, icon: "◫" },
  { to: "/admin/products", label: "Products", icon: "▦" },
  { to: "/admin/orders", label: "Orders", icon: "▤" },
  { to: "/admin/users", label: "Users", icon: "♙" },
];

const AdminLayout = () => {
  const { user } = useContext(AuthContext);
  const location = useLocation();

  if (!user?.token) {
    return (
      <Navigate
        replace
        to="/login"
        state={{ from: location.pathname }}
      />
    );
  }

  if (user.role !== "admin") {
    return (
      <main className="admin-page">
        <section className="admin-state">
          <span className="admin-state-icon" aria-hidden="true">!</span>
          <p className="admin-eyebrow">Restricted area</p>
          <h1>Administrator access required.</h1>
          <p>This account does not have permission to open the admin workspace.</p>
          <Link className="admin-button" to="/">
            Return to ShopNest <span aria-hidden="true">→</span>
          </Link>
        </section>
      </main>
    );
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="admin-brand" to="/admin">
          <img alt="ShopNest" src="/ShopNest.jpeg" />
          <span>
            <strong>Admin workspace</strong>
            <small>Store management</small>
          </span>
        </Link>
        <p className="admin-nav-label">Workspace</p>
        <nav className="admin-nav" aria-label="Admin navigation">
          {navigation.map((item) => (
            <NavLink
              className={({ isActive }) =>
                `admin-nav-link${isActive ? " is-active" : ""}`
              }
              end={item.end}
              key={item.to}
              to={item.to}
            >
              <span className="admin-nav-icon" aria-hidden="true">
                {item.icon}
              </span>
              {item.label}
              <span className="admin-nav-arrow" aria-hidden="true">›</span>
            </NavLink>
          ))}
        </nav>
        <Link className="admin-back-link" to="/">
          <span aria-hidden="true">←</span> View storefront
        </Link>
      </aside>

      <div className="admin-content">
        <header className="admin-topbar">
          <div>
            <p className="admin-eyebrow">ShopNest management</p>
            <h1>Good to see you, {user.name || "Admin"}</h1>
          </div>
          <span className="admin-user-badge">
            <span aria-hidden="true">●</span> Administrator
          </span>
        </header>
        <main className="admin-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
